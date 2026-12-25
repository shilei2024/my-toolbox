"""Offline performance fixture. Use a clean git archive, never a configured checkout."""
import os
from pathlib import Path
import secrets
import sys
import tempfile
import time

started = time.perf_counter()
root = Path.cwd()
if not (root / "app.py").is_file() or any((root / name).exists() for name in (".git", ".env")):
    raise SystemExit("Run from a clean archive")
for key in list(os.environ):
    if key.upper() not in "PATH SYSTEMROOT WINDIR TEMP TMP USERPROFILE LOCALAPPDATA COMSPEC APPDATA SYSTEMDRIVE".split():
        del os.environ[key]


def offline(event, args):
    if event == "socket.connect":
        raise RuntimeError("Offline test only")


sys.addaudithook(offline)
with tempfile.TemporaryDirectory() as directory:
    temp = Path(directory)
    uri = "sqlite:///" + (temp / "test.db").as_posix()
    os.environ.update(DATABASE_URL=uri, SECRET_KEY=secrets.token_hex(32),
                      ADMIN_PASSWORD=secrets.token_hex(24), FLASK_ENV="production",
                      ANON_FREE_LIMIT="500", VERCEL="1")
    sys.path.insert(0, str(root))
    import dotenv
    dotenv.load_dotenv = lambda *args, **kwargs: False
    from config import Config
    Config.UPLOAD_DIR = temp / "uploads"
    Config.INSTANCE_DIR = temp / "instance"
    Config.RATELIMIT_ENABLED = False
    if Config.SQLALCHEMY_DATABASE_URI != uri:
        raise RuntimeError("Isolation failed")
    from app import app
    from extensions import db
    from flask import request
    from sqlalchemy import event
    from werkzeug.serving import make_server

    app._fx_cache = dict(rates={"USD": 1, "CNY": 7}, updated="", ts=time.time())
    static_queries = []

    def count_queries(conn, cursor, statement, parameters, context, many):
        static_queries.append(1)

    @app.after_request
    def local_only(response):
        if request.endpoint == "static":
            response.headers["Cache-Control"] = "public, max-age=604800, immutable"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data: blob:; frame-src 'self' blob:; object-src 'none'"
        )
        return response

    with app.app_context():
        event.listen(db.engine, "before_cursor_execute", count_queries)
        with app.test_client() as client:
            with client.get("/static/js/mavis.js") as response:
                assert response.status_code == 200
        event.remove(db.engine, "before_cursor_execute", count_queries)

    with make_server("127.0.0.1", 0, app, threaded=True) as server:
        print("LAB", server.server_port, round((time.perf_counter() - started) * 1000, 2),
              len(static_queries), flush=True)
        import threading
        threading.Thread(target=lambda: (sys.stdin.readline(), server.shutdown()), daemon=True).start()
        server.serve_forever()
    with app.app_context():
        db.engine.dispose()
