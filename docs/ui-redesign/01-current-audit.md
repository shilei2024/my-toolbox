# 01 · MAVIS 2.0 现有项目与 UI/UX 审计

2026-12-23 · `feature/mavis-ui-v2` · 源版本 `ec98ae2` · 仅审计

[页面清单](02-page-inventory.md) · [功能保护](03-function-protection.md) · [路线图](04-redesign-roadmap.md) · [截图与视口记录](baseline/README.md) · [路由表](baseline/routes.md)

## 结论

**Mavis 已经能支持持续工作，但首页主要回答“这里有什么工具”。** 一个回来查看上次生成结果的用户，首先看到汇率、分类和九个 PDF 工具。他需要知道任务中心在画廊一侧，才能继续上次的工作。一个销售用户登录后，工具卡片从 27 张增至 30 张，首张卡片反而下移 58 px。身份改变了能看到的清单，却几乎没有改变首屏的优先级。

下一阶段值得先验证一个问题：初访者能否直接找到所需工具，回访者能否从同一位置继续有权限的工作？优先使用已经存在的任务、项目和作品入口。保留无需登录即可用的工具，避免首页为此加载私人数据。

| [主站首页](baseline/screenshots/d-home.png) | [作品画廊](baseline/screenshots/d-ai-gallery.png) | [创作](baseline/screenshots/d-ai-create.png) |
| --- | --- | --- |
| ![主站](baseline/screenshots/d-home.png) | ![画廊示例](baseline/screenshots/d-ai-gallery.png) | ![创作示例](baseline/screenshots/d-ai-create.png) |
| 深蓝导航、分类目录 | 黑色导航、暖白底、黄色操作 | 浅色导航、蓝色操作、独立账户菜单 |

画廊示例图只用于检查布局。不能从这一件占位作品推断真实作品墙质量。

## 证据和边界

- **实测**。Windows 上的 Chrome 157 无头浏览器，隔离副本、内存 SQLite、虚构账号，1440×900、768×900、390×844 三种视口。132 个首屏及分状态视图、26 张长图。已登录主站并验证 Gallery 本地账号识别，实际切换了报销、FCST 标签及手机导航。桌面覆盖最全，平板只查首页、登录和 PDF 合并。
- **受控条件**。汇率外部请求被隔离，失败提示为测试条件。画廊、生成选项和账单由本地测试上游返回，管理员 AI 服务未配置。初轮阻止工具自动 POST 造成的两张工具错误状态已用允许内置示例处理的复测截图替换。保留的是成功预览。部分 Next 导航记录到取消的资源请求，未确认具体来源，未据此认定业务接口故障。
- **源码核对**。认证、计费、任务、存储、权限和内部服务依据源码与现有契约。腾讯云主站与 Vercel 的最近版本证据见[准备记录](README.md)。未再次接入生产服务器、线上用户或外部生成与付费服务。
- **缺口**。未运行真实移动设备、小程序、读屏器、真实邮件链接、支付、生成、OCR、实际文件批次、跨账号数据隔离全套测试及公网性能测试。没有用户访谈或流量数据，以下旅程判断是设计分析，不是已测得的用户流失率。

## 项目结构和运行边界

| 层 | 实际入口和实现 | 对重构的约束 |
| --- | --- | --- |
| 主站 | [app.py](../../app.py) 创建 Flask 3.0.3 应用，Jinja2 服务端渲染。`config.py`、`extensions.py`、`models.py`、`migrations/` 管理配置、扩展、模型及迁移 | 现有表单、URL、模板变量和动态设置继续有效。启动会初始化管理员与工具注册表，所以本次隔离运行 |
| 工具 | [tools_config.yaml](../../tools_config.yaml) → [tools](../../tools/__init__.py) → Blueprint 或外链。`templates/tools_base.html` 包含各 `_body.html` | 28 个主站工具加 1 个 AI 外链。发票兼容旧入口。不要从模板文件数推导线上工具数 |
| 前端公共层 | [base.html](../../templates/base.html) 提供导航、主题、通知、跳转、页脚、CSRF。Bootstrap 5.3.3、Icons 1.11.3、原生 JS。`static/js/main.js` 管主题和提示，`result.js` 管异步结果，`tools.js` 校验 PDF 页段，另有合并、FCST 脚本 | 浏览器事件依赖 ID、数据属性和加载顺序。Bootstrap 与图标依赖 CDN，后台图表及打印另有外部脚本 |
| 账号和后台 | `auth/`、`admin/`、`templates/admin/_base.html`，Flask-Login、WTF、Limiter、SQLAlchemy 2。网站会话、邮件动作、身份绑定和移动会话各有模型 | 邮箱验证、旧链接、会话撤销、管理员授权均由服务端决定。保持一个统一管理入口 |
| 客户项目 | `customer_projects/` 提供 HTML、v1 API、权限与领域服务。`shared/` 承载组织、审计和通知等共享能力 | 与通用工具注册表分开，受组织、成员、角色和数据范围限制；项目变更有版本冲突处理 |
| AI 模块 | `apps/gallery-web/` 使用 Next.js 16.4.6 App Router、React 19.2.4、TypeScript、Tailwind 4 与手写 CSS，`src/app`、`components`、`server`、`lib` 各有职责 | 页面和 BFF 独立部署，产品身份、账号、积分与任务仍属 Mavis。`SiteHeaderGate` 在画廊列表让位给 `ShowcaseGallery` 自带页头 |
| 生成服务 | `services/generation-service/src/`，Node.js、TypeScript、Fastify 5、pg、BullMQ、Redis、Provider 适配器、媒体持久化及任务中心 | PostgreSQL 记录业务事实，队列用于调度。浏览器不能直接调用供应商或读取存储凭据 |
| 移动与交付 | `apps/invoice-miniprogram/` 为原生微信小程序。`deploy/`、`scripts/ops/`、`tests/`、`.github/workflows/ci.yml` 为部署、运维和验证入口 | 腾讯云主站与 Vercel Gallery 分开验收。仓库存在 Gunicorn、systemd、代理及容器配置，未据此推断线上各进程或镜像版本 |

