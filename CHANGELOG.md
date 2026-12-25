# Changelog

## 未发布 · MAVIS 2.1 Phase 05 性能与本地验收 / 2026-12-25

- 合并首页额度查询和并发汇率刷新，缓存发票脚本，减少文本页布局偏移，保护主站重复请求与报销上传计次。[前后对照](docs/toolkit-v2.1/20-phase05-performance.md)及[回归与剩余风险](docs/toolkit-v2.1/21-phase05-acceptance.md)已归档，待用户体验。

## 未发布 · MAVIS 2.0 Phase 6 全站精修 / 2026-12-24

- 精简主站旧样式，修复深色文字、键盘焦点、表单标签和大字号换行，改善 Gallery 首屏和视频减弱动态偏好。见[改动与性能实测](docs/ui-redesign/10-site-audit.md)及[92 个场景对照](docs/ui-redesign/phase-6/index.html)。待用户验收。

## 未发布 · MAVIS 2.0 Phase 5 核心业务模块 / 2026-12-23

- [四批改动与测试](docs/ui-redesign/09-core-modules.md)覆盖 AI 创作台、作品画廊、客户项目、账户与统一后台。沿用原入口、服务端权限、任务和积分契约。[20 张隔离环境截图](docs/ui-redesign/phase-5/index.html)已归档，待用户验收。

## 未发布 · MAVIS 2.0 Phase 4 工具页 / 2026-12-23

- [五批共 28 个站内工具页](docs/ui-redesign/08-tool-migration.md)沿用已确认的工作台和双主题，保留原路由、授权、服务端计次与下载流程。SQL 和 Markdown 示例改为手动执行。工具页已通过用户验收。

## 未发布 · MAVIS 2.0 Phase 3 主站工作台 / 2026-12-23

- [主站公共层与首页](docs/ui-redesign/07-app-shell.md)采用精密科技风，支持系统主题、折叠导航、权限过滤搜索、本机固定工具与实际额度展示。保留业务页正文，归档浏览器对照和隔离测试结果。

## 未发布 · MAVIS 2.0 Phase 2 设计定稿 / 2026-12-23

- 确认[方案 A 最终设计规范](docs/ui-redesign/06-design-system.md)，明确双主题与系统跟随、旧偏好兼容、可折叠左栏和顶部功能栏。更新路线图与验收清单，仅涉及文档。

## 未发布 · MAVIS 2.0 Phase 2 设计探索 / 2026-12-23

- 归档[三套工作台原型、主题与截图](docs/ui-redesign/05-design-exploration.md)。仅供本地评审，未改动正式业务页面、接口或依赖。

## 未发布 · MAVIS 2.0 Phase 1 审计 / 2026-12-23

- 归档[全站审计与页面清单](docs/ui-redesign/README.md)、功能保护矩阵、建议路线图和 158 张隔离环境截图。记录自动计次、移动端布局与限流测试条件，未调整运行时行为。

## 未发布 · MAVIS 2.0 准备 / 2026-12-23

- 建立[全站 UI/UX 重构档案](docs/ui-redesign/README.md)，分开记录主站与 Gallery 的版本依据，列出 29 个工具和跨模块功能的保护范围、测试及构建命令。本次仅更新文档。

## 未发布 · 小程序派车保存与核对精简 / 2026-11-17

- 同组按钮统一并排：派车新增/刷新、完成/取消，以及首页快捷录入、新增客户、隐私弹窗和微信账号入口；统一等高与间距，保留原交互。

- 派车单按日期仅首行填写起始公里，后续行自动承接且不可输入；回填日期重新判断顺序并保留周期起始读数。
- “完成编辑”直接保存，删除确认后直接同步；移除外部保存按钮，失败保留编辑内容及旧快照，防止重复点击覆盖。
- 移除发生月份独立卡片，保留为“更多信息”中的可选项，兼容通行账单对账及已有月份。仅客户端变化，无数据库或网站部署。
- 自动回归与体验版发布说明见 [实施记录](docs/product/mobile-dispatch-streamline.md)；真机验收及上传审核待人工完成。

## 未发布 · 平台入口与 Gallery 读取 / 2026-11-17

- Next及eslint-config-next补丁升级16.4.6，独立缓存排除旧元数据；生产依赖审计0漏洞，23项前端回归、lint、类型和生产构建通过。

- 新增隔离生产构建会话链路验证并接入CI；个人读取失败增加重新登录。关闭Cache Components并防止引入受影响的缓存API，npm中危依赖提示仍保留。

- 通用工具页额度随配置显示，纠正匿名按日次数和临时文件删除承诺；文件提示按需折叠，文本工具不显示文件卡片。客户项目测试隔离限流存储，避免测试间429污染。

- 精简主站重复首页入口，统一画廊与个人作品命名，补充画廊到个人作品、收藏、任务入口。
- 公开作品GET因登录失效返回401时匿名重试一次；个人资源、写入和403不降级，保留全部授权校验。
- 读取错误与空结果分开，补充重试及登录入口，精简首页、画廊、收藏、个人作品、账单说明。
- 生产匿名接口返回18件作品；登录失败现象由操作员确认，实际登录会话与线上前端版本待部署验收。详见 docs/product/platform-entry-audit.md。

## 2026-11-17 · 按常见方式填写注册密码

- 注册页恢复邮箱、密码、确认密码；邮件确认页无需再次设置密码，确认后正式注册并发送成功邮件。
- 待验证申请只保存密码摘要，重发保留密码，更改密码时失效旧链接；兼容旧d9链接。
- 新增e0加法迁移；远端检查、恢复库演练及生产更新均通过，操作员确认真实注册流程测试OK。微信即用和既有用户保持兼容。

## 2026-11-16 · 网站邮箱验证注册闭环

- 网站注册先申请邮件，邮箱所有者在链接内设置密码并确认后才创建正式账号，随后发送注册成功邮件。
- 增加待验证/重发/成功引导，旧账号提示验证邮箱以支持找回；保留微信注册即用。
- 新增d9加法迁移、独立待验证申请、兼容邮件任务引用及恢复库/生产升级工具；旧用户与业务归属保持。
- HTTPS闭环、重放/过期/争用、欢迎重试和迁移回归验证中；部署前必须完成PG与恢复库验收。

## 2026-11-16 · 腾讯云账号邮件独立SMTP登录

- 新增 AUTH_MAIL_SMTP_USERNAME/PASSWORD，适配腾讯云每发信地址独立SMTP密码；项目提醒继续原登录配置。
- 凭据必须成对，独立登录须显式发件地址，缺项不混用原密码；无数据库迁移。
- 25项账号邮件、HTTPS及提醒回归通过。

## 2026-11-16 · 账号邮件专用发件身份

- 新增 AUTH_MAIL_FROM，验证/重置邮件可使用专用地址和显示名称，项目提醒保留 SMTP_FROM。
- 复用既有 SMTP；无数据库迁移，新身份必须先在服务商处授权。
- 24 项邮件、HTTPS 表单及项目提醒测试通过；生产尚未切换新地址。

## 未发布 · 普通账号新增客户 / 2026-11-11

- 网站与小程序按发票助手授权开放新增客户；无组织/非销售成员使用个人隔离客户空间，组织客户沿用原权限，不自动授予组织角色或CRM访问。
- 复用客户主数据、等级和审计，刷新两端目录即可同步；校验伪造归属、跨账号选择、撤权和禁用，失败事务回滚。
- 网站新增按钮防重复点击，小程序新增前校验必填名称并回显保存结果。无迁移、新依赖或配置，后端先发布，客户端体验优化需重新上传；参见ADR-0046及普通账号验收计划。

## 0.10.1 后端已部署 · 上传客户意图与旧版重试修复 / 2026-10-31

- 同原件新凭证选择不同客户/等级返回冲突，不静默复用错误归属；未带新客户字段的旧版请求兼容既有五字段receipt。
- 新增API、PG及恢复库断言；操作者确认新业务候选8e8ca49五项恢复库验收通过、历史数据不变，独立审查及CI通过。正式后端1c1f192已完成最终备份、f5无迁移发布及健康/鉴权验证；微信开发工具预览与开发版本0.10.1上传已成功；新功能真机、体验版设置和微信正式审核仍待完成。

## 未发布 · 发票助手界面统一 / 2026-10-30

- 操作者反馈固定候选87084ab在隔离PG16恢复库通过客户上传、等级、网站/Excel、幂等、历史BLOB保护五项验收；生产代码只读核对为main上的8cd9d31且服务active，PostgreSQL 16.14/f5，已跟踪改动仅既有Caddyfile。发布工具固定此代码基线与已验收候选；独立审查、最终备份和真机验收仍待完成。
- 首页、发票录入、票据核对、派车单与账号页统一字号、卡片、间距、按钮和输入框；核对长表单分区，客户长名称换行，增加四个原生标签图标。
- 删除页面重复样式，集中到app.wxss；无新增依赖、API或数据库变更。五份WXML和六份WXSS通过微信开发者工具内置编译器，客户端回归通过；合成数据检查375px和320px布局，正式设备与生产发布仍待验收。

## 未发布 · 移动录入字段补齐 / 2026-10-30

- 补齐同组织客户选择/等级自动带出/按权限新增客户、产品线代码、金额核对状态、完整应酬和出差关联明细；手机号和组织权限不另建。
- 显式明细带快照保存，保留手工金额/日期/事由；新增客户及跨组织隔离、网站和Excel一致性验收。无迁移；本轮仍待生产及真机验证。

## 0.10.0 候选 · 手机完整录入与四标签工作台 / 2026-10-30

- 首页统一当期选择及费用/公里仪表盘，发票录入负责上传、OCR建议、逐项核对和明确确认，新增派车单增改删与网站同步，“我的”集中绑定登录退出。
- OCR复用网站供应商链，成功草稿缓存跨周期复用、PG锁防同票并发付费；确认校验金额/所属/快照，保留手工明细，不自动把识别结果计入费用。
- 派车共用现有明细与里程计算，保留行ID/分摊来源、全aux快照防旧覆盖；仅留存票不冲减公里、不重复加费用。请求/上传/原件晚到响应检查会话，换账号清缓存。
- 无迁移/新依赖；新增API、ADR-0042、恢复库验收及真机发布说明。代码及自动测试不等于已生产部署或真实OCR/微信审核通过。
- 操作者已确认1502ee0恢复库四项验收及历史行指纹全部通过。增加针对be56/f5已启用入口的无迁移发布工件，复用停写备份/022检出与互斥锁，启动前检查代码可读和原行不变，启动后校验主站与手机新旧接口；仍待生产实际执行及新功能真机验证。

## 0.9.48 候选 · 微信票据轻量录入 / 2026-10-29

- 恢复库f5迁移演练已由操作者确认；增加绑定/上传/网站同步/原件/隔离/撤销业务验收工件，微信身份仅在隔离进程使用合成替身，真实微信/真机仍待验证。移动数据接口及绑定码生成补齐网站同一private工具授权，上传等锁后复查，授权撤销立即拒绝读写。
- 操作者确认恢复库API验收及旧数据指纹通过、开发工具首页可编译和隐私指引已保存；新增默认关闭手机入口的生产发布工具，升级前验证服务代码可读，保留既有留存口径与BLOB。不表示微信实际登录、真机或正式审核已完成。
- 新增原生小程序：网站账号绑定、拍照/选图/微信PDF、周期/用途/发生月、顺序上传/失败重试、本人票据和原件查看。已配置用户提供AppID及Logo，尚未真机或发布。
- 平台auth域新增外部身份、一次性绑定码、七天可撤销移动会话及审计，网站绑定仍需密码/CSRF；手机接口拒绝Cookie，不向网站其他模块授权。密钥只在服务器。
- 共用报销保存与原件服务，幂等/内容去重/用量同一事务，手机不录金额、不冲减公里；普通票待确认，其余仅留存。迁移f5a6b7c8d9e0兼容旧BLOB，开关默认false。
- 新增安全、原生JS、迁移与PostgreSQL并发回归、ADR/API/上线手册。个人主体类目/备案/域名/隐私及微信审核仍须后台和真机核验；不表示已生产启用。

## 运维修复 · 发布检出权限 / 2026-10-28

- 修复发布脚本全局umask077使Git新代码成为0600、www-data无法读取的问题；Git merge子进程单独022，父进程仍077保护备份/日志。
- 新增Linux真实Git检出回归，验证代码0644、执行文件/目录0755，私有备份/日志0600/0700。此前mock没有覆盖Linux权限行为。
- 主站6239408已完成e4迁移，权限恢复后操作者确认active、本机和公网HTTP200；历史金额、新增加油票/留存选择、提取阈值及归档入口验收通过，无重复迁移/数据回滚。

## 0.9.47 · 发票留存与通行费分摊 / 2026-10-28

- 发布验证：真实备份已在隔离 PostgreSQL16恢复、迁移及业务验收通过，操作者确认STAGING_SMOKE_OK及历史发票/原件不变；增加停写最终备份、固定SHA快进、正常迁移和HTTPS健康检查的一次性发布工具，尚未声称生产更新完成。
- 独立审查修复：完整明细快照拒绝旧页面覆盖分摊；拒绝覆盖其他账单来源；原件/缩略图 URL 统一引用身份；保留未分类税额；周期删除按全部口径及跨周期剩余引用清理原件。非零未分类费用导出明确提示补齐类别。

