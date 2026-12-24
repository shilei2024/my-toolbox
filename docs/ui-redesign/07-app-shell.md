# 07 · Phase 3 设计系统与工作台

2026-12-23 · [定稿规范](06-design-system.md) · [保护矩阵](03-function-protection.md) · 起点 `6f514b9`

## 实施计划与边界

本轮按用户指定范围收窄试点。建立主站公共组件与外壳、工作台和通用工具卡。JSON 与 PDF 仅作为兼容性验证入口，不修改任何工具正文、账户、后台、客户项目或 Gallery 业务页。预计占原试点 4–7 人日中的公共层部分，后续业务改造另估。

- 生产与回退。只在功能分支工作，用不含线上配置的副本和内存数据库验收。不发版。上线前须单独评审，按提交整体恢复旧版模板、样式、展示上下文和脚本，旧主题键保留，无需数据库回滚。
- 复用。沿用 Flask、Jinja、原生 JS 和现有 Bootstrap 业务组件，新增带作用域的设计变量、宏、通用控件和本地图标。通过主站公共模板接入，不触及生成、存储、支付、会话及计次逻辑。
- 成本。搜索使用已授权工具目录。现有作品收藏与工具固定语义不同，本轮不写收藏表，不新增最近使用日志。固定只保存当前浏览器的工具 ID，每次与服务端可见集相交。无需新服务、依赖或前端构建。
- 维护。按[现有验证命令](verification.md)检查主站和相邻 Gallery。桌面与移动以同一组隔离配置对比，检查四种视口、明暗、权限、空态、键盘与原页面兼容。
- 架构。只在视图层复用现有工具过滤、剩余次数、客户模块开关和外链配置。保持全部路由、表结构和 API。无新增线上遥测。后续按现有日志观察渲染失败、请求量和权限异常。

## 本地预览与对照

