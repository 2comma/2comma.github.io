/* YNWA AI Quota Widget — zero dependencies, DOM-safe (no innerHTML), 2-decimal % + live 1s countdown.
   Supports either:
   - Two split files (zero merge conflicts): data/quota-ag.json + data/quota-grok.json
   - Or one combined file: data/quota.json containing { antigravity: {...}, grok_bot: {...} }
*/
(function () {
  var root = document.getElementById('ynwa-quota');
  if (!root) return;

  var combinedSrc = root.getAttribute('data-src');
  var agSrc = root.getAttribute('data-ag-src') || 'https://2comma.github.io/data/quota-ag.json';
  var grokSrc = root.getAttribute('data-grok-src') || 'https://2comma.github.io/data/quota-grok.json';
  var STALE_MS = 3 * 60 * 60 * 1000; // 3 hours
  var countdownNodes = [];
  var checkedNodes = [];
  var expectedNodes = [];
  var tickTimer = null;
  var WEEK_MS = 7 * 24 * 60 * 60 * 1000; // 604,800,000 ms = 10,080 minutes

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function fmtPct(v) {
    var n = Number(v);
    if (!isFinite(n)) return '—';
    n = Math.max(0, Math.min(100, n));
    return n.toFixed(2) + '%';
  }

  function fmtCountdown(iso) {
    if (!iso) return 'Full (timer starts on use)';
    var target = Date.parse(iso);
    if (isNaN(target)) return 'Reset: ' + String(iso);
    var diff = Math.floor((target - Date.now()) / 1000);
    if (diff <= 0) return 'Reset due — awaiting next sync';
    var d = Math.floor(diff / 86400);
    var h = Math.floor((diff % 86400) / 3600);
    var m = Math.floor((diff % 3600) / 60);
    var s = diff % 60;
    var pad = function (x) { return (x < 10 ? '0' : '') + x; };
    if (d > 0) return 'Resets in ' + d + 'd ' + h + 'h ' + pad(m) + 'm ' + pad(s) + 's';
    if (h > 0) return 'Resets in ' + h + 'h ' + pad(m) + 'm ' + pad(s) + 's';
    return 'Resets in ' + m + 'm ' + pad(s) + 's';
  }

  function fmtAgo(iso) {
    if (!iso) return { text: 'Not yet synced', stale: true };
    var t = Date.parse(iso);
    if (isNaN(t)) return { text: String(iso), stale: false };
    var diffMs = Date.now() - t;
    var stale = diffMs > STALE_MS;
    var mins = Math.max(0, Math.floor(diffMs / 60000));
    if (mins < 1) return { text: 'Updated just now', stale: false };
    if (mins < 60) return { text: 'Updated ' + mins + 'm ago', stale: stale };
    var hrs = Math.floor(mins / 60);
    return { text: 'Updated ' + hrs + 'h ' + (mins % 60) + 'm ago', stale: stale };
  }

  function barClass(pct) {
    var n = Number(pct);
    if (!isFinite(n)) return 'ynwa-qbar-fill';
    if (n <= 20) return 'ynwa-qbar-fill is-low';
    if (n <= 50) return 'ynwa-qbar-fill is-mid';
    return 'ynwa-qbar-fill';
  }

  // Blue "Expected Usage" bars: purely time-based from the weekly resets_at (7-day window).
  //   'down' = % of the week still remaining (100 -> 0); 'up' = % of the week already elapsed (0 -> 100).
  function expectedPct(iso, mode, nowMs) {
    if (iso == null || iso === '') return null;
    var resetsAtMs = typeof iso === 'number' ? iso : Date.parse(iso);
    if (!isFinite(resetsAtMs)) return null;
    var left = resetsAtMs - nowMs;
    var pct = mode === 'up' ? (WEEK_MS - left) / WEEK_MS * 100 : left / WEEK_MS * 100;
    if (!isFinite(pct)) return null;
    return Math.max(0, Math.min(100, pct));
  }

  function expectedMode(provider, pool) {
    var id = String(pool.id || '').toLowerCase();
    var label = String(pool.label || '').trim().toLowerCase();
    if (provider === 'ag' && (id === 'gemini-weekly' || label === 'gemini models (weekly)')) return 'down';
    if (provider === 'grok' && (id === 'weekly' || label === 'weekly' || label.indexOf('weekly') === 0)) return 'up';
    return null;
  }

  function renderExpected(pool, mode) {
    var box = el('div', 'ynwa-qexpected');
    var row = el('div', 'ynwa-qpool-row ynwa-qexpected-row');
    row.appendChild(el('span', 'ynwa-qpool-label ynwa-qexpected-label', 'Expected Usage'));
    var pctEl = el('span', 'ynwa-qpool-pct ynwa-qexpected-pct', '\u2014');
    row.appendChild(pctEl);
    box.appendChild(row);
    var bar = el('div', 'ynwa-qbar ynwa-qbar-expected');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', mode === 'up' ? 'Expected Usage (share of week elapsed)' : 'Expected Usage (share of week remaining)');
    bar.setAttribute('aria-valuemin', '0');
    bar.setAttribute('aria-valuemax', '100');
    var fill = el('div', 'ynwa-qbar-fill is-expected');
    fill.style.width = '0%';
    bar.appendChild(fill);
    box.appendChild(bar);
    expectedNodes.push({ pctEl: pctEl, fill: fill, bar: bar, iso: pool.resets_at, mode: mode });
    return box;
  }

  function renderCard(title, checkedAt, pools, provider) {
    var card = el('article', 'ynwa-qcard');
    var top = el('div', 'ynwa-qcard-top');
    top.appendChild(el('h3', 'ynwa-qcard-title', title));
    var chk = el('span', 'ynwa-qcard-checked');
    checkedNodes.push({ el: chk, iso: checkedAt });
    top.appendChild(chk);
    card.appendChild(top);

    if (!pools || !pools.length) {
      card.appendChild(el('p', 'ynwa-qempty', 'Awaiting first quota sync.'));
      return card;
    }

    pools.forEach(function (pool) {
      var wrap = el('div', 'ynwa-qpool');
      var row = el('div', 'ynwa-qpool-row');
      row.appendChild(el('span', 'ynwa-qpool-label', pool.label || 'Quota'));
      row.appendChild(el('span', 'ynwa-qpool-pct', fmtPct(pool.percent_left)));
      wrap.appendChild(row);

      var bar = el('div', 'ynwa-qbar');
      var fill = el('div', barClass(pool.percent_left));
      var w = isFinite(Number(pool.percent_left)) ? Math.max(0, Math.min(100, Number(pool.percent_left))) : 0;
      fill.style.width = w.toFixed(2) + '%';
      bar.appendChild(fill);
      wrap.appendChild(bar);

      var rst = el('div', 'ynwa-qpool-reset');
      countdownNodes.push({ el: rst, iso: pool.resets_at });
      wrap.appendChild(rst);
      var mode = expectedMode(provider, pool);
      if (mode) wrap.appendChild(renderExpected(pool, mode));
      card.appendChild(wrap);
    });
    return card;
  }

  function normalizeProvider(fallbackTitle, data) {
    if (!data) return { title: fallbackTitle, checked_at: null, pools: [] };
    if (Array.isArray(data.pools)) {
      return { title: data.label || fallbackTitle, checked_at: data.checked_at, pools: data.pools };
    }
    if (data.pools && typeof data.pools === 'object') {
      var list = Object.keys(data.pools).map(function (k) { return data.pools[k]; });
      return { title: data.label || fallbackTitle, checked_at: data.checked_at, pools: list };
    }
    return {
      title: data.label || fallbackTitle,
      checked_at: data.checked_at,
      pools: [{ label: data.window_label || 'Remaining', percent_left: data.percent_left, resets_at: data.resets_at }]
    };
  }

  function tick() {
    countdownNodes.forEach(function (item) { item.el.textContent = fmtCountdown(item.iso); });
    var now = Date.now();
    expectedNodes.forEach(function (item) {
      var pct = expectedPct(item.iso, item.mode, now);
      if (pct == null) {
        item.pctEl.textContent = '\u2014';
        item.fill.style.width = '0%';
        item.bar.removeAttribute('aria-valuenow');
        return;
      }
      item.pctEl.textContent = pct.toFixed(2) + '%';
      item.fill.style.width = pct.toFixed(4) + '%';
      item.bar.setAttribute('aria-valuenow', pct.toFixed(2));
    });
    checkedNodes.forEach(function (item) {
      var info = fmtAgo(item.iso);
      item.el.textContent = info.text;
      item.el.classList.toggle('is-stale', info.stale);
    });
  }

  function fetchOpt(url) {
    return fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
  }

  function mount(agData, grokData) {
    root.textContent = '';
    countdownNodes = [];
    checkedNodes = [];
    expectedNodes = [];
    var head = el('div', 'ynwa-quota-head');
    head.appendChild(el('h2', null, 'AI Quotas'));
    head.appendChild(el('span', 'ynwa-quota-meta', 'Live reset countdown · 2-decimal precision'));
    root.appendChild(head);

    var grid = el('div', 'ynwa-quota-grid');
    var ag = normalizeProvider('Antigravity (Google AI Ultra)', agData);
    var gk = normalizeProvider('Grok Bot', grokData);
    grid.appendChild(renderCard(ag.title, ag.checked_at, ag.pools, 'ag'));
    grid.appendChild(renderCard(gk.title, gk.checked_at, gk.pools, 'grok'));
    root.appendChild(grid);

    tick();
    // Single shared 1s timer: clear any previous one so re-mounts never stack duplicate intervals.
    // Stored on window so even a re-executed copy of this script clears the earlier timer.
    if (tickTimer != null) clearInterval(tickTimer);
    if (window.__ynwaQuotaTick != null) clearInterval(window.__ynwaQuotaTick);
    tickTimer = window.__ynwaQuotaTick = setInterval(tick, 1000);
  }

  if (combinedSrc) {
    fetchOpt(combinedSrc).then(function (d) {
      mount(d ? d.antigravity : null, d ? d.grok_bot : null);
    });
  } else {
    Promise.all([fetchOpt(agSrc), fetchOpt(grokSrc)]).then(function (res) {
      mount(res[0], res[1]);
    });
  }
})();
