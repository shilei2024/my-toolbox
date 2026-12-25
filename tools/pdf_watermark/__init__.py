import io
import logging
from pathlib import Path

from reportlab.lib.colors import Color
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
from flask import request
from pypdf import PdfReader, PdfWriter

from tools.pdf_workspace import create_pdf_tool
from utils.tool_results import BatchError

logger = logging.getLogger(__name__)


# Cache for registered reportlab fonts (registering the same name twice raises).
_FONT_REGISTERED: set[str] = set()

# Candidate CJK + Latin fonts, tried in order. The first that loads wins.
# The optional Noto Sans SC file is provisioned separately on Linux.
_FONT_CANDIDATES = [
    ("bundled-noto", str(Path(__file__).resolve().parent.parent.parent / "static" / "fonts" / "NotoSansSC-Regular.ttf")),
    ("msyh",   "C:/Windows/Fonts/msyh.ttc"),     # Microsoft YaHei (Windows, CJK)
    ("simhei", "C:/Windows/Fonts/simhei.ttf"),    # SimHei (Windows, CJK)
    ("simsun", "C:/Windows/Fonts/simsun.ttc"),    # SimSun (Windows, CJK)
    ("arial",  "C:/Windows/Fonts/arial.ttf"),      # Arial (Windows, Latin)
    ("noto",   "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"),
    ("wqy",    "/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc"),
    ("pingfang", "/System/Library/Fonts/PingFang.ttc"),
]
# Built-in fallback name (Helvetica — Latin only, always available in reportlab).
_FALLBACK_FONT = "Helvetica"


def _resolve_font() -> str:
    """Register and return a usable reportlab font name (CJK-capable when possible)."""
    for name, path in _FONT_CANDIDATES:
        if name in _FONT_REGISTERED:
            return name
        try:
            pdfmetrics.registerFont(TTFont(name, path))
            _FONT_REGISTERED.add(name)
            logger.debug("pdf_watermark: using font %s", name)
            return name
        except Exception:  # noqa: BLE001
            continue
    return _FALLBACK_FONT  # Helvetica, always available — Latin only


def _hex_to_rgb(text: str, default=(0.53, 0.53, 0.53)):
    """Parse '#RRGGBB' → (r, g, b) floats 0–1. Falls back to default."""
    text = (text or "").strip().lstrip("#")
    if len(text) == 6:
        try:
            r = int(text[0:2], 16) / 255
            g = int(text[2:4], 16) / 255
            b = int(text[4:6], 16) / 255
            return (r, g, b)
        except ValueError:
            return default
    return default


# ---------------------------------------------------------------------------
# Watermark page rendering (reportlab → transparent text on a PDF page)
# ---------------------------------------------------------------------------
def render_watermark_page(
    text: str,
    page_width: float,
    page_height: float,
    font_size: int = 60,
    color_hex: str = "#888888",
    opacity: int = 80,
    rotation_deg: float = 45,
) -> bytes:
    """Draw watermark text on a transparent PDF page matching ``page_width``
    × ``page_height``. Returns the PDF bytes.

    The page has NO background fill, so when pypdf merges it the original
    page content stays fully visible — only the text is overlaid.
    """
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(page_width, page_height))

    font_name = _resolve_font()
    r, g, b = _hex_to_rgb(color_hex)
    alpha = max(0.0, min(1.0, opacity / 255.0))

    c.saveState()
    c.setFillColor(Color(r, g, b, alpha=alpha))
    c.setFont(font_name, font_size)

    # Move to page center, rotate, draw centered text.
    c.translate(page_width / 2, page_height / 2)
    c.rotate(rotation_deg)
    c.drawCentredString(0, -font_size / 4, text)
    c.restoreState()

    c.showPage()
    c.save()
    return buf.getvalue()

def watermark(readers, check, stats):
    text = request.form.get("text", "").strip()
    if not text or len(text) > 100:
        raise BatchError("水印文字需为 1 至 100 个字符。")
    face = pdfmetrics.getFont(_resolve_font()).face
    glyphs = getattr(face, "charToGlyph", None)
    if glyphs is None:
        try:
            text.encode("cp1252")
        except UnicodeEncodeError:
            raise BatchError("当前字体不支持这些字符，请更换水印文字。") from None
    elif any(not glyphs.get(ord(char)) for char in text if not char.isspace()):
        raise BatchError("水印含当前字体不支持的字符，请更换文字。")
    try:
        size = max(12, min(int(request.form.get("font_size", "60")), 200))
        opacity = max(10, min(int(request.form.get("opacity", "80")), 255))
        rotation = max(-180, min(float(request.form.get("rotation", "45")), 180))
    except ValueError:
        raise BatchError("请检查水印字号、浓度及角度。") from None
    color = request.form.get("color", "#888888")
    writer = PdfWriter(clone_from=readers[0])
    cache = {}
    for page in writer.pages:
        check()
        box = page.cropbox
        w, h = float(box.width), float(box.height)
        key = (w, h, page.rotation)
        if key not in cache:
            overlay = render_watermark_page(text, w, h, size, color, opacity, rotation + page.rotation)
            cache[key] = PdfReader(io.BytesIO(overlay)).pages[0]
        page.merge_translated_page(cache[key], float(box.left), float(box.bottom))
    stats.update(page_count=len(writer.pages))
    yield writer, "水印结果"


tool_bp = create_pdf_tool("pdf_watermark", watermark)
