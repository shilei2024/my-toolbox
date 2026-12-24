# 02 · 页面与功能清单

[综合审计](01-current-audit.md) · [截图索引](baseline/README.md) · [路由与方法明细](baseline/routes.md) · [保护矩阵](03-function-protection.md)

## 统计口径

隔离实例记录 255 条 Flask 规则、236 个不同路径模式。按面向用户的 GET 页面去掉接口、下载、资源、诊断、纯跳转和历史别名，主站有 **59 种页面路径**。其中 58 种取得桌面截图，注册成功页需要完成注册后的一次性会话。动态参数算一个路径，邮件动作另列四个状态。未将测试账号的访问结果外推到所有角色。

| 应用 | 组成 | 浏览器覆盖 |
| --- | --- | --- |
| Flask | 公共 3、账号 10、站内工具 28、客户项目 10、后台 8 | 58/59，有图仅代表所示状态 |
| Next | 10 个 page.tsx，包括根跳转、8 个用户页面及管理员入口 | 8 个用户页均实测。另测管理跳转，根跳转与后备控制台按源码登记 |
| 微信小程序 | app.json 中 5 个页面 | 仅检查源码，未运行开发者工具或真机 |
| 其他 | 历史入口、错误视图、弹层、页签、重定向和资源端点 | 分列，不重复计入页面总数 |

下表中的截图链接均为隔离 Chrome 视图。`仅源码` 表示未获得该页面状态，不能据此宣布业务通过。中文路径名列对应屏幕用途，原始路由以链接的核对表为准。

## 主站公共区与统一账号

路径相对 `mindfulpenpal.com`。模板在 `templates/`，默认继承 `base.html`。邮件动作页独立渲染。登录态样本有邮箱未验证提示。

| 路径 | 模板 | 行为及证据 |
| --- | --- | --- |
| `/` | index | [游客](baseline/screenshots/d-home-full.png) · [销售](baseline/screenshots/d-member-home.png) · [移动导航](baseline/screenshots/m-navigation.png)。站点设置、汇率、分类、专有入口、画廊、主题切换 |
| `/privacy` | privacy | [隐私政策](baseline/screenshots/d-privacy.png) |
| `/terms` | terms | [服务条款](baseline/screenshots/d-terms.png) |
| `/login` | login | [密码登录](baseline/screenshots/d-login.png)、记住我、找回、注册、安全回跳 |
| `/register` | register | [邮箱和密码](baseline/screenshots/d-register.png)、确认密码、待验证申请 |
| `/account/registration/pending` | account_registration_pending | [重发验证邮件页](baseline/screenshots/d-account-registration-pending.png)，未发信 |
| `/account/email/<purpose>` | account_email_action | [验证](baseline/screenshots/d-account-email-verify.png) · [重置](baseline/screenshots/d-account-email-reset.png) · [旧注册](baseline/screenshots/d-account-email-register.png) · [新注册确认](baseline/screenshots/d-account-email-register-confirm.png)。仅无令牌初态 |
| `/account/registration/complete` | account_registration_complete | 仅源码。读取一次性完成状态后引导登录，缺状态跳回注册 |
| `/forgot` | forgot | [兼容签名码重置](baseline/screenshots/d-forgot.png)，保留既有路径 |
| `/account/recover` | account_recover | [邮箱找回入口](baseline/screenshots/d-account-recover.png) |
| `/profile` | profile | [登录用户资料](baseline/screenshots/d-profile.png)、昵称、账号安全 |
| `/account/security` | account_security | [安全设置](baseline/screenshots/d-account-security.png)，邮箱验证与密码相关操作按原表单授权 |
| `/logout` | logout | [退出确认](baseline/screenshots/d-logout.png)，GET 确认与 POST 撤销分开 |

## 工具注册表

[注册配置](../../tools_config.yaml)及[加载逻辑](../../tools/__init__.py)。内部工具由 `tools/<id>/` 注册，主体位于 `templates/tools/<id>/_body.html`，保留脚本、字段、交互和输出格式。普通工具展示游客初态，FCST 与报销展示有明确授权的销售用户。处理动作来自源码，未逐项上传、转换或校验结果。

