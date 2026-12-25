from flask import request
from pypdf import PdfWriter

from tools.pdf_workspace import create_pdf_tool, parse_ranges
from utils.tool_results import BatchError


def rotate(readers, check, stats):
    try:
        angle = int(request.form.get("angle", "90"))
    except ValueError:
        raise BatchError("旋转角度无效。") from None
    if angle not in {90, 180, 270}:
        raise BatchError("请选择 90°、180° 或 270°。")
    reader = readers[0]
    total = len(reader.pages)
    scope = request.form.get("scope", "all")
    if scope not in {"all", "custom"}:
        raise BatchError("旋转范围无效。")
    pages = parse_ranges(request.form.get("ranges", ""), total) if scope == "custom" else range(1, total + 1)
    writer = PdfWriter(clone_from=reader)
    for n in pages:
        check()
        writer.pages[n - 1].rotate(angle)
    stats.update(total_pages=total, rotated_pages=len(pages), angle=angle)
    yield writer, "旋转结果"


tool_bp = create_pdf_tool("pdf_rotate", rotate)
