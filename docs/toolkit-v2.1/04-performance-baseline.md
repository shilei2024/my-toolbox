# 性能基线与测试记录

[总览](00-progress.md) · [工具清单](01-tool-inventory.md) · [缺陷样本](03-feature-gap-analysis.md) · [架构](05-architecture-audit.md)

2026-12-24，快照 `d8ffa29`。时间均为毫秒，体积按字节或二进制单位。以下是本机小样本观察，不能据此承诺线上延迟、并发容量、节省比例或 p95。原始测量按场景列出，不合并冷、热和模拟数据。

## 先判断慢在哪里

| 层次 | 主要证据 | 可以下的结论 |
| --- | --- | --- |
| 页面与网络 | 汇率预热后，桌面两次热访问 JSON 控件就绪 88.9、92.7，弱网模拟 598.1，同次弱网工具页应用段 4.58 | 该弱网样本的时间大部分在应用处理之外。当前是整页切换 |
| 前端计算 | 100 个不同 PDF 本地入队 239.1，1 个 61 ms 长任务，0 个 POST | 本地处理能减少上传，仍需检查大批量 DOM 和解压，尚不能说持续卡顿 |
| 后端计算 | 100 页水印应用段 1347.41，覆盖层生成累计 945.0，SQL 0.143 | 优先比较同尺寸覆盖层重用，验证内容和产物体积 |
| 文件传输 | 约 10.14 MiB PNG 上传事件 112.6–129.3，XHR 总计 593.0–673.9 | 样本上传结束后仍有明显处理等待，随机 PNG 没有缩小 |
| 外部依赖与排队 | 一次冷汇率处理 2418.05，与随后 JSON 文档 TTFB 2176.1 重叠，JSON 应用段仅 28.28 | 单请求槽下慢请求会影响下一页。并发生产环境是否同样排队未验证 |
| 数据库 | 访客首页、JSON 页均 2 条 SQL。压缩、旋转等小样本写入通常 4 条 | 本机 SQLite 游标时间很小，不能推断生产 PostgreSQL、连接等待或提交成本 |

## 环境、隔离与计时方法

- Windows，Python 3.12.16，Flask 3.0.3，Werkzeug 3.1.8，Flask-Limiter 3.8.0，pypdf 4.3.1，Pillow 10.4.0，pdf2docx 0.5.13，ReportLab 4.4.2，openpyxl 3.1.5。Node 24.12，HeadlessChrome 145.0.7632.77，通过 DevTools Protocol 管道驱动。
- 只导出已跟踪的主站文件与测试到临时目录。清除继承的应用变量，禁用 dotenv，导入前设置内存 SQLite、临时随机凭据和 VERCEL=1。上传、实例与测试报告均在副本内。实际启动 Flask 应用，Werkzeug 仅回环、单线程，浏览器用全新临时资料。未连接业务库，未请求 AI、支付或真实 OCR。第一轮首页自动调用公开汇率接口，未传用户资料。对照组预置合成缓存并拒绝 Requests 出站。
- 浏览器阻断 HTTPS 外部资源。首页不引 Bootstrap，工具页引用的 jsDelivr CSS、图标、JS 没有成功加载。结果用于比较主站链路，不作完整样式、功能或 CDN 可用性验收。模拟 390 宽时 JSON 文档 scrollWidth 422，缺 CSS 使成因不明，正常样式下是否溢出未验证。
- `init` 从 Python 脚本开头至服务绑定，包括依赖导入、建内存表、初始化、挂载与探针，不含进程创建、网络、容器拉起。三次为 4876.28、4482.79、4594.16。未测真实服务冷启动或重启生产。
- 时间源为浏览器 Navigation Timing、Paint Timing、PerformanceObserver、XHR 和 CDP。应用段由临时 WSGI 入口至 Flask after_request，含请求读取、CSRF、模板、业务和部分数据库操作，不含完整网络和发送。SQLAlchemy before/after_cursor_execute 记录发往驱动的语句次数和累计时间，未收集 SQL 内容。Flask 测试客户端耗时含构造 multipart 等开销，后续下载单独验证。
- 全部样本为合成数据。桌面 1440×900，移动 390×844，DPR 1。弱网使用 CDP 配置延迟 150 ms、下行 200,000 B/s、上行 94,000 B/s，清浏览器缓存、保留已热服务端，无 CPU 降速。该组本机 TTFB 仍低于所设延迟，不能当作真实移动 RTT 或真机体验。

