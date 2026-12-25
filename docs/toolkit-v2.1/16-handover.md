# 2026-12-24 · MAVIS 2.1 停工交接

**历史快照。当前请先读 [Phase 04 交接](19-phase04-handover.md)。** 当时下一步为验收 PDF。 当前分支 `feature/mavis-toolkit-v2.1`。代码提交 `e2157e94e1f66a783d6ec9e82b53fd181eda7842`。应打开包含本文的后续文档提交，交接快照的完整 ID 用 `git log -1 --format=%H -- docs/toolkit-v2.1/16-handover.md` 查得。原 Windows 目录为 D 盘 Cursor-Project 下的 my-toolbox，换机使用克隆根目录。

## 从这里恢复

1. 先读 [AGENTS.md](../../AGENTS.md)、[贡献约定](../../CONTRIBUTING.md)、[分支策略](../operations/git-strategy.md)。再读 [阶段状态](00-progress.md)、[实施边界](14-pdf-pilot.md)、[实测和体验步骤](15-pdf-acceptance.md)、[风险](06-risk-register.md)、[待确认决策](13-implementation-roadmap.md)。动界面前按 AGENTS 复读 2.0 设计、组件、决策及功能保护。现有长期规则完整，未覆盖。本文与 00、06、13–15 分担交接职责。
2. 本机先检查 `git status -sb -uall`、`git branch -vv`、`git log -3 --oneline`。确认已有改动归属后再切分支。不要改动原有未跟踪文档 `docs/ui-redesign/15-manual-deployment.md`，它未纳入本次提交或转移包。用户未授权推送、合并、发布、数据库修改或扩大试点。
3. origin 为 GitHub 的 shilei2024/my-toolbox。只读 ls-remote 时 main 为 `d8ffa295355cd491bd83814eb4f08bccb5e5a5c7`（PR #153，已含 2.0 基线和创建入口修正），develop 为 `36bd410478bcb93bd8612fa1f9c1d5cb36b1ad3d`。功能分支无远端同名引用、无上游。本地起点与 main 一致，完成代码及本文两次提交后相对该 main 领先 2、落后 0，相对该 develop 领先 2、落后 1。正常功能 PR 指向 develop，不能假定已同步。只在用户授权后评估同步与 `git push -u origin feature/mavis-toolkit-v2.1`，禁止强推。
4. 换机可将本地增量包 `mavis-pdf-e2157e9.bundle` 安全复制到拥有上述 main 基线的完整克隆旁边。若无克隆，先从已有授权的 origin 正常克隆。下列命令只用于尚无同名分支的新克隆。若已有同名工作，先比较历史，禁止覆盖。无需把未获授权的资料或 .env 一并复制。

```powershell
git cat-file -t d8ffa295355cd491bd83814eb4f08bccb5e5a5c7
git bundle verify ../mavis-pdf-e2157e9.bundle
git fetch ../mavis-pdf-e2157e9.bundle refs/heads/feature/mavis-toolkit-v2.1
git switch -c feature/mavis-toolkit-v2.1 FETCH_HEAD
git log -2 --oneline
git status -sb
```

前两步应得到 commit 和校验成功。缺前置提交时先补齐克隆历史。包仅含相对上述 main 的增量，不能独立 clone。

## 开发目标和任务

MAVIS AI TOOLBOX 是中文综合工作台。用户要求先审计真实清单和性能，再按任务分组，最终仅在已验收的 2.0 工具区试点。要求保留所有原入口、SEO、主题、导航、身份、授权、额度、积分和计费。禁止使用真实客户材料、生产数据和未授权付费 API。AI 生图仍为内部模块，客户项目、支付和其他独立业务不在本次改造范围。

| 状态 | 优先级和事项 | 前置条件及完成定义 |
| --- | --- | --- |
| 已完成并验证 | 01 审计 29 项、02 产品架构和矩阵、03 五个 PDF 动作本地试点 | 原地址可访问，浏览器连续操作和失败路径见 15 |
| 等待用户确认 | P0 体验、质量、性能和是否继续 | 请用户试旋转→水印、拆分重排→压缩、移动端合并，记录意见后再开开发任务 |
| 部分完成 | P1 性能及可靠性 | 热态链路改善，首次加载样本和旋转单步较慢，JS 与内存增加。先复测冷启动与单步成本，再决定优化 |
| 已实现但未验证 | P0 PostgreSQL 条件增量、进程间取消和异常恢复边界 | 仅 SQLite 和本机验证。需受控预发布数据库、共享卷及并发最后一额测试 |
| 存在阻塞 | P0 上线与跨节点保证 | 真机低内存、复杂签名文件、临时盘清扫和故障恢复证据不齐，无发布授权。部署版本未在线核验，不能以 main 或 tag 推断。参照[发布流程](../operations/release-guide.md) |
| 尚未开始 | P2 图片等工作台、图形化页面管理及其他专项 | 用户明确批准后另行设计。当前无后台开发任务，不自动实施 [升级矩阵](12-feature-upgrade-matrix.md) |

## 本轮差异、决策与风险

运行 `git diff --name-status d8ffa29..HEAD` 和 `git show --stat e2157e9` 可恢复逐文件清单。交接前工作区代码全部未提交。本次代码提交新增 7 个文件，修改 13 个，无删除。后续文档提交含本目录、10 张合成截图和 docs/README.md 索引。未新增生产依赖、环境变量、迁移或持久配置，没提交日志、虚拟环境、上传和测试数据库。

