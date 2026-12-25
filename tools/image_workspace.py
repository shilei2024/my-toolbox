"""Image actions share transforms and private, short-lived delivery."""
import io
import re
import secrets
import tempfile
import zipfile

from flask import (Blueprint, abort, current_app, flash, jsonify, redirect,
                   render_template, request, send_file, url_for)
from PIL import Image, ImageOps, UnidentifiedImageError
from werkzeug.exceptions import HTTPException

from auth.decorators import commit_usage, require_usage, workspace_remaining
from extensions import limiter
from tools import list_enabled_tools
from utils.helpers import safe_download_path, is_allowed_ext
from utils.tool_results import ResultBatch, BatchError, workspace_owner

ACTIONS = ("image_compress", "image_convert")
FORMATS = dict(jpg="JPEG", jpeg="JPEG", webp="WEBP", png="PNG", bmp="BMP", gif="GIF")


class ImageBatch(ResultBatch):
    suffix = "img"


def available():
    # The guard, source resolver and ZIP members share one authorization snapshot.
    return {
        t.id: t for t in visible_catalog() if t.id in ACTIONS and not t.external_url
        and t.id + ".process" in current_app.view_functions
    }


def visible_catalog():
    if "mavis.image_catalog" not in request.environ:
        request.environ["mavis.image_catalog"] = list_enabled_tools()
    return request.environ["mavis.image_catalog"]


def resolve(name, tool=None):
    match = re.fullmatch(r"(image_compress|image_convert)_([a-f0-9]{32})\.([a-z]+)", name)
    if not match or (tool and match[1] != tool) or match[1] not in available():
        abort(404)
    batch = ImageBatch(match[1], match[2])
    meta = batch.read()
    if meta["filename"] != name:
        abort(404)
    return batch, meta


def source(convert):
    file = request.files.get("file" if convert else "image")
    ref = request.form.get("source")
    if ref and not request.files:
        batch, meta = resolve(ref)
        path = batch.path(0, reuse=True, payload=meta)
        if path.stat().st_size > current_app.config["MAX_CONTENT_LENGTH"]:
            raise BatchError("文件过大，不能继续处理。", 413)
        return path.read_bytes(), ref
    allowed = set(FORMATS) if convert else current_app.config["ALLOWED_IMAGE_EXT"]
    if ref or not file or not is_allowed_ext(file.filename, allowed):
        raise BatchError("请选择支持的图片文件。")
    return file.read(), file.filename


def transform(raw, convert):
    fields = request.form
    with Image.open(io.BytesIO(raw), formats=list(set(FORMATS.values()))) as src:
        if src.width * src.height > 25000000:
            raise BatchError("单张图片超过 2500 万像素，请先缩小。")
        if getattr(src, "is_animated", False) and fields.get("first_frame") != "1":
            raise BatchError("检测到动画。仅支持静态输出，请确认仅取首帧。")
        fmt = FORMATS.get(fields.get("format", "").lower()) if convert else src.format
        if not fmt:
            raise BatchError("请选择目标格式。")
        quality = max(1, min(100, int(fields.get("quality") or (85 if convert else 75))))
        angle = int(fields.get("rotate") or 0)
        if angle not in (0, 90, 180, 270):
            raise BatchError("旋转角度无效。")
        img = ImageOps.exif_transpose(src)
        profile = img.info.get("icc_profile")
        if img.mode == "CMYK" and profile:
            from PIL import ImageCms
            img = ImageCms.profileToProfile(img, io.BytesIO(profile), ImageCms.createProfile("sRGB"), outputMode="RGB")
            profile = img.info.get("icc_profile")
        if img.mode in ("P", "LA") or "transparency" in img.info:
            img = img.convert("RGBA")
        if angle:
            img = img.rotate(-angle, expand=True)
        crop = fields.get("crop", "")
        if crop:
            x, y, w, h = map(int, crop.split(","))
            if min(x, y) < 0 or min(w, h) < 1 or x+w > img.width or y+h > img.height:
                raise BatchError("裁剪区域超出旋转后的图片尺寸。")
            img = img.crop((x, y, x+w, y+h))
        if fields.get("max_edge"):
            edge = max(64, min(8000, int(fields["max_edge"])))
            img.thumbnail((edge, edge), Image.Resampling.LANCZOS)
        if fmt in ("JPEG", "BMP") and "A" in img.getbands():
            matte = Image.new("RGB", img.size, "white")
            matte.paste(img, mask=img.getchannel("A"))
            img = matte
        if fmt in ("JPEG", "BMP", "WEBP") and img.mode not in ("RGB", "RGBA", "L"):
            img = img.convert("RGB")
        if img.mode == "CMYK":
            img = img.convert("RGB")
        options = {}
        if fmt in ("JPEG", "WEBP"):
            options["quality"] = quality
        if fmt in ("JPEG", "PNG") and not convert:
            options["optimize"] = True
        if profile and fmt in ("JPEG", "PNG", "WEBP") and img.mode[:1] == src.mode[:1]:
            options["icc_profile"] = profile
        img.info.pop("exif", None)
        buf = io.BytesIO()
        img.save(buf, format=fmt, **options)
        if buf.tell() > current_app.config["MAX_CONTENT_LENGTH"] * 2:
            raise BatchError("输出过大，请降低尺寸。")
        buf.seek(0)
        with Image.open(buf) as result:
            result.verify()
        return buf.getvalue(), fmt, img.size