| 工具与证据 | 页面或目标 | 注册 ID | 需保留的操作 |
| --- | --- | --- | --- |
| [PDF 合并](baseline/screenshots/d-pdf-merge.png) | `/tools/pdf-merge` | `pdf_merge` | 多文件添加、排序、合并、预览与下载 |
| [PDF 拆分](baseline/screenshots/d-pdf-split.png) | `/tools/pdf-split` | `pdf_split` | 拆分页段、范围校验和结果下载 |
| [PDF 加水印](baseline/screenshots/d-pdf-watermark.png) | `/tools/pdf-watermark` | `pdf_watermark` | 水印文字、字号、颜色、透明度与旋转角度 |
| [PDF 旋转](baseline/screenshots/d-pdf-rotate.png) | `/tools/pdf-rotate` | `pdf_rotate` | 角度、页码选择、旋转与导出 |
| [PDF 转 Word](baseline/screenshots/d-pdf-to-word.png) | `/tools/pdf-to-word` | `pdf_to_word` | 转换为 DOCX，保留扫描件提示 |
| [AI 作图](baseline/screenshots/d-ai-create.png) | `Gallery /create` | `ai_image` | 外链到创作，未配置隐藏。/tools/ai-image 是配置占位，未挂载 Flask 页面 |
| [图片压缩](baseline/screenshots/d-image-compress.png) | `/tools/image-compress` | `image_compress` | 质量、最大边长及结果大小 |
| [FCST 预测合并](baseline/screenshots/d-fcst-merge.png) | `/tools/fcst-merge` | `fcst_merge` | 专有授权、料号映射、导入导出与预测合并 |
| [图片格式转换](baseline/screenshots/d-image-convert.png) | `/tools/image-convert` | `image_convert` | 单图输入、目标格式、质量与下载 |
| [图片转 PDF](baseline/screenshots/d-image-to-pdf.png) | `/tools/image-to-pdf` | `image_to_pdf` | 多图顺序与 PDF 输出 |
| [JSON 格式化](baseline/screenshots/d-json-formatter.png) | `/tools/json-formatter` | `json_formatter` | 格式化、压缩、校验、复制 |
| [时间戳转换](baseline/screenshots/d-timestamp.png) | `/tools/timestamp` | `timestamp` | 秒与毫秒、日期双向转换、中国时间 |
| [Base64 编解码](baseline/screenshots/d-base64.png) | `/tools/base64` | `base64` | 文本和文件编解码、下载 |
| [URL 编解码](baseline/screenshots/d-url-codec.png) | `/tools/url-codec` | `url_codec` | 编码、解码和复制 |
| [UUID 生成器](baseline/screenshots/d-uuid-gen.png) | `/tools/uuid-gen` | `uuid_gen` | 数量和格式选项、批量生成 |
| [二维码生成](baseline/screenshots/d-qr-gen.png) | `/tools/qr-gen` | `qr_gen` | 内容、尺寸、边距、配色和下载 |
| [哈希计算](baseline/screenshots/d-hash-calc.png) | `/tools/hash-calc` | `hash_calc` | 文本或文件摘要、算法选择 |
| [正则测试器](baseline/screenshots/d-regex-tester.png) | `/tools/regex-tester` | `regex_tester` | 表达式、标志、样本文本和匹配 |
| [SQL 格式化](baseline/screenshots/d-sql-formatter.png) | `/tools/sql-formatter` | `sql_formatter` | 美化、压缩、语句计数、复制 |
| [Word 转 PDF](baseline/screenshots/d-word-to-pdf.png) | `/tools/word-to-pdf` | `word_to_pdf` | DOCX 输入及旧 DOC 限制 |
| [Markdown 预览](baseline/screenshots/d-markdown-preview.png) | `/tools/markdown-preview` | `markdown_preview` | 源码、渲染、安全过滤、快捷键 |
| [文本去重](baseline/screenshots/d-text-dedup.png) | `/tools/text-dedup` | `text_dedup` | 逐行去重、选项、结果复制 |
| [单位换算](baseline/screenshots/d-unit-convert.png) | `/tools/unit-convert` | `unit_convert` | 类别、原单位与目标单位换算 |
| [颜色转换](baseline/screenshots/d-color-convert.png) | `/tools/color-convert` | `color_convert` | 颜色输入、预览与格式转换 |
| [数据格式转换](baseline/screenshots/d-data-convert.png) | `/tools/data-convert` | `data_convert` | 数据格式互转、文本或文件处理 |
| [PDF 压缩](baseline/screenshots/d-pdf-compress.png) | `/tools/pdf-compress` | `pdf_compress` | 压缩级别与文件输出 |
| [PDF 解锁/加密](baseline/screenshots/d-pdf-protect.png) | `/tools/pdf-protect` | `pdf_protect` | 密码加密和解锁 |
| [报销助手](baseline/screenshots/d-reimbursement.png) | `/tools/reimbursement` | `reimbursement` | 专有授权、周期、票据、OCR 和汇总 |
| [发票提取与批量打印](baseline/screenshots/d-invoice-printer.png) | `/tools/invoice-printer` | `invoice_printer` | 压缩包与散件、提取、预览、选择、打印及归档 |

