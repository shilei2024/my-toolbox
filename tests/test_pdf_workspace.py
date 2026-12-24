"""PDF workspace contract tests. Use the repository's isolated test environment."""
import io
import re
import secrets
import tempfile
import time
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

import fitz
from PIL import Image
from pypdf import PdfReader, PdfWriter
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen.canvas import Canvas

from app import create_app
from extensions import db
from models import AnonUsage, Tool, User, UserUsage
from auth import session_service
from tests.test_workspace_ui import WorkspaceConfig
from utils import tool_results


def sample(pages=3, rich=False):
    buf = io.BytesIO()
    pdf = Canvas(buf, pagesize=(540, 760))
    pdf.setAuthor("example-author")
    for number in range(1, pages + 1):
        pdf.drawString(40, 650, f"PAGE-{number}")
        if rich and number == 1:
            pdf.bookmarkPage("first")
            pdf.addOutlineEntry("Overview", "first")
            pdf.acroForm.textfield(name="review", value="yes", x=35, y=40)
            pdf.textAnnotation("review note", Rect=(35, 120, 80, 155))
            pdf.drawImage(ImageReader(Image.new("RGB", (32, 32), "red")), 100, 300)
            pdf.setFont("Symbol", 16)
            pdf.drawString(40, 520, "αβγ")
        pdf.showPage()
    pdf.save()
    return buf.getvalue()


def upload(data):
    return io.BytesIO(data), "sample.pdf"


class PdfWorkspaceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.tmp.cleanup)

        class Local(WorkspaceConfig):
            UPLOAD_DIR = Path(cls.tmp.name)
            RATELIMIT_ENABLED = False
            WTF_CSRF_ENABLED = True

        with patch("app.get_config", return_value=Local):
            cls.app = create_app()

    def setUp(self):
        self.client = self.app.test_client()
        self.body = self.client.get("/tools/pdf-rotate").get_data(as_text=True)
        token = re.search('name="csrf-token" content="([^"]+)"', self.body)[1]
        self.owner = re.search('data-owner="([^"]+)"', self.body)[1]
        self.headers = {"Accept": "application/json", "X-CSRFToken": token, "X-Workspace": self.owner}

    def post(self, tool="rotate", path="process", key=None, **params):
        headers = dict(self.headers)
        if key:
            headers["Idempotency-Key"] = key
        return self.client.post(f"/tools/pdf-{tool}/{path}", data=params, headers=headers)

    def process(self, tool="rotate", **params):
        response = self.post(tool, **params)
        self.assertEqual(response.status_code, 200, response.json)
        return response.json

    def content(self, result):
        response = self.client.get(result["url"])
        self.assertEqual(response.status_code, 200)
        self.assertIn("no-store", response.cache_control.to_header())
        with response:
            return response.data

    def count(self):
        with self.client.session_transaction() as s:
            aid = s["anon_id"]
        with self.app.app_context():
            return sum(r.count for r in AnonUsage.query.filter_by(anon_id=aid))

    def test_chain_preserves_original_and_rotates_selected_pages(self):
        first = self.process(pdf=upload(sample()), scope="custom", ranges="2-3", angle="90")
        original = self.content(first)
        second = self.process("watermark", source=first["filename"], text="TEST")
        self.assertEqual(original, self.content(first))
        doc = PdfReader(io.BytesIO(self.content(second)))
        self.assertEqual([p.rotation for p in doc.pages], [0, 90, 90])
        self.assertTrue(all("TEST" in p.extract_text() for p in doc.pages))
        self.assertEqual(self.count(), 2)
        url = second["url"].replace("/download/", "/preview/") + "/2"
        self.assertEqual(self.client.get(url).mimetype, "image/png")
        self.assertEqual(self.app.test_client().get(url).status_code, 404)

    def test_batch_25_outputs_reorder_reuse_and_download(self):
        batch = self.process("split", pdf=upload(sample(25)), ranges=";".join(map(str, range(1, 26))))
        self.assertEqual(len(batch["files"]), 25)
        with zipfile.ZipFile(io.BytesIO(self.content({"url": batch["archive"]}))) as z:
            self.assertEqual(len(z.namelist()), 25)
            self.assertIsNone(z.testzip())
        self.assertEqual(self.app.test_client().get(batch["archive"]).status_code, 404)
        for n, item in enumerate(batch["files"], 1):
            reader = PdfReader(io.BytesIO(self.content(item)))
            self.assertIn(f"PAGE-{n}", reader.pages[0].extract_text())
        self.assertEqual(self.count(), 1)
        files = batch["files"]
        result = self.process("merge", source=[files[1]["filename"], "upload", files[0]["filename"]],
                              pdfs=upload(sample(1)), order="2,1,0")
        split = self.process("split", ranges="3,1", ordered="1", source=result["filename"])
        text = [p.extract_text().strip() for p in PdfReader(io.BytesIO(self.content(split))).pages]
        self.assertEqual(text, ["PAGE-2", "PAGE-1"])

    def test_corrupt_protected_and_ranges_do_not_charge(self):
        writer = PdfWriter()
        writer.add_blank_page(500, 600)
        writer.encrypt("test")
        buf = io.BytesIO()
        writer.write(buf)
        for data in [b"%PDF- broken", b"NOT PDF", buf.getvalue(), sample(201)]:
            self.assertEqual(self.post(pdf=upload(data)).status_code, 400)
        for spec in ["0,2", "1-3000000", "1-3;6", ";", "1;2;" * 105]:
            self.assertEqual(self.post("split", pdf=upload(sample()), ranges=spec).status_code, 400)
        self.assertEqual(self.post("merge", pdfs=[upload(sample()), upload(sample())],
                                   order="0,0").status_code, 400)
        self.assertEqual(self.count(), 0)

    def test_staging_failure_rolls_back_whole_batch(self):
        real = tool_results.stage_download

        def fail_second(name, data):
            if name.endswith("_1.pdf"):
                raise OSError
            return real(name, data)

        before = set(Path(self.tmp.name).glob("*.pdf"))
        with patch.object(tool_results, "stage_download", side_effect=fail_second):
            self.assertEqual(self.post("split", pdf=upload(sample()), ranges="1;2").status_code, 500)
        self.assertEqual(before, set(Path(self.tmp.name).glob("*.pdf")))
        self.assertEqual(self.count(), 0)

    def test_csrf_identity_quota_and_revocation(self):
        self.assertEqual(self.client.post("/tools/pdf-rotate/process", data={"pdf": upload(sample())}).status_code, 400)
        first = self.process(pdf=upload(sample()))
        agent = self.app.test_client()
        self.assertEqual(agent.get(first["url"]).status_code, 404)
        with self.client.session_transaction() as s:
            s["tool_generation"] = secrets.token_hex()
        self.assertEqual(self.client.get(first["url"]).status_code, 404)
        self.assertEqual(self.post(pdf=upload(sample())).status_code, 403)
        self.assertEqual(self.count(), 1)

    def test_cancel_replay_and_release(self):
        key = secrets.token_hex(16)
        self.assertTrue(self.client.post("/tools/pdf-rotate/operation", data={"mode":"cancel","key":key},
                                         headers=self.headers).json["cancelled"])
        self.assertEqual(self.post(pdf=upload(sample()), key=key).status_code, 409)
        self.assertEqual(self.count(), 0)
        key = secrets.token_hex(16)
        first = self.process(pdf=upload(sample()), key=key)
        self.assertEqual(self.post(pdf=upload(sample()), key=key).status_code, 409)
        for mode in ["status","release"]:
            result = self.client.post("/tools/pdf-rotate/operation",data={"mode":mode,"key":key},headers=self.headers)
            self.assertEqual(result.status_code, 200)
        self.assertEqual(self.client.get(first["url"]).status_code, 404)
        self.assertEqual(self.count(), 1)

    def test_expired_reference_and_limits(self):
        first = self.process(pdf=upload(sample()))
        with patch.object(tool_results, "time") as clock:
            clock.time.return_value = time.time() + 610
            self.assertEqual(self.post("compress", source=first["filename"]).status_code, 410)
            clock.time.return_value = time.time() + 1900
            self.assertEqual(self.client.get(first["url"]).status_code, 410)
        with patch.dict(self.app.config, ANON_FREE_LIMIT=1):
            self.assertEqual(self.post(source=first["filename"]).status_code, 429)
        with patch.dict(self.app.config, MAX_CONTENT_LENGTH=1400):
            self.assertEqual(self.post("compress", source=first["filename"]).status_code, 413)
        self.assertEqual(self.count(), 1)

    def test_roles_custom_limits_and_different_logins(self):
        for plan, admin in [("free", False), ("member", False), ("free", True)]:
            with self.app.test_request_context("/"):
                user = User(plan=plan, is_admin=admin, custom_limits='{"pdf_rotate":1}')
                db.session.add(user)
                db.session.commit()
                uid = user.id
                session_service.start_web_session(user, remember=False)
                from flask import session
                sid = session["_user_id"]
            self.client = self.app.test_client()
            with self.client.session_transaction() as s:
                s["_user_id"] = sid
            body = self.client.get("/tools/pdf-rotate").text
            self.headers["X-CSRFToken"] = re.search('name="csrf-token" content="([^"]+)"', body)[1]
            self.headers["X-Workspace"] = re.search('data-owner="([^"]+)"', body)[1]
            first = self.process(pdf=upload(sample(1)))
            unlimited = plan == "member" or admin
            self.assertEqual(first["remaining"], 10**9 if unlimited else 0)
            self.assertEqual(self.post(source=first["filename"]).status_code, 200 if unlimited else 429)
            with self.app.test_request_context("/"):
                self.assertEqual(UserUsage.query.filter_by(user_id=uid).one().count, 2 if unlimited else 1)
                session_service.start_web_session(db.session.get(User, uid), remember=False)
                sid2 = session["_user_id"]
                session["_user_id"] = sid
                session_service.end_web_session(uid)
            self.assertEqual(self.client.get(first["url"]).status_code, 404)
            with self.client.session_transaction() as s:
                s["_user_id"] = sid2
            self.assertEqual(self.client.get(first["url"]).status_code, 404)

    def test_disabled_source_or_action(self):
        first = self.process(pdf=upload(sample()))
        with self.app.app_context():
            tool = db.session.get(Tool, "pdf_rotate")
            tool.enabled = False
            db.session.commit()
            try:
                self.assertEqual(self.post(pdf=upload(sample())).status_code, 403)
                self.assertEqual(self.post("compress", source=first["filename"]).status_code, 403)
                self.assertNotIn('data-action="pdf_rotate"', self.client.get("/tools/pdf-merge").text)
            finally:
                tool.enabled = True
                db.session.commit()

    def test_images_symbol_font_forms_bookmarks_annotations(self):
        data = sample(2, rich=True)
        for tool, params in [("rotate",{}),("watermark",{"text":"TEST"}),("compress",{"level":"aggressive"})]:
            out = self.content(self.process(tool, pdf=upload(data), **params))
            reader = PdfReader(io.BytesIO(out))
            self.assertEqual(reader.get_fields()["review"]["/V"],"yes")
            self.assertTrue(reader.outline)
            self.assertGreaterEqual(len(reader.pages[0]["/Annots"]),2)
            if tool == "compress":
                self.assertNotIn(b"example-author",out)
            with fitz.open(stream=out, filetype="pdf") as doc:
                self.assertTrue(doc[0].get_images())
                self.assertIn("αβγ",doc[0].get_text())
                self.assertGreater(doc[0].get_pixmap().width,0)

    def test_watermark_reuse_mixed_pages_chinese(self):
        from tools import pdf_watermark
        face = pdf_watermark.pdfmetrics.getFont(pdf_watermark._resolve_font()).face
        if not all(getattr(face, "charToGlyph", {}).get(ord(c)) for c in "内部审阅"):
            self.assertEqual(self.post("watermark", pdf=upload(sample()), text="内部审阅").status_code, 400)
            self.assertEqual(self.count(), 0)
            return
        writer = PdfWriter()
        for i in range(30):
            page = writer.add_blank_page(width=(540, 640, 720)[i % 3], height=800)
            if i % 2:
                page.rotate(90)
        buf = io.BytesIO()
        writer.write(buf)
        with patch.object(pdf_watermark, "render_watermark_page", wraps=pdf_watermark.render_watermark_page) as render:
            result = self.process("watermark", pdf=upload(buf.getvalue()), text="内部审阅")
            self.assertEqual(render.call_count, 6)
        with fitz.open(stream=self.content(result), filetype="pdf") as doc:
            self.assertEqual(doc.page_count, 30)
            self.assertTrue(all("内部审阅" in page.get_text().replace(" ", "") for page in doc))

    def test_manifest_write_failure_does_not_charge(self):
        with patch.object(tool_results.json, "dump", side_effect=OSError):
            response = self.post(pdf=upload(sample()))
        self.assertEqual(response.status_code, 500)
        self.assertEqual(self.count(), 0)

    def test_no_js_multisplit_downloads_zip(self):
        resp = self.client.post("/tools/pdf-split/process",data=dict(pdf=upload(sample()),ranges="1;2"),
                                headers={"X-CSRFToken":self.headers["X-CSRFToken"]})
        self.assertEqual(resp.mimetype,"application/zip")
        with zipfile.ZipFile(io.BytesIO(resp.data)) as z:
            self.assertEqual(len(z.namelist()),2)
