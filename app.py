"""
Application factory.

Run locally:
    python app.py

Run in production:
    gunicorn -w 2 -b 0.0.0.0:8000 'app:create_app()'

Vercel (auto-detected via VERCEL env var):
    - Uses /tmp for writable directories (uploads, instance)
    - Uses in-memory SQLite (ephemeral — data resets per cold start)
    - Skips APScheduler (background threads not supported in Serverless)
    - Sets env vars via Vercel Dashboard (not .env file)
"""
from __future__ import annotations

import logging
import os
import sys
import tempfile
import time
import traceback
import uuid
from datetime import datetime
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

from flask import (
    Flask,
    abort,
    g,
    jsonify,
    make_response,
    redirect,
    render_template,
    request,
    url_for,
)
from flask_login import current_user
from sqlalchemy.exc import SQLAlchemyError

from admin import admin_bp
from auth.routes import auth_bp
from customer_projects import customer_projects_api_bp, customer_projects_bp
from config import _auto_db_url, get_config
from extensions import csrf, db, limiter, login_manager, migrate
from models import Setting, User
from tools import list_enabled_tools, register_tools, sync_tool_registry
from utils.gallery_cors import apply_gallery_cors
from utils.helpers import CHINA_TIMEZONE, china_now, get_client_ip, to_china_time, utc_today_str
from utils.settings import apply_runtime_settings

_ON_VERCEL = os.environ.get("VERCEL", "").strip() == "1"
_is_readonly_fs = False  # set True at runtime if mkdir fails (e.g. Vercel)


def _has_external_database() -> bool:
    """True when an external Postgres URL is configured for this process.

    Vercel Postgres is injected as POSTGRES_URL_NON_POOLING / POSTGRES_URL;
    standalone deployments (e.g. Tencent Cloud PostgreSQL) use DATABASE_URL.
    Without any of these the read-only Vercel filesystem falls back to an
    empty in-memory SQLite, which makes every stored account disappear.
    Prisma-pooler-only URLs (``prisma://`` or ``uselibpqcompat``) are not
    usable by psycopg2 and are treated as missing so boot never crashes on
    an unparseable DSN.
    """
    return _auto_db_url().startswith(("postgres://", "postgresql://"))


def _redact_db_uri(uri: str) -> str:
    """Return a database URI with the password removed for public diagnostics."""
    parts = urlsplit(uri)
    if parts.password:
        netloc = parts.hostname or ""
        if parts.port:
            netloc += f":{parts.port}"
        if parts.username:
            netloc = f"{parts.username}:****@{netloc}"
        return urlunsplit((parts.scheme, netloc, parts.path, parts.query, parts.fragment))
    return uri[:60]


