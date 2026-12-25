// ============== 状态 ==============
const IP_LIMITS = JSON.parse(document.currentScript.dataset.limits);
const IP_LOCAL_FILE_MAX_MB = 30;
const IP_MAX_QUEUE_FILES = 200;
const IP_LOCAL_ZIP_MAX_DEPTH = 8;
const IP_LOCAL_ZIP_MAX_ENTRY_BYTES = 32 * 1024 * 1024;
const IP_LOCAL_ZIP_MAX_TOTAL_BYTES = 64 * 1024 * 1024;
const IP_LOCAL_ZIP_MAX_RATIO = 100;
const IP_LOCAL_ZIP_CONCURRENCY = 2;
const IP_JSZIP_URLS = [
  '/static/vendor/jszip/jszip-3.10.1.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
];
const STATE = {
  originals: [],
  threshold: 5,
  queue: [],      // {file, name, size, sizeStr} — 待确认
  files: [],      // {name, size, sizeStr, type, _selected, dataUrl, blobUrl} — 已确认
  busy: false,
};
let queueSerial = 0;
let jsZipLoadPromise = null;

// 支持的图片 MIME → 扩展名映射
const IMG_MIME = { 'image/jpeg': 1, 'image/png': 1 };
const IMG_EXT = new Set(['.jpg','.jpeg','.png']);

function isImageType(file) {
  return IMG_MIME[file.type] || IMG_EXT.has('.' + (file.name.split('.').pop() || '').toLowerCase());
}
function isPDFType(file) {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}
function isZipType(file) {
  return file.type === 'application/zip' || file.type === 'application/x-zip-compressed' || file.name.toLowerCase().endsWith('.zip');
}

// 解压包里的运费单（trans）与申请表（apply）不是发票，默认不勾选；
// 需要报销时仍可在结果卡片上手动勾选。直接选择的单个文件不受影响，
// 按完整单词匹配，避免误伤 transaction 这类同前缀词。
const IP_DEFAULT_DESELECT_WORDS = new Set(['trans', 'apply']);
const IP_DEFAULT_DESELECT_SUFFIXED = /^(?:trans|apply)\d+$/;
function isDefaultDeselectedFromArchive(file) {
  if (!file || !file._invoiceSource) return false;
  const base = String(file.name || '').replace(/\.[^.]+$/, '').toLowerCase();
  return base
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .some(word => IP_DEFAULT_DESELECT_WORDS.has(word) || IP_DEFAULT_DESELECT_SUFFIXED.test(word));
}

function escapeHTML(value) {
  return String(value || '').replace(/[&<>'"]/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
  })[ch]);
}

// ============== 事件绑定 ==============
document.addEventListener('DOMContentLoaded', () => {
  const zone = document.getElementById('ipUploadZone');
  const input = document.getElementById('ipFileInput');
  const queue = document.getElementById('ipQueue');
  const result = document.getElementById('ipResult');
  zone.addEventListener('click', () => input.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('dragover');
    addToQueue(e.dataTransfer.files);
  });
  document.getElementById('ipQuery').addEventListener('input', filterQueue);
  input.addEventListener('change', () => { addToQueue(input.files); input.value = ''; });
  document.getElementById('ipStartBtn').addEventListener('click', event => processFiles(event.currentTarget));
  document.getElementById('ipClearQueueBtn').addEventListener('click', clearPendingQueue);

  queue.addEventListener('click', event => {
    const button = event.target.closest('[data-remove-queue-id]');
    if (!button) return;
    removeFromQueue(button.dataset.removeQueueId);
  });

  result.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const index = Number(button.dataset.index);
    const actions = {
      'clear-all': clearAll,
      'delete-selected': deleteSelected,
      'print-all': printAll,
      'export-zip': exportZip,
      'filter-amount': filterAmounts,
      'archive-all': archiveAll,
      'save-retained': saveRetained,
      'print-one': () => printOne(index),
      'download-one': () => downloadOne(index),
      'remove-file': () => removeFile(index),
    };
    actions[button.dataset.action]?.();
  });

  result.addEventListener('change', event => {
    if(event.target.matches('[data-invoice-amount]')){const f=STATE.files[Number(event.target.dataset.invoiceAmount)];f.confirmedAmount=event.target.value.trim();f._selected=f.confirmedAmount!==''&&Number(f.confirmedAmount)>=STATE.threshold;renderResult();}

    if (event.target.matches('[data-action="toggle-all"]')) toggleAll(event.target);
    if (event.target.matches('[data-action="toggle-file"]')) {
      onToggle(Number(event.target.dataset.index), event.target.checked);
    }
  });
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') hideToast();
});

// ============== Toast ==============
function showToast(msg, type) {
  type = type || 'info';
  const el = document.getElementById('ipToast');
  el.textContent = msg;
  el.className = 'ip-toast show ' + type;
  clearTimeout(el._tid);
  el._tid = setTimeout(hideToast, 4000);
}
function hideToast() {
  const el = document.getElementById('ipToast');
  el.classList.remove('show');
}

function showArchiveErrors(messages) {
  const panel = document.getElementById('ipArchiveErrors');
  const text = document.getElementById('ipArchiveErrorText');
  const unique = [...new Set(messages.filter(Boolean))];
  if (unique.length === 0) {
    panel.classList.add('hidden');
    text.textContent = '';
    return;
  }
  text.textContent = unique.join('；');
  panel.classList.remove('hidden');
}

function clearArchiveErrors() {
  showArchiveErrors([]);
}