## 1–5、16 首页、点击、冷暖与移动

每轮依次访问首页、点击 JSON 工具卡片，热测沿用进程和浏览器。页面 load 后约 240 ms 采样并进入下一步。首反馈用**目标文档 FCP** 近似，未测按下态。就绪取 DOMContentLoaded 后首个动画帧，确认输入框可用且格式化按钮已绑定，属于控件代理值。点击时刻由旧页面 timeOrigin + now 记录，换算到新文档时间轴。DCL 为 DOMContentLoaded 结束。

| 场景 | 首页 TTFB / FCP / DCL / load | JSON 文档 TTFB / load | 点击→FCP / 就绪 |
| --- | --- | --- | --- |
| 首轮桌面冷，汇率无预热 | 151.0 / 336 / 452.3 / 452.6 | 2176.1 / 2303.3 | 2282.4 / 2312.1 |
| 同进程热 1 | 8.2 / 56 / 51.5 / 51.8 | 7.6 / 63.2 | 56.5 / 62.1 |
| 同进程热 2 | 8.3 / 44 / 43.7 / 46.1 | 8.2 / 61.0 | 48.4 / 57.6 |
| 同进程移动弱网 | 8.9 / 608 / 875.5 / 875.6 | 10.5 / 590.9 | 552.3 / 607.2 |
| 对照桌面冷，预置汇率 | 150.5 / 284 / 286.6 / 287.9 | 33.6 / 114.8 | 116.7 / 118.0 |
| 对照热 1 | 15.7 / 72 / 74.5 / 79.4 | 14.3 / 95.1 | 72.5 / 88.9 |
| 对照热 2 | 8.1 / 48 / 49.4 / 52.9 | 9.6 / 93.4 | 76.6 / 92.7 |
| 对照移动弱网 | 12.1 / 600 / 898.1 / 899.1 | 8.2 / 588.5 | 552.8 / 598.1 |

- 8 次卡片点击均加载新 Document。控件测量后用 `{"a":1}` 点击格式化，两次至可读结果 16.4、15.5，均得到实际缩进文本。未用首页 load 代表汇率已返回。
- 另一次新进程直接打开 JSON 页，无首页先行，TTFB 138.2、FCP 256、load 261.1、控件就绪 262.3。首轮冷首页长任务 81、70，对照冷首页 94。没有调用栈证据可把它们归给某个库。
- 额外浏览器 GET 于取消网络限速后保留 390 视口，SQL、Markdown、PDF 合并、发票页面 load 分别为 62.6、64.0、88.7、77.7。仅初态，报销访客跳至登录，未计作报销可操作时间。

## 6–7 脚本与首屏依赖

隔离渲染后对 script src 去查询串，按本地文件原始字节加总，内联按 UTF-8 计算。HTML 已包含内联脚本，不要再次叠加。未计 HTTPS 资源、浏览器缓存、压缩与协议开销。

| 页面 | 同源引用 JS / B | 内联 JS / B | HTML / B |
| --- | ---: | ---: | ---: |
| 首页 | 17,518 | 947 | 未记录 |
| JSON 格式化 | 20,053 | 2,078 | 29,935 |
| PDF 合并 | 28,586 | 947 | 34,988 |
| 图片压缩 | 28,209 | 947 | 32,313 |
| FCST，管理员 | 36,901 | 947 | 38,891 |
| 发票 | 18,257 | 48,516 | 80,729 |
| 报销，管理员 | 18,257 | 54,378 | 121,260 |