- 原五个 tools/pdf_*/__init__.py 和对应模板改用 tools/pdf_workspace.py、templates/tools/pdf_workspace.html、templates/tools_base.html 与 static 下 pdf-workspace.js/css。按真实目录展示，动作和用量 ID 保留。共用文件、切换及导出。转换和加解密分开。保留旧静态资源以兼容既有链接。
- utils/tool_results.py 与 auth/decorators.py 增加临时批次和事务用量凭据，修复保存失败误扣与超 24 份下载失效。原 process 可传 source，新增 operation、preview、archive，见 14。旧 HTML 多段拆分改返 ZIP，越界页码拒绝。tests/run_tests.py 改查唯一处理器，tests/test_pdf_workspace.py 覆盖回归。scripts/preview_pdf_workspace.py 隔离演示。
- 采用短时结果引用，原件不另存，重新从原件分支会重传。没有持久操作账本。既有加载器重启可能重新启用工具仍待处理。磁盘丢失后用量与结果可能不一致，超时勿自动重试。其他旧缺陷见 [03](03-feature-gap-analysis.md)，未全部修复。设计稿 10 的原件缓存、强幂等和跨节点保证未全部落地，以 14 为准。

## 环境和验证

Windows PowerShell，Python 3.12.16、Node 24.12.0。主站 Flask/Jinja、原生 JS、SQLAlchemy、pypdf、ReportLab、PyMuPDF。生产业务 PostgreSQL，独立 Gallery 使用 Next.js。试点无需启动 Gallery 或新增队列。依赖见 [requirements](../../requirements.txt)。配置名称参考 [config.py](../../config.py) 的 DATABASE_URL、SECRET_KEY、ADMIN_PASSWORD、MAX_UPLOAD_MB、MAX_PDF_FILES、MAX_PDF_PAGES、TEMP_FILE_TTL_MINUTES、ANON_FREE_LIMIT、DAILY_FREE_LIMIT。不要将真实值写入 Git。使用新环境时执行以下命令，已有 .venv 时复用。

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt pytest tzdata
.\.venv\Scripts\python.exe -B -X utf8 scripts/preview_pdf_workspace.py
```

打开 http://127.0.0.1:5213/tools/pdf-rotate 。本机交接时预览可访问，启动两小时后失效。停止后数据不可恢复。仅测试合成件。不要用普通 app 启动替代隔离启动器，导入 app 即可能初始化数据库。

### 交接复测

在不含 .env、instance 与 uploads 的临时源码副本运行。用 git archive 导出已跟踪快照。交接时未提交的本轮文件额外复制到副本。不要在带生产配置的工作树内直接启动测试。用于复现的临时 safe.py 内容如下，密钥只在进程内随机生成。

```python
import os, secrets, sys, dotenv
for name in list(os.environ):
    if name.upper() not in "PATH SYSTEMROOT WINDIR TEMP TMP USERPROFILE LOCALAPPDATA COMSPEC APPDATA SYSTEMDRIVE PYTHONUTF8".split():
        del os.environ[name]
os.environ.update(DATABASE_URL="sqlite:///:memory:", SECRET_KEY=secrets.token_hex(32),
                  ADMIN_PASSWORD=secrets.token_hex(24), VERCEL="1", FLASK_ENV="production")
def gate(event, args):
    if event == "socket.connect" and args[1][0] not in ("127.0.0.1", "::1"):
        raise RuntimeError("offline")
sys.addaudithook(gate)
dotenv.load_dotenv = lambda *a, **kw: False
```

在副本根目录用原虚拟环境解释器（下文 $py）运行。mocked.py 是同目录的临时汇率桩，内容如下，勿加入应用。

```python
import safe, runpy, requests
class Fx:
    status_code = 200
    def json(self):
        return {"rates":{"USD":1.0,"CNY":7.0},"result":"success","time_last_update_utc":""}
def answer(url,*args,**kwargs):
    assert url == "https://open.er-api.com/v6/latest/USD"
    return Fx()
requests.get = answer
runpy.run_path("tests/run_tests.py", run_name="__main__")
```

```powershell
& $py -B -X utf8 -c "import safe,pytest;raise SystemExit(pytest.main(['-q','--disable-warnings','--tb=short','tests/test_pdf_workspace.py','tests/test_tool_pages.py','tests/test_workspace_ui.py','tests/test_pdf_limits.py','tests/test_phase_a_security.py']))"
& $py -B -X utf8 mocked.py
& $py -B -X utf8 -c "import safe,unittest;unittest.main(module=None,argv=['unittest','discover','-s','tests','-p','test_*.py'])"
node --check static/js/pdf-workspace.js
```

- 定向 36 passed、34 subtests passed，模拟汇率冒烟 140/140。`node ../extra.cjs` 加解释器和浏览器路径运行临时 CDP 脚本，HeadlessChrome 145 复核取消不扣次、坏件、键盘、前进后退、拆分→旋转→深度压缩、清空后 404，无 JS 异常。临时浏览器脚本不随包转移，可按 15 手工复验。
- git diff --cached --check、Python ast.parse、node --check 通过。逐项检查暂存清单及 diff 新增行的常见密钥格式，无命中。仅静态筛查，不代表正式安全审计。未装 Ruff、Black、mypy、flake8，未运行独立格式器、Lint、类型检查。未改 Gallery，未跑其 npm 检查或构建。Flask 页面直接渲染，无单独打包步骤。未执行生产构建、发布、真实外部接口或线上验证。
- 全量 unittest 在 git archive 加本次修改的隔离副本运行，480 项，409 通过，71 跳过，0 失败，用时 300.546 秒。普通模式未逐一收集跳过原因，不能计入覆盖，后续可加 -v 核对条件。
