"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BillingSummary } from "@/lib/billing-types";
import type { GenerationMediaType, GenerationMode, GenerationPage, GenerationView, GenerationVisibility, GenerationWorkflow } from "@/lib/generation-types";

type LoadState = "loading" | "ready" | "error";
const terminal = new Set(["completed", "failed", "cancelled"]);
const RECENT_LIMIT = 8;
interface SessionView { readonly role: "guest" | "user" | "admin" }

export function GenerationWorkbench() {
  const [workflows, setWorkflows] = useState<readonly GenerationWorkflow[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [recent, setRecent] = useState<readonly GenerationView[]>([]);
  const [recentState, setRecentState] = useState<LoadState>("loading");
  const [previewUrls, setPreviewUrls] = useState<Readonly<Record<string, string>>>({});
  const [selected, setSelected] = useState("");
  const [mode, setMode] = useState<GenerationMode>("api");
  const [mediaType, setMediaType] = useState<GenerationMediaType>("image");
  const [inputImages, setInputImages] = useState<readonly { readonly name: string; readonly data: string }[]>([]);
  const [prompt, setPrompt] = useState("");
  const [negativePrompt, setNegativePrompt] = useState("");
  const [size, setSize] = useState("1024x1024");
  const [aspect, setAspect] = useState("16:9");
  const [resolution, setResolution] = useState("720p");
  const [count, setCount] = useState(1);
  const [durationSeconds, setDurationSeconds] = useState(5);
  const [visibility, setVisibility] = useState<GenerationVisibility>("public");
  const [promptVisibility, setPromptVisibility] = useState<"public" | "hidden">("public");
  const [creditTier, setCreditTier] = useState<"free" | "member">("free");
  const [generation, setGeneration] = useState<GenerationView>();
  const [billing, setBilling] = useState<BillingSummary>();
  const [session, setSession] = useState<SessionView>();
  const promptField = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const pollRef = useRef<{ readonly timer?: ReturnType<typeof setTimeout> } | undefined>(undefined);
  const creationAttemptRef = useRef<{ readonly payload: string; readonly key: string } | undefined>(undefined);
  const submittingRef = useRef(false);
  const mountedRef = useRef(false);

  const refreshRecent = useCallback(async () => {
    try {
      const body = await fetch(`/api/generations?limit=${RECENT_LIMIT}`, { cache: "no-store" }).then(readJson) as GenerationPage;
      if (Array.isArray(body.items)) {
        if (mountedRef.current) {
          setRecent(body.items);
          setRecentState("ready");
        }
      }
    } catch {
      if (mountedRef.current) setRecentState("error");
    }
  }, []);

  const refreshBilling = useCallback(async () => {
    try {
      const response = await fetch("/api/billing/summary", { cache: "no-store" });
      if (!response.ok) return;
      const body = await response.json() as BillingSummary;
      if (mountedRef.current) setBilling(body);
    } catch { /* Keep the last known balance when billing is temporarily unavailable. */ }
  }, []);

  const loadPreviews = useCallback(async (slugs: readonly string[]) => {
    const entries = await Promise.all(slugs.map(async (slug) => {
      try {
        const detail = await fetch(`/api/gallery/${encodeURIComponent(slug)}`, { cache: "no-store" }).then(readJson) as { asset?: { url?: unknown } };
        return typeof detail.asset?.url === "string" ? [slug, detail.asset.url] as const : undefined;
      } catch { return undefined; }
    }));
    setPreviewUrls((current) => {
      const next = { ...current };
      for (const entry of entries) if (entry) next[entry[0]] = entry[1];
      return next;
    });
  }, []);

  const fetchComposerData = useCallback(async () => {
    const [workflowBody, sessionBody] = await Promise.all([
      fetch("/api/generation/workflows", { cache: "no-store" }).then(readJson),
      fetch("/api/me/session", { cache: "no-store" }).then(readJson).catch(() => undefined),
    ]);
    const items = (workflowBody as { items?: unknown }).items;
    if (!Array.isArray(items) || items.length === 0) throw new StudioError("暂时没有可用的创作方式。");
    const workflows = items as GenerationWorkflow[];
    const billingBody = await fetch("/api/billing/summary", { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<BillingSummary> : undefined)
      .catch(() => undefined);
    return { workflows, session: parseSession(sessionBody), billing: billingBody };
  }, []);

  const selectWorkflow = useCallback((item: GenerationWorkflow) => {
    setSelected(item.slug);
    if (item.mediaType === "video") {
      const aspectKey = nearestAspect(item.defaults.width, item.defaults.height);
      const alignedHeight = alignTo32(item.defaults.height);
      const resolutions = item.defaults.videoResolutions ?? VIDEO_RESOLUTIONS;
      const resolutionKey = resolutions.some((entry) => entry.height === alignedHeight) ? String(resolutions.find((entry) => entry.height === alignedHeight)?.key) : resolutions[0]?.key ?? "720p";
      setAspect(aspectKey);
      setResolution(resolutionKey);
      setSize(videoSizeFor(aspectKey, resolutionHeight(resolutionKey, resolutions)));
    } else {
      setSize(initialSize(item));
    }
    setCount(initialCount(item));
    setMediaType(item.mediaType ?? "image");
    setDurationSeconds(item.defaults.durationSeconds ?? item.durations?.[0] ?? 5);
    setVisibility(item.defaults.visibility ?? "public");
    setPromptVisibility(item.defaults.promptVisibility ?? "public");
  }, []);

  const applyComposerData = useCallback((data: Awaited<ReturnType<typeof fetchComposerData>>) => {
    setWorkflows(data.workflows);
    const initial = data.workflows.find((item) => (item.mediaType ?? "image") === "image" && item.mode === "api") ?? data.workflows[0]!;
    setMediaType(initial.mediaType ?? "image");
    setMode(initial.mode ?? "api");
    selectWorkflow(initial);
    setSession(data.session);
    setBilling(data.billing);
  }, [selectWorkflow]);

  const switchMode = useCallback((next: GenerationMode) => {
    setMode(next);
    const first = workflows.find((item) => (item.mediaType ?? "image") === mediaType && (item.mode ?? "workflow") === next);
    if (first) selectWorkflow(first); else setSelected("");
  }, [mediaType, selectWorkflow, workflows]);

  const switchMediaType = useCallback((next: GenerationMediaType) => {
    setMediaType(next);
    const firstInMode = workflows.find((item) => (item.mediaType ?? "image") === next && (item.mode ?? "workflow") === mode);
    const firstApi = workflows.find((item) => (item.mediaType ?? "image") === next && item.mode === "api");
    const first = firstInMode ?? firstApi ?? workflows.find((item) => (item.mediaType ?? "image") === next);
    if (first) {
      setMode(first.mode ?? "workflow");
      selectWorkflow(first);
    } else setSelected("");
  }, [mode, selectWorkflow, workflows]);

  useEffect(() => {
    let active = true;
    mountedRef.current = true;
    fetchComposerData().then((data) => {
      if (!active) return;
      applyComposerData(data);
      setLoadState("ready");
    }).catch((error) => { if (active) { setLoadState("error"); setMessage(error instanceof StudioError ? error.message : "创作服务暂时不可用。"); } });
    fetch(`/api/generations?limit=${RECENT_LIMIT}`, { cache: "no-store" })
      .then(readJson)
      .then((body) => {
        const items = (body as { items?: unknown }).items;
        if (active && Array.isArray(items)) {
          setRecent(items as GenerationView[]);
          setRecentState("ready");
        }
      })
      .catch(() => { if (active) setRecentState("error"); });
    return () => { active = false; mountedRef.current = false; if (pollRef.current?.timer) clearTimeout(pollRef.current.timer); };
  }, [applyComposerData, fetchComposerData]);

  // 最近任务自动同步：只要列表里还有排队/生成中的任务，就定时刷新状态与
  // 缩略图，无需用户手动点选任务（符合大众使用习惯）。
  const hasActiveRecent = useMemo(() => recent.some((item) => !terminal.has(item.status)), [recent]);
  useEffect(() => {
    if (!hasActiveRecent) return;
    const timer = setInterval(() => { if (mountedRef.current) void refreshRecent(); }, 6000);
    return () => clearInterval(timer);
  }, [hasActiveRecent, refreshRecent]);

  function retryLoad() {
    setLoadState("loading");
    setMessage("");
    void fetchComposerData()
      .then((data) => { applyComposerData(data); setLoadState("ready"); })
      .catch((error) => { setLoadState("error"); setMessage(error instanceof StudioError ? error.message : "创作服务暂时不可用。"); });
    void refreshRecent();
  }

  const workflow = useMemo(() => workflows.find((item) => item.slug === selected && (item.mediaType ?? "image") === mediaType && (item.mode ?? "workflow") === mode), [mediaType, mode, workflows, selected]);
  const visibleWorkflows = useMemo(() => workflows.filter((item) => (item.mediaType ?? "image") === mediaType && (item.mode ?? "workflow") === mode), [mediaType, mode, workflows]);
  const maxImages = workflow?.mediaType === "video" ? workflow.defaults.modeMeta?.maxImages ?? 0 : 0;
  const balance = creditTier === "member" ? billing?.memberAccount : billing?.account;
  const tierName = creditTier === "member" ? "会员积分" : "免费积分";

  const addInputImages = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const activeMax = maxImages;
    setNotice("");
    setMessage(files.length + inputImages.length > activeMax ? `最多上传 ${activeMax} 张参考图，超出部分未添加。` : "");
    const entries: { name: string; data: string }[] = [];
    for (const file of Array.from(files).slice(0, Math.max(0, activeMax - inputImages.length))) {
      if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setMessage("参考图仅支持 PNG/JPEG/WebP。"); continue; }
      if (file.size > 3 * 1024 * 1024) { setMessage("单张参考图不能超过 3MB。"); continue; }
      try {
        const raw = await readAsDataUrl(file);
        const data = await compressImage(raw);
        entries.push({ name: file.name, data });
      } catch (error) {
        setMessage(error instanceof StudioError ? error.message : "参考图处理失败。");
      }
    }
    if (entries.length > 0) setInputImages((current) => [...current, ...entries].slice(0, activeMax));
  }, [maxImages, inputImages.length]);

  const removeInputImage = useCallback((index: number) => {
    setInputImages((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }, []);
  const estimate = workflow ? (Number(workflow.creditCost) * count).toFixed(4).replace(/\.0+$/, "") : "—";
  const loggedIn = (session !== undefined && session.role !== "guest") || billing?.account !== undefined;

  async function submit() {
    if (!workflow || submitting || prompt.trim().length === 0) return;
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true); setMessage(""); setNotice("");
    const [width, height] = size.split("x").map(Number) as [number, number];
    try {
      const parameters = workflow.mediaType === "video" ? { durationSeconds } : {};
      // 视频与图片使用同一套可见性/提示词隐私选项：公开视频经审核后进入画廊。
      const body: Record<string, unknown> = { workflowSlug: workflow.slug, prompt: prompt.trim(), negativePrompt: negativePrompt.trim(), width, height, count, visibility, promptVisibility, creditTier, parameters };
      if (maxImages > 0) {
        if (!inputImages.length || inputImages.length > maxImages) {
          setMessage(`请上传 1 至 ${maxImages} 张参考图。`);
          setSubmitting(false);
          return;
        }
        body.inputImages = inputImages.map((image) => ({ name: image.name, data: image.data }));
      }
      const payload = JSON.stringify(body);
      if (creationAttemptRef.current?.payload !== payload) creationAttemptRef.current = { payload, key: crypto.randomUUID() };
      const response = await fetch("/api/generations", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": creationAttemptRef.current.key },
        body: payload,
      });
      const created = await readJson(response) as GenerationView;
      creationAttemptRef.current = undefined;
      setGeneration(created);
      preview.current?.focus();
      void refreshRecent();
      void refreshBilling();
      schedulePoll(created.id);
    } catch (error) { setMessage(error instanceof StudioError ? error.message : "任务创建失败，请稍后重试。"); }
    finally { setSubmitting(false); submittingRef.current = false; }
  }

  function schedulePoll(id: string, nextDelayMs = 2000) {
    if (!mountedRef.current) return;
    if (pollRef.current?.timer) clearTimeout(pollRef.current.timer);
    const timer = setTimeout(async () => {
      if (!mountedRef.current) return;
      try {
        const current = await fetch(`/api/generations/${encodeURIComponent(id)}`, { cache: "no-store" }).then(readJson) as GenerationView;
        if (!mountedRef.current || pollRef.current?.timer !== timer) return;
        setGeneration(current);
        if (current.status === "completed" && current.mediaType !== "video" && current.images.length > 0) {
          void loadPreviews(current.images.map((image) => image.slug));
        }
        if (!terminal.has(current.status)) schedulePoll(id, 2000);
        else {
          void refreshRecent();
          void refreshBilling();
        }
      } catch (error) {
        if (!mountedRef.current || pollRef.current?.timer !== timer) return;
        // Transient failures must not silently stop progress updates; back off
        // and keep polling so the task can still reach its terminal state.
        setMessage(error instanceof StudioError ? error.message : "任务状态更新失败。");
        schedulePoll(id, Math.min(nextDelayMs * 2, 10_000));
      }
    }, nextDelayMs);
    pollRef.current = { timer };
  }

  async function cancel() {
    if (!generation || terminal.has(generation.status)) return;
    setMessage("");
    try {
      const result = await fetch(`/api/generations/${encodeURIComponent(generation.id)}`, { method: "DELETE" }).then(readJson) as { generation: GenerationView; accepted: boolean };
      setGeneration(result.generation);
      void refreshRecent();
      void refreshBilling();
      if (!terminal.has(result.generation.status)) schedulePoll(result.generation.id);
    } catch (error) { setMessage(error instanceof StudioError ? error.message : "取消请求失败。"); }
  }

  function selectTask(item: GenerationView) {
    clearTimeout(pollRef.current?.timer);
    pollRef.current = undefined;
    setGeneration(item);
    preview.current?.focus();
    if (!terminal.has(item.status)) schedulePoll(item.id);
    if (item.status === "completed" && item.mediaType !== "video") void loadPreviews(item.images.map((image) => image.slug));
  }

  async function cancelTask(item: GenerationView) {
    if (terminal.has(item.status)) return;
    setMessage("");
    try {
      const result = await fetch(`/api/generations/${encodeURIComponent(item.id)}`, { method: "DELETE" }).then(readJson) as { generation: GenerationView; accepted: boolean };
      setRecent((current) => current.map((entry) => entry.id === item.id ? result.generation : entry));
      if (generation?.id === item.id) setGeneration(result.generation);
      if (generation?.id === item.id && !terminal.has(result.generation.status)) schedulePoll(result.generation.id);
      void refreshRecent();
      void refreshBilling();
    } catch (error) { setMessage(error instanceof StudioError ? error.message : "取消请求失败。"); }
  }

  function retryTask(item: GenerationView) {
    const target = workflows.find((entry) => entry.slug === item.workflowSlug);
    if (!target) {
      setMessage("该创作方式当前不可用，无法回填重试。");
      return;
    }
    setInputImages([]);
    setMode(target.mode ?? "workflow");
    setMediaType(target.mediaType ?? "image");
    setSelected(target.slug);
    setSize(`${item.width}x${item.height}`);
    if (target.mediaType === "video") {
      const aspectKey = nearestAspect(item.width, item.height);
      const resolutions = target.defaults.videoResolutions ?? VIDEO_RESOLUTIONS;
      setAspect(aspectKey);
      setResolution(resolutions.find((entry) => entry.height === alignTo32(item.height))?.key ?? resolutions[0]?.key ?? "720p");
    }
    setCount(item.count);
    setVisibility(item.visibility);
    setPromptVisibility(item.promptVisibility);
    setPrompt(item.prompt);
    setNegativePrompt(item.negativePrompt);
    setMessage("");
    setNotice("已回填描述和画面设置，请核对积分档位" + (target.mediaType === "video" ? "、时长和参考图" : "") + "后手动生成。");
    promptField.current?.focus();
  }

  return <main className="create-shell">
    <section className="create-heading" aria-labelledby="create-title">
      <h1 id="create-title">AI 创作台</h1>
      <Link href="/billing" className="create-account-note">{loggedIn
        ? <>{tierName} · {balance ? <><strong>{balance.availableAmount}</strong> 可用　{balance.reservedAmount} 预占</> : "余额暂不可用"}</>
        : loadState === "loading" ? "正在获取账户信息…" : "登录后查看积分"} ↗</Link>
    </section>

    <div className="workbench-grid">
      <form className="composer-panel" aria-label="AI 图片和视频创作参数" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
        <div className="panel-heading"><div><span className="step-index">01</span><h2>选择创作方式</h2></div><span className="panel-hint">按平台当前可用能力展示</span></div>
        {loadState === "loading" ? <div className="workflow-loading model-loading" role="status">正在读取平台工作流…</div> : loadState === "error" ? <div className="inline-error-row"><div className="inline-error" role="alert">{message}</div><button className="button" type="button" onClick={retryLoad}>重试</button></div> : <>
          <div className="mode-groups">
            <div className="creation-mode-tabs" role="group" aria-label="输出媒体类型">
              {(["image", "video"] as const).map((value) => <button key={value} type="button" aria-pressed={mediaType === value} onClick={() => switchMediaType(value)}>{value === "image" ? "图片" : "视频"}</button>)}
            </div>
            <div className="creation-mode-tabs" role="group" aria-label="创作方式分类">
              {(["api", "workflow"] as const).map((value) => <button key={value} type="button" aria-pressed={mode === value} onClick={() => switchMode(value)}>{value === "workflow" ? "工作流" : "API 模型"} · {workflows.filter((item) => (item.mediaType ?? "image") === mediaType && (item.mode ?? "workflow") === value).length}</button>)}
            </div>
          </div>
          {!visibleWorkflows.length ? <p role="status">该分类暂无可用方式，请切换分类。</p> :
            <label className="model-picker"><span>模型与模式</span>
              <select name="workflow" value={selected} onChange={(event) => {
                const next = visibleWorkflows.find((item) => item.slug === event.target.value);
                if (next) selectWorkflow(next);
              }}>
                {visibleWorkflows.map((item) => <option key={item.slug} value={item.slug}>{item.name}{item.defaults.modeMeta ? " · " + item.defaults.modeMeta.label : ""}</option>)}
              </select>
              <small>{workflow?.description}</small>
            </label>}
          {maxImages > 0 && <div className="reference-upload" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
            event.preventDefault();
            void addInputImages(event.dataTransfer.files);
          }}>
            <label>选择或拖入参考图（{inputImages.length}/{maxImages}）
              <input type="file" accept="image/png,image/jpeg,image/webp" multiple={maxImages > 1} onChange={(event) => { void addInputImages(event.target.files); event.target.value = ""; }} />
            </label>
            <small>PNG、JPEG 或 WebP，每张不超过 3 MB。按顺序用 @图片1 等引用。</small>
            <div className="reference-previews">{inputImages.map((image, index) => <div key={index}>
              <Image src={image.data} alt={image.name} width={84} height={84} unoptimized />
              <button type="button" onClick={() => removeInputImage(index)}>移除图片{index + 1}</button>
            </div>)}</div>
            {inputImages.length > maxImages && <p role="alert">请移除多余的参考图。</p>}
          </div>}
        </>}

        <div className="composer-section"><div className="panel-heading compact"><div><span className="step-index">02</span><h2>描述你的画面</h2></div><span className="panel-hint">建议写清主体、环境、光线和质感</span></div>
          <label className="prompt-field"><span className="sr-only">画面描述</span><textarea ref={promptField} required maxLength={2000} rows={5} value={prompt} onChange={(event) => setPrompt(event.target.value)} placeholder="例如：夏日清晨的江南庭院，白墙黛瓦，薄雾穿过竹林，柔和自然光，安静而克制的电影质感……" /><small>{prompt.length} / 2000</small></label>
          <details className="advanced-prompt"><summary>添加不希望出现的内容</summary><label><span className="sr-only">负面描述</span><textarea maxLength={2000} rows={3} value={negativePrompt} onChange={(event) => setNegativePrompt(event.target.value)} placeholder="例如：模糊、文字、水印、过度锐化" /></label></details>
        </div>

        <div className="composer-section parameter-section"><div className="panel-heading compact"><div><span className="step-index">03</span><h2>画面设置</h2></div></div><div className="parameter-grid">
          <label><span>积分档位</span><select value={creditTier} onChange={(event) => setCreditTier(event.target.value as "free" | "member")}><option value="free">免费积分</option><option value="member">会员积分</option></select></label>
          {workflow?.mediaType === "video" ? <>
            <label><span>画面比例</span><select value={aspect} onChange={(event) => { const next = event.target.value; setAspect(next); const resolutions = workflow.defaults.videoResolutions ?? VIDEO_RESOLUTIONS; setSize(videoSizeFor(next, resolutionHeight(resolution, resolutions))); }}>{VIDEO_ASPECTS.map((item) => <option key={item.key} value={item.key}>{item.label}</option>)}</select></label>
            <label><span>分辨率</span><select value={resolution} onChange={(event) => { const next = event.target.value; setResolution(next); const resolutions = workflow.defaults.videoResolutions ?? VIDEO_RESOLUTIONS; setSize(videoSizeFor(aspect, resolutionHeight(next, resolutions))); }}>{(workflow.defaults.videoResolutions ?? VIDEO_RESOLUTIONS).map((item) => <option key={item.key} value={item.key}>{resolutionOptionLabel(item, aspect)}</option>)}</select></label>
            <label><span>视频时长</span><select value={durationSeconds} onChange={(event) => setDurationSeconds(Number(event.target.value))}>{(workflow.durations?.length ? workflow.durations : [5]).map((value) => <option key={value} value={value}>{value} 秒</option>)}</select></label>
            <label><span>作品可见性</span><select value={visibility} onChange={(event) => setVisibility(event.target.value as GenerationVisibility)}><option value="private">仅自己可见</option><option value="public">公开到画廊</option></select></label>
          </> : <>
            <label><span>画面比例</span><select value={size} onChange={(event) => setSize(event.target.value)}>{workflow?.sizes?.length ? workflow.sizes.map((item) => { const key = sizeKey(item); return <option key={key} value={key}>{sizeLabel(key)}</option>; }) : <option value={size}>加载中…</option>}</select></label>
            <label><span>生成数量</span><select value={count} onChange={(event) => setCount(Number(event.target.value))}>{workflow ? countOptions(workflow).map((value) => <option key={value} value={value}>{value} 张</option>) : <option value={count}>加载中…</option>}</select></label>
            <label><span>作品可见性</span><select value={visibility} onChange={(event) => setVisibility(event.target.value as GenerationVisibility)}><option value="private">仅自己可见</option><option value="public">公开到画廊</option></select></label>
          </>}
        </div>
        {workflow?.mediaType === "video" && <p className="panel-hint">当前输出尺寸：{sizeLabel(size)}。公开视频与图片一样，审核通过后会在画廊展示（悬停播放）。</p>}
        <label className="prompt-privacy"><input type="checkbox" checked={promptVisibility === "hidden"} onChange={(event) => setPromptVisibility(event.target.checked ? "hidden" : "public")} />隐藏作品提示词</label></div>

        {notice && <p role="status" className="studio-notice">{notice}</p>}
        {message && loadState !== "error" ? <div className="inline-error" role="alert">{message}</div> : null}
        <div className="composer-submit"><div><span>预计消耗{tierName}</span><strong>{estimate} 积分</strong></div>{loggedIn
          ? <button className="button primary create-submit" type="submit" disabled={!workflow || loadState !== "ready" || submitting || !prompt.trim() || (maxImages > 0 && (!inputImages.length || inputImages.length > maxImages))}>{submitting ? "正在创建…" : "开始生成"}</button>
          : <Link className="button primary create-submit" href="/login?next=/create">登录后生成</Link>}</div>
      </form>

      <aside className="creation-preview" ref={preview} tabIndex={-1} aria-label="创作结果">
        <div className="panel-heading"><h2>结果预览</h2><span className="panel-hint">{generation ? `${generation.width} × ${generation.height}` : "选择最近创作可查看结果"}</span></div>
        <div className={`preview-stage${generation ? ` task-${generation.status}` : ""}`}>
          {generation?.status === "completed" && generation.mediaType === "video" && generation.outputs[0] ? (
            <div className="preview-images" style={{ aspectRatio: `${generation.width} / ${generation.height}` }}>
              <video src={`${generation.outputs[0].url}#t=0.1`} controls preload="metadata" playsInline aria-label="生成的视频" />
              <a className="generated-download" href={generation.outputs[0].url} download target="_blank" rel="noreferrer">下载视频</a>
            </div>
          ) : generation?.status === "completed" && generation.images.length > 0 ? (
            <div className="preview-images" style={{ aspectRatio: `${generation.width} / ${generation.height}` }}>
              {generation.images.map((image, index) => {
                const url = previewUrls[image.slug];
                return <Link className={`preview-image${url ? "" : " pending"}`} key={image.id} href={`/gallery/${image.slug}`} aria-label={`查看作品 ${index + 1}`}>{url ? <Image src={url} alt={`作品 ${index + 1}`} width={generation.width} height={generation.height} sizes="(max-width: 900px) 100vw, 44vw" unoptimized /> : <span>作品 {index + 1}</span>}</Link>;
              })}
            </div>
          ) : (<><div className="preview-copy">
            <svg viewBox="0 0 80 80" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <rect x="12" y="18" width="52" height="46" rx="6"/><circle cx="28" cy="32" r="5"/>
              <path d="M12 54l14-12 10 9 12-15 16 16M62 6l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" />
            </svg>
            <h3>{generation ? statusLabel(generation.status) : "等待第一幅作品"}</h3>
            <p>{generation ? taskDescription(generation) : "填写画面描述并生成，结果会在这里显示。"}</p>
            {generation?.status === "failed" && <button className="button" type="button" onClick={() => retryTask(generation)}>回填参数重试</button>}
          </div></>)}
          {generation?.images.length ? <div className="generated-links">{generation.images.map((image, index) => <Link key={image.id} href={`/gallery/${image.slug}`}>查看作品 {index + 1}</Link>)}</div> : null}
        </div>
        <div className="task-strip" role="status"><span className={`task-indicator${generation ? ` ${generation.status}` : ""}`} /><div><strong>{generation ? `${generation.workflowName} · ${statusLabel(generation.status)}` : "尚未创建任务"}</strong><small>{generation ? `任务 ${generation.id.slice(0, 8)} · ${generation.width}×${generation.height}` : "提交后自动更新任务状态"}</small></div>{generation && !terminal.has(generation.status) && !(generation.mediaType === "video" && generation.status === "running" && generation.mode !== "workflow") ? <button className="button task-cancel" type="button" onClick={() => void cancel()}>取消</button> : null}</div>

        <section className="recent-panel" aria-labelledby="recent-title">
          <div className="panel-heading compact"><div><h2 id="recent-title">最近创作</h2></div><Link href="/tasks">全部任务 →</Link></div>
          {recentState === "loading" ? <div className="workflow-loading">正在读取最近任务…</div>
            : recentState === "error" ? <div className="inline-error-row" role="alert">{loggedIn ? <>最近任务加载失败<button type="button" className="button" onClick={() => void refreshRecent()}>重新加载</button></> : <Link href="/login?next=/create">登录后查看最近任务 →</Link>}</div>
            : recent.length === 0 ? <div className="recent-empty">最近任务会显示在这里（新的在最上方）。</div>
            : <div className="recent-list">{recent.map((item) => {
              const first = item.images[0];
              const firstUrl = first ? previewUrls[first.slug] : undefined;
              const itemVideo = item.mediaType === "video" && item.outputs.length > 0;
              return <div className="recent-item" key={item.id}>
                <button className="recent-select" aria-pressed={generation?.id === item.id} type="button" onClick={() => selectTask(item)}>
                  <span className={`task-indicator ${item.status}`} />
                  <span className="recent-thumb">{itemVideo ? <span className="recent-video-mark">视频</span> : firstUrl ? <Image src={firstUrl} alt="" width={96} height={64} sizes="96px" unoptimized /> : <span>{item.status === "failed" ? "失败" : item.images.length ? `${item.images.length} 张` : "…"}</span>}</span>
                  <span className="recent-main"><strong>{item.workflowName}</strong><small>{promptSummary(item.prompt)}</small></span>
                  <span className="recent-meta"><em>{statusLabel(item.status)}</em><time>{formatTime(item.createdAt)}</time></span>
                </button>
                <div className="recent-actions">
                  {!terminal.has(item.status) && !(item.mediaType === "video" && item.status === "running" && item.mode !== "workflow") ? <button className="button recent-action" type="button" onClick={() => void cancelTask(item)}>取消</button> : null}
                  {item.status === "failed" ? <button className="button primary recent-action" type="button" onClick={() => retryTask(item)}>重新创作</button> : null}
                </div>
              </div>;
            })}</div>}
        </section>
      </aside>
    </div>
  </main>;
}