- 新增票据用途、计入口径、发生/结算月与独立打印选择，历史记录默认计入；加油票和零散过路费默认只留存。
- 通行账单人工确认后，按同自然月派车行预览、手工调整并分摊，整数分保证合计；快照校验、撤销和私有审计避免重复覆盖。
- 提取工具支持人工确认金额、阈值打印、主动保存全部票据及下载含原 ZIP 的完整归档。原 ZIP 不自动上传。
- 费用汇总、仪表盘、周期卡片及 Excel 排除留存/待确认票据；打印独立筛选，金额未知仍保留。
- 新增迁移 e4f5a6b7c8d9；上线步骤与旧版本误计费风险见 docs/deployment/invoice-retention-rollout.md。小程序尚待开发，准备及完整提示词见 docs/product/wechat-invoice-upload-codex-prompt.md。

## 0.9.46 · 灵感画廊复刻与策展上传 / 2026-10-24

- `/gallery` 按 `gallery.work-fisher.com` 的编辑式布局重做：深色顶栏与 hero、最新作品横向胶片带、暖纸色作品墙、频道分栏 + 模型/方向筛选 + 最新/最多收藏排序，作品卡片按原图宽高比逐行对齐（justified 行布局）。
- 作品详情改为站内浮层：左侧深色舞台可前后翻页，右侧展示标题、模型、尺寸、完整提示词（一键复制）、负面提示词、生成参数、标签以及收藏/点赞/下载；可前往创作台继续创作。
- 画廊首页使用自己的深色顶栏，全站导航在该路由不重复渲染；`/gallery/[slug]` 继续保留为 SEO 落地页与分享链接。
- 新增 `/v1/gallery/facets` 与 `/api/gallery/facets`，一次返回模型分布与图片/视频数量；列表新增 `mediaType`、`sort=popular` 参数（热门按收藏数排序，只返回第一屏以保证分页一致性）。
- 后台“AI 作图 → 策展上传”支持上传图片 + 提示词并直接发布：提示词按原样保存（保留换行与参数段落）并在画廊公开展示；可改标题/提示词/模型/标签/可见性，可下线。
- 策展作品复用 `ai.images` 全链路（审核、可见性、点赞收藏、SEO、下载），新增 `origin='curated'` 与 `curated_by_user_id`；图片经 sharp 摆正、剥离 EXIF，生成原图 + 1600px 预览 + 720px 缩略图写入 COS `curated/` 前缀，写库失败自动回收对象。
- 迁移 `0025_curated_gallery.sql` 仅加列与部分索引，向后兼容；发布与回滚步骤见 `docs/deployment/gallery-showcase-curation-rollout.md`，取舍见 ADR-0039。
- 为满足生产依赖审计，Gallery Web 升级至 Next.js 16.4.3 并固定修复版 `sharp`、`source-map-js`；Generation Service 的 `sharp` 升级至 0.35.5。

## 0.9.45 · 产品线 79 更名与发票 OCR 提速 / 2026-10-24

- 产品线 79 由“物料分组”更名为“先楫”。读取产品线目录时一次性纠正目录行、发票名称文本与应酬/派车/出差明细中的旧名称，命中条件基于旧名，幂等且可重复执行；不做纠正会让汇总与导出封面把该产品线落到“未匹配”分组。
- 发票上传后不再把同一张图重复编码为 base64 随 OCR 请求再发一次，只传 `file_id`；弱网上行节省一整趟图片传输（含 33% base64 膨胀）。
- 百度 OCR `access_token` 改为进程内缓存（有效期 30 天，提前 5 分钟失效），并使用按线程复用的 keep-alive 会话，单张票据少一次换取 token 的 HTTPS 往返与多次握手。
- 图片预处理改为惰性生成，识别命中即停止编码；增值税模板不匹配时通用 OCR 只试 2 个变体，PDF 最多渲染 2 页；PaddleOCR 引擎改为进程内单例，兜底路径不再每次加载模型。
- PDF 上传不再额外渲染 1600 px 预览图并写盘（前端一直用原件 iframe 展示），上传接口一次读取即落盘落库。
- OCR 限流由 10 次/分钟调整为 30 次/分钟，匹配逐张补录的真实节奏。
- 本次无数据库迁移、无新增环境变量、无新增依赖；回滚为恢复上一应用版本并重启。产品线更名结果已写入数据库，回滚代码不会把历史文本改回旧名。

## 0.9.44 · 量产状态与推广物料体验优化 / 2026-09-07

- 客户项目新建页为业务经理/组织管理员增加“量产”状态，并保留服务端权限校验。
- 项目转入量产只需填写变更原因，物料、实际量产日期和结果说明不再作为阻断条件。
- 推广物料品牌选择复用当前用户报销助手的品牌目录，只展示品牌名称并保存名称快照。
- 无数据的物料机会分类卡片不再显示；初始状态只保留添加推广物料入口。

## 0.9.43 · 客户市场规模与提醒项目下钻 / 2026-09-06

- 工作台在整体 TAM/SAM/SOM 下增加按客户汇总的 TAM/SAM/SOM，沿用授权项目范围、非归档口径和客户简称，点击客户可进入其项目上下文。
- 已逾期、今日到期、7 天内到期、长期未更新四个提醒卡片支持筛选下钻；项目结果直接进入详情更新，工作台禁用响应缓存并在下一次访问时实时重算数量与清单。
- 缩短工作台头图区、提升提醒卡片可点击状态和移动端客户规模布局；无数据库迁移、无新增依赖、无新增后台进程。

## 0.9.42 · 客户项目市场工作台与真实邮件调度 / 2026-09-06

- “我的工作台”汇总当前用户可见、非归档项目的 TAM/SAM/SOM，并提供品牌、物料类别下钻；完全复用项目级计算口径，不新增冗余金额字段。
- 主操作路径调整为“客户与项目”：客户列表进入客户详情后再选择或新建项目；保留原项目 URL、查询页与 API 兼容已有书签和集成。
- 邮件提醒新增脱敏配置自检、同生产路径的测试邮件命令、上海时区邮件内容，以及腾讯云 systemd service/timer，每 10 分钟幂等扫描并投递。
- 本次无数据库迁移、无新增第三方依赖；关闭 timer 和两个提醒开关即可停止新扫描及真实发信。

## 0.9.41 · 发票录入与应酬明细客户显示优化 / 2026-09-06

- 上传/编辑发票弹窗移除“报销状态”字段；新发票继续由服务端安全默认为“待报销”，编辑历史发票不会因字段隐藏而重置原状态。
- 关联客户旁新增受组织权限约束的快捷录入入口，复用统一客户服务与审计记录；保存后自动加入下拉并选中，不新增发票专属客户数据。
- 汇总导出的应酬费明细客户选项及 Excel 内容只显示客户简称（简称为空时回退客户全称），不再拼接客户等级。
- 修复火车票先经过增值税模板识别时，百度 `282103` 直接打断通用 OCR 降级的问题；通用识别补齐火车票票号、日期、票价和摘要回填，前端不再暴露百度/腾讯内部错误码。
- CI 安全门禁同步刷新 Generation Service 锁文件中的 `fast-uri`、`fastify`、`qs` 现有间接依赖，`npm audit --omit=dev --audit-level=high` 恢复为零漏洞；不新增业务依赖。
- 本次无数据库迁移、无新增环境变量或常驻进程；回滚只需恢复上一应用版本。

## 0.9.40 · 管理日志中国标准时间校准 / 2026-09-01

- 修复 PostgreSQL 会话时区参与无时区字段写入、导致日志时间可能被重复偏移的问题：旧版无时区字段在写入前统一规范化为 UTC wall time。
- 中国时间展示改用 IANA `Asia/Shanghai`，管理日志明确标注 `UTC+8`，进程日志明确输出 `+0800`；数据库仍保存 UTC，不改变日期筛选口径。
- 新增日志写入与页面显示回归测试、ADR-0036，以及无数据库迁移的腾讯云更新与回滚说明。

## 0.9.39 · 报销客户关联与曜石主题可读性 / 2026-08-31

- 补齐曜石专业对表单、下拉、只读控件、表格、弹窗、警告、分页及业务模块语义表面的高对比样式，修复固定浅色背景与继承浅色文字叠加导致的不可读问题。
- 客户等级统一为 `0-1/A/AA/AAA`；客户项目列表优先显示简称，项目自身 A/B/C/D 项目等级保持不变。
- 报销发票与招待/出差明细可关联同组织客户主数据，显示简称并实时读取客户等级；匿名和历史未关联报销保持兼容。
- 新增向后兼容迁移 `d3e4f5a6b7c8`、ADR-0035、回归测试和腾讯云发布/验收/回滚命令。

## 0.9.38 · 主站工作台信息架构与主题升级 / 2026-08-30

- 将授权可见的“客户项目工作台”首页卡片并入“业务工具”分类，保持原功能开关、权限校验和 `/customer-projects/` 路由不变；分类计数同步包含该业务入口。
- 主站升级为更强调层次和工作效率的工具工作台视觉，保留直接进入工具库的首页结构，不新增营销 Hero 或业务接口。
- 新增默认“曜石专业”、GitHub 风格和明亮风格三种界面；主题使用浏览器本地偏好保存，不新增用户字段、数据库迁移、环境变量或外部依赖。主题令牌可复用给后续平台模块，异常时安全回退默认主题。

## 0.9.37 · 清理开发阶段文档中间物 / 2026-08-30

- 删除 `docs/development/`：`gallery-media-generation-plan.md`（PR #28 已合入，内容由 ADR-0025/0026 与 m4 文档覆盖）；`platform-upgrade-plan.md`（8 项需求 Phase 1–2 已完成，追加的变更记录与 CHANGELOG 0.6.1–0.9.14 重复，剩余待办并入 roadmap M2/M5）。
- 删除 `docs/product/customer-project-tracking-prd.docx`（保留 .md 权威版本，符合文档治理规则）。
- 同步修复 README、docs/README 中对已删除方案的引用；本地清理 `.tmp` 运行日志等未跟踪中间产物。无代码、数据库或部署变更。

## 0.9.36 · 修复机会分类快速转换 / 2026-08-29

- 修复 Design In / Design Win / Evaluation 三类之间无法通过徽章快速转换的问题：隐藏的补充品牌/型号输入仍随表单提交空字符串，触发"推广品牌必填"误报；现在隐藏时同步 disabled（禁用输入不提交，服务端回退到物料现有品牌/型号）。

## 0.9.35 · 机会分类徽章快速转换 / 2026-08-29

- 物料机会徽章（Design In / Design Win / Evaluation / Lost）支持点击直接转换：弹出四类单选弹窗，一步完成类型切换
- Lost 转出时弹窗自动出现推广品牌/型号补充输入（服务端规则前端化）
- 快速转换表单回填主推/型号待确认状态，避免路由默认值清空标记
- 转换沿用既有 material_update_commercial 端点：乐观锁、审计日志、Lost 转出服务端校验全部生效

## 0.9.34 · 交互与命名优化 / 2026-08-28

- 客户项目导航和关键操作图标升级为统一的高对比语义图标容器，加入克制微动效与减少动态效果兼容；物料标记同步升级。
- 汇率预览改为独立 USD/CNY 信息条，默认主题强制使用深色高对比币别文字，避免继承全局浅色 `text-muted` 后不可读。
- 修复添加推广物料单价无法录入小数：价格输入不再依赖浏览器 `number` 控件，统一使用小数文本键盘并规范化常见中文小数分隔符；服务端继续限制最多 5 位小数，增加页面表单小数写入回归测试。
- 修复部分移动输入法一次小数键触控出现 `..`：客户端仅将相邻分隔符折叠为一个 `.`，非连续的非法格式仍由服务端拒绝。
- 修复单机数量/项目年用量空值被默认填 0：保持“单机数量（PCS，整数）”占位符提示。
- 项目页“评估”统一更名为“项目等级”（含新建、编辑、导入导出表头，导入兼容旧表头“评估等级”）。
- 阶段徽章（评估/送样/小批等）可点击弹窗变更阶段，转化记录写入跟进时间线（沿用既有 ProjectStageEvent）。
- “主业务”统一更名为“主负责人”（列表、详情、新建、重新激活、导入导出与错误提示，导入兼容旧表头“主业务邮箱”）。

## 0.9.33 · 物料机会四类分类与 Lost 竞品口径 / 2026-08-28

- 物料机会分类更名为 Design In、Design Win（新增）、Evaluation、Lost，页面按四类分组展示。
- Lost 仅记录竞品信息：推广品牌/型号非必填，新增竞品时即可填写报价；TAM 按"年用量 × 单机数量 × 竞品最高报价"估算。
- TAM = 四类合计，SAM = Design In + Design Win + Evaluation，SOM = Design In + Design Win。
- Lost 转出为其他三类时强制补充推广品牌与型号（或型号待确认），服务端 422 校验。
- 新增约束迁移 `c2d3e4f5a6b7`（downgrade 自动归并 design_win）、API/页面测试与 ADR 0034。

