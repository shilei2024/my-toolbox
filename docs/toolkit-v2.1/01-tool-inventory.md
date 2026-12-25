# 工具清单与接口对账

[总览](00-progress.md) · [整合分类](02-overlap-analysis.md) · [问题与复现](03-feature-gap-analysis.md) · [性能](04-performance-baseline.md)

本页保留 Phase 01 基线。最新状态见 [Phase 04 全量迁移表](18-upgrade-matrix.md)，其中 29 个 ID 均保留，图片新增导出路由，工具能力与早期审计有所不同。

## 统计边界

按 [YAML](../../tools_config.yaml) → [蓝图注册与别名](../../tools/__init__.py) → Python 包与模板 → [Flask 应用](../../app.py) 实际路由表 → [工作台卡片](../../templates/workspace/components.html) 交叉核对。隔离实例有 255 条路由规则，含 124 条 `/tools/` 规则。规则计数含不同方法及旧别名，不等于工具数。

| 分类 | 注册项 | 站内主地址 | 访客直达 200 | 补充 |
| --- | ---: | ---: | ---: | --- |
| pdf | 9 | 9 | 9 | 图片转 PDF 归此类 |
| image | 4 | 3 | 3 | AI 作图为同站业务模块，使用 Gallery 部署入口 |
| business | 3 | 3 | 1 | FCST 和报销未登录 302，隔离管理员 200。客户项目另计 |
| developer | 8 | 8 | 8 | 均有处理接口 |
| text | 5 | 5 | 5 | 包括颜色和单位 |
| other | 0 | 0 | 0 | 仅兜底分类 |
| 合计 | 29 | 28 | 26 | 配置诊断注册 29，导入失败 0。匿名扫描后使用记录 0 |

`tools/` 下 29 个子包中有 28 个注册内部蓝图，另一个是 `zip_extractor`。其旧模板与蓝图源码仍在，当前地址由发票蓝图承担。相反，`ai_image` 有配置但没有 Flask 工具包。客户项目、汇率及移动端见末表。导航、固定、搜索、任务、作品、账单、账号和后台按平台能力记录，不重复计为工具。

## 阅读每一行时适用的共用事实

- **地址与实现**。表内完整地址为 GET 页面，Flask 兼容末尾斜杠。内部后端均为 [tools](../../tools/) 下同 ID 的 `__init__.py`，前端是 [tools_base.html](../../templates/tools_base.html) 包含 [同名目录](../../templates/tools/) 的 `_body.html`，共用 Jinja、原生 JS、[tool-page.js](../../static/js/tool-page.js)。表内列出差异库及增加的脚本。
- **前端**。F 表示文件类表单、[文件宏](../../templates/tools/_files.html)和 [result.js](../../static/js/result.js) 结果卡，含预览、下载与重置。E 表示编辑器区、[工具宏](../../templates/tools/_editor.html)、[tool-editor.js](../../static/js/tool-editor.js) 和页内 fetch。共用组件与重复业务实现分开标注。
- **API**。P 表示在本行地址后追加 `POST /process`。D 表示追加 `GET /download/{filename}`，由签名会话限时授权。D 不代表任意会话可取。具体字段以同名蓝图为准。浏览器写入沿用 CSRF。无 D 的 E 工具通常直接返回 JSON。
- **处理地点**。传文件＝核心处理在服务端、必须上传文件。传值＝输入文本或参数提交服务端，无文件上传。两者都不支持完全离线运算，即使本地可预览、复制或校验。批量列区分多输入、单输入多输出、单文档多页和多行数据。
- **权限与额度**。除特别说明均公开，P 受 [require_usage](../../auth/decorators.py) 限制，按中国日期及工具 ID 统计，默认访客每工具每日 3 次、普通用户 10 次，可受运行设置及个人额度覆盖。管理员、member/pro/vip 免主站次数上限，仍受独立授权、速率等约束。成功通常计 1 次，部分先计次再保存的例外见 03。表内 `20/m` 等为每分钟端点限制，星号表示取 RATELIMIT_TOOL 默认值。[全局限流器](../../extensions.py) 默认 120/min，不能简单与路由限制相加。
- **体积**。除特别说明所有 Flask 提交默认受整次请求 25 MiB 限制，含 multipart 开销，来自 [config.py](../../config.py)。传值行无独立文件输入。此值不保证每个字段都能达到 25 MiB，表单解析器和网关还可能更严。`页限`＝[默认 200 页](../../utils/pdf_limits.py)。临时下载默认 30 分钟、同会话至多 24 个文件名。实际线上配置未验证。
- **证据**。S＝[项目冒烟](../../tests/run_tests.py) 有对应功能断言并通过。G＝本次隔离 GET 与合成 POST，除特别标明返回 200。W＝本次浏览器测试。专有项 G 使用合成管理员。所有公开页另有[结构测试](../../tests/test_tool_pages.py)，不代表内容、浏览器或并发全覆盖。风险列为源码观察或待验证场景，标为复现的有独立结果证据。未列出缺陷仅表示本次样本未发现。

