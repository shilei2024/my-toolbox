"""Server-side workspace contracts. Run with the repository's isolated test setup."""
import re
import unittest
from unittest.mock import patch

from app import create_app
from config import Config
from extensions import db
from models import AnonUsage, Tool, UserUsage
from tools import list_enabled_tools
from utils.helpers import china_today_str


class WorkspaceConfig(Config):
    TESTING = True
    SQLALCHEMY_DATABASE_URI = "sqlite:///:memory:"
    AI_IMAGE_EXTERNAL_URL = "https://gallery.example.test/create"
    CUSTOMER_PROJECTS_ENABLED = False
    ANON_FREE_LIMIT = 7


class WorkspaceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch("app.get_config", return_value=WorkspaceConfig):
            cls.app = create_app()

    def setUp(self):
        self.client = self.app.test_client()

    def html(self, path="/"):
        response = self.client.get(path)
        self.assertEqual(response.status_code, 200)
        return response.get_data(as_text=True)

    def test_home_and_search_use_visible_registry(self):
        body = self.html()
        with self.app.test_request_context("/"):
            ids = {item.id for item in list_enabled_tools()}
        self.assertEqual(set(re.findall('data-tool="([^"]+)"', body)), ids)
        self.assertEqual(set(re.findall('data-key="([^"]+)"', body)), ids)
        self.assertIn('href="https://gallery.example.test/tasks"', body)
        for private in ("fcst_merge", "reimbursement", "客户项目工作台"):
            self.assertNotIn(private, body)
        self.assertNotIn("设计预览", body)
        self.assertNotIn('href="/admin/"', body)

    def test_session_allowance_is_read_only(self):
        self.assertIn("可试用 7 次", self.html())
        with self.client.session_transaction() as session:
            anonymous_id = session["anon_id"]
        with self.app.app_context():
            db.session.add(AnonUsage(anon_id=anonymous_id, tool_id="pdf_merge",
                                    day=china_today_str(), count=2))
            db.session.commit()
        for _ in range(2):
            card = self.html().split('data-tool="pdf_merge"', 1)[1].split("</article>", 1)[0]
            self.assertIn("可试用 5 次", card)
        with self.app.app_context():
            self.assertEqual(db.session.query(AnonUsage).one().count, 2)
            self.assertEqual(db.session.query(UserUsage).count(), 0)

    def test_disabled_tool_excluded_from_shell_and_home(self):
        with self.app.app_context():
            tool = db.session.get(Tool, "pdf_split")
            tool.enabled = False
            db.session.commit()
            try:
                for path in ("/", "/login", "/tools/pdf-merge"):
                    page = self.html(path)
                    self.assertNotIn('data-key="pdf_split"', page)
                    self.assertNotIn('data-tool="pdf_split"', page)
                    self.assertIn('data-key="pdf_merge"', page)
            finally:
                tool.enabled = True
                db.session.commit()

    def test_no_tools_or_gallery(self):
        with patch("app.list_enabled_tools", return_value=[]), patch.dict(
            self.app.config, AI_IMAGE_EXTERNAL_URL=""
        ):
            body = self.html()
            self.assertIn("暂无可用工具", body)
            self.assertNotIn('href="/gallery"', body)
            self.assertNotIn('class="mv-space mv-create"', body)
            self.assertNotIn('href="/tasks"', body)
