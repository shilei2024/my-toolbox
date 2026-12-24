# Phase 4 · 工具页迁移与验收

**2026-12-23 · 五批共 28 个站内工具页已通过用户验收。** 验收范围见[决策 09](decisions.md)，换机复测及发布前待验证项见[交接记录](11-handover.md)。下一阶段另行确认。

起点 `d6249cf`，仅在 `feature/mavis-ui-v2` 进行。沿用 [设计规范](06-design-system.md) 和 [已验收工作台](07-app-shell.md)。工具库继续使用首页真实分组、收藏和权限过滤的搜索。站内工具通过分类链接回到原库。AI 图片、画廊、客户项目与后台不迁移。

## 实施前评审

- **线上影响**　仅做本地提交。将来发布时按同一版本切换模板及静态资源，需复核缓存版本、下载和权限。无数据迁移、环境变量、路由、接口、计费或供应商调整。
- **扩展性**　复用 Jinja 工具外壳、可见工具目录及 MAVIS 令牌。上传、结果和编辑操作可供将来模块复用。业务表格的审批、打印与导出仍由各自模块负责。
- **成本**　保留 Flask、原生 JS 与现有依赖。文件选择只使用浏览器本地对象，释放预览 URL。沿用原请求和忙碌状态，无进度轮询或虚构百分比。
- **维护**　无需新构建链和常驻服务。使用原项目命令和隔离数据测试。按批提交并记录入口、操作与证据。
- **架构**　保留服务端鉴权、表单字段、CSRF、Session 绑定下载、真实剩余额度与后端计次。文件名及用户输入以文本渲染。变更限于 templates/tools_base.html、各工具局部模板、static 下公共与工具资源、测试与文档。

## 计划与回退

预计五批共 28 页，各安排一次集成、浏览器与回归验收。按 PDF 9、图片 3、业务 3、开发 8、文本 5 顺序开放新外壳。回退在评审分支按逆序撤销相关提交并同时恢复静态资源，重新检查登录、目录、工具提交和下载。无需回滚数据库。上线须另行审批。

## 浏览器证据

Chrome 157 在独立源码副本上使用本地授权账号、SQLite 和生成的测试文件。每个目录有 before、after，文件名为工具 ID、视口宽度、主题。1440×900 与 390×844 各检查 light、dark，基线均取自迁移前同一提交。记录的额度仅属于本地测试账号。

## [x] 1 · PDF 文件操作

9 页完成原表单提交、真实文件处理、Session 下载非空及重置。合并核对顺序，拆分使用 `1;2` 验证主下载和两份独立下载，水印输入文字，旋转使用默认角度，加密使用测试密码。其余分别执行压缩、PDF 转 Word、Word 转 PDF、图片转 PDF。修正分号校验、旋转范围冲突及重置残留。文件名用文本节点渲染，支持拖放与键盘排序。

