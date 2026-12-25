"""Adapter for PDF actions with the same input, quota and delivery rules."""
from __future__ import annotations

import io
import re
import secrets
import tempfile
import threading
import zipfile

from flask import (Blueprint, abort, current_app, flash, jsonify, redirect,
                   render_template, request, send_file, session, url_for)
from flask_login import current_user
from pypdf import PdfReader
from werkzeug.exceptions import HTTPException

from auth.decorators import commit_usage, require_usage, reserve_tool_success, workspace_remaining
from auth.session_service import load_web_user
from extensions import db, limiter
from tools import list_enabled_tools
from utils.helpers import is_allowed_ext, safe_download_path
from utils.pdf_limits import (PdfResourceLimitError, enforce_pdf_file_count,
                              enforce_pdf_page_count)
from utils.tool_results import BatchError, ResultBatch, workspace_owner

ACTIONS = ("pdf_merge", "pdf_split", "pdf_rotate", "pdf_watermark", "pdf_compress")
_VIEW_LOCK = threading.Lock()


def available():
    return {t.id: t for t in list_enabled_tools() if t.id in ACTIONS
            and not t.external_url and t.id + ".process" in current_app.view_functions}


def require_access(tool):
    if tool not in available():
        abort(403)


def limit_bytes():
    return current_app.config["MAX_CONTENT_LENGTH"]


def parse_ranges(spec, total, *, ordered=False):
    """Bound expansion before iterating. Never silently omit invalid pages."""
    if len(spec) > 2048 or not re.fullmatch(r"\s*\d{1,6}(\s*-\s*\d{1,6})?(\s*,\s*\d{1,6}(\s*-\s*\d{1,6})?)*\s*", spec):
        raise BatchError("请使用 1-3,5 这样的页码范围。")
    result = {}
    for chunk in spec.split(","):
        bounds = [int(item) for item in chunk.split("-")]
        a, b = bounds[0], bounds[-1]
        if min(a, b) < 1 or max(a, b) > total:
            raise BatchError(f"页码需要在 1 到 {total} 之间。")
        step = 1 if b >= a else -1
        result.update(dict.fromkeys(range(a, b + step, step)))
    return list(result) if ordered else sorted(result)


def resolve(name, tool=None):
    match = re.fullmatch(r"(pdf_[a-z]+)_([0-9a-f]{32})_(\d{1,5})\.pdf", name)
    if not match or match[1] not in ACTIONS or (tool and match[1] != tool):
        abort(404)
    require_access(match[1])
    return ResultBatch(match[1], match[2]), int(match[3])


def inputs(tool):
    merge = tool == "pdf_merge"
    field = "pdfs" if merge else "pdf"
    uploads = request.files.getlist(field)
    sources = request.form.getlist("source")
    if not sources:
        sources = ["upload"] * len(uploads)
    enforce_pdf_file_count(sources)
    if (not merge and len(sources) != 1) or (merge and len(sources) < 2):
        raise BatchError("合并至少需要两份 PDF。" if merge else "请选择一份 PDF。")
    if sources.count("upload") != len(uploads) or set(request.files) - {field}:
        raise BatchError("文件与输入列表不匹配。")
    data = []
    size = 0
    for ref in sources:
        if ref == "upload":
            file = uploads.pop(0)
            if not file.filename or not is_allowed_ext(file.filename, {"pdf"}):
                raise BatchError("请选择 PDF 文件。")
            raw = file.stream.read(limit_bytes() + 1 - size)
        else:
            batch, index = resolve(ref)
            path = batch.path(index, reuse=True)
            if path.stat().st_size + size > limit_bytes():
                raise BatchError("文件合计超过处理上限。", 413)
            raw = path.read_bytes()
        size += len(raw)
        if size > limit_bytes():
            raise BatchError("文件合计超过处理上限。", 413)
        if b"%PDF-" not in raw[:1024]:
            raise BatchError("文件不是有效的 PDF。")
        data.append(raw)
    order = request.form.get("order", "").strip()
    if merge and order:
        if not re.fullmatch(r"\d{1,4}(,\d{1,4})*", order):
            raise BatchError("合并顺序无效。")
        indices = list(map(int, order.split(",")))
        if sorted(indices) != list(range(len(data))):
            raise BatchError("每个文件必须且只能选择一次。")
        data = [data[i] for i in indices]
    return data


