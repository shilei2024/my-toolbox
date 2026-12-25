"""Tool registry sync: stale DB rows are disabled when absent from YAML."""
from __future__ import annotations

import os
import unittest

import yaml

os.environ.setdefault("FLASK_ENV", "production")
os.environ.setdefault("DATABASE_URL", "sqlite://")

from app import app  # noqa: E402
from extensions import db  # noqa: E402
from models import Tool  # noqa: E402
from tools import sync_tool_registry  # noqa: E402


class ToolRegistrySyncTest(unittest.TestCase):
    def setUp(self) -> None:
        self.ctx = app.app_context()
        self.ctx.push()
        db.create_all()

    def tearDown(self) -> None:
        db.session.remove()
        db.drop_all()
        self.ctx.pop()

    def test_stale_tool_missing_from_yaml_is_disabled(self) -> None:
        db.session.add(
            Tool(
                id="doc-viewer",
                name="文档查看器",
                description="legacy row with no implementation",
                icon="bi-file-earmark-text",
                color="#0d6efd",
                route="/tools/doc-viewer",
                blueprint_module="tools.doc_viewer",
                enabled=True,
            )
        )
        db.session.commit()

        sync_tool_registry(app)

        tool = db.session.get(Tool, "doc-viewer")
        self.assertIsNotNone(tool)
        self.assertFalse(tool.enabled)

    def test_configured_tool_stays_enabled_after_sync(self) -> None:
        sync_tool_registry(app)
        tool = db.session.get(Tool, "pdf_merge")
        self.assertIsNotNone(tool)
        self.assertTrue(tool.enabled)

    def test_invoice_tools_are_one_card_with_legacy_route_alias(self) -> None:
        config_path = app.config["TOOLS_CONFIG_PATH"]
        config = yaml.safe_load(config_path.read_text(encoding="utf-8"))
        entries = {entry["id"]: entry for entry in config["tools"]}

        self.assertNotIn("zip_extractor", entries)
        self.assertEqual(
            entries["invoice_printer"]["route_aliases"],
            ["/tools/zip-extractor"],
        )

        rules = {rule.rule for rule in app.url_map.iter_rules()}
        self.assertIn("/tools/invoice-printer/", rules)
        self.assertIn("/tools/invoice-printer/analyze", rules)
        self.assertIn("/tools/zip-extractor/", rules)
        self.assertIn("/tools/zip-extractor/analyze", rules)

        response = app.test_client().get("/tools/zip-extractor/")
        self.assertEqual(response.status_code, 200)
        body = response.get_data(as_text=True)
        self.assertIn("发票提取与批量打印", body)
        self.assertIn('accept=".zip,.pdf', body)
        self.assertNotIn("/tools/invoice-printer/analyze", body)
        self.assertIn("ZIP、PDF、JPG、PNG", body)
        self.assertNotIn("本次可用次数", body)
        self.assertNotIn("使用提示", body)
        self.assertNotIn("只在当前浏览器本地处理", body)
        self.assertNotIn("单个 ZIP 最大", body)
        self.assertIn('/static/js/invoice-printer.js?v=', body)
        with app.test_client().get('/static/js/invoice-printer.js') as script:
            self.assertEqual(script.status_code, 200)
            body += script.get_data(as_text=True)
        self.assertIn('data-action="clear-all"', body)
        self.assertIn('data-remove-queue-id=', body)
        self.assertIn('id="ipArchiveErrors"', body)
        self.assertIn('extractArchiveLocally', body)
        self.assertIn('extractZipLevel', body)
        self.assertIn('IP_LOCAL_ZIP_MAX_DEPTH = 8', body)
        self.assertIn('IP_LOCAL_ZIP_MAX_TOTAL_BYTES = 64 * 1024 * 1024', body)
        self.assertIn('IP_LOCAL_ZIP_MAX_RATIO = 100', body)
        self.assertIn('/static/vendor/jszip/jszip-3.10.1.min.js', body)
        self.assertIn('await ensureJSZip()', body)
        self.assertNotIn('requestArchiveBatch', body)
        extraction = body.split('async function processFiles', 1)[1].split('async function extractArchives', 1)[0]
        self.assertNotIn('new FormData()', extraction)
        self.assertIn('保存全部票据到报销助手', body)
        self.assertIn('async function importRetained', body)
        self.assertNotIn('base64PDFToFile', body)
        self.assertNotIn("onclick=", body)
        self.assertNotIn("confirm(", body)
        self.assertNotIn(".tif", body)

        jszip_asset = app.test_client().get("/static/vendor/jszip/jszip-3.10.1.min.js")
        self.assertEqual(jszip_asset.status_code, 200)
        self.assertGreater(len(jszip_asset.data), 90_000)

    def test_removed_zip_extractor_card_is_disabled_during_sync(self) -> None:
        db.session.add(
            Tool(
                id="zip_extractor",
                name="批量提取PDF发票",
                description="legacy duplicate card",
                icon="bi-file-zip",
                color="#6f42c1",
                route="/tools/zip-extractor",
                blueprint_module="tools.zip_extractor",
                enabled=True,
            )
        )
        db.session.commit()

        sync_tool_registry(app)

        self.assertFalse(db.session.get(Tool, "zip_extractor").enabled)


if __name__ == "__main__":
    unittest.main()