// ============== 队列管理 ==============
function addToQueue(files) {
  if (STATE.busy) {
    showToast('正在处理当前清单，请稍候再添加文件', 'warn');
    return;
  }
  let added = 0;
  let unsupported = 0;
  let oversize = 0;
  const queuedKeys = new Set(STATE.queue.map(item => fileIdentity(item.file)));
  const existingKeys = new Set(STATE.files.map(item => item.key));
  for (const f of files) {
    if (!f || !f.name || f.size === 0) continue;
    if (!isZipType(f) && !isPDFType(f) && !isImageType(f)) { unsupported++; continue; }
    if (STATE.queue.length >= IP_MAX_QUEUE_FILES) break;
    // ZIP 沿用安全解压门限；所有文件均只在浏览器内存中处理。
    const maxMB = isZipType(f) ? IP_LIMITS.single_mb : IP_LOCAL_FILE_MAX_MB;
    if (f.size > maxMB * 1024 * 1024) {
      oversize++;
      continue;
    }
    const identity = fileIdentity(f);
    if (queuedKeys.has(identity) || existingKeys.has(identity)) continue;
    STATE.queue.push({
      id: `queue-${Date.now()}-${queueSerial++}`,
      file: f,
      name: f.name,
      size: f.size,
      sizeStr: formatSize(f.size),
    });
    queuedKeys.add(identity);
    added++;
  }
  if (added > 0) renderQueue();
  const warnings = [];
  if (unsupported) warnings.push(`${unsupported} 个不支持的文件（仅支持 ZIP/PDF/JPG/PNG）`);
  if (oversize) warnings.push(`${oversize} 个文件超过大小上限`);
  if (STATE.queue.length >= IP_MAX_QUEUE_FILES) warnings.push(`待处理文件最多 ${IP_MAX_QUEUE_FILES} 个`);
  if (warnings.length) showToast(warnings.join('；'), 'warn');
}

function fileIdentity(file) {
  if (file._invoiceKey) return file._invoiceKey;
  return `local:${file.name}:${file.size}:${file.lastModified || 0}`;
}

function removeFromQueue(queueId) {
  if (STATE.busy) return;
  const index = STATE.queue.findIndex(item => item.id === queueId);
  if (index < 0) return;
  STATE.queue.splice(index, 1);
  renderQueue();
  showToast('已从待处理清单移除', 'info');
}

function clearPendingQueue() {
  if (STATE.busy) return;
  const removed = STATE.queue.length;
  if (removed === 0) {
    document.getElementById('ipQueue').innerHTML = '';
    document.getElementById('ipFileInput').value = '';
    clearArchiveErrors();
    renderQueue();
    return;
  }
  STATE.queue = [];
  document.getElementById('ipFileInput').value = '';
  clearArchiveErrors();
  renderQueue();
  showToast(`已清空 ${removed} 个待处理文件`, 'info');
}

function clearAll() {
  if (STATE.busy || PRINTING) {
    showToast('正在处理文件，请稍候再清空', 'warn');
    return;
  }
  const hasFiles = STATE.files.length > 0;
  const hasQueue = STATE.queue.length > 0;
  if (!hasFiles && !hasQueue) return;
  // 先释放所有 Blob
  const removed = STATE.files.length + STATE.queue.length;
  revokeAllBlobs();
  STATE.files = [];
  STATE.queue = [];
  STATE.originals = [];
  clearArchiveErrors();
  hideResultPanel();
  renderQueue();
  hideProgress();
  showToast(`已清空 ${removed} 个文件`, 'info');
}

function hideResultPanel() {
  document.getElementById('ipResult').classList.add('hidden');
  document.getElementById('ipResult').innerHTML = '';
  document.getElementById('ipEmpty').classList.remove('hidden');
}

function revokeAllBlobs() {
  STATE.files.forEach(f => { if (f.blobUrl) { URL.revokeObjectURL(f.blobUrl); f.blobUrl = null; } });
}

function filterQueue() {
  const query = document.getElementById('ipQuery').value.trim().toLowerCase();
  let matched = 0;
  document.querySelectorAll('#ipQueue .ip-queue-item').forEach((row, i) => {
    const show = STATE.queue[i].name.toLowerCase().includes(query);
    row.style.display = show ? '' : 'none';
    if (show) matched++;
  });
  document.getElementById('ipMatches').textContent = query ? '匹配 ' + matched + ' 项' : '';
}

function renderQueue() {
  document.getElementById('ipFind').hidden = STATE.queue.length < 2;
  if (STATE.queue.length < 2) document.getElementById('ipQuery').value = '';
  const el = document.getElementById('ipQueue');
  const actions = document.getElementById('ipActions');
  const countEl = document.getElementById('ipQueueCount');
  const resultVisible = !document.getElementById('ipResult').classList.contains('hidden');

  if (STATE.queue.length === 0) {
    el.innerHTML = '';
    countEl.textContent = '0 个文件';
    el.classList.add('hidden');
    actions.classList.add('hidden');
    // 只在结果面板也没内容时才展示空状态，避免两层重叠
    if (!resultVisible) document.getElementById('ipEmpty').classList.remove('hidden');
    return;
  }
  el.classList.remove('hidden');
  actions.classList.remove('hidden');
  document.getElementById('ipEmpty').classList.add('hidden');

  const totalSize = STATE.queue.reduce((s, q) => s + q.size, 0);
  countEl.textContent = `${STATE.queue.length} 个文件，共 ${formatSize(totalSize)}`;

  el.innerHTML = STATE.queue.map(q => {
    const icon = isZipType(q.file) ? 'bi-file-zip text-primary' : (isPDFType(q.file) ? 'bi-file-pdf text-danger' : 'bi-file-image text-warning');
    const safeName = escapeHTML(q.name);
    return `
    <div class="ip-queue-item">
      <span class="ip-q-icon"><i class="bi ${icon}"></i></span>
      <span class="ip-q-main">
        <span class="ip-q-name" title="${safeName}">${safeName}</span>
        ${q.error ? `<span class="ip-q-error">${escapeHTML(q.error)}</span>` : ''}
      </span>
      <span class="ip-q-size">${q.sizeStr}</span>
      <button type="button" class="ip-q-del" data-remove-queue-id="${escapeHTML(q.id)}" title="移除 ${safeName}" aria-label="移除 ${safeName}">&times;</button>
    </div>`;
  }).join('');
  filterQueue();
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024*1024) return (bytes/1024).toFixed(1) + ' KB';
  return (bytes/(1024*1024)).toFixed(1) + ' MB';
}

