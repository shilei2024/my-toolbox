# MAVIS 2.0 全站 UI/UX 重构进度

**Phase 8 已获正式合并与部署授权。用户已通过最终视觉与功能验收。** 发布条件尚未满足，未切换生产。以 [Phase 8 交付报告](14-production-handover.md) 为最新状态。另见 [组件指南](13-component-guide.md) 和 [Phase 7 验证基线](12-release-readiness.md)。下方旧阶段的版本与审批描述仅供追溯。

[当前进度](00-progress.md) · [换机交接与待验证项](11-handover.md)

[10 全站精修与审查报告](10-site-audit.md) · [92 个页面或状态](phase-6/matrix.md) · [184 组截图对照](phase-6/index.html)

[09 核心模块改动与测试报告](09-core-modules.md) · [20 张截图离线查看](phase-5/index.html)

[08 工具迁移清单与测试报告](08-tool-migration.md) · [224 张截图交互对照](phase-4/index.html)

目标是在保留现有业务行为的前提下，提升 Mavis 在线工具箱的设计品质、科技感、专业度、交互效率和品牌辨识度。

[决策记录](decisions.md) · [功能保护清单](feature-checklist.md) · [测试及构建命令](verification.md) · [文档中心](../README.md)

## Phase 3 主站设计系统与首页

[07 实现、文件清单、22 张截图与测试记录](07-app-shell.md) · [桌面深色](phase-3/after-1440-dark.png) · [手机浅色](phase-3/after-390-light.png) · [销售测试账户](phase-3/sales.png)

代码提交 `7f5151a`。主站完成公共外壳、系统跟随、折叠导航和工作台，工具正文沿用原版。冒烟 140 项通过。默认全量顺序有两项临时 Git 初始化错误，调整顺序后同一批 394 项通过、71 跳过。真实设备和生产集成待验，用户已确认并授权进入 Phase 4。

## Phase 2 品牌与工作台设计

**[06 最终设计规范 · Precision Tech](06-design-system.md)**　·　[决策 06](decisions.md)　·　[后续验收清单](feature-checklist.md)

产品负责人确认精密科技风、深浅双主题并支持跟随系统、可折叠左栏与顶部功能栏。选型原稿保留原貌。折叠与系统跟随已在 Phase 3 公共层实现。其余迁移按[路线图](04-redesign-roadmap.md)分批验收。

[05 方案、截图及验证范围](05-design-exploration.md) · [打开本地对照页](prototypes/index.html) · [A 精密布局](prototypes/a.html) · [B 创作空间](prototypes/b.html) · [C 轻量办公](prototypes/c.html)

选型材料归档于 `aa23917`。基于 `8d53877` 的审计和工具注册表，在文档目录独立制作三套本地原型。提供深浅主题、桌面与手机布局、四组示例身份。Chrome 检查 9 种宽度并保存 16 张截图。原型验证不覆盖正式页面、真实权限、额度和业务回归。

## Phase 1 审计记录

| 交付 | 主要内容 |
| --- | --- |
| [01 现状审计](01-current-audit.md) | 应用架构、15 项体验评估、首屏与可访问性实测 |
| [02 页面清单](02-page-inventory.md) | 主站 59 个页面路径、Gallery 10 个页面文件、小程序 5 页及[路由表](baseline/routes.md) |
| [03 功能保护](03-function-protection.md) | 13 组回归边界、已知风险、测试条件及未验范围 |
| [04 路线图](04-redesign-roadmap.md) | 建议分批次序、工作量、验收、回退和审批 |
| [视觉基线](baseline/README.md) | 158 张原始截图，含 132 个视图和 26 张长图 |

基于本地 `ec98ae2` 隔离运行。重点问题为示例自动计次、发票初态误报、移动画廊溢出和主题对比度。Gallery 构建、23 项单测与隔离会话脚本通过。Flask 34 项定向测试在按限流窗口等待后通过，默认快速复跑仍有一个 429 相关失败。未改业务代码或运行生产操作，未将隔离结果记为发布验收。

## 阶段 0 版本核对

站点负责人已确认 `mindfulpenpal.com` 的 Flask 主站部署在腾讯云服务器上。`gallery.mindfulpenpal.com` 由 Vercel 单独构建和发布，仍是工具箱内的 AI 作图与画廊模块。两个部署环境分别取证，主线更新或 Gallery 构建成功不能证明腾讯云主站已更新。

