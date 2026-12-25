"""Short-lived result batches on the existing private upload volume.

Control files and payloads stay at top level for the existing sweeper.
A manifest never authorizes delivery without its committed usage receipt.
"""
from __future__ import annotations

import hashlib
import hmac
import json
import re
import secrets
import time
from pathlib import Path

from flask import abort, current_app, session
from flask_login import current_user, user_logged_in, user_logged_out

from auth.decorators import ensure_anon_id, reserve_tool_success
from extensions import db
from models import UsageLog
from utils.helpers import DOWNLOAD_TTL_SECONDS, ensure_dir, stage_download


@user_logged_in.connect
@user_logged_out.connect
def _forget_workspace(sender, **kwargs):
    session.pop("tool_generation", None)


def workspace_owner() -> str:
    """Scope to this browser generation AND this login, never just user ID."""
    user = current_user.get_id() if current_user.is_authenticated else None
    generation = session.setdefault("tool_generation", secrets.token_hex(16))
    raw = json.dumps([generation, ensure_anon_id(), user, session.get("_user_id")])
    return hmac.new(current_app.secret_key.encode(), raw.encode(), hashlib.sha256).hexdigest()


class BatchError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


class ResultBatch:
    """One explicitly submitted operation. No raw parameters or input files."""

    def __init__(self, tool: str, key: str):
        if not re.fullmatch("[a-f0-9]{32}", key):
            raise BatchError("操作标识无效。")
        self.key = key
        self.tool = tool
        self.root = ensure_dir(Path(current_app.config["UPLOAD_DIR"]))
        self.ttl = min(DOWNLOAD_TTL_SECONDS, current_app.config["TEMP_FILE_TTL_MINUTES"] * 60)
        digest = hashlib.sha256(f"{workspace_owner()}:{tool}:{key}".encode()).hexdigest()
        self.prefix = "ws_" + digest
        self.lock = self.root / (self.prefix + ".started")
        self.decision = self.root / (self.prefix + ".decision")
        self.manifest = self.root / (self.prefix + ".json")
        self.staged: list[Path] = []
        self.receipt = "workspace-" + secrets.token_hex(16)

    def claim(self):
        try:
            self.lock.touch(exist_ok=False)
        except FileExistsError:
            raise BatchError("该操作已经提交，请先查询结果。", 409) from None
        self.check()

    def check(self):
        if self.decision.exists():
            raise BatchError("已取消处理，未计次。", 409)

    def claim_decision(self):
        # Exclusive creation lets cancellation and finalization compete across
        # workers. Never claim to have cancelled a committed/in-flight write.
        try:
            self.decision.touch(exist_ok=False)
            return True
        except FileExistsError:
            return False

    suffix = "pdf"

    def stage(self, index: int, data: bytes):
        self.check()
        name = f"{self.prefix}_{index}.{self.suffix}"
        self.staged.append(self.root / name)
        stage_download(name, data)
        if self.staged[-1].stat().st_size != len(data):
            raise OSError("incomplete result")

    def publish(self, payload: dict):
        if not self.claim_decision():
            self.check()
        reservation = reserve_tool_success(self.tool, self.receipt)
        if reservation is None:
            raise BatchError("今日可用次数已用完。", 429)
        log_id, remaining = reservation
        # The first staged file may expire before the manifest.
        issued = int(self.staged[0].stat().st_mtime)
        payload.update(remaining=remaining, expires=issued + self.ttl, issued=issued)
        record = dict(log=log_id, receipt=self.receipt, payload=payload)
        self.staged.append(self.manifest)
        with self.manifest.open("x", encoding="utf8") as stream:
            json.dump(record, stream)
        db.session.commit()
        self.staged.clear()

    def discard(self):
        db.session.rollback()
        for path in reversed(self.staged):
            try:
                path.unlink(missing_ok=True)
            except OSError:
                current_app.logger.warning("Temporary result awaiting scheduled cleanup")

    def read(self) -> dict:
        try:
            record = json.loads(self.manifest.read_text(encoding="utf8"))
        except (OSError, ValueError):
            abort(404)
        log = db.session.get(UsageLog, record["log"])
        if not log or log.tool_id != self.tool or log.status != "success" or log.message != record["receipt"]:
            abort(404)
        payload = record["payload"]
        if payload["expires"] <= time.time():
            abort(410)
        return payload

    def path(self, index: int, *, reuse=False, payload=None) -> Path:
        data = payload or self.read()
        if not 0 <= index < len(data["files"]):
            abort(404)
        if reuse and data["issued"] + 600 <= time.time():
            raise BatchError("结果已超过 10 分钟的继续处理期限，请下载后重新选择。", 410)
        path = self.root / f"{self.prefix}_{index}.{self.suffix}"
        if not path.is_file() or path.is_symlink() or path.stat().st_size != data["files"][index]["size"]:
            abort(404)
        return path

    def release(self):
        payload = self.read()
        self.manifest.unlink(missing_ok=True)
        for i in range(len(payload["files"])):
            (self.root / f"{self.prefix}_{i}.{self.suffix}").unlink(missing_ok=True)
