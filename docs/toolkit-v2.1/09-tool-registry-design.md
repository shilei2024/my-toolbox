# Tool Registry · 统一注册中心设计

[架构](08-target-architecture.md) · [会话](10-shared-runtime-design.md) · [矩阵](12-feature-upgrade-matrix.md)

**在 [tools_config.yaml](../../tools_config.yaml) 和 [tools 加载器](../../tools/__init__.py) 上扩展。** 一个现有工具 ID 对应一个稳定入口，子动作可以有自己的元数据和加载逻辑。工作台是任务分组，不创建新的额度账户、授权行或首页重复卡片。

## 元数据来源

| 职责 | 唯一维护位置 | 谁能看到 |
| --- | --- | --- |
| 工具身份、名称、短说明、完整说明、旧分类、排序、路径、别名和任务关键词 | 版本化 YAML，保留现有字段，以加载器映射成统一视图 | 服务端及已授权用户的展示子集 |
| 实际页面、处理器和 JS 入口 | 各蓝图提供已知动作到表单、处理端点及静态模块键的映射，加载器验证与注册声明一致 | 浏览器仅获同源允许的展示模块键和可用动作路径 |
| 图标 | 沿用 [workspace/icons.html](../../templates/workspace/icons.html) 的语义图标表。原 icon、color 兼容管理与旧页面 | 工作台只消费语义图标，不从配置注入 HTML 或样式 |
| 默认启用、实际可用、管理员意图 | YAML 初值、运行期挂载检查、[统一后台](../../admin/routes.py)管理的 Tool.enabled 分开 | 用户只见有效结果，管理员见禁用与依赖失败的区别 |
| 真实权益、额度、文件限制与外链目标 | 现有守卫、用户授权、运行设置、各领域策略、服务端配置和 Gallery 工作流 | 每请求过滤后仅提供本人的有效信息及可用目标。不下发内部路径、供应商、未授权项或凭据 |

当前 [卡片宏](../../templates/workspace/components.html) 有独立 summaries，多个蓝图另写工具名称，`app.py` 维护 CATEGORY_META。建议迁移短说明到相应条目，蓝图按 ID 取名称和原类别，类别标题与顺序仍由一张类别表管理。图标绘制和领域表单字段继续留在组件及处理器。避免让 YAML 同时成为业务代码。

## 定义契约 v1（草案）

下表为规范化后的服务端模型名。原 YAML 的 snake_case 键可保留，内部一次映射，禁止同时维护两套同义值。

| 字段 | 类型与要求 | 语义及检查 |
| --- | --- | --- |
| id / name | 稳定字符串 / 中文显示名 | ID 唯一，现有工具不改名换键，兼容 Tool.id 64 字符及授权外键 |
| category / group | 已登记分类 / 主任务组键 | 前者保持原 `pdf/image/business/developer/text` 与 other 兜底，后者供动作聚合。跨组可通过关键词或显式交接查找 |
| description / summary / keywords | 完整文本 / 短文本 / 字符串数组 | 限长、去重、纯文本、转义。搜索覆盖名称、ID、说明、关键词及旧称 |
| route / aliases | 主路径 / 路径列表 | 映射现有 route 和 route_aliases。内部主路径与别名按尾斜杠规范化后全局不冲突。外部跳转独立校验 |
| inputTypes / outputTypes | 非空的类型集合 | 如 pdf、image、json、rows、plainText、docx、task、parameters。声明语义，不能只匹配文件后缀 |
| capabilities | 枚举集合 | 如 preview、rotate、selectPages、split、export、handoff。只发布当前已实现且可用的能力 |
| executionMode | 枚举 | browser、server、hybrid、task。分别指公开本地、同步服务端、按动作分开、原有异步任务 |
| permission | 策略引用 | 由 required_plan 和领域守卫归一化。public、grant、domain、generation 等必须可解析，未知即拒绝 |
| quotaPolicy | 计次策略引用 | 指向原工具使用次数、既有本地免计次、领域策略或生成积分。缺失不可默认免费 |
| supportedFileTypes | MIME 与后缀集合 | 与输入类型一致，无文件填空列表。服务端仍校验格式、内容、解码和预算 |
| fileSizeLimit | 分维度配置引用或空值 | requestBytes、fileBytes、batchBytes、pages、pixels、expandedBytes 等分别解析。无独立文件上限不等于不限整次请求 |
| batchSupport | 对象 | mode 取 single、manyToOne、oneToMany、perItem、rows、generatedList，附上下限来源、顺序和成功语义 |
| actions / defaultAction | 动作列表 / 默认动作键 | 规范动作 ID 为工具 ID 加点及动作名。每个动作继承所有基础字段，覆盖项须声明更细的约束。一个入口可有多个动作 |
| moduleKey / order / enabled | 固定映射键 / 顺序 / 初始值 | 仅本地白名单模块键。声明顺序稳定。默认启用与管理状态分别处理 |

### 举例：拟议的旋转条目

以下是有效 YAML 片段示意，描述目标能力，未写回真实配置。`required_plan` 到 permission、`route_aliases` 到 aliases、`quota_policy.tool_id` 到实际计次键各只有一个来源。

