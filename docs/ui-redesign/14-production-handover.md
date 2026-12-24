# MAVIS 2.0 · Phase 8 最终交付与发布记录

## 生产验收补记（优先于下方发布前快照）

PR #152 已合并，主站与画廊运行 b6eb378。用户反馈桌面和核心业务检查正常，未实测新增付费生成。移动验收发现首页“进入创作”文字与箭头偏上。卡片链接内的 span 未继承通用交互元素的居中布局。本地只调整 workspace.css 中 .mv-create .mv-btn 的内部对齐，保留原点击区域与路由，无新增依赖或数据变更。尚未发布此修正，移动验收待继续。

本地工作台单测 4/4 通过。[Chrome 卡片检查](phase-8-create-button.png) 使用真实模板片段和本地样式，分别检查 1440、390 像素宽度的深浅主题，文字与箭头组合水平偏差为 0，文字垂直偏差小于 1 CSS 像素。未覆盖真机及线上修复效果。发布时刷新资源版本，回退仅需恢复原样式并刷新缓存。

2026-12-24 · 用户最终视觉、功能验收通过，正式合并与部署授权已收到。**已完成 main 到 develop 的历史同步，尚未切换生产。** 以下为提交时快照，后续以 GitHub 合并记录与实际部署回执为准。

仓库仅有作者一名协作者。维护者明确授权本次 MAVIS 2.0 发布免除非作者批准，由维护者验收、公开审查意见、自动测试及部署核验共同留痕。此例外覆盖本次同步、功能和发布 PR，不改变其他项目流程，不豁免备份与恢复验证。[PR #150](https://github.com/shilei2024/my-toolbox/pull/150) 已合入 develop（9c8dbfa），与 main 文件树一致。下文涉及审批及待同步的描述为历史记录。

## 版本、审批和范围

- 入场工作区干净，沿用 feature/mavis-ui-v2。本地 87f8b3be1ff2c40b73d85ad919f79a7f9ea68316 比远端 f6e6e1bc083bdc9f39e40f67a89ff0b29762d611 多一次 Phase 7 报告与截图提交，应用代码一致。最后应用代码 a3f261aa6ac1629ed977f076c940ab78d5c5ee24。本次新增指令和交接文档，不改变运行行为、数据、API、部署成本或现有服务架构。
- 获取最新引用时 main 为 865c261，develop 为 723ddaa，本地相对两者分别领先 20、50 个提交，均无落后。与 main 比较共 1080 个文件，包含各阶段截图。git diff --check 通过，未发现新增环境文件、密钥文件、数据库转储或迁移。保留其他分支、工作树与现有 PR。
- [历史同步 PR #150](https://github.com/shilei2024/my-toolbox/pull/150) 已从草稿转为正式待评审，方向 main 到 develop。复查远端 main 和 develop 均未移动，重构分支为 d2ecb89（本次回执更新前）。PR 为 OPEN、MERGEABLE，CI 通过，评审数为 0。按照[仓库工作流](../operations/github-workflow-guide.md)，须至少一名非作者批准。同步必须保留主线提交祖先关系，不能 squash 这 30 个已有提交。与 MAVIS 代码交付分开评审。
- [设计规范](06-design-system.md)、[组件指南](13-component-guide.md)、[开发指令](../../AGENTS.md)、[页面目录](02-page-inventory.md)、[全站对照](phase-6/index.html)、[功能验证与回退操作单](12-release-readiness.md)是本次交付依据。

## 复跑记录

[GitHub CI 51508188359](https://github.com/shilei2024/my-toolbox/actions/runs/51508188359) 在 f6e6e1b 上五项全部成功。覆盖 Linux Python 默认发现、生成服务、Gallery、移动发票及认证 PostgreSQL 16、生成服务 PostgreSQL 18 集成。CI 只操作临时数据库，不证明线上可恢复。最终候选仍须重跑 PR CI。

| 本机隔离复测 | 结果 |
|---|---|
| Python | pip check、冒烟 140/140、工作台和工具及客户与 Gallery 跳转定向 48/48、更新 AGENTS.md 后治理 5/5 |
| 本机全量发现 | 自动审批服务因额度限制未启动提权执行，未把上阶段数据当作本机复跑结果。默认发现另由本轮 GitHub CI 执行成功 |
| Gallery | npm ci、ESLint、23/23、Next 生产构建含类型检查、签名会话与 SSR 测试通过 |
| 生成服务 | npm ci、tsc --noEmit、108/108 通过 |
| 生产依赖 | audit --omit=dev --audit-level=high 均退出 0，生成服务 13 项、Gallery 3 项中等风险。须评审实际影响，未强制升级 |
| 生产预览 | Vercel 同名分支 f6e6e1b 已 READY。七项桥接配置同时适用 Preview 和 Production，未解密。不能确认隔离与真实登录、队列和计费链路，未下发真实任务 |

## 生产快照与阻断条件

- [腾讯云主站](https://mindfulpenpal.com/) 操作员通过已登录 SSH 会话只读确认 HEAD 为 31f58bc9d8620ba9633ab20e364ce354fe5c1522。mytoolbox 为 active，工作目录匹配，进入活动状态时间为 2026-11-17 21:14:24 CST，可用空间 30 GB。此 SHA 是候选回退基线，仍须核对运行制品及缓存版本。当前执行端独立 SSH 认证未通过，需由有权限的操作员配合或使用现有受控发布通道。
- 服务器有一处已跟踪的 Caddy 生产配置修改、两份未跟踪的环境配置备份、一份未跟踪的 SQL 备份和一个未跟踪的备份目录。已比对服务端 HEAD 和 d2ecb89，配置在两个提交间相同，候选树未跟踪这四处备份。切换前按最终 SHA 重查，保留本地配置与备份，禁止批量暂存、清理或覆盖工作区。
- 操作员查到最近三次 COMPLETE 标记均为 2026-11-17（01:00、20:38、21:14）。未收到恢复演练记录。该版本 invoice_backup.py 只验证数据库归档目录可读，文件备份限于报销上传和指定配置，不能覆盖其他上传、COS 与未跟踪备份。先在隔离环境验证恢复并核对校验值、数据及文件，再于正式切换前制作新备份并验证。若缺失或失败，保留旧站并停止切换。
- [Vercel Gallery](https://gallery.mindfulpenpal.com/gallery) 项目 my-toolbox-gallery 使用 Next.js、Node 24.x。生产域名当前绑定 READY 部署 `dpl_9YYTVHVo4ZY7VkuLspNovpPSbUhd`，main 提交 `865c26121dd87846703dcb24f486210f24b8337e`。这是已查证的回退锚点。切换前再次读取域名实际指向，若有变化重新备案。
- **发布前匿名基线**。主站 /healthz、/、/login、/tools/pdf-merge 和 Gallery /gallery 返回 200。主站 /create 首次请求未取得状态，复查 302，/gallery、/customer-projects/ 和 /admin/ 均为 302。响应码不证明登录后的权限或内部 API 正常。未执行新版生产冒烟。
- 暂缓生产合并。main 可能自动触发 Vercel 生产构建，不能让 Gallery 先于未确认可恢复的主站切换。不得变更域名、迁移生产数据库、重置用户额度或以线上付费任务冒充探针。

## 恢复执行顺序

1. 确认现有受控腾讯云发布入口与备份记录。按[检查表](../operations/release-checklist.md)核对运行 SHA、服务状态、配置版本、备份时间、校验结果及隔离恢复。确认数据库、对象存储、队列、身份签名、Cookie、TLS 与限额，记录责任人。不要把真实密钥写入仓库。
2. 完成 #150 的独立评审与同步，复核 Git 差异。按[Git 策略](../operations/git-strategy.md)将功能分支通过 PR 合入 develop，验证隔离 Preview 和 staging，完成风险签字。以 develop 创建 release 分支，确定 SemVer 和发布说明。核对审批、CI、缓存版本与 Vercel 自动发布时序，再经 PR 合入 main，创建带注释发布标签。保留其他分支。
3. 沿用腾讯云主站和 Vercel 画廊。通过受控发布流程晋级已验证制品。检查首页、登录登出、工具库、上传下载、AI 入口、画廊、客户项目、普通用户拒绝后台、授权管理员、双主题、移动布局、健康检查及无副作用 API。保留时间、域名、HTTP 状态、版本和脱敏证据。
4. 登录循环、越权、异常扣费或大量错误时立即停止。若 Gallery 已变更，使用 Vercel 项目 Deployments 将确认的原 READY 版本恢复到原生产域名。主站切回本次实测旧制品和配套配置，重启 mytoolbox 后核对 active、/healthz 和上述冒烟。账本与用户数据不得直接回灌。按[回滚指南](../operations/rollback-guide.md)由数据负责人独立对账。