def read_pdf(raw):
    reader = PdfReader(io.BytesIO(raw))
    if reader.is_encrypted:
        raise BatchError("文件已加密，请先在解锁工具中解除保护。")
    if not len(reader.pages):
        raise BatchError("PDF 没有页面。")
    return reader


def execute(tool, action, batch, ajax):
    raw = inputs(tool)
    readers = []
    pages = 0
    for item in raw:
        batch.check()
        reader = read_pdf(item)
        pages += len(reader.pages)
        enforce_pdf_page_count(pages)
        readers.append(reader)

    files, plain, stats = [], [], {}
    size = 0
    for i, (writer, label) in enumerate(action(readers, batch.check, stats)):
        batch.check()
        buf = io.BytesIO()
        writer.write(buf)
        data = buf.getvalue()
        size += len(data)
        if size > limit_bytes() * 2:
            raise BatchError("输出合计过大，请分批处理。", 413)
        if len(read_pdf(data).pages) != len(writer.pages):
            raise BatchError("输出页数不一致，已停止交付。")
        name = f"{tool}_{batch.key}_{i}.pdf"
        if ajax:
            batch.stage(i, data)
        else:
            plain.append(data)
        files.append(dict(label=label, filename=name, size=len(data), page_count=len(writer.pages),
                          url=url_for(tool + ".download", filename=name)))
    if tool == "pdf_compress":
        saved = len(raw[0]) - size
        stats.update(original_size=len(raw[0]), saved=saved, saved_pct=round(saved * 100 / len(raw[0]), 1))
    batch.check()
    # Recheck after potentially long computation before reserving usage.
    db.session.expire_all()
    if current_user.is_authenticated and session.get("_user_id", "").startswith("v2:"):
        if load_web_user(session["_user_id"]) is None:
            abort(403)
    require_access(tool)
    if not ajax:
        if not reserve_tool_success(tool, batch.receipt):
            raise BatchError("今日可用次数已用完。", 429)
        if len(plain) > 1:
            buf = io.BytesIO()
            with zipfile.ZipFile(buf, "w") as archive:
                for n, item in enumerate(plain, 1):
                    archive.writestr(f"part-{n}.pdf", item)
            buf.seek(0)
            response = send_file(buf, mimetype="application/zip", as_attachment=True, download_name="parts.zip")
        else:
            response = send_file(io.BytesIO(plain[0]), as_attachment=True, download_name=tool + ".pdf")
        db.session.commit()
        return response
    payload = dict(ok=True, url=files[0]["url"], filename=files[0]["filename"], size=size,
                   mime="application/pdf", files=files, **stats)
    if len(files) > 1:
        payload["archive"] = url_for(tool + ".archive", key=batch.key)
    batch.publish(payload)
    if tool == "pdf_watermark":
        payload["watermark_text"] = request.form.get("text", "").strip()
    return jsonify(payload)


def preview(path, number):
    """Lazy one-page raster. No active PDF content in the website origin."""
    with _VIEW_LOCK:
        import fitz
        with fitz.open(path) as doc:
            if not 1 <= number <= doc.page_count:
                abort(404)
            page = doc[number - 1]
            scale = min(2, 1000 / max(1, page.rect.width, page.rect.height))
            pix = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=False)
            return current_app.response_class(pix.tobytes("png"), mimetype="image/png")