## 0.9.32 · 客户项目协作留言与输入精度优化 / 2026-08-28

- 单机数量统一为整数 PCS；物料与竞品单价最多录入、保存和展示 5 位小数，并自动隐藏无意义的末尾 0。
- 跟进时间线新增独立留言及同组织成员 @ 记录；留言不改变项目版本、下一步或提醒时间，审计仅保存长度和提及人数。
- 点击项目名称可直接打开基础信息编辑弹窗，继续使用现有权限、CSRF 与乐观锁保护。
- 新增只加表迁移 `b9c0d1e2f3a4`、API/页面回归测试、ADR 和生产发布回滚手册。

## 0.9.31 · 客户项目物料机会分类与市场规模 / 2026-08-28

- 推广物料按设计中、已匹配料号机会和竞品替代机会三类展示；点击推广型号或竞品型号即可在弹窗中编辑，继续使用版本锁、权限和审计。
- 项目年用量只接受正整数并以 PCS 展示；历史 Excel 导入同步执行整数校验。
- 新增按“项目年用量 × 单机数量 × 美金单价”实时派生的单条年度机会金额及 TAM/SAM/SOM，不重复存储计算结果。
- Excel 导出增加机会分类和年度机会金额；新增只加列迁移 `a8b9c0d1e2f3`、ADR、staging 验收和回滚手册。

## 0.9.30 · 客户项目 Phase 4 保存与组织共享视图 / 2026-08-28

- 用户可保存当前项目关键字/阶段筛选为个人视图；个人命名空间按组织与用户隔离。
- 组织管理员可发布或删除组织共享视图，同组织成员可使用但不能越权管理。
- 保存内容只接受筛选白名单，不保存 SQL、URL 或公开访问令牌；创建和删除均写入安全审计。
- 新增只加表迁移 `f7a8b9c0d1e2`，并更新腾讯云服务器迁移、试点验证和回滚指导。

## 0.9.29 · 客户项目 Phase 4 受控导出 / 2026-08-28

- 将早期项目 Excel 导出升级为组织级策略控制：默认仅组织管理员和业务经理可用，可配置允许角色、价格列、项目数与输出行数上限。
- 导出严格复用组织与项目成员可见范围，不包含联系人电话/邮箱；不具备价格权限或策略关闭时不生成价格列。
- 新增 Excel 公式注入防护、成功文件 SHA-256 审计、筛选范围审计和超限拒绝审计。
- 使用 write-only XLSX 生成降低内存占用，并新增只加表迁移 `e6f7a8b9c0d1`。

## 0.9.28 · 客户项目 Phase 4 工作日日历与受控导入 / 2026-08-28
- 新增共享组织工作日日历，可把普通工作日覆盖为休息日、把周末覆盖为调休工作日；提醒提前日、逾期日和经理升级日统一使用该日历。后台变更日历或组织提醒策略会取消未发送旧意图并推进策略版本。
- 新增经理可用的历史 XLSX 导入闭环：5MB/1000 行/解压预算限制、固定模板字段识别、逐行预览校验、只提交有效行、批次与行级审计，以及仅撤销导入后未修改记录。原始文件不落盘，错误行不写业务表。
- 新增只加表 migrations `c4d5e6f7a8b9` 与 `d5e6f7a8b9c0`；不新增队列、对象存储或实时推送。附件和共享视图仍需真实需求与权限模型确认后进入后续切片。

## 0.9.27 · 客户项目 Phase 3 生命周期闭环 / 2026-08-28
- 新增经理审批的暂停/终态项目重新激活流程，原阶段事件、失败复盘和活动历史保持不变；负责人、下一步、跟进时间和主业务成员标记在同一事务更新，并继续使用版本锁与幂等键。
- 新增衍生项目页面/API：生成独立项目编号和生命周期，记录来源链接，可选择复制有效成员、物料与竞品；活动和阶段历史不复制，价格沿用可复现快照，不重新请求汇率。
- 新增生命周期页面与 JSON 报表，沿用项目可见范围，返回生成时间、数据时点、筛选和统计定义；当前状态统计明确不是转化率。本阶段无 migration、外部服务或新生产配置，功能继续受客户项目总开关和试点范围保护。

## 0.9.26 · 客户项目提醒覆盖与成员偏好 / 2026-08-28
- 项目可单独启停提醒，并对 PM/FAE 抄送选择继承组织、强制开启或关闭；项目成员可关闭个人邮件接收，主业务和升级经理仍按职责与有效账号规则确定。
- 覆盖策略和成员偏好变化会取消未发送旧提醒；项目覆盖版本进入幂等键，下一次扫描按新收件范围生成意图，避免旧配置继续发送。
- 新增只加表 migration `b3c4d5e6f7a8` 和项目详情管理入口；组织节假日日历仍按路线图留在 Phase 4，本阶段继续明确使用普通周历。

## 0.9.25 · 客户项目 Phase 2 提醒闭环首切片 / 2026-08-28
- 新增组织级提醒策略、到期前/到期日/逾期及分级停滞计算；重复扫描使用稳定幂等键，停用账号不会进入收件人，有效跟进、时间变化、暂停、终态和软删除会取消未发送旧提醒。
- 新增可复用通知发件箱、逐收件人投递记录、dry-run/SMTP 适配器、退避重试、死信、过期领取回收和扫描/发送心跳；统一后台可维护策略并查看安全通知状态，不记录邮件正文或供应商原始错误。
- 新增只加表 migration `a2b3c4d5e6f7`、外部 cron 可调用的幂等 CLI、三重生产开关和初学者部署/回滚手册；默认不扫描且不真实发信，不新增 Redis、常驻提醒线程或独立服务。

## 0.9.24 · 客户项目物料与竞品维护闭环 / 2026-08-28
- 推广物料现可在项目详情页及 Customer Projects API 中编辑品牌、型号、品类、应用位置、单机数量、主推状态和商务字段；竞争方案支持品牌、型号、渠道、在用状态、报价与观察日期编辑。
- 物料和竞争方案更新均使用对象级版本号与原子条件更新，过期版本返回 409，不静默覆盖；删除要求原因并采用软删除，列表与详情隐藏已删除记录但保留历史和脱敏审计。
- 复用现有组织 RBAC、项目可见范围、功能开关和 PostgreSQL 事实源，不新增数据库迁移、外部服务或生产配置；应用回滚可直接回退代码并继续保留既有业务记录。

## 0.9.23 · 客户项目商务台账增强 / 2026-08-27
- 项目新增产品名称与项目年用量；客户台账补齐 A/B/C/D 评级创建和修改能力。
- 推广物料新增单机数量、美元单价、13% 增值税含税人民币单价及 USD/CNY 汇率快照；复用主站汇率服务，录入 USD 或含税 CNY 任一币别即可折算，历史价格不随之后的汇率变化漂移。
- 单价写入仅允许组织管理员、业务经理、业务和 PM，FAE 对价格保持只读但可维护单机数量；新增物料级乐观锁、脱敏审计及权限回归。
- 项目列表新增按当前筛选范围导出 Excel，导出行为写入审计；新增只加列 migration `f1a2b3c4d5e6`，旧项目字段允许暂为空并在编辑时补齐。

## 0.9.22 · 客户项目跟进 Phase 1 核心台账 / 2026-08-27
- 在 Flask 主站新增独立客户项目领域：组织/成员角色、客户/联系人、项目、项目成员、推广物料、竞争方案、追加式跟进、阶段历史、脱敏审计和软删除/恢复；统一后台负责组织初始化与角色维护。
- 新增响应式工作台、项目筛选、客户录入、新建/详情、移动端快速跟进、物料/竞品、成员和回收站页面；项目写入使用幂等键与版本号，冲突返回 409 而不覆盖他人内容。
- 引入 Flask-Migrate/Alembic 和只新增对象的 migration `8904db6a3fa5`；功能开关默认关闭，提供可选试点邮箱、CLI/后台初始化、部署回滚和运维文档。SQLite 兼容迁移及 8 项领域/API/页面测试通过；真实 PostgreSQL staging、性能、备份恢复和生产发布仍是阻断项。
- 补齐项目基础信息编辑、组织时区工作台日期边界、项目详情统一时间线及高风险写入的组织隔离校验；新增物料/竞品、阶段流转、检索和响应式人工验收记录。当前客户项目测试 11 项、全量测试 145 项通过；真实 PostgreSQL staging、性能、备份恢复和生产发布仍是阻断项。
- 修复主站首页客户项目入口：全局权限上下文正确注入，授权试点用户会看到“客户项目工作台”卡片；未授权用户继续隐藏入口并由服务端拒绝访问。

## 0.9.21 · 客户项目跟进 Phase 0 架构冻结 / 2026-08-27
- 基于客户项目跟进 PRD 冻结主站模块化单体、PostgreSQL 事实源、共享组织/RBAC/审计/通知边界、功能开关与试点发布策略；不新建 CRM 服务、Redis、WebSocket 或独立后台。
- 新增状态机、数据字典、乐观锁/幂等事务、Customer Projects API v1、桌面/移动端低保真原型，以及正式迁移、预生产演练和保留数据的回滚计划。
- 本阶段仅交付设计与实施契约，不新增路由、数据库表、依赖或生产配置；Phase 1 仍受业务冻结项确认、正式迁移实现、PostgreSQL 集成和权限/回滚验收门禁约束。

## 0.9.20 · 发票工作台说明清理 / 2026-08-27
- 移除发票工具右侧“可用次数”和旧“使用提示”侧栏，避免本地提取上线后继续展示服务器解压、批次门限等过时说明。
- 移除卡片内重复工具标题、隐私/排障说明和冗长格式描述；页面只保留文件选择、处理、清单、打印、下载、删除、导出及必要错误提示。
- 发票工作台改为全宽布局；本地递归 ZIP、安全门限、清单和打印导出功能保持不变，其他工具仍保留原有侧栏。

## 0.9.19 · 发票 ZIP 全本地提取 / 2026-08-27
- “发票提取与批量打印”改为在浏览器内递归解开 ZIP 并直接生成 PDF 文件，不再上传 Flask 或返回 Base64 JSON，从链路上移除 Cloudflare HTTP 524、请求体门限和重复服务端任务。
- 浏览器端保持最深 8 层、单成员 32MB、单包累计 64MB、压缩比 100 的安全边界；兼容 Windows 路径、无扩展名 ZIP/PDF、内容摘要去重以及损坏/加密包诊断。
- 最多两个顶层 ZIP 并发处理，结果仍按选择顺序加入工作台；JSZip 3.10.1 与许可证作为主站静态资源发布，提取与导出复用同一个可重试加载器，两个固定版本 CDN 仅作降级。
- 历史分析接口继续保留用于兼容和快速回滚；当前页面不再调用接口，不新增数据库、生产依赖、云资源或部署配置。

## 0.9.18 · 发票多压缩包 524 与解压性能优化 / 2026-08-27
- 同一批最多处理两个顶层 ZIP，并在服务端固定双线程并行解压，将两个压缩包的总等待时间从串行相加缩短到接近较慢单包的耗时；保持一次请求、一次用量计量。
- 仅对无扩展名成员执行文件签名识别，不再逐个打开 XML、OFD、图片等明确无关的辅助文件，减少大清单发票包的重复解压和 CPU 消耗。
- 返回结果先按内容去重并检查响应预算，只对最终会返回的 PDF 执行 Base64 编码，避免为被 48MB 响应上限截断的文件消耗 CPU 和内存。
- HTTP 524 不自动重发，避免边缘入口已经超时但 Flask 仍在处理时产生重复任务；补充双包并发、无关成员跳过和页面批量上限回归测试。

## 0.9.17 · 发票压缩包请求诊断与逐包降级 / 2026-08-27
- 统一发票工作台的 ZIP 请求显式要求 JSON 响应，配额、CSRF、上传门限和服务错误不再被登录页或 HTML 错误页吞掉；失败原因会持续显示在页面和对应待处理文件下。
- 多 ZIP 整批受到网关或网络错误影响时自动逐包重试，小压缩包不再被同批失败连带阻断；失败项目继续保留，可直接再次处理或删除。
- 后端返回逐压缩包递归诊断，包括内层包数量、损坏/无效 ZIP、加密或读取异常；新增无效 ZIP 与递归诊断回归测试，不降低原有解压安全限制。

## 0.9.16 · 发票递归解压兼容性修复 / 2026-08-27
- 统一“发票提取与批量打印”工作台继续复用原压缩包工具的递归能力，并按 ZIP/PDF 文件签名识别无扩展名内层文件，兼容更多发票平台下载包。
- Windows 反斜杠目录在腾讯云 Linux 环境统一规范化，深层文件名和来源路径不再因操作系统差异解析错误；无关成员不再提前占用实际解压预算。
- 将真实三层嵌套、无扩展名内包和无扩展名 PDF 纳入自动回归；生产发布明确要求重启宿主机 `mytoolbox.service`，Generation Compose 不负责 Flask 主站。