| 对象 | 版本 | 依据及可信范围 |
| --- | --- | --- |
| 腾讯云主站 | `31f58bc9d8620ba9633ab20e364ce354fe5c1522` | 2026-11-17 操作员最后确认的发布提交。2026-12-23 匿名访问首页和 `/healthz` 均返回 200，首页有“作品画廊”和工具库，没有旧版重复首页链接。公开响应未给出 SHA，未登录服务器读取当前 HEAD。 |
| Gallery 正式域名 | `865c26121dd87846703dcb24f486210f24b8337e` | 2026-12-23 通过 Vercel 查询 `gallery.mindfulpenpal.com`，目标 `production`，状态 `READY`，Git 提交与远端主线一致。 |
| 本地重构起点 | `865c26121dd87846703dcb24f486210f24b8337e` | 对比上述主站发布提交，差异仅含微信小程序客户端、测试、文档和变更日志。主站、Gallery 和生成服务源码相同。未核验运行中的生成服务镜像或小程序发布版本。 |

主站证据来自原分支提交 `c6c150f0889455762042921137ac6b01bf5c12b8`，用下列只读命令查看。当前分支的[发布手册](../deployment/gallery-ui-release-2026-11-17.md)早于操作员回执，勿据此重跑更新。若需确认服务器此刻的精确版本，应在有权访问的生产检出目录只读核对 `git rev-parse HEAD` 和工作区差异。健康检查只能说明服务状态。

```bash
git show c6c150f0889455762042921137ac6b01bf5c12b8 -- docs/deployment/gallery-ui-release-2026-11-17.md docs/product/platform-entry-audit.md
git diff --name-status 31f58bc9d8620ba9633ab20e364ce354fe5c1522 865c26121dd87846703dcb24f486210f24b8337e
```

## 阶段 0 工作记录

- 远端 `origin` 为 GitHub 的 `shilei2024/my-toolbox`，默认分支 `main`。已用 `git ls-remote` 核对远端引用。开始时本地与远端均无同名重构分支。
- 起始分支 `codex/record-server-ui-release` 与远端同名分支一致，比 `main` 多一条文档回执。切换前暂存、未暂存和未跟踪文件均为 0。保留原分支、另一工作树及本地忽略文件，未收集环境配置、日志、数据或构建产物。
- 从 `origin/develop` 创建 `feature/mavis-ui-v2`，只快进新分支至上表起点。未推送、合并主线、发布或安装依赖。
- 阅读工程规则、主站说明、[现有入口审计](../product/platform-entry-audit.md)、[品牌规范](../architecture/brand-spec.md)、[架构](../architecture/README.md)、[API](../api/README.md)、[路线图](../roadmap/ai-toolbox-platform-roadmap.md)和发布记录。已整理静态清单，业务回归、构建和体验验收仍未执行。
- 准备阶段仅运行工程规则及 Git/CI 治理单测，5 项通过。复查命令为 `python -B -m unittest tests.test_engineering_governance tests.test_git_cicd_governance`。

## 阶段 0 时的初步阶段建议（历史）

下表为准备阶段原始计划。Phase 1 的实际覆盖和缺口见上方记录，后续拆分以[路线图](04-redesign-roadmap.md)为评审稿。

| 阶段 | 交付与验收条件 |
| --- | --- |
| 1 现状与目标 | 补齐隔离环境下各角色、设备和关键流程的截图、耗时、操作步数及已知问题，确认范围和验收指标。 |
| 2 设计评审 | 评审中文品牌规范、公共组件与关键交互原型，逐项核对功能映射和可访问性。 |
| 3 分批实施 | 每批单独确认范围、风险和回退办法。逐批完成代码评审、自动化测试、桌面与移动验收后再进入下一批。 |
| 4 全站回归与发布评估 | 在 Preview 或 staging 复核跨模块流程、性能和权限，按[发布清单](../operations/release-checklist.md)确认备份恢复、监控及回退。合并与生产部署分别需要明确授权。 |

后续每次更新记录日期、阶段、提交、影响范围、测试证据、未决风险、验收人和结论。待验项保持未勾选。