def create_app() -> Flask:
    global _is_readonly_fs
    _log = lambda msg: print(f"[my-toolbox] {msg}", file=sys.stderr, flush=True)

    _log(f"Bootstrap start (VERCEL={_ON_VERCEL}, py={sys.version.split()[0]})")

    try:
        _log("Step 1/8: Flask(__name__)...")
        app = Flask(__name__)
        # Accept both `/tools/x` and `/tools/x/` without a 308 redirect.
        # Vercel's serverless layer sometimes drops/mishandles the trailing-slash
        # redirect, which made tool pages unreachable when clicked from the homepage
        # (homepage links use `tool.route` without a trailing slash).
        app.url_map.strict_slashes = False
        _log(f"  ok, instance_path={app.instance_path}")
    except Exception:
        _log("  FATAL")
        traceback.print_exc(file=sys.stderr)
        raise

    try:
        _log("Step 2/8: config.from_object...")
        app.config.from_object(get_config())
        _log("  ok")
    except Exception:
        _log("  FATAL")
        traceback.print_exc(file=sys.stderr)
        raise

    # --- Writable directories: try project path first, fall back to /tmp ---
    try:
        _log("Step 3/8: ensure folders...")
        Path(app.config["UPLOAD_DIR"]).mkdir(parents=True, exist_ok=True)
        Path(app.config["INSTANCE_DIR"]).mkdir(parents=True, exist_ok=True)
        _log("  ok (project dirs)")
    except OSError:
        _log("  project dirs read-only, falling back to /tmp …")
        _tmp = Path(tempfile.gettempdir()) / "mytoolbox"
        app.config["UPLOAD_DIR"] = _tmp / "uploads"
        app.config["INSTANCE_DIR"] = _tmp / "instance"
        _is_readonly_fs = True
        _has_external_db = _has_external_database()
        if not _has_external_db:
            app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///:memory:"
            _log("  DB: in-memory SQLite (no external Postgres detected)")
        else:
            _log("  DB: external Postgres (persistent)")
        # These MUST succeed — /tmp is always writable
        Path(app.config["UPLOAD_DIR"]).mkdir(parents=True, exist_ok=True)
        Path(app.config["INSTANCE_DIR"]).mkdir(parents=True, exist_ok=True)
        _log("  ok (/tmp fallback, DB=in-memory)")


    try:
        _log("Step 4/8: _setup_logging...")
        _setup_logging(app)
        _log("  ok")
    except Exception:
        _log("  FATAL")
        traceback.print_exc(file=sys.stderr)
        raise

    try:
        _log("Step 5/8: _init_extensions (db, login, csrf, limiter)...")
        _init_extensions(app)
        _log("  ok")
    except Exception:
        _log("  FATAL")
        traceback.print_exc(file=sys.stderr)
        raise

    try:
        _log("Step 6/8: blueprints + error handlers + context + cli...")
        _register_blueprints(app)
        _register_error_handlers(app)
        _register_context(app)
        apply_gallery_cors(app)
        _register_cli(app)
        _log("  ok")
    except Exception:
        _log("  FATAL")
        traceback.print_exc(file=sys.stderr)
        raise

    try:
        _log("Step 7/8: seed_admin + sync_tools + register_tools...")
        _seed_admin(app)
        sync_tool_registry(app)
        register_tools(app)
        _log("  ok")
    except Exception:
        _log("  WARN: boot DB/tool init failed; continuing so the function can serve requests")
        traceback.print_exc(file=sys.stderr)
        app.config["_BOOT_DB_FAILED"] = True

    # background cleanup (skipped on read-only filesystem — no threads in Serverless)
    if not _is_readonly_fs:
        from utils.cleanup import schedule_cleanup
        scheduler = schedule_cleanup(app)
        scheduler.start()
    else:
        _log("Step 8/8: APScheduler skipped (read-only fs)")
        _log(f"Bootstrap COMPLETE — {len(list(app.url_map.iter_rules()))} routes")

    @app.get("/healthz")
    def healthz():
        return jsonify(status="ok", time=utc_today_str())

    @app.get("/create")
    @app.get("/gallery")
    def gallery_external_redirect():
        """Route main-site /create and /gallery to the independently deployed Gallery.

        The homepage AI card already links to AI_IMAGE_EXTERNAL_URL; these
        routes cover bookmarks or typed main-site paths so they no longer 404.
        Fail closed (404) when the Gallery URL is not configured.
        """
        base = str(app.config.get("AI_IMAGE_EXTERNAL_URL", "") or "").strip()
        parsed = urlsplit(base)
        if not base or parsed.scheme not in {"https", "http"} or not parsed.netloc:
            abort(404)
        target = base.replace("/create", "/gallery", 1) if request.path == "/gallery" else base
        return redirect(target, code=302)

    @app.get("/favicon.ico")
    def favicon_ico():
        # Browsers auto-request /favicon.ico even when pages declare the SVG
        # icon; without this route every page load logs a 404 in the console.
        return redirect(url_for("static", filename="img/favicon.svg"))

    @app.get("/diag")
    def diag():
        """Deployment diagnostics for local development and administrators only."""
        if not app.debug and not (current_user.is_authenticated and getattr(current_user, "is_admin", False)):
            abort(404)
        import platform
        diag = app.config.get("TOOL_DIAG", {})
        tool_routes = sorted(
            {r.rule for r in app.url_map.iter_rules() if r.rule.startswith("/tools/")}
        )
        return jsonify(
            python_version=platform.python_version(),
            sys_version=sys.version.split()[0],
            on_vercel=_ON_VERCEL,
            readonly_fs=_is_readonly_fs,
            db_uri_head=_redact_db_uri(str(app.config["SQLALCHEMY_DATABASE_URI"])),
            yaml_tool_count=diag.get("yaml_count"),
            registered_count=len(diag.get("registered", [])),
            failed_count=len(diag.get("failed", {})),
            failed=diag.get("failed", {}),
            tool_route_count=len(tool_routes),
            tool_routes=tool_routes,
        )

    @app.get("/api/exchange-rate")
    def exchange_rate():
        """Return the shared exchange rate, defaults to USD→CNY."""
        from shared.exchange_rates import ExchangeRateError, get_exchange_rate

        from_cur = (request.args.get("from", "") or "USD").upper().strip()
        to_cur = (request.args.get("to", "") or "CNY").upper().strip()
        try:
            return jsonify(get_exchange_rate(app, from_cur, to_cur))
        except ExchangeRateError as exc:
            return jsonify(error=str(exc)), exc.status_code

    CATEGORY_META = {
        "pdf": {"title": "PDF 文件操作", "icon": "bi-file-earmark-pdf", "color": "#dc3545", "order": 1},
        "image": {"title": "图片功能", "icon": "bi-image", "color": "#fd7e14", "order": 2},
        "business": {"title": "业务工具", "icon": "bi-briefcase", "color": "#0d6efd", "order": 3},
        "developer": {"title": "开发工具", "icon": "bi-code-slash", "color": "#6f42c1", "order": 4},
        "text": {"title": "文本工具", "icon": "bi-file-text", "color": "#20c997", "order": 5},
        "other": {"title": "其他工具", "icon": "bi-grid", "color": "#6c757d", "order": 99},
    }
    app.jinja_env.globals["workspace_categories"] = CATEGORY_META

    @app.get("/")
    def home():
        # Group tools by category for the homepage. CATEGORY_META drives the
        # section title / icon / color; categories not listed here fall back
        # to a generic "其他工具" bucket so new tools always have a home.
        tools = list_enabled_tools()
        # bucket by category
        groups: dict[str, list] = {}
        for t in tools:
            groups.setdefault(t.category or "other", []).append(t)
        # sort categories by their meta order; unknown categories go last (alpha)
        def _cat_sort_key(cat: str) -> tuple[int, str]:
            meta = CATEGORY_META.get(cat)
            return (meta["order"] if meta else 100, cat)
        # Customer projects is a first-class business capability rather than a
        # separately maintained tool category. Keep the persisted tool registry
        # unchanged, but include its visible entry in the business category's
        # homepage count.
        try:
            from customer_projects.permissions import module_available

            customer_projects_available = module_available()
        except Exception:  # noqa: BLE001
            customer_projects_available = False
        if customer_projects_available:
            groups.setdefault("business", [])
        categories = sorted(groups.keys(), key=_cat_sort_key)
        category_counts = {category: len(items) for category, items in groups.items()}
        if customer_projects_available:
            category_counts["business"] = category_counts.get("business", 0) + 1
        # Read anonymous usage once for the entire directory, without invoking
        # tool handlers or allocating any additional session identifiers.
        anonymous_remaining = {}
        if not current_user.is_authenticated:
            from models import AnonUsage
            from utils.helpers import china_today_str

            usage = db.session.query(AnonUsage.tool_id, AnonUsage.count).filter_by(
                anon_id=g.anon_id, day=china_today_str()
            )
            anonymous_remaining = {
                key: max(0, app.config["ANON_FREE_LIMIT"] - count) for key, count in usage
            }
        return render_template(
            "index.html",
            anonymous_remaining=anonymous_remaining,
            tools=tools,
            groups=groups,
            categories=categories,
            category_meta=CATEGORY_META,
            category_counts=category_counts,
        )

    @app.get("/privacy")
    def privacy():
        return render_template("privacy.html")

    @app.get("/terms")
    def terms():
        return render_template("terms.html")

    return app


