# Phase 04 · 29 项工具迁移状态

[需求与优先级矩阵](12-feature-upgrade-matrix.md) · [历史清单与 API](01-tool-inventory.md) · [分批测试和截图](17-phase04.md)

按原 ID 统计，全部保留原地址。试点沿用已验收的 PDF 工作台。图片共用一个多文件会话，编辑类共用本页工具栏，业务和独立项按各自权限、输入和口径执行。边界项仅增加搜索词。此表记录代码状态，不能推断每项均已完成真机、性能或业务验收。

| 工具和注册 ID | 入口 | 归属 | 本次状态或保留能力 | 关键约束 |
| --- | --- | --- | --- | --- |
| PDF 合并 `pdf_merge` | `/tools/pdf-merge` | 试点 | 多文件排序合并，输出可续用 | 保留原件，复测书签和表单 |
| PDF 拆分 `pdf_split` | `/tools/pdf-split` | 试点 | 范围提取、多段拆分与 ZIP | 多结果须选择具体一份 |
| PDF 旋转 `pdf_rotate` | `/tools/pdf-rotate` | 试点 | 全文或选页转向，搜索直达 | 回车直达已测 |
| PDF 加水印 `pdf_watermark` | `/tools/pdf-watermark` | 试点 | 文字水印沿用原参数 | 非标准字体需复查 |
| PDF 压缩 `pdf_compress` | `/tools/pdf-compress` | 试点 | 按原等级压缩 | 不保证体积一定变小 |
| PDF 转 Word `pdf_to_word` | `/tools/pdf-to-word` | 独立 | 导出 DOCX | 复杂布局保真待验 |
| PDF 解锁/加密 `pdf_protect` | `/tools/pdf-protect` | 独立 | 现有密码操作 | 不传递口令、不自动执行 |
| Word 转 PDF `word_to_pdf` | `/tools/word-to-pdf` | 独立 | DOCX 导出 | 表格、内嵌图缺失仍按 03 跟踪 |
| 图片转 PDF `image_to_pdf` | `/tools/image-to-pdf` | 独立 | 有序多图转 PDF | 暂不跨工作区携带文件 |
| AI 作图 `ai_image` | `按现有 Gallery 配置` | 边界 | 保留站内 AI 作图及原部署入口 | 未发生成请求，未改权益 |
| 图片压缩 `image_compress` | `/tools/image-compress` | 图片 | 批量、旋转裁剪、等比缩小、质量、对照、ZIP | 最多 10 张，首选图在本机预览 |
| 图片格式转换 `image_convert` | `/tools/image-convert` | 图片 | JPEG/PNG/WebP/BMP/GIF 复用前一步 | 动画需同意取首帧，JPEG/BMP 合白底 |
| 二维码生成 `qr_gen` | `/tools/qr-gen` | 独立 | 文字或链接制码、PNG 下载 | 非图片输入，不并入图片队列 |
| 文本去重 `text_dedup` | `/tools/text-dedup` | 编辑 | 逐行去重排序、修剪、查找替换、撤销 | 对比只检查前 2000 行，非语义 diff |
| Markdown 预览 `markdown_preview` | `/tools/markdown-preview` | 编辑 | 手动渲染防重，复制或复用可见文本 | 不自动提交输入，预览文本会丢标记 |
| 数据格式转换 `data_convert` | `/tools/data-convert` | 编辑 | CSV/TSV/JSON 互转、导出 XLSX，异构列并集 | 不读 XLSX，嵌套值需先展开 |
| 单位换算 `unit_convert` | `/tools/unit-convert` | 独立 | 多种量纲换算，保留小数极小值 | 非财务精度，不跨量纲 |
| 颜色转换 `color_convert` | `/tools/color-convert` | 独立 | HEX/RGB/HSL 转换，拒绝越界 | 以原色彩模型为准 |
| JSON 格式化 `json_formatter` | `/tools/json-formatter` | 编辑 | 格式化、压缩、拒绝非法常量 | 超范围数值需用字符串 |
| 时间戳转换 `timestamp` | `/tools/timestamp` | 独立 | 时间双向转换、单位选择、微秒字符串 | 自动识别有歧义时指定单位 |
| Base64 编解码 `base64` | `/tools/base64` | 编辑 | 文本/文件/图片编码，严格解码并接受换行 | 解码输出限 UTF-8 或可识别的图片 |
| URL 编解码 `url_codec` | `/tools/url-codec` | 编辑 | 编解码保留原始空格 | 解码直达不自动发请求 |
| UUID 生成器 `uuid_gen` | `/tools/uuid-gen` | 独立 | 保留批量与复制，键盘执行 | 不用作访问凭据 |
| 哈希计算 `hash_calc` | `/tools/hash-calc` | 编辑 | 文本/文件摘要，排除非活动输入 | 计算时会提交所选内容 |
| 正则测试器 `regex_tester` | `/tools/regex-tester` | 编辑 | 计数全部，展示前 200 匹配 | 暂无运行时间上限 |
| SQL 格式化 `sql_formatter` | `/tools/sql-formatter` | 编辑 | 按需加载解析库，格式化与压缩 | 不执行 SQL，须脱敏 |
| FCST 预测合并 `fcst_merge` | `/tools/fcst-merge` | 业务 | Excel 批量、映射检索、按文件隔离、输出校验 | 原月份聚合和截断逻辑，跨年要分批 |
| 发票提取与批量打印 `invoice_printer` | `/tools/invoice-printer` | 业务 | 本机队列检索、批量打印与导出 | 搜索不改变处理集合，旧 zip-extractor 入口保留 |
| 报销助手 `reimbursement` | `/tools/reimbursement` | 业务 | 清除筛选保留周期、忽略过期响应 | 不改金额、入账、原件保留及审批规则 |

## 使用与维护

- 图片在同页内按原 ID 切换，选择原件或继续上一次成功结果，失败时旧结果仍可下载。逐张计次，重用结果省去中间下载与再次上传，不免除第二次计次。图像任务仍受 Flask 容量和临时目录限制。不要在无共享盘的多实例环境假设引用可用。
- 文本编辑动作只使用当前页面内存。查找替换是字面匹配，撤销覆盖工具栏替换、回填与清空前的输入，不恢复下载和已消耗额度。超过 50 万字符只保留最近一次快照。跨页面不保存或自动传递文本。仅计数使用 Worker，超长替换和对比仍可能占用主线程。
- 搜索按授权目录构建，支持中文、英文、任务词、分类和旧路径别名，Ctrl/Cmd+K 打开，方向键和回车选择。新增词维护 tools_config.yaml 的 keywords，shortcuts 仅定义站内锚点和匹配词。渲染只输出可见项，不增加数据库字段。子功能链接使用副本，固定、最近使用和普通入口仍使用原 ID。不会从查询词生成跳转地址，也不会自动提交。
- 服务端沿用 CSRF、require_usage、原计费和私有路由守卫。新增两条图片 POST /tools/image-{compress,convert}/export，支持同会话来源打包或 release 清理。源引用只在对应账户和访问权限内有效。导航可见性不能代替服务端鉴权。无数据库迁移和新增包。
- 未纳入改造的客户项目、作品、移动端发票后端和支付继续走现有路径。不要把业务工具的长期票据或映射表放进图片临时会话。
