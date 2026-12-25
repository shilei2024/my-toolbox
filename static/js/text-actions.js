// Plain text utilities only. No network, persistence or HTML interpretation.
(() => {
  const panel = document.querySelector('.tp-editor');
  const input = panel?.querySelector('textarea:not([readonly])');
  if (!input) return;
  const output = panel.querySelector('textarea[readonly]');
  const bar = document.createElement('div');
  bar.className = 'edit-tools';
  bar.innerHTML = `<div class="tp-actions">
    <output aria-live="polite"></output>
    <button type="button" data-edit="reuse">结果作输入</button>
    <button type="button" data-edit="undo" disabled>撤销操作</button>
    <button type="button" data-edit="copy">复制输入</button>
    <button type="button" data-edit="find" aria-expanded="false">查找替换</button>
    <button type="button" data-edit="compare">对比</button>
    </div>
    <div class="tp-actions" hidden>
      <input type="text" class="form-control" placeholder="查找文字" aria-label="查找文字">
      <input type="text" class="form-control" placeholder="替换为" aria-label="替换为">
      <button type="button" data-edit="next">下一个</button>
      <button type="button" data-edit="replace">全部替换</button>
    </div>
    <details><summary>与另一份文本对比 · 本机处理</summary>
      <textarea class="form-control" rows="4" autocomplete="off" spellcheck="false" aria-label="对照文本" placeholder="粘贴对照文本后点“对比”"></textarea>
    </details>
    <pre tabindex="0" hidden></pre><small role="status"></small>`;
  panel.prepend(bar);
  input.autocomplete='off';
  input.spellcheck=false;
  const [find, replacement] = bar.querySelectorAll('input');
  const btn = name => bar.querySelector('[data-edit='+name+']');
  const stats = bar.querySelector('output'), info = bar.querySelector('small');
  const diff = bar.querySelector('pre');
  const from = panel.querySelector('#fromFormat');
  const to = panel.querySelector('#toFormat');
  const history = [];
  let timer, worker, previousFormat;
  const src = document.currentScript.dataset.worker;
  const readResult = () => output ? output.value : panel.querySelector('#mdPreview')?.innerText;
  if(!output && !panel.querySelector('#mdPreview')){
    btn('reuse').hidden = true;
  }
  function refresh() {
    clearTimeout(timer);
    diff.hidden = true;
    diff.textContent = info.textContent = '';
    worker?.terminate();
    worker = null;
    timer = setTimeout(()=>{
      const text = input.value;
      if(text.length < 50000) {
        stats.textContent = Array.from(text).length+' 字符 · '+(text?text.split('\n').length:0)+' 行';
        return;
      }
      stats.textContent = text.length+' UTF-16 单元';
      if(window.Worker){
        worker = new Worker(src);
        worker.onmessage = e => {stats.textContent = e.data;worker.terminate();worker=null;};
        worker.postMessage(text);
      }
    },160);
  }
  function remember(){
    if(history.length>=6 || input.value.length>500000) history.length=0;
    history.push([input.value,from?.value]);
    btn('undo').disabled=false;
  }
  function write(text) {
    input.value=text;
    input.dispatchEvent(new Event('input',{bubbles:true}));
    input.focus();
  }
  input.addEventListener('input',refresh);
  panel.querySelector('#clearBtn')?.addEventListener('click',()=>{
    remember();
    find.value=replacement.value='';
    refresh();
  },true);
  btn('undo').onclick=()=>{
    const [text,format]=history.pop();
    if(from)from.value=format;
    write(text);
    btn('undo').disabled=!history.length;
  };
  btn('find').onclick=()=>{
    const box=find.parentElement;
    box.hidden=!box.hidden;
    btn('find').setAttribute('aria-expanded',String(!box.hidden));
    if(!box.hidden)find.focus();
  };
  btn('next').onclick=()=>{
    if(!find.value)return find.focus();
    let i=input.value.indexOf(find.value,input.selectionEnd);
    if(i<0)i=input.value.indexOf(find.value);
    if(i<0){info.textContent='未找到';return;}
    input.focus();
    input.setSelectionRange(i,i+find.value.length);
  };
  btn('replace').onclick=()=>{
    const key=find.value, value=input.value, sub=replacement.value;
    if(!key)return find.focus();
    let count=0;
    for(let pos=0;(pos=value.indexOf(key,pos))>=0;pos+=key.length)count++;
    if(!count){info.textContent='未找到';return;}
    if(value.length+count*(sub.length-key.length)>5000000){
      info.textContent='替换结果过大，请分段操作。';return;
    }
    remember();
    write(value.replaceAll(key,()=>sub));
    info.textContent='已替换 '+count+' 处';
  };
  btn('copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(input.value);info.textContent='已复制输入';}
    catch{input.select();info.textContent='请用系统复制命令';}
  };
  btn('reuse').onclick=()=>{
    const text=readResult();
    if(!text || (to && !previousFormat)){info.textContent='请先生成文本结果';return;}
    remember();
    if(from)from.value=previousFormat;
    write(text);
  };
  panel.addEventListener('converted',e=>{previousFormat=e.detail;});
  btn('compare').onclick=()=>{
    if(!diff.hidden){diff.hidden=true;return;}
    const raw=bar.querySelector('details').open ? bar.querySelector('textarea').value : readResult();
    if(!raw){info.textContent='请先生成结果';return;}
    const a=input.value.split('\n',2001),b=raw.split('\n',2001),rows=[];
    for(let i=0;i<Math.min(2000,Math.max(a.length,b.length)) && rows.length<100;i++){
      if(a[i]!==b[i])rows.push((i+1)+' − '+(a[i]??'').slice(0,240)+'\n  + '+(b[i]??'').slice(0,240));
    }
    diff.textContent='按行号比较前 2000 行，显示前 100 处，每行最多 240 字符\n'+(rows.join('\n')||'所查范围无差异');
    diff.hidden=false;
  };
  input.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='Enter' && input.id!=='mdInput'){
      e.preventDefault();
      const decode = location.hash === '#decodeBtn' && panel.querySelector('#decodeBtn');
      (decode || panel.querySelector('.btn-primary'))?.click();
    }
  });
  window.addEventListener('pagehide',()=>{
    clearTimeout(timer);worker?.terminate();history.length=0;
    input.value=bar.querySelector('textarea').value=find.value=replacement.value=diff.textContent='';
    if(output)output.value='';
  });
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  function openAction() {
    if (location.hash === '#compare') {
      bar.querySelector('details').open = true;
      bar.querySelector('textarea').focus();
    }
    if (location.hash === '#replace' && find.parentElement.hidden) btn('find').click();
    if (location.hash === '#decodeBtn') panel.querySelector('#decodeBtn')?.focus();
  }
  window.addEventListener('hashchange',openAction);
  openAction();
  refresh();
})();
