# 性能计划与 PDF 隔离对照实验

[Phase 01 原始基线](04-performance-baseline.md) · [执行边界](10-shared-runtime-design.md) · [逐工具矩阵](12-feature-upgrade-matrix.md) · [路线图](13-implementation-roadmap.md)

**最有证据的优化是同一份 PDF 中复用已解析的水印页。** 本轮仅在内存里执行算法对照。30 页同尺寸样本的核心处理中位数从 494.74 ms 降至约 52.76 ms，输出从 517,767 B 降到 38,541 B。三组样本的末轮渲染与对照一致。实际网页、接口、额度、临时写入和生产吞吐量均未由该实验测量。

## 1. 分清现状与目标

| 原始观察 | 设计措施 | 下轮验收指标 |
| --- | --- | --- |
| 首页同源 JS 17,518 B，内联 947 B。JSON 页同源 20,053 B，PDF 合并 28,586 B | 保留 Jinja 路由分包，工作台仅加载当前工具。首屏不引入 PDF、Office、图片编解码、JSZip 或 WASM | 试点首页新增重型依赖请求 0，同源与内联 JS 分开对照。变动超过 5% 需说明和复审 |
| 8 次首页点击均为新文档。热 JSON 控件 57.6–92.7 ms，模拟弱网 598.1–607.2 ms | 只增强工作台内兼容动作切换。保留外部直达与独立页面 | 旋转→水印中间新 Document 0。普通任务新增必需操作 0。分别测点击到反馈、到控件、到实际可执行 |
| 单线程首个汇率请求应用段 2418.05 ms，与 JSON 文档 TTFB 2176.1 ms 重叠 | 非关键请求延后至主交互可用。相同币种和方向的在途读取合并，短期公开值优先返回并标注时间。冷缓存不让多个请求重复刷新 | 限定同进程同键一次在途上游查询。模拟慢源、超时、旧值、手动刷新、切换方向并观测导航排队 |
| 实测 30 页旋转 18.66 ms，水印 466.60 ms，标准压缩 17.93 ms，合并两份 30 页 31.30 ms | 优先优化水印和文件往返。旋转不加异步队列。按输入版本复用文件元信息 | 先复测单步，再测全链路。两步文件上送 2→1，必需中间下载 1→0，处理提交仍为 2 |
| 服务初始化 4483–4876 ms。两页 PDF 转 Word 940.85 / 54.08 ms | 分解导入、初始化、文档解析及落盘。继续按需导入，评估在已有工作进程内按需复用安全的只读资源 | 冷进程、首调用、热调用分报。不把昂贵预热转移到首页，未证明收益前不常驻新进程 |
| 随机 PNG 上传事件 112.6–129.3 ms，XHR 593.0–673.9 ms，结果增加 14 B | 先判断质量与尺寸目标。比较原图和产物，避免重复上传及反复有损编码 | 对照片、透明图、动图、噪声图分别测上行、解码、编码、字节、帧数及峰值，增大不得标成节省 |
| 100 个不同 PDF 本地提取 239.1 ms，有 61 ms 长任务、2038 个 DOM 节点、0 POST | 先分批发布列表，按可见区域准备预览。再对比 Worker 的解压、摘要及消息传输 | 维持 100 项、顺序、去重、0 上传。分离脚本、布局及长任务。若主线程和峰值均无改善则不引入 Worker |
| 首页、JSON 页各 2 条 SQL。报销附件首传 10 条，重复 4 条 | 优先测登录态逐卡剩余次数及授权查询。按请求一次读所需记录，复用用户限额算法。报销原件与统计分开分析 | 访客相同情景不增加查询，登录用户查询量不随卡片数线性增长。受控 PostgreSQL 测执行计划、锁、连接等待和事务耗时后才谈索引 |

表内时延取自 [04](04-performance-baseline.md)，首次浏览器对照阻断了 HTTPS 外部资源。弱网模拟的实际 TTFB 低于配置延迟。结果不用于推断生产用户频次、CDN 阻塞、物理手机速度或数据库容量。

## 2. Phase 02 新实验

**问题**：只减少绘制次数是否也能降低输出体积？对比 [现有逐页循环](../../tools/pdf_watermark/__init__.py)的三种处理路径。A 每页绘制并解析。B 同尺寸及方向只绘制一次，逐页重新解析字节。C 每个键只绘制并解析一次，复用只读覆盖页。三个版本都为每页单独合并并写出。缓存仅活在一次调用内，所有水印参数在该次调用中固定。

| 样本 / 每组次数 | A 时间 / 输出 B | B 时间 / 输出 B | C 时间 / 输出 B | C 相对 A 中位耗时下降 |
| --- | --- | --- | --- | ---: |
| 同尺寸 30 页，输入 14,213 B，10 次 | 494.74 / 517,767 | 141.30 / 517,767 | 52.755 / 38,541 | 89.3% |
| 同尺寸 100 页，输入 45,485 B，5 次 | 1251.75 / 1,725,340 | 327.50 / 1,725,340 | 98.02 / 89,165 | 92.2% |
| 三种尺寸与两种方向交错，12 页中文，输入 5,607 B，5 次 | 147.01 / 228,175 | 90.62 / 228,175 | 79.24 / 118,499 | 46.1% |