// ============== 确认文件 → 生成缩略图 ==============
async function processFiles(btn) {
  if (STATE.busy || STATE.queue.length === 0) return;

  STATE.busy = true;
  btn.disabled = true;
  document.getElementById('ipClearQueueBtn').disabled = true;
  document.getElementById('ipQueue').setAttribute('aria-busy', 'true');
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>提取并处理中…';
  clearArchiveErrors();

  const pending = [...STATE.queue];
  const archives = pending.filter(q => isZipType(q.file));
  const localFiles = pending.filter(q => !isZipType(q.file)).map(q => q.file);
  showProgress(0, archives.length ? `准备提取 ${archives.length} 个压缩包…` : '准备文件…');
  try {
    const archiveResult = archives.length
      ? await extractArchives(archives)
      : { files: [], failedItems: [], warnings: [] };
    const extractedFiles = archiveResult.files;
    const filesToAdd = [...localFiles, ...extractedFiles];
    const existing = new Set(STATE.files.map(f => f.key));
    let added = 0;
    let deselectedByRule = 0;

    for (let i = 0; i < filesToAdd.length; i++) {
      const file = filesToAdd[i];
      const dedupeKey = fileIdentity(file);
      if (existing.has(dedupeKey)) continue;
      existing.add(dedupeKey);
      const entry = {
        name: file.name,
        size: file.size,
        sizeStr: formatSize(file.size),
        key: dedupeKey,
        type: isPDFType(file) ? 'pdf' : (isImageType(file) ? 'image' : 'unknown'),
        source: file._invoiceSource || '',
        _selected: !isDefaultDeselectedFromArchive(file),
        dataUrl: null,
        blobUrl: null,
      };
      if (!entry._selected) deselectedByRule++;

      if (entry.type === 'image') {
        // 生成缩略图 dataURL + 保存完整文件 blobUrl
        const blobUrl = URL.createObjectURL(file);
        entry.blobUrl = blobUrl;
        try {
          entry.dataUrl = await generateThumbnail(file, 112, 152);
        } catch (_) {
          entry.dataUrl = null;
        }
      } else {
        // PDF：直接存 blobUrl
        entry.blobUrl = URL.createObjectURL(file);
      }

      STATE.files.push(entry);
      added++;
      showProgress(Math.round((i + 1) / Math.max(filesToAdd.length, 1) * 100), `加入工作台 ${i + 1}/${filesToAdd.length}`);
    }

    STATE.originals.push(...STATE.queue.filter(item=>isZipType(item.file)&&!STATE.originals.some(old=>old.file===item.file)));
    STATE.queue = archiveResult.failedItems;
    if (STATE.files.length > 0) renderResult();
    renderQueue();
    const deselectedHint = deselectedByRule > 0
      ? `；其中 ${deselectedByRule} 个非发票文件（trans/apply）已默认取消勾选`
      : '';
    if (archiveResult.warnings.length) {
      const prefix = added > 0 ? `已加入 ${added} 个发票文件；` : '';
      showArchiveErrors(archiveResult.warnings);
      showToast(prefix + archiveResult.warnings.join('；'), 'warn');
    } else if (added > 0) {
      clearArchiveErrors();
      showToast(`已加入 ${added} 个发票文件${deselectedHint}`, 'info');
    }
    if (STATE.files.length === 0 && STATE.queue.length === 0) {
      throw new Error('没有找到可用的 PDF 或图片发票');
    }
  } catch (e) {
    showToast('处理失败：' + e.message, 'warn');
  } finally {
    STATE.busy = false;
    btn.disabled = false;
    document.getElementById('ipClearQueueBtn').disabled = false;
    document.getElementById('ipQueue').removeAttribute('aria-busy');
    btn.innerHTML = '<i class="bi bi-check-circle"></i> 提取并加入工作台';
    hideProgress();
  }
}

async function extractArchives(queue) {
  await ensureJSZip();
  const results = new Array(queue.length);
  let nextIndex = 0;
  let completed = 0;

  async function worker() {
    while (nextIndex < queue.length) {
      const index = nextIndex++;
      const item = queue[index];
      showProgress(Math.round(completed / queue.length * 45), `本地提取 ${index + 1}/${queue.length}：${item.name}`);
      try {
        results[index] = await extractArchiveLocally(item);
      } catch (error) {
        results[index] = { files: [], issues: [], error: localArchiveErrorMessage(error) };
      } finally {
        completed++;
        showProgress(Math.round(completed / queue.length * 45), `已提取 ${completed}/${queue.length} 个压缩包`);
      }
    }
  }

  const workerCount = Math.min(IP_LOCAL_ZIP_CONCURRENCY, queue.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));

  const files = [];
  const failedItems = [];
  const warnings = [];
  results.forEach((result, index) => {
    const item = queue[index];
    if (result.files.length === 0) {
      const reason = result.error || result.issues.join('；') || '压缩包内未找到 PDF';
      failedItems.push({ ...item, error: reason });
      warnings.push(`${item.name}：${reason}`);
      return;
    }
    files.push(...result.files);
    result.issues.forEach(issue => warnings.push(`${item.name}：${issue}`));
  });
  return { files, failedItems, warnings };
}

async function extractArchiveLocally(item) {
  const context = {
    remaining: IP_LOCAL_ZIP_MAX_TOTAL_BYTES,
    files: [],
    issues: [],
  };
  await extractZipLevel(await item.file.arrayBuffer(), [item.name], 0, context);
  return { files: context.files, issues: context.issues, error: '' };
}