## PDF 文件操作 · pdf

| 名称、ID、页面 | 场景与输入 → 输出 | 前后端、接口与限制 | 批量与地点 | 重叠、重复实现及风险 | 覆盖与发现 |
| --- | --- | --- | --- | --- | --- |
| PDF 合并 `pdf_merge` `/tools/pdf-merge` | 整理合同，按拖拽顺序拼接多份 PDF → 一份 PDF | F + pdf_merge.js，pypdf，P+D，20/m*，2–10 份合计页限 | 多入一出，传文件 | 与拆分、旋转共读写页，重复解析与暂存。顺序数组需验证完整排列，先计次 | S/G/W 页面。30+30→60 页，合计 201 页返回 400 |
| PDF 拆分 `pdf_split` `/tools/pdf-split` | 摘取附件，PDF + 逗号范围或分号分组 → 单份或多份 PDF | F + tools.js，pypdf、parse_page_ranges，P+D，20/m*，页限 | 单入多出，传文件 | 共用页码函数，分组单独创建 writer，全部结果驻留内存。输入页限未限制重复输出 | S/G。复现 25 段有 1 段 404，跨会话 404 符合预期 |
| PDF 加水印 `pdf_watermark` `/tools/pdf-watermark` | 发送审阅副本，PDF + 文字、角度、色值、字号、不透明度 → PDF | F + 页内控件，pypdf + ReportLab，P+D，20/m*，页限、文字 ≤100 字符 | 单份逐页，传文件 | 同尺寸页也重建水印并再次解析，重复读写和字体嵌入风险。字体依环境 | S/G。30 页输出膨胀，见 04。中文跨系统字形未验证 |
| PDF 旋转 `pdf_rotate` `/tools/pdf-rotate` | 校正扫描方向，PDF + 全部或范围 + 90/180/270° → PDF | F + tools.js，pypdf、parse_page_ranges，P+D，20/m*，页限 | 单份多页，传文件 | 与拆分共享范围，重复读取、落盘。保存前已计次 | S/G。30 页及指定页请求成功，注入保存失败仍扣次 |
| PDF 压缩 `pdf_compress` `/tools/pdf-compress` | 缩小附件，PDF + 等级 → PDF 与体积差 | F，pypdf 内容流压缩，P+D，20/m*，页限 | 单份，传文件 | 与其他 PDF 重复解析，整文件读入。无图像重采样，解析异常需脱敏 | S/G。三档样本字节相同，轻度与标准无不同处理分支 |
| PDF 解锁/加密 `pdf_protect` `/tools/pdf-protect` | 自有文档用已知密码加密或打开 → PDF | F + 模式切换，pypdf，P+D，20/m*，页限，加密密码 1–128 字符 | 单份，传文件和口令 | 共享 PDF 读写，口令和解密产物必须隔离。页数检查早于授权打开 | S 仅加密，G 本轮自建文档加密成功，已知正确口令回读 500 |
| PDF 转 Word `pdf_to_word` `/tools/pdf-to-word` | 编辑存量报告，PDF → DOCX | F，pypdf 预检、按需 pdf2docx，P+D，20/m*，页限 | 单份，传文件 | 与其他 PDF 共预检，转换器重新打开临时文件。首次加载、临时文件清理与版式风险 | S/G。2 页首调 940.85 ms，未逐元素比对 |
| Word 转 PDF `word_to_pdf` `/tools/word-to-pdf` | 导出只读副本，DOCX 段落和标题 → A4 PDF | F，python-docx + ReportLab，P+D，20/m*，仅 DOCX，未见页限 | 单份，传文件 | 与水印重复字体查找。压缩文档解包和字体依赖需预算 | S/G。表格内容未进入 PDF |
| 图片转 PDF `image_to_pdf` `/tools/image-to-pdf` | 整理照片，多图按序 → 多页 PDF | F，Pillow，P+D，20/m*，PNG/JPG/WebP/GIF/BMP，未接入 PDF 文件数或页限 | 多入一出，传文件 | 与两项图片工具重复解码、RGB 转换，多张解码图和副本同时持有 | S/G。两图生成两页，像素合计上限未验证 |

