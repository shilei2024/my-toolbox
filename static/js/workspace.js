(() => {
  const $ = s => document.querySelector(s);
  const weave = $('.mv-weave');
  if (weave) {
    const lines = document.createDocumentFragment();
    for (let i = 0; i < 62; i++) {
      const a = i * Math.PI / 31;
      const cx = 165 + 71 * Math.cos(a), cy = 97 + 41 * Math.sin(a);
      const ellipse = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
      const geometry = {cx, cy, rx: 44 + 17 * Math.cos(3*a), ry: 28 + 10 * Math.sin(2*a),
        transform: 'rotate(' + (a * 180/Math.PI + 36) + ' ' + cx + ' ' + cy + ')'};
      Object.entries(geometry).forEach(([name, value]) => ellipse.setAttribute(name, value));
      lines.append(ellipse);
    }
    weave.append(lines);
  }

  const tabs = [...document.querySelectorAll('.mv-tabs a')];
  const cards = [...document.querySelectorAll('.mv-tool')];
  const library = $('#tool-library');
  const views = [...document.querySelectorAll('.mv-views button')];
  function layout(view) {
    library.classList.toggle('mv-list', view === 'list');
    views.forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.mv === view));
  }
  layout(MavisAppearance.read('mavis-ui-v2-view') === 'list' ? 'list' : 'grid');
  views.forEach(btn => btn.onclick = () => {
    layout(btn.dataset.mv);
    try { localStorage.setItem('mavis-ui-v2-view', btn.dataset.mv); } catch { /* session only */ }
  });
  function filter(navigate) {
    const active = tabs.find(a => a.hash === location.hash) || tabs[0];
    tabs.forEach(a => {
      if (a === active) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    const pinned = active.hash === '#pinned';
    for (const card of cards) {
      card.hidden = pinned ? !card.querySelector('[data-pin][aria-pressed=true]')
        : active !== tabs[0] && card.closest('section').id !== active.hash.slice(1);
    }
    $('#pinned').hidden = !pinned || cards.some(card => !card.hidden);
    if (navigate) {
      library.scrollIntoView();
      active.scrollIntoView({block:'nearest', inline:'nearest'});
    }
  }
  function navigate() {
    if (!location.hash || !tabs.some(a => a.hash === location.hash)) return;
    filter(true);
  }
  addEventListener('hashchange', () => { if (!location.hash) filter(false); else navigate(); });
  addEventListener('mavis:pins', () => filter(false));
  tabs.forEach(tab => tab.addEventListener('click', e => {
    if (tab.hash === location.hash) { e.preventDefault(); filter(true); }
  }));
  filter(false);
  if (location.hash) requestAnimationFrame(navigate);
  const links = [...document.querySelectorAll('.mv-nav-item[href="/"], .mv-nav-item[href="/#tool-library"]')];
  const bar = $('.mv-top'), crumb = $('.mv-crumb strong');
  let lastLocation, scheduled = false;
  function markLocation() {
    scheduled = false;
    const inLibrary = library.getBoundingClientRect().top <= bar.offsetHeight + 45;
    if (inLibrary === lastLocation) return;
    lastLocation = inLibrary;
    links.forEach(link => {
      if (Boolean(link.hash) === inLibrary) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    crumb.textContent = inLibrary ? '工具库' : '工作台';
  }
  function scheduleMark() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(markLocation);
  }
  addEventListener('scroll', scheduleMark, {passive:true});
  addEventListener('resize', scheduleMark);
  markLocation();

  const from = $('#fxFromCode'), to = $('#fxToCode');
  const formula = $('#fxFormula'), time = $('#rateTime');
  const refresh = $('[data-mv=refresh]');
  const pending = new Map();
  let generation = 0;
  function lookup(url) {
    if (!pending.has(url)) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const task = fetch(url, {signal:controller.signal}).then(response => {
        if (!response.ok) throw Error();
        return response.json();
      }).finally(() => {
        clearTimeout(timer);
        pending.delete(url);
      });
      pending.set(url, task);
    }
    return pending.get(url);
  }
  async function rate() {
    const id = ++generation;
    refresh.disabled = true;
    formula.classList.remove('mv-error');
    formula.setAttribute('aria-busy', 'true');
    time.textContent = '';
    formula.textContent = '正在获取汇率';
    formula.classList.add('mv-skeleton');
    try {
      const data = await lookup('/api/exchange-rate?from=' + from.textContent + '&to=' + to.textContent);
      if (id !== generation) return;
      if (!Number.isFinite(data.rate)) throw Error();
      const number = document.createElement('strong');
      number.id = 'rateValue';
      number.textContent = data.rate.toFixed(6);
      formula.replaceChildren('1 ' + from.textContent + ' = ',number,' ' + to.textContent);
      if (data.updated && Number.isFinite(Date.parse(data.updated))) {
        time.textContent = '更新于 ' + new Date(data.updated).toISOString().slice(0,10);
      }
      if (data.stale) time.textContent = '上次缓存 · ' + (time.textContent || '更新时间未知');
    } catch {
      if (id === generation) {
        formula.textContent = '汇率获取失败，请刷新重试';
        formula.classList.add('mv-error');
      }
    } finally {
      if (id === generation) {
        formula.removeAttribute('aria-busy');
        formula.classList.remove('mv-skeleton');
        refresh.disabled = false;
      }
    }
  }
  $('[data-mv=swap]').onclick = () => {
    [from.textContent, to.textContent] = [to.textContent, from.textContent];
    rate();
  };
  refresh.onclick = rate;
  let lastRefresh = 0;
  function refreshIfVisible() {
    if (document.hidden || Date.now() - lastRefresh < 300000) return;
    lastRefresh = Date.now();
    rate();
  }
  document.addEventListener('visibilitychange', refreshIfVisible);
  requestAnimationFrame(refreshIfVisible);
  setInterval(refreshIfVisible, 300000);
})();