async function extractZipLevel(source, sourceChain, depth, context) {
  const label = sourceChain.join(' → ');
  if (depth > IP_LOCAL_ZIP_MAX_DEPTH) {
    context.issues.push(`${label}：嵌套层数超过 ${IP_LOCAL_ZIP_MAX_DEPTH} 层`);
    return;
  }

  let archive;
  try {
    archive = await JSZip.loadAsync(source);
  } catch (error) {
    throw new Error(`${label}：${localArchiveErrorMessage(error)}`);
  }

  for (const entry of Object.values(archive.files)) {
    const normalizedName = String(entry.name || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (!normalizedName || entry.dir || normalizedName.startsWith('__MACOSX/')) continue;
    const parts = normalizedName.split('/').filter(Boolean);
    const basename = parts[parts.length - 1] || '';
    if (!basename || basename.startsWith('.')) continue;

    const lowerName = basename.toLowerCase();
    let kind = lowerName.endsWith('.pdf') ? 'pdf' : (
      lowerName.endsWith('.zip') || lowerName.endsWith('.zipx') ? 'zip' : ''
    );
    if (!kind && basename.includes('.')) continue;

    const sizes = localZipEntrySizes(entry);
    const pathLabel = [...sourceChain, ...parts].join(' → ');
    const unsafeReason = localZipSafetyReason(sizes, context.remaining);
    if (unsafeReason) {
      context.issues.push(`${pathLabel}：${unsafeReason}`);
      continue;
    }

    context.remaining -= sizes.uncompressed;
    let bytes;
    try {
      bytes = await entry.async('uint8array');
    } catch (error) {
      context.issues.push(`${pathLabel}：${localArchiveErrorMessage(error)}`);
      continue;
    }

    if (!kind) {
      if (hasPDFSignature(bytes)) kind = 'pdf';
      else if (hasZIPSignature(bytes)) kind = 'zip';
      else continue;
    }

    if (kind === 'zip') {
      try {
        await extractZipLevel(bytes, [...sourceChain, ...parts], depth + 1, context);
      } catch (error) {
        context.issues.push(localArchiveErrorMessage(error));
      }
      continue;
    }

    const filename = lowerName.endsWith('.pdf') ? basename : `${basename}.pdf`;
    const file = new File([bytes], filename, { type: 'application/pdf' });
    file._invoiceKey = `sha256:${await invoiceContentHash(bytes)}`;
    file._invoiceSource = [...sourceChain, ...parts].join(' / ');
    context.files.push(file);
  }
}

function localZipEntrySizes(entry) {
  const compressed = Number(entry?._data?.compressedSize);
  const uncompressed = Number(entry?._data?.uncompressedSize);
  return {
    compressed: Number.isFinite(compressed) && compressed >= 0 ? compressed : -1,
    uncompressed: Number.isFinite(uncompressed) && uncompressed >= 0 ? uncompressed : -1,
  };
}

function localZipSafetyReason(sizes, remaining) {
  if (sizes.uncompressed < 0 || sizes.compressed < 0) return '无法验证文件大小，已安全跳过';
  if (sizes.uncompressed > IP_LOCAL_ZIP_MAX_ENTRY_BYTES) return '文件解压后超过 32MB，已跳过';
  if (sizes.uncompressed > remaining) return '压缩包累计解压内容超过 64MB，后续文件已跳过';
  if (sizes.uncompressed > 0 && (
    sizes.compressed === 0 || sizes.uncompressed / sizes.compressed > IP_LOCAL_ZIP_MAX_RATIO
  )) return '压缩比超过安全上限，已跳过';
  return '';
}

function hasPDFSignature(bytes) {
  return bytes.length >= 5 && bytes[0] === 0x25 && bytes[1] === 0x50 &&
    bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
}

function hasZIPSignature(bytes) {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b &&
    ((bytes[2] === 0x03 && bytes[3] === 0x04) ||
     (bytes[2] === 0x05 && bytes[3] === 0x06) ||
     (bytes[2] === 0x07 && bytes[3] === 0x08));
}

async function invoiceContentHash(bytes) {
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
    return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('').slice(0, 32);
  }
  let hash = 2166136261;
  for (const value of bytes) hash = Math.imul(hash ^ value, 16777619) >>> 0;
  return `fallback-${hash.toString(16).padStart(8, '0')}-${bytes.length}`;
}

function localArchiveErrorMessage(error) {
  const message = String(error?.message || error || '压缩包读取失败');
  if (/encrypted|password|加密/i.test(message)) return '压缩包已加密，无法读取';
  if (/not a zip|corrupt|central directory|signature/i.test(message)) return '不是有效 ZIP 或文件已损坏';
  return message;
}

async function ensureJSZip() {
  if (globalThis.JSZip) return globalThis.JSZip;
  if (!jsZipLoadPromise) {
    jsZipLoadPromise = (async () => {
      for (const url of IP_JSZIP_URLS) {
        try {
          await loadExternalScript(url);
          if (globalThis.JSZip) return globalThis.JSZip;
        } catch (_) {
          // Try the next trusted CDN.
        }
      }
      throw new Error('本地解压组件加载失败，请检查网络后重试');
    })().catch(error => {
      jsZipLoadPromise = null;
      throw error;
    });
  }
  return jsZipLoadPromise;
}

