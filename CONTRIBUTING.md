# 贡献指南

开始前先阅读 [`AGENTS.md`](AGENTS.md)、[Golden Rule](docs/architecture/engineering-principles.md) 和 [Git 策略](docs/operations/git-strategy.md)。生产网站已经在线，禁止直接在 `main` 开发或推送未完成代码。

<a id="mavis-21"></a>

## MAVIS 2.1 工具开发与验收

1. **先查复用范围。** 对照[工具矩阵](docs/toolkit-v2.1/18-upgrade-matrix.md)、[整合方案](docs/toolkit-v2.1/07-tool-consolidation-plan.md)和实际处理器，在 PR 写明最接近的工作台、输入输出、处理引擎、权限和计费差异。能增加子动作就复用工作台。独立入口须说明无法共用的业务边界及评审结论。禁止复制上传、处理、下载全流程。
2. **维护一个注册来源。** 按 [tools_config.yaml](tools_config.yaml) 及 [tools 加载器](tools/__init__.py) 的实际契约维护唯一 ID、原路由、类别、权限、关键词与受控快捷目标。使用授权目录生成导航和搜索。不从用户搜索词构造 URL。保留别名、收藏、深链接、参数、HTTP 响应和原额度键。核对注册同步、旧入口、禁用和撤权行为，不把设计草案当成已上线字段。
3. **沿用公共处理。** PDF 和图片优先检查 `tools/pdf_workspace.py`、`tools/image_workspace.py` 与 `utils/tool_results.py`，文本优先检查共享编辑器和工具栏。区分本机预览和明确提交，按需加载重库，复用同一会话已授权的结果，避免重复上传。合并相同在途读取，设置适当超时。写请求结果不明时保留操作键，不盲目重试。AI 任务继续经过生成服务。
4. **逐请求保护文件。** 校验真实类型、大小、数量、页数、像素、解压展开量和输出预算。拒绝越界路径，生成不可预测的服务端文件名，保护原件。输入、派生结果、下载及 ZIP 均绑定所有者、有效会话、权限和有效期。明确超时、撤销、失败和定期清理路径，释放对象 URL、Worker 与内存。长期票据和客户资料不得由临时文件清理程序处理。
5. **分开验证权限、额度与积分。** 页面、别名、API、导出及下载执行相同的服务端授权。写操作保留 CSRF 和审计。验证访客、普通、专有授权、管理员、注销、换号和撤权。并发争抢最后一次额度、重复点击及网络重放只能结算一次，发布失败不得留下成功计次。多实例须实测共享卷或批准的持久机制，不能仅凭按钮禁用保证幂等。
6. **对照测试并交接。** 预算见 [AGENTS.md](AGENTS.md)。按[性能协议](docs/toolkit-v2.1/20-phase05-performance.md)分别测首次与复访、冷暖缓存与进程、桌面、手机和弱网，区分响应、可操作和任务完成。登记样本、变化、未达标原因及缓解方案。真实用户指标独立记录。使用合成数据复测旧链接、大文件、损坏文件、多文件、输出准确性、错误恢复和跨账户隔离。公共改动回归 AI、画廊、客户项目和后台。更新矩阵、测试报告、部署影响、静态版本及回退步骤。

## 第一次准备

```bash
git clone git@github.com:shilei2024/my-toolbox.git
cd my-toolbox
git fetch origin
git switch develop
git pull --ff-only origin develop
```

预期结果：当前分支为 `develop`，工作区干净。若远端尚未建立 `develop`，由仓库管理员按[分支策略](docs/operations/branch-strategy.md)创建并保护；普通贡献者不要自行从未知提交创建它。

## 创建工作分支

```bash
git switch develop
git pull --ff-only origin develop
git switch -c feature/short-description
```

文档和维护任务分别使用 `docs/*`、`chore/*`。线上紧急问题由发布负责人从 `main` 创建 `hotfix/*`。

## 提交规范

使用 Conventional Commits：

```text
feat(gallery): add private image filter
fix(billing): prevent duplicate credit settlement
docs(deploy): add COS rollback steps
refactor(provider): share timeout validation
perf(gallery): reduce public feed query cost
test(queue): cover duplicate delivery
chore(deps): update PostgreSQL client
ci(actions): add PostgreSQL integration gate
build(web): pin production runtime
style(admin): align empty state spacing
```

一个提交只表达一个目的。不要把格式化、依赖升级和业务功能混在同一提交；不要提交 `.env`、密钥、数据库 dump、用户上传或构建产物。

## 本地验证

```bash
python -m unittest discover -s tests -p "test_*.py"

cd services/generation-service
npm ci
npm run typecheck
npm test

cd ../../apps/gallery-web
npm ci
npm run lint
npm run test:seo
npm run build
```

预期结果：所有命令退出码为 `0`。若缺少依赖，先在相应目录执行文档指定的安装命令；不得通过删除测试或降低检查级别“修复”CI。

## 提交 Pull Request

```bash
git push --set-upstream origin feature/short-description
```

在 GitHub 创建目标为 `develop` 的 PR，完整填写模板，等待 CI、Vercel Preview 和独立评审。功能分支不得直接合并到 `main`。发布、热修复和回滚流程见[发布指南](docs/operations/release-guide.md)。
