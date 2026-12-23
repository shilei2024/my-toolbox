# MAVIS 2.0 交接 · 2026-12-24

先读根目录 [AGENTS.md](../../AGENTS.md)、[当前进度](00-progress.md)、[设计规范](06-design-system.md)、[决策记录](decisions.md)、[工具迁移](08-tool-migration.md)和[核心模块报告](09-core-modules.md)。当前分支 `feature/mavis-ui-v2`。**Phase 4 已验收，Phase 5 和 6 本地完成，待用户验收。** 先核对[全站报告](10-site-audit.md)、[各页记录](phase-6/matrix.md)和[离线对照](phase-6/index.html)。

## 1. 换机恢复

本次交接时远端为 `c5e7cb6`，Phase 4 验收记录 `68f3cf8`、Phase 5 四批和 Phase 6 尚在本地。仅克隆远端无法获得这些改动。先核对原工作机 `git log -7 --oneline` 和远端差异，待同名分支同步后再按下方步骤换机。预期能看到前三批 `e312a42`、`3cf9071`、`d2640ad`、第四批 `3d366a2` 和后续 Phase 6 全站精修提交。

需 Git、可访问项目的 GitHub SSH 账号、Python 3.12 与 PowerShell。新电脑选择空的父目录执行以下命令。若已有工作副本，先用 `git status --short --branch` 检查。有本地修改时保留原目录，在另一个空目录克隆。

```powershell
git clone --branch feature/mavis-ui-v2 git@github.com:shilei2024/my-toolbox.git
Set-Location my-toolbox
git status --short --branch
git fetch origin
git rev-parse HEAD
git rev-parse origin/feature/mavis-ui-v2
git ls-remote --heads origin refs/heads/feature/mavis-ui-v2
git merge-base --is-ancestor 3d366a2 HEAD
if ($LASTEXITCODE) { throw 'Missing Phase 5 history' }
git log -7 --oneline
```

应看到本地跟踪同名远端，三个 SHA 一致，祖先检查退出码为 0。若后续已新增提交，用 `git log --left-right --oneline HEAD...origin/feature/mavis-ui-v2` 核对差异。只在已跟踪、工作区干净且能快进时使用 `git pull --ff-only`。分叉时保留双方历史并先检查，不要强推。工作机 SSH 权限或主机指纹错误须先按组织流程核验。

## 2. 本地启动

在**新克隆、没有 .env 的项目根目录**和干净的 PowerShell 会话操作。不得携带生产凭据、数据库、上传或云服务配置。以下命令只启动主站。Gallery 需单独准备 Node 环境，见[验证命令](verification.md)。两端均用无 .env 的隔离副本，使用模拟会话和本地上游，禁止指向生产服务。首次准备执行下列命令，已有可用虚拟环境可跳过安装。

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
```

每次开新终端先设置这些仅在当前进程生效的变量。若原工作目录已有 .env，请另行克隆，不要挪动或覆盖它。

```powershell
if (Test-Path -LiteralPath .env) { throw 'Use a clean clone without .env' }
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
$env:AI_IMAGE_EXTERNAL_URL = ''
```

使用单线程避免内存 SQLite 并发写冲突。关闭调试器及重载器。

```powershell
& $py -B -c "from app import app; assert app.config['SQLALCHEMY_DATABASE_URI']=='sqlite:///:memory:'; app.run(host='127.0.0.1',port=39084,debug=False,use_reloader=False,threaded=False)"
```

打开 [工具库](http://127.0.0.1:39084/#tool-library)、[PDF 合并](http://127.0.0.1:39084/tools/pdf-merge)、[JSON](http://127.0.0.1:39084/tools/json-formatter)。端口占用时改用空闲端口并调整 URL。Ctrl+C 停止，内存账号和额度随进程清空。只用合成文件。外部作图入口未配置时会隐藏，汇率组件可能请求公共行情。独立 Gallery 与生成服务不随主站启动。

访客看不到受限业务工具。要检查本地管理视图，可使用当前终端生成的临时管理员账号，密码不得写入文档或日志。普通账号的授权回归需在隔离库为测试用户授予 FCST 和报销访问权。截图中的账号、会话、系统主题和临时端口不会随 Git 迁移。无需登录即可在浏览器离线打开 `docs/ui-redesign/phase-4/index.html`。

## 3. 验证与遗留问题

在本地停服后，用上面已设置环境变量的终端执行。测试会生成本地报告，避免提交日志或临时文件。

```powershell
& $py -B -m pip check
& $py -B -m unittest tests.test_workspace_ui tests.test_tool_pages tests.test_engineering_governance tests.test_git_cicd_governance
& $py -B tests/run_tests.py
$env:FLASK_ENV = 'production'
& $py -B -m unittest discover --start-directory tests --top-level-directory . --pattern 'test_*.py'
git diff --check
```

最后一组仅切换本地配置模式，必须保留上述内存数据库和临时密钥。复现 Windows 顺序问题时，可在相同环境把两项临时 Git 用例前移，其余顺序和发现范围不变。

```powershell
@"
import unittest
def cases(suite):
    for test in suite:
        if isinstance(test,unittest.TestSuite):
            yield from cases(test)
        else:
            yield test