# -----------------------------------------------------------------------------
# internals
# -----------------------------------------------------------------------------
class ChinaTimeFormatter(logging.Formatter):
    """Format process logs in China Standard Time with an explicit offset."""

    def formatTime(  # noqa: N802
        self,
        record: logging.LogRecord,
        datefmt: str | None = None,
    ) -> str:
        local = datetime.fromtimestamp(record.created, CHINA_TIMEZONE)
        return local.strftime(datefmt) if datefmt else local.isoformat(timespec="milliseconds")


def _setup_logging(app: Flask) -> None:
    level = logging.DEBUG if app.config.get("DEBUG") else logging.INFO
    formatter = ChinaTimeFormatter(
        "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S%z",
    )
    logging.basicConfig(
        level=level,
        handlers=[logging.StreamHandler()],
    )
    root_logger = logging.getLogger()
    root_logger.setLevel(level)
    for handler in {*root_logger.handlers, *app.logger.handlers}:
        handler.setFormatter(formatter)


def _ensure_tool_external_url_column(app: Flask) -> None:
    """Lightweight migration: `db.create_all()` never alters existing tables,
    so add the `tools.external_url` column on databases created before the
    AI 作图 external-entry change (SQLite only; idempotent)."""
    from sqlalchemy import inspect as sa_inspect, text  # noqa: PLC0415

    try:
        insp = sa_inspect(db.engine)
        if "tools" not in insp.get_table_names():
            return
        columns = {col["name"] for col in insp.get_columns("tools")}
        if "external_url" in columns:
            return
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE tools ADD COLUMN external_url VARCHAR(255) NOT NULL DEFAULT ''"))
        app.logger.info("Migrated tools table: added external_url column")
    except Exception as exc:  # noqa: BLE001
        app.logger.warning("tools.external_url migration skipped: %s", exc)