### 核心链路

1. **账号与权限**。`auth/routes.py` 处理密码登录与回跳，`auth/email_routes.py` 和注册服务处理邮件动作。`session_service` 管会话签发、加载和撤销，Gallery 服务端通过主站会话内省取得角色与会话引用。移动端另有可撤销会话。站点管理员、会员计划、专有工具授权、客户组织角色是不同判断。
2. **次数与积分**。主站 [auth/decorators.py](../../auth/decorators.py) 按工具、中国日期、匿名标识或用户 ID 检查剩余次数和自定义上限。`member/pro/vip` 与管理员在该装饰器中豁免，专有工具另验授权。生成时选择免费或会员积分，提交幂等键。生成仓储按档位预占，成功结算，失败或取消按状态释放。账单仓储分别查询两类账户，兑换进入会员积分。支付适配代码含 Stripe，未核实任何渠道的生产开通情况。
3. **AI 请求**。主站卡片或跳转 → Gallery 创作页 → `/api/generation/workflows`、`/api/generations` → [内部 HTTP 服务](../../services/generation-service/src/gallery/http-server.ts) → 生成仓储、队列、Worker、Provider、持久化。作品、任务和账单通过各自 BFF 读取。公开作品的失效会话恢复策略不可套用于个人资源。
4. **文件**。常规结果使用上传目录与会话授权下载，`utils/cleanup.py` 的目录清理只遍历顶层过期文件。报销另有附件记录、预览归属检查和子目录。发票工作台有浏览器解压、选择、打印及留存路径。AI 输出经 `pipeline/` 和 `storage/` 持久化到默认 COS，供应商临时地址不应充当作品永久地址。不能统一承诺所有文件按同一时限删除。

### 样式与组件分布

| 样式来源 | 约大小 | 观察 |
| --- | ---: | --- |
| [主站样式](../../static/css/style.css) | 27 KB | CSS 变量、三套主题、Bootstrap 覆盖和工具补丁。卡片在 1100、992、768 px 附近由四列逐步变为单列 |
| [客户项目样式](../../static/customer_projects/customer-projects.css) | 27 KB | 模块导航、数据表、指标与详情，另配独立 JS |
| [Gallery 全局样式](../../apps/gallery-web/src/app/globals.css) | 58 KB | 浅色、布局、按钮、创作、账号和管理组件 |
| [画廊样式](../../apps/gallery-web/src/app/gallery/gallery-showcase.css) | 20 KB | 独立 sc 前缀、导航、媒体墙和查看器 |
| 报销与发票主体模板 | 90 / 55 KB | 混合 HTML、样式和脚本。模板文件大小并非网络传输量 |

## 15 项体验审计

