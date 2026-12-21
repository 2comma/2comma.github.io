/* TwoComma Chart: TradingView Advanced Chart widgets on gridstack cards.
   Tickers + layout + timeframe are kept in localStorage. Off-screen charts load lazily. */
(function () {
  'use strict';
  var root = document.documentElement;
  var KT = 'chart-tickers-v1', KL = 'chart-layout-v1', KI = 'chart-interval-v1';
  var COLS = 12, DEF_W = 4, DEF_H = 7;

  // id, label, name, TradingView symbol (verified to render in the free widget), category,
  // open = symbol for the "open on TradingView" link, note = badge on the card
  var DEFAULTS = [
    { id: 'BTC', name: 'Bitcoin', sym: 'BITSTAMP:BTCUSD', cat: 'crypto' },
    { id: 'HYPE', name: 'Hyperliquid', sym: 'BYBIT:HYPEUSDT', cat: 'crypto' },
    { id: 'MSTR', name: 'Strategy', sym: 'NASDAQ:MSTR', cat: 'stock' },
    { id: 'STRK', name: 'Strategy Strike preferred', sym: 'NASDAQ:STRK', cat: 'stock' },
    { id: 'TSLA', name: 'Tesla', sym: 'NASDAQ:TSLA', cat: 'stock' },
    { id: 'SPCX', name: 'SpaceX', sym: 'NASDAQ:SPCX', cat: 'stock' },
    { id: 'ANT', name: 'Anthropic', sym: 'NASDAQ:ANT', cat: 'stock' },
    { id: 'ORCL', name: 'Oracle', sym: 'NYSE:ORCL', cat: 'stock' },
    { id: 'AMZN', name: 'Amazon', sym: 'NASDAQ:AMZN', cat: 'stock' },
    { id: 'STRC', name: 'Strategy Stretch preferred', sym: 'NASDAQ:STRC', cat: 'stock' },
    { id: 'PURR', name: 'Hyperliquid Strategies', sym: 'NASDAQ:PURR', cat: 'stock' },
    { id: 'DXY', name: 'US Dollar Index', sym: 'CAPITALCOM:DXY', cat: 'macro' },
    { id: 'XRP', name: 'XRP', sym: 'BITSTAMP:XRPUSD', cat: 'crypto' },
    { id: 'SOL', name: 'Solana', sym: 'COINBASE:SOLUSD', cat: 'crypto' },
    { id: 'QQQ', name: 'Invesco QQQ', sym: 'NASDAQ:QQQ', cat: 'stock' },
    { id: 'GOLD', name: 'Gold', sym: 'TVC:GOLD', cat: 'macro' },
    { id: 'SILVER', name: 'Silver', sym: 'TVC:SILVER', cat: 'macro' },
    { id: 'VIX', name: 'Volatility Index', sym: 'CAPITALCOM:VIX', cat: 'macro' },
    { id: 'US02Y', name: 'US 2Y yield', sym: 'FRED:DGS2', open: 'TVC:US02Y', iv: 'D', note: 'Daily', cat: 'macro' },
    { id: 'US10Y', name: 'US 10Y yield', sym: 'FRED:DGS10', open: 'TVC:US10Y', iv: 'D', note: 'Daily', cat: 'macro' },
    { id: 'US30Y', name: 'US 30Y yield', sym: 'FRED:DGS30', open: 'TVC:US30Y', iv: 'D', note: 'Daily', cat: 'macro' }
  ];

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var tickers = load(KT, null);
  if (!Array.isArray(tickers) || !tickers.every(function (t) { return t && typeof t.id === 'string' && typeof t.sym === 'string'; })) tickers = DEFAULTS.slice();
  // One-time migration (2026-12-21, CHEE request): swap SPCX and TSLA, then put Anthropic (ANT) and Oracle (ORCL)
  // right after SPCX. Applies to boards saved in this browser too; the saved positions are reset so the new order shows.
  // The flag is set even without a saved list, so removing ANT or ORCL later never brings them back.
  var KM = 'chart-spcx-ant-orcl-v1';
  if (!load(KM, false)) {
    if (Array.isArray(load(KT, null))) {
      var ix = function (id) { for (var i = 0; i < tickers.length; i++) if (tickers[i].id === id) return i; return -1; };
      var si = ix('SPCX'), ti = ix('TSLA');
      if (si > -1 && ti > -1) { var sw = tickers[si]; tickers[si] = tickers[ti]; tickers[ti] = sw; }
      var extra = [];
      ['ANT', 'ORCL'].forEach(function (id) {
        var i = ix(id);
        if (i > -1) extra.push(tickers.splice(i, 1)[0]);
        else DEFAULTS.some(function (d) { if (d.id === id) { extra.push(JSON.parse(JSON.stringify(d))); return true; } });
      });
      si = ix('SPCX');
      tickers.splice.apply(tickers, [si > -1 ? si + 1 : tickers.length, 0].concat(extra));
      save(KT, tickers);
      try { localStorage.removeItem(KL); } catch (e) {}
    }
    save(KM, true);
  }
  var layout = load(KL, {}); if (!layout || typeof layout !== 'object' || Array.isArray(layout)) layout = {};
  var interval = load(KI, '60');
  var tfSel = document.getElementById('tf');
  if (![].some.call(tfSel.options, function (o) { return o.value === interval; })) interval = '60';
  tfSel.value = interval;

  var board = document.getElementById('board');
  var statusEl = document.getElementById('status');
  var emptyEl = document.getElementById('empty');
  var form = document.getElementById('add-form');
  var input = document.getElementById('add-in');
  var tz = 'Etc/UTC'; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || tz; } catch (e) {}

  function say(msg) { statusEl.textContent = msg; clearTimeout(say.t); if (msg) say.t = setTimeout(function () { statusEl.textContent = ''; }, 6000); }
  function isLight() {
    var t = root.getAttribute('data-theme');
    if (t) return t === 'light';
    return matchMedia('(prefers-color-scheme: light)').matches;
  }
  function tvUrl(sym) { return 'https://www.tradingview.com/chart/?symbol=' + encodeURIComponent(sym); }

  /* ---------- widgets ---------- */
  function mount(el) {
    var t = el._t, host = el.querySelector('.card-b');
    var iv = t.iv || interval, light = isLight(), narrow = host.clientWidth < 480;
    host.innerHTML = '';
    var c = document.createElement('div'); c.className = 'tradingview-widget-container';
    var w = document.createElement('div'); w.className = 'tradingview-widget-container__widget';
    var s = document.createElement('script');
    s.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js'; s.async = true;
    var cfg = {
      autosize: true, symbol: t.sym, interval: iv, timezone: tz,
      theme: light ? 'light' : 'dark', style: '1', locale: 'en',
      backgroundColor: light ? '#FFFFFF' : '#131A22',
      allow_symbol_change: false, hide_side_toolbar: narrow, withdateranges: false, save_image: false,
      calendar: false, support_host: 'https://www.tradingview.com'
    };
    s.text = JSON.stringify(cfg);
    c.appendChild(w); c.appendChild(s); host.appendChild(c);
    el._mounted = true; el._mountedKey = (light ? 'l' : 'd') + iv;
  }
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); if (!e.target._mounted) mount(e.target); } });
  }, { rootMargin: '300px 0px' }) : null;
  function watch(el) { if (io) io.observe(el); else mount(el); }
  function refreshLoaded() {
    var key = (isLight() ? 'l' : 'd');
    board.querySelectorAll('.grid-stack-item').forEach(function (el) {
      if (el._mounted && el._mountedKey !== key + (el._t.iv || interval)) mount(el);
    });
  }

  /* ---------- info icon (ⓘ) + tooltip: "Wiz macro framework" notes (owner, 2026-12-10) ---------- */
  // Only these built-in cards get an icon. Keyed by the built-in id; a card the visitor adds that is not one of
  // the built-ins (full view: cat 'custom') gets none. A built-in removed and re-added gets its icon back.
  var INFO = {
    VIX: 'The S&P "fear gauge," priced from options. Up means traders are paying for protection; down means calm. Above 25 is stress, and under 15 is complacency.\n\n' +
      'AskLivermore VIX bands:\n' +
      '35+ buy aggressively (high-beta tech, growth, small caps).\n' +
      '25\u201335 scale in gradually (quality tech, financials, industrials, cyclicals).\n' +
      '15\u201325 hold, stay positioned and don\'t chase or panic.\n' +
      'Under 15 reduce exposure and rotate into utilities, healthcare, staples and bonds.',
    QQQ: 'Tracks the Nasdaq-100 (same index as NQ futures). Shows risk appetite; tech-heavy and moves most like BTC.',
    US02Y: 'Tracks where the market thinks the Fed is heading. Up means more hikes are priced in; down means the market expects cuts or a growth scare.',
    US10Y: 'Long-term borrowing costs: mortgages, company debt, and the discount rate on growth stocks. Up is a headwind for stocks and crypto; down is usually relief. 5% on the 10-year is a big psychological line.',
    US30Y: 'Long-term borrowing costs: mortgages, company debt, and the discount rate on growth stocks. Up is a headwind for stocks and crypto; down is usually relief. 5% on the 10-year is a big psychological line.',
    DXY: 'The dollar against major currencies. A strong dollar drains global liquidity and is bad for BTC; a weak dollar is a tailwind. A broad dollar above about 104 is flagged as tight.',
    BTC: "The high-beta end of the chain. Watch whether it's leading or lagging Nasdaq.",
    GOLD: 'The hedges. Up while stocks fall means real fear and rotation into havens. Down along with stocks means liquidation: people are selling everything for cash.',
    SILVER: 'The hedges. Up while stocks fall means real fear and rotation into havens. Down along with stocks means liquidation: people are selling everything for cash.'
  };
  function addInfo(el, t) {
    var text = t.cat === 'custom' ? null : INFO[t.id]; if (!text) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'inf'; b.textContent = '\u24d8';
    b.setAttribute('aria-label', 'About ' + t.id); b._info = text;
    el.querySelector('.tk').insertAdjacentElement('afterend', b);
  }
  /* ---------- cards ---------- */
  function cardEl(t, pos) {
    var el = document.createElement('div'); el.className = 'grid-stack-item'; el._t = t;
    el.setAttribute('gs-id', t.id);
    if (pos) { el.setAttribute('gs-x', pos.x); el.setAttribute('gs-y', pos.y); el.setAttribute('gs-w', pos.w); el.setAttribute('gs-h', pos.h); }
    else { el.setAttribute('gs-w', DEF_W); el.setAttribute('gs-h', DEF_H); }
    el.innerHTML = '<div class="grid-stack-item-content card"><div class="card-h"><div class="card-t"><b class="tk"></b><span class="nm"></span></div>' +
      '<div class="card-a"><a class="tvl" target="_blank" rel="noopener">↗</a><button class="rm" type="button">×</button></div></div>' +
      '<div class="card-b"><div class="ph">Loading chart…</div></div></div>';
    var card = el.firstChild; card.setAttribute('data-cat', t.cat || 'custom');
    el.querySelector('.tk').textContent = t.id;
    el.querySelector('.nm').textContent = t.name || t.sym;
    addInfo(el, t);
    if (t.note) { var n = document.createElement('span'); n.className = 'nt'; n.textContent = t.note; n.title = 'Daily closes, not live. Use the arrow for the live chart on TradingView.'; el.querySelector('.card-t').appendChild(n); }
    var a = el.querySelector('.tvl'); a.href = tvUrl(t.open || t.sym); a.title = 'Open ' + (t.open || t.sym) + ' on TradingView'; a.setAttribute('aria-label', 'Open ' + t.id + ' on TradingView');
    var rm = el.querySelector('.rm'); rm.title = 'Remove ' + t.id; rm.setAttribute('aria-label', 'Remove ' + t.id);
    return el;
  }

  var initial = tickers.map(function (t, i) {
    var p = layout[t.id];
    if (!p) p = { x: (i % (COLS / DEF_W)) * DEF_W, y: Math.floor(i / (COLS / DEF_W)) * DEF_H, w: DEF_W, h: DEF_H };
    return cardEl(t, p);
  });
  initial.forEach(function (el) { board.appendChild(el); });

  var grid = GridStack.init({
    column: COLS, cellHeight: 60, margin: 6, float: true, animate: true,
    handle: '.card-h', draggable: { handle: '.card-h' },
    resizable: { handles: 'se' }, minRow: 1,
    columnOpts: { breakpoints: [{ w: 700, c: 1 }], layout: 'list' }
  }, board);
  initial.forEach(watch);

  function saveTickers() { save(KT, tickers); emptyEl.hidden = tickers.length > 0; }
  function saveLayout() {
    if (grid.getColumn() !== COLS) return;
    grid.save(false, false).forEach(function (n) { if (n.id) layout[n.id] = { x: n.x, y: n.y, w: n.w, h: n.h }; });
    save(KL, layout);
  }
  grid.on('change', saveLayout);
  grid.on('dragstart resizestart', function () { document.body.classList.add('is-dragging'); });
  grid.on('dragstop resizestop', function () { document.body.classList.remove('is-dragging'); saveLayout(); });
  window.addEventListener('pointerup', function () { document.body.classList.remove('is-dragging'); });
  emptyEl.hidden = tickers.length > 0;

  /* ---------- remove ---------- */
  board.addEventListener('click', function (e) {
    var b = e.target.closest('.rm'); if (!b) return;
    var el = b.closest('.grid-stack-item'), t = el._t;
    (window.TCConfirmRemove || function (id, yes) { if (window.confirm('Remove ' + id + '?')) yes(); })(t.id, function () {
      if (io) io.unobserve(el);
      grid.removeWidget(el);
      tickers = tickers.filter(function (x) { return x.id !== t.id; });
      delete layout[t.id]; save(KL, layout); saveTickers();
      say('Removed ' + t.id + '. Type it in the box to add it back.');
    }, b);
  });

  /* ---------- add ---------- */
  var known = document.getElementById('known');
  DEFAULTS.forEach(function (d) { var o = document.createElement('option'); o.value = d.id; o.label = d.name; known.appendChild(o); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var raw = input.value.trim().toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9][A-Z0-9:._!\-]{0,39}$/.test(raw)) { say('Enter a ticker like NVDA, or EXCHANGE:SYMBOL like NASDAQ:NVDA.'); return; }
    var t = null;
    DEFAULTS.some(function (d) { if (d.id === raw) { t = JSON.parse(JSON.stringify(d)); return true; } });
    if (!t) {
      var label = raw.indexOf(':') > -1 ? raw.split(':').pop() : raw;
      t = { id: label, name: '', sym: raw, cat: 'custom' };
    }
    if (tickers.some(function (x) { return x.sym === t.sym || (x.id === t.id && (x.sym.indexOf(':') < 0 || t.sym.indexOf(':') < 0)); })) { say(t.id + ' is already on the page.'); input.value = ''; return; }
    var base = t.id, n = 2; while (tickers.some(function (x) { return x.id === t.id; })) t.id = base + '-' + (n++);
    tickers.push(t); saveTickers();
    var el = cardEl(t, null); board.appendChild(el);
    grid.makeWidget(el); watch(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    saveLayout();
    input.value = ''; say('Added ' + t.id + '. If the card says the symbol doesn’t exist, use EXCHANGE:SYMBOL.');
  });

  /* ---------- timeframe, theme ---------- */
  tfSel.addEventListener('change', function () { interval = tfSel.value; save(KI, interval); refreshLoaded(); });
  new MutationObserver(refreshLoaded).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', refreshLoaded);
  var tipBtn = null, tipPinned = false, tipEl = null;
  function tipNode() {
    if (tipEl) return tipEl;
    tipEl = document.createElement('div'); tipEl.className = 'tk-tip'; tipEl.id = 'tk-tip';
    tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true;
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function placeTip(b) {
    var tip = tipNode(), r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    tip.style.maxWidth = Math.min(320, vw - 2 * m) + 'px';
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.max(m, Math.min(r.left + r.width / 2 - w / 2, vw - m - w));
    var top = r.bottom + 6;
    if (top + h > vh - m && r.top - 6 - h >= m) top = r.top - 6 - h; // flip above if it would run off the bottom
    top = Math.max(m, Math.min(top, vh - m - h)); // a tall tooltip stays fully on screen
    tip.style.left = Math.round(left) + 'px'; tip.style.top = Math.round(top) + 'px';
  }
  function showTip(b, pin) {
    var tip = tipNode();
    if (tipBtn && tipBtn !== b) tipBtn.removeAttribute('aria-describedby');
    tipBtn = b; if (pin) tipPinned = true;
    tip.textContent = b._info; tip.hidden = false;
    b.setAttribute('aria-describedby', tip.id);
    placeTip(b);
  }
  function hideTip() {
    if (tipBtn) tipBtn.removeAttribute('aria-describedby');
    tipBtn = null; tipPinned = false;
    if (tipEl) tipEl.hidden = true;
  }
  // Mouse hover shows it; a tap/click pins it open (tap again closes); a tap/click elsewhere or Escape closes it.
  // Keyboard focus shows it. The icon is a <button>, so gridstack's drag ignores presses on it (no drag starts).
  board.addEventListener('pointerover', function (e) {
    var b = e.target.closest('.inf'); if (!b || e.pointerType !== 'mouse' || b.contains(e.relatedTarget)) return;
    if (!tipPinned) showTip(b, false);
  });
  board.addEventListener('pointerout', function (e) {
    var b = e.target.closest('.inf'); if (!b || e.pointerType !== 'mouse' || b.contains(e.relatedTarget)) return;
    if (!tipPinned && tipBtn === b && document.activeElement !== b) hideTip();
  });
  function toggleTip(b) { if (tipBtn === b && tipPinned) hideTip(); else showTip(b, true); }
  board.addEventListener('click', function (e) {
    var b = e.target.closest('.inf'); if (!b) return;
    e.preventDefault();
    if (b._touchTap) { b._touchTap = false; return; } // already toggled on pointerup
    toggleTip(b);
  });
  // Touch: gridstack calls preventDefault() on touchstart anywhere on a card (drag), which stops the browser
  // from firing a click for the tap. So a touch tap on the icon is handled on pointerup instead.
  var tDown = null;
  board.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.inf'); if (b) b._touchTap = false; // stale flag from a tap that produced no click
    tDown = b && e.pointerType !== 'mouse' ? { b: b, x: e.clientX, y: e.clientY } : null;
  });
  board.addEventListener('pointerup', function (e) {
    var d = tDown; tDown = null;
    if (!d || e.pointerType === 'mouse' || e.target.closest('.inf') !== d.b) return;
    if (Math.abs(e.clientX - d.x) > 10 || Math.abs(e.clientY - d.y) > 10) return;
    d.b._touchTap = true; toggleTip(d.b);
  });
  board.addEventListener('pointercancel', function () { tDown = null; });
  board.addEventListener('focusin', function (e) {
    var b = e.target.closest('.inf'); if (b && b.matches(':focus-visible') && tipBtn !== b) showTip(b, false);
  });
  board.addEventListener('focusout', function (e) {
    var b = e.target.closest('.inf'); if (b && tipBtn === b && !tipPinned) hideTip();
  });
  document.addEventListener('pointerdown', function (e) {
    if (tipBtn && !e.target.closest('.inf') && !(tipEl && tipEl.contains(e.target))) hideTip();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tipBtn) hideTip(); });
  window.addEventListener('scroll', function () { if (tipBtn) placeTip(tipBtn); }, true); // follow the icon (keyboard focus / Tab can scroll the page)
  window.addEventListener('resize', function () { if (tipBtn) placeTip(tipBtn); });
  grid.on('dragstart resizestart', hideTip);
  window.__chart = { grid: grid, tickers: function () { return tickers; } };
})();
