// One key per explicit action. Transport replay must keep the same headers.
function toolRequestHeaders() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return {
    'X-Workspace': document.querySelector('.mv-tool-page').dataset.workspace,
    'Idempotency-Key': Array.from(bytes, n => n.toString(16).padStart(2, '0')).join('')
  };
}

// Adapt the existing server form fields without changing request payloads.
(() => {
  const page = document.querySelector('.mv-tool-page');
  if (!page) return;
  page.querySelectorAll('label.form-label:not([for])').forEach((label, index) => {
    const field = label.nextElementSibling;
    if (field?.matches('input,select,textarea')) {
      field.id ||= 'tp-field-' + index;
      label.htmlFor = field.id;
    }
  });

  const invoice = page.querySelector('#ipUploadZone');
  if (invoice) {
    invoice.tabIndex = 0;
    invoice.setAttribute('role', 'button');
    invoice.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        invoice.click();
      }
    });
  }

  const input = page.querySelector('.tp-drop input');
  if (!input) return;
  const {form} = input;
  const drop = input.parentElement;
  const list = page.querySelector('#fileList');
  const urls = [];
  let files = [];
  let moving = null;

  function update() {
    const selection = new DataTransfer();
    files.forEach(file => selection.items.add(file));
    input.files = selection.files;
    urls.splice(0).forEach(url => URL.revokeObjectURL(url));
    list.replaceChildren();
    files.forEach(render);
    input.dispatchEvent(new Event('filesupdated'));
    page.querySelector('#result').classList.add('d-none');
    page.querySelector('#errorBox').classList.add('d-none');
  }
  function move(from, to) {
    files.splice(to, 0, ...files.splice(from, 1));
    update();
    list.children[to].focus();
  }
  function render(file, index) {
    const row = document.createElement('li');
    row.tabIndex = -1;
    function add(tag, text) {
      const el = document.createElement(tag);
      el.textContent = text;
      row.append(el);
      return el;
    }
    function button(label, symbol, action, disabled = false) {
      const btn = add('button', symbol);
      btn.type = 'button';
      btn.title = label;
      btn.setAttribute('aria-label', label + ' ' + file.name);
      btn.disabled = disabled;
      btn.addEventListener('click', action);
    }
    add('span', String(index + 1).padStart(2, '0'));
    const preview = /^(application\/pdf|image\/(png|jpeg|gif|webp|bmp))$/.test(file.type);
    const name = add(preview ? 'a' : 'b', file.name);
    name.title = file.name;
    if (preview) {
      name.href = URL.createObjectURL(file);
      urls.push(name.href);
      name.target = '_blank';
      name.rel = 'noopener';
      name.title += ' · 本地预览';
      name.draggable = false;
    }
    add('small', Math.ceil(file.size / 1024) + ' KB');
    if (input.multiple) {
      row.draggable = true;
      row.addEventListener('dragstart', e => {
        moving = index;
        e.dataTransfer.setData('text/plain', String(index));
      });
      row.addEventListener('dragend', () => { moving = null; });
      row.addEventListener('dragover', e => e.preventDefault());
      row.addEventListener('drop', e => {
        e.preventDefault();
        if (moving !== null) move(moving, index);
        moving = null;
      });
      button('上移', '↑', () => move(index, index - 1), !index);
      button('下移', '↓', () => move(index, index + 1), index === files.length - 1);
    }
    button('移除', '×', () => {
      files.splice(index, 1);
      update();
      (list.children[index] || list.lastElementChild || input).focus();
    });
    list.append(row);
  }
  function select(incoming) {
    if (!incoming.length) return;
    if (!input.multiple && incoming.length > 1) {
      const error = page.querySelector('#errorBox');
      error.textContent = '请一次选择一个文件。';
      error.classList.remove('d-none');
      return;
    }
    files = input.multiple ? files.concat([...incoming]) : [...incoming];
    update();
  }
  input.addEventListener('change', () => select(input.files));
  drop.addEventListener('dragover', e => {
    e.preventDefault();
    drop.classList.add('is-drag');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('is-drag'));
  drop.addEventListener('drop', e => {
    e.preventDefault();
    drop.classList.remove('is-drag');
    select(e.dataTransfer.files);
  });
  form.addEventListener('reset', () => queueMicrotask(() => {
    files = [];
    update();
    form.querySelectorAll('select,input:checked').forEach(el => el.dispatchEvent(new Event('change')));
    form.querySelectorAll('input[type=range],#ranges').forEach(el => el.dispatchEvent(new Event('input')));
    input.focus();
  }));
})();