def create_pdf_tool(tool, action):
    bp = Blueprint(tool, action.__module__)

    def scoped(view):
        # Flask-Limiter indexes decorated functions by their qualified name.
        # Give each factory instance its own namespace before applying limits.
        view.__module__ = action.__module__
        return view

    @bp.after_request
    def private(response):
        response.headers["Cache-Control"] = "private, no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @bp.get("/")
    def index():
        tools = available()
        if tool not in tools:
            abort(403)
        actions = [tools[k] for k in ACTIONS if k in tools]
        balances = workspace_remaining(list(tools))
        return render_template("tools_base.html", tool=tools[tool], remaining=balances[tool], balances=balances,
                               pdf_actions=actions, workspace_owner=workspace_owner(),
                               body_template="tools/pdf_workspace.html")

    @bp.post("/process")
    @limiter.limit(lambda: current_app.config["RATELIMIT_TOOL"])
    @scoped
    @require_usage(tool, workspace_batch=True)
    def process():
        require_access(tool)
        ajax = request.accept_mimetypes.best == "application/json" or request.is_json or tool == "pdf_compress"
        batch = None
        try:
            key = request.headers.get("Idempotency-Key") or secrets.token_hex(16)
            batch = ResultBatch(tool, key)
            owner = workspace_owner()
            if request.headers.get("X-Workspace", owner) != owner:
                raise BatchError("登录状态已变化，请刷新页面。", 403)
            batch.claim()
            return execute(tool, action, batch, ajax)
        except HTTPException:
            if batch:
                batch.discard()
            raise
        except (BatchError, PdfResourceLimitError) as exc:
            message, status = str(exc), getattr(exc, "status", 400)
        except OSError:
            message, status = "暂存失败或文件已失效，请稍后再试。", 500
        except Exception as exc:
            current_app.logger.warning("PDF operation failed (%s)", type(exc).__name__)
            message, status = "PDF 无法读取或生成，请检查文件是否损坏或更换文件。", 400
        if batch:
            batch.discard()
        commit_usage(tool, success=False, message=message)
        if ajax:
            return jsonify(error=message), status
        flash(message, "danger")
        return redirect(url_for(tool + ".index"))

    @bp.post("/operation")
    @limiter.limit(lambda: current_app.config["RATELIMIT_TOOL"])
    @scoped
    def operation():
        require_access(tool)
        if request.headers.get("X-Workspace") != workspace_owner():
            abort(403)
        mode = request.form.get("mode")
        if mode == "identity":
            return jsonify(ok=True)
        try:
            batch = ResultBatch(tool, request.form.get("key", ""))
            if mode == "cancel":
                return jsonify(cancelled=batch.claim_decision())
            if mode == "status":
                return jsonify(batch.read())
            if mode == "release":
                batch.release()
                return jsonify(ok=True)
        except BatchError as exc:
            return jsonify(error=str(exc)), exc.status
        abort(400)

    @bp.get("/archive/<key>")
    @limiter.limit(lambda: current_app.config["RATELIMIT_TOOL"])
    @scoped
    def archive(key):
        require_access(tool)
        if tool != "pdf_split" or not re.fullmatch("[0-9a-f]{32}", key):
            abort(404)
        batch = ResultBatch(tool, key)
        payload = batch.read()
        if len(payload["files"]) < 2:
            abort(404)
        stream = tempfile.SpooledTemporaryFile(max_size=1024 * 1024)
        try:
            with zipfile.ZipFile(stream, "w") as parts:
                for i in range(len(payload["files"])):
                    parts.write(batch.path(i, payload=payload), f"part-{i+1:03}.pdf")
            stream.seek(0)
            return send_file(stream, mimetype="application/zip", as_attachment=True, download_name="parts.zip")
        except Exception:
            stream.close()
            raise

    @bp.get("/download/<path:filename>")
    def download(filename):
        if filename.startswith("pdf_"):
            batch, index = resolve(filename, tool)
            target = batch.path(index)
        else:
            # Previously issued downloads still use the original signed allow-list.
            target = safe_download_path(current_app.config["UPLOAD_DIR"], filename)
            if not target or not target.is_file() or not is_allowed_ext(filename, {"pdf"}):
                abort(404)
        return send_file(target, as_attachment=True, download_name=filename)

    @bp.get("/preview/<filename>/<int:page>")
    @limiter.limit("60/minute")
    @scoped
    def page_image(filename, page):
        batch, index = resolve(filename, tool)
        try:
            return preview(batch.path(index), page)
        except (ValueError, RuntimeError, OSError):
            abort(400)

    return bp