| 工具 | 原路由 | 桌面深色 | 手机浅色 |
|---|---|---|---|
| PDF 合并 | `/tools/pdf-merge` | [前](phase-4/pdf/before/pdf_merge-1440-dark.webp) / [后](phase-4/pdf/after/pdf_merge-1440-dark.webp) | [前](phase-4/pdf/before/pdf_merge-390-light.webp) / [后](phase-4/pdf/after/pdf_merge-390-light.webp) |
| PDF 拆分 | `/tools/pdf-split` | [前](phase-4/pdf/before/pdf_split-1440-dark.webp) / [后](phase-4/pdf/after/pdf_split-1440-dark.webp) | [前](phase-4/pdf/before/pdf_split-390-light.webp) / [后](phase-4/pdf/after/pdf_split-390-light.webp) |
| PDF 加水印 | `/tools/pdf-watermark` | [前](phase-4/pdf/before/pdf_watermark-1440-dark.webp) / [后](phase-4/pdf/after/pdf_watermark-1440-dark.webp) | [前](phase-4/pdf/before/pdf_watermark-390-light.webp) / [后](phase-4/pdf/after/pdf_watermark-390-light.webp) |
| PDF 旋转 | `/tools/pdf-rotate` | [前](phase-4/pdf/before/pdf_rotate-1440-dark.webp) / [后](phase-4/pdf/after/pdf_rotate-1440-dark.webp) | [前](phase-4/pdf/before/pdf_rotate-390-light.webp) / [后](phase-4/pdf/after/pdf_rotate-390-light.webp) |
| PDF 压缩 | `/tools/pdf-compress` | [前](phase-4/pdf/before/pdf_compress-1440-dark.webp) / [后](phase-4/pdf/after/pdf_compress-1440-dark.webp) | [前](phase-4/pdf/before/pdf_compress-390-light.webp) / [后](phase-4/pdf/after/pdf_compress-390-light.webp) |
| PDF 解锁/加密 | `/tools/pdf-protect` | [前](phase-4/pdf/before/pdf_protect-1440-dark.webp) / [后](phase-4/pdf/after/pdf_protect-1440-dark.webp) | [前](phase-4/pdf/before/pdf_protect-390-light.webp) / [后](phase-4/pdf/after/pdf_protect-390-light.webp) |
| PDF 转 Word | `/tools/pdf-to-word` | [前](phase-4/pdf/before/pdf_to_word-1440-dark.webp) / [后](phase-4/pdf/after/pdf_to_word-1440-dark.webp) | [前](phase-4/pdf/before/pdf_to_word-390-light.webp) / [后](phase-4/pdf/after/pdf_to_word-390-light.webp) |
| 图片转 PDF | `/tools/image-to-pdf` | [前](phase-4/pdf/before/image_to_pdf-1440-dark.webp) / [后](phase-4/pdf/after/image_to_pdf-1440-dark.webp) | [前](phase-4/pdf/before/image_to_pdf-390-light.webp) / [后](phase-4/pdf/after/image_to_pdf-390-light.webp) |
| Word 转 PDF | `/tools/word-to-pdf` | [前](phase-4/pdf/before/word_to_pdf-1440-dark.webp) / [后](phase-4/pdf/after/word_to_pdf-1440-dark.webp) | [前](phase-4/pdf/before/word_to_pdf-390-light.webp) / [后](phase-4/pdf/after/word_to_pdf-390-light.webp) |

## [x] 2 · 图片处理

3 页用 PNG 压缩、PNG 转 JPEG、文本生成二维码。每页确认预览的实际图片宽度大于零、下载 HTTP 200 且非空、重置可用。修复二维码预览容器及图片转换重置按钮与共享脚本的绑定。Chrome 一次导航出现网络暂停，重跑整批通过。

| 工具 | 原路由 | 桌面深色 | 手机浅色 |
|---|---|---|---|
| 图片压缩 | `/tools/image-compress` | [前](phase-4/image/before/image_compress-1440-dark.webp) / [后](phase-4/image/after/image_compress-1440-dark.webp) | [前](phase-4/image/before/image_compress-390-light.webp) / [后](phase-4/image/after/image_compress-390-light.webp) |
| 图片格式转换 | `/tools/image-convert` | [前](phase-4/image/before/image_convert-1440-dark.webp) / [后](phase-4/image/after/image_convert-1440-dark.webp) | [前](phase-4/image/before/image_convert-390-light.webp) / [后](phase-4/image/after/image_convert-390-light.webp) |
| 二维码生成 | `/tools/qr-gen` | [前](phase-4/image/before/qr_gen-1440-dark.webp) / [后](phase-4/image/after/qr_gen-1440-dark.webp) | [前](phase-4/image/before/qr_gen-390-light.webp) / [后](phase-4/image/after/qr_gen-390-light.webp) |

## [x] 3 · 业务工具

3 页通过。FCST 新增并检索映射、上传真实 XLSX、显示汇总及下载。报销新增测试办事处并搜索，发票检索返回空页。打印工具检查无压缩包误报，上传 PNG 并生成工作台卡片，未调用物理打印。统一表格、弹窗和移动端布局，修正空列表显示第 1/0 页、警告常显及空态横向截断。汇总统计改用表单成功事件，去掉对全页 fetch 的覆盖。

| 工具 | 原路由 | 桌面深色 | 手机浅色 |
|---|---|---|---|
| FCST 预测合并 | `/tools/fcst-merge` | [前](phase-4/business/before/fcst_merge-1440-dark.webp) / [后](phase-4/business/after/fcst_merge-1440-dark.webp) | [前](phase-4/business/before/fcst_merge-390-light.webp) / [后](phase-4/business/after/fcst_merge-390-light.webp) |
| 发票提取与批量打印 | `/tools/invoice-printer` | [前](phase-4/business/before/invoice_printer-1440-dark.webp) / [后](phase-4/business/after/invoice_printer-1440-dark.webp) | [前](phase-4/business/before/invoice_printer-390-light.webp) / [后](phase-4/business/after/invoice_printer-390-light.webp) |
| 报销助手 | `/tools/reimbursement` | [前](phase-4/business/before/reimbursement-1440-dark.webp) / [后](phase-4/business/after/reimbursement-1440-dark.webp) | [前](phase-4/business/before/reimbursement-390-light.webp) / [后](phase-4/business/after/reimbursement-390-light.webp) |