[base.html](../../templates/base.html) 在非首页引用 Bootstrap 5.3.3、Bootstrap Icons 1.11.3。样式在 head，bundle 为页面末同步脚本，存在依赖加载等待路径，实际 CDN 体积和阻塞时长未验证。访客 26 页的本地引用 JS 为 18,257–28,894 B。发票首次 ZIP 操作额外载入本地 JSZip 97,642 B，初始页未加载，pdf-lib 按需请求，未实测打印。发票与报销内联脚本体积值得拆分评估，未证明是首屏主因。

## 8–9、13–14 接口、重复请求、数据库和外部依赖

- 每组 4 次首页均各有一次 `GET /api/exchange-rate`，重复访问仍请求主站。首组应用段 2418.052、1.026、0.895、1.436，均返回 200。对照 1.936、1.252、1.430、1.032。缓存命中不等于再次请求外部。[前端](../../static/js/workspace.js) 每 300 秒及手动切换时刷新，[后端](../../shared/exchange_rates.py) 每进程缓存 600 秒，Requests 超时参数 5 秒，可回退旧值。本轮未单独测上游 DNS、TLS、接口时长或 5 分钟定时触发。
- 首轮 JSON 文档应用段 28.276，首字节却需 2176.1。单线程服务器先处理汇率、后响应页面，存在等待重叠。预置缓存对照 JSON 文档应用段 29.786、首字节 33.6。两轮并非严格随机实验，不能将全部差额外推到生产。
- 首轮首页 2 条 SQL 累计 0.249，JSON 页 2 条 0.210，格式化 POST 4 条 0.228，应用段 5.520。各次 JSON、SQL、Markdown、PDF 合并与发票初态观察窗口内无处理 POST。JSON 另测四次手动点击各触发独立请求，第 4 次发生登录跳转，详见 03。未验证所有输入事件或长期轮询。
- 合成 FCST 两份 XLSX 各有 E2 同一料号、J1 月份 202601、J2 数量 2，结果 4。POST 40.87，SQL 6 条共 0.410。报销同一 152 B PNG 初次上传 23.09，SQL 10 条共 0.815，重复上传 5.36，SQL 4 条共 0.112，返回 duplicate。两者为隔离管理员。未发起 OCR。
- 测试客户端小请求各一次，JSON 5.65、时间戳 3.36、文本 Base64 2.82、URL 2.80、3 个 UUID 2.83、文本哈希 4.11、正则 230 次匹配 5.47、两句 SQL 8.39、文本去重 3.79、单位 3.33、颜色 2.87、CSV 转 JSON 3.74、二维码 12.15。包括返回 200 但内容不正确的边界案例。Markdown 同一 `# demo` 独立首调 59.00、次调 5.52。

## 10–12、15 文件、长任务与内存

### 服务端文件处理

ReportLab Canvas 开启 invariant，同页尺寸，每页仅在 (60,720) 写 page 与页号。30 页 14,213 B。每次发送同一原始文档，AJAX Accept 为 application/json。计时至响应对象返回，后续同会话下载并回读页数，不含用户选择文件时间。

| 操作 | 客户端逐次 ms | 中位数 | 输出 |
| --- | --- | ---: | --- |
| 30+30 页合并 | 31.78 / 31.30 / 31.07 | 31.30 | 60 页，26,991 B |
| 30 页旋转 90° | 18.66 / 20.05 / 18.64 | 18.66 | 30 页，13,634 B |
| 30 页文字水印 TEST | 516.64 / 377.01 / 466.60 | 466.60 | 30 页，517,767 B，约 36.4 倍 |
| 30 页标准压缩 | 18.55 / 17.93 / 17.86 | 17.93 | 30 页，12,385 B |
| 2 页 PDF 转 Word | 940.85 / 54.08 | 分开看首、次调用 | 两次 36,767 B，未验证复杂版式 |
| DOCX 转 PDF | 224.22 | 单次 | 36,716 B→17,893 B，表格缺失 |
| 两张 64×64 PNG 转 PDF | 119.07 | 单次 | 2 页，2,734 B |

