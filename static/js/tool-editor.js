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