## 0.9.15 · 发票混合压缩包队列修复 / 2026-08-27
- 发票提取接口新增逐压缩包结果记录；同一批 ZIP 中部分为空、损坏或未提取到 PDF 时，前端会保留对应项目，不再静默丢失。
- 上传待处理清单改用稳定队列 ID 删除，清空时同步清理旧 DOM 与文件输入值，修复删除最后一项仍残留的问题。
- 增加多 PDF 压缩包回归测试；不改变现有上传大小、响应大小和递归解压安全限制。

## 0.9.14 · 主站首页 Hero 区块移除 / 2026-08-27
- 按确认结果直接移除首页顶部 Hero 宣传区和 AI Gallery 横幅，首页进入工具库前不再展示
  提示词式文案、能力卡片或重复入口。
- 工具库、分类导航、实时汇率、登录状态和 Gallery 独立路由能力保持不变。
- 清理对应 CSS 和移动端适配规则；不新增图片、依赖、API、数据库或部署配置，回滚只需
  恢复首页模板和全局样式。

## 0.9.13 · 报销助手品牌目录更新 / 2026-08-26
- 报销助手产品线/品牌目录替换为业务确认的 86 项清单，并严格按提供顺序编号 `01`–`86`。
- 已有用户的旧目录在首次打开报销助手时一次性升级；历史发票中的品牌名称和编号保持不变。
- 目录升级完成后仍保留产品线管理的自定义增删改能力；无数据库结构、API 或依赖变更。

## 0.9.12 · 发票工作台上传与清单交互修复 / 2026-08-26
- 移除腾讯云主站已不适用的 4MB ZIP 限制：默认单包和单批均为 20MB，并根据 Flask
  全局上传门限自动预留 multipart 开销；5MB ZIP 回归测试可正常提取。
- 待处理清单改用真实按钮和事件委托，修复逐项删除、清空待处理、删除勾选及清空全部；
  处理中锁定清单，失败或被跳过的 ZIP 会保留，错误提示不再被成功提示覆盖。
- 补强重复文件识别、进度条竞态、全选状态、CDN 依赖重试和导出 Blob 生命周期；输入格式
  与实际合并能力统一为 ZIP/PDF/JPG/PNG。
- 新增可选发票 ZIP 门限配置和部署说明；无数据库迁移或持久数据变更，回滚只需恢复上一
  版本代码并重启腾讯云 `mytoolbox` 服务。

## 0.9.11 · 发票提取与批量打印统一工作台 / 2026-08-26
- 将“批量提取PDF发票”和“批量发票打印”合并为一个首页入口，支持 ZIP、PDF、
  图片混合选择；ZIP 内 PDF 经原有递归解压和压缩炸弹防护后，直接进入统一预览队列。
- 提取后的 PDF 与本地文件共用选择、删除、单份打印、批量合并打印和 ZIP 导出流程；
  支持继续追加文件，并对展示及打印窗口中的文件名做 HTML 转义。
- 保留 `/tools/zip-extractor` 旧网址及其 `/analyze` 接口作为兼容别名，统一计入
  `invoice_printer` 用量；旧工具数据库卡片在注册表同步时自动禁用，无数据库迁移。
- 回滚：恢复两个 `tools_config.yaml` 条目、移除兼容别名注册和统一上传逻辑即可；
  不涉及持久文件、业务数据或第三方服务变更。

## 0.9.10 · 报销助手三表动态扩容 / 2026-08-25
- 取消应酬费明细、派车单、出差明细原有 9/11/17 条业务限制；数据超过母版预留行时，
  自动复制数据行样式和行高，并将合计行下移。
- 合计公式按实际数据区域动态扩展；派车单 14 条数据仍保持公里承接公式。三张表裁掉
  实际区域外的历史空白格式，并明确设置为宽、高各适配一页，避免产生分页。
- 保留原三工作表、`.xls` 文件格式和小数据量版式；无数据库、API 或依赖变更。

## 0.9.9 · 报销助手三表按日期排序 / 2026-08-25
- 应酬费明细、派车单、出差明细统一按首列日期升序稳定排列；同日数据保持原顺序，
  空日期或非法日期置于末尾。
- 页面加载、保存回显和明细 Excel 导出共用服务端排序口径；派车单在排序后重新计算
  起止公里承接，避免日期顺序变化导致里程链错误。
- 无数据库、API 结构或依赖变更；回滚只需还原报销管理器、页面模板、测试和文档。

## 0.9.8 · 主站与 Gallery 响应式体验重构 / 2026-08-21
- 主站重构为统一的响应式平台首页：新增可访问导航、双应用 Hero、AI Gallery 入口、
  横向分类导航、1–4 列自适应工具卡与多栏页脚；保留原有工具、登录、额度和汇率逻辑。
- Gallery 增加完整移动导航，不再在平板宽度直接隐藏主要入口；桌面和移动端均可返回
  主站工具箱，并保留发现、我的图片、任务、收藏、会员、账单、后台和创作入口。
- 新增可选 `MAVIS_SITE_URL`。服务端只接受 HTTPS 或本地 loopback HTTP；未配置时从
  `MAVIS_AUTH_LOGIN_URL` 推导 Origin，非法值隐藏入口且不向客户端传递登录路径。
- 无数据库/API/依赖变更；回滚只涉及模板、CSS、Header 与链接辅助函数。生产发布仍需
  Preview 的 320px / 768px / 1280px 人工验收与批准。

## 0.9.7 · 修复 H3 参考图上传入口不显示：listWorkflows 透传 mode_meta / 2026-08-15
- 根因：`workflowView()` 重建 defaults 时丢弃了迁移 0019 写入的 `mode_meta`
  与 0021 写入的 `videoResolutions`，前端 `h3Meta` 恒为 undefined，
  "单图生视频 / 多图参考视频"的上传入口与分辨率限档均未生效。
- 修复：`GenerationWorkflowView.defaults` 增加 `modeMeta` / `videoResolutions`
  字段，`workflowView()` 防御性校验后透传（DB JSONB 结构非法时降级省略，
  不影响列表接口可用性）。
- 纵深防御：create 事务内校验参考图模式（`mode_meta.maxImages>0`）必须携带
  1..maxImages 张参考图，空提交 400 且任务不落库，防止 API 直调绕过前端
  校验、任务到 ComfyUI 才失败白耗积分。
- 测试：phase13 新增集成用例——H3 三模式 modeMeta 透传（t2v=0/i2v=1/ref=3）、
  480p/720p 限档透传、普通工作流字段省略、空/超量参考图 create 拒绝且不落库。

## 0.9.6 · 视频生成体验修复：轮询不再重复执行、视频进画廊 / 2026-08-15
- 修复“任务重复执行三次”：轮询以 binding `timeout_seconds` 的 deadline 为主，
  `maxAttempts` 不再提前截断（10 分钟尝试预算曾先于 2 小时超时耗尽，抛可重试
  超时导致队列重复提交）；超时 `retryable` 严格取 binding `retryOnTimeout`；
  轮询间隔自适应升级（1s 起步，每 60 次翻倍，封顶 30s），2 小时任务不再以 1s
  频率打爆 Provider。
- MiniMax H3 参考图上传入口修复：上传 UI 不再依赖“恰好注册 3 个 H3 工作流”，
  改按 `modeMeta.maxImages` 渲染，单图/多图模式均可上传、删除参考图。
- 画面比例与分辨率文案统一：图片“16:9 横图（1344×768）”、视频
  “720p 高清（1248×704）”均展示实际像素；前端 32 对齐与服务端 binding
  `align=32` 双重对齐，尺寸经 `{{width}}/{{height}}` 真实注入工作流。
- 视频作品进入画廊（迁移 0024）：`ai.images` 升级为媒体作品表
  （`media_type`/`duration_seconds`），完成时与图片同一审核（moderation）、
  可见性、发布、点赞收藏链路；画廊卡片静态显示首帧、悬停静音播放、移开复位，
  视频徽标展示时长；SEO（og:image/sitemap）仍只收录图片。
- 创作台最近任务移至右侧预览列，最新在最上；存在进行中任务时每 6 秒自动刷新
  状态；视频支持预览播放与下载入口；失败任务可一键“重新创作”。
- 测试：新增 phase13 视频画廊投影集成测试与 phase6 视频可见性断言；
  phase13 约束断言改为 PostgreSQL 错误码（23514/23505），与消息语言无关。

## 0.9.5 · H3 长任务不再误判：超时放宽到 2 小时且不自动重试 / 2026-08-13
- 根因确认：H3 720p/长视频在消费级显卡上生成超过 30 分钟，binding 超时 1800s
  导致全部 `polling_exhausted`，且 BullMQ 自动重试又在 ComfyUI 重复排队，造成
  “一次点击三个任务/三个视频”。
- H3 三个工作流：timeout_seconds=7200、max_attempts=1、
  `retryOnTimeout=false`（迁移 0023）——超时直接判失败、释放积分，不再重复生成；
  用户在 GPU 空闲后手动重试即可。
- 部署示例 `COMFYUI_POLL_MAX_ATTEMPTS=7200`（与 2 小时超时对齐）。

## 0.9.4 · 视频回传容错：下载/网络失败可重试一次 / 2026-08-13
- ComfyUI 网络/超时错误标记为可重试（此前下载超时直接判失败）。
- H3 三个工作流 `max_attempts` 提升到 2（迁移 0022）：视频生成成功但下载/COS
  转存瞬时失败时，任务自动重试一次，避免“GPU 已出片但页面失败”。
- 部署示例将 `COMFYUI_DOWNLOAD_TIMEOUT_MS` 提到 120s，覆盖慢速家庭上行。

## 0.9.3 · 防重复生成与运行中工作流视频可取消 / 2026-08-13
- 修复“点一次生成出现三个任务”：前端提交增加同步防重；服务端在创建视频任务时对
  同一用户加互斥（FOR UPDATE + 409 video_busy），一个用户同时只能有一个
  pending/running 视频任务，杜绝重复提交与 GPU 堆积。
- 修复“完成的任务不回到页面”：任务详情新增 `mode`（workflow/api），创作台与
  最近任务对运行中的工作流视频显示“取消”按钮（配合
  `COMFYUI_ALLOW_GLOBAL_INTERRUPT=true` 可真正中断 GPU）；API 模式视频仍不可取消。
- OpenAPI 与测试同步：新增视频互斥 PG 集成测试与 mode 字段断言。

## 0.9.2 · H3 卡死修复：binding 超时生效、分辨率限档 / 2026-08-13
- 修复 30 分钟无结果：轮询现在强制执行 binding `timeout_seconds`（H3=1800s），
  超时按可重试错误终止并释放积分，不再无限等待到 1 小时。
- 修复卡死兜底：reconciler 按每个工作流 binding 超时判定陈旧任务（默认下限 15
  分钟），Worker 崩溃/失联后也能收敛。
- H3 分辨率限制为 480p/720p（defaults.videoResolutions，迁移 0021），避免 1080p/2K
  在消费级显卡上超长运行或显存抖动。
- 运维建议：单 ComfyUI + 并发 1 场景设置 `COMFYUI_ALLOW_GLOBAL_INTERRUPT=true`，
  取消运行中任务时才能真正中断 GPU，避免残留任务阻塞后续生成。

## 0.9.1 · MiniMax H3 尺寸 32 对齐与视频参数重设计 / 2026-08-13
- 服务端：ComfyUI Provider 支持 binding `align`（32），H3 三个工作流启用，
  请求宽高自动对齐到 32 的倍数（迁移 0020），消除
  “width and height must be divisible by 32” 报错。
- 前端：视频参数改为「画面比例 + 分辨率（480p/720p/1080p/2K）+ 视频时长」，
  宽高按比例与 32 对齐计算；工作流可通过 defaults.videoResolutions 定制档位。
- 单测新增尺寸对齐用例；Generation 94 项、Gallery lint/构建全部通过。

## 0.9.0 · MiniMax H3 全能参考视频（文生/单图/多图） / 2026-08-13
- 新增三个 MiniMax H3 视频工作流（迁移 0019）：`minimax-h3-t2v-v1` 文生视频、
  `minimax-h3-i2v-v1` 单图生视频、`minimax-h3-ref-v1` 多图参考视频（最多 3 张，
  提示词用 @图片1/@图片2/@图片3 引用），保留 Work-Fisher 原工作流分支全部节点。
- 参考图全链路：前端上传 → Generation API 校验并转存 COS 临时对象 → Worker 下载并
  上传 ComfyUI `/upload/image` → 注入 LoadImage 后执行；任务结束后清理临时对象。
- 平台能力：StorageProvider 新增 `download`；ComfyUI 客户端新增 `uploadImage`；
  占位符支持带数字 token（ref_image_0/1/2）；创建接口 body 上限提升至 6MB。
- 创作台：默认创作方式改为 **API 模型**，工作流为可选；MiniMax H3 以一张
  “全能参考视频”卡片 + 三种模式开关展示，单图/多图模式支持参考图上传与预览。
- 真实验证：三种模式均通过平台全链路（API → 队列 → Worker → 本机 ComfyUI →
  COS），各 8 积分结算；文生/单图/多图分别产出 1024×576 MP4。