另起进程用只计时的包装器包住原 [render_watermark_page](../../tools/pdf_watermark/__init__.py)，不替换绘制逻辑。按下表顺序各运行一次。

| 页数 | 输入→输出 B | POST ms | 覆盖层绘制次数 / 累计 ms |
| ---: | ---: | ---: | ---: |
| 1，首次 | 1,408→17,668 | 167.13 | 1 / 154.1 |
| 10 | 5,370→172,795 | 132.44 | 10 / 91.9 |
| 30 | 14,213→517,767 | 415.28 | 30 / 303.4 |
| 100 | 45,485→1,725,340 | 1348.34 | 100 / 945.0 |

100 页中约 70% 的请求时间落在水印覆盖层生成函数内。每页还会重新读取覆盖层并合并。优先验证同一次请求内复用相同尺寸和参数的覆盖层，另测字体资源去重。未验证复用的收益或是否能减少输出体积。PDF 转 Word 有按需导入及文件读写，首次与第二次的差异不能全归因于某一依赖。

### 浏览器文件路径

| 样本 | 浏览器测量 | 内存与结果 |
| --- | --- | --- |
| 2304×1536 RGB，Python Random(42) 生成随机字节，PNG 10,631,160 B | 真实表单选文件后，用同一 FormData 和 CSRF 发 XHR 取上传事件。两轮 send→upload.load 为 129.3、112.6，send→响应完成 593.0、673.9。应用段含读请求 573.42、666.14 | 两轮 V8 已用堆分别为 4470→4514、4796→4833 KiB。请求期间未观测到 ≥50 ms 长任务。均 200，输出 10,631,174 B |
| 100 个内容相同但名称不同的 30 页 PDF，ZIP 182,122 B | 从点击处理到队列结束约 197.1，0 POST，未观测到长任务 | 去重后 1 份，V8 堆 3140→4458 KiB |
| 100 个内容不同的 30 页 PDF，ZIP 234,515 B | 约 239.1，0 POST，1 个 61 ms 长任务 | 100 份，V8 堆 1262→2347 KiB，页面 2038 个 DOM 节点 |
| 兼容服务器分析，1 个 ZIP 含 1 份 PDF | 新地址 9.78，旧地址 5.55，均为测试客户端单次调用 | 各返回 200。与本地队列样本规模不同，不能直接比较 |

XHR 仅为上传观察点，页面原生采用 fetch。upload.load 是浏览器发送事件，不能精确分割服务器收包与计算，二者不能相加。图片堆取样从选文件前至响应后，不含完整结果渲染。ZIP 经实际文件控件、点击、约 5 ms 轮询 busy，结束后再观察 200 ms。堆为 Runtime.getHeapUsage 的 usedSize，未强制 GC，不含完整 Blob、原生解码、GPU 或进程峰值。ZIP 是小型可压缩文件，不能代替扫描票据压力测试。

## 项目测试与复测方法

| 组别 | 原始结果 | 对照及判读 |
| --- | --- | --- |
| [run_tests.py](../../tests/run_tests.py) | 138/140，离线限制使汇率双向检查失败 | 仅对公开汇率 GET 返回固定成功样本后 140/140。模拟不能证明外部长期可用 |
| 目录、页面、配额、安全、外链等 42 项 | 首次 37/42。工具页先导入应用导致 runtime_settings 的测试管理员配置未生效，5 项登录 401 | 将 runtime_settings 放在首位后 41/42。单独运行该文件 4/5，剩余为专有工具授权用例 |
| 专有工具登录追踪 | 该用例同一客户端 6 次登录依次 302、302、302、302、302、429，末次未建立预期会话 | [登录限流](../../auth/routes.py) 每分钟 5 次。仅测试进程关闭 limiter 后该用例通过。保留原失败，建议改测试时钟或隔离客户端，不能放宽生产策略 |
| 报销管理、模拟 OCR、票据留存 | 39/39，0 跳过 | 测试文件为 test_reimbursement_manager、test_reimbursement_ocr、test_invoice_retention |
| [旧 ZIP 独立脚本](../../tests/test_zip_extractor.py) | 直接执行时建内存表缺少 customers 模型元数据，未进入断言 | 在临时进程先导入 customer_projects.models 后 A–H 八组通过。独立脚本的 main 不由 unittest 自动执行，且挂载的是旧蓝图 |

