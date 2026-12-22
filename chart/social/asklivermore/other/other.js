/* /chart/social/asklivermore/other/: L's summary notes on AskLivermore's subscriber-only posts shared with him, newest first.
   Source: /chart-data/data/l-social-asklivermore-other.json  {updated_at, items: [{id, date, shared_at, title, body}]}.
   Loaded through CI.load (insights.js): same-origin on 2comma.github.io, from https://2comma.github.io/chart-data/data/ elsewhere.
   Markup: **key point** (bold), ==key figure== (bold orange), "- " = bullet, blank line = new paragraph.
   Everything is rendered with textContent/DOM nodes, never innerHTML, so any HTML in the data shows as plain text. */
(function () {
  var C = window.CI, h = C.h, root = document.getElementById('posts'), stat = document.getElementById('status');
  var PT = 'America/Los_Angeles', TOK = /(\*\*[\s\S]+?\*\*|==[\s\S]+?==)/;
  function inline(text, into, ctx) {
    text.split(TOK).forEach(function (part) {
      if (!part) return;
      var m;
      if ((m = /^\*\*([\s\S]+)\*\*$/.exec(part)) && !ctx.bold) { var s = h('strong'); inline(m[1], s, { bold: true, fig: ctx.fig }); into.appendChild(s); }
      else if ((m = /^==([\s\S]+)==$/.exec(part)) && !ctx.fig) { var f = h('span', { cls: 'fig' }); inline(m[1], f, { bold: ctx.bold, fig: true }); into.appendChild(f); }
      else into.appendChild(document.createTextNode(part));
    });
  }
  function body(src) {
    var wrap = h('div', { cls: 'post-b' }), blocks = String(src || '').replace(/\r/g, '').split(/\n\s*\n/);
    blocks.forEach(function (b) {
      var lines = b.split('\n').filter(function (l) { return l.trim(); }); if (!lines.length) return;
      if (lines.every(function (l) { return /^\s*[-*•] /.test(l); })) {
        var ul = h('ul'); lines.forEach(function (l) { var li = h('li'); inline(l.replace(/^\s*[-*•] /, ''), li, {}); ul.appendChild(li); }); wrap.appendChild(ul);
      } else {
        var p = h('p'); lines.forEach(function (l, i) { if (i) p.appendChild(h('br')); inline(l, p, {}); }); wrap.appendChild(p);
      }
    });
    return wrap;
  }
  function stamp(iso) {
    var d = new Date(iso); if (isNaN(d)) return h('span', { cls: 'stamp', text: String(iso || '') });
    var pt = d.toLocaleString('en-US', { timeZone: PT, year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' PT';
    var ut = d.toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' UTC';
    return h('time', { datetime: iso, cls: 'stamp' }, [h('span', { text: 'Shared ' + pt }), ' · ', h('span', { text: ut })]);
  }
  var DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function dayCls(date) { return /^\d{4}-\d{2}-\d{2}$/.test(date || '') ? ' ' + DOW[new Date(date + 'T12:00:00Z').getUTCDay()] : ''; }
  function dayLabel(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return String(date || '');
    return new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  }
  function render(d) {
    root.textContent = '';
    var items = (d && Array.isArray(d.items) ? d.items : []).slice().sort(function (a, b) { return new Date(b.shared_at) - new Date(a.shared_at); });
    if (!items.length) { root.appendChild(h('p', { cls: 'empty-s', text: 'No summary notes yet.' })); stat.textContent = ''; return; }
    items.forEach(function (it, i) {
      var t = h('h2', {}, [document.createTextNode(dayLabel(it.date) + ' · '), document.createTextNode(String(it.title || ''))]);
      root.appendChild(h('article', { cls: 'post sn-card' + (i ? '' : ' cur') + dayCls(it.date), 'data-id': it.id || '' }, [t, stamp(it.shared_at), body(it.body)]));
    });
    stat.textContent = items.length + ' note' + (items.length === 1 ? '' : 's') + ', newest first. Times shown are when the post was shared with L, in Pacific Time and UTC.';
  }
  function go() {
    C.load('l-social-asklivermore-other.json').then(render).catch(function (e) {
      if (/HTTP 404/.test(e.message)) render(null);
      else if (!root.querySelector('.sn-card')) { root.textContent = ''; root.appendChild(h('p', { cls: 'empty-s', text: 'Could not load the summary notes right now. Retrying in 5 minutes.' })); stat.textContent = ''; }
      else stat.textContent = 'Could not refresh the summary notes (' + e.message + '). Retrying in 5 minutes.';
    });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
