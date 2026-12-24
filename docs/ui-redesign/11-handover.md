# MAVIS 2.0 交接 · 2026-12-24

**Phase 8 已获正式合并与部署授权。用户已通过最终视觉与功能验收。** 发布条件尚未满足，未切换生产。以 [Phase 8 交付报告](14-production-handover.md) 为最新状态。另见 [组件指南](13-component-guide.md) 和 [Phase 7 验证基线](12-release-readiness.md)。下方旧阶段的版本与审批描述仅供追溯。

先读根目录 [AGENTS.md](../../AGENTS.md)、[当前进度](00-progress.md)、[路线图](04-redesign-roadmap.md)、[设计规范](06-design-system.md)、[决策](decisions.md)和[功能保护矩阵](03-function-protection.md)。本仓库的 05 是[方案探索](05-design-exploration.md)。进入 Gallery 前还要读[子项目指令](../../apps/gallery-web/AGENTS.md)和所用 Next 版本随包文档。

本轮代码验证基线为 `f6e6e1b`。下方版本表和 39084/39085 为上轮记录。Phase 7 预览端口为 39174/39175。

[PR #150](https://github.com/shilei2024/my-toolbox/pull/150) 已合入 develop，维护者授权本次发布免除非作者批准。腾讯云检出 31f58bc，服务目录已匹配。保留服务器本地 Caddy 配置及四项备份。首次检查可见备份完成标记为 2026-11-17 21:14，隔离恢复尚未证实。先查后续 PR 和备份回执，不要重复创建同步 PR 或用旧备份直接覆盖生产数据。

## 1. 找准版本与分支

| 核对项 | 交接快照 |
|---|---|
| 工作分支 | `feature/mavis-ui-v2` → `origin/feature/mavis-ui-v2`。沿用此分支，勿新建重构分支 |
| 最后代码提交 | `a3f261aa6ac1629ed977f076c940ab78d5c5ee24`，含 Phase 6 代码、报告、368 张前后图 |
| 同步范围 | 原远端 `c5e7cb6` → `68f3cf8` 验收记录 → `e312a42` 创作 → `3cf9071` 画廊 → `d2640ad` 客户 → `3d366a2` 账户后台 → `a3f261a` 精修 → 本次 00 与 11 交接 |
| 未提交内容 | 接手时无未提交改动，本次只提交这两份文档。无需另取补丁、stash、临时目录、浏览器缓存或本机 .env。其他工作树和 stash 不参与同步 |
| 同步边界 | 只正常推送同名功能分支。交接时无打开的本分支 PR。[现有 CI](../../.github/workflows/ci.yml)未将该分支的普通 push 列为触发条件。预览不能替代生产审批 |

### 新电脑

使用有仓库权限的 Git、PowerShell、Python 3.12、Node 22.18 以上的 22.x 和 npm。先准备一个空的父目录。使用已配置凭据的 HTTPS 或已核验主机指纹的 SSH，二选一。HTTPS 认证可用系统凭据管理器。不得把令牌写入 URL。

```powershell
git clone --single-branch --branch feature/mavis-ui-v2 https://github.com/shilei2024/my-toolbox.git my-toolbox
if ($LASTEXITCODE) { throw 'Clone failed' }
Set-Location my-toolbox
```

SSH 替代地址为 `git@github.com:shilei2024/my-toolbox.git`。本次工作机保留原 SSH 配置，通过 GitHub CLI 凭据及单次命令的 HTTPS 地址完成远端操作。不要为换机修改全局配置。

### 新旧工作副本共同校验

已有副本先进入仓库根目录。若分支不符，先用 `git worktree list` 定位旧工作树。遇到未提交内容先保留，禁止自动清空、覆盖、应用 stash 或强推。

```powershell
$branch = 'feature/mavis-ui-v2'
git status --short --branch --untracked-files=all
if ((git branch --show-current) -ne $branch) { throw 'Check worktree and branch' }
if (git status --porcelain --untracked-files=all) { throw 'Preserve local changes first' }
git fetch --no-tags origin "refs/heads/${branch}:refs/remotes/origin/${branch}"
if ($LASTEXITCODE) { throw 'Check access to origin' }
git rev-list --left-right --count "HEAD...origin/$branch"
git log -7 --oneline --decorate
```

两个数字分别为仅本地、仅远端提交数。均为 0 时继续。仅右侧非零且确认工作区干净、远端历史符合预期时，执行 `git merge --ff-only origin/feature/mavis-ui-v2` 更新同一重构分支。左侧非零时先用 `git log --left-right --oneline HEAD...origin/feature/mavis-ui-v2` 审阅差异，保留双方历史。

```powershell
$code = 'a3f261aa6ac1629ed977f076c940ab78d5c5ee24'
$handover = git log -1 --format=%H --fixed-strings --grep='docs(ui): hand over MAVIS Phase 6 verification and cross-machine recovery' HEAD
if (!$handover) { throw 'Handover commit missing' }
git merge-base --is-ancestor $code $handover
if ($LASTEXITCODE) { throw 'Phase 6 history missing' }
git show -s --format='%H %s' $handover
git rev-parse HEAD
git rev-parse origin/feature/mavis-ui-v2
git ls-remote --exit-code --heads origin refs/heads/feature/mavis-ui-v2
git diff --name-only $code $handover
```

交接提交的完整 ID 由 Git 历史读取。它相对代码提交应只有 `docs/ui-redesign/00-progress.md` 和 `docs/ui-redesign/11-handover.md`。同步后 HEAD、跟踪引用、实时远端三个 ID 应一致。若后续已有新提交，以最新历史为准，勿重置到旧快照。对照证据可直接打开 [Phase 4](phase-4/index.html)、[Phase 5](phase-5/index.html) 和 [Phase 6](phase-6/index.html)，无需服务器。

## 2. 本地启动

在没有生产凭据、服务变量或 .env 的干净终端和隔离源码副本操作。不要移除原目录的配置。使用内存 SQLite 和临时密钥，仅监听回环地址。不要启动真实 Provider、支付、邮件或云存储。下面是 Windows PowerShell 命令。

### 终端 A · 主站

首次在仓库根目录准备虚拟环境。已有隔离虚拟环境时可跳过前两条安装命令。

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
```

每次新开终端执行以下配置。只看主站时将最后一项设为空字符串，AI 入口会隐藏。需测试跨页入口时，先完成终端 B 的启动。

```powershell
if (Test-Path -LiteralPath .env) { throw 'Use a clean copy without .env' }
$py = (Resolve-Path .\.venv\Scripts\python.exe).Path
$env:PYTHONUTF8 = '1'
$env:VERCEL = '1'
$env:FLASK_ENV = 'development'
$env:POSTGRES_URL_NON_POOLING = ''
$env:POSTGRES_URL = ''
$env:DATABASE_URL = 'sqlite:///:memory:'
$env:SECRET_KEY = [guid]::NewGuid().ToString('N')
$env:ADMIN_EMAIL = 'local-admin@example.test'
$env:ADMIN_PASSWORD = [guid]::NewGuid().ToString('N')
$env:AI_IMAGE_EXTERNAL_URL = 'http://127.0.0.1:39085/create'
```

```powershell
& $py -B -c "from app import app; assert app.config['SQLALCHEMY_DATABASE_URI']=='sqlite:///:memory:'; app.run(host='127.0.0.1',port=39084,debug=False,use_reloader=False,threaded=False)"
```

打开 [工作台](http://127.0.0.1:39084/#tool-library)、[登录](http://127.0.0.1:39084/login)、[PDF 合并](http://127.0.0.1:39084/tools/pdf-merge) 或 [JSON](http://127.0.0.1:39084/tools/json-formatter)。单线程避免内存 SQLite 并发写冲突。浏览器可能加载既有 CDN 资源，汇率组件可能请求公共行情。严格隔离检查用本地资源副本和模拟汇率。只用合成文件。

### 终端 B · 独立 Gallery

另开干净的 PowerShell，从仓库根目录执行。先跑构建和测试，再设置本地站点地址，避免覆盖 SEO 测试的默认值。依赖和代码未变时可直接复用已验证的本地构建。

```powershell
Set-Location apps/gallery-web
if (Get-ChildItem -Force -File -Filter '.env*' | Where-Object Name -ne '.env.example') { throw 'Use an isolated Gallery copy' }
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd ci --no-audit --no-fund
npm.cmd run lint
npm.cmd test
npm.cmd run build
npm.cmd run test:session-flows
```

上面各命令应逐个成功，会话脚本应输出 `SESSION_FLOWS_OK`。未安装依赖或构建失败时先排查 Node 版本、锁文件和包注册表访问权限。离线缓存可能不完整，使用锁文件安装，不要直接升级依赖。

```powershell
$env:MAVIS_SITE_URL = 'http://127.0.0.1:39084'
$env:GALLERY_PUBLIC_ORIGIN = 'http://127.0.0.1:39085'
npm.cmd run start -- --hostname 127.0.0.1 --port 39085
```

通过主站 [创作入口](http://127.0.0.1:39084/create) 和 [画廊入口](http://127.0.0.1:39084/gallery) 应跳转至 39085 同名路径。上述启动仅检查页面、导航、游客和未配置状态。未接生成服务时可能看到服务不可用提示。不会自动载入截图中的模拟作品、登录态、余额和客户。需重现有数据状态时，按 [Phase 5 测试场景](09-core-modules.md)准备隔离身份和模拟上游。服务端权限保持原样。

两个终端分别用 Ctrl+C 停止。端口被占用时同时更新两侧配置与链接，勿结束其他人的进程。停服后内存账号和额度清空。主题、侧栏和固定工具只保存在当前浏览器对应来源。

## 3. 交接实测与复跑

本次基于 `a3f261a` 的 Git 归档复跑。Windows，Python 3.12.14，Git for Windows 2.55.0，Node 22.23.2，npm 11.12.1。用空数据库与模拟上游，未加载真实生产配置。

| 范围 | 实际结果 |
|---|---|
| 主站 | pip check、4 个变更 JS 文件语法检查、140/140 冒烟通过。全量默认顺序发现 467 项，396 通过、71 按条件跳过，0 失败、0 错误。测试进程隔离方式见下文 |
| 生成服务 | 按锁文件安装、类型检查、108/108 单元及契约测试通过。未启动真实生成服务 |
| Gallery | 按锁文件安装、Lint、23/23、含类型检查的生产构建、会话脚本通过 |
| 本地启动 | Chrome 在手机深色视口复查工具库、PDF 合并、JSON、登录和两条主站跳转。六页最终响应均为 200，无页面脚本异常或整页横向溢出。未外发真实 AI 请求 |
| npm 生产依赖审计 | 两端 `--audit-level=high` 返回 0，生成服务报告 7 项中等风险，Gallery 报告 1 项中等风险。需另行评估和复测，未执行自动修复 |
| 原有视觉和交互证据 | [工具页](08-tool-migration.md) 224 张图，[核心模块](09-core-modules.md) 20 张图，[全站](10-site-audit.md) 92 个场景、184 对图和[性能样本](phase-6/performance.csv)。本次未重跑整套视觉矩阵，临时浏览器脚本未入库 |
| 未完成 | 71 项跳过不算通过。本机 Docker 引擎未就绪，未跑 PostgreSQL 16/18 集成和迁移演练。标准 CI、完整权限矩阵、跨站邮件与登录、真机 Safari、系统读屏、慢网、实体打印、真实队列、OCR、云存储、付费结算、预发布及备份恢复仍需获准环境验证 |

### 主站及 Windows 默认顺序

停止终端 A 的服务，在同一终端、仓库根目录保留上述内存库和临时密钥。测试会产生本地报告，避免提交。以下命令只切换隔离进程的 Flask 配置模式，不连接生产。

```powershell
$env:AI_IMAGE_EXTERNAL_URL = ''
& $py -B -m pip check
& $py -B tests/run_tests.py
& $py -B -m unittest tests.test_workspace_ui tests.test_tool_pages tests.test_engineering_governance tests.test_git_cicd_governance
$env:FLASK_ENV = 'production'
& $py -B -m unittest discover --start-directory tests --top-level-directory . --pattern 'test_*.py'
```

Phase 4、5 在宿主注入 Git 配置的 Windows 进程中曾发生两个临时仓库初始化错误。原生默认顺序为 394 通过、71 跳过、2 报错。以往把两个用例移到开头后通过。已发现 Python 测试还原环境变量时可能丢失空的 `GIT_CONFIG_VALUE_*`，导致子进程 `git init` 退出 128。若出现相同症状，在已配置好的隔离副本复跑下方命令。**本次实际采用此命令**，只对 Python 测试子进程排除宿主注入的 Git 配置，不修改系统配置、测试用例、发现范围或执行顺序。不用于真实仓库的远端操作。

```powershell
@'
import os, subprocess, sys
env = {k:v for k,v in os.environ.items() if not k.startswith("GIT_CONFIG_")}
args = ["-B", "-m", "unittest", "discover", "--start-directory", "tests", "--top-level-directory", ".", "--pattern", "test_*.py"]
raise SystemExit(subprocess.call([sys.executable, *args], env=env))
'@ | & $py -B -
if ($LASTEXITCODE) { throw 'Review test failures' }
$env:FLASK_ENV = 'development'
```

### 生成服务与依赖审计

在独立的干净终端、仓库根目录执行。安装和审计需要访问包注册表。未授权使用真实 Provider、业务数据库或用户数据。

```powershell
Push-Location services/generation-service
npm.cmd ci --no-audit --no-fund
npm.cmd run typecheck
npm.cmd test
npm.cmd audit --omit=dev --audit-level=high
Pop-Location
Push-Location apps/gallery-web
npm.cmd audit --omit=dev --audit-level=high
Pop-Location
git diff --check
git status --short --branch
```

## 4. 下一次会话按此顺序继续

1. 核对版本、分支、工作区、[当前进度](00-progress.md)与用户最新指示。先看[核心模块图](phase-5/index.html)和[全站对照](phase-6/index.html)。Phase 5 和 6 已确认。普通生图仍没有参考图契约，参考图仅按原工作流开放。后台 Gallery 管理只测了未配置状态。
2. 若有问题，记录页面、角色、主题、视口、输入和预期。沿用 Precision Tech 方案 A、双主题与系统跟随、折叠侧栏、移动导航以及原授权目录。保留入口、权限、接口、账户、积分、任务和存储边界。无新授权时暂停扩展业务功能。
3. 定位源码。主站外壳为 `templates/base.html`、`templates/workspace/` 和 `static/css/mavis.css`。工具见 `tools_config.yaml`、`templates/tools_base.html` 与 `templates/tools/`。客户项目、统一后台分别在 `templates/customer_projects/`、`static/customer_projects/`、`templates/admin/`。Gallery 见 `apps/gallery-web/src/app/`、`src/components/` 和 `src/lib/video-preview.ts`。
4. 修复后按[功能保护清单](feature-checklist.md)和[验证命令](verification.md)复测。记录跳过项和前后证据。依赖审计问题单列，禁止为清零强行升级。Phase 7 保持功能冻结。
5. 按[贡献指南](../../CONTRIBUTING.md)只提交已核实文件，推送前再次 fetch 同名分支，发现分叉先保留双方改动。无分叉且获同步授权时用 `git push origin HEAD:refs/heads/feature/mavis-ui-v2`。另行确认后才创建目标为 `develop` 的 PR。交接时 `develop` 比重构起点 `main` 少 30 个提交，PR 前核对旧差异。合并与生产发布均需单独批准。