suite = unittest.defaultTestLoader.discover('tests',pattern='test_*.py',top_level_dir='.')
def git_fixture(t):
    return t.id().endswith(('test_real_history_accepts_fast_forward_and_rejects_divergence','test_detached_old_code_rollback_preserves_local_config_and_database_files'))
tests = list(cases(suite))
assert sum(map(git_fixture,tests)) == 2
result=unittest.TextTestRunner().run(unittest.TestSuite(sorted(tests,key=lambda t: not git_fixture(t))))
raise SystemExit(not result.wasSuccessful())
"@ | & $py -B -
```

Phase 5 四批检查、截图、模拟场景及跳过项见[核心模块报告](09-core-modules.md)。下表为 Phase 4 历史记录。

| 范围 | 实际证据与限制 |
|---|---|
| 首次交接 | 从 960f5b7 归档导出无 .env 副本。pip check 通过，定向 11/11，主站冒烟 140/140。未再次运行全部浏览器及全量套件 |
| 用户验收时复核 | 2026-12-23 从 c5e7cb6 归档导出无 .env 副本，使用内存 SQLite。pip check、定向 11/11、主站冒烟 140/140 和 6 个静态脚本语法检查均通过。按照对照页的 28 个选项核对 224 张 WebP，解码与尺寸均通过。交互沿用原浏览器证据 |
| Phase 4 | 28 页实际主流程，Chrome 1440×900 和 390×844 双主题、768×1024 布局、旧路由、分类返回、自定义额度、224 张截图解码通过，6 个静态脚本通过 node --check |
| Python 全量 | 原迁移验证按上方调整顺序执行，396 通过、71 按条件跳过。换机默认顺序见下文。归档时使用 Python tarfile，避免旧解包工具破坏中文名称 |
| 其他模块 | [Phase 3 记录](07-app-shell.md)含 Gallery 构建、类型、Lint、23 项测试和会话验证。Phase 4 及此次文档提交未复跑 Gallery 和生成服务。主站没有独立 npm 构建或类型检查 |
| 未验 | 真机 Safari、实体打印、真实 OCR 和云存储、生产支付与登录联动、完整角色和失败重试矩阵。未验证生产服务器当前 SHA。尚无本分支 PR、CI 和预发布验收结论 |

### Windows 默认顺序复核

Python 3.12.14 与 Git for Windows 2.55.0 下，默认顺序发现 467 项，394 通过、71 跳过、2 项临时仓库初始化报错。两项在新进程中单独运行均通过。按上方命令将这两项前移后重跑全部 467 项，396 通过、71 按条件跳过，0 失败、0 错误。

本机最小复现中，临时目录的 `git init` 首次成功。Python 使用 `unittest.mock.patch.dict(os.environ, ...)` 并退出上下文后，子进程报告缺少原值为空的 `GIT_CONFIG_VALUE_*`，同样的初始化返回 128。排查时只核对变量是否缺失，避免打印配置内容。保留默认顺序结果，仍需在标准 CI 复核。

## 4. 下一次会话

1. 复核 Git 状态和[当前进度](00-progress.md)。核对[全站截图对照](phase-6/index.html)、[性能记录](phase-6/performance.csv)、[核心模块截图](phase-5/index.html)与[测试边界](09-core-modules.md)，记录用户验收结论。保留[工具页对照](phase-4/index.html)和[保护清单](feature-checklist.md)，不自动进入下一阶段。
2. 若需修改，先记录问题页面、身份、主题、视口和复现输入。公共外壳见 `templates/base.html`、`templates/workspace/`、`static/css/mavis.css`。工具入口见 `tools_config.yaml`、`templates/tools_base.html` 和 `templates/tools/<id>/_body.html`。文件及编辑宏为 `_files.html`、`_editor.html`。脚本和样式见 `static/js/tool-*.js`、`static/js/result.js`、`static/css/tool-*.css`。
3. 对受影响流程跑测试并更新前后截图。发布评审前按[验证命令](verification.md)补齐独立服务、数据库、权限及设备验证。记录跳过原因，复核缓存版本、下载和用量，按原发布流程准备回退。
4. 每批只提交已核实路径，按[贡献指南](../../CONTRIBUTING.md)同步同名功能分支。后续 PR 的目标是 develop，另待用户指令。禁止擅自合并或生产部署。
