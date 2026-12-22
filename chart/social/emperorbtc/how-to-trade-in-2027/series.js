/* /chart/social/emperorbtc/how-to-trade-in-2027/: L's important notes from EmperorBTC's "How to Trade Crypto in 2027" episodes, newest first.
   Source: /chart-data/data/l-social-emperorbtc-2027.json  {updated_at, items: [{id, episode, published_at, title, url, body}]}.
   Loaded through CI.load (insights.js): same-origin on 2comma.github.io, from https://2comma.github.io/chart-data/data/ elsewhere.
   Markup: **key point** (bold), ==key figure== (bold orange), "- " = bullet, blank line = new paragraph.
   Everything is rendered with textContent/DOM nodes, never innerHTML. The only link per card is a plain <a> to the public YouTube episode
   (href limited to https://www.youtube.com/watch?v=...); nothing is embedded and no external resource is loaded. */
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
    return h('time', { datetime: iso, cls: 'stamp' }, [h('span', { text: 'Published ' + pt }), ' · ', h('span', { text: ut })]);
  }
  var DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function dayCls(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var s = d.toLocaleDateString('en-CA', { timeZone: PT });
    return ' ' + DOW[new Date(s + 'T12:00:00Z').getUTCDay()];
  }
  function render(d) {
    root.textContent = '';
    var items = (d && Array.isArray(d.items) ? d.items : []).slice().sort(function (a, b) { return new Date(b.published_at) - new Date(a.published_at); });
    if (!items.length) { root.appendChild(h('p', { cls: 'empty-s', text: 'No episode notes yet.' })); stat.textContent = ''; return; }
    items.forEach(function (it, i) {
      var lead = 'Episode ' + String(it.episode != null ? it.episode : '') + ' · ';
      var t = h('h2', {}, [document.createTextNode(lead), document.createTextNode(String(it.title || ''))]);
      var kids = [t, stamp(it.published_at), body(it.body)];
      if (/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(String(it.url || ''))) {
        var p = h('p', { cls: 'meta2' }, [h('a', { href: it.url, target: '_blank', rel: 'noopener', text: 'Watch Episode ' + String(it.episode) + ' on YouTube' })]);
        kids.push(p);
      }
      root.appendChild(h('article', { cls: 'post sn-card' + (i ? '' : ' cur') + dayCls(it.published_at), 'data-id': it.id || '' }, kids));
    });
    stat.textContent = items.length + ' episode' + (items.length === 1 ? '' : 's') + ', newest first. Publish times shown in Pacific Time and UTC.';
  }
  function go() {
    C.load('l-social-emperorbtc-2027.json').then(render).catch(function (e) {
      if (/HTTP 404/.test(e.message)) render(null);
      else if (!root.querySelector('.sn-card')) { root.textContent = ''; root.appendChild(h('p', { cls: 'empty-s', text: 'Could not load the episode notes right now. Retrying in 5 minutes.' })); stat.textContent = ''; }
      else stat.textContent = 'Could not refresh the episode notes (' + e.message + '). Retrying in 5 minutes.';
    });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