复测必须使用无凭据的临时副本。以下 PowerShell 在仓库根目录创建新目录，使用本机已有依赖，不复制 .env、instance 或 uploads。初始化器先丢弃业务环境变量并阻断出站连接。按原始组运行，汇率失败与登录限流可按上表判读。代码片段只用于测试，禁止在运行中的业务目录直接导入 app。

```powershell
$py = (Resolve-Path .venv/Scripts/python.exe).Path
$sample = (New-Item -ItemType Directory -Path (Join-Path $env:TEMP ([guid]::NewGuid().ToString())) -ErrorAction Stop).FullName
git archive -o "$sample/source.zip" d8ffa29 app.py config.py extensions.py models.py tools_config.yaml tools templates static auth customer_projects utils shared tests admin
& $py -m zipfile -e "$sample/source.zip" $sample
Push-Location -LiteralPath $sample -ErrorAction Stop
try {
@'
import os, sys, secrets
keep = "PATH SYSTEMROOT WINDIR TEMP TMP USERPROFILE LOCALAPPDATA COMSPEC APPDATA SYSTEMDRIVE PYTHONUTF8".split()
for k in list(os.environ):
    if k.upper() not in keep:
        del os.environ[k]
os.environ.update(DATABASE_URL="sqlite:///:memory:", VERCEL="1",
                  SECRET_KEY=secrets.token_hex(32), ADMIN_PASSWORD=secrets.token_hex(24))
def offline(event, args):
    if event == "socket.connect":
        raise RuntimeError("offline")
sys.addaudithook(offline)
import dotenv
dotenv.load_dotenv = lambda *a, **kw: False
'@ | Set-Content isolated.py -Encoding ascii
& $py -X utf8 -c "import isolated,runpy; runpy.run_path('tests/run_tests.py',run_name='__main__')"
& $py -X utf8 -c "import isolated,unittest; unittest.main(module=None)" tests.test_runtime_settings tests.test_tool_pages tests.test_workspace_ui tests.test_pdf_limits tests.test_tool_registry_sync tests.test_tools_external_url tests.test_user_custom_limits tests.test_zip_extractor tests.test_gallery_external_redirects tests.test_phase_a_security
& $py -X utf8 -c "import isolated,unittest; unittest.main(module=None)" tests.test_reimbursement_manager tests.test_reimbursement_ocr tests.test_invoice_retention
} finally {
    Pop-Location
}
```

浏览器对照按上文条件从同类隔离副本另起仅回环的测试进程，给汇率模块预置固定缓存，避免外部波动。流程为冷首页→点击 JSON→两轮热测→清缓存与弱网→文件页，分开采集文档时间、请求、长任务及堆快照。原始探针、日志和浏览器资料未纳入仓库。首次浏览器环境无法启动图形子进程，重试使用隔离无头浏览器成功。

**未验证**：真实网络/CDN、线上外部服务与多进程排队、PostgreSQL 执行计划和锁、Redis、COS、真实 OCR、AI、计费、全站并发、物理手机、内存峰值、长时间操作泄漏、完整布局和无障碍、生产首屏 Web Vitals、全量 CI。后续用同一基线各采集至少 20 次冷暖样本，再讨论分位数与门槛。