## 图片功能 · image

| 名称、ID、页面 | 场景与输入 → 输出 | 前后端、接口与限制 | 批量与地点 | 重叠、重复实现及风险 | 覆盖与发现 |
| --- | --- | --- | --- | --- | --- |
| AI 作图 `ai_image` `/tools/ai-image` 为配置占位 | 创作，提示词、工作流、尺寸、数量 → 图片任务、作品及下载。另有视频模式 | Next.js/React + BFF + Generation Service，API 见下文。生成 POST 的 BFF 限流 10/m，代理请求体 6 MiB，数量随工作流 | 图片可指定数量，传值，服务端任务 | 与普通图片工具仅共享资产使用场景。任务重试、可见性、积分预占和持久化独立 | 外链、跳转测试。未配置占位路由 404，未发起生成 |
| 图片压缩 `image_compress` `/tools/image-compress` | 控制上传体积，PNG/JPEG/WebP/GIF + 质量、最大边长 → 原格式图片与尺寸 | F，Pillow，P+D，20/m*，质量 1–100 用于 JPEG/WebP，边长可选 64–8000 | 单图，传文件 | 与格式转换重复解码、质量处理。解码后才缩放，先计次，目录“本地压缩”与事实不符 | S/G/W。两帧 GIF 变一帧，随机 PNG 增大 14 B |
| 图片格式转换 `image_convert` `/tools/image-convert` | 兼容目标平台，PNG/JPEG/WebP/GIF/BMP → 指定格式 | F，Pillow，P+D，20/m*，JPEG 质量 1–100 | 单图，传文件 | 共用编码需求，重复透明通道及格式逻辑，整图解码。色彩与透明背景需回归 | S/G。GIF→GIF 由两帧变一帧 |
| 二维码生成 `qr_gen` `/tools/qr-gen` | 分享文本或链接，前景、背景、尺寸和留白 → PNG 与 Data URI | F，qrcode + Pillow，P+D，30/m，文本 ≤2000 字符，模块尺寸 1–40 | 单个，传值 | 与 Base64 共享预览形态，无同类编码器。边距 UI 0–10，服务端仅转整数，需限制像素预算 | S/G。PNG 下载成功。高密度实扫未验证 |

**AI 作图仍是 MAVIS 内部模块**。主站使用 `AI_IMAGE_EXTERNAL_URL`，`/create`、`/gallery` 在已配置时跳转，未配置时 404。Gallery 的 `/create`、`/gallery`、`/gallery/{slug}`、`/tasks`、`/my-images`、`/favorites`、`/billing`、`/pricing` 是同一模块的相关页面。[工作台](../../apps/gallery-web/src/components/generation-workbench.tsx)调用 `/api/generation/workflows`、`/api/generations`、`/api/generations/{id}`，另有 `/api/tasks`、`/api/images/{id}/download`、`/api/billing/summary` 等。服从登录、工作流可见性、任务归属与服务端积分规则，不套用主站 P。参考[代理](../../apps/gallery-web/src/server/generation-proxy.ts)和[生成服务测试](../../services/generation-service/test/)。

