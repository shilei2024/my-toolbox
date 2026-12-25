"""Data converter — CSV ↔ JSON ↔ Excel (.xlsx) ↔ TSV."""
from __future__ import annotations

import csv
import io
import json
import uuid
from pathlib import Path

from flask import Blueprint, current_app, jsonify, render_template, request, send_file

from auth.decorators import commit_usage, remaining_for, require_usage
from extensions import limiter
from utils.helpers import bind_download_to_session

tool_bp = Blueprint("data_convert", __name__)


@tool_bp.get("/")
def index():
    return render_template(
        "tools_base.html",
        tool={"id": "data_convert", "name": "数据格式转换", "icon": "bi-arrow-left-right", "color": "#0dcaf0"},
        remaining=remaining_for("data_convert"),
        body_template="tools/data_convert/_body.html",
    )


@tool_bp.post("/process")
@limiter.limit(lambda: "20/minute")
@require_usage("data_convert")
def process():
    from_format = request.form.get("from", "")
    to_format = request.form.get("to", "")
    text = request.form.get("text", "")

    if not text.strip():
        return jsonify(error="请输入数据"), 400

    try:
        # Parse input to list of dicts
        if from_format == "json":
            data = json.loads(text)
            if isinstance(data, dict):
                data = [data]
        elif from_format in ("csv", "tsv"):
            delim = "\t" if from_format == "tsv" else ","
            reader = csv.DictReader(io.StringIO(text), delimiter=delim)
            headers = reader.fieldnames or []
            if len(set(headers)) != len(headers) or not all(h.strip() for h in headers):
                return jsonify(error="列名不能为空或重复"), 400
            data = list(reader)
            if any(None in row or None in row.values() for row in data):
                return jsonify(error="数据列数与表头不一致"), 400
        else:
            return jsonify(error=f"不支持的输入格式：{from_format}"), 400

        if not data:
            return jsonify(error="解析后数据为空"), 400

        if not isinstance(data, list) or not all(isinstance(row, dict) for row in data):
            return jsonify(error="请输入对象或对象数组"), 400
        headers = list(dict.fromkeys(key for row in data for key in row))
        if to_format != "json":
            if not headers or len(headers) * len(data) > 500000 or len(headers) > 16384:
                return jsonify(error="请提供有效字段并将表格控制在 50 万单元格以内"), 400
            if any(isinstance(v, (dict, list)) for row in data for v in row.values()):
                return jsonify(error="嵌套字段请先展开再导出表格"), 400
        if to_format == "json":
            result = json.dumps(data, ensure_ascii=False, indent=2)
            commit_usage("data_convert", success=True)
            return jsonify(ok=True, result=result, mode="text")

        elif to_format in ("csv", "tsv"):
            delim = "\t" if to_format == "tsv" else ","
            buf = io.StringIO()
            writer = csv.DictWriter(buf, fieldnames=headers, delimiter=delim)
            writer.writeheader()
            writer.writerows(data)
            commit_usage("data_convert", success=True)
            return jsonify(ok=True, result=buf.getvalue(), mode="text")

        elif to_format == "xlsx":
            from openpyxl import Workbook

            wb = Workbook()
            ws = wb.active
            if any(len(str(v)) > 32767 for v in headers + [v for row in data for v in row.values()]):
                return jsonify(error="Excel 单元格文字过长"), 400
            ws.append(headers)
            for row in data:
                ws.append([row.get(h, "") for h in headers])

            buf = io.BytesIO()
            for row in ws:
                for cell in row:
                    if cell.data_type in ("f", "e"):
                        cell.data_type = "s"
            wb.save(buf)
            buf.seek(0)

            filename = f"converted_{uuid.uuid4().hex}.xlsx"
            bind_download_to_session(filename)
            upload_dir: Path = current_app.config["UPLOAD_DIR"]
            upload_dir.mkdir(parents=True, exist_ok=True)
            target = upload_dir / filename
            target.write_bytes(buf.getvalue())

            commit_usage("data_convert", success=True)
            return jsonify(
                ok=True,
                url=f"/tools/data-convert/download/{filename}",
                filename=filename,
                size=target.stat().st_size,
                mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                mode="file",
            )
        else:
            return jsonify(error=f"不支持的输出格式：{to_format}"), 400

    except json.JSONDecodeError as e:
        commit_usage("data_convert", success=False, message=str(e))
        return jsonify(error=f"JSON 解析失败：{e}"), 400
    except Exception:
        commit_usage("data_convert", success=False, message="表格转换失败")
        return jsonify(error="无法导出，请检查数据类型及非法字符"), 400


@tool_bp.get("/download/<filename>")
def download(filename: str):
    from utils.helpers import safe_download_path
    upload_dir: Path = current_app.config["UPLOAD_DIR"]
    target = safe_download_path(upload_dir, filename)
    if target is None or not target.exists():
        return jsonify(error="文件不存在"), 404
    return send_file(target, as_attachment=True)