## 0.8.7 · 报销助手优化：招待费礼品类别与派车单汇总 / 2026-08-12
- 招待费（应酬费明细）新增“礼品”费用类别，与“餐费”“其他”并列；新增/编辑
  发票的关联应酬费明细与“应酬费明细表”中的费用类别改为下拉选择，历史自定义
  类别值仍保留显示，避免数据丢失。
- 新增发票的费用类别下拉去掉“未分类”“通讯费”“福利”；编辑历史发票时若原
  类别属于以上分类仍保留原值，列表筛选仍可查看全部分类。
- 周期汇总“车辆费用”行按派车单的“公里 + 过桥费 + 停车费”合计汇总；同一产品
  线已有车辆类发票时以派车单为准（与封面及费用分类表导出口径一致），汇总卡片
  金额同步更新。

## 0.8.6 · Ideogram 4 切回 Quality 预设 / 2026-08-10
- Provider 绑定新增 `mu`/`std` 采样参数（仅服务端 binding 可控）。
- `ideogram4-t2i-v1` 从 Default（20 步）切回 Work-Fisher 原工作流的 Quality
  预设（48 步 / mu 0 / std 1.5），默认分辨率 1376×768，积分 3；
  对齐本地运行的效果与耗时。

## 0.8.5 · Ideogram 4 文生图工作流 / 2026-08-10
- 新增 `ideogram4-t2i-v1` 工作流（迁移 0017）：Ideogram 4 双模型 CFG 引导 +
  Ideogram4Scheduler（Default：20 步 / mu 0 / std 1.75）+ euler_ancestral；
  基于【Work-Fisher】Ideogram4半自动文生图V2 简化，擅长版式、文字与写实构图。
- 本机实测 1024×1024 正常出图；绑定参数由服务端 binding 控制。

## 0.8.4 · Qwen 中文生图工作流与创作目录简介 / 2026-08-10
- 新增 `qwen-image-v1` 工作流（迁移 0016）：Qwen-Image + 集成采样器，中文提示词
  理解准确；本机实测中文提示词 768×768 正常出图。绑定参数 steps=20 / cfg=2.5 /
  euler / simple，由服务端 binding 控制。
- 工作流目录：补齐每个工作流的用途简介（SDXL 工作流标注英文提示词更佳，中文
  创作推荐 Qwen）；前端工作流卡片增加“已选”标识与选中态。
- 修正 ComfyUI 集成节点所需的 VAE/CLIP 模型名（`QWEN\qwen_image_vae` 等）。

## 0.8.3 · 强制 workflow/API 模式 Provider 边界 / 2026-08-10
- 新增迁移 `0015_workflow_mode_provider_boundaries.sql`：`workflow` 模式只允许
  绑定 ComfyUI，`api` 模式只允许绑定远程厂商模型；禁用 0007 遗留的跨厂商
  fallback binding，避免 ComfyUI 不可用时生图工作流静默改走即梦/OpenAI/Gemini。
- 修正根目录 `deploy/.env.production.example` 中 `COMFYUI_WORKFLOW_DIR` 为
  `/app/workflows`（与 Dockerfile 一致）。

## 0.8.2 · 本机/Staging ComfyUI 视频冒烟脚本 / 2026-08-09
- 新增 `npm run smoke:comfyui`：通过内部签名 API 提交一条 5 秒私有视频任务并
  轮询到终态，覆盖 API、队列、Worker、ComfyUI 与 COS 全链路；支持
  `SMOKE_API_BASE_URL` 指向 Staging、`SMOKE_USER_ID` 指定测试账号，不打印密钥与完整 Prompt。
- 本机真实复验：任务 `906ed7fe` 完成，960×544 / 5.000s / 1.80MB MP4 已转存 COS，
  积分 reserve→settle 只结算一次，失败任务全部 release；ComfyUI 以文件重定向
  启动避免 tqdm stderr `[Errno 22]`，Worker 直接以 node 启动避免沙箱网络拦截 COS。

## 0.8.1 · M4 上线前修复与发布补全 / 2026-08-09
- **修复 Gallery 生产构建阻断**：`auth-links.ts` 残留 `safeNext` 调用导致
  `next build` 类型检查失败，改为统一使用抽出的 `safeAuthReturnUrl`。
- **修复容器工作流路径**：部署 env 示例的 `COMFYUI_WORKFLOW_DIR` 从
  `/app/src/workflows` 改为与 Dockerfile 一致的 `/app/workflows`，避免容器内
  ComfyUI workflow 加载失败；root `.env.example` 补齐 ComfyUI 变量。
- **preflight 支持视频 Provider**：只配置火山方舟视频密钥时也能通过
  “至少一个真实 Provider”检查，并校验 `ARK_VIDEO_BASE_URL`。
- **CI 修复与补全**：`DATABASE_URL: sqlite:///:memory:` 裸标量导致 workflow YAML
  解析失败（main 自 0.7.17 起 CI 全红），加引号修复；Gallery 任务从仅跑 SEO
  测试改为运行完整单测；phase9 PG 集成测试适配新增 `ark-video` Provider；
  新增 phase13 PG 集成测试覆盖 `ai.generation_assets` 与 fail-closed 媒体工作流。
  发布 runbook 同步最新验证命令与 0001–0014 迁移范围。

## 0.8.0 · Gallery 图片/视频统一工作流与 ComfyUI/Ark 视频闭环 / 2026-08-09
- **统一媒体契约**：工作流新增 `media_type`，目录 API 支持图片/视频与
  workflow/API 双维度过滤；创建 API 仍只接受 `workflowSlug`，Provider 和模型留在服务端 binding。
- **视频生产链路**：新增火山方舟异步视频 Adapter、5/10 秒白名单、流式受限下载、
  COS `videos/` 耐久化与 `ai.generation_assets`；视频任务复用既有队列、积分、审计和任务中心。
- **本机 ComfyUI**：ComfyUI Adapter 扩展为图片/视频共用 Provider，支持 Video Helper Suite
  MP4 输出、LTX 2.3 API workflow、服务端随机 seed 和 server-owned 模型/采样参数；新增默认禁用的迁移与完整本地联调指南。
- **Gallery Web**：`/create` 增加生图/生视频切换、视频时长与结果播放；视频暂为 owner-only，
  不进入公共图片 Gallery。运行中视频不接受用户取消，避免上游继续计费而平台退款；任务进入终态后会刷新积分余额。
- **本地登录与可靠性**：仅对相同 loopback origin 允许 HTTP 登录回跳并允许 Next.js dev origin；修复失败结算 SQL 中 PostgreSQL enum/text 参数类型推断冲突。
- **安全发布**：Provider/模型/工作流迁移后默认 fail-closed，必须经过 Staging 真凭据、成本和内容安全验收再启用。
- **真实链路验证**：Gallery 页面已完成本机 ComfyUI 生图和 960×544、24 FPS、121 帧、约 5.04 秒 LTX 视频；两类结果均上传 COS、写入耐久资产并完成积分结算。

## 0.7.20 · 修复 /create 整页打开时被 CSP 拦截 / 2026-08-09
- **根因**：`/create` 被静态预渲染，而 CSP 中间件只在动态渲染时把 nonce 注入
  页面脚本；静态 HTML 的脚本没有 nonce，配合 `strict-dynamic` CSP 后所有脚本
  被浏览器拦截，页面停留在静态骨架。从画廊页内部点击“开始创作”是客户端导航，
  脚本已加载所以正常——这解释了“主站卡片进不去、画廊页点创作正常”。
- **修复**：`/create` 改为 `force-dynamic` 动态渲染，nonce 正常注入；生产构建
  路由清单中 `/create` 由 Static 变为 Dynamic。

## 0.7.19 · 生图「工作流 / API」分开 + 默认公开到画廊 / 2026-08-09
- **创作目录分离**：`ai.workflows` 新增 `mode`（workflow/api）；每个已启用的
  Provider 模型自动生成一个 API 模式工作流（绑定唯一模型），`/create` 以
  「工作流 / API 模型」两个 Tab 分开选择；`GET /v1/generation/workflows` 支持
  `?mode=workflow|api` 过滤，统一后台工作流卡片显示模式标签。Provider 默认
  disabled，未启用前 API 模式不会出现在创作目录。
- **默认公开**：新任务的作品可见性与 Prompt 默认均为公开（前端初始值、
  workflow defaults、服务端解析回退三层一致）；历史私有/隐藏作品不回填。
- **主站入口修复**：主站 `/create`、`/gallery` 由 404 改为 302 跳转到独立部署的
  Gallery（`AI_IMAGE_EXTERNAL_URL` 未配置时保持 404 fail-closed），避免用户从
  主站路径或旧书签进入时打不开。
- **文档与验证**：新增 ADR-0024；OpenAPI、M1 架构与 changelog 同步；Generation
  Service typecheck + 测试、Gallery lint/测试/生产构建通过。

## 0.7.18 · Gallery 仅部署 Vercel，撤销腾讯云自托管 / 2026-08-09
- **决策**：`gallery.mindfulpenpal.com` 保持 CNAME → Vercel；腾讯云服务器不再运行
  Gallery 容器（ADR-0023 覆盖 ADR-0022）。
- **代码**：删除 `apps/gallery-web/Dockerfile` 与 `.dockerignore`，移除
  `next.config.ts` 的 `output: "standalone"`；`deploy/docker-compose.production.yml`
  移除 gallery 服务与 Caddy 依赖；`Caddyfile.production` 移除 Gallery 站点；
  `deploy/.env.production.example` 移除 `GALLERY_WEB_*` 等服务器端变量。
- **文档**：新增 ADR-0023；`gallery-tencent-self-hosting.md` 改为“已撤销 + 服务器
  清理指南”；腾讯云两篇部署指南、Cloudflare 隧道文档、Vercel 部署指南与 ADR 索引
  同步更新。

## 0.7.17 · 修复 CI 三个任务失败 / 2026-08-09
- **Gallery Web / Generation Service 依赖审计失败**：
  - Gallery：postcss 间接依赖的 `nanoid@3.3.16` 命中高危
    GHSA-2v37-7h3g-55p8，通过 overrides 固定为 `3.3.17`。
  - Generation：`image-size` 无修复版本（ICNS / JXL / HEIF 解析器存在死循环
    DoS），改用 `sharp` 读取图片尺寸，覆盖 Base64 输出与 ComfyUI 本地文件两条
    路径；三个同步 Provider 调用点改为 `await`。
- **Python 测试套件失败**：
  - `config.py` 此前只接受 Postgres 形式的 `DATABASE_URL`，导致
    `sqlite:///:memory:` 被忽略、unittest 进程共享 `instance/app.db`，admin id
    断言变得依赖执行顺序；现在 `sqlite://` 也作为合法覆盖值。
  - 新增 `tests/__init__.py` 并让 CI 使用 `--top-level-directory .`，配合
    `DATABASE_URL=sqlite:///:memory:` 保证测试隔离。
  - 腾讯云 OCR 错误不再把上游 `Message` 拼进异常，避免泄漏响应内容。
- **验证**：Python 112 项测试全部通过；Generation Service typecheck + 87 项
  测试通过；Gallery lint / 生产构建通过；两个项目 `npm install` 审计均为
  0 漏洞。

## 0.7.16 · 修复 Gallery 页面显示不完整（CSP 拦截流式渲染）/ 2026-08-09
- **根因**：`next.config.ts` 静态设置的 CSP `default-src 'self'` 会拦截 Next.js
  App Router 流式渲染用来揭示正文的内联脚本（`$RS` 等），页面打开后停留在头部 +
  加载骨架；`img-src` 同时也会拦截腾讯云 COS/CDN 作品图。
- **修复**：新增 `apps/gallery-web/src/proxy.ts`，用 Next.js 16 Proxy 为每次请求
  生成随机 nonce，并写入请求/响应 CSP 头；Next.js 自动把 nonce 应用到框架脚本、
  页面 JS 与内联脚本。`style-src` 保留 `'unsafe-inline'`（React 内联样式），
  `img-src` 放开 `https:`（Generation Service 已按 `GALLERY_ASSET_HOSTS` 白名单
  校验资源 URL）。
- **验证**：生产构建、单测通过；本地生产模式 + mock Gallery API + 无头浏览器确认
  流式占位节点被移除、作品卡片正常渲染、控制台无 CSP 违规。

## 0.7.15 — M5 unified queue observability / 2026-08-09
- Connected the existing bounded BullMQ/Redis queue snapshot to the unified admin control plane at `GET /v1/admin/queue` and the BFF at `GET /api/admin/queue`.
- Added an on-demand Queue Monitoring tab showing Redis latency, workers, backlog, active/delayed jobs, and retained terminal counts; it is read-only and admin-only.
- Added safe `admin.queue_attention` logging for an unavailable queue or queued work without workers, while returning 503 when monitoring is unconfigured. See ADR-0021.

## 0.7.14 — M3 task-center foundation / 2026-08-09
- Added an additive, source-adapter task summary contract over the existing PostgreSQL-backed Generation Service task record; no dual-write table or queue state was introduced.
- Added signed, authenticated `GET /v1/tasks` and Gallery BFF `GET /api/tasks`, plus the user-facing Gallery `/tasks` center with task state, credit settlement, errors, and result links.
- Documented the one-source cursor boundary and the future multi-source adapter path in ADR-0020.

