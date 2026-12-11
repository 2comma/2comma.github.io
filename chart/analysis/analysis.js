/* /chart/analysis/: L's daily macro summaries, newest first. Source: /chart-data/data/l-analysis.json (posts[]).
   Markup in a post body: **key point** (bold), ==key figure== (bold orange), blank line = new paragraph, "- " = bullet.
   Everything is rendered with textContent/DOM nodes, never innerHTML, so raw HTML or script in a post is just text. */
(function () {
  var C = window.CI, h = C.h, root = document.getElementById('posts'), stat = document.getElementById('status');
  var TOK = /(\*\*[\s\S]+?\*\*|==[\s\S]+?==)/;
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
    var d = new Date(iso); if (isNaN(d)) return iso;
    var pt = d.toLocaleString('en-US', { timeZone: 'America/Los_Angeles', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    var ut = d.toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' UTC';
    return h('time', { datetime: iso, cls: 'stamp' }, [h('span', { text: pt }), ' · ', h('span', { text: ut })]);
  }
  function render(d) {
    root.textContent = '';
    var posts = (d && d.posts || []).slice().sort(function (a, b) { return new Date(b.posted_at) - new Date(a.posted_at); });
    if (!posts.length) { root.appendChild(h('p', { cls: 'empty-s', text: 'No analysis posted yet.' })); stat.textContent = ''; return; }
    posts.forEach(function (p) {
      var title = p.title || (p.for_date ? 'Macro read for ' + C.day(p.for_date) : 'Macro read');
      var t = h('h2', { text: title }); if (p.sample) t.appendChild(h('span', { cls: 'smp', text: 'SAMPLE, not real' }));
      root.appendChild(h('article', { cls: 'post' }, [t, stamp(p.posted_at), body(p.body)]));
    });
    stat.textContent = posts.length + ' post' + (posts.length === 1 ? '' : 's') + '. Times shown in Pacific Time and UTC.';
  }
  function go() {
    C.load('l-analysis.json').then(render).catch(function (e) {
      if (/HTTP 404/.test(e.message)) render(null); else stat.textContent = 'Could not load the analysis (' + e.message + '). Retrying in 5 minutes.';
    });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
