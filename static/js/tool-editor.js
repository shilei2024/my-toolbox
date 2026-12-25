(() => {
  const area = document.querySelector('.tp-editor');
  if (!area) return;

  const feedback = document.createElement('span');
  feedback.className = 'tp-notice';
  feedback.setAttribute('role', 'status');
  area.append(feedback);
  let timer;
  function notify(message) {
    clearTimeout(timer);
    feedback.textContent = message;
    timer = setTimeout(() => { feedback.textContent = ''; }, 2400);
  }

  let pending = false;
  let uncertain = null;
  area.addEventListener('input', () => { uncertain = null; });
  area.addEventListener('click', event => {
    if (event.detail > 1 && event.target.closest('button.btn:not([data-copy])')) {
      event.stopImmediatePropagation();
      event.preventDefault();
    }
  }, true);

  window.submitEditor = async (url, body) => {
    if (pending) return;
    const headers = uncertain || toolRequestHeaders();
    pending = true;
    area.setAttribute('aria-busy', 'true');
    const focused = document.activeElement;
    const controls = [...area.querySelectorAll('button:enabled, input:enabled, select:enabled, textarea:enabled:not([readonly])')];
    controls.forEach(button => { button.disabled = true; });
    clearTimeout(timer);
    feedback.textContent = '正在处理…';
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 120000);
    try {
      const response = await fetch(url, {
        method:'POST', body, signal:controller.signal, headers:{Accept:'application/json', ...headers}
      });
      const data = await response.json();
      uncertain = response.status === 409 || response.status >= 500 ? headers : null;
      return data;
    } catch {
      uncertain = headers;
      return {error:'结果未确认，请核对剩余次数。修改输入后将作为新操作提交。'};
    } finally {
      clearTimeout(timeout);
      feedback.textContent = '';
      controls.forEach(button => { button.disabled = false; });
      if (document.activeElement === document.body && area.contains(focused)) focused.focus({preventScroll:true});
      area.removeAttribute('aria-busy');
      pending = false;
    }
  };

  area.querySelectorAll('[data-copy]').forEach(button => {
    const target = document.getElementById(button.dataset.copy);
    if (!button.textContent.trim()) button.setAttribute('aria-label', '复制' + button.closest('tr').cells[0].textContent);
    button.addEventListener('click', async () => {
      const text = target.value ?? target.innerText;
      if (!text || text === '—') return notify('暂无可复制的结果');
      try {
        await navigator.clipboard.writeText(text);
        notify('已复制');
      } catch {
        if (target.select) target.select();
        else window.getSelection()?.selectAllChildren(target);
        notify('请用系统复制命令复制所选内容');
      }
    });
  });
  area.querySelector('#clearBtn')?.addEventListener('click', () => {
    area.querySelectorAll('textarea,input[type=file],input[type=text]:not(#flags),#value').forEach(el => { el.value = ''; });
    area.querySelectorAll('.alert-danger,#result,#resultCard,#uuidResult,#decodedPreview,#fileResult').forEach(el => el.classList.add('d-none'));
    area.querySelectorAll('#stmtInfo,#mdPreview').forEach(el => el.replaceChildren());
    const first = [...area.querySelectorAll('textarea:not([readonly]),input:not([type=hidden])')].find(el => el.offsetWidth);
    first?.focus();
    notify('已清空');
  });
})();