function loadExternalScript(url) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-ip-src="${url}"]`);
    if (existing) {
      if (globalThis.JSZip || existing.dataset.ipState === 'loaded') resolve();
      else {
        existing.addEventListener('load', resolve, { once: true });
        existing.addEventListener('error', reject, { once: true });
      }
      return;
    }
    const script = document.createElement('script');
    script.src = url;
    script.dataset.ipSrc = url;
    script.onload = () => {
      script.dataset.ipState = 'loaded';
      resolve();
    };
    script.onerror = () => {
      script.remove();
      reject(new Error(`组件加载失败：${url}`));
    };
    document.head.appendChild(script);
  });
}

function generateThumbnail(file, maxW, maxH) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement('canvas');
      let w = img.width, h = img.height;
      const scale = Math.min(maxW / w, maxH / h, 1);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.7));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('load failed')); };
    img.src = url;
  });
}

// ============== 结果展示 ==============
function renderResult() {
  const el = document.getElementById('ipResult');
  const total = STATE.files.length;
  const selectedCount = STATE.files.filter(f => !!f._selected).length;
  const totalSize = STATE.files.reduce((s, f) => s + f.size, 0);

  let html = `
    <div class="ip-summary" id="ipSummary">
      <span class="badge bg-success">${selectedCount}/${total} 个文件</span>
      <span class="text-muted">${formatSize(totalSize)}</span>
      <label class="ms-auto me-2 small" style="cursor:pointer;user-select:none;">
        <input type="checkbox" id="ipSelectAll" data-action="toggle-all" ${selectedCount === total ? 'checked' : ''}
               style="accent-color:var(--ip-primary);"> 全选
      </label>
      <div class="btn-group btn-group-sm">
        <button type="button" class="btn btn-outline-secondary" data-action="clear-all" title="清空全部文件">
          <i class="bi bi-eraser"></i>
        </button>
        <button type="button" class="btn btn-outline-danger" data-action="delete-selected" title="删除勾选">
          <i class="bi bi-trash"></i> 删除选中
        </button>
        <button type="button" class="btn btn-outline-primary" data-action="print-all" title="批量自动打印">
          <i class="bi bi-printer"></i> 批量打印
        </button>
        <button type="button" class="btn btn-outline-success" data-action="export-zip" title="导出 ZIP">
          <i class="bi bi-download"></i> 导出 ZIP
        </button>
      </div>
    </div>
    <div class="my-3 p-3 border rounded"><div class="d-flex flex-wrap gap-2 align-items-center"><label>打印金额下限（元） <input id="ipThreshold" type="number" min="0" step="0.01" value="${STATE.threshold}" style="width:85px"></label><button class="btn btn-outline-secondary btn-sm" data-action="filter-amount">按金额筛选打印</button><button class="btn btn-outline-success btn-sm" data-action="archive-all">归档全部原件及筛选清单</button><button class="btn btn-outline-primary btn-sm" data-action="save-retained">保存全部票据到报销助手</button></div><div class="small text-muted mt-2">金额留空为待确认；筛选只改变打印选择。保存包含未勾选的小额票据。原 ZIP 请下载归档后保留。</div></div>
    <div class="ip-grid">
  `;

  STATE.files.forEach((f, i) => {
    const checked = f._selected ? 'checked' : '';
    const deselected = checked ? '' : ' deselected';
    const safeName = escapeHTML(f.name);
    const safeMeta = escapeHTML(f.source ? `${f.sizeStr} · 来源：${f.source}` : f.sizeStr);
    const thumbHTML = f.dataUrl
      ? `<img src="${f.dataUrl}" alt="">`
      : `<i class="bi ${f.type === 'pdf' ? 'bi-file-pdf ip-thumb-icon pdf' : 'bi-file-image ip-thumb-icon img'}"></i>`;

    html += `
      <div class="ip-card${deselected}" id="ipCard${i}">
        <input type="checkbox" class="ip-cb" ${checked} data-action="toggle-file" data-index="${i}" aria-label="选择 ${safeName}">
        <div class="ip-thumb">${thumbHTML}</div>
        <div class="ip-info">
          <div class="ip-name" title="${safeName}">${safeName}</div>
          <div class="ip-meta" title="${safeMeta}">${safeMeta}</div>
          <label class="small">票面合计 <input type="number" min="0" step="0.01" data-invoice-amount="${i}" value="${escapeHTML(f.confirmedAmount??'')}" placeholder="待确认" style="width:100px" aria-label="票面合计 ${safeName}"></label>
          <div class="ip-btns mt-1">
            <button type="button" class="btn btn-outline-secondary btn-sm" data-action="print-one" data-index="${i}" title="打印">
              <i class="bi bi-printer"></i> 打印
            </button>
            <button type="button" class="btn btn-outline-secondary btn-sm" data-action="download-one" data-index="${i}" title="下载">
              <i class="bi bi-download"></i>
            </button>
            <button type="button" class="btn btn-outline-danger btn-sm" data-action="remove-file" data-index="${i}" title="删除">
              <i class="bi bi-x-lg"></i>
            </button>
          </div>
        </div>
      </div>`;
  });

  html += '</div>';
  el.innerHTML = html;
  el.classList.remove('hidden');
  document.getElementById('ipEmpty').classList.add('hidden');
  const selectAll = document.getElementById('ipSelectAll');
  if (selectAll) selectAll.indeterminate = selectedCount > 0 && selectedCount < total;
}

function filterAmounts(){const t=Number(document.getElementById('ipThreshold').value);if(!Number.isFinite(t)||t<0){showToast('请输入有效阈值','warn');return}STATE.threshold=t;STATE.files.forEach(f=>{f._selected=f.confirmedAmount!==undefined&&f.confirmedAmount!==''&&Number(f.confirmedAmount)>=t&&!isDefaultDeselectedFromArchive({_invoiceSource:f.source,name:f.name});});renderResult();showToast('金额待确认的票据已保留，请核对后勾选','info');}
async function archiveAll(){try{await ensureJSZip();const zip=new JSZip();for(const [i,item] of STATE.originals.entries())zip.file(`原始压缩包/${i+1}_${item.name}`,item.file);for(const [i,f] of STATE.files.entries())zip.file(`提取结果/${i+1}_${f.name}`,await(await fetch(f.blobUrl)).blob());zip.file('清单.json',JSON.stringify(STATE.files.map(f=>({name:f.name,source:f.source,amount:f.confirmedAmount??null,print_selected:f._selected})),null,2));const url=URL.createObjectURL(await zip.generateAsync({type:'blob'}));const a=document.createElement('a');a.href=url;a.download='发票完整归档.zip';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}catch(e){showToast('归档失败，请重试','warn');}}
async function saveRetained(){
  const button=document.querySelector('[data-action="save-retained"]');if(button.disabled)return;
  const csrf=document.querySelector('meta[name="csrf-token"]')?.content||'';
  const api=async(url,options={})=>{const r=await fetch(url,{...options,headers:{'X-CSRFToken':csrf,...options.headers}});const d=await r.json();if(!r.ok)throw new Error(d.error||'保存失败');return d;};
  try{button.disabled=true;const d=await api('/tools/reimbursement/api/bootstrap');STATE.retentionOffice=d.offices[0]?.id;
    let panel=document.getElementById('ipRetentionOptions');
    if(!panel){panel=document.createElement('div');panel.id='ipRetentionOptions';panel.className='my-3';panel.innerHTML='<label>归属周期 <select id="ipRetentionPeriod"></select></label> <label>用途 <select id="ipRetentionKind"><option value="toll">零散过路费</option><option value="fuel">加油票</option></select></label> <label>发生月 <input type="month" id="ipRetentionMonth"></label> <button class="btn btn-primary btn-sm" id="ipConfirmRetention">确认上传并留存全部原件</button>';document.getElementById('ipResult').prepend(panel);document.getElementById('ipRetentionPeriod').innerHTML=d.periods.map(p=>`<option value="${p.id}">${escapeHTML(p.name)}</option>`).join('');document.getElementById('ipConfirmRetention').addEventListener('click',()=>importRetained(api));showToast('请选择归属周期、用途和发生月，再确认上传','info');}
  }catch(e){showToast(e.message,'warn');}finally{button.disabled=false;}
}
async function importRetained(api){const button=document.getElementById('ipConfirmRetention');button.disabled=true;const period=Number(document.getElementById('ipRetentionPeriod').value),kind=document.getElementById('ipRetentionKind').value,occurrence=document.getElementById('ipRetentionMonth').value;let saved=0;
  try{if(!period||!occurrence)throw new Error('请先创建报销周期，并填写发生月');for(const f of STATE.files){if(f.importedFor===`${period}:${kind}`)continue;if(f.size>20*1024*1024)throw new Error('报销助手单文件最大 20MB，请单独处理大文件');const fd=new FormData();fd.append('file',await(await fetch(f.blobUrl)).blob(),f.name);const u=await api('/tools/reimbursement/upload',{method:'POST',headers:toolRequestHeaders(),body:fd});const confirmed=kind==='toll'&&f.confirmedAmount!==undefined&&f.confirmedAmount!=='';
    await api('/tools/reimbursement/api/invoices',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({period_id:period,document_kind:kind,inclusion_policy:'retain',occurrence_month:occurrence,amount_confirmed:confirmed,print_selected:kind==='fuel'?f._selected:(confirmed&&f._selected),total_amount:confirmed?f.confirmedAmount:'',file_url:u.original_url,file_name:u.original_name,file_size:u.size,office_id:STATE.retentionOffice})});f.importedFor=`${period}:${kind}`;saved++;showProgress(Math.round(saved/STATE.files.length*100),'正在留存 '+saved+' 张');}showToast('全部票据已留存，可在报销助手查看及打印','info');}
  catch(e){showToast(`已保存 ${saved} 张；${e.message}。保留页面后重试可继续`,'warn');}finally{button.disabled=false;hideProgress();}
}

// ============== 打印引擎 ==============
// 批量打印采用 pdf-lib（CDN）将选中的 PDF + 图片合并为一份 PDF，
// 然后一次性 window.print() — 用户只需点一次"打印"按钮。

/** 懒加载 pdf-lib CDN（~400KB，仅在首次批量打印时加载） */
let _pdfLibReady = null;
function ensurePdfLib() {
  if (_pdfLibReady) return _pdfLibReady;
  _pdfLibReady = new Promise((resolve, reject) => {
    if (typeof PDFLib !== 'undefined') { resolve(PDFLib); return; }
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js';
    s.onload = () => resolve(window.PDFLib);
    s.onerror = () => reject(new Error('pdf-lib 加载失败，请检查网络'));
    document.head.appendChild(s);
  });
  return _pdfLibReady.catch(error => {
    _pdfLibReady = null;
    throw error;
  });
}

/** 根据文件名后缀判断图片 MIME（用于 pdf-lib embedJpg / embedPng） */
function guessImageFormat(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  return ext === 'png' ? 'png' : 'jpg';  // pdf-lib 只支持 jpg/png
}

/**
 * 将所有选中的 PDF + 图片合并为一份 PDF（客户端内存完成）。
 * 进度回调：({step, current, total}) => {}
 */
async function mergeIntoOnePDF(selectedFiles, onProgress) {
  const PDFLib = await ensurePdfLib();
  const { PDFDocument, PageSizes } = PDFLib;
  const merged = await PDFDocument.create();
  const total = selectedFiles.length;

  // 先去重 — 收集所有 blob 字节避免重复 fetch（同名同大小用缓存）
  const blobCache = new Map();

  for (let i = 0; i < selectedFiles.length; i++) {
    const f = selectedFiles[i];
    onProgress({ step: 'processing', current: i + 1, total, name: f.name });

    try {
      const cacheKey = f.name + '|' + f.size;
      let arrayBuf;
      if (blobCache.has(cacheKey)) {
        arrayBuf = blobCache.get(cacheKey);
      } else {
        const resp = await fetch(f.blobUrl);
        arrayBuf = await resp.arrayBuffer();
        blobCache.set(cacheKey, arrayBuf);
      }

      if (f.type === 'pdf') {
        onProgress({ step: 'merging_pdf', current: i + 1, total, name: f.name });
        const srcDoc = await PDFDocument.load(arrayBuf);
        const pageCount = srcDoc.getPageCount();
        if (pageCount === 0) continue;
        const pages = await merged.copyPages(srcDoc, srcDoc.getPageIndices());
        pages.forEach(p => merged.addPage(p));
      } else {
        onProgress({ step: 'embedding_image', current: i + 1, total, name: f.name });
        let image;
        const fmt = guessImageFormat(f.name);
        try {
          if (fmt === 'png') {
            image = await merged.embedPng(arrayBuf);
          } else {
            image = await merged.embedJpg(arrayBuf);
          }
        } catch (embedErr) {
          // 有时 MIME 和实际格式不匹配，换一种试试
          try {
            image = fmt === 'png'
              ? await merged.embedJpg(arrayBuf)
              : await merged.embedPng(arrayBuf);
          } catch (e2) {
            console.warn('无法嵌入图片:', f.name, embedErr, e2);
            continue;
          }
        }

        // 用图片原始尺寸建页，不超过 A4（595×842 point）
        const A4_W = PageSizes.A4[0];
        const A4_H = PageSizes.A4[1];
        let pw = image.width;
        let ph = image.height;

        // 超 A4 则等比缩放
        const scale = Math.min(1, A4_W / pw, A4_H / ph);
        pw = Math.round(pw * scale);
        ph = Math.round(ph * scale);

        const page = merged.addPage([pw, ph]);
        page.drawImage(image, { x: 0, y: 0, width: pw, height: ph });
      }
    } catch (e) {
      console.warn('合并失败:', f.name, e);
      onProgress({ step: 'skip', current: i + 1, total, name: f.name, error: e.message });
    }
  }

  onProgress({ step: 'saving', current: total, total });
  const bytes = await merged.save();
  return new Blob([bytes], { type: 'application/pdf' });
}

/** 单份打印（直接打开 PDF 或图片） */
function printOne(idx) {
  const f = STATE.files[idx];
  if (!f || !f.blobUrl) return;
  openPrintWindow(f);
}

/**
 * 批量一键打印：合并 → 一次 print 对话框
 * PDF + 图片 全部塞进一份 PDF，用户只点一次"打印"。
 */
async function printAll() {
  const selected = STATE.files.filter(f => !!f._selected);
  if (selected.length === 0) { showToast('没有选中的文件', 'warn'); return; }

  // 单个文件直接打
  if (selected.length === 1) {
    printOne(STATE.files.indexOf(selected[0]));
    return;
  }

  if (PRINTING) { showToast('正在处理中，请稍候…', 'warn'); return; }
  PRINTING = true;

  const summaryEl = document.getElementById('ipSummary');
  const origHTML = summaryEl ? summaryEl.innerHTML : '';

  try {
    // 先加载 pdf-lib（首次会并行 CDN 下载）
    setSummaryBusy('正在加载合并引擎…');
    await ensurePdfLib();

    // 合并
    const mergedBlob = await mergeIntoOnePDF(selected, (info) => {
      if (info.step === 'saving') {
        setSummaryBusy('正在保存合并文档…');
        showProgress(100, `正在保存合并文档…`);
      } else if (info.step === 'skip') {
        setSummaryBusy(`跳过 ${info.name}（${info.error}）`, 'warn');
      } else {
        const pct = Math.round(info.current / info.total * 90); // 留 10% 给 saving
        showProgress(pct, `合并中 ${info.current}/${info.total}: ${info.name}`);
        setSummaryBusy(`合并中 ${info.current}/${info.total}`);
      }
    });

    // 生成合并 PDF 的 Blob URL
    setSummaryBusy('正在准备打印…');
    showProgress(100, '正在打开打印对话框…');
    const url = URL.createObjectURL(mergedBlob);

    // 打开合并后的 PDF 打印页
    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      showToast('浏览器拦截了弹出窗口，请允许弹出后重试', 'warn');
      URL.revokeObjectURL(url);
      return;
    }

    const safeUrl = url.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    win.document.write(`
      <!DOCTYPE html><html><head><title>发票批量打印 — 共 ${selected.length} 份</title><meta charset="utf-8"><style>
        *{margin:0;padding:0;}
        html,body{width:100%;height:100%;overflow:hidden;background:#525659;}
        embed{width:100%;height:100%;border:none;}
        @media print{html,body{background:#fff;} embed{width:100%;height:100%;}}
      </style></head><body>
      <embed src="${safeUrl}" type="application/pdf" width="100%" height="100%">
      <script>
        var printed=false;
        function doPrint(){if(!printed){printed=true;window.print();}}
        var e=document.querySelector('embed');
        if(e)e.addEventListener('load',function(){setTimeout(doPrint,800);});
        setTimeout(function(){if(!printed)doPrint();},4000);
      <\/script>
      </html>`);
    win.document.close();

    win.onafterprint = function () {
      win.close();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    };

    setSummaryBusy('已打开打印对话框 — 请点击打印', 'ok');
    setTimeout(restoreSummaryPanel, 3000);

  } catch (e) {
    showToast('合并失败: ' + (e.message || '未知错误'), 'warn');
    restoreSummaryPanel();
  } finally {
    PRINTING = false;
    hideProgress();
  }
}

let PRINTING = false;  // 防重复点击

function setSummaryBusy(msg, tone) {
  const el = document.getElementById('ipSummary');
  if (!el) return;
  const bg = tone === 'warn' ? '#fff3cd' : tone === 'ok' ? '#d1e7dd' : '#eaf6ef';
  el.innerHTML = `<span class="text-muted small"><i class="bi bi-hourglass-split"></i> ${msg}</span>`;
  el.style.background = bg;
}

function restoreSummaryPanel() {
  const el = document.getElementById('ipSummary');
  if (!el) return;
  const total = STATE.files.length;
  const selectedCount = STATE.files.filter(f => !!f._selected).length;
  const totalSize = STATE.files.reduce((s, f) => s + f.size, 0);

  el.className = 'ip-summary';
  el.style.background = '';
  el.innerHTML = `
    <span class="badge bg-success">${selectedCount}/${total} 个文件</span>
    <span class="text-muted">${formatSize(totalSize)}</span>
    <label class="ms-auto me-2 small" style="cursor:pointer;user-select:none;">
      <input type="checkbox" id="ipSelectAll" data-action="toggle-all" ${selectedCount === total ? 'checked' : ''}
             style="accent-color:var(--ip-primary);"> 全选
    </label>
    <div class="btn-group btn-group-sm">
      <button type="button" class="btn btn-outline-secondary" data-action="clear-all" title="清空全部文件">
        <i class="bi bi-eraser"></i>
      </button>
      <button type="button" class="btn btn-outline-danger" data-action="delete-selected" title="删除勾选">
        <i class="bi bi-trash"></i> 删除选中
      </button>
      <button type="button" class="btn btn-outline-primary" data-action="print-all" title="一键批量合并打印">
        <i class="bi bi-printer"></i> 批量打印
      </button>
      <button type="button" class="btn btn-outline-success" data-action="export-zip" title="导出 ZIP">
        <i class="bi bi-download"></i> 导出 ZIP
      </button>
    </div>`;
  const selectAll = document.getElementById('ipSelectAll');
  if (selectAll) selectAll.indeterminate = selectedCount > 0 && selectedCount < total;
}

/** 为单个文件打开打印窗口（PDF embed / 图片 img + window.print） */
function openPrintWindow(f) {
  const win = window.open('', '_blank', 'width=900,height=650');
  if (!win) { showToast('请允许弹出窗口以打印文件', 'warn'); return null; }

  const escapedUrl = f.blobUrl.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  const safeTitle = escapeHTML(f.name);

  if (f.type === 'pdf') {
    win.document.write(`
      <!DOCTYPE html><html><head><title>${safeTitle}</title><meta charset="utf-8"><style>
        *{margin:0;padding:0;}
        html,body{width:100%;height:100%;overflow:hidden;background:#525659;}
        embed{width:100%;height:100%;border:none;}
        @media print{html,body{background:#fff;} embed{width:100%;height:100%;}}
      </style></head><body>
      <embed src="${escapedUrl}" type="application/pdf" width="100%" height="100%">
      <script>var p=false;function d(){if(!p){p=true;window.print();}}
      var e=document.querySelector('embed');if(e)e.addEventListener('load',function(){setTimeout(d,600);});
      setTimeout(function(){if(!p)d();},3000);<\/script>
      </html>`);
  } else {
    win.document.write(`
      <!DOCTYPE html><html><head><title>${safeTitle}</title><meta charset="utf-8"><style>
        *{margin:0;padding:0;}
        body{display:flex;justify-content:center;align-items:center;min-height:100vh;background:#f5f5f5;}
        img{max-width:98vw;max-height:98vh;object-fit:contain;box-shadow:0 2px 12px rgba(0,0,0,.15);}
        @media print{body{background:#fff;} img{max-width:100%;max-height:100%;box-shadow:none;}}
      </style></head><body><img src="${escapedUrl}"></body>
      <script>window.onload=function(){setTimeout(function(){window.print();},400);};<\/script>
      </html>`);
  }
  win.document.close();
  win.onafterprint = function () { win.close(); };
  return win;
}

// ============== 导出 ==============
function downloadOne(idx) {
  const f = STATE.files[idx];
  if (!f || !f.blobUrl) return;
  const a = document.createElement('a');
  a.href = f.blobUrl;
  a.download = f.name;
  a.click();
}

async function exportZip() {
  const selected = STATE.files.filter(f => !!f._selected);
  if (selected.length === 0) { showToast('没有选中的文件', 'warn'); return; }

  try {
    await ensureJSZip();
  } catch (error) {
    showToast(error.message, 'warn');
    return;
  }

  if (selected.length === 1) { downloadOne(STATE.files.indexOf(selected[0])); return; }

  showProgress(0, '打包中…');
  const zip = new JSZip();
  const names = {};
  const total = selected.length;

  for (let i = 0; i < selected.length; i++) {
    const f = selected[i];
    if (!f.blobUrl) continue;
    showProgress(Math.round((i + 1) / total * 100), `打包中 ${i + 1}/${total}`);
    try {
      const resp = await fetch(f.blobUrl);
      const blob = await resp.blob();
      let name = f.name;
      names[name] = (names[name] || 0) + 1;
      if (names[name] > 1) {
        const dot = name.lastIndexOf('.');
        name = dot > 0 ? name.slice(0, dot) + `_${names[name] - 1}` + name.slice(dot) : name + `_${names[name] - 1}`;
      }
      zip.file(name, blob);
    } catch (e) {
      console.warn('Failed to add', f.name, e);
    }
  }

  try {
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(zipBlob);
    const a = document.createElement('a');
    a.href = url; a.download = '发票文件.zip'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`已导出 ${selected.length} 个文件`, 'info');
  } catch (e) {
    showToast('打包失败: ' + e.message, 'warn');
  } finally {
    hideProgress();
  }
}

// ============== 选择控制 ==============
function toggleAll(cb) {
  STATE.files.forEach(f => { f._selected = cb.checked; });
  document.querySelectorAll('.ip-cb').forEach(c => c.checked = cb.checked);
  document.querySelectorAll('.ip-card').forEach(el => el.classList.toggle('deselected', !cb.checked));
  refreshSummary();
}

function onToggle(idx, checked) {
  if (!STATE.files[idx]) return;
  STATE.files[idx]._selected = checked;
  document.getElementById('ipCard' + idx)?.classList.toggle('deselected', !checked);
  const allCbs = document.querySelectorAll('.ip-cb');
  const allSel = document.getElementById('ipSelectAll');
  if (allSel) {
    allSel.checked = Array.from(allCbs).every(c => c.checked);
    allSel.indeterminate = Array.from(allCbs).some(c => c.checked) && !allSel.checked;
  }
  refreshSummary();
}

function deleteSelected() {
  const toDelete = STATE.files.filter(f => f._selected);
  if (toDelete.length === 0) { showToast('请先勾选要删除的文件', 'warn'); return; }
  toDelete.forEach(f => { if (f.blobUrl) { URL.revokeObjectURL(f.blobUrl); f.blobUrl = null; } });
  STATE.files = STATE.files.filter(f => !f._selected);

  if (STATE.files.length === 0) {
    hideResultPanel();
    renderQueue();
    showToast(`已删除 ${toDelete.length} 个文件`, 'info');
    return;
  }
  renderResult();
  showToast(`已删除 ${toDelete.length} 个文件`, 'info');
}

/** 单独删除一张卡片 */
function removeFile(idx) {
  const f = STATE.files[idx];
  if (!f) return;
  if (f.blobUrl) { URL.revokeObjectURL(f.blobUrl); f.blobUrl = null; }
  STATE.files.splice(idx, 1);
  if (STATE.files.length === 0) {
    hideResultPanel();
    renderQueue();
    showToast('已删除文件', 'info');
    return;
  }
  renderResult();
  showToast('已删除文件', 'info');
}

function refreshSummary() {
  const total = STATE.files.length;
  const selected = STATE.files.filter(f => f._selected).length;
  const badge = document.querySelector('#ipSummary .badge');
  if (badge) badge.textContent = `${selected}/${total} 个文件`;
}

// ============== 进度 ==============
let _hideProgressTimer = null;
function showProgress(pct, text) {
  clearTimeout(_hideProgressTimer);
  document.getElementById('ipProgressWrap').classList.remove('hidden');
  document.getElementById('ipProgressBar').style.width = pct + '%';
  document.getElementById('ipProgressText').textContent = text;
}
function hideProgress() {
  clearTimeout(_hideProgressTimer);
  _hideProgressTimer = setTimeout(() => {
    document.getElementById('ipProgressWrap').classList.add('hidden');
  }, 800);
}