def _ensure_user_nickname_column(app: Flask) -> None:
    """Lightweight migration: add `users.nickname` on databases created before
    the nickname feature (SQLite/PostgreSQL; idempotent)."""
    from sqlalchemy import inspect as sa_inspect, text  # noqa: PLC0415

    try:
        insp = sa_inspect(db.engine)
        if "users" not in insp.get_table_names():
            return
        columns = {col["name"] for col in insp.get_columns("users")}
        if "nickname" in columns:
            return
        with db.engine.begin() as conn:
            conn.execute(text("ALTER TABLE users ADD COLUMN nickname VARCHAR(80)"))
        app.logger.info("Migrated users table: added nickname column")
    except Exception as exc:  # noqa: BLE001
        app.logger.warning("users.nickname migration skipped: %s", exc)


def _init_extensions(app: Flask) -> None:
    # Trust X-Forwarded-For/X-Forwarded-Proto only when the app sits behind a
    # known reverse proxy (Nginx / Cloudflare). Without this, a client could
    # spoof X-Forwarded-For to bypass IP rate limits or poison usage logs.
    # PROXY_FIX_COUNT is the number of trusted proxy hops; 0 disables it.
    proxy_hops = int(os.environ.get("PROXY_FIX_COUNT", "0") or "0")
    if proxy_hops > 0:
        from werkzeug.middleware.proxy_fix import ProxyFix  # noqa: PLC0415

        app.wsgi_app = ProxyFix(app.wsgi_app, x_for=proxy_hops, x_proto=proxy_hops, x_host=1)

    # Resolve SQLite path to the app's instance_path if user didn't override.
    # Skip for in-memory DB (used on Vercel / read-only FS), absolute paths,
    # and when VERCEL env var is detected.
    uri = app.config["SQLALCHEMY_DATABASE_URI"]
    if (
        uri.startswith("sqlite:///")
        and not uri.startswith("sqlite:////")
        and not _ON_VERCEL
        and not _is_readonly_fs
        and ":memory:" not in uri
    ):
        # relative path -> anchor on instance_path
        rel = uri[len("sqlite:///"):]
        target = Path(app.instance_path) / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        app.config["SQLALCHEMY_DATABASE_URI"] = f"sqlite:///{target.as_posix()}"

    db.init_app(app)
    migrate.init_app(app, db, directory=str(Path(app.root_path) / "migrations"))
    try:
        with app.app_context():
            if app.config.get("AUTO_CREATE_SCHEMA", True):
                from sqlalchemy import text  # noqa: PLC0415

                try:
                    # Cheap existence probe: avoids create_all() reflection on
                    # every cold start when the schema is already present.
                    db.session.execute(text("SELECT 1 FROM users LIMIT 1")).scalar()
                except Exception:  # noqa: BLE001
                    db.create_all()
                # The probe leaves the session transaction open, which holds an
                # ACCESS SHARE lock on `users` and can deadlock the very next
                # DDL (e.g. the nickname migration) across gunicorn workers.
                db.session.rollback()
            _ensure_tool_external_url_column(app)
            _ensure_user_nickname_column(app)
            db.session.rollback()
            apply_runtime_settings(app, force=True)
            db.session.rollback()
    except Exception:
        app.logger.warning(
            "Database unavailable at boot; continuing without schema/runtime settings",
            exc_info=True,
        )
        app.config["_BOOT_DB_FAILED"] = True

    login_manager.init_app(app)

    @login_manager.user_loader
    def load_user(user_id: str):  # noqa: ANN001
        from auth.session_service import load_web_user
        return load_web_user(user_id)

    csrf.init_app(app)
    limiter.init_app(app)

    # ensure an anon_id is set on every request
    @app.before_request
    def _ensure_anon_id():  # noqa: ANN202
        from auth.decorators import ensure_anon_id

        try:
            # Keep all workers in sync with settings saved from the admin panel.
            apply_runtime_settings(app)
            if request.blueprint == "mobile_api":
                return None
            g.anon_id = ensure_anon_id()
        except Exception:  # noqa: BLE001
            # DB-backed request setup must never take the whole site down.
            if not app.config.get("_REQUEST_DB_FAILURE_LOGGED"):
                app.logger.warning(
                    "Database unavailable during request setup; continuing with defaults",
                    exc_info=True,
                )
                app.config["_REQUEST_DB_FAILURE_LOGGED"] = True
            g.anon_id = uuid.uuid4().hex


