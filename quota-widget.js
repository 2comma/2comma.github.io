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

  function renderCard(title, checkedAt, pools) {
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
    var head = el('div', 'ynwa-quota-head');
    head.appendChild(el('h2', null, 'AI Quotas'));
    head.appendChild(el('span', 'ynwa-quota-meta', 'Live reset countdown · 2-decimal precision'));
    root.appendChild(head);

    var grid = el('div', 'ynwa-quota-grid');
    var ag = normalizeProvider('Antigravity (Google AI Ultra)', agData);
    var gk = normalizeProvider('Grok Bot', grokData);
    grid.appendChild(renderCard(ag.title, ag.checked_at, ag.pools));
    grid.appendChild(renderCard(gk.title, gk.checked_at, gk.pools));
    root.appendChild(grid);

    tick();
    setInterval(tick, 1000);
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
