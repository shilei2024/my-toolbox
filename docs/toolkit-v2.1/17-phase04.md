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