时间为核心循环含源 PDF 解析及序列化的中位数，单位 ms。以 30 页为例，绘制/覆盖页解析次数分别为 30/30、1/30、1/1。C 相对 A 输出减少约 92.6%。100 页的 C 为 1/1，混合 12 页为 6/6。B 的文件体积与 A 一致，说明本样本仅复用字节未消除重复资源。不同页尺寸越多，可复用机会越少。C 的产物仍大于输入。

**验真与限制**。同一虚拟环境使用 Python 3.12、pypdf 4.3.1、ReportLab 4.4.2、PyMuPDF，选中字体 msyh。各组每个模式预热一次，轮换执行顺序，计时前回收垃圾。每组最后一次输出做页数、逐页默认分辨率渲染像素与水印文字提取校验。B、C 对 A 分别通过 30/30、100/100、12/12 页。混合样本三种尺寸均包含 90° 旋转页。样本相同只能说明和旧输出相符，不能证明原有水印位置正确。未测 Linux 字体、扫描件、不同裁切框、透明图层、表单注释、超大文档、并发内存或数字签名。不能以本表的中位数替换 04 的 HTTP 测量。

### 核心耗时记录（ms，按采样顺序）

| 样本 | A | B | C |
| --- | --- | --- | --- |
| 30 | 548.93, 522.64, 505.96, 544.71, 483.52, 433.40, 423.96, 524.16, 457.03, 364.34 | 160.08, 160.83, 157.07, 162.01, 160.52, 115.38, 123.21, 122.54, 125.53, 102.10 | 57.15, 56.27, 56.03, 56.75, 61.31, 47.87, 41.88, 49.48, 43.57, 35.68 |
| 100 | 1231.25, 1274.47, 1245.92, 1251.75, 1288.38 | 380.63, 315.95, 327.50, 326.66, 372.35 | 106.86, 98.02, 91.40, 91.99, 100.35 |
| 12 | 147.01, 144.41, 150.00, 147.36, 146.31 | 91.06, 90.62, 91.88, 90.45, 90.34 | 80.42, 81.65, 79.24, 78.33, 74.90 |

建议先采用 C 做可关闭的实验。读取的覆盖页在当前库版本下必须保持只读，不跨请求、不跨租户。若存在共享对象被修改、页框不兼容或内存预算超出，逐页回退 A。限制不同键的缓存数量，键要覆盖实际页面几何、方向与影响输出的全部参数。B 可作为兼容性对照，不能承诺减少产物体积。

## 3. 加载、缓存与响应规则

1. 沿用 `static_url` 版本和路由级脚本。只在明确切换目标时加载动作模块，同模块复用在途加载 Promise，失败可重试。发票首次 ZIP 操作再引入约 97,642 B 的 JSZip，打印依赖仍按需。大体积页内脚本可先分离为可缓存的版本化静态模块，保留模板数据边界。
2. 首页默认不预载处理器。后续仅评估聚焦、悬停或用户主动固定后的静态资源预取，限一个小而公开的模块，弱网、节流或数据节省模式关闭。禁止预取处理 POST、文件、用户余额、AI 任务、私有页面及可能写入的报销 bootstrap。
3. 公共静态资源只有内容版本可变更、回滚可还原、且不含个人字段时才允许长缓存。身份、CSRF、目录权限、私有结果、文件、预览和任务响应使用 private, no-store，按需 Vary Cookie。匿名也有会话与额度。代理与 Service Worker 同样不得复用敏感响应。
4. 在途读取只在同一主体、同一用途和参数下去重。公开汇率独立按币种和方向处理，保留更新时间、刷新与陈旧提示。写请求按用户操作键防重，明确重算使用新键。上传、OCR、确认和下载是不同动作，不能按文件名合并。
5. 文件切换优先复用不可变文件引用与已验证元信息。不同输入版本重新验证，禁止长期跨请求持有 reader。仅在同一次处理内复用解析对象，不承诺两个独立请求共享同一个解析器。
6. 先测主线程长任务、列表渲染、解码和内存。Worker 只接适合转移的有界工作。同步服务连续出现接近网关超时、处理槽饱和或取消不可控时，再评估经批准的异步任务。任务 ID、终态、幂等和补偿必须可恢复。

## 4. 后续验收协议

