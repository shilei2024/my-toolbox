# Phase 04 · 分批升级与验收记录

基线 9d74e75，用户已验收 PDF。仅本地开发，保留原入口、权限、计次、主题和业务数据。沿用原工具注册与 Flask/Jinja，无新服务、迁移、付费请求或部署。图片复用临时批次，文本和开发工具共享浏览器编辑组件。业务仅增强可验证的输入输出流程，禁止混用金额和预测口径。复用比新增独立应用成本更低，维护者继续使用原环境和清理器。按图片、文本、开发、业务、搜索五次独立提交，可按批回退，先等有效下载到期。估计分别为 3、2、2、2、1 人日。

每批在隔离快照跑功能、权限及浏览器对照。仅合成材料，SQLite，阻断外部请求，Chrome 145 无头单进程。性能记录为 1440×900 文档起始至 DOMContentLoaded 后第一动画帧，首轮另列，随后五次热样本。外部 Bootstrap 被阻断，截图仅代表该条件。390×844 验证暗色布局。未测试生产网络、真实手机与 PostgreSQL。

## 01 图片 · image_compress / image_convert 已接入

每张一次显式提交，原件预览、选择及串行队列在本地。为保留权益和 ICC，Pillow 在服务器做方向、旋转、像素裁剪、等比缩小和编码。JPEG/BMP 合白底，GIF 降色，动画只允许确认后取首帧。输入 2500 万像素，批次最多 10 张。原入口及旧下载保留，成功结果引用和 ZIP 按当前登录复核。停止仅影响后续项。image_to_pdf 与 qr_gen 保持独立。21 项和 34 子测试通过，含方向、透明度、动图保护、跨会话、额度和 ZIP。Chrome 两张 800×600 合成图裁剪为 360×240 后转 JPG。热态存在增加，另轮 92.1 ms，需复测。

热态中位数由 85.9 ms（首轮 618.6） 至 102.4 ms（首轮 431.2）。[image1440](../ui-redesign/toolkit-phase04/image1440.png) · [image390](../ui-redesign/toolkit-phase04/image390.png) · [compare](../ui-redesign/toolkit-phase04/compare.png)

## 02 文本 · 5 项

text_dedup、markdown_preview、data_convert 共用查找、替换、撤销、结果复用、复制、逐行对比与延时统计，5 万字符起按需 Worker。多行批处理只在去重和表格语义下执行，Markdown 手动提交防重。修复去重 trim、异构列并集、CSV 列错位和 XLSX 文本被识别为公式。CSV 保留原文，打开不可信公式仍需注意。unit_convert 保留极小值，color_convert 拒绝越界。22 项及 34 子测试通过，覆盖额度、XLSX 和边界。浏览器去重后回填、撤销、3 次替换与对比成功。

热态中位数由 82.4 ms（首轮 154.7） 至 89.0 ms（首轮 323）。[text1440](../ui-redesign/toolkit-phase04/text1440.png) · [text390](../ui-redesign/toolkit-phase04/text390.png)

## 03 开发 · 8 项

JSON、SQL、URL、Base64、正则复用编辑动作。第二文本逐行对比只在页面内进行，提交工具仍走站内 API，请勿粘贴密钥。修复非标准 JSON、URL 首尾空白、无效 Base64、负时间和小数秒，SQL 延迟加载，正则仅保留前 200 个匹配（仍无执行超时）。哈希只发活动输入，UUID 支持快捷执行。23 项及 34 子测试通过，含 429、精度和解码。Chrome 验证 15 万字符计数和 JSON 格式化回填。

热态中位数由 79.4 ms（首轮 79.5） 至 87.9 ms（首轮 311.6）。[dev1440](../ui-redesign/toolkit-phase04/dev1440.png) · [dev390](../ui-redesign/toolkit-phase04/dev390.png)

## 04 业务 · 3 项独立

