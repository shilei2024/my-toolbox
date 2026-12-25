(() => {
  const root = document.querySelector('.iw');
  const $ = s => root.querySelector(s);
  const form = $('form'), fields = form.elements, input = $('input[type=file]');
  const links = [...root.querySelectorAll('[data-key]')];
  const busy = $('#busy'), error = $('#errorBox'), drop = $('#dropzone');
  const pack = $('#pack'), submit = $('#submitBtn');
  const files = [], issued = [];
  let active, running = false, stop = false, timer;
  const kb = n => (n/1024).toFixed(1)+' KB';
  const headers = {Accept:'application/json','X-Workspace':root.dataset.owner};
  function el(tag,text='') {
    const item = document.createElement(tag);
    item.textContent = text;
    return item;
  }
  function button(text,fn) {
    const b = el('button',text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  // Reuse the visible image node. Never make a second upload for parameter edits.
  const canvas = $('#cropPreview'), hint = $('#cropHint');
  let previewTimer;
  function schedulePreview() {
    clearTimeout(previewTimer);
    canvas.hidden = true;
    hint.textContent = '';
    canvas.width = canvas.height = 0;
    if ($('#image-edit').open && files.length) previewTimer = setTimeout(preview, 120);
  }
  function preview() {
    const item = files.find(x=>x.selected);
    if (!item) return;
    const img = item.ref ? item.processed : item.thumb;
    if (!img?.naturalWidth) {
      hint.textContent = '暂时无法预览，请检查图片是否加载完成。';
      return;
    }
    const angle = Number(fields.rotate.value);
    const sw = img.naturalWidth, sh = img.naturalHeight;
    const [w,h] = angle%180 ? [sh,sw] : [sw,sh];
    const crop = fields.crop.value.trim();
    const rect = crop ? crop.split(',').map(s=>s.trim() ? Number(s) : NaN) : [0,0,w,h];
    const [x,y,width,height] = rect;
    if (rect.length!==4 || !rect.every(Number.isInteger) || x<0 || y<0 ||
        width<1 || height<1 || x+width>w || y+height>h) {
      hint.textContent = '裁剪区域无效，当前方向尺寸为 '+w+' × '+h+'。';
      return;
    }
    const edge = Number(fields.max_edge.value) || Math.max(width,height);
    const ratio = Math.min(1,edge/Math.max(width,height));
    const scale = Math.min(ratio,480/width,260/height);
    canvas.width = Math.max(1,Math.round(width*scale));
    canvas.height = Math.max(1,Math.round(height*scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (['jpg','bmp'].includes(fields.format.value)) {
      ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
    }
    ctx.scale(scale,scale);
    ctx.translate(w/2-x,h/2-y);
    ctx.rotate(angle*Math.PI/180);
    ctx.drawImage(img,-sw/2,-sh/2);
    canvas.hidden=false;
    hint.textContent = '本机预览 · '+item.file.name+' · 预计 '+
      Math.max(1,Math.round(width*ratio))+' × '+Math.max(1,Math.round(height*ratio))+' · 编码质量以导出为准';
  }
  $('#image-edit').addEventListener('toggle',schedulePreview);
  form.addEventListener('input', event => {
    if (event.target.closest('.iw-grid, #image-edit')) {
      files.forEach(item => { item.operation = null; });
    }
    schedulePreview();
  });
  function draw() {
    const list = $('#fileList'), result = $('#resultPreview');
    list.replaceChildren();
    result.replaceChildren();
    pack.querySelectorAll('[name=source]').forEach(n=>n.remove());
    drop.classList.toggle('pw-compact',!!files.length);
    files.forEach((item,i) => {
      const row = el('li'), label = el('label',item.file.name+' · '+kb(item.file.size));
      const check = el('input');
      check.type = 'checkbox';
      check.checked = item.selected;
      check.onchange = () => { item.selected = check.checked; update(); };
      label.prepend(check);
      const thumb = el('img');
      item.thumb = thumb;
      thumb.onload = schedulePreview;
      thumb.loading = 'lazy';
      thumb.src = item.preview;
      thumb.width = thumb.height = 44;
      thumb.style.objectFit = 'contain';
      thumb.alt = '';
      row.append(thumb,label,el('small',item.message || (item.ref?'输入为上次结果':'输入为原图')));
      if (item.ref) row.append(button('用原图',()=>{item.ref=null;item.operation=null;item.message='';draw();}));
      row.append(button('移除',()=>{URL.revokeObjectURL(item.preview);files.splice(i,1);draw();}));
      list.append(row);
      const data = item.result;
      if (!data) return;
      const pair = el('div');
      pair.className = 'iw-pair';
      const orig = el('div',item.file.name+' · '+kb(item.file.size));
      const after = el('div',data.width+' × '+data.height+' · '+kb(data.size)+
        (data.size>=item.file.size?' · 未变小':''));
      for (const [parent,url,title] of [[orig,item.preview,'原图'],[after,data.url,'结果']]) {
        const img = el('img');
        if (url === data.url) {
          item.processed = img;
          img.onload = schedulePreview;
        }
        img.alt = title;
        img.loading = 'lazy';
        img.src = url;
        parent.prepend(img);
      }
      const link = el('a','下载');
      link.id = result.children.length ? 'download-'+i : 'downloadLink';
      link.href = data.url;
      link.download = data.filename;
      after.append(link);
      pair.append(orig,after);
      result.append(pair);
      const ref = el('input');
      Object.assign(ref,{type:'hidden',name:'source',value:data.filename});
      pack.append(ref);
    });
    $('#result').hidden = !result.children.length;
    pack.hidden = result.children.length < 2;
    schedulePreview();
    update();
  }
  function update() {
    submit.disabled = running || !files.some(x=>x.selected);
  }
  function activate(link) {
    if (!link || running) return;
    const convert = link.dataset.key === 'image_convert';
    active = link;
    links.forEach(l=>l===link?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'));
    form.action = link.pathname+'/process';
    pack.action = link.pathname+'/export';
    input.name = convert?'file':'image';
    fields.format.disabled = !convert;
    fields.format.options[0].disabled = convert;
    if (!fields.format.value || !convert) fields.format.value = convert?'jpg':'';
    submit.textContent = convert?'开始转换':'压缩图片';
    const title = link.textContent.trim();
    document.querySelector('h1').textContent = document.querySelector('.mv-crumb strong').textContent = title;
    document.querySelector('.tp-glyph').replaceChildren(link.querySelector('svg').cloneNode(true));
    document.title = title+document.title.slice(document.title.indexOf(' — '));
    const quota = document.querySelector('.tp-usage strong');
    if (quota) quota.textContent = link.dataset.left;
    if (location.hash === '#image-edit') $('#image-edit').open = true;
    schedulePreview();
  }
  links.forEach(link=>link.onclick=e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();
    if(!running && link!==active){history.pushState(null,'',link.pathname);activate(link);}
  });
  const route = () => links.find(l=>l.pathname===location.pathname.replace(/\/$/,''));
  window.addEventListener('popstate',()=>running?history.replaceState(null,'',active.pathname):activate(route()));
  function add(selected) {
    if(running)return;
    error.textContent = '';
    if(files.length+selected.length>10) return error.textContent='最多选择 10 张图片。';
    for(const file of selected){
      if(!/\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name)||!file.size||file.size>Number(root.dataset.max)){
        error.textContent = '已跳过格式或大小不符合要求的图片。';continue;
      }
      files.push({file,selected:true,preview:URL.createObjectURL(file)});
    }
    draw();
  }
  input.required=false;
  input.multiple=true;
  $('#dropzone small').textContent='PNG / JPEG / WebP / GIF · 可多选，转换另支持 BMP';
  input.onchange=()=>{add(input.files);input.value='';};
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('is-drag');};
  drop.ondragleave=()=>drop.classList.remove('is-drag');
  drop.ondrop=e=>{e.preventDefault();drop.ondragleave();add(e.dataTransfer.files);};
  $('#stopQueue').onclick=()=>{stop=true;busy.textContent='当前图片处理后停止';};
  form.onsubmit=async e=>{
    e.preventDefault();
    if(running || submit.disabled)return;
    running=true;stop=false;
    error.textContent='';
    const queue=files.filter(x=>x.selected);
    const areas=root.querySelectorAll('nav,.tp-upload,.iw-grid,details,#result');
    areas.forEach(x=>x.inert=true);
    $('#stopQueue').hidden=queue.length<2;
    $('#resetBtn').disabled=true;
    update();
    let ok=0;
    for(const [i,item] of queue.entries()){
      if(stop)break;
      busy.textContent='正在处理 '+(i+1)+' / '+queue.length;
      const data=new FormData(form);
      data.delete(input.name);
      if(item.ref)data.set('source',item.ref);
      else data.set(input.name,item.file);
      try{
        if (!item.operation || item.operation.url !== form.action) {
          const bytes = crypto.getRandomValues(new Uint8Array(16));
          const key = Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('');
          item.operation = {url:form.action, key};
        }
        const r = await fetch(form.action, {
          method:'POST', body:data, headers:{...headers, 'Idempotency-Key':item.operation.key}
        });
        const d=await r.json();
        if(!files.includes(item))break;
        if (r.status < 500 && r.status !== 409) item.operation = null;
        if(!r.ok || !d.ok){
          item.message=d.error?.message||d.error||'处理失败';
          error.textContent=item.message+'。已有下载仍是上次成功结果。';
          if(r.status!==400)break;
          continue;
        }
        item.result=d;
        item.ref=d.filename;
        issued.push(d.filename);
        active.dataset.left=d.remaining;
        item.message='下次使用结果';
        ok++;
      }catch{error.textContent='结果未确认，请先检查额度，避免重复提交。';break;}
    }
    running=false;
    areas.forEach(x=>x.inert=false);
    $('#stopQueue').hidden=true;
    $('#resetBtn').disabled=false;
    busy.textContent='成功 '+ok+' / '+queue.length+(stop?' · 已停止':'');
    if(ok){fields.crop.value='';fields.rotate.value='0';fields.first_frame.checked=false;}
    activate(active);
    draw();
  };
  function clear(release){
    stop=true;
    files.splice(0).forEach(x=>URL.revokeObjectURL(x.preview));
    if(release)while(issued.length){
      const data=new FormData();
      data.set('csrf_token',fields.csrf_token.value);
      data.set('release','1');
      issued.splice(0,10).forEach(name=>data.append('source',name));
      fetch(pack.action,{method:'POST',headers,body:data}).catch(()=>{});
    }
    issued.length=0;
    form.reset();
    busy.textContent=error.textContent='';
    activate(active);
    draw();
  }
  $('#resetBtn').onclick=()=>clear(true);
  root.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();submit.click();}
  });
  for(const event of ['change','drop','click','keydown'])root.addEventListener(event,()=>{
    clearTimeout(timer); timer=setTimeout(()=>clear(false),600000);
  });
  window.addEventListener('pagehide',()=>clear(false));
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  activate(route());
  draw();
})();