### 同一 URL 内的视图与兼容入口

- [FCST 上传合并](baseline/screenshots/d-fcst-upload.png)与料号映射共用入口。报销助手另实测 [发票管理](baseline/screenshots/d-rb-invoices.png)、[周期管理](baseline/screenshots/d-rb-periods.png)、[办事处](baseline/screenshots/d-rb-offices.png)、[产品线](baseline/screenshots/d-rb-products.png)、[类别](baseline/screenshots/d-rb-categories.png)、[汇总导出](baseline/screenshots/d-rb-export.png)。这些标签与仪表盘均有桌面和移动视图。
- [旧发票入口](baseline/screenshots/d-zip-extractor.png) `/tools/zip-extractor` 与 `/tools/invoice-printer` 共用 Blueprint，另保留旧 `/analyze`。遗留 zip_extractor 模板不计第二个工具。打印、预览、上传结果弹层及留存确认未实操。
- 主站 `/create` 和 `/gallery` 在配置有效时 302 到模块，配置缺失时 404。无单独模板。`/auth/mobile/bindings` 返回 JSON。`/diag` 是受限诊断，`/healthz`、图标与静态资源也不计页面。

## 客户项目

以下均加前缀 `/customer-projects`，模板在 `templates/customer_projects/`。开关、试点、组织成员身份及记录范围共同约束可见性。管理样本同时具备站点管理员和组织管理身份。

| 后缀 | 模板 | 页面与功能 |
| --- | --- | --- |
| `/` | dashboard | [我的工作台](baseline/screenshots/d-crm-home-full.png)，待办、市场规模、跟进与项目概览 |
| `/customers` | customers | [客户列表与新建](baseline/screenshots/d-crm-customers.png)，筛选、客户分层 |
| `/customers/<customer_id>` | customer_detail | [客户详情](baseline/screenshots/d-crm-customers-detail.png)，联系人、等级、项目入口 |
| `/projects` | projects | [项目台账](baseline/screenshots/d-crm-projects.png)，筛选、保存视图、导出 |
| `/projects/new` | project_new | [带客户上下文的表单](baseline/screenshots/d-crm-new-form-full.png)，缺客户参数时[回客户列表并提示](baseline/screenshots/d-crm-projects-new.png) |
| `/projects/<project_id>` | project_detail | [项目详情](baseline/screenshots/d-crm-projects-detail-full.png)，阶段、成员、活动、评论、物料、竞品、商务字段和派生 |
| `/market-scope` | market_scope | [市场规模](baseline/screenshots/d-crm-market-scope.png)，TAM、SAM、SOM |
| `/lifecycle` | lifecycle | [生命周期](baseline/screenshots/d-crm-lifecycle.png)，筛选与阶段汇总 |
| `/imports` | imports | [管理角色导入](baseline/screenshots/d-manager-imports.png)，模板、预览、提交和撤回。销售[实测 403](baseline/screenshots/d-crm-imports.png) |
| `/trash` | trash | [管理角色回收站](baseline/screenshots/d-manager-trash.png)，恢复入口。销售[实测 403](baseline/screenshots/d-crm-trash.png) |

版本冲突时，项目相关表单可返回 `conflict.html` 和 409，为提交状态，仅源码。Excel 导出和导入模板返回文件。

## 统一后台

前缀 `/admin`，均由站点管理员实测。共用 `templates/admin/_base.html`，各页文件与最后一段对应，首页为 dashboard，客户项目为 customer_projects。未提交管理写操作。