## 0.7.13 — Phase D code quality and governance / 2026-08-09
- Centralized session-authorized staged-download writes for seven file tools, with path-component rejection and upload-root containment regression coverage.
- Declared the owner-scoped persisted reimbursement export API as the maintained web contract; retained the incompatible legacy POST export payload only as a temporary compatibility boundary.
- Removed obsolete Flask AI-provider variables from the root example and README; image-generation configuration remains in the Generation Service example.
- Retained the tested queue observability primitive for M5 instead of deleting a reusable operational contract. See ADR-0019.

## 0.7.12 — Phase C performance and resource bounds / 2026-08-09
- Scoped Gallery interaction invalidation to the affected artwork detail, removed unnecessary image row locks for interactions/download grants, and retained full public-feed invalidation for deletion or moderation.
- Prevented Generation Workbench polling after unmount and Gallery Explorer stale-response races; anonymous BFF requests now skip session introspection when the Flask session cookie is absent.
- Increased safe sitemap keyset batches from 1,000 to 5,000 entries, reducing cross-service calls without incorrect cursor parallelism.
- Added configurable PDF file-count and page-count resource limits across PDF processing tools. See ADR-0018.

## 0.7.11 — Phase B generation reliability / 2026-08-09
- Made queue cancellation terminal-state safe: pending jobs are removed/signalled before final settlement, and removed or missing queue jobs release credits through the existing idempotent ledger path.
- Added bounded stale-running-job reconciliation, provider health checks with PostgreSQL-backed degraded routing, and worker environment controls for both loops.
- Added delayed Stripe Checkout and owned PaymentIntent success normalization so asynchronous payments reach the existing idempotent credit workflow.
- Moved ComfyUI model and sampling controls fully to server-side catalog bindings, and made remote timeout/network failures retryable for provider failover. See ADR-0017.

## 0.7.10 — Phase A Web / BFF security hardening / 2026-08-09
- Restored CSRF protection for reimbursement and ZIP write routes; anonymous reimbursement ownership now comes only from the signed Flask session.
- Scoped invoice preview and OCR to the attachment owner, validated file IDs before lookup, and added pre-decompression ZIP bomb limits.
- Bound staged tool downloads to the issuing browser session with short-lived authorization and upgraded published result names to 128-bit randomness; replaced `mktemp`.
- Restricted `/diag` to DEBUG/admin, added Gallery anti-framing and transport/content-type headers, made BFF writes fail closed without `Origin`, and added BFF role guards, rate limiting, and error-code allowlisting.
- Added regression coverage for CSRF, owner isolation, OCR path traversal, and ZIP compression bombs. See ADR-0016.

## 0.7.9 · 修复自定义配额用户登录后首页崩溃 / 2026-08-08
- **根因**：`User.custom_limit_map` 在 `custom_limits` 非空时误返回 `None`
  （JSON 解析代码被并入 `display_name`），登录后首页渲染 `remaining_for()`
  抛 `AttributeError`，表现为非管理员账号登录后无法进入网站。
- **修复**：将解析逻辑移回 `custom_limit_map`，`display_name` 只保留昵称逻辑；
  新增回归测试覆盖“带自定义配额的用户可正常登录并渲染首页”。
- **测试加固**：`tests/run_tests.py` 强制使用内存数据库，避免环境变量
  导致测试误写本地 `instance/app.db`。

## 0.7.8 · 报销 OCR 闭环与项目收尾整理 / 2026-08-08
- **OCR 问题闭环**：百度密钥填错已修正，发票上传 → OCR → 回填链路验证通过；
  识别顺序为 百度 → 腾讯云 → 手动填写，失败原因直接显示在页面。
- **收尾整理**：清理本地构建缓存（`.next.bak.*`）、测试报告
  （`tests/test_report.*`）、Python 缓存（`__pycache__`）与 `.tmp`；
  工作区与 origin/main 完全同步，无未提交改动。

## 0.7.7 · 报销 OCR：显示百度 token 获取失败的具体原因 / 2026-08-08
- 百度 token 请求失败时（HTTP 状态、error/error_description）现在会记录日志
  并显示在页面提示里，便于区分“密钥错误/未实名/网络不通”。

## 0.7.6 · 报销 OCR：修复 PDF 发票识别失败 / 2026-08-08
- **根因**：PDF 转 JPEG 使用了不被 PyMuPDF 接受的格式名，转换失败后把
  原始 PDF 字节当图片发给百度，必然识别失败；百度接口报错此前仅记 DEBUG
  日志，原因被静默吞掉。
- **修复**：PDF 转换改用标准 "jpg" 并校验 JPEG 头，转换失败直接放弃该页，
  不再发送原始 PDF；百度接口错误改为抛给上层并显示在页面提示里
  （如服务未开通、额度用尽、图片格式错误等）。

## 0.7.5 · 报销 OCR：百度设为首选识别服务 / 2026-08-08
- 识别顺序调整为 **百度 → 腾讯云 → PaddleOCR → 手动填写**；
- 百度未配置/无结果/接口报错时，原因会直接显示在页面提示里；
- 腾讯云保留为自动备用（无需改动配置）。

## 0.7.4 · 报销助手：修复“提示已回填但实际未识别” / 2026-08-08
- **根因**：OCR 未配置或识别失败时，后端仍返回 `success=true` 且数据全空，
  前端据此提示“已回填发票及关联明细”，但表单实际为空。
- **修复**：前端改为按“实际识别到的字段”判断——有内容才提示已回填，否则
  提示“未能自动识别，请手动填写发票信息”；后端模拟降级改为
  `success=false`，语义更准确。
- **优化**：选择新发票文件时先清空上一张的识别字段，避免残留旧数据。

## 0.7.3 · 项目整理与文档同步 / 2026-08-08
- 清理本地临时产物（`quick-lru.tgz`、`.tmp` 预览图、`.gallery-next-cache`、
  `__pycache__`），`.gitignore` 补充 `.gallery-next-cache/`。
- 文档去重：`docs/README.md` 新增“文档去重说明”，明确新手部署、本地开发、
  变更记录、平台升级方案的权威入口；`docs/changelog/README.md` 标注为历史
  档案，最新变更以根 `CHANGELOG.md` 为准。
- 根 `README.md` 补充项目结构与最新能力说明。
- 无业务逻辑改动。

## 0.7.2 · 修复 Gallery Vercel 构建失败（favicon.ico 格式） / 2026-08-08
- **根因**：Phase 1 手写的 favicon.ico（纯标准库生成）不符合 ICO 规范，
  Next.js/sharp 无法解码，导致 `next build` 失败、Vercel 停留在旧部署
  （新接口如 /api/billing/redeem 一直 404）。
- **修复**：改用 Pillow 生成标准多尺寸 ICO（16/32/48/256），与
  icon.svg / 主站 favicon.svg 同设计；本地 `next build` 已验证全量通过。
- 生成脚本改为 `scripts/dev/generate-favicon.py`（需 Pillow）。

## 0.7.1 · Phase 3 基础：双积分账本 + 积分兑换码 + 创作页积分档位 / 2026-08-07
- **数据库（0010/0011）**：新增 `ai.member_credit_accounts` 会员积分账本；
  流水表增加 `account_type`（free/member）；新增兑换码表
  `ai.redemption_codes` 与会员账本的预留/结算/释放/兑换函数。
- **双账本**：会员档任务从会员账本预留/结算/释放积分（free 任务保持原账本）；
  Gallery 账单页同时显示“免费积分”与“会员积分”两个余额。
- **积分兑换码（国内支付第一步）**：主站后台新增“兑换码”页，可批量生成
  兑换码（每码固定积分）；用户在 Gallery 账单页输入兑换码，会员积分即时到账
  （写审计流水）。管理员也可在用户列表按账本调整积分。
- **创作页积分档位**：/create 新增“免费积分 / 会员积分”选择，提交时携带
  creditTier；免费档只能调用 free 模型（会员档可选全部）。
- **测试**：新增兑换码格式/到账与会员档选择策略测试。

## 0.7.0 · Phase 2：模型配置中心、计分规则、注册赠送可配、模型分级 / 2026-08-07
- **数据库（0009）**：`ai.provider_models` 新增 `tier`（free/member）与
  `credit_cost`（单张积分）；`ai.generation_jobs` 新增 `credit_tier`。
- **模型配置中心**：Gallery 后台新增“模型与计分”面板——每个 Provider 下列出
  模型，可编辑积分档位（free/member）、单张积分、默认模型、启停；
  后端新增 `PATCH /v1/admin/provider-models/:id` 与审计日志。
- **计分规则**：创建任务时优先按工作流 `defaults.pricing` 的
  `"{宽}x{高}"` 定价 × 张数计算预留积分，未配置则回退原
  `credit_cost × 张数`。
- **注册赠送积分后台可配**：主站后台 → 系统设置新增“新用户注册赠送积分”；
  Generation Service 优先读取同一数据库 `public.settings` 中的
  `signup_credit_grant`，未配置时回退环境变量。
- **模型分级 gating**：免费档任务只能选择 `tier=free` 的模型；会员档任务
  可选全部模型（双账本结算在 Phase 3 实施）。
- **会员工具无限使用**：主站 users.plan 为 member/pro/vip 时，普通小工具
  不再受每日免费次数限制；后台用户列表可直接设置会员等级。
- **测试**：新增选择策略分级过滤测试；Phase 8 管理端模型更新覆盖。

## 0.6.1 · 报销发票 OCR 修复（腾讯云识别）与 Phase 2/3 方案 / 2026-08-07
- **修复发票无法识别**：根因是未配置任何 OCR 后端（百度密钥缺失、
  PaddleOCR 未安装），接口一直走“模拟降级”返回空字段。新增腾讯云
  增值税发票识别适配器（TC3-HMAC-SHA256 签名，仅用 requests，无新增
  SDK），识别顺序：腾讯云 → 百度 → PaddleOCR → 模拟降级。
- **配置**：新增 `OCR_SECRET_ID` / `OCR_SECRET_KEY`（可复用
  COS_SECRET_ID/KEY，子账号需有 ocr:VatInvoiceOCR 权限）。
- **测试**：新增 TC3 签名与发票字段映射单测。
- **方案**：platform-upgrade-plan.md 细化 Phase 2（模型配置中心、按
  尺寸/张数计分、注册赠送后台可配）与 Phase 3（微信/支付宝支付分档路径、
  双积分账本、模型分级）设计。

## 0.6.0 · Phase 1：昵称、统一图标、AI 入口、COS 按用户名归档、后台用户管理 / 2026-08-07
- **昵称（#5）**：users 新增 nickname（幂等迁移）；`/profile` 页面可设置昵称；
  主站头部、Gallery 头部、画廊作品署名都优先显示昵称，未设置时显示注册邮箱；
  设置昵称自动同步 ai.user_profiles。
- **统一小图标（#7）**：设计同一科技风图标（紫→青渐变 M + 星芒），主站
  `static/img/favicon.svg` 与 Gallery `app/icon.svg` / `app/favicon.ico` 一致；
  新增纯标准库生成脚本 `scripts/dev/generate-favicon.py`。
- **生图预览居中（#6）**：Gallery 预览区按实际画幅居中显示、完整展示不裁剪，
  并保持所选宽高比。
- **AI 入口卡片（#1）**：主站首页新增“AI 生图 · 画廊展示”Hero 卡片，
  含开始创作 / 浏览画廊入口；两站同步紫青渐变科技风设计令牌（#2 基础）。
- **COS 按用户名归档（#4）**：新上传对象键改为
  `images/{用户名}/{jobId}/{序号}.ext`（用户名取邮箱本地部分 + 用户 ID），
  存量对象不变；桶策略文档同步为 `images/*`。
- **后台用户管理（#3 部分）**：用户列表新增昵称设置、AI 积分查看与调整
  （写 ai.credit_ledger_entries 审计）、删除用户（停用 + 匿名化，保留历史）。
- 方案文档：`docs/development/platform-upgrade-plan.md`（8 项需求与 Phase 2/3 规划）。

## 0.5.14 · 热修：工具注册启动失败（NameError）导致全站工具 404 / 2026-08-07
- **根因**：0.5.12 引入的“残留工具自动禁用”逻辑引用了未定义的
  `entries` 变量（`NameError`），`sync_tool_registry` 在启动时抛异常，
  `register_tools` 被跳过，重启后所有 `/tools/*` 页面都返回 404。
- **修复**：把 `_load_yaml_config(app)` 结果赋给 `entries` 后再循环；
  同时残留工具判定同时按工具 id 与路由双重兜底，避免 id 与路由不一致的
  残留行（如 doc-viewer）漏网。
- **回归测试**：`tests/test_tool_registry_sync.py` 会直接触发该路径，
  防止再次出现启动期工具加载失败。

