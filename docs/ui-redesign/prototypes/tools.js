// Static design snapshot of tools_config.yaml at 8d53877. No imports or live endpoints.
const TOOLS = [
  {
    "id": "pdf_merge",
    "name": "PDF 合并",
    "category": "pdf",
    "description": "把多个 PDF 按你拖拽的顺序合并成一个文件。",
    "restricted": false
  },
  {
    "id": "pdf_split",
    "name": "PDF 拆分",
    "category": "pdf",
    "description": "按页码范围提取页面，支持 `1-3,5,7-9` 或多段拆成多个文件。",
    "restricted": false
  },
  {
    "id": "pdf_watermark",
    "name": "PDF 加水印",
    "category": "pdf",
    "description": "给 PDF 每页盖半透明斜向文字水印，可调字号/颜色/透明度/旋转。",
    "restricted": false
  },
  {
    "id": "pdf_rotate",
    "name": "PDF 旋转",
    "category": "pdf",
    "description": "把 PDF 页面顺时针旋转 90°/180°/270°，可选全部或指定页码。",
    "restricted": false
  },
  {
    "id": "pdf_compress",
    "name": "PDF 压缩",
    "category": "pdf",
    "description": "减小 PDF 文件大小，可调压缩等级，预览压缩前后体积变化。",
    "restricted": false
  },
  {
    "id": "pdf_protect",
    "name": "PDF 解锁/加密",
    "category": "pdf",
    "description": "移除 PDF 打开密码或给 PDF 添加密码保护。",
    "restricted": false
  },
  {
    "id": "pdf_to_word",
    "name": "PDF 转 Word",
    "category": "pdf",
    "description": "把 PDF 转成可编辑的 .docx，尽量保留文字/表格/图片布局。",
    "restricted": false
  },
  {
    "id": "ai_image",
    "name": "AI 作图",
    "category": "image",
    "description": "输入一句话，AI 生成方形/横版/竖版图片（新链路 Gallery）。",
    "restricted": false
  },
  {
    "id": "image_to_pdf",
    "name": "图片转 PDF",
    "category": "pdf",
    "description": "把多张图片按顺序合并成一个 PDF 文件。",
    "restricted": false
  },
  {
    "id": "word_to_pdf",
    "name": "Word 转 PDF",
    "category": "pdf",
    "description": "上传 .docx 文件，转换为 PDF 格式。",
    "restricted": false
  },
  {
    "id": "image_compress",
    "name": "图片压缩",
    "category": "image",
    "description": "本地压缩 PNG/JPG/WebP，保留透明通道，可调质量。",
    "restricted": false
  },
  {
    "id": "image_convert",
    "name": "图片格式转换",
    "category": "image",
    "description": "PNG / JPG / WEBP / GIF / BMP 任意互转，可调 JPEG 质量。",
    "restricted": false
  },
  {
    "id": "qr_gen",
    "name": "二维码生成",
    "category": "image",
    "description": "输入文本或链接，生成可自定义颜色和尺寸的二维码 PNG。",
    "restricted": false
  },
  {
    "id": "fcst_merge",
    "name": "FCST 预测合并",
    "category": "business",
    "description": "上传 FCST 预测文件，按品号汇总每月预测，匹配料号映射表输出原厂料号/品牌。",
    "restricted": true
  },
  {
    "id": "reimbursement",
    "name": "报销助手",
    "category": "business",
    "description": "上传发票自动生成报销封面，支持应酬费/派车/出差明细，一键批量打印。",
    "restricted": true
  },
  {
    "id": "invoice_printer",
    "name": "发票提取与批量打印",
    "category": "business",
    "description": "上传ZIP、PDF或图片；安全提取压缩包内发票后，统一预览、批量打印或导出。",
    "restricted": false
  },
  {
    "id": "json_formatter",
    "name": "JSON 格式化",
    "category": "developer",
    "description": "粘贴 JSON，一键美化或压缩，自动校验格式错误。",
    "restricted": false
  },
  {
    "id": "timestamp",
    "name": "时间戳转换",
    "category": "developer",
    "description": "Unix 秒 / 毫秒 ↔ 可读日期时间，自动检测格式，显示实时时间。",
    "restricted": false
  },
  {
    "id": "base64",
    "name": "Base64 编解码",
    "category": "developer",
    "description": "文本 / 文件 / 图片 Data URI ↔ Base64 双向转换，支持图片解码预览。",
    "restricted": false
  },
  {
    "id": "url_codec",
    "name": "URL 编解码",
    "category": "developer",
    "description": "URL Encode / Decode，一键编码或解码 URL 字符串。",
    "restricted": false
  },
  {
    "id": "uuid_gen",
    "name": "UUID 生成器",
    "category": "developer",
    "description": "批量生成 UUID v1 / v4，支持大写、一键复制全部。",
    "restricted": false
  },
  {
    "id": "hash_calc",
    "name": "哈希计算",
    "category": "developer",
    "description": "计算文本或文件的 MD5 / SHA1 / SHA256 / SHA512 哈希值。",
    "restricted": false
  },
  {
    "id": "regex_tester",
    "name": "正则测试器",
    "category": "developer",
    "description": "输入正则表达式和文本，实时查看匹配结果和捕获组。",
    "restricted": false
  },
  {
    "id": "sql_formatter",
    "name": "SQL 格式化",
    "category": "developer",
    "description": "SQL 语句美化、压缩，自动检测语句数量。",
    "restricted": false
  },
  {
    "id": "markdown_preview",
    "name": "Markdown 预览",
    "category": "text",
    "description": "输入 Markdown，实时预览渲染效果，支持表格、代码块、列表。",
    "restricted": false
  },
  {
    "id": "text_dedup",
    "name": "文本去重",
    "category": "text",
    "description": "粘贴多行文本，去重、排序、统计行数。",
    "restricted": false
  },
  {
    "id": "unit_convert",
    "name": "单位换算",
    "category": "text",
    "description": "长度、重量、温度、存储容量、时间单位互转。",
    "restricted": false
  },
  {
    "id": "color_convert",
    "name": "颜色转换",
    "category": "text",
    "description": "HEX ↔ RGB ↔ HSL 颜色值互转，实时预览色块。",
    "restricted": false
  },
  {
    "id": "data_convert",
    "name": "数据格式转换",
    "category": "text",
    "description": "CSV ↔ JSON ↔ Excel(.xlsx) ↔ TSV 数据格式互转。",
    "restricted": false
  }
];
