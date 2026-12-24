# Phase 7 · 验收与发布准备 · 2026-12-24

用户已通过 Phase 5 和 6 验收。冻结功能，基于 `feature/mavis-ui-v2` 的 `f6e6e1bc083bdc9f39e40f67a89ff0b29762d611` 验证，最后代码 `a3f261a`。本批只记录验证结论及脱敏截图，无代码、数据库、配置或运行成本变化。沿用既有服务与脚本，本机回环、临时身份和合成文件可重复验证，无生产写入或真实生成消费。

**结论：本地回归已完成，暂不放行生产。** 缺少独立预发布链路、数据库集成、外部服务和恢复演练证据。以下测试互有覆盖，数量不可相加。

## 页面与证据

| 范围 | 已有页面清单 | 本轮验证 |
|---|---|---|
| [工作台、导航与公共组件](07-app-shell.md) | [全站路径](02-page-inventory.md) | 首页、登录、PDF 桌面及手机，工具分类回跳，访客账户与后台回登录 |
| [工具库与 28 页](08-tool-migration.md) | 9 PDF、3 图片、3 业务、8 开发、5 文本 | Chrome 112 个页面组合，1440×900、390×844，深浅各一轮。另测 768×1024。全部主流程成功 |
| [创作与画廊](09-core-modules.md) | 创作、参考输入、作品墙、详情、个人作品、收藏、任务、账单 | 主站跳转至本地 Gallery。双端检查游客未配置态，真实数据视图沿用 [Phase 5 证据](phase-5/index.html) |
| [客户、账号、后台与公共页](10-site-audit.md) | [92 个场景与截图](phase-6/matrix.md) | 注册、登录、授权、后台及客户隔离测试。未重复所有角色画面 |
| [全站精修](phase-6/index.html) | 历史 184 组对照 | 本轮另存下表 10 张预览和 [112 张工具截图](phase-7/tools/)，未重跑全量性能矩阵 |

| 页面 | 桌面 | 手机 |
|---|---|---|
| 工作台 | [查看](phase-7/home1440.webp) | [查看](phase-7/home390.webp) |
| 登录 | [查看](phase-7/login1440.webp) | [查看](phase-7/login390.webp) |
| PDF 合并 | [查看](phase-7/pdf1440.webp) | [查看](phase-7/pdf390.webp) |
| AI 创作 | [查看](phase-7/create1440.webp) | [查看](phase-7/create390.webp) |
| 画廊 | [查看](phase-7/gallery1440.webp) | [查看](phase-7/gallery390.webp) |

## 回归与保护清单

以[功能矩阵](03-function-protection.md)和[复跑命令](11-handover.md)为准。在全新 Git 归档中运行，排除 .env。两端 npm ci 读锁文件，Node 24.12.0，npm 11.6.2。未改依赖版本。

