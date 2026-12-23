// Only reserve the collapsed layout if this enhancement actually loaded.
document.documentElement.classList.add('mv-users-init');
document.addEventListener('DOMContentLoaded', () => {
  document.documentElement.classList.remove('mv-users-init');
  const table = document.getElementById('mv-users');
  if (!table) return;
  const filter = document.querySelector('[data-user-filter]');
  const groups = Array.from(table.tBodies);
  for (const group of groups) {
    const toggle = group.querySelector('[aria-controls]');
    const panel = document.getElementById(toggle.getAttribute('aria-controls'));
    toggle.hidden = false;
    panel.hidden = true;
    toggle.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
      toggle.textContent = panel.hidden ? '管理' : '收起';
    });
  }
  filter.hidden = false;
  filter.querySelector('input').addEventListener('input', event => {
    const term = event.target.value.trim().toLowerCase();
    let visible = 0;
    for (const group of groups) {
      group.hidden = !group.querySelector('th').innerText.toLowerCase().includes(term);
      if (!group.hidden) visible++;
    }
    filter.querySelector('small').textContent = term ? '匹配 ' + visible + ' 个账号' : '';
  });

  const dialog = document.getElementById('mv-confirm');
  if (!dialog?.showModal || !HTMLFormElement.prototype.requestSubmit) return;
  let pending;
  const submitted = new WeakSet();
  let confirmed;
  for (const form of table.querySelectorAll('form[data-confirm]')) {
    // The original delete confirmation remains available without dialog support.
    form.addEventListener('submit', event => {
      if (confirmed === form) {
        confirmed = undefined;
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      if (pending || submitted.has(form)) return;
      const {account, delta, plan} = form.elements;
      const details = account ? account.selectedOptions[0].text + ' ' + delta.value : plan?.value;
      dialog.querySelector('[data-target]').textContent = form.closest('[data-user]').dataset.user;
      dialog.querySelector('#confirm-copy').textContent = [form.dataset.confirm, details].filter(Boolean).join(' · ');
      dialog.returnValue = '';
      pending = {form, button:event.submitter};
      dialog.showModal();
    }, true);
  }
  dialog.addEventListener('close', () => {
    const action = pending;
    pending = undefined;
    if (!action || dialog.returnValue !== 'accept') return;
    const {form, button} = action;
    if (!form.checkValidity()) return;
    submitted.add(form);
    // Submit the original, already validated POST fields and CSRF token once.
    confirmed = form;
    const fallback = form.onsubmit;
    form.onsubmit = null;
    try {
      form.requestSubmit(button || undefined);
      if (button) button.disabled = true;
    } finally {
      confirmed = undefined;
      form.onsubmit = fallback;
    }
  });
}, { once: true });
