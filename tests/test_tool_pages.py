"""Regression contracts for the public Phase 4 tool pages."""

import unittest
from html.parser import HTMLParser
from unittest.mock import patch

from app import create_app
from models import AnonUsage
from tests.test_workspace_ui import WorkspaceConfig
from tools import list_enabled_tools


class ToolMarkup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = []
        self.fields = []
        self.copies = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag in {"input", "select", "textarea"} and "name" in attrs:
            self.fields.append(attrs["name"])
        if "data-copy" in attrs:
            self.copies.append(attrs["data-copy"])


class ToolPageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with patch("app.get_config", return_value=WorkspaceConfig):
            cls.app = create_app()

    def setUp(self):
        self.client = self.app.test_client()

    def page(self, route):
        response = self.client.get(route)
        self.assertEqual(response.status_code, 200)
        return response.get_data(as_text=True)

    def test_public_catalog_renders_unique_controls_without_usage(self):
        with self.app.test_request_context("/"):
            pages = [(t.id, t.route, t.category) for t in list_enabled_tools() if t.id != "ai_image"]
        self.assertIn("pdf_merge", {key for key, _, _ in pages})
        for key, route, category in pages:
            with self.subTest(tool=key):
                html = self.page(route)
                self.assertIn(f'class="mv-tool-page" data-group="{category}" data-id="{key}"', html)
                markup = ToolMarkup()
                markup.feed(html)
                self.assertEqual(len(markup.ids), len(set(markup.ids)))
                if category in {"developer", "text"}:
                    self.assertIn("clearBtn", markup.ids)
                    self.assertTrue(markup.copies)
                    self.assertTrue(set(markup.copies).issubset(markup.ids))
                if category in {"pdf", "image"}:
                    self.assertIn("csrf_token", markup.fields)
                    for target in ("resultPreview", "errorBox", "downloadLink", "resetBtn", "busy"):
                        self.assertIn(target, markup.ids)
        with self.app.app_context():
            self.assertEqual(AnonUsage.query.count(), 0)

    def test_file_contracts_and_visitor_visibility(self):
        for path, fields in {
            "pdf-merge": {"order", "pdfs"},
            "pdf-split": {"pdf", "ranges"},
            "pdf-rotate": {"pdf", "angle", "scope", "ranges"},
            "pdf-watermark": {"pdf", "opacity", "font_size", "color", "rotation", "text"},
            "pdf-protect": {"pdf", "mode", "password"},
            "image-compress": {"image", "quality", "max_edge"},
            "image-convert": {"file", "format", "quality"},
            "qr-gen": {"text", "fg", "bg", "size", "border"},
        }.items():
            with self.subTest(path=path):
                html = self.page("/tools/" + path)
                markup = ToolMarkup()
                markup.feed(html)
                self.assertTrue(fields.issubset(markup.fields))
                self.assertNotIn('href="/tools/reimbursement"', html)
                self.assertNotIn('href="/tools/fcst-merge"', html)
                self.assertIn("今日可用 <strong>7</strong>", html)