## 0.5.13 · 修复 /favicon.ico 404 控制台报错 / 2026-08-07
- **根因**：浏览器每次打开页面都会自动请求 `/favicon.ico`，而站点只提供
  `/static/img/favicon.svg`，导致每个页面控制台都出现
  `Failed to load resource: 404`（不影响页面显示）。
- **修复**：新增 `/favicon.ico` 路由，302 重定向到已有的 SVG 图标。
- **测试**：新增 `tests/test_favicon_route.py`。

## 0.5.12 · 修复主站工具死链（doc-viewer 404）/ 2026-08-07
- **根因**：`tools_config.yaml` 是工具的唯一样式来源，但 `sync_tool_registry`
  只做“新增/更新”，不会禁用数据库中残留的旧工具行；残留的
  `doc-viewer` 仍显示在首页，点击进入 `/tools/doc-viewer` 返回 404。
- **修复**：同步工具清单时，YAML 中不存在的已启用工具会被自动禁用，
  首页不再渲染死链（保留数据行，不删除）。
- **测试**：新增 `tests/test_tool_registry_sync.py`，覆盖残留工具禁用与
  已配置工具保持启用两类场景。

## 0.5.11 · 本地开发启动诊断与安全加固 / 2026-08-07
- **dev-up 前置检查**：启动前明确检查 Python 虚拟环境（`.venv`）与 npm 是否
  存在，缺失时直接给出修复命令，不再静默拉起一个立刻死掉的服务，避免
  “网站起不来”且无任何提示。
- **端口与 URL 一致性**：`dev-up.ps1` 现在以 `-RefreshUrls` 调用
  `setup-local-env.ps1`，HOST/PORT/APP_BASE_URL 与各服务 URL 始终对齐，
  不会被残留的旧 `.env`（例如 `PORT=8000` + `APP_BASE_URL=example.com`）
  带偏。
- **本地库安全开关**：新增 `setup-local-env.ps1 -SetLocalDbUrl`，一键把
  Flask 与 Generation Service 的 `DATABASE_URL` 指向本地库
  （127.0.0.1:5433/mavis_dev）；dev-up 检测到外部数据库地址时给出强警告，
  防止本地开发误操作生产数据。
- **文档**：`local-development-bridge.md` 增加本机前置条件（Node 22+、
  Python venv、Redis、本地 PostgreSQL）与对应故障排查项。

## 0.5.10 · 数据库操作量优化（避免打满托管库免费额度）/ 2026-08-06
- **Dispatcher 出站队列空闲退避**：连续空转时轮询间隔从 1 秒指数退避到
  `GENERATION_OUTBOX_IDLE_MAX_MS`（默认 30 秒），队列出现消息时立即恢复；
  空闲查询量从约 8.6 万次/天降到约 2,900 次/天。
- **主站运行设置 TTL 缓存**：`apply_runtime_settings` 从“每个请求查一次库”
  改为进程内缓存（`RUNTIME_SETTINGS_TTL_SECONDS` 默认 30 秒），管理员保存后
  强制立即刷新；数据库不可用时也不再每请求重试。
- **冷启动 schema 探针**：schema 已存在时跳过 `db.create_all()` 的反射检查
  （生产可设 `AUTO_CREATE_SCHEMA=false` 完全跳过），每次冷启动减少 10–30 次
  查询；库不可用时仍按既有兜底继续启动。
- **回迁服务器本地库脚本**：新增 `deploy/switch-back-to-local-db.sh`，一键把
  主站 Flask 与 Generation Service 切回腾讯云本机 PostgreSQL、跑幂等迁移、
  重启服务并关闭 5432 公网监听；自带双环境文件备份，不打印任何密码。

## 0.5.9 · 主站 Vercel 崩溃加固 / 2026-08-06
- **根因**：`mindfulpenpal.com` 全部路由 500（`FUNCTION_INVOCATION_FAILED`）——
  Flask 在 Vercel 冷启动时执行 `_seed_admin` 等初始化，若 `DATABASE_URL` /
  `POSTGRES_URL_*` 指向不可达数据库（localhost、已停用旧库、暂停的 Prisma
  Postgres），连接异常会让整个 serverless 函数无法启动。
- **加固**：启动阶段的数据库/工具初始化失败不再让函数崩溃，改为记录完整
  traceback 后继续启动；PostgreSQL 连接增加 5 秒 `connect_timeout`，冷启动
  失败快速返回而不是长时间挂起。
- **Prisma 池化参数兼容**：自动剥离 `DATABASE_URL` / `POSTGRES_URL_*` 中的
  `uselibpqcompat` / `pgbouncer` 查询参数——psycopg2 会以
  `invalid URI query parameter` 拒绝这类 Vercel Prisma 池化地址，导致冷启动
  直接崩溃。
- **prisma:// 协议回退**：`prisma://` 地址没有 SQLAlchemy 方言，会导致
  `Can't load plugin` 秒崩；程序现在跳过它并按
  `POSTGRES_URL_NON_POOLING → POSTGRES_URL → DATABASE_URL → SQLite` 选择
  第一个可用的 `postgresql://` 地址。
- **Suspended 恢复说明**：Vercel Prisma Postgres 免费档闲置会进入
  Suspended 状态，连接快速失败导致主站 500；排查文档补充 Resume /
  查询唤醒与 Redeploy 步骤。
- **排查文档**：`docs/deployment/environment-variables.md` 增加主站 500 排查
  步骤（Runtime Logs → 数据库地址 → 重新部署 → `/healthz` 验证）。
- **恢复**：生产环境需在 Vercel my-toolbox 检查并修正数据库变量后重新部署；
  代码修复合入 main 后同样需要一次新部署生效。

## 0.5.8 · 统一后台配置缺口修复 / 2026-08-06
- **修复生产 `/admin/gallery` 报“缺少有效的 GALLERY_INTERNAL_HMAC_SECRET”**：根因是
  `deploy/DEPLOY_GUIDE.md` §8.1 的 Vercel 原 Flask 项目配置清单漏掉
  `GALLERY_SERVICE_BASE_URL` 与 `GALLERY_INTERNAL_HMAC_SECRET`，导致生产主站未配置
  统一后台所需变量、无法读取待审核队列。
- **补齐部署文档**：DEPLOY_GUIDE §8.1、部署检查清单与上线验收开关均加入这两个变量
  （值须与 my-toolbox-gallery / Generation Service 完全一致，至少 32 字节）；
  新增 `tests/test_deploy_governance.py` 治理测试，防止文档再次漏配。
- **报错与预检更可操作**：后台未配置错误与 `flask --app app check-gallery-integration`
  预检现在直接提示“在 Vercel my-toolbox Production 配置并重新部署”。

## 0.5.7 · 集成分支同步与真实联调基线 / 2026-08-06
- **同步生产修复到集成分支**：`codex/frontend-backend-integration` 并入 main
  0.5.2–0.5.6 的全部生产修复（COS 上传签名、取消兜底落库、Jimeng Seedream 4.5
  合法尺寸缩放、Provider 失败详情安全日志、Gallery 登录预取 CORS），并并入
  ai-image 本地登录桥与一键开发链路（COS 存储层元数据键名规范化作为防御兜底）。
- **修复合入后的类型错误**：`failureDetail` 改为先提取局部常量再条件展开，
  使 Generation Service `tsc --noEmit` 通过；phase4 契约测试与线上 COS
  “不发送自定义元数据头”行为对齐。
- **真实联调基线（线上实测）**：`gallery.mindfulpenpal.com/api/me/session` 200、
  `/api/generation/workflows` 200、`/api/generations` 401（未登录鉴权，不再是
  旧版本 404）、`/create` 200、主站登录页正常；`api-ai.mindfulpenpal.com`
  从国内网络直连仍 TLS 握手失败（curl 35），但 Vercel 边缘经 BFF 可正常到达
  后端，正式命名隧道仍是让直连稳定的下一步。

## 0.5.6 · 修复 COS 上传签名错误与取消后列表不刷新 / 2026-08-06
- **修复 COS 上传 403 SignatureDoesNotMatch**：上传图片时不再发送
  `x-cos-meta-job_id` / `x-cos-meta-output_index` 自定义元数据头
  （对象键本身已包含任务 ID 与序号，元数据无业务用途），消除
  “The Signature you specified is invalid” 签名校验失败。
- **修复取消后页面不更新**：任务轮询到达终态（已取消/失败）时自动刷新
  “最近创作”列表；从列表点击取消且任务仍在运行时会继续轮询，直到状态
  变为终态，不再出现“显示已取消但列表卡住”的现象。

## 0.5.5 · 修复生成任务取消失效 / 2026-08-06
- **取消兜底落库**：当任务处于“生成中”但队列里已没有活跃任务（worker 重启、
  任务停滞或 BullMQ 记录已过期）时，点击取消会直接把数据库状态改为
  `cancelled` 并释放预留积分，页面不再永远停在“正在停止任务…”。
- **重拾任务先落库**：worker 重新领取到已请求取消的任务时，先完成取消落库
  与积分释放，再短路跳过执行。
- **取消后防复活**：任务被取消后即使 Provider 调用已返回，也禁止被
  `markCompleted` 翻回“已完成”并二次扣费（避免用户同时得到图片和积分）。
- **测试**：新增取消兜底与“仍在信号中不兜底”两类契约测试。

## 0.5.4 · 日志增加失败详情 / 2026-08-06
- **可观测性**：`generation.failed` 与 `provider.attempt_failed` 日志新增
  `failureDetail` 字段（截断的错误消息链，不含密钥与请求体），生产排查时
  不再只能看到 `internal_error` / `provider_unknown_error` 这类笼统代码。

## 0.5.3 · 修复 即梦 Seedream 4.5 尺寸参数 / 2026-08-06
- **修复 400 InvalidParameter**：Seedream 4.5 不再支持 1K（1024x1024），
  火山方舟 API 要求总像素范围在 [2560x1440, 4096x4096] 之间；
  适配器现在会按比例保持用户选择的宽高比，自动升档到合法尺寸
  （1024x1024 → 1920x1920，768x1024 → 1664x2216）。
- **测试**：新增尺寸升档契约测试，覆盖常见预设与极端尺寸。

## 0.5.2 · Gallery 登录跨域修复 / 2026-08-06
- **修复 Gallery 登录跨域（CORS）**：主站 Flask 对受信任的 Gallery 来源（默认取
  `AI_IMAGE_EXTERNAL_URL`，可用 `GALLERY_CORS_ORIGINS` 追加）返回
  `Access-Control-Allow-Origin` / `Allow-Credentials` 并正确处理 OPTIONS 预检；
  修复从 gallery.mindfulpenpal.com 跳转 mindfulpenpal.com/login 被浏览器拦截的问题。
- **回归测试**：新增 `tests/test_gallery_cors.py`，覆盖可信来源、预检、未知来源拒绝
  与环境变量扩展来源四类场景。

## 0.5.1 · 即梦全链路优化 / 2026-08-05
- **即梦多张生成**：Seedream 单次只返回一张，Adapter 对 `count>1` 逐张扇出调用，
  用户 seed 依次递增（seed + index），平台 1–8 张契约全部可用；新增契约测试。
- **队列未配置 fail-fast**：Generation API 在 Redis/BullMQ 未配置时创建请求直接返回
  503，不再产生永远停留在 pending 的任务。
- **创作页体验**：账单接口故障不再阻塞工作流加载；任务轮询增加指数退避（2s→10s）
  并在瞬时失败后继续轮询；未登录时“开始生成”变为登录链接（`/login?next=/create`）。
- **认证页防缓存**：登录/注册/退出页面强制 `Cache-Control: private, no-store`，
  修复 CDN 缓存旧 CSRF token 导致表单提交 400 的问题。
- **真实即梦冒烟**：新增 `npm run smoke:jimeng`（支持 `--health`），只输出安全字段，
  不打印 API key；生产服务器可用其完成 Provider 级连通性与生成验证。
- **统一后台并入主线**：上一分支的 `/admin/gallery` 统一后台随本次发布一起合入 main。

## 0.5.0 · 统一管理后台 / 2026-08-05
- **合并两个后台**：`mindfulpenpal.com/admin` 成为唯一管理入口，新增 AI 作图模块
  （`/admin/gallery`），覆盖概览、内容审核、Provider、工作流、生成任务与审计记录；
  `gallery.mindfulpenpal.com/admin` 配置 `MAVIS_ADMIN_URL` 后 307 重定向到主站，
  Gallery 导航栏向管理员显示“后台”入口。
- **Flask 签名直连**：新增 `utils/gallery_admin_client.py`，用与 Next.js BFF 相同的
  60 秒 HMAC Admin Context 调用 Generation Service `/v1/admin/*`，服务端 RBAC、
  乐观锁与审计不变；新增 `GALLERY_SERVICE_BASE_URL` / `GALLERY_INTERNAL_HMAC_SECRET`
  配置与预检项。
- **权限与降级**：非管理员访问统一后台返回 403；管理服务未配置/不可用时页面友好降级，
  不泄露密钥与内网信息。
- **测试与文档**：新增签名客户端与后台路由契约测试；更新 Phase 8 架构、部署、环境变量、
  上线验收文档。

