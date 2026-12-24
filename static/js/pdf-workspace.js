// This script is only loaded on compatible PDF routes.
(() => {
  const root = document.querySelector('.pw');
  const $ = selector => root.querySelector(selector);
  const form = $('form');
  const tabs = [...root.querySelectorAll('[data-action]')];
  const input = $('input[type="file"]');
  const submit = $('#submitBtn');
  const list = $('#fileList');
  const versions = $('#pw-versions');
  const page = root.closest('article');
  const quota = page.querySelector('.tp-usage strong');
  const status = $('#busy');
  const cancel = $('#pw-cancel');
  const lookup = $('#pw-status');
  const csrf = form.elements.csrf_token.value;
  const headers = {'X-CSRFToken': csrf, 'X-Workspace': root.dataset.owner, Accept: 'application/json'};
  const limit = Number(root.dataset.limit);
  const count = Number(root.dataset.count);
  const size = n => n >= 1048576 ? (n / 1048576).toFixed(2) + ' MB' : Math.ceil(n / 1024) + ' KB';
  const mobile = () => matchMedia('(max-width:680px)').matches || navigator.deviceMemory <= 2;
  let active = $('[aria-current]');
  let pending, unknown, moving, previewUrl, viewed, number, timer;
  const merge = () => active.dataset.action === 'pdf_merge';
  const route = () => tabs.find(t => t.pathname === location.pathname.replace(/\/$/, ''));
  const key = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), x => x.toString(16).padStart(2, '0')).join('');

  class FileSession {
    items = [];
    queue = [];
    current = null;
    batches = [];
    get sources() { return merge() ? this.queue : this.current ? [this.current] : []; }
    add(files) {
      const incoming = Array.from(files);
      if (!incoming.length) return;
      if (incoming.some(f => !/\.pdf$/i.test(f.name) || !f.size)) return error('请选择非空 PDF 文件。');
      if (this.items.filter(x => x.file).length + incoming.length > count)
        return error('原件最多 ' + count + ' 份，请先移除部分文件。');
      if (this.items.filter(x => x.file).reduce((n,x) => n+x.size,0) + incoming.reduce((n,f) => n+f.size,0) > limit)
        return error('所选原件合计过大，请先移除部分文件。');
      const added = incoming.map(file => ({file, name:file.name, size:file.size}));
      this.items.push(...added);
      this.queue.push(...added);
      this.current = added[0];
      $('#result').hidden = true;
      clearPreview();
      draw();
      if (!merge() && added.length > 1) status.textContent = '一次处理一份，请在当前输入中选择。';
    }
    remove(item) {
      this.queue = this.queue.filter(x => x !== item);
      if (item.file) this.items = this.items.filter(x => x !== item);
      if (this.current === item) this.current = this.items.find(x => x !== item) || null;
      clearPreview();
      draw();
      input.focus();
    }
    move(from,to) {
      if (from === null || to < 0 || to >= this.queue.length) return;
      this.queue.splice(to,0,this.queue.splice(from,1)[0]);
      draw();
      list.children[to].querySelector('button').focus();
    }
  }
  let session = new FileSession();

  function error(message = '') {
    $('#errorBox').textContent = message;
    $('#errorBox').hidden = !message;
  }
  function button(text, action, label, disabled = false) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = text;
    el.disabled = disabled;
    if (label) el.setAttribute('aria-label',label);
    el.onclick = action;
    return el;
  }
  function row(item,i) {
    const el = document.createElement('li');
    const name = document.createElement('b');
    name.textContent = (merge() ? (i+1) + '. ' : '') + item.name;
    const info = document.createElement('small');
    info.textContent = size(item.size) + (item.page_count ? ' · ' + item.page_count + ' 页' : '');
    el.append(name,info,button('预览',() => preview(item), '预览 ' + item.name));
    if (merge()) {
      el.draggable = true;
      el.ondragstart = e => { moving = i; e.dataTransfer.setData('text/plain',String(i)); };
      el.ondragend = () => { moving = null; };
      el.ondragover = e => e.preventDefault();
      el.ondrop = e => { e.preventDefault(); session.move(moving,i); moving = null; };
      el.append(button('↑',() => session.move(i,i-1),'上移 ' + item.name,!i),
                button('↓',() => session.move(i,i+1),'下移 ' + item.name,i === session.queue.length-1));
    }
    if (merge() || item.file) el.append(button('×',() => session.remove(item),'移除 ' + item.name));
    return el;
  }
  function draw() {
    error();
    status.textContent = '';
    input.required = false;
    input.name = merge() ? 'pdfs' : 'pdf';
    input.multiple = merge();
    const files = session.sources;
    list.replaceChildren(...files.map(row));
    $('#dropzone').classList.toggle('pw-compact', !!session.items.length);
    $('#dropzone small').textContent = merge() ? '2–' + count + ' 份 PDF · 可拖动排序' : 'PDF · 一次处理一份';
    $('#dropzone strong').firstChild.textContent = session.items.length ? '拖放添加，或' : '拖放文件到这里，或';
    $('#pw-source').hidden = session.items.length < 2 && !session.batches.length;
    versions.replaceChildren(...session.items.map((x,i) => new Option((x.file ? '原件 · ' : '')+x.name,i,false,x===session.current)));
    $('#pw-add').hidden = !merge();
    $('#pw-add').disabled = !session.current || files.includes(session.current);
    $('#resetBtn').hidden = !session.items.length;
    submit.disabled = files.length < (merge()?2:1) || !!pending || !!unknown;
    if (quota) quota.textContent = active.dataset.left;
    const sum = files.reduce((n,f) => n + f.size,0);
    if (files.length > count || sum > limit) {
      error('输入合计超过文件数量或体积上限，请移除部分文件。');
      submit.disabled = true;
    }
  }
  function activate(tab, push = false) {
    if (!tab || pending || unknown) return;
    active = tab;
    const {title,action,verb} = tab.dataset;
    tabs.forEach(t => t === tab ? t.setAttribute('aria-current','page') : t.removeAttribute('aria-current'));
    root.querySelectorAll('fieldset').forEach(p => {
      p.hidden = p.disabled = p.dataset.panel !== action;
    });
    if (merge() && session.current && !session.queue.includes(session.current)) {
      session.queue.unshift(session.current);
    }
    form.action = tab.pathname + '/process';
    page.dataset.id = action;
    page.querySelector('h1').textContent = title;
    page.querySelector('.tp-glyph').replaceChildren(tab.querySelector('svg').cloneNode(true));
    document.querySelector('.mv-crumb strong').textContent = title;
    document.title = title + document.title.slice(document.title.indexOf(' — '));
    submit.textContent = verb;
    if (push && route() !== tab) history.pushState(null,'',tab.pathname);
    draw();
  }
  tabs.forEach(tab => tab.onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    activate(tab,true);
  });
  window.addEventListener('popstate', () => {
    if (pending || unknown) history.replaceState(null,'',active.pathname);
    else activate(route());
  });
  versions.onchange = () => {
    session.current = session.items[versions.value];
    clearPreview();
    draw();
    if (!merge()) showResult(session.current);
  };
  $('#pw-add').onclick = () => {
    if (session.current && !session.queue.includes(session.current)) session.queue.push(session.current);
    draw();
  };
  input.onchange = () => { session.add(input.files); input.value = ''; };
  const drop = $('#dropzone');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('is-drag'); };
  drop.ondragleave = () => drop.classList.remove('is-drag');
  drop.ondrop = e => {
    e.preventDefault();
    drop.classList.remove('is-drag');
    if (!pending && !unknown) session.add(e.dataTransfer.files);
  };
  if ($('#scopeCustom')) {
    function scope() {
      $('#ranges').disabled = $('#ranges').hidden = !$('#scopeCustom').checked;
      $('#ranges').required = !$('#ranges').disabled;
    }
    $('#scopeAll').onchange = $('#scopeCustom').onchange = scope;
    scope();
  }
  if ($('#opacityRange')) $('#opacityRange').oninput = e => {
    $('#opacityLabel').textContent = e.target.value + '%';
    $('#opacityInput').value = Math.round(2.55 * Number(e.target.value));
  };

  function clearPreview() {
    $('#resultPreview').replaceChildren();
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = null;
    viewed = null;
    $('#pw-view').hidden = true;
  }
  function preview(item, n=1) {
    clearPreview();
    viewed = item;
    number = n;
    $('#pw-view').hidden = false;
    $('#pw-view-name').textContent = item.name;
    $('#pw-pager').hidden = !!item.file;
    const area = $('#resultPreview');
    if (item.file) {
      previewUrl = URL.createObjectURL(item.file.slice(0,item.size,'application/pdf'));
      const link = document.createElement('a');
      link.href = previewUrl;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = '在本机查看 PDF 原件';
      if (!mobile() && navigator.pdfViewerEnabled) {
        const frame = document.createElement('iframe');
        frame.title = '原件预览';
        frame.src = previewUrl + '#view=FitH';
        area.append(frame);
      }
      area.append(link);
    } else {
      const img = new Image();
      img.alt = '正在载入第 ' + n + ' 页';
      img.onerror = () => { img.alt = '无法预览，请检查下载期限或下载查看。'; };
      img.onload = () => { img.alt = '第 ' + n + ' 页'; };
      img.src = item.url.replace('/download/', '/preview/') + '/' + n;
      area.append(img);
      $('#pw-counter').textContent = n + ' / ' + item.page_count;
      $('#pw-prev').disabled = n === 1;
      $('#pw-next').disabled = n === item.page_count;
    }
    $('#pw-view').scrollIntoView({block:'nearest'});
  }
  $('#pw-close').onclick = clearPreview;
  $('#pw-prev').onclick = () => preview(viewed, number-1);
  $('#pw-next').onclick = () => preview(viewed, number+1);
  function showResult(item) {
    $('#result').hidden = !item || !!item.file;
    if ($('#result').hidden) return;
    const {batch} = item;
    $('#pw-done').textContent = item.name + ' · ' + item.page_count + ' 页';
    const delta = batch.saved === undefined ? '' :
      ' · ' + size(batch.original_size) + ' → ' + size(item.size) +
      (batch.saved > 0 ? '，减少 ' + batch.saved_pct + '%' : '，体积未减小，建议保留原件');
    $('#pw-stats').textContent = size(item.size) + delta +
      ' · 已选作下一步输入，可切换上方功能。下载截止 ' + new Date(batch.expires*1000).toLocaleTimeString();
    $('#downloadLink').href = item.url;
    $('#pw-zip').hidden = !batch.archive;
    if (batch.archive) $('#pw-zip').href = batch.archive;
    $('#downloadLink').textContent = batch.archive ? '下载选中分段' : '下载结果';
    $('#downloadLink').download = item.name + '.pdf';
    $('#pw-preview').onclick = () => preview(item);
    const next = tabs.find(t => t.dataset.action === (batch.action === 'pdf_rotate' ? 'pdf_watermark' : 'pdf_rotate'));
    const go = $('#pw-continue');
    go.hidden = !next;
    if (next) {
      go.textContent = '继续' + next.dataset.title.replace('PDF ','') + ' →';
      go.onclick = () => {
        session.current = item;
        activate(next,true);
        next.focus();
        root.scrollIntoView({block:'start'});
      };
    }
    const parts = $('#pw-parts');
    parts.replaceChildren();
    if (batch.files.length > 1) {
      for (const part of batch.files) {
        const line = document.createElement('div');
        const link = document.createElement('a');
        link.href = part.url;
        link.download = part.name + '.pdf';
        link.textContent = part.label + ' · 下载';
        const use = button('选作输入',() => {
          session.current = part;
          clearPreview();
          draw();
          showResult(part);
        },'选择 ' + part.label,part === item);
        line.append(link, use);
        parts.append(line);
      }
    }
  }
  function finish(op,data) {
    if (pending !== op && unknown !== op) return;
    pending = unknown = null;
    lock(false);
    clearPreview();
    const step = session.batches.length + 1;
    const batch = {...data, ...op, action:active.dataset.action};
    session.batches.push(batch);
    active.dataset.left = data.remaining;
    for (const f of batch.files) {
      f.batch = batch;
      f.name = '步骤 ' + step + ' · ' + f.label;
      session.items.push(f);
    }
    session.current = batch.files[0];
    session.queue = [session.current];
    draw();
    showResult(session.current);
    $('#result').focus({preventScroll:true});
    $('#result').scrollIntoView({block:'nearest'});
  }
  function lock(locked) {
    for (const node of root.querySelectorAll('nav,fieldset,.tp-upload,#pw-source,#result,#pw-view')) node.inert = locked;
    submit.disabled = locked;
    $('#resetBtn').disabled = locked && !!pending;
    lookup.hidden = !unknown;
    cancel.hidden = !pending;
    cancel.disabled = false;
    form.setAttribute('aria-busy', String(!!pending));
    status.textContent = '';
  }
  async function operation(op,mode) {
    const response = await fetch(op.path + '/operation', {
      method:'POST',headers,body:new URLSearchParams({key:op.key,mode}),cache:'no-store'
    });
    if (!response.ok) throw Error('无法确认操作状态。');
    return response.json();
  }
  cancel.onclick = async () => {
    const op = pending;
    cancel.disabled = true;
    status.textContent = '正在请求取消…';
    try {
      const result = await operation(op,'cancel');
      if (pending === op) status.textContent = result.cancelled ? '等待处理停止…' : '操作正在提交，请等待结果。';
    } catch {
      if (pending === op) status.textContent = '取消请求未确认，请等待本次结果。';
    }
  };
  lookup.onclick = async () => {
    const op = unknown;
    try { finish(op,await operation(op,'status')); }
    catch { if (unknown === op) error('尚未查到结果。可稍后再查，或清空后重新开始。'); }
  };
  form.onsubmit = e => {
    e.preventDefault();
    if (pending || unknown || submit.disabled) return;
    const data = new FormData(form);
    data.delete(input.name);
    for (const item of session.sources) {
      data.append('source',item.file ? 'upload' : item.filename);
      if (item.file) data.append(input.name,item.file);
    }
    const sending = data.has(input.name);
    const op = pending = {key:key(),path:active.pathname};
    const xhr = new XMLHttpRequest();
    xhr.open('POST',form.action);
    xhr.timeout = 120000;
    for (const [h,v] of Object.entries(headers)) xhr.setRequestHeader(h,v);
    xhr.setRequestHeader('Idempotency-Key',op.key);
    xhr.responseType = 'json';
    error();
    lock(true);
    status.textContent = sending ? '正在上传…' : '正在校验输入…';
    xhr.upload.onprogress = event => {
      if (pending === op && sending && !cancel.disabled && event.lengthComputable)
        status.textContent = '上传 ' + Math.round(event.loaded/event.total*100) + '%';
    };
    xhr.upload.onload = () => {
      if (pending === op && !cancel.disabled) status.textContent = '已提交，等待处理结果…';
    };
    xhr.onloadend = () => {
      if (pending !== op) return;
      const result = xhr.response;
      if (xhr.status === 200 && result?.ok) return finish(op,result);
      pending = null;
      if (!xhr.status || !result || xhr.status >= 502) {
        unknown = op;
        lock(true);
        error('尚未确认处理结果，请先查询，避免重复计次。');
      } else {
        lock(false);
        draw();
        error(result.error?.message || result.error || '处理失败，请检查输入。');
      }
    };
    xhr.send(data);
  };

  function clear(release) {
    if (release) {
      for (const batch of session.batches) operation(batch,'release').catch(() => {});
    }
    clearPreview();
    session = new FileSession();
    unknown = pending = null;
    form.reset();
    $('#scopeAll')?.dispatchEvent(new Event('change'));
    $('#opacityRange')?.dispatchEvent(new Event('input'));
    $('#result').hidden = true;
    $('#pw-parts').replaceChildren();
    $('#downloadLink').removeAttribute('href');
    $('#pw-zip').removeAttribute('href');
    for (const selector of ['#pw-view-name','#pw-done','#pw-stats']) $(selector).textContent = '';
    $('#pw-preview').onclick = $('#pw-continue').onclick = null;
    lock(false);
    draw();
  }
  $('#resetBtn').onclick = () => {
    if (!session.batches.length && !unknown || confirm('清空原件和结果，并请求撤销本页下载。未确认的操作可能仍会完成。')) clear(true);
  };
  function expire() {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (pending) return expire();
      clear(false);
      status.textContent = '长时间未操作，本页文件已清空。';
    },600000);
  }
  for (const event of ['input','click','drop','keydown']) root.addEventListener(event,expire);
  window.addEventListener('pagehide', () => { clearTimeout(timer); clear(false); });
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !session.items.length) return;
    root.inert = true;
    root.style.visibility = 'hidden';
    try { await operation({key:'',path:active.pathname},'identity'); }
    catch { clear(false); error('登录状态无法确认，文件已清空，请刷新页面。'); }
    finally { root.inert = false; root.style.visibility = ''; }
  });
  activate(route() || active);
})();