def create_image_tool(tool):
    bp = Blueprint(tool, __name__)
    convert = tool == "image_convert"

    @bp.before_request
    def guard():
        if tool not in available():
            abort(403)
        if request.headers.get("X-Workspace", workspace_owner()) != workspace_owner():
            abort(403)

    @bp.after_request
    def private(response):
        response.headers["Cache-Control"] = "private, no-store"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    @bp.get("/")
    def index():
        actions = available()
        balances = workspace_remaining(list(actions))
        return render_template("tools_base.html", tool=actions[tool], remaining=balances[tool],
                               balances=balances, owner=workspace_owner(), image_actions=actions,
                               workspace_tools=visible_catalog,
                               body_template="tools/image_workspace.html")

    def scoped(fn):
        fn.__module__ = "tools." + tool
        return fn

    @bp.post("/process")
    @limiter.limit(lambda: current_app.config["RATELIMIT_TOOL"])
    @scoped
    @require_usage(tool, workspace_batch=True)
    def process():
        ajax = convert or request.accept_mimetypes.best == "application/json" or request.is_json
        key = request.headers.get("Idempotency-Key", secrets.token_hex(16))
        try:
            batch = ImageBatch(tool, key)
            batch.claim()
        except BatchError as exc:
            return jsonify(error=str(exc)), exc.status
        except OSError:
            return jsonify(error="暂时无法确认操作，请稍后重试。"), 503
        try:
            raw, original = source(convert)
            data, fmt, (w, h) = transform(raw, convert)
            ext = "jpg" if fmt == "JPEG" else fmt.lower()
            mime = "image/" + fmt.lower()
            name = f"{tool}_{batch.key}.{ext}"
            if not ajax:
                response = send_file(io.BytesIO(data), mimetype=mime, as_attachment=True, download_name=name)
                commit_usage(tool)
                return response
            batch.stage(0, data)
            payload = dict(ok=True, filename=name, mime=mime, size=len(data), files=[dict(size=len(data))],
                           url=url_for(tool+".download", filename=name), original_size=len(raw), width=w, height=h)
            batch.publish(payload)
            return jsonify(**payload, original_filename=original)
        except HTTPException:
            batch.discard()
            raise
        except BatchError as exc:
            message, status = str(exc), exc.status
        except (ValueError, UnidentifiedImageError, Image.DecompressionBombError):
            message, status = "图片或参数无效，请检查格式、尺寸与裁剪范围。", 400
        except Exception as exc:
            current_app.logger.warning("Image operation failed (%s)", type(exc).__name__)
            message, status = "无法处理或暂存图片，请检查文件后重试。", 500
        batch.discard()
        commit_usage(tool, success=False, message=message)
        if ajax:
            return jsonify(error=message), status
        flash(message, "danger")
        return redirect(url_for(tool+".index"))

    @bp.get("/download/<path:filename>")
    def download(filename):
        if filename.startswith("image_"):
            batch, meta = resolve(filename, tool)
            target = batch.path(0, payload=meta)
        else:
            target = safe_download_path(current_app.config["UPLOAD_DIR"], filename)
            if not target or not target.is_file() or not is_allowed_ext(filename, FORMATS):
                abort(404)
        return send_file(target, as_attachment=True, download_name=filename)

    @bp.post("/export")
    @limiter.limit(lambda: current_app.config["RATELIMIT_TOOL"])
    @scoped
    def export():
        names = request.form.getlist("source")
        if not 1 <= len(names) <= 10:
            abort(400)
        batches = [resolve(name) for name in names]
        if request.form.get("release") == "1":
            for batch, _ in batches:
                batch.release()
            return jsonify(ok=True)
        stream = tempfile.SpooledTemporaryFile(max_size=1024*1024)
        try:
            with zipfile.ZipFile(stream, "w") as archive:
                for i, (batch, meta) in enumerate(batches, 1):
                    archive.write(batch.path(0, payload=meta), f"image-{i:02}." + names[i-1].split(".")[-1])
            stream.seek(0)
            return send_file(stream, as_attachment=True, download_name="images.zip", mimetype="application/zip")
        except Exception:
            stream.close()
            raise

    return bp
