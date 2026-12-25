from flask import request
from pypdf import PdfWriter

from tools.pdf_workspace import create_pdf_tool, parse_ranges
from utils.tool_results import BatchError
from utils.pdf_limits import enforce_pdf_page_count


def split(readers, check, stats):
    reader = readers[0]
    specs = [s.strip() for s in request.form.get("ranges", "").split(";") if s.strip()]
    if not specs:
        raise BatchError("请填写页码范围。")
    enforce_pdf_page_count(len(specs))
    total = 0
    for i, spec in enumerate(specs, 1):
        pages = parse_ranges(spec, len(reader.pages), ordered=request.form.get("ordered") == "1")
        total += len(pages)
        enforce_pdf_page_count(total)
        writer = PdfWriter()
        for n in pages:
            check()
            writer.add_page(reader.pages[n - 1])
        yield writer, f"第 {i} 段 · {spec}"


tool_bp = create_pdf_tool("pdf_split", split)