预测合并 XLSX 流式取 E、J–O 列并按原步长采样，坏文件整份排除，品号与映射按文本写入，暂存失败不计成功。保留同月合并和数量截断口径。发票打印可按文件名定位待处理项，仍处理全队列，支持键盘选择。报销可保留周期清筛选，忽略过期列表响应。24 项和 34 子测试通过（包括强制启用私有守卫后访客 403、混合 3 文件汇总和模拟写入失败），另跑 test_reimbursement_manager、test_zip_extractor、test_invoice_retention_js 共 21 项通过。浏览器只测发票打印两项队列、筛选 1 项且 0 POST，修复离线样式溢出。真实授权账套和打印设备未验证。

热态中位数由 73.6 ms（首轮 148） 至 79.7 ms（首轮 292.6）。[biz1440](../ui-redesign/toolkit-phase04/biz1440.png) · [biz390](../ui-redesign/toolkit-phase04/biz390.png)

## 复测与修复

140 项冒烟首次 139 通过，时间戳 china 字段丢失 UTC+08:00 后缀。e73eb24 恢复原格式和 utc 格式，微秒保留在 ISO 与独立字段。隔离管理员逐页检查还暴露出 Bootstrap CDN 断开时 FCST 初始化中断，现用原生 dialog 和标签切换兜底，编辑直接复用本页返回的料号映射，取消再查一次的请求。移除重复的发票键盘监听。所有修复后再次执行 140/140 通过。

[图片本机预览](../ui-redesign/toolkit-phase04/local.png) 复用已加载图片，最大 480 × 260 画布，只在展开时绘制第一张勾选项，参数修改延时 120 ms。Chrome 验证旋转再裁剪预览 360 × 240，提交前 0 POST，连续转换实际输出同尺寸。显式执行时服务端处理，原图上传后下一步只发来源引用。图片页复用单个请求内的授权目录，隔离样本的 GET SQL 从 3 条降到 2 条，不跨请求缓存。

## 最终性能对照

前四批和下方搜索的五次热样本是开发期记录。其旧版在一次进程里顺序访问，新版分批单独启动，首轮不能直接比较。最终用同一套 CDP 脚本交替测新、旧、旧、新。每轮重开浏览器及隔离服务，按表中先后逐项导航，每页从 about:blank 进入 11 次。仅第一行的首次访问是整个站点首次加载。按仓库 Nginx 规则在本地测试服务对静态文件模拟 7 天 immutable，未缓存页面、文件结果或 API。每侧共 20 个热样本，P95 取排序第 19 位，单位 ms。JS 为首轮 PerformanceResourceTiming 的 script decodedBodySize 合计，含共享脚本，不含内联脚本、Worker 和阻断的第三方脚本，不是网络压缩流量。

| 页面 | 两次首轮 旧 → 新 | 热中位 旧 → 新 | 热 P95 旧 → 新 | JS 字节 旧 → 新 |
| --- | --- | --- | --- | --- |
| 图片压缩 | 352.5 / 348.7 → 274.9 / 370.2 | 40.05 → 30.55 | 45.6 → 38.9 | 28209 → 25239 |
| 文本去重 | 56.9 / 68.3 → 60.5 / 71.5 | 36.55 → 32.7 | 44.2 → 40.4 | 20053 → 27652 |
| JSON 格式化 | 42.8 / 42.4 → 38.5 / 45.4 | 39.8 → 31.85 | 49.8 → 40.3 | 20053 → 27652 |
| 发票打印 | 69.8 / 57.8 → 79.0 / 58.1 | 41.0 → 36.3 | 56.5 → 57.1 | 18257 → 19044 |
| 首页 | 105.9 / 95.5 → 77.4 / 111.5 | 42.2 → 37.45 | 54.4 → 47.8 | 17518 → 18305 |

五页热中位数本轮均下降，但不能承诺整体性能无退化。发票 P95 增加 0.6 ms，文本和 JSON 新增编辑器带来 7599 B，部分首轮更慢。优化前另一次旧、新、新、旧顺序的 20 样本热中位分别为图片 34.45 → 35.95、去重 29.95 → 40.95、JSON 34.2 → 39.25、发票 35.8 → 47.85、首页 39.3 → 49.55。其后将搜索索引、额外目标与固定管理按钮延至首次打开，避免每页克隆目录和逐项扫描 URL。测量受系统负载影响，前后差异不能全部归因于此改动。未测真实网络、生产冷启动、跨实例、全量工具 P95 或物理低内存手机。