## [x] 4 · 开发工具

8 页实际提交并校验结果、复制成功反馈、清空和访问时无自动 POST。包括 JSON 格式化和非法输入、时间戳转日期、文本 Base64、URL 编码、两条 UUID、SHA256、正则匹配与 SQL 美化。补充时间戳转换按钮与空输入提示。保留示例 SQL，取消打开即提交，避免未操作就消耗额度。

| 工具 | 原路由 | 桌面深色 | 手机浅色 |
|---|---|---|---|
| JSON 格式化 | `/tools/json-formatter` | [前](phase-4/developer/before/json_formatter-1440-dark.webp) / [后](phase-4/developer/after/json_formatter-1440-dark.webp) | [前](phase-4/developer/before/json_formatter-390-light.webp) / [后](phase-4/developer/after/json_formatter-390-light.webp) |
| 时间戳转换 | `/tools/timestamp` | [前](phase-4/developer/before/timestamp-1440-dark.webp) / [后](phase-4/developer/after/timestamp-1440-dark.webp) | [前](phase-4/developer/before/timestamp-390-light.webp) / [后](phase-4/developer/after/timestamp-390-light.webp) |
| Base64 编解码 | `/tools/base64` | [前](phase-4/developer/before/base64-1440-dark.webp) / [后](phase-4/developer/after/base64-1440-dark.webp) | [前](phase-4/developer/before/base64-390-light.webp) / [后](phase-4/developer/after/base64-390-light.webp) |
| URL 编解码 | `/tools/url-codec` | [前](phase-4/developer/before/url_codec-1440-dark.webp) / [后](phase-4/developer/after/url_codec-1440-dark.webp) | [前](phase-4/developer/before/url_codec-390-light.webp) / [后](phase-4/developer/after/url_codec-390-light.webp) |
| UUID 生成器 | `/tools/uuid-gen` | [前](phase-4/developer/before/uuid_gen-1440-dark.webp) / [后](phase-4/developer/after/uuid_gen-1440-dark.webp) | [前](phase-4/developer/before/uuid_gen-390-light.webp) / [后](phase-4/developer/after/uuid_gen-390-light.webp) |
| 哈希计算 | `/tools/hash-calc` | [前](phase-4/developer/before/hash_calc-1440-dark.webp) / [后](phase-4/developer/after/hash_calc-1440-dark.webp) | [前](phase-4/developer/before/hash_calc-390-light.webp) / [后](phase-4/developer/after/hash_calc-390-light.webp) |
| 正则测试器 | `/tools/regex-tester` | [前](phase-4/developer/before/regex_tester-1440-dark.webp) / [后](phase-4/developer/after/regex_tester-1440-dark.webp) | [前](phase-4/developer/before/regex_tester-390-light.webp) / [后](phase-4/developer/after/regex_tester-390-light.webp) |
| SQL 格式化 | `/tools/sql-formatter` | [前](phase-4/developer/before/sql_formatter-1440-dark.webp) / [后](phase-4/developer/after/sql_formatter-1440-dark.webp) | [前](phase-4/developer/before/sql_formatter-390-light.webp) / [后](phase-4/developer/after/sql_formatter-390-light.webp) |

## [x] 5 · 文本工具

5 页通过。Markdown 渲染标题，去重后得到 4 行，1 毫米转 0.1 厘米，颜色转换核对 `#119966` 以及页面实际色块 RGB，CSV 转 JSON 并下载 XLSX。逐页验证浏览时没有自动提交、成功复制与清空。修正手机预览按钮位置及色块被主题背景覆盖。

