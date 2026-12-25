(() => {
  'use strict';
  const $ = (s, parent = document) => parent.querySelector(s);
  const all = (s, parent = document) => [...parent.querySelectorAll(s)];
  const root = document.documentElement;
  const {read, apply} = window.MavisAppearance;
  const keys = {mode:'mavis-ui-v2-theme', rail:'mavis-ui-v2-sidebar', pins:'mavis-ui-v2-pins'};
  function save(key,value) {
    try { localStorage.setItem(key, value); return true; } catch { return false; }
  }
  const toast = $('.mv-toast');
  let timer;
  function notify(text) {
    toast.textContent = text;
    clearTimeout(timer);
    timer = setTimeout(() => { toast.textContent = ''; }, 2400);
  }

  const themeMenu = $('.mv-dropdown');
  const themeToggle = $('summary', themeMenu);
  function reflectTheme() {
    const mode = root.dataset.mvMode;
    for (const option of all('[data-mode]',themeMenu)) {
      const selected = option.dataset.mode === mode;
      option.setAttribute('aria-pressed', selected);
      if (selected) themeToggle.replaceChildren($('svg', option).cloneNode(true));
    }
    const current = root.dataset.mvColor === 'dark' ? '深色' : '浅色';
    $('#mv-effective').textContent = '当前为' + current;
    themeToggle.setAttribute('aria-label', '外观主题，' + (mode === 'system' ? '跟随系统，' : '') + current);
  }
  function closeTheme() {
    themeMenu.open = false;
    themeToggle.focus({preventScroll:true});
  }
  reflectTheme();
  themeMenu.addEventListener('click', e => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    const mode = btn.dataset.mode;
    apply(mode, root.dataset.mvRail);
    if (!save(keys.mode,mode)) notify('当前页面已切换，浏览器未保存偏好');
    reflectTheme();
    closeTheme();
  });
  document.addEventListener('click', e => { if (!themeMenu.contains(e.target)) themeMenu.open = false; });
  themeMenu.addEventListener('focusout', e => { if (e.relatedTarget && !themeMenu.contains(e.relatedTarget)) themeMenu.open = false; });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (root.dataset.mvMode === 'system') { apply('system', root.dataset.mvRail); reflectTheme(); }
  });

  const rail = $('#mv-rail'), railButton = $('[data-mv=rail]'), shade = $('.mv-shade');
  const narrow = matchMedia('(max-width:880px)'), compact = matchMedia('(max-width:1260px)');
  let drawer = false;
  const behind = all('body > .mv-top, body > main, body > footer, body > .mv-dock, body > .skip-link');
  function syncRail() {
    const folded = root.dataset.mvRail === 'collapsed' || (root.dataset.mvRail === 'auto' && compact.matches);
    const expanded = narrow.matches ? drawer : !folded;
    railButton.setAttribute('aria-expanded', expanded);
    railButton.dataset.tip = expanded ? '折叠导航' : '展开导航';
    railButton.setAttribute('aria-label', railButton.dataset.tip);
    rail.inert = narrow.matches && !drawer;
    root.classList.toggle('mv-folded', !narrow.matches && folded);
    root.classList.toggle('mv-open', drawer);
    shade.hidden = !drawer;
    behind.forEach(el => { el.inert = drawer; });
    if (drawer) {
      rail.setAttribute('role','dialog');
      rail.setAttribute('aria-modal','true');
    } else {
      rail.removeAttribute('role');
      rail.removeAttribute('aria-modal');
    }
  }
  function hideRail(returnFocus = true) {
    if (!drawer) return;
    drawer = false;
    syncRail();
    if (returnFocus) railButton.focus({preventScroll:true});
  }
  function resize() {
    const hadFocus = rail.contains(document.activeElement);
    hideRail(false);
    syncRail();
    if (hadFocus) railButton.focus({preventScroll:true});
  }
  syncRail();
  for (const query of [narrow,compact]) query.addEventListener('change', resize);
  shade.onclick = () => hideRail();
  railButton.onclick = () => {
    if (narrow.matches) {
      drawer = true;
      syncRail();
      $('[data-mv=close-rail]').focus();
    } else {
      const choice = root.classList.contains('mv-folded') ? 'expanded' : 'collapsed';
      root.dataset.mvRail = choice;
      save(keys.rail,choice);
      syncRail();
    }
  };
  rail.addEventListener('click', e => {
    if (drawer && e.target.closest('a')) {
      hideRail(false);
      const target = e.target.closest('a').hash;
      const dest = target && document.getElementById(target.slice(1));
      (dest || $('#main-content')).focus({preventScroll:true});
    }
  });

  const search = $('#mv-search'), manage = $('#mv-manage');
  const input = $('input', search), results = $('.mv-results', search), category = $('select',search);
  const tools = all('[data-key]', results);
  const byKey = new Map(tools.map(item => [item.dataset.key, item]));
  // Use only server-rendered, authorized destinations. Never build URLs from storage or input.
  const entries = [...tools];
  function addDestinations() {
    const urls = new Set(tools.map(el=>el.href));
    for (const item of all('#mv-primary a,.mv-personal a,#mv-account a')) {
      if (urls.has(item.href)) continue;
      urls.add(item.href);
      entries.push(item.cloneNode(true));
    }
  }
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[\s_-]/g,'');
  let index, labels;
  const buildIndex = () => entries.map(el => {
    const shortcuts = Object.entries(JSON.parse(el.dataset.shortcuts || '{}'));
    return {
      el, shortcuts, name:normalize(el.textContent),
      match:normalize([el.dataset.match, el.dataset.key, el.dataset.category, labels.get(el.dataset.category),
        ...shortcuts.map(([,words])=>words)].join('|'))
    };
  });
  function destination(item,term) {
    if (!term) return item.el;
    const action = item.shortcuts.find(([,words]) =>
      words.split(' ').some(word => word && term.includes(normalize(word))));
    if (!action) return item.el;
    // A task-specific link must never mutate the source used by pinned tools.
    const link = item.el.cloneNode(true);
    link.hash = action[0];
    return link;
  }
  const feedback = $('#mv-search-feedback');
  let matches = [], cursor = 0;
  function highlight(position) {
    if (!matches.length) {
      feedback.textContent = '没有匹配的工具，请换个关键词。';
      return;
    }
    matches[cursor]?.classList.remove('mv-selected');
    cursor = (position + matches.length) % matches.length;
    matches[cursor].classList.add('mv-selected');
    const item = matches[cursor];
    feedback.textContent = `${item.textContent.trim()}，第 ${cursor + 1} 项，共 ${matches.length} 项`;
    const bounds = results.getBoundingClientRect(), box = item.getBoundingClientRect();
    if (box.top < bounds.top) results.scrollTop += box.top - bounds.top;
    else if (box.bottom > bounds.bottom) results.scrollTop += box.bottom - bounds.bottom;
  }
  function find() {
    const term = normalize(input.value);
    if (!index) {
      labels = new Map([...category.options].map(option => [option.value,option.textContent]));
      addDestinations();
      index = buildIndex();
    }
    const filtered = index.filter(x => (!category.value || x.el.dataset.category === category.value)
      && (x.name.includes(term) || x.match.includes(term)));
    filtered.sort((a,b) => Number(b.name.includes(term)) - Number(a.name.includes(term)));
    matches = filtered.map(x => destination(x,term));
    for (const el of entries) el.classList.remove('mv-selected');
    results.replaceChildren(...matches);
    $('#mv-no-results').hidden = matches.length !== 0;
    highlight(0);
  }
  input.oninput = find;
  category.onchange = find;
  input.onkeydown = e => {
    if (e.isComposing || !matches.length) return;
    if (e.key === 'Enter') { e.preventDefault(); matches[cursor].click(); }
    if (['ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();
      highlight(cursor + (e.key === 'ArrowDown' ? 1 : -1));
    }
  };
  function modal(dialog) {
    hideRail();
    themeMenu.open = false;
    if (dialog === manage && !choices.childElementCount) buildChoices();
    dialog.showModal();
    if (dialog === search) { input.value = ''; category.value = ''; find(); input.focus(); }
  }
  for (const dialog of all('#mv-overlays dialog')) {
    dialog.addEventListener('click', e => {
      if (e.target.closest('a')) dialog.close();
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    });
  }

  const pinList = $('#mv-pins');
  function readPins() {
    try {
      const ids = JSON.parse(read(keys.pins));
      return new Set(Array.isArray(ids) ? ids.filter(id => byKey.has(id)) : []);
    } catch { return new Set(); }
  }
  let pins = readPins();
  const choices = $('.mv-results', manage);
  function buildChoices() {
    for (const item of tools) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mv-nav-item';
      btn.dataset.pin = item.dataset.key;
      btn.append(...item.cloneNode(true).childNodes);
      choices.append(btn);
    }
    if (!tools.length) choices.textContent = '暂无可固定的工具。';
    syncPins();
  }
  function syncPins() {
    pinList.replaceChildren();
    for (const id of pins) {
      const link = byKey.get(id).cloneNode(true);
      link.classList.remove('mv-selected');
      pinList.append(link);
    }
    if (!pins.size) {
      const add = document.createElement('button');
      add.type = 'button';
      add.dataset.mv = 'manage';
      add.textContent = '＋ 添加常用工具';
      pinList.append(add);
    }
    for (const button of all('.mv-ui [data-pin]')) {
      const id = button.dataset.pin;
      const active = pins.has(id);
      button.setAttribute('aria-pressed',active);
      button.dataset.tip = active ? '取消固定' : '固定到常用工具';
      button.setAttribute('aria-label', button.dataset.tip + ' ' + byKey.get(id).textContent.trim());
    }
    window.dispatchEvent(new Event('mavis:pins'));
  }
  syncPins();
  window.addEventListener('storage', e => {
    if (!e.key || e.key === keys.pins) { pins = readPins(); syncPins(); }
    if (!e.key || [keys.mode,keys.rail].includes(e.key)) { apply(); reflectTheme(); syncRail(); }
  });
  document.addEventListener('click', e => {
    const button = e.target.closest('button[data-mv],button[data-pin]');
    if (!button) return;
    const id = button.dataset.pin;
    if (id && byKey.has(id)) {
      if (pins.has(id)) pins.delete(id); else pins.add(id);
      const stored = save(keys.pins, JSON.stringify([...pins]));
      syncPins();
      if (!manage.open) notify(!stored ? '仅本页有效，浏览器未保存' : pins.has(id) ? '已固定到常用工具' : '已取消固定');
      return;
    }
    switch (button.dataset.mv) {
      case 'find': modal(search); break;
      case 'manage': modal(manage); break;
      case 'account': modal($('#mv-account')); break;
      case 'close': button.closest('dialog').close(); break;
      case 'dismiss': button.closest('.mv-message').remove(); break;
      case 'close-rail': hideRail(); break;
    }
  });

  const tip = $('.mv-tip');
  function clearTip() { tip.hidden = true; }
  function showTip(e) {
    const el = e.target.closest('.mv-ui [data-tip]');
    if (!el || el.closest('dialog,.mv-dock') || (el.closest('.mv-rail') && !root.classList.contains('mv-folded'))) return;
    if (e.type === 'pointerover' && e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    tip.textContent = el.dataset.tip;
    tip.hidden = false;
    tip.style.left = Math.max(6, Math.min(innerWidth-tip.offsetWidth-8, rect.left)) + 'px';
    tip.style.top = (rect.bottom + tip.offsetHeight + 6 < innerHeight ? rect.bottom + 5 : rect.top - tip.offsetHeight - 5) + 'px';
  }
  for (const event of ['pointerover','focusin']) document.addEventListener(event,showTip);
  for (const event of ['pointerout','focusout','click','scroll']) document.addEventListener(event,clearTip,true);
  document.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape') {
      clearTip();
      // Native search inputs otherwise consume the first Escape to clear their text.
      if (search.open) {
        e.preventDefault();
        search.close();
        return;
      }
      if (themeMenu.open) closeTheme();
      if (drawer) hideRail();
    }
    if (drawer && e.key === 'Tab') {
      const items = all('a, button',rail).filter(el => el.offsetWidth);
      const edge = e.shiftKey ? 0 : items.length-1;
      if (document.activeElement === items[edge]) {
        e.preventDefault();
        items[e.shiftKey ? items.length-1 : 0].focus();
      }
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' &&
        !e.defaultPrevented && !$('dialog[open], .modal.show') &&
        !e.target.closest('textarea,input,[contenteditable=true]')) {
      e.preventDefault();
      modal(search);
    }
  });
})();
