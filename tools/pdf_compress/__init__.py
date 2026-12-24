from flask import request
from pypdf import PdfWriter

from tools.pdf_workspace import create_pdf_tool
from utils.tool_results import BatchError


def compress(readers, check, stats):
    level = request.form.get("level", "medium")
    if level not in {"light", "medium", "aggressive"}:
        raise BatchError("压缩等级无效。")
    writer = PdfWriter(clone_from=readers[0])
    for page in writer.pages:
        check()
        if level == "light" and page.get("/Contents") is not None:
            stream = page["/Contents"]
            if hasattr(stream, "get") and stream.get("/Filter"):
                continue
        page.compress_content_streams()
    if level == "aggressive":
        # pypdf 4.3.1 returns a copy from metadata. Clear the writer's Info dictionary.
        if writer._info is not None:
            writer._info.clear()
        writer.root_object.pop("/Metadata", None)
    yield writer, "压缩结果"


tool_bp = create_pdf_tool("pdf_compress", compress)