## 0.4.4 · 优化 / 2026-08-04
- **回跳统一与加固**：注册、登录、退出共用 `_safe_next_url` 白名单，注册/登录页之间透传 `next`；
  拒绝控制字符、反斜杠、携带账号密码的绝对地址，防止开放重定向变体。
- **桥接配置可审计**：Flask 新增 `flask --app app check-gallery-integration` 预检 CLI，
  Gallery 新增 `scripts/check-bridge-config.ts` 预检脚本，只报告变量名/状态，不输出密钥。
- **契约测试**：新增 `tests/test_gallery_round_trip.py`，覆盖注册→回跳→会话内省→退出全链路、
  伪造 `next` 拒绝、内省 fail-closed 与预检退出码；Gallery 新增桥接配置检查单测。
- **文档与模板**：`.env.example` 补充 `SESSION_COOKIE_SECURE`；部署/验收文档补充预检命令与验收项。

## 0.4.3 · 修复 / 2026-08-04
- **修复登录桥路径**：Flask introspection 路由实际为 `/internal/gallery/session`，
  部署文档此前误写为 `/auth/internal/gallery/session`，导致 Gallery 登录桥一直 404
  （`bridge:"error"`）；现保留 `/auth/internal/gallery/session` 兼容别名，并修正文档。

## 0.4.2 · 优化 / 2026-08-04
- **登录/登出回跳优化**：从 Gallery 点击登录，登录成功后回到 Gallery 原页面；Flask 通过
  `AI_IMAGE_EXTERNAL_URL` 域名白名单校验绝对跳转地址，防止开放重定向。
- **性能优化**：同一请求内 Gallery 对主站 introspection 只调用一次（React cache 去重），
  减少 `/admin` 等页面的重复鉴权延迟。

## 0.4.1 · 热修 / 2026-08-04
- **修复 Vercel 只读文件系统忽略 `DATABASE_URL`**：删除 `POSTGRES_URL_*` 后站点曾静默
  回退到空的内存 SQLite，导致老账号消失、无法登录；现在 `POSTGRES_URL_*` 与
  `DATABASE_URL`（postgres 开头）任一存在都会连接外部 PostgreSQL，并新增回归测试。
- **加固 Gallery 登录桥**：introspection 超时 3s → 10s；`/api/me/session` 新增
  `bridge` 状态（ok / guest / unconfigured / error），服务器日志输出失败原因（不打印密钥）。
- **文档修正**：`GALLERY_INTROSPECTION_SECRET` 只在 Vercel 两个项目间共享，
  服务器环境文件不需要配置；Vercel Production Branch 新版入口说明。
- **部署验证**：页脚显示版本号，便于确认线上是否为最新构建。

## 0.4.0 — 进行中 / 2026-08-04
- **CI 修复**: 修复 `0007_remote_provider_bindings.sql` 的 FROM 子句别名顺序问题
  （`seed` 别名需在 JOIN 条件之前定义），PR #3 四个 CI job 全部通过
- **部署资产（已有服务器场景）**: compose 支持 `host.docker.internal` 连接本机
  PostgreSQL；Redis 仅内网发布（`ALLOW_PLAINTEXT_REDIS` 显式开关）；本机构建镜像
  可用 `ALLOW_LOCAL_IMAGE_TAGS` 显式放行；Dockerfile 支持 `NPM_REGISTRY` 国内源
  构建参数；迁移脚本支持 `MIGRATIONS_DIR` 直接用本机 psql 执行
- **新文档**: [已有服务器与 COS 的生产部署（数据库搬迁版）](docs/deployment/tencent-existing-server-setup.md)

## 0.3.0 — 进行中
- **M1.1 AI 作图可用性补全**: 新用户首次汇总自动发放一次性积分
  （`BILLING_SIGNUP_GRANT`，默认 10，幂等账本）；迁移 `0007` 为四个 workflow
  补齐 OpenAI/Gemini/即梦 默认模型绑定；Worker 支持 `GALLERY_DEFAULT_MODERATION`
  决定生成即发布还是人工审核；Gallery Web 新增 `/login`、`/logout`、
  `/api/me/session` 与导航头登录入口（`MAVIS_AUTH_LOGIN_URL` / `MAVIS_AUTH_LOGOUT_URL`）
- **AI 作图迁移新链路**: 移除旧 Flask 工具 `tools/ai_image`（含模板、路由、
  Pollinations/OpenAI provider 配置面板），首页入口改为可配置外部链接
  （`tools_config.yaml` 的 `ai_image.external_url`，指向独立部署的
  Generation Service + Gallery Web）；未配置 URL 时首页自动隐藏，填入地址
  并重启后自动显示并跳转。工具注册机制新增 `external_url` 字段，可复用于
  任意外部链接工具
- **图片压缩**: 显示"原图 → 压缩后"大小对比 + 节省百分比 + 实际尺寸
- **PDF 拆分**: 支持用 `;` 分隔多段范围 (如 `1-3; 5; 7-9`)，每段生成独立 PDF，
  页面展示文件列表 (含页数 + 单独下载)
- **新增工具 PDF 加水印**: 给 PDF 每页盖半透明斜向文字水印，可调字号/颜色/
  透明度/旋转角度;用 PIL 生成水印图 + pypdf 叠加，无需 reportlab 依赖

## 0.2.0 — 2026-07-19
- 所有"生成新文件"的工具（PDF 合并 / PDF 拆分 / 图片压缩 / AI 作图）改为在页面内
  展示结果：图片工具显示缩略图，PDF 工具显示文件名 + 大小，统一提供"下载"和"在新标签
  打开"按钮。无 JS 时仍按原方式直接下载文件。

## 0.1.0 — 初始版本

基于 PRD 的最小可用实现：

- 用户体系：匿名（3 次/工具 终身）+ 注册（10 次/工具/天）+ 管理员（∞）
- 4 个工具：PDF 合并 / PDF 拆分 / AI 作图 / 图片压缩
- 后台：仪表盘（Chart.js）、用户管理、工具启停、日志筛选、站点设置
- 插件化：所有工具均为独立 Blueprint
- 安全：CSRF、密码哈希、文件类型 / 大小校验、限速、cookie 签名
- 部署：Gunicorn + systemd + Nginx（参考 `deploy/`）+ logrotate + SQLite 备份脚本
- 配置：`.env` 全部参数化

### 2026-10-31 高铁票缺失金额拆分（0.10.2生产后端已部署）

手机OCR只有票价时提供可核对的金额/税额暂记0建议，旧缓存与旧客户端确认兼容；部分缺失按差额补齐，完整但不一致仍拒绝。核对页提供按票价补齐按钮，补填时不再因空白覆盖票价。无迁移、不改历史票据，不套税率。测试/生产状态见[发布手册](docs/deployment/mobile-ticket-amount-rollout.md)。

本轮PR116已合入main；CI与PG16隔离恢复库六标记、独立审查通过，小程序开发版本0.10.2上传成功。生产及本修复真机结果待操作者回执，不视作正式小程序发布。

操作者已反馈MOBILE_TICKET_DEPLOY_OK，主站c74de7e/f5，service/HTTPS/mobile正常；本轮真机高铁票复核及微信正式发布待验收。

### 0.11.0 候选：正常网站密码登录与精简手机上传

“我的”增加正常邮箱密码入口，复用网站授权及24小时独立手机会话，改密使旧密码token失效，保留微信方式。服务器运维脚本可创建仅合成资料的普通审核账号，凭据仅保存在root私有文件。发票上传页移除重复“本次录入”整卡，当前期由首页统一选择，资料在核对页完整确认，实际发生月允许未知。高铁票0.10.2生产/真机保存与网站金额已确认正常。本候选尚待审查/CI/恢复库/最终备份及真实登录验收，不称已上线。

发布工件：新增本轮专用mobile_password_release.py（SOURCE=c74de7e、CANDIDATE=d678cb3，沿用停写备份/022检出/历史指纹与原行校验），发布PR到main后按发布说明用固定SHA执行；不含迁移或新依赖。

### 0.11.1 候选：手机端新建报销周期

首页新增“新建报销周期”入口：选择起始月后由服务端按连续两个月生成周期（12月自动跨年），自动设为当前周期并刷新工作台；同名或相同起止月份返回 409，非法月份/年份返回 400。bootstrap 的 periods 增加起止年月，客户端据此给出默认起始月。复用网站周期校验与 owner 隔离，无迁移、无新依赖。

发布工件：mobile_period_release.py 固定 SOURCE=29edd8b（当前生产 0.11.0）、CANDIDATE=b281d48，沿用停写备份、022 检出与历史指纹校验；合并后按发布说明用固定 main SHA 执行。

### 0.12.0 候选：忘记密码与客户按账号归属

管理后台可为账号生成一次性重置码（无邮件服务亦可），用户在 /auth/forgot 兑换后立即改密并让旧码与手机 password 会话失效；模式与有效期可用 PASSWORD_RESET_MODE、PASSWORD_RESET_TTL_MINUTES 配置。报销客户目录改为按账号：只显示本人创建/负责的客户与无创建者的历史行，办事处、产品线等默认清单仍共用；发票展示改组织级解析，历史票据不丢客户名。无迁移、无新表。

发布工件：mobile_account_release.py 固定 SOURCE=e22cfef（0.11.1）、CANDIDATE=db2d55d，沿用停写备份、022 检出与历史指纹校验；合并后按发布说明用固定 main SHA 执行。

操作者已反馈MOBILE_ACCOUNT_DEPLOY_OK：主站dc98efc、f5不变、备份mobile-entry-final-jr83nrkw、service/HTTPS/mobile正常；线上/forgot 200且no-store、登录页有「忘记密码？」、未授权手机接口401。真实重置与真机客户隔离待验收。

### 0.12.1 热修：生成重置码 500

管理后台生成重置码时 page 关键字重复传入导致 500；修复渲染入口并新增回归测试，重置码格式/有效期与客户归属逻辑未变。发布工件 mobile_reset_fix_release.py（SOURCE=dc98efc、CANDIDATE=957d643）。

操作者确认 0.12.1 修复后重置流程通过：后台可生成一次性码，/forgot 兑换成功、新密码可登录；线上路由与健康检查复核正常。

操作者确认 0.11.1 体验版真机验收全部通过：账号密码登录、新建周期、客户隔离、图片/PDF 上传核对、派车同步、断网重试与改密失效；仅剩微信备案、审核与正式发布待后台推进。

## 2026-11-12 — 发票小程序界面精简

- 简化五页标题、说明和重复入口；统一字号与卡片间距。
- 金额说明、结算打印及其他登录方式按需展开，保留关键确认和当前打印状态。
- 派车编辑与保存状态明确区分；详见 [设计与验收](docs/product/invoice-mini-ui-simplify.md)。

- 小程序采用墨蓝、暖白与香槟金配色，接入新生成的票据核对 Logo 及统一导航图标；见 [品牌设计](docs/product/invoice-mini-brand.md)。

## 2026-11-13 — 小程序品牌视觉修订

- 根据用户反馈替换墨蓝配色与简单票据图形，使用石灰白/梅灰界面及折纸立体徽记；参见 [V3 设计](docs/product/invoice-mini-brand-v3.md)。尚未发布。

## 2026-11-14 — 统一用户中心 Phase 1（未部署）

- 新增身份元数据、原用户 ID 恒等映射及迁移审计；旧网站/微信/移动密码凭据继续兼容。
- 提供默认只读的隔离迁移工具、校验备份、异常阻断、重复执行和回滚保护。
- 本地 54 项相关测试通过，3 项 PG 验收尚待运行；无生产数据迁移。见 [Phase 1](docs/auth-refactor/phase-1-implementation.md)。
- 确认后续新微信账号注册事务只自动授予发票助手权限，不扩展其他权限。


## 2026-11-14 — 统一用户中心 Phase 2（开发，未发布）

- 共享账号密码校验、事务身份镜像、网站数据库会话与两端会话签发/撤销；Gallery 保持数值用户ID。
- 密码重置、停用/恢复、软删除统一递增 epoch；旧 Cookie、Remember 与移动 Token 不可复活；GET 退出改为确认。
- 新增认证审计、兼容窗口配置、b7c8d9e0f1a2 迁移及隔离 upgrade-auth 演练；PG16 并发门禁加入 CI，尚未实跑。
# 2026-11-15 — 统一账号 Phase 3–6 发布候选

- 补齐邮箱验证、邮件找回、安全设置和可重试 SMTP 任务；复用现有邮件配置。
- 微信新账号立即获得发票助手权限；支持设置网站密码、明确绑定确认和全端退出，保留旧业务归属。
- Gallery/Generation 增加可撤销网站会话校验，支持分阶段开启。
- 增加完整 PG 事务迁移、历史摘要保护、隔离恢复入口及[人工部署命令](docs/auth-refactor/10-release-runbook.md)。
- 本地回归及代码候选五项远端 CI 全部通过；真实恢复库、邮件、微信和代码审查仍是发布前置条件，生产尚未升级。
# 2026-11-16 — 合并后发布保护

- PR #138 合并后的 main 五项 CI 全部通过。
- 统一账号发布器在停止网站前验证 Git 可快进，分叉或未知提交提前拒绝；真实临时 Git 测试通过。