**同入口的视频能力**。`ai_image` 下的 `mediaType=video` 是实际创作模式，未单独注册。与图片共用 `/create` 和生成任务服务，输入提示词、比例、分辨率、时长，返回视频任务、预览和下载。只有视频工作流的 modeMeta.maxImages 大于零时才要求 1 至上限张参考图，PNG/JPEG/WebP 每张前端 3 MiB，浏览器先压缩再上传。未见独立视频批量数量控件。角色、档位、审核、任务成本及保存风险与生成链路一并保护。存在 phase13-media-generation 测试，本轮未运行视频生成。

## 业务工具 · business

| 名称、ID、页面 | 场景与输入 → 输出 | 前后端、接口与限制 | 批量与地点 | 重叠、重复实现及风险 | 覆盖与发现 |
| --- | --- | --- | --- | --- | --- |
| FCST 预测合并 `fcst_merge` `/tools/fcst-merge` | 汇总供应预测，多份 XLS/XLSX + 用户料号映射 → 月份明细和汇总 XLSX | fcst_merge.js + result.js，openpyxl、xlrd、SQLAlchemy，专有，P+D，20/m* | 多表多文件，传文件。未见单独文件数限 | 与数据转换共表格读写，业务列不同。整表转列表，全量加载本人映射，月份丢年风险 | S/G。两表各 2 合计 4，PN 增删改查与导入导出有冒烟 |
| 发票提取与批量打印 `invoice_printer` `/tools/invoice-printer` | ZIP、PDF、JPG、PNG → 递归提取、去重、队列、筛选、打印、归档及转存报销 | 页内 JS、Blob、JSZip 3.10.1、按需 pdf-lib，兼容服务端 zipfile。公开，限额见下 | 多文件。本地提取打印无需上传，转存和兼容 API 上传 | 与 ZIP 包共内核，浏览器和 Python 各有解压实现。总解压量、缓存、误去重和转存权限需核验 | G/W、test_phase_a_security、test_tool_registry_sync。100 份不同文件入队，无 POST。未实际打印 |
| 报销助手 `reimbursement` `/tools/reimbursement` | 票据、周期、分类、客户、出差、应酬、派车、通行费 → OCR 建议、明细、汇总、打印与表格 | 页内 RB 控制器、Flask + SQLAlchemy、Pillow/PyMuPDF、requests、可选 OCR、xlrd/xlwt/xlutils/openpyxl。专有 | 桌面单次上传一份 PDF/JPG/PNG ≤20 MiB，可批量管理、导出、打印，传文件。发票页可逐份导入 | 共用附件与移动数据，旧接口和 manager 并存。原件敏感，OCR 延迟、计次和跨周期错误需防护 | G。相同附件二次识别为重复。管理、OCR 模拟、留存 39 测试通过，真实 OCR 未验证 |

专有＝[服务端前缀守卫](../../auth/tool_access.py)要求管理员或登录且持有相应 UserToolGrant。会员身份不能替代授权。

- FCST 另有 `/api/pn` GET/POST、`/api/pn/{id}` PUT/DELETE、`/api/pn/import` POST（XLSX）、`/api/pn/export` 与 `/api/pn/stats` GET，均相对工具地址。映射写 30/m、导入 10/m，未套用合并计次。
- 发票旧入口 `/tools/zip-extractor` 与新入口均有 GET 和 `POST /analyze`，计次 ID 均为 invoice_printer，20/m。普通本地队列不调用 analyze。队列最多 200 个待处理输入，直接文件 30 MiB/份，ZIP 默认 20 MiB/份。本地每包解压预算 64 MiB，单条 32 MiB，深度阈值 8，压缩比阈值 100，并发 2。服务端另有默认整批 ZIP 20 MiB 和 Base64 响应预算 48 MiB。详见[页面](../../templates/tools/invoice_printer/_body.html)与[共享解压](../../tools/zip_extractor/__init__.py)。
- 报销相对地址共 46 条规则。[主蓝图](../../tools/reimbursement/__init__.py)含 POST `/upload` 20/m、`/ocr` 30/m，两者分别校验额度，新建上传和识别成功分别计次，重复附件提前返回。另有 GET preview、reference、load、periods、templates、download-template、受限 debug，POST save、delete-period、rename-period、cover-data、export-cover、export-details。
- [manager](../../tools/reimbursement/manager.py) 的 `/api/` 下有 bootstrap、customers、periods 及 next/activate、toll-allocation/undo、audits、categories、product-lines、offices、invoices、打印、summary、aux、export。不可把上传计次推广至所有读写。原件由[附件层](../../tools/reimbursement/attachments.py)按所有者保存和查重，不适用普通临时下载规则。

