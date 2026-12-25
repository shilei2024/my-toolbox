"""Regression tests for the Phase 05 request and rendering boundaries."""
import io
import re
import secrets
import tempfile
import threading
import time
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

from flask import session
from PIL import Image
from sqlalchemy import event

from app import create_app
from auth.session_service import start_web_session
from extensions import db
from models import AnonUsage, ReimbursementAttachment, User, UserUsage
from shared.exchange_rates import ExchangeRateError, get_exchange_rate
from tests.test_workspace_ui import WorkspaceConfig
from utils.cleanup import manual_sweep


class ToolkitPerformanceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(tmp.cleanup)
        cls.root = Path(tmp.name)

        class Local(WorkspaceConfig):
            UPLOAD_DIR = cls.root
            ENFORCE_PRIVATE_TOOL_ACCESS_IN_TESTS = True
            RATELIMIT_ENABLED = False
            SQLALCHEMY_DATABASE_URI = "sqlite:///" + (cls.root / "test.db").as_posix()

        with patch("app.get_config", return_value=Local):
            cls.app = create_app()

        def shutdown():
            with cls.app.app_context():
                db.engine.dispose()

        cls.addClassCleanup(shutdown)

    def setUp(self):
        self.client = self.app.test_client()
        page = self.client.get("/tools/json-formatter").text
        self.headers = {
            "Accept": "application/json",
            "X-CSRFToken": re.search('name="csrf-token" content="([^"]+)"', page)[1],
            "X-Workspace": re.search('data-workspace="([^"]+)"', page)[1],
            "Idempotency-Key": secrets.token_hex(16),
        }

    def test_concurrent_replay_and_new_action(self):
        name = self.app.config["SESSION_COOKIE_NAME"]
        cookie = self.client.get_cookie(name)
        barrier = threading.Barrier(4)

        def post(_):
            client = self.app.test_client()
            client.set_cookie(name, cookie.value)
            barrier.wait(timeout=10)
            return client.post("/tools/json-formatter/process", headers=self.headers,
                               data={"text": "[1]"}).status_code

        with ThreadPoolExecutor(4) as pool:
            self.assertEqual(sorted(pool.map(post, range(4))), [200, 409, 409, 409])
        with self.client.session_transaction() as state:
            aid = state["anon_id"]
        with self.app.app_context():
            self.assertEqual(AnonUsage.query.filter_by(anon_id=aid).one().count, 1)
        self.headers["Idempotency-Key"] = secrets.token_hex(16)
        self.assertEqual(self.client.post("/tools/json-formatter/process", headers=self.headers,
                                          data={"text": "[1]"}).status_code, 200)

    def test_claim_precedes_encoding_and_sweep_removes_expired_files(self):
        raw = io.BytesIO()
        Image.new("RGB", (5000, 3000), "red").save(raw, "PNG")

        def upload():
            return self.client.post("/tools/image-compress/process", headers=self.headers,
                                    data={"image": (io.BytesIO(raw.getvalue()), "input.png"), "max_edge": "800"})

        first = upload()
        self.assertEqual((first.json["width"], first.json["height"]), (800, 480))
        with patch("tools.image_workspace.transform") as transform:
            self.assertEqual(upload().status_code, 409)
            transform.assert_not_called()
        with self.client.get(first.json["url"]) as download:
            self.assertEqual(Image.open(io.BytesIO(download.data)).size, (800, 480))
        import os
        artifacts = list(self.root.glob("ws_*"))
        for file in artifacts:
            os.utime(file, (1, 1))
        self.assertEqual(manual_sweep(self.root, 1800), len(artifacts))
        self.assertEqual(self.client.get(first.json["url"]).status_code, 404)

    def test_login_change_rejects_old_action_and_batches_card_queries(self):
        with self.app.test_request_context("/"):
            user = User(custom_limits='{"json_formatter":2}')
            db.session.add(user)
            db.session.commit()
            start_web_session(user, remember=False)
            sid = session["_user_id"]
            engine = db.engine
        with self.client.session_transaction() as state:
            state["_user_id"] = sid
        self.assertEqual(self.client.post("/tools/json-formatter/process", headers=self.headers,
                                          data={"text": "[]"}).status_code, 403)
        statements = []

        def collect(conn, cursor, sql, *args):
            statements.append(sql.lower())

        event.listen(engine, "before_cursor_execute", collect)
        try:
            page = self.client.get("/")
            self.assertIn("今日剩余 2 次", page.text.split('data-tool="json_formatter"')[1].split("</article>")[0])
            self.assertEqual(sum("from user_usage" in sql for sql in statements), 1)
            statements.clear()
            with self.client.get("/static/js/mavis.js") as response:
                self.assertEqual(response.status_code, 200)
            self.assertEqual(statements, [])
        finally:
            event.remove(engine, "before_cursor_execute", collect)

    def test_attachment_and_usage_commit_together(self):
        with self.app.test_request_context("/"):
            user = User(is_admin=True)
            db.session.add(user)
            db.session.commit()
            start_web_session(user, remember=False)
            sid, uid = session["_user_id"], user.id
        with self.client.session_transaction() as state:
            state["_user_id"] = sid
        page = self.client.get("/tools/reimbursement").text
        self.headers["X-Workspace"] = re.search('data-workspace="([^"]+)"', page)[1]
        self.headers["X-CSRFToken"] = re.search('name="csrf-token" content="([^"]+)"', page)[1]
        raw = io.BytesIO()
        Image.new("RGB", (20, 20)).save(raw, "PNG")

        def upload():
            return self.client.post("/tools/reimbursement/upload", headers=self.headers,
                                    data={"file": (io.BytesIO(raw.getvalue()), "test.png")})

        with patch("auth.decorators.reserve_tool_success", return_value=None):
            self.assertEqual(upload().status_code, 429)
        with self.app.app_context():
            self.assertEqual(ReimbursementAttachment.query.count(), 0)
        self.headers["Idempotency-Key"] = secrets.token_hex(16)
        with patch("tempfile.TemporaryDirectory", side_effect=OSError):
            saved = upload()
        self.assertEqual(saved.status_code, 200)
        with self.client.get(saved.json["original_url"]) as response:
            self.assertEqual(response.data, raw.getvalue())
        visitor = self.app.test_client()
        self.assertNotEqual(visitor.get(saved.json["original_url"]).status_code, 200)
        self.assertEqual(upload().status_code, 409)
        self.headers["Idempotency-Key"] = secrets.token_hex(16)
        self.assertTrue(upload().json["duplicate"])
        with self.app.app_context():
            self.assertEqual(ReimbursementAttachment.query.count(), 1)
            self.assertEqual(UserUsage.query.filter_by(user_id=uid, tool_id="reimbursement").one().count, 1)

    def test_one_snapshot_for_concurrent_pairs_and_outage(self):
        self.app._fx_cache = {}
        self.app._fx_retry_after = 0

        def fetch():
            time.sleep(0.05)
            return dict(rates={"USD": 1, "CNY": 7}, updated="", ts=time.time())

        with patch("shared.exchange_rates._fetch_snapshot", side_effect=fetch) as upstream:
            with ThreadPoolExecutor(8) as pool:
                results = list(pool.map(lambda _: get_exchange_rate(self.app, "USD", "CNY"), range(8)))
            self.assertTrue(all(result["rate"] == 7 for result in results))
            self.assertEqual(sum(not result["cached"] for result in results), 1)
            self.assertAlmostEqual(get_exchange_rate(self.app, "CNY", "USD")["rate"], 1/7, places=6)
            with self.assertRaises(ExchangeRateError):
                get_exchange_rate(self.app, "USD", "ZZZ")
            upstream.assert_called_once()
        self.app._fx_cache["ts"] = 0
        with patch("shared.exchange_rates._fetch_snapshot", side_effect=RuntimeError) as upstream:
            for _ in range(3):
                self.assertTrue(get_exchange_rate(self.app, "USD", "CNY")["stale"])
            upstream.assert_called_once()