def _register_blueprints(app: Flask) -> None:
    # Register domain metadata before development db.create_all() in _seed_admin.
    from tools.reimbursement.models import ReimbursementAudit  # noqa: F401
    from tools.reimbursement.mobile_models import UploadReceipt  # noqa: F401
    from auth.mobile_routes import binding_bp, mobile_bp

    app.register_blueprint(auth_bp)
    from auth.email_routes import security_bp
    app.register_blueprint(security_bp)
    app.register_blueprint(binding_bp)
    app.register_blueprint(mobile_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(customer_projects_bp)
    app.register_blueprint(customer_projects_api_bp)


def _register_error_handlers(app: Flask) -> None:
    def _wants_json_error() -> bool:
        return (
            request.path.startswith("/api/")
            or request.accept_mimetypes.best == "application/json"
            or request.is_json
        )

    @app.errorhandler(401)
    def unauthorized(err):
        if _wants_json_error():
            return jsonify(error={"code": "AUTHENTICATION_REQUIRED", "message": "请先登录。"}), 401
        return redirect(url_for("auth.login", next=request.path))

    @app.errorhandler(400)
    def bad_request(err):
        if _wants_json_error():
            return jsonify(error="请求格式不正确"), 400
        return render_template("errors/400.html"), 400

    @app.errorhandler(403)
    def forbidden(err):
        if _wants_json_error():
            return jsonify(error="没有权限"), 403
        return render_template("errors/403.html"), 403

    @app.errorhandler(404)
    def not_found(err):
        if _wants_json_error():
            return jsonify(error="页面不存在"), 404
        return render_template("errors/404.html"), 404

    @app.errorhandler(413)
    def too_large(err):
        msg = f"文件太大，单文件最大 {app.config['MAX_UPLOAD_MB']} MB"
        if _wants_json_error():
            return jsonify(error=msg), 413
        return make_response(render_template("errors/413.html", limit_mb=app.config["MAX_UPLOAD_MB"]), 413)

    @app.errorhandler(429)
    def too_many(err):
        if _wants_json_error():
            return jsonify(error="请求过于频繁，请稍后再试"), 429
        return render_template("errors/429.html"), 429

    @app.errorhandler(500)
    def server_error(err):
        app.logger.exception("Unhandled error: %s", err)
        if _wants_json_error():
            return jsonify(error="服务器内部错误"), 500
        return render_template("errors/500.html"), 500


def _register_context(app: Flask) -> None:
    @app.template_filter("china_time")
    def china_time_filter(value, fmt: str = "%Y-%m-%d %H:%M:%S"):  # noqa: ANN001
        local = to_china_time(value)
        return local.strftime(fmt) if local else "—"

    @app.template_filter("static_url")
    def static_url_filter(filename: str) -> str:  # noqa: ANN001
        """Static URL with a cache-busting version query.

        /static/ assets are served with a long immutable cache (see
        deploy/nginx.conf). Bumping APP_VERSION (or passing ?v=) forces
        browsers to refetch after a release instead of silently running stale
        JS/CSS.
        """
        version = app.config.get("APP_VERSION") or "dev"
        return f"{url_for('static', filename=filename)}?v={version}"

    @app.context_processor
    def inject_globals():  # noqa: ANN202
        from auth.decorators import remaining_for
        from customer_projects.permissions import module_available

        def _remaining_for(tool_id: str) -> int:
            return remaining_for(tool_id)

        def workspace_tools():
            # Called only by the shared HTML shell, never APIs or standalone mail.
            if not request.url_rule or not db.session.is_active or app.config.get("_BOOT_DB_FAILED"):
                return []
            try:
                return list_enabled_tools()
            except SQLAlchemyError:
                # A missing directory must not prevent error pages from rendering.
                app.logger.warning("Workspace directory unavailable")
                return []

        try:
            gallery = urlsplit(str(app.config.get("AI_IMAGE_EXTERNAL_URL") or "").strip())
            _ = gallery.port  # Reject malformed port numbers as well as invalid hosts.
        except ValueError:
            gallery = urlsplit("")
        gallery_origin = ""
        if gallery.hostname and not gallery.username and not gallery.password and (
            gallery.scheme == "https"
            or (gallery.scheme == "http" and gallery.hostname in {"127.0.0.1", "localhost", "::1"})
        ):
            gallery_origin = urlunsplit((gallery.scheme, gallery.netloc, "", "", ""))

        try:
            customer_projects_available = module_available()
        except Exception:  # noqa: BLE001
            # A database outage must not break the public homepage.
            customer_projects_available = False

        return {
            "site_name": app.config["SITE_NAME"],
            "site_tagline": app.config["SITE_TAGLINE"],
            "current_user": current_user,
            "is_admin": current_user.is_authenticated and getattr(current_user, "is_admin", False),
            "remaining_for": _remaining_for,
            "workspace_tools": workspace_tools,
            "gallery_origin": gallery_origin,
            "now": china_now,
            "customer_projects_available": customer_projects_available,
        }

    @app.after_request
    def _no_store_private_pages(response):
        """Never cache authenticated or admin pages (stale CSRF tokens break forms)."""
        if current_user.is_authenticated or (request.endpoint or "").startswith("admin."):
            response.headers["Cache-Control"] = "private, no-store, max-age=0"
            response.headers["Vary"] = "Cookie"
        return response


def _register_cli(app: Flask) -> None:
    @app.cli.command("auth-mail-dispatch")
    def auth_mail_dispatch():
        """Send at most 20 queued authentication mails; print counts only."""
        import json
        from auth.email_service import dispatch
        from shared.mail import MailError
        try:
            print(json.dumps(dispatch()))
        except MailError:
            print("AUTH_MAIL_NOT_READY")
            raise SystemExit(1)

    @app.cli.command("auth-mail-check")
    def auth_mail_check():
        from auth.email_service import ready
        print("AUTH_MAIL_READY" if ready() else "AUTH_MAIL_NOT_READY")
        if not ready():
            raise SystemExit(1)

    @app.cli.command("create-admin")
    def create_admin():  # noqa: ANN202
        """Create the bootstrap admin from env vars if missing."""
        with app.app_context():
            _seed_admin(app, force=False)
            print("admin check done")

    @app.cli.command("list-tools")
    def list_tools_cmd():  # noqa: ANN202
        with app.app_context():
            for t in list_enabled_tools():
                print(f"- {t.id:15s} {t.name:20s} {t.route} (enabled={t.enabled})")

    @app.cli.command("check-gallery-integration")
    def check_gallery_integration_cmd():  # noqa: ANN202
        """Validate bridge settings without printing any secret values."""
        from utils.integration_check import gallery_integration_checks

        checks = gallery_integration_checks(app)
        for check in checks:
            print(f"[{'PASS' if check.ok else 'FAIL'}] {check.name}: {check.message}")
        if not all(check.ok for check in checks):
            raise SystemExit(1)


def _seed_admin(app: Flask, force: bool = False) -> None:
    """Idempotently create the bootstrap admin."""
    with app.app_context():
        email = app.config["ADMIN_EMAIL"]
        password = app.config["ADMIN_PASSWORD"]
        existing = db.session.query(User).filter_by(email=email).one_or_none()
        if existing is not None:
            if force and not existing.is_admin:
                existing.is_admin = True
                db.session.commit()
            return
        if not email or not password:
            app.logger.warning("ADMIN_EMAIL / ADMIN_PASSWORD not set, skipping bootstrap admin")
            return
        admin = User(email=email, is_admin=True, is_active_user=True)
        admin.set_password(password)
        db.session.add(admin)
        db.session.commit()
        app.logger.info("Bootstrap admin created: %s", email)


# Allow `gunicorn app:app`
app = create_app()


if __name__ == "__main__":
    import os
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "5000"))
    debug = os.environ.get("FLASK_ENV", "production") in {"development", "dev"}
    app.run(host=host, port=port, debug=debug, use_reloader=False)