| 工具 | 原路由 | 桌面深色 | 手机浅色 |
|---|---|---|---|
| Markdown 预览 | `/tools/markdown-preview` | [前](phase-4/text/before/markdown_preview-1440-dark.webp) / [后](phase-4/text/after/markdown_preview-1440-dark.webp) | [前](phase-4/text/before/markdown_preview-390-light.webp) / [后](phase-4/text/after/markdown_preview-390-light.webp) |
| 文本去重 | `/tools/text-dedup` | [前](phase-4/text/before/text_dedup-1440-dark.webp) / [后](phase-4/text/after/text_dedup-1440-dark.webp) | [前](phase-4/text/before/text_dedup-390-light.webp) / [后](phase-4/text/after/text_dedup-390-light.webp) |
| 单位换算 | `/tools/unit-convert` | [前](phase-4/text/before/unit_convert-1440-dark.webp) / [后](phase-4/text/after/unit_convert-1440-dark.webp) | [前](phase-4/text/before/unit_convert-390-light.webp) / [后](phase-4/text/after/unit_convert-390-light.webp) |
| 颜色转换 | `/tools/color-convert` | [前](phase-4/text/before/color_convert-1440-dark.webp) / [后](phase-4/text/after/color_convert-1440-dark.webp) | [前](phase-4/text/before/color_convert-390-light.webp) / [后](phase-4/text/after/color_convert-390-light.webp) |
| 数据格式转换 | `/tools/data-convert` | [前](phase-4/text/before/data_convert-1440-dark.webp) / [后](phase-4/text/after/data_convert-1440-dark.webp) | [前](phase-4/text/before/data_convert-390-light.webp) / [后](phase-4/text/after/data_convert-390-light.webp) |

## 功能保护与验证

- 已验收首页仍是工具库唯一入口。复用服务器可见目录、现有卡片、列表和固定工具，工具标题区按真实分类返回。手机逐类点击返回链接，确认仅显示目标分类卡片。旧地址 `/tools/zip-extractor` 打开发票工作台。未改动原工具注册表或权限。
- Chrome 157 每页 4 组前后截图，合计 224 张。[本地对照页](phase-4/index.html)可切换设备、主题和工具。离线对照页已在 Chrome 逐张确认解码和实际像素尺寸。另对 28 页检查 768×1024，均返回 200，无页面级横向溢出，打开时未触发 POST。宽表仍允许在表格内部水平滚动。
- 390×844 实测 PDF 合并。隔离账号自定义额度为 17，选取两份文件，模拟投放两份再移除两份，提交前未发 POST。处理成功后重新访问显示 16。额度由服务端渲染，页面停留期间不会推算或轮询。
- 文件模板保留原始字段、格式约束、实际下载地址与分段列表。文件区可点击名称在新标签页本地预览受支持的 PDF 和图片。Word 和表格保留原生下载。服务端未提供任务百分比的请求显示处理中状态。发票提取沿用原队列进度。
- 编辑器使用原生文本域和等宽字体，较宽屏幕支持并排输入与输出。共用清空、复制和非阻塞状态提示。Markdown 点击或 Ctrl+Enter 才请求现有清洗后的 HTML。SQL 点击美化或压缩才请求。保留原服务端用量规则。
- 业务组件保留原分页、筛选、弹窗、审批和导出入口。对 FCST 使用原字段及统计 JSON，其他两页保留独立控制器和打印流程。

### 自动回归

在不含 .env 的源码副本、内存 SQLite、VERCEL=1、测试密钥下运行。无生产访问，不将包含内部路径的测试日志提交到仓库。

| 验证 | 结果 |
|---|---|
| `python tests/run_tests.py` | 140/140，包括登录、额度、工具调用、下载、映射增删改查及导入导出 |
| `python -m unittest tests.test_tool_pages tests.test_workspace_ui` | 6/6，含新增的公开目录、DOM ID、复制目标、表单字段、访客可见性及浏览不计次检查 |
| 全量 unittest | 发现 467 项，396 项通过，71 项按原条件跳过，0 失败，0 错误 |
| `python -m pip check` | 依赖一致 |
| `node --check` | 6 个变更的静态 JS 文件全部通过 |
| `git diff --check` | 通过 |

主站没有独立 npm 构建、TS 或 Lint 任务。全量回归采用[原有发现范围](verification.md)，沿用 Phase 3 的 Windows 测试顺序，把两个真实临时 Git 仓库用例放在环境模拟测试之前。未删减发现的用例。未运行未修改的 Gallery 或生成服务构建。

### 边界与发布

本阶段不涉及真实支付、线上 OCR、云存储、真实发票、实体打印、真机 Safari 或跨系统登录。截图是 Chrome 模拟视口，业务初始空态来自本地新账号。未覆盖所有格式组合、失败重试与多角色完整矩阵。将来发布时需统一刷新静态资源版本，检查旧书签、可见性、上传失败、下载状态码、用量日志和手机打印，再按既有审批与回退流程操作。