**实现提交 `7f5151a`** · [本次主站预览](http://127.0.0.1:39080/) · [本地画廊](http://127.0.0.1:39081/gallery)

仅在当前电脑的临时进程存活期间可用。主站使用不含原 .env 的副本、内存 SQLite 和一次性初始化配置。关闭后内存数据消失。请勿输入生产凭据或上传正式业务文件。Gallery 以独立本地构建提供入口，未接入生产会话、生成或计费服务。首页汇率沿用原接口的公开汇率读取。若预览已关闭，可先查看下表，再按[主站说明](../../README.md)在隔离配置下启动同一提交。不要对着生产数据库启动开发实例。

Windows Chrome 157，无头独立配置，设备缩放系数 1。前后使用同一游客条件、27 个可见工具及本地 Gallery 配置。改造前为 `6f514b9` 的曜石和 GitHub 风格，改造后为深色和浅色。每格均为真实浏览器首屏，宽度与高度按 CSS px 记录。

| 视口 | 原深色 | 新深色 | 原浅色 | 新浅色 | 第一张卡片上缘，前 → 后 | 新版完整可见工具 |
| --- | --- | --- | --- | --- | ---: | ---: |
| 1920×1080 | [前](phase-3/before-1920-dark.png) | [后](phase-3/after-1920-dark.png) | [前](phase-3/before-1920-light.png) | [后](phase-3/after-1920-light.png) | 514 → 467 | 20 |
| 1440×900 | [前](phase-3/before-1440-dark.png) | [后](phase-3/after-1440-dark.png) | [前](phase-3/before-1440-light.png) | [后](phase-3/after-1440-light.png) | 514 → 467 | 16 |
| 768×1024 | [前](phase-3/before-768-dark.png) | [后](phase-3/after-768-dark.png) | [前](phase-3/before-768-light.png) | [后](phase-3/after-768-light.png) | 486 → 473 | 10 |
| 390×844 | [前](phase-3/before-390-dark.png) | [后](phase-3/after-390-dark.png) | [前](phase-3/before-390-light.png) | [后](phase-3/after-390-light.png) | 579 → 523 | 4 |

上缘距页面顶部，四舍五入为整数。完整卡按下缘未被视口或固定底栏遮挡统计。新版 1440 与 390 宽的页面高度分别为 1370 和 2631 px。上述为几何测量，不能推算用户完成时间或转化率。

[折叠栏](phase-3/rail.png) · [手机抽屉](phase-3/drawer.png) · [搜索](phase-3/search.png) · [外观选择](phase-3/themes.png) · [手动固定](phase-3/pinned.png) · [本地销售测试账户](phase-3/sales.png)

销售截图来自另一个一次性隔离实例，账号、组织和 17 次自定义上限为测试条件。走真实登录表单、原权限校验和退出流程，未在产品中预填固定工具、销售身份或额度。画廊卡是装饰图形，不展示虚构用户作品。

## 设计系统与组件

遵循[06 规范](06-design-system.md)。公共变量使用 `--mv-*`，新组件放在 `.mv-ui` 作用域内。页面级类为 `.mv-shell`、`.mv-home`。业务正文继续使用原 Bootstrap 和原样式，首页独立使用布局 CSS、Jinja 宏和本地图标，无需引入新依赖。

| 组件 | 复用入口与规则 |
| --- | --- |
| Button、Input、Select | `ui.control` 生成有可访问名称的按钮。`.mv-btn`、`.mv-primary`、`.mv-secondary`、`.mv-input`、`.mv-select` 给原生控件提供统一样式和禁用反馈 |
| Search、Dialog、Dropdown | `ui.dialog` 使用原生 dialog，`#mv-search` 从授权目录搜索，支持分类、上下键和回车。`.mv-dropdown` 使用 details 与按钮选择主题，支持 Esc |
| Card、ToolCard、Badge | `.mv-card` 是表面，`ui.tool_card` 生成入口和独立图钉。`.mv-badge` 标明专有工具。目标、名称、原始描述、权限和启停来自后端，短说明只影响卡片显示 |
| Tabs、Tooltip | `.mv-tabs` 保留分类锚点，按位置标识选中项，支持浏览器前进后退。`data-tip` 给图标提供悬停或聚焦说明，按钮另有可访问名称 |
| Toast、Skeleton、Empty State、Error State | `.mv-toast` 与 `role="status"` 播报，汇率请求使用 `.mv-skeleton`。`ui.empty` 用于无结果和无工具，`ui.message` 保留可关闭提示及持续错误，失败可刷新 |
| 设计变量、响应与可访问性 | 配色、字阶、字重、间距、边框、圆角、阴影、线性 SVG、160 ms 过渡、减少动效、跳转主区、可见焦点。1260、880、680 和 365 px 控制紧凑栏、抽屉、底栏与窄屏显示 |

桌面点左上角折叠，Ctrl / ⌘ + K 搜索。移动端通过菜单或放大镜操作。图钉和卡片 / 列表切换只在浏览器本地保存。`mavis-ui-v2-theme`、`mavis-ui-v2-sidebar`、`mavis-ui-v2-pins`、`mavis-ui-v2-view` 分开存储，新主题偏好先于旧键，旧值不被改写。固定项仅依据本机工具 ID，跨登录可能共享可见偏好，不能用来授予权限。未接入最近使用或跨设备同步。

## 文件清单与业务保护

| 文件 | 变更 |
| --- | --- |
| [app.py](../../app.py) | 共享分类元数据。提供已授权目录、Gallery 源地址和匿名用户当日用量的只读批量查询。无新增路由、写入、迁移或接口改动 |
| [base.html](../../templates/base.html)、[index.html](../../templates/index.html) | 主站公共布局、原闪现消息与邮箱验证、首页模块、工具分类和汇率 |
| [appearance](../../templates/workspace/appearance.html)、[navigation](../../templates/workspace/navigation.html) | 绘制前解析偏好，组合导航、账户、搜索和权限入口 |
| [components](../../templates/workspace/components.html)、[icons](../../templates/workspace/icons.html) | 组件宏、紧凑说明、线性图标 |
| [mavis.css](../../static/css/mavis.css)、[workspace.css](../../static/css/workspace.css) | 公共设计系统与首页布局 |
| [mavis.js](../../static/js/mavis.js)、[workspace.js](../../static/js/workspace.js) | 外壳交互与工作台视图。保留汇率接口、换向、刷新与五分钟更新 |
| [工作台回归](../../tests/test_workspace_ui.py)、[客户项目测试](../../tests/test_customer_projects_phase1.py)、[画廊导航测试](../../tests/test_gallery_external_redirects.py) | 新增四项工作台测试。两项既有测试将过时的 Bootstrap 导航类或旧三选项断言改为新导航、三种偏好与旧值兼容检查，保留业务检查 |
| [进度](README.md)、[路线图](04-redesign-roadmap.md)、[决策](decisions.md)、[清单](feature-checklist.md)、本文与 [22 张截图](phase-3/)、[文档索引](../README.md)、[变更记录](../../CHANGELOG.md) | 记录边界、证据和未验项 |

保留原 29 个工具、分类、URL、兼容路由、专有授权、工具启停与客户工作台独立条件。游客按中国日期读当前匿名记录与 `ANON_FREE_LIMIT`。登录用户沿用 `remaining_for` 和现有豁免规则。外部创作入口不显示猜测的余额。跨模块仅导航，认证、Session、CSRF、用户资料、权限决策、积分、任务、文件处理与 AI 后端均未重构。

## 测试与限制

- Chrome 检查最终运行 103 项通过。13 个宽度检查首屏及页面宽度，四个指定视口测试 Ctrl + K、分类、空结果、键盘选择、固定和恢复、切换布局、汇率换向与刷新。另测系统变化、手动覆盖、旧值、存储拒绝、抽屉、侧栏恢复和登录、隐私、PDF、JSON 页面。该轮无 POST，切换主题后保留 JSON 输入和浏览器文件选择。独立销售轮允许正常登录与退出，登录后 29 个工具和客户工作台可见，管理员入口隐藏，退出恢复 27 个工具。
- 主站没有独立 npm 构建或 TypeScript 任务。Python 依赖检查、语法检查、Jinja 实际渲染、两个脚本的 Node 语法检查、使用已有 ESLint 的未使用变量、不可达代码、重复声明、重复键及参数检查通过。两份 CSS 经 PostCSS 解析。`tests/run_tests.py` 首轮缺旧汇率按钮标识，恢复后 140/140 通过。
- Gallery 仅验证相邻模块。隔离副本复用已有依赖，环境未提供 npm 可执行文件，直接调用项目脚本对应的 Node 入口。ESLint、23 项测试、Next 生产构建、`tsc --noEmit` 和 `SESSION_FLOWS_OK` 均通过。未修改此模块。
- Windows 归档解包使中文报销模板名乱码，补回仓库原件后相关导出与恢复测试通过。按[现有命令](verification.md)全量发现 465 项，默认顺序 392 通过、71 跳过、2 项 Git 初始化报错。独立运行相关两组 10/10 通过。复现原因为 Windows 上 Python 恢复测试环境变量后 Git 的空配置值丢失。未覆盖 Git 配置，未禁用测试。
- 复核将同一次发现中的 `test_real_history_accepts_fast_forward_and_rejects_divergence` 与 `test_detached_old_code_rollback_preserves_local_config_and_database_files` 稳定排到开头，剩余顺序不变。相同 465 项运行结果为 **394 通过、71 跳过、0 失败、0 错误**。默认顺序问题仍在，不能视为默认 CI 全绿。
- 未验收真实移动设备、读屏器、全部浏览器、全站旧模板布局、真实邮件、外部生成与结算、生产会话、专用 PostgreSQL 集成和公网性能。全局搜索目录在其他主站页面需要读取已授权工具，正式发布前需检查慢查询与页面开销。静态资源沿用 `static_url` 版本策略，发布前应按原流程更新资源版本。

**阶段停止点**　只交付公共布局、设计系统和首页。其他业务页、生产试用、主线合并和部署均待后续单独确认。
