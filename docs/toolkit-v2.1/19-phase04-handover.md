# MAVIS 2.1 Phase 04 交接

## 恢复入口

在 Windows 打开 `D:/Cursor-Project/my-toolbox`，换机打开仓库根目录。项目是 MindfulPenPal MAVIS 在线工具与 AI 模块平台。分支 `feature/mavis-toolkit-v2.1`，Phase 04 代码快照 `e53fd5744512bbc3ca8bf6273d8ea064a8209dcc`。用 `git log -1 --format=%H -- docs/toolkit-v2.1/19-phase04-handover.md` 定位交接提交。先读 [AGENTS.md](../../AGENTS.md)、[进度](00-progress.md)、[逐项矩阵](18-upgrade-matrix.md) 和 [回归报告](17-phase04.md)。旧交接保留隔离测试脚本及环境说明。[Phase 03 历史交接](16-handover.md)

## Git 与环境

GitHub origin 为 `shilei2024/my-toolbox`。只读核对 main `d8ffa29`、develop `36bd410`；远端无同名功能分支，本地无上游。交接前代码相对 main 领先 9、落后 0，相对 develop 领先 9、落后 1，文档提交再增加 1。工作区只有用户原有未跟踪文件 `docs/ui-redesign/15-manual-deployment.md`，留在本机。换机可经授权推送功能分支，或在本机创建并通过可信介质转移 Git bundle。用户原有文件需独立保存。

Windows 系统 Python 3.12.2，虚拟环境 Python 3.12.16，Node 24.12.0。工具站使用 Flask、Jinja、原生 JS、SQLAlchemy、Pillow 和 openpyxl。平台部署使用 PostgreSQL、Nginx/Gunicorn，Gallery 和生成服务有独立构建与发布。只在隔离副本使用 SQLite 验证。交接时本机 5214 首页返回 200，版本默认值 `0.4.3`，预览启动两小时后关闭。生产实际版本和运行健康度本轮未核验。变量名和运维步骤参考 [配置示例](../../deploy/.env.production.example) 和 [部署指南](../../deploy/DEPLOY_GUIDE.md)。涉及 `DATABASE_URL`、`SECRET_KEY`、`APP_VERSION`；换机通过已授权的配置渠道提供实际值。

```powershell
git status -sb
git log -8 --oneline
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt pytest tzdata
.venv/Scripts/python.exe -B -X utf8 scripts/preview_pdf_workspace.py --port 5214
```

打开 `http://127.0.0.1:5214/`，用合成图片体验裁剪、连续转换与批量下载，再验证文本回填和搜索“PDF 旋转”。私有业务工具使用隔离账户，测试命令和具体操作见 [Phase 04 报告](17-phase04.md)。

## 实施与决策

原始目标是承接已验收的 PDF 试点，分批升级图片、文本、开发、业务以及统一搜索。29 项原入口、MAVIS 2.0 视觉、收藏、权限额度及业务口径继续适用。图片共用临时结果机制和单次请求的授权目录，浏览器预览、服务端最终编码。文本工具共享页面内操作，输入不跨页持久化。业务工具各自维护规则。搜索由 YAML 注册元数据与授权目录驱动，子功能通过原路由及锚点进入。

Phase 04 共 22 个新增、44 个修改文件、0 个删除。用 `git diff --name-status 9d74e75 e53fd57` 获取精确清单，用 `git log --stat 9d74e75..e53fd57` 定位责任提交。关键模块是 `tools/image_workspace.py`、`utils/tool_results.py`、`static/js/text-actions.js`、`tools/fcst_merge/__init__.py`、`tools_config.yaml` 与 `static/js/mavis.js`。新增两条图片导出 POST，处理接口继续支持原字段并增加同会话来源引用。时间戳保留原展示格式，另加微秒。修复表格部分读入、写盘失败误计次、移动溢出和 FCST 依赖断开。依赖、数据库迁移及环境变量均无变化。截图为验收材料。按文件名和常见密钥格式检查提交范围，未找到匹配；检查范围不等同全仓秘密审计。

## 恢复任务

| 优先级 | 状态 | 事项 |
| --- | --- | --- |
| P0 | 已完成并验证 | 四批本地实施、29 项入口登记、隔离回归、分批 Git 保存 |
| P1 | 等待用户确认 | 图片连续操作、编辑复用、统一搜索的体验验收 |
| P1 | 已实现，部分场景未验证 | 真实手机、弱网、跨实例临时文件、生产规模数据及真实打印 |
| P1 | 部分完成 | 最终五页热态中位数下降，发票 P95 增 0.6 ms，编辑脚本增 7599 B |
| P2 | 尚未开始 | 按验收反馈处理正则执行时间上限、超大文本和图片动画限制 |
| P0 | 存在授权阻塞 | 推送、合并、发布、生产数据和数据库操作需另获授权 |

先验收本地工作流，再按结果补测性能及角色。下一次从图片工作台及搜索开始。准备发布时核对静态资源版本、预发布、回退与审批。AI 生图、客户项目、画廊和支付之外的变更边界见根规范。
