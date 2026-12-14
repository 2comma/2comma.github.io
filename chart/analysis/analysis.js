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
  /* Title: always 'Macro read for <Ddd>, <Mon> <D>, <YYYY>' from the post's market day (for_date), whatever title text was stored. */
  var FD = /^\d{4}-\d{2}-\d{2}$/;
  function titleOf(p) { return p.for_date && FD.test(p.for_date) ? 'Macro read for ' + C.day(p.for_date) : (p.title || 'Macro read'); }
  var DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function dayCls(p) { if (!(p.for_date && FD.test(p.for_date))) return ''; var d = new Date(p.for_date + 'T12:00:00Z'); return isNaN(d) ? '' : ' ' + DOW[d.getUTCDay()]; }
  function titleEl(p, tag) {
    var t = h(tag), s = titleOf(p), m = /^(Macro read for) (.+)$/.exec(s);
    /* narrow screens: keep the date together so a wrapped title breaks after "Macro read for", not before the year */
    if (m) { t.appendChild(document.createTextNode(m[1] + ' ')); t.appendChild(h('span', { cls: 'nw', text: m[2] })); } else t.textContent = s; if (p.sample) t.appendChild(h('span', { cls: 'smp', text: 'SAMPLE, not real' }));
    return t;
  }
  /* One-line headline for an older post: its opening **bold lead-in** if it starts with one, else its first sentence/line; markup removed. */
  function headline(src) {
    var t = String(src || '').replace(/\r/g, '').trim(), m = /^\*\*([\s\S]+?)\*\*/.exec(t), s;
    if (m) s = m[1];
    else {
      s = (t.split(/\n/)[0] || '').replace(/^\s*[-*•]\s+/, '');
      var e = /^[\s\S]*?[.!?](?=\s|$)/.exec(s); if (e) s = e[0];
    }
    return s.replace(/\*\*|==/g, '').replace(/\s+/g, ' ').trim();
  }
  function keyOf(p) { return String(p.id || p.posted_at || p.for_date || ''); }
  var openKeys = {}; /* older posts the visitor expanded; kept across the 5-minute refresh */
  function mini(p) {
    var k = keyOf(p), d = h('details', { cls: 'mini' + dayCls(p) });
    if (openKeys[k]) d.open = true;
    d.addEventListener('toggle', function () { if (d.open) openKeys[k] = true; else delete openKeys[k]; });
    var sum = h('summary', { cls: 'mini-h' }, [
      h('span', { cls: 'mini-top' }, [titleEl(p, 'span'), h('span', { cls: 'chev', 'aria-hidden': 'true' })]),
      stamp(p.posted_at),
      h('span', { cls: 'mini-lead', text: headline(p.body) })
    ]);
    d.appendChild(sum); d.appendChild(body(p.body));
    return d;
  }
  function render(d) {
    root.textContent = '';
    var posts = (d && d.posts || []).slice().sort(function (a, b) { return new Date(b.posted_at) - new Date(a.posted_at); });
    if (!posts.length) { root.appendChild(h('p', { cls: 'empty-s', text: 'No analysis posted yet.' })); stat.textContent = ''; return; }
    var cur = posts[0], older = posts.slice(1);
    var main = h('article', { cls: 'post cur' + dayCls(cur) }, [titleEl(cur, 'h2'), stamp(cur.posted_at), body(cur.body)]);
    if (!older.length) { root.appendChild(main); }
    else {
      var rail = h('aside', { cls: 'earlier', 'aria-label': 'Earlier analysis' }, [h('h2', { cls: 'earlier-h', text: 'Earlier' })]);
      older.forEach(function (p) { rail.appendChild(mini(p)); });
      root.appendChild(h('div', { cls: 'an-cols' }, [main, rail]));
    }
    stat.textContent = posts.length + ' post' + (posts.length === 1 ? '' : 's') + '. Times shown in Pacific Time and UTC.';
  }
  function go() {
    C.load('l-analysis.json').then(render).catch(function (e) {
      if (/HTTP 404/.test(e.message)) render(null); else stat.textContent = 'Could not load the analysis (' + e.message + '). Retrying in 5 minutes.';
    });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