## 回归复现及剩余门槛

隔离条件、临时 safe.py 与 mocked.py 见 [上阶段交接](16-handover.md)。仅在不带 .env 和业务目录的临时副本执行，使用随机测试凭据、内存 SQLite、模拟汇率与合成文件。临时 CDP 驱动与原始日志未入库，截图与测量摘要随代码提交。

```powershell
& $py -B -X utf8 -c "import safe,pytest;raise SystemExit(pytest.main(['-q','--disable-warnings','--tb=short','tests/test_phase04.py','tests/test_tool_pages.py','tests/test_workspace_ui.py','tests/test_pdf_workspace.py','tests/test_pdf_limits.py','tests/test_phase_a_security.py','tests/test_reimbursement_manager.py','tests/test_zip_extractor.py','tests/test_invoice_retention_js.py']))"
& $py -B -X utf8 mocked.py
```

- 最后一次 pytest 共 63 项、34 个子测试通过，包含目录、禁用项、访客额度、跨会话、私有 API、文件校验与 PDF 回归。140 项冒烟回归通过后调整了前端搜索初始化，复跑上述 pytest 与搜索浏览器场景。未运行全库 unittest、真实外部服务、真实客户数据或付费请求。
- 浏览器以隔离库的合成管理员和站内 WebSession 扫描 28 个蓝图页面，在 1440 亮色和 390 暗色下均通过页面标识、横向宽度和脚本异常检查。FCST 对话框和上传标签可用，报销清筛选保留周期。在分批截图中使用访客。不能据此认定每种权限、每个业务操作和真机输入法均通过。
- 手工复现可在仓库执行 `.venv\Scripts\python.exe -B -X utf8 scripts/preview_pdf_workspace.py --port 5214`。仅本机运行两小时。访问 /tools/image-compress，选择两张测试图，调整裁剪、执行、切到格式转换、打包。文本去重后回填、撤销、比较。JSON 格式化后再压缩。发票打印选两份本地样例，筛选其中一个，不改变总数。Ctrl+K 搜索 PDF 旋转并回车。隔离模式阻断 CDN，第三方 ZIP、真实打印、依赖外部字体的显示需另验。
- 上线前补足网络、容量和实际角色验证，更新静态资源版本防旧缓存，确认备份回退与发布授权。按提交逆序回退，等待临时结果失效。未更改生产、数据库结构或新增依赖。代码分批记录为 e565c5a、15a8c3b、b2dab8b、8d049c2，回归修复 e73eb24，本机预览 bab3862。最终搜索提交通过 `git log -1 --format=%H -- docs/toolkit-v2.1/17-phase04.md` 定位。

## 05 搜索 · 全部 29 项注册工具

[逐项迁移矩阵](18-upgrade-matrix.md) 记录所有入口和约束。浏览器验证开发工具分类、rotate PDF、图片裁剪、文本对比、URL 解码、zip extractor 和 PDF 旋转。回车直达旋转，再次搜索可直接展开裁剪，已固定的图片压缩仍使用原路径。搜索不触发计费或外部请求。

热态中位数由 59.2 ms（首轮 138.9） 至 57.1 ms（首轮 275.1）。[search1440](../ui-redesign/toolkit-phase04/search1440.png) · [search390](../ui-redesign/toolkit-phase04/search390.png)

## 停工交接复核

在原隔离副本同步 Phase 04 代码后重跑上面的 pytest 和 mocked.py。63 项及 34 个子测试通过（14.12 秒），冒烟 140/140。git diff --check 9d74e75 HEAD 通过。本轮未重跑浏览器场景、全库测试、独立 Gallery 的 lint、类型检查、构建或联网依赖审计。Flask/Jinja 变更由启动、模板渲染与接口回归覆盖。正式部署版本未核验。恢复入口见 [Phase 04 交接](19-phase04-handover.md)。