- [x] 主站 pip check、9 个变更 JS 的 node --check、git diff --check 通过。主站无独立 TS 或生产构建命令。tests/run_tests.py 140/140。Python 全量 发现 467 项，396 通过、71 条件跳过、0 失败或错误（358.91 秒）。按 11 的方法仅在测试子进程中隔离宿主 Git 配置，保持默认发现顺序。
- [x] 认证与后台。邮箱验证注册、重复注册、密码错误 401、正常登录和登出、管理员登录与后台操作通过冒烟。Chrome 本地授权用户进入客户项目 200、后台 403。客户测试覆盖创建幂等、编辑冲突、跨组织隔离及活动更新。
- [x] 文件与工具。合并重排、拆分双输出、转换、水印、旋转、压缩、加密、图片处理、二维码、FCST 表格导入数据合并下载、报销录入办事处与搜索、打印队列加入、8 项开发及 5 项文本处理、复制清空、Excel 下载均通过。移动端 PDF 拖放和移除无计次请求，成功合并后刷新额度 17→16。未打印实物。
- [x] 原地址。对照 [路由基线](baseline/routes.md)，Flask 255 条方法、路径和端点集合完全相同。旧发票入口与五类返回链接通过。未逐个调用所有写接口。Gallery 本次无 route.ts 修改。
- [x] 生成服务 tsc --noEmit 和 108/108 测试通过，包括生成请求、提供方适配、任务状态、队列、媒体、积分计费、画廊与会话契约。无单独 build 脚本。测试替身通过不代表真实供应商或账本已联通。
- [x] Gallery ESLint、23/23 测试、Next 生产构建含 TypeScript、test:session-flows 通过。独立本机模拟上游验证签名会话、公开读取、过期回退、私有拒绝和 SSR。SEO、回跳、缓存契约测试通过。
- [x] 浏览器及 SEO。两服务入口最终 200，五页均有标题和描述，无整页横向溢出。Gallery robots.txt、sitemap.xml 返回 200，解析 XML 仅有本机 /gallery 入口，符合未接上游时的降级逻辑。未证明正式域名 canonical、作品索引与真实爬虫可见性。
- [ ] 真实生成、取消、重试与计费对账、参考视频、邮件交付、支付回调、Redis、COS、OCR、正式代理和跨子域会话未验证。普通图片工作流仍不支持参考图。后台 Gallery 真实数据未验。
- [ ] 未发现可用本地 Docker 或 PostgreSQL 实例，未跑 PG 16/18 套件、迁移和恢复演练。未跑远端 CI、真机 Safari、读屏、完整会员/组织矩阵、弱网压测和实体打印。
- [ ] 两端 npm audit --omit=dev --audit-level=high 退出 0，但生成服务 **13 项中等风险**，Gallery **3 项中等风险**。包括 cron-parser、fastify、fast-uri、qs、semver 等路径。与上次 7/1 相比报告变化，分支未改锁文件。独立评审可达性和修复版本，禁止直接强制升级。

## 环境检查与可访问预览