- 同主机、同依赖、同样本、相同身份和配置做成对 A/B。参照 04 的隔离方法，用新的无凭据测试实例，外部服务固定模拟成功、慢源及失败。分别运行冷进程、热进程、冷资源与热资源。每场景至少 20 次报告中位数及原始值，拟作发布判断的 p95 至少 100 次并给失败率。合成账号不得绕过待测的用量逻辑。
- 测量点击→首次可见反馈、点击→首个可完成动作、文件上行字节数、传输耗时、排队、解析、算法、写入、用量提交、结果可取和下载完成。局部切换没有新文档 FCP，用用户计时标记和控件可操作断言。对照顺序交替，单报冷缓存汇率。未知耗时保留等待状态。
- **建议试点门槛，尚未达成验收**：同尺寸 30/100 页各自核心中位数较同期 A 至少下降 40%，体积不增加。混合样本不退化超过 10%。逐页内容、顺序、方向、渲染与授权用量全部通过。单步页面热就绪中位数不比同期基线慢超过 10% 或 20 ms 中较宽者。增强模式首次反馈目标 100 ms 以内，新增阻塞须查明原因。
- 桌面 1440×900 与手机 390×844 双主题，另测 320、768、200% 文字、慢网、低内存真机、重复 20 轮更换文件和取消。跟踪浏览器堆、原生进程内存、Blob 释放、服务端 RSS 与临时文件占用。到期后残留可访问文件数为 0，拒绝跨账号读取，出现持续增长则暂停扩展。
- 监测只留动作 ID、输入量区间、耗时、状态码、是否重试、计次结果和匿名关联号。不采集文件名、参数正文、账号凭据或原件。试点不以性能理由放宽任何权限或正确性门槛。

<details>
<summary>复现实验的只读脚本（PowerShell，仓库根目录，使用已有虚拟环境）</summary>

脚本从 `d8ffa29` 对应文件中仅提取字体与水印函数，使用合成文档和内存流，不导入 Flask 应用、不读 .env、不创建业务表或写入产物。只在已审阅的对应源码版本执行。打印顺序为样本页数与大小，然后每种模式的编号、产物字节、绘制与解析次数、样本耗时、中位数、像素匹配页数和文字匹配页数。缺少字体或库时先记录环境差异，不将差异当成性能退化。

```powershell
@'
import ast, io, time, gc, statistics as st
from pathlib import Path
from pypdf import PdfReader, PdfWriter
from reportlab.lib.colors import Color
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas
import fitz
path=Path("tools/pdf_watermark/__init__.py")
tree=ast.parse(path.read_text(encoding='utf8'))
import logging
log=logging.getLogger('test')
ns=dict(globals(), __file__=str(path),logger=log)
tree.body=[a for a in tree.body if (isinstance(a,(ast.Assign,ast.AnnAssign)) and ast.unparse(a).startswith('_FONT_')) or (isinstance(a,ast.FunctionDef) and a.name in ['_resolve_font','_hex_to_rgb','render_watermark_page']) or (isinstance(a,ast.Assign) and ast.unparse(a).startswith('_FALLBACK_FONT'))]
exec(compile(tree,'wm','exec'),ns)
print('font',ns['_resolve_font']())
def fixture(n,mixed):
 b=io.BytesIO();p=canvas.Canvas(b,invariant=1)
 for j in range(n):
  if mixed:p.setPageSize([(600,800),(800,600),(420,595)][j%3])
  p.drawString(60,320 if mixed else 720,'page '+str(j+1));p.showPage()
 p.save()
 if not mixed:return b.getvalue()
 w=PdfWriter();r=PdfReader(io.BytesIO(b.getvalue()))
 for j,pg in enumerate(r.pages):
  if j%2:pg.rotate(90)
  w.add_page(pg)
 out=io.BytesIO();w.write(out);return out.getvalue()
def process(data,text,mode):
 r=PdfReader(io.BytesIO(data)); w=PdfWriter(); cache={};draw=reads=0
 for p in r.pages:
  t=(float(p.mediabox.width),float(p.mediabox.height),p.rotation)
  if mode==0 or t not in cache:
   raw=ns['render_watermark_page'](text,t[0],t[1]);draw+=1
   if mode==2:cache[t]=PdfReader(io.BytesIO(raw)).pages[0];reads+=1
   else:cache[t]=raw
  if mode==2: layer=cache[t]
  else:layer=PdfReader(io.BytesIO(cache[t])).pages[0];reads+=1
  p.merge_page(layer,over=True,expand=False); w.add_page(p)
 b=io.BytesIO();w.write(b);return b.getvalue(),draw,reads
for n,mixed,text,count in [(30,False,'TEST',10),(100,False,'TEST',5),(12,True,'内部审阅',5)]:
 data=fixture(n,mixed)
 print(n,len(data),mixed,count)
 times=[[],[],[]];products={}
 for turn in range(-1,count):
  for m in [(turn+i)%3 for i in range(3)]:
   gc.collect();start=time.perf_counter();prod=process(data,text,m);dt=1000*(time.perf_counter()-start)
   if turn>=0:times[m].append(round(dt,2))
   products[m]=prod
 docs=[fitz.open(stream=products[m][0],filetype='pdf') for m in range(3)]
 for m in range(3):
  d=docs[m];assert len(d)==n
  same=sum(d[j].get_pixmap().samples==docs[0][j].get_pixmap().samples for j in range(n))
  print(m,len(products[m][0]),products[m][1:],times[m],'median',st.median(times[m]),'pixels',same,'text',sum(text in pg.get_text().replace(" ","").replace("\n","") for pg in d))
 for d in docs:d.close()
'@ | .venv/Scripts/python.exe -B -X utf8 -
```

</details>