## 开发工具 · developer

| 名称、ID、页面 | 场景与输入 → 输出 | 实现、接口、批量与地点 | 重叠、重复实现及风险 | 覆盖与发现 |
| --- | --- | --- | --- | --- |
| JSON 格式化 `json_formatter` `/tools/json-formatter` | 调试接口，JSON → 校验、缩进或压缩 | E，Python json，P 30/m，单文档传值 | 与数据转换重复 JSON 解析，编辑器重复请求处理。敏感报文上传，深层数据和大输出有成本 | S/G/W。第 4 次访客提交显示通用失败且旧结果保留 |
| 时间戳转换 `timestamp` `/tools/timestamp` | 查日志，秒、毫秒、微秒或日期 → 中国时间、UTC、ISO、时间戳 | E + 当前时间取值，datetime、CHINA_TIMEZONE，P 30/m，单值传值 | 共用换算交互，时区规则独立。时间文本上送，短输入也有请求成本 | S/G。日期反算丢失小数秒 |
| Base64 编解码 `base64` `/tools/base64` | 调试数据，文本、文件或图片 → Base64/Data URI，反向输出 UTF-8 或可识别图片 | E + 模式切换，base64、Pillow，P+D 20/m，单份传值或文件 | 同 URL 编解码交互，和图片工具共解码。整文件读入，编码体积增大，敏感输入上送 | S/G。非法字符样本返回成功空串。通用二进制反向导出未支持 |
| URL 编解码 `url_codec` `/tools/url-codec` | 处理链接参数，字符串 ↔ 百分号编码 | E，urllib.parse，P 20/m，单串传值 | 同 Base64 和文本页的收发、复制逻辑。带令牌链接上送，短输入仍往返 | S/G。前后空格被剔除 |
| UUID 生成器 `uuid_gen` `/tools/uuid-gen` | 准备标识，版本、数量、大小写 → UUID v1/v4 列表 | E，uuid，P 30/m，1–500 个传值 | 共复制、列表展示，无同类生成器。v1 可能携带时间及节点信息，生成列表增加 DOM 成本 | S/G。3 个请求成功，最大量及格式分布未验证 |
| 哈希计算 `hash_calc` `/tools/hash-calc` | 文件一致性核对，文本或单文件 → MD5/SHA1/SHA256/SHA512 摘要 | E + 表单，hashlib 分块 8192 B，P 20/m，传值或文件 | 与附件去重共摘要概念，用途不同。需上传原件，大文件主要有传输成本 | S/G 文本，非法输入有冒烟。大文件未单测 |
| 正则测试器 `regex_tester` `/tools/regex-tester` | 调试提取，表达式、ims 标志和文本 → 数量、高亮、捕获组 | E，re，P 30/m，单组多匹配，传值 | 同编辑器收发。同步执行、全量收集后截断，未见匹配时间预算 | S/G。230 次匹配返回 200 条详情。按钮触发，非逐键执行 |
| SQL 格式化 `sql_formatter` `/tools/sql-formatter` | 整理查询，SQL → 美化、压缩和语句数 | E，sqlparse，P 30/m，单次多语句，传值 | 与 JSON 共编辑器模式。格式化后再次 parse，敏感语句上送，不执行 SQL | S/G/W。两句计数 2，页面初始化未见 POST |

## 文本工具 · text

