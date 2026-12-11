/* Shared by /chart/trend/ and /chart/events/: same-origin JSON loader, small DOM helpers, L's notes and the ⓘ tooltip.
   Everything is read from /chart-data/data/ on this origin (work networks block other hosts). */
(function () {
  var D = '/chart-data/data/';
  function load(name) {
    return fetch(D + name + '?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error(name + ': HTTP ' + r.status); return r.json();
    });
  }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (attrs[k] == null) continue; if (k === 'text') e.textContent = attrs[k]; else if (k === 'cls') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function na(t) { return h('span', { cls: 'na', text: t || '—' }); }
  function num(v, p) { return v == null || isNaN(v) ? '—' : Number(v).toLocaleString('en-US', { minimumFractionDigits: p || 0, maximumFractionDigits: p || 0 }); }
  function sgn(v, p, unit) { return v == null ? '—' : (v > 0 ? '+' : v < 0 ? '\u2212' : '') + num(Math.abs(v), p) + (unit || ''); }
  function usd(v) {
    if (v == null) return '—'; var a = Math.abs(v), s = v < 0 ? '\u2212' : '';
    if (a >= 1e12) return s + '$' + (a / 1e12).toFixed(2) + 'T'; if (a >= 1e9) return s + '$' + (a / 1e9).toFixed(2) + 'B';
    if (a >= 1e6) return s + '$' + (a / 1e6).toFixed(1) + 'M'; return s + '$' + num(a);
  }
  var TZ = (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return undefined; } })();
  function when(iso, opt) {
    if (!iso) return '—'; var d = new Date(iso); if (isNaN(d)) return iso;
    return d.toLocaleString('en-US', Object.assign({ month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }, opt || {}));
  }
  function day(s) { if (!s) return '—'; var d = new Date(s + 'T12:00:00Z'); return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000; if (isNaN(s)) return '';
    if (s < 90) return 'just now'; if (s < 5400) return Math.round(s / 60) + ' min ago'; if (s < 129600) return Math.round(s / 3600) + ' h ago'; return Math.round(s / 86400) + ' days ago';
  }
  function daysTo(iso) { return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000); }
  /* L's notes */
  function lState(n) {
    if (!n || n.status === 'awaiting' || !n.status) return 'awaiting';
    return n.status;
  }
  function lNote(n, key, field) {
    var st = lState(n), v = st !== 'awaiting' && n.indicators && n.indicators[key] ? n.indicators[key][field || 'note'] : null;
    return v || null;
  }
  function lBox(n, text, label) {
    var st = lState(n);
    if (st === 'awaiting' || !text) return h('div', { cls: 'lnote wait' }, [h('b', { text: label || "L's note" }), h('p', { text: st === 'awaiting' ? "Awaiting L's first daily read." : 'No note from L for this today.' })]);
    return h('div', { cls: 'lnote' }, [h('b', { text: (label || "L's note") + (st === 'sample' ? ' (SAMPLE, not real)' : '') + (n.date ? ' · ' + n.date : '') }), h('p', { text: text })]);
  }
  function lBanner(n, mount) {
    var st = lState(n);
    if (st === 'sample') mount.appendChild(h('div', { cls: 'sample', role: 'note', text: 'SAMPLE TEST DATA: the notes and expected values from L on this page are a test upload, not real analysis.' }));
    var box = h('section', { cls: 'lread', 'aria-label': "L's daily read" }, [h('h2', { text: "L's daily read" })]);
    if (st === 'awaiting') box.appendChild(h('p', { cls: 'mut', text: "Awaiting L's first daily read. L posts after 00:01 UTC each day (4:01 PM PT)." }));
    else {
      box.appendChild(h('p', { text: n.summary || 'No summary today; see the notes on each card.' }));
      var age = (Date.now() - new Date(n.published_at).getTime()) / 3600000;
      box.appendChild(h('p', { cls: 'when', text: 'For ' + (n.date || '?') + ' (UTC) · posted ' + when(n.published_at) + (age > 36 ? ' · older than a day, a newer read is due' : '') }));
    }
    mount.appendChild(box);
  }
  /* ⓘ tooltip: hover shows, click/tap pins, click elsewhere or Escape closes. */
  var tipBtn = null, tipPinned = false, tipEl = null;
  function tipNode() {
    if (tipEl) return tipEl;
    tipEl = h('div', { cls: 'tk-tip', id: 'tk-tip', role: 'tooltip' }); tipEl.hidden = true; document.body.appendChild(tipEl); return tipEl;
  }
  function placeTip(b) {
    var tip = tipNode(), r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    tip.style.maxWidth = Math.min(340, vw - 2 * m) + 'px';
    var w = tip.offsetWidth, hh = tip.offsetHeight;
    var left = Math.max(m, Math.min(r.left + r.width / 2 - w / 2, vw - m - w)), top = r.bottom + 6;
    if (top + hh > vh - m && r.top - 6 - hh >= m) top = r.top - 6 - hh;
    top = Math.max(m, Math.min(top, vh - m - hh));
    tip.style.left = Math.round(left) + 'px'; tip.style.top = Math.round(top) + 'px';
  }
  function showTip(b, pin) {
    var tip = tipNode();
    if (tipBtn && tipBtn !== b) tipBtn.removeAttribute('aria-describedby');
    tipBtn = b; if (pin) tipPinned = true;
    tip.textContent = b._info; tip.hidden = false; b.setAttribute('aria-describedby', tip.id); placeTip(b);
  }
  function hideTip() { if (tipBtn) tipBtn.removeAttribute('aria-describedby'); tipBtn = null; tipPinned = false; if (tipEl) tipEl.hidden = true; }
  function infoBtn(label, text) { var b = h('button', { type: 'button', cls: 'inf', 'aria-label': 'About ' + label, text: '\u24d8' }); b._info = text; return b; }
  document.addEventListener('pointerover', function (e) { var b = e.target.closest && e.target.closest('.inf'); if (b && e.pointerType === 'mouse' && !tipPinned) showTip(b, false); });
  document.addEventListener('pointerout', function (e) { var b = e.target.closest && e.target.closest('.inf'); if (b && e.pointerType === 'mouse' && !tipPinned && tipBtn === b && !b.contains(e.relatedTarget) && document.activeElement !== b) hideTip(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.inf');
    if (b) { e.preventDefault(); if (tipBtn === b && tipPinned) hideTip(); else showTip(b, true); return; }
    if (tipBtn && !(tipEl && tipEl.contains(e.target))) hideTip();
  });
  document.addEventListener('focusin', function (e) { var b = e.target.closest && e.target.closest('.inf'); if (b && b.matches(':focus-visible') && tipBtn !== b) showTip(b, false); });
  document.addEventListener('focusout', function (e) { var b = e.target.closest && e.target.closest('.inf'); if (b && tipBtn === b && !tipPinned) hideTip(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tipBtn) hideTip(); });
  window.addEventListener('scroll', function () { if (tipBtn) placeTip(tipBtn); }, true);
  window.addEventListener('resize', function () { if (tipBtn) placeTip(tipBtn); });
  function card(opts, body) {
    var hd = h('div', { cls: 'ic-h' }, [h('h2', { text: opts.title }), opts.tag ? h('span', { cls: 'tag2', text: opts.tag }) : null, opts.info ? infoBtn(opts.title, opts.info) : null]);
    return h('section', { cls: 'icard', 'data-cat': opts.cat || 'macro', id: opts.id || null, 'aria-label': opts.title }, [hd, h('div', { cls: 'ic-b' }, body)]);
  }
  function kv(rows) {
    var dl = h('dl', { cls: 'kv' });
    rows.forEach(function (r) { if (!r) return; dl.appendChild(h('dt', { text: r[0] })); var dd = h('dd'); var v = r[1]; if (v == null || v === '' || v === '—') dd.appendChild(na(r[2])); else if (typeof v === 'string') dd.textContent = v; else dd.appendChild(v); dl.appendChild(dd); });
    return dl;
  }
  function meta(src, asOf, extra) { return h('p', { cls: 'meta2', text: 'Source: ' + src + (asOf ? ' · as of ' + when(asOf) : '') + (extra ? ' · ' + extra : '') }); }
  window.CI = { load: load, h: h, na: na, num: num, sgn: sgn, usd: usd, when: when, day: day, ago: ago, daysTo: daysTo, lState: lState, lNote: lNote, lBox: lBox, lBanner: lBanner, infoBtn: infoBtn, card: card, kv: kv, meta: meta, TZ: TZ };
})();