| 后缀 | 页面与保护范围 |
| --- | --- |
| `/` | [仪表盘](baseline/screenshots/d-admin-home-full.png) 用户、调用和趋势图 |
| `/users` | [用户](baseline/screenshots/d-admin-users.png) 启停、昵称、密码重置、权限、专有工具、限额、套餐、积分调整、删除 |
| `/tools` | [工具](baseline/screenshots/d-admin-tools.png) 注册信息与启停 |
| `/logs` | [日志](baseline/screenshots/d-admin-logs.png) 筛选与中国时间 |
| `/settings` | [设置](baseline/screenshots/d-admin-settings.png) 站点、额度和注册赠送配置 |
| `/redemption` | [兑换码](baseline/screenshots/d-admin-redemption.png) 生成与记录 |
| `/gallery` | [AI 管理](baseline/screenshots/d-admin-gallery.png) 仅服务未配置状态。策展、审核、删除、Provider 和工作流操作仅源码 |
| `/customer-projects` | [客户项目设置](baseline/screenshots/d-admin-customer-projects.png) 组织成员、策略与权限配置 |

## Gallery 模块

路径相对 `gallery.mindfulpenpal.com`，页面在 `apps/gallery-web/src/app/` 对应段的 `page.tsx`。使用本地模拟的上游数据，登录态由本地 Flask 识别。

| 路径 | 页面与状态 |
| --- | --- |
| `/` | 源码 redirect 到 `/gallery` |
| `/gallery` | [游客](baseline/screenshots/d-ai-gallery.png) · [登录](baseline/screenshots/d-signed-gallery.png)。搜索、媒体分类、方向、模型、排序、作品墙及查看器。仅一件示例，未测真实图片流 |
| `/gallery/[slug]` | [详情](baseline/screenshots/d-ai-gallery-detail.png)。提示词、参数、作者、交互与下载，真实授权未测 |
| `/create` | [游客](baseline/screenshots/d-ai-create-full.png) · [登录](baseline/screenshots/d-signed-create.png)。图片与视频、API 与工作流、参考输入、可见性、积分档位、结果与历史按目录能力提供。仅演示图片选项 |
| `/my-images` | [登录引导](baseline/screenshots/d-ai-my-images.png) · [个人作品空态](baseline/screenshots/d-signed-my-images.png) |
| `/favorites` | [登录引导](baseline/screenshots/d-ai-favorites.png) · [收藏空态](baseline/screenshots/d-signed-favorites.png) |
| `/tasks` | [登录引导](baseline/screenshots/d-ai-tasks.png) · [任务空态](baseline/screenshots/d-signed-tasks.png)。任务状态、积分和结果按数据展示 |
| `/pricing` | [会员与积分](baseline/screenshots/d-ai-pricing.png)。没有付费套餐数据，未发起结账 |
| `/billing` | [登录引导](baseline/screenshots/d-ai-billing.png) · [账单](baseline/screenshots/d-signed-billing-full.png)。双余额、流水、兑换与门户按数据展示 |
| `/admin` | layout 校验管理员，其他角色 notFound。配置主站后台时[实测跳转](baseline/screenshots/d-ai-admin.png)。未配置时的 AdminConsole 和错误回退仅源码 |

`/login`、`/logout` 为回主站的 307 处理器，缺配置时回画廊。`sitemap.xml`、robots、图标和分享图是资源。`loading.tsx`、`error.tsx`、`not-found.tsx` 是框架状态，仅源码。

## 错误与移动端

Flask 有 400、403、404、413、429、500 六个错误模板。[404](baseline/screenshots/d-404.png) 和上方 403 已实测，其余模板仅源码。401 在错误处理器中按请求类型返回 JSON 或引导登录，表单密码错误可直接返回登录页。JSON 错误不算新页面。

[小程序清单](../../apps/invoice-miniprogram/app.json)登记 `pages/dashboard/index` 仪表盘、`pages/home/index` 票据录入、`pages/dispatch/index` 派车、`pages/mine/index` 我的账号、`pages/review/index` 票据核对。共享账号、绑定、报销周期与移动 API，只作为兼容边界。手机宽度网页截图不能代替小程序验收。