| 名称、ID、页面 | 场景与输入 → 输出 | 实现、接口、批量与地点 | 重叠、重复实现及风险 | 覆盖与发现 |
| --- | --- | --- | --- | --- |
| Markdown 预览 `markdown_preview` `/tools/markdown-preview` | 审阅文稿，Markdown → 过滤的 HTML、可复制文本 | E + 快捷键，Markdown、bleach，P 30/m，单篇传值 | 共编辑器请求，HTML 白名单独立。外部资源和长文渲染需核验 | S/G/W。点击或快捷键触发，未复现载入计次 |
| 文本去重 `text_dedup` `/tools/text-dedup` | 清洗名单，多行文本 → 去重、可选排序、行数 | E，Python 集合/列表，P 30/m，多行传值 | 可接表格预处理。名单隐私，行集合与排序占内存 | S/G。3 行变 2 行，空行及大小写组合待验 |
| 单位换算 `unit_convert` `/tools/unit-convert` | 比较长度、重量、温度、容量和时间，数值 + 单位 → 结果 | E + JS 单位列表，Python 系数及温度公式，P 60/m，单值传值 | 前后端各维护单位名，短输入有请求成本。需校验有限值及精度 | S/G。2 km→2000 m，1 B→PB 显示 0 |
| 颜色转换 `color_convert` `/tools/color-convert` | 取色，HEX/RGB/HSL → 三制数值与色块 | E + 本地取色器，colorsys，P 60/m，单值传值 | 同换算交互，解析独立。数值边界校验不足，短输入也需 POST | S/G。越界红色分量得到非法 HEX |
| 数据格式转换 `data_convert` `/tools/data-convert` | 整理数据，CSV/TSV/JSON 文本 → 三种文本或 XLSX | E + 文件结果，csv、json、openpyxl，P+D 20/m，单表多行传值 | 与 JSON、FCST 重叠解析和表格输出。整表驻内存，列集合和表格公式语义需控制 | S/G。无 XLSX 输入。异构行丢列或 500 |

## 注册表之外的真实能力

| 名称、标识与入口 | 用途、实现及边界 | 限制、重叠、风险和验证 |
| --- | --- | --- |
| 客户项目工作台 `customer-projects`，业务，`/customer-projects/` | 客户、联系人、项目、商机活动、物料、阶段、生命周期、导入预览提交撤销、回收站、导出。Jinja + static/customer_projects + Flask/SQLAlchemy/openpyxl。36 条页面域规则，18 条 `/api/v1/customer-projects` 规则 | 开关、试点、组织及记录权限，非 P。传值及批量 XLSX 上传，5 MiB、1000 行、500 成员、解包 25 MiB。与 FCST 可共用预算，不能共用业务授权。跨组织数据和全表查询风险。访客 302，test_customer_projects_phase1 等存在，本轮未跑写入 |
| 实时汇率 `exchangeRate`，首页 `/#exchangeRate` | 默认 USD/CNY 双向、刷新与更新时间。workspace.js → `GET /api/exchange-rate?from=USD&to=CNY` → [共享查询](../../shared/exchange_rates.py) requests | 公开单对传值，无文件、无 P，复用缓存。外部依赖、陈旧提示和占用同步请求槽位风险。S/W 有实测及模拟，见 04 |
| 发票小程序 `mobile_api`，业务配套，`pages/home/index` 等 | home、dashboard、dispatch、mine、review 五页，WXML/JS → [20 条移动规则](../../auth/mobile_routes.py) `/api/mobile`，含会话、周期、客户、派车、票据、识别、确认、文件和看板 | 绑定与移动会话、报销授权、移动额度路径。请求体另限 21 MiB，单份共用 20 MiB 原件读取器，POST invoices 20/m，新建按报销计次，列表按周期。重复传输、所有权及桌面一致性需验证。test_mobile_invoice_upload、test_mobile_dispatch 等存在，本轮未跑真机 |

上述三行使用实际代码键或 DOM 标识，无新增注册 ID。移动端与旧 ZIP 地址不计为新的独立工具。未使用生产数据核对实际开关、个性额度或使用频率。