class StudioError extends Error {}
async function readJson(response: Response): Promise<unknown> {
  const body = response.headers.get("content-type")?.includes("application/json") ? await response.json() as unknown : undefined;
  if (response.ok) return body;
  const messages: Record<number, string> = {
    400: "请检查创作参数及参考图格式后重试。",
    401: "登录已失效，请重新登录。",
    402: "当前档位积分不足，请核对余额或切换积分档位。",
    403: "当前账户无权执行该操作，请检查创作权限。",
    409: "任务状态已变化，请在任务中心核对后再试。",
    413: "参考图过大，请压缩后重试。",
    429: "请求过于频繁，请稍后重试。",
  };
  throw new StudioError(messages[response.status] ?? "服务暂时不可用，请稍后重试。");
}
function statusLabel(status: GenerationView["status"]): string { return ({ pending: "排队中", running: "生成中", completed: "已完成", failed: "生成失败", cancelled: "已取消" })[status]; }
function taskDescription(generation: GenerationView): string {
  if (generation.status === "failed") return "可点击“重新创作”调整后重试。";
  if (generation.status === "running") return generation.cancelRequested ? "正在停止任务…" : "正在生成…";
  if (generation.status === "pending") return "已加入队列，可离开页面并在任务中心查看进度。";
  if (generation.status === "cancelled") return "任务已停止，可调整参数后再次生成。";
  return "请打开任务中心查看结果。";
}
function promptSummary(value: string): string {
  const normalized = value.replace(/\s+/g, " ").trim();
  return normalized.length > 72 ? `${normalized.slice(0, 72)}…` : normalized || "未填写描述";
}
function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleString("zh-CN", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function parseSession(value: unknown): SessionView | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const role = (value as { role?: unknown }).role;
  return role === "guest" || role === "user" || role === "admin" ? { role } : undefined;
}
function initialSize(workflow: GenerationWorkflow): string {
  const fallback = { width: workflow.defaults.width, height: workflow.defaults.height };
  const sizes = workflow.sizes ?? [];
  const defaultKey = sizeKey(fallback);
  return sizes.some((item) => sizeKey(item) === defaultKey) ? defaultKey : sizeKey(sizes[0] ?? fallback);
}
function initialCount(workflow: GenerationWorkflow): number {
  const { min, max } = workflow.countRange;
  return Math.min(Math.max(workflow.defaults.count, min), max);
}
function sizeKey(size: { readonly width: number; readonly height: number }): string { return `${size.width}x${size.height}`; }
function sizeLabel(value: string): string {
  const [width, height] = value.split("x").map(Number) as [number, number];
  if (!Number.isFinite(width) || !Number.isFinite(height)) return value;
  const labels: ReadonlyArray<readonly [number, string]> = [
    [1, "1:1 方形"], [3 / 4, "3:4 竖图"], [4 / 3, "4:3 横图"], [9 / 16, "9:16 竖图"], [16 / 9, "16:9 横图"], [2 / 3, "2:3 竖图"], [3 / 2, "3:2 横图"],
  ];
  const label = labels.find(([ratio]) => Math.abs(ratio - width / height) < 0.01)?.[1] ?? `${width}×${height}`;
  return `${label}（${width}×${height}）`;
}
function countOptions(workflow: GenerationWorkflow): readonly number[] {
  const { min, max } = workflow.countRange ?? { min: 1, max: 4 };
  return [1, 2, 3, 4].filter((value) => value >= min && value <= max);
}