```yaml
id: pdf_rotate
name: PDF 旋转
category: pdf
group: pdf_pages
description: 把 PDF 页面顺时针旋转 90°/180°/270°，可选全部或指定页码。
summary: 调整页面方向
route: /tools/pdf-rotate
route_aliases: []
blueprint_module: tools.pdf_rotate
keywords: [方向, 页面旋转, 横竖页, 扫描件]
input_types: [pdf]
output_types: [pdf]
capabilities: [preview, selectPages, rotate, export, handoff]
execution_mode: server
required_plan: free
quota_policy: {kind: toolUsage, tool_id: pdf_rotate}
supported_file_types:
  - {mime: application/pdf, extensions: [.pdf]}
file_size_limit: {requestBytes: MAX_CONTENT_LENGTH, pages: MAX_PDF_PAGES}
batch_support: {mode: single, maxFiles: 1, multiPage: true}
module_key: pdf.rotate
default_action: rotate
actions:
  - id: rotate
    name: 旋转页面
    next: [pdf_watermark.apply]
order: 35
enabled: true
```

`pdf_rotate.rotate` 指向上述页面与原 POST，`pdf_watermark.apply` 需在水印条目声明。只有两端都支持文件引用、功能已开启且当前用户具备目标操作权限时，才显示继续操作。尚未迁移的动作继续使用原独立页面。每条可用的操作路径都须显式声明。页面旋转只支持 90°、180° 和 270°。

### 子动作不能混淆的情况

| 工具及示意动作 | 运行模式、权限、计次 | 入口和传递 |
| --- | --- | --- |
| pdf_split.extract / pdf_split.split | server，公开，均按 pdf_split 原成功操作计次 | 同一地址，以逗号或分号区分范围。多结果须明确选择 |
| invoice_printer.local | browser，沿用当前公开本地流程，不新增用量请求 | `/tools/invoice-printer` 与 `/tools/zip-extractor` 指向同一动作，旧称参与搜索 |
| invoice_printer.analyze | server，原 analyze 限额，计次 ID 为 invoice_printer | 两处 POST 均识别同一计次键。不得在本地提取失败后暗中上传 |
| invoice_printer.retain | hybrid，先验报销授权，实际调用沿用 reimbursement 的上传与领域规则 | 通过已确认的交接调用目标服务，不继承公开打印权限 |
| reimbursement.upload / reimbursement.ocr | 专有 grant，分别沿用原额度检查及成功语义，重复原件走去重分支 | 保留移动端策略，管理操作不套用统一 P 接口 |
| ai_image.image / ai_image.video | task，登录、可见工作流和原积分结算 | 使用配置的 Gallery 目标及工作流。配置占位 `/tools/ai-image` 不强行注册为本地页面 |

动作条目可指向**另一个已有领域策略**，但必须由服务端固定映射确认。不可用父级公开权限覆盖更严格的子动作。客户项目通过 module_available 和组织服务提供受控目录项，汇率是首页组件，小程序是业务客户端，不强塞进 Tool 表。

## 解析、启停与搜索

1. 启动前解析 YAML，检查重复 ID、动作、规范路径、别名冲突、默认动作、类型、额度 ID、策略引用、无效目标、配置键和模块白名单。验证 next 的目标存在、能接受来源及数量，允许用户主动重复步骤，禁止自动递归执行。
2. 先校验整份定义，再做已批准的同步。无效配置不得造成批量停用或部分写入。保留上个可运行版本并报告脱敏诊断。挂载失败的动作不可用，不能因恢复依赖重置管理员意图。
3. 当前同步会把 enabled 写回，注册成功会重新启用。建议新记录取配置初值，已有记录保留后台意图。移除声明、模块失败、未配置外链必须独立判为不可用。旧 false 无法判断原因时保持关闭并交管理员核对。**提议将后台禁用定义为隐藏并拒绝新执行**，正常禁用保留有效已交付下载，安全撤销立即拒绝。此语义须确认后实施。
4. 每次请求取已挂载、已启用、领域可见的交集。管理员可查看诊断，会员豁免日次数不授予专有工具。额度不足可以查看原功能及提示，提交仍受服务端拦截。导航、固定、搜索、同类推荐、计数、模块加载从同一投影生成。匿名批量读取用量，登录用户按相同策略计算，不能换算 AI 积分。
5. 保留 `mavis-ui-v2-pins` 中的原 ID，渲染时与可见集相交。搜索按名称与旧称精确匹配、前缀、关键词、描述依次排序，同一工具及其别名只出现一条。命中子动作时直接定位相应动作，不自动提交。搜索、菜单和预加载都不得暴露未授权元数据。
6. 服务器以真实路由匹配动作，主地址、旧别名和引用 API 共用守卫。浏览器只能从已授权的同源静态模块映射加载，禁止用请求参数拼接 import。切换账号、授权撤销、管理员停用后重新求值。不得以缓存目录代替单次执行检查。

## 迁移与验收

先读旧配置生成影子视图，仅在隔离环境比对。再逐个补充字段、迁移 summaries 和重复名称，最后切换消费者。每批验证注册 29、内部主路由 28、未配置 Gallery 的访客站内页 26，旧别名 GET/POST 均在。覆盖管理员、普通、会员、专有授权与撤销、停用及外链缺失。不同角色的实际卡片数依授权和客户项目开关变化。

对照 [工具注册测试](../../tests/test_tool_registry_sync.py)、[工作台测试](../../tests/test_workspace_ui.py)、[工具模板测试](../../tests/test_tool_pages.py)、[外链测试](../../tests/test_gallery_external_redirects.py)与私有工具测试。补充冲突定义拒绝、启停跨重启、别名鉴权、动作计次归属、未知字段兼容和未迁移条目回退。配置迁移不要求给每个新展示字段增加数据库列。
