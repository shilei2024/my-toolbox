"""Local, offline toolkit review only. Run in a separate interpreter."""
from __future__ import annotations

import argparse
import logging
import os
from pathlib import Path
import secrets
import sys
from tempfile import TemporaryDirectory
import threading


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=5213)
    args = parser.parse_args()
    with TemporaryDirectory(prefix="mavis-pdf-preview-") as folder:
        root = Path(folder)
        # Never inherit the site's credentials, settings, files or database.
        keep = {"PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "HOME", "USERPROFILE",
                "LOCALAPPDATA", "APPDATA", "COMSPEC", "SYSTEMDRIVE", "LANG"}
        for name in list(os.environ):
            if name.upper() not in keep:
                del os.environ[name]
        uri = "sqlite:///" + (root / "preview.db").as_posix()
        os.environ.update(DATABASE_URL=uri, SECRET_KEY=secrets.token_hex(32),
                          ADMIN_PASSWORD=secrets.token_hex(24), FLASK_ENV="production")

        def offline(event, arguments):
            if event == "socket.connect":
                raise RuntimeError("Offline preview")

        sys.addaudithook(offline)
        import dotenv
        dotenv.load_dotenv = lambda *a, **kw: False
        sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
        import config
        config.Config.UPLOAD_DIR = root / "uploads"
        config.Config.INSTANCE_DIR = root / "instance"
        config.Config.SESSION_COOKIE_NAME = "mavis_pdf_review"
        if config.Config.SQLALCHEMY_DATABASE_URI != uri:
            raise RuntimeError("Preview isolation failed")
        from app import app
        from werkzeug.serving import make_server

        if app.config["UPLOAD_DIR"] != root / "uploads" or app.config.get("_BOOT_DB_FAILED"):
            raise RuntimeError("Preview storage unavailable")
        logging.getLogger("werkzeug").setLevel(logging.ERROR)

        @app.after_request
        def local_only(response):
            response.headers["Content-Security-Policy"] = (
                "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; "
                "img-src 'self' data: blob:; frame-src 'self' blob:; object-src 'none'; frame-ancestors 'none'"
            )
            return response

        server = make_server("127.0.0.1", args.port, app, threaded=True)
        print(f"http://127.0.0.1:{server.server_port}/tools/pdf-rotate", flush=True)
        shutdown = threading.Timer(7200, server.shutdown)
        shutdown.daemon = True
        shutdown.start()
        try:
            server.serve_forever()
        finally:
            shutdown.cancel()
            server.server_close()
            with app.app_context():
                from extensions import db
                db.session.remove()
                db.engine.dispose()


if __name__ == "__main__":
    main()