const VIDEO_ASPECTS: readonly { readonly key: string; readonly label: string; readonly width: number; readonly height: number }[] = [
  { key: "1:1", label: "1:1 方形", width: 1, height: 1 },
  { key: "4:3", label: "4:3 横图", width: 4, height: 3 },
  { key: "3:4", label: "3:4 竖图", width: 3, height: 4 },
  { key: "16:9", label: "16:9 横图", width: 16, height: 9 },
  { key: "9:16", label: "9:16 竖图", width: 9, height: 16 },
  { key: "21:9", label: "21:9 超宽", width: 21, height: 9 },
] as const;

const VIDEO_RESOLUTIONS: readonly { readonly key: string; readonly label: string; readonly height: number }[] = [
  { key: "480p", label: "480p", height: 480 },
  { key: "720p", label: "720p 高清", height: 704 },
  { key: "1080p", label: "1080p 全高清", height: 1088 },
  { key: "2K", label: "2K", height: 1152 },
] as const;

function alignTo32(value: number): number {
  return Math.max(256, Math.round(value / 32) * 32);
}

function nearestAspect(width: number, height: number): string {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return "16:9";
  const ratio = width / height;
  let best = VIDEO_ASPECTS[3]!;
  let bestDelta = Number.POSITIVE_INFINITY;
  for (const entry of VIDEO_ASPECTS) {
    const delta = Math.abs(ratio - entry.width / entry.height);
    if (delta < bestDelta) {
      bestDelta = delta;
      best = entry;
    }
  }
  return best.key;
}

