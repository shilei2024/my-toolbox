"""Timestamp converter — Unix ↔ datetime bidirectional. 100% Python stdlib."""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal, DecimalException

from flask import Blueprint, jsonify, render_template, request

from auth.decorators import commit_usage, remaining_for, require_usage
from extensions import limiter
from utils.helpers import CHINA_TIMEZONE

tool_bp = Blueprint("timestamp", __name__)


@tool_bp.get("/")
def index():
    return render_template(
        "tools_base.html",
        tool={"id": "timestamp", "name": "时间戳转换", "icon": "bi-clock", "color": "#20c997"},
        remaining=remaining_for("timestamp"),
        body_template="tools/timestamp/_body.html",
    )


@tool_bp.post("/process")
@limiter.limit(lambda: "30/minute")
@require_usage("timestamp")
def process():
    direction = request.form.get("direction", "ts2dt")
    raw = request.form.get("value", "").strip()
    if not raw:
        commit_usage("timestamp", success=False, message="输入为空")
        return jsonify(error="请输入时间戳或日期时间"), 400

    epoch = datetime(1970, 1, 1, tzinfo=timezone.utc)
    try:
        if direction == "ts2dt":
            number = Decimal(raw)
            if not number.is_finite() or abs(number) > 10**18:
                raise ValueError
            unit = request.form.get("unit", "auto")
            if unit == "auto":
                unit = "s" if "." in raw or abs(number) < 10**11 else ("ms" if abs(number) < 10**14 else "us")
            factor = {"s": 1000000, "ms": 1000, "us": 1}.get(unit)
            if not factor:
                raise ValueError
            dt = epoch + timedelta(microseconds=int(number * factor))
        elif direction == "dt2ts":
            dt = datetime.fromisoformat(raw)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=CHINA_TIMEZONE)
        else:
            raise ValueError
        utc = dt.astimezone(timezone.utc)
        china = utc.astimezone(CHINA_TIMEZONE)
        micros = (utc - epoch) // timedelta(microseconds=1)
        result = dict(china=china.strftime("%Y-%m-%d %H:%M:%S UTC+08:00"),
                      utc=utc.strftime("%Y-%m-%d %H:%M:%S UTC"), iso=china.isoformat(),
                      seconds=micros // 1000000, milliseconds=micros // 1000, microseconds=str(micros),
                      current_ts=int(datetime.now(timezone.utc).timestamp()))
    except (ValueError, DecimalException, OverflowError, OSError):
        commit_usage("timestamp", success=False, message="日期或时间戳无效")
        return jsonify(error="请输入有效日期或指定正确的时间戳单位"), 400
    commit_usage("timestamp", success=True)
    return jsonify(ok=True, result=result)