| 维度 | 证据及用户影响 | 下一步设计验证 |
| --- | --- | --- |
| 1 品牌形象 | [主站](baseline/screenshots/d-home.png)左上角是渐变 M，[Gallery 常规页](baseline/screenshots/d-ai-create.png)显示文件图形，画廊列表又换为另一套标头。与[现有规范](../architecture/brand-spec.md)的统一标识目标有偏差 | 核对实际资源和品牌命名，确认主品牌、工具箱与模块层级，保留稳定回首页路径 |
| 2 科技感与品质 | 首页已有渐变、悬停和深色主题。真正反映系统能力的任务进度、输出与下一步集中在模块里 | 先呈现可执行任务、反馈和恢复路径。只有真实数据才能呈现进度 |
| 3 信息架构 | 游客按五类浏览，PDF 占首组九项。AI 作图归图片，任务归 Gallery，客户跟进另有入口 | 分开验证找工具、继续任务、处理项目三种意图 |
| 4 导航 | [画廊列表](baseline/screenshots/d-ai-gallery.png)与[详情](baseline/screenshots/d-ai-gallery-detail.png)更换导航结构，主站称“作品画廊”，模块内称“发现”“灵感画廊” | 固定产品返回、当前位置、账号和任务入口，统一中文名称 |
| 5 页面布局 | [PDF 合并](baseline/screenshots/d-pdf-merge.png)用 8/4 栅格，额度独占右栏。[发票](baseline/screenshots/d-invoice-printer.png)整行，[报销](baseline/screenshots/d-reimbursement.png)仍挤在左侧 | 短表单、双栏编辑、数据工作台各用合适宽度，额度靠近操作 |
| 6 空间利用率 | [手机首页](baseline/screenshots/m-home-full.png)全高 7923 px。首卡距顶 579 px，只有第一张完整可见。分类可跳转，卡片纵向浏览仍长 | 降低非主任务区高度，对照紧凑列表与视觉卡片 |
| 7 工具卡片 | 标题、图标、描述、额度、箭头在所有卡片重复。默认最低高度 236 px，手机为 210 px。简单编码和复杂作图视觉权重相近 | 保留专有标志与可用性，区分常用入口和完整目录 |
| 8 字体排版 | 标题 17 px、卡片说明 12 px。后台[用户表](baseline/screenshots/d-admin-users.png)表头窄到逐字换行。创作页、客户页多用英文眉题 | 按中文行长和字段意义确定层级与列宽，避免关键短语拆字 |
| 9 色彩 | 深色主题汇率文字 RGB 237/243/255，底色 240/240/240，实色对比约 1.02∶1。[隐私](baseline/screenshots/d-privacy.png)和[条款](baseline/screenshots/d-terms.png)沿用深灰正文，深底难读 | 三主题分别验证正文、弱提示、按钮、错误与禁用状态 |
| 10 图标 | 首页水印卡 `bi-stamp` 的伪元素没有内容，保留了空色块。模块之间图形比例、颜色职责不同 | 校对现有字库和图标回退，关键按钮保留文字 |
| 11 组件一致性 | [邮件确认](baseline/screenshots/d-account-email-register-confirm.png)独立米色页面，主站深色。[发票首屏](baseline/screenshots/d-invoice-printer.png)无上传仍出现“压缩包未处理完成”，实测警告 display 为 block、详情为空 | 统一提示的显示条件与表单语义，保留邮件 CSP 和令牌清理 |
| 12 响应式 | [画廊手机页](baseline/screenshots/m-ai-gallery.png)内容宽 497、视口 390，右侧溢出 107 px。顶栏容器为 `sc-topbar-end`，小屏隐藏规则指向 `sc-topbar-actions`。另有首屏创作按钮仍可用 | 在 320、390、768 和桌面复核顶栏、键盘、数据表、弹窗与安全区 |
| 13 交互效率 | [SQL](baseline/screenshots/d-sql-formatter.png) 与 [Markdown](baseline/screenshots/d-markdown-preview.png) 在初始化时自动处理示例并成功计次。匿名会话未点击执行，刷新后显示从 3 降为 2。两次加载后数据库每工具各记 2 次 | 将示例与主动提交区分，单独评审计次语义。禁止借改版悄悄更改额度 |
| 14 页面性能 | 报销首屏约 1598 个 DOM 元素、97,475 字节解码 HTML。首页 489 个元素、32,899 字节。外部 CSS、图标、按需打印库存在额外请求 | 分开测首屏和首次操作。先定位耗时，再讨论拆分；不将本机导航时间当成生产指标 |
| 15 可访问性 | 首次 Tab 可到跳转链接，主站有减少动效规则。首页无 h1。登录邮箱、密码、记住我三个输入的 `labels.length` 均为 0。手机后台先显示整组管理导航 | 补验可访问名称、顺序、错误播报、弹层焦点归还和文字放大。DOM 筛查不能替代读屏验收 |

## 为什么体验仍像工具集合

**首页以工具分类组织空间，用户以要完成的工作组织时间。** 例如，用户能在一张卡上看见“试用 3 次”，却无法从首页直接知道上次创作是否结束。换成会员身份，这个问题依然存在。已有的客户工作台提出“今天先推进什么”，任务中心已有状态和结果，这两个页面提供了可复用的交互思路。

| 游客首页 | 页面高度 | 首张卡距顶 | AI 作图卡距顶 | 首屏内起始的卡片数 |
| --- | ---: | ---: | ---: | ---: |
| 1440×900 | 3608 | 514 | 1396 | 8 |
| 768×900 | 5086 | 486 | 1870 | 4 |
| 390×844 | 7923 | 579 | 2853 | 2 |

单位为 CSS px，计数包含部分露出的卡片。分类锚点和顶栏画廊可缩短路径，表中位置不等于用户必须滚动的距离。下一轮应从“找到工具 → 理解成本 → 执行 → 查看结果 → 继续工作”验证，而非以首页视觉评分代替全站验收。
