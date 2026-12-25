from pypdf import PdfWriter

from tools.pdf_workspace import create_pdf_tool


def merge(readers, check, stats):
    writer = PdfWriter()
    for reader in readers:
        for page in reader.pages:
            check()
            writer.add_page(page)
    yield writer, "合并结果"


tool_bp = create_pdf_tool("pdf_merge", merge)