仅本机 [主站](http://127.0.0.1:39174/) · [创作](http://127.0.0.1:39175/create) · [画廊](http://127.0.0.1:39175/gallery) · [Sitemap](http://127.0.0.1:39175/sitemap.xml)。按 [11 的双终端步骤](11-handover.md)将 39084/39085 成对替换成 39174/39175 即可复建。内存 SQLite、临时上传目录、无生产密钥。只用合成数据。Gallery 的创作服务未配置和作品读取失败为隔离预期，不能在此完成真实生图。Chrome 工具测试另用一次性授权实例。

Vercel 只读检查 my-toolbox-gallery，Next.js、Node 24.x。七个环境配置条目同时面向 Preview 和 Production，包含登录、退出、会话校验、公开源、服务基址及两项签名配置。未解密，不能证明两环境隔离。未触发远端部署。项目根目录和构建覆盖值未从连接器确认，发布前应核实 apps/gallery-web 和 npm run build。主站运行于腾讯云，未登录生产主机。仓库 next.config.ts 禁用跨请求组件缓存，配置 HSTS、nosniff 及来源策略。Flask Cookie 使用 HttpOnly、Lax，Secure 依赖配置。本机 HTTP 不验证生产 HTTPS。

### 外网预览的执行条件

1. 在独立 staging 项目准备专用数据库、Redis、存储桶或隔离前缀、会话和签名密钥，禁用真实支付、外发邮件和付费供应商。使用测试身份与模拟生成上游。限制访问并禁止搜索收录。不要复用线上主域 Cookie。
2. 设置成对的 HTTPS 测试子域。按[环境清单](../deployment/environment-variables.md)配置主站和 Gallery，核对反代、TLS、明确的来源白名单、Cookie Domain、Secure、CSRF 和退出回跳，禁止带凭据的通配来源。仅服务端访问内部 API。运行 flask --app app check-gallery-integration 和 Gallery 的 npm run check:bridge。
3. 在独立 Vercel 项目选择已验收功能分支 SHA，仅创建 Preview，禁用生产别名。确认主站跳转、会话过期、作品详情与 Sitemap、任务轮询、取消和模拟账本。拒绝访问生产数据库或生产签名服务。保留部署 ID 和测试结果。
4. 按 [verification.md](verification.md) 在临时数据库执行全部 PG 套件，复核备份还原、上传权限、队列恢复和日志脱敏。以上证据齐备前不得上线。

## Git、发布及回退操作单

基线复核时工作区干净，远端功能分支与本地一致。相对 origin/main（865c261）多 19 个提交、无落后。差异 957 个文件，含文档与截图 852、模板 63、静态资源 19、Gallery 17、测试 4、app.py 与 CHANGELOG.md。未发现无关服务改造、依赖锁变更、数据库迁移或敏感配置文件。逐提交新增行扫描常见密钥、私钥头和含密码连接串，命中 0。启发式检查无法证明全库无秘密，发布前需独立复核截图、日志和配置。

### 安全合并计划（未执行）

1. 执行 `git fetch --no-tags origin main develop feature/mavis-ui-v2`，检查工作区和两条主线的 `git rev-list --left-right --count origin/main...HEAD` 与 `git rev-list --left-right --count origin/develop...HEAD`。当前分别为 0/19、0/49，共同祖先关系下未预期文本冲突。若上游更新重新评估并复跑。
2. develop（723ddaa）比 main 落后 30 条。先由维护者经独立审查同步主线历史到 develop，避免把旧差异当成 UI 交付。获准后功能 PR 指向 develop，独立审查、标准 CI 和预发布验收通过后再走 release PR 至 main。禁止强推、绕过保护或把本地测试当作 CI。
3. 核对候选 SHA 与已测版本的代码差异。按[发布检查表](../operations/release-checklist.md)签字，合并、域名操作和正式上线分别等待明确授权。

### 生产步骤（仅获准后）

1. 指定操作者和回退人，暂停其他发布。腾讯云在实际主站目录运行 `git status --short`、`git rev-parse HEAD` 和 `systemctl is-active mytoolbox`。记录真实旧 SHA、配置版本、静态资源版本、Gallery 当前 Ready 部署 ID 和域名映射。不要假定主站运行在 main。存在未识别改动即停止。
2. 对数据库、发票与上传、COS 和配置按现有流程备份并在隔离环境演练恢复。确认队列积压、磁盘、DNS、证书、代理、告警和回退窗口。不得覆盖运行中 Caddy 配置。没有迁移脚本要执行。
3. 对已批准 release SHA 在干净发布目录准备主站构建，检查 `python -m pip check`、模板、静态文件可读及 APP_VERSION（默认 0.4.3，须按发布版本刷新以避开旧缓存）。用既有发布工具切换版本并重启 mytoolbox，检查 active、/healthz、首页和登录，保留旧版。按[既有腾讯云手册](../deployment/gallery-ui-release-2026-11-17.md)核对权限，禁止照搬历史 SHA。
4. 主站与旧 Gallery 兼容性通过后，单独批准切换 Vercel 已核验生产构建。不要将带测试配置的 Preview 直接升为生产。检查主域回跳、登出、受限资源、表单、下载、Sitemap、作品、任务和额度，核对 401/403/429/5xx、首屏、队列与审计。任何付费探针须另获准。

### 回滚步骤（未演练）

登录循环、越权、错误扣费、文件丢失、任务重复或持续 5xx 均为停发条件。冻结写入风险操作并保留审计证据。若 Gallery 已切换，先在 Vercel 恢复记录的上一 Ready 生产部署，核验生产变量和原域名。腾讯云切回记录的旧发布目录及匹配静态版本与配置，执行 `systemctl restart mytoolbox`、`systemctl is-active mytoolbox`，复检 /healthz、登录、下载、回跳与账本。禁止重置工作树、删除任务、覆盖账本或直接回灌数据库。出现数据异常交给数据负责人独立对账，按[回退指南](../operations/rollback-guide.md)处理。