function resolutionHeight(key: string, resolutions: readonly { readonly key: string; readonly height: number }[]): number {
  return resolutions.find((entry) => entry.key === key)?.height ?? 704;
}

/**
 * 分辨率下拉文案与生图侧统一：附带当前比例下的实际输出像素，
 * 让用户在提交前即可看到与图片侧一致的尺寸描述（如“720p 高清（1248×704）”）。
 */
function resolutionOptionLabel(entry: { readonly key: string; readonly label: string; readonly height: number }, aspectKey: string): string {
  return `${entry.label}（${videoSizeFor(aspectKey, entry.height).replace("x", "×")}）`;
}

function videoSizeFor(aspectKey: string, height: number): string {
  const aspect = VIDEO_ASPECTS.find((entry) => entry.key === aspectKey) ?? VIDEO_ASPECTS[3]!;
  const width = alignTo32(height * aspect.width / aspect.height);
  return `${width}x${height}`;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("读取参考图失败。"));
    reader.readAsDataURL(file);
  });
}

async function compressImage(dataUrl: string): Promise<string> {
  const image = new window.Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("参考图解析失败。"));
    image.src = dataUrl;
  });
  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext("2d");
  if (!context) return dataUrl;
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const webp = canvas.toDataURL("image/webp", 0.85);
  return webp.startsWith("data:image/webp") ? webp : canvas.toDataURL("image/jpeg", 0.85);
}
