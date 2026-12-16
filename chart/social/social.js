/* /chart/social/: L's influencer tracking, one post per run (every 12 hours), several influencers per post.
   Source: /chart-data/data/l-social.json  {posts: [{id, posted_at, slot, title, intro, notes: [{slug, name, body}]}]}.
   /chart/social/ shows the newest post in full and older posts collapsed; /chart/social/<slug>/ lists that influencer's notes, newest first.
   Markup: **key point** (bold), ==key figure== (bold orange), blank line = new paragraph, "- " = bullet.
   Everything is rendered with textContent/DOM nodes, never innerHTML, so raw HTML or script in a post is just text. */
(function () {
  var C = window.CI, h = C.h, root = document.getElementById('posts'), stat = document.getElementById('status');
  var R = document.documentElement.getAttribute('data-soc-root') || './', SLUG = document.documentElement.getAttribute('data-slug');
  var INF = {}; (window.TCS_INF || []).forEach(function (r) { INF[r.slug] = r; });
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
    var pt = d.toLocaleString('en-US', { timeZone: PT, year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    var ut = d.toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' UTC';
    return h('time', { datetime: iso, cls: 'stamp' }, [h('span', { text: pt }), ' · ', h('span', { text: ut })]);
  }
  /* Pacific day + AM/PM of the post (a run's "slot"), e.g. {d: '2026-12-15', ap: 'AM'} */
  function ptParts(iso) {
    var d = new Date(iso); if (isNaN(d)) return null; var p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: PT, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return { d: p.year + '-' + p.month + '-' + p.day, ap: +p.hour < 12 ? 'AM' : 'PM' };
  }
  var DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function dayCls(p) { var q = ptParts(p.posted_at); if (!q) return ''; return ' ' + DOW[new Date(q.d + 'T12:00:00Z').getUTCDay()]; }
  function when(p) { var q = ptParts(p.posted_at); return q ? C.day(q.d) + ' · ' + q.ap : ''; }
  function titleEl(tag, lead, p) {
    var t = h(tag), w = when(p);
    t.appendChild(document.createTextNode(lead + (w ? ' ' : '')));
    if (w) t.appendChild(h('span', { cls: 'nw', text: w }));
    if (p.sample) { t.appendChild(document.createTextNode(' ')); t.appendChild(h('span', { cls: 'smp', text: 'SAMPLE, not real' })); }
    return t;
  }
  function nameOf(n) { return INF[n.slug] ? INF[n.slug].name : (n.name || n.slug || 'Unknown'); }
  function pfp(slug, size) {
    if (!INF[slug]) return null;
    return h('img', { cls: 'pfp', src: R + 'pfp/' + slug + '.jpg', alt: '', width: size, height: size, 'aria-hidden': 'true', decoding: 'async' });
  }
  function noteSec(n) {
    var nm = nameOf(n), hd = h('h3', { cls: 'sn-h' });
    if (INF[n.slug]) hd.appendChild(h('a', { href: R + n.slug + '/', title: "All of L's notes on " + nm }, [pfp(n.slug, 28), h('span', { text: nm })]));
    else hd.appendChild(h('span', { text: nm }));
    return h('section', { cls: 'sn', 'data-slug': n.slug || '' }, [hd, body(n.body)]);
  }
  function postBody(p) {
    var f = document.createDocumentFragment();
    if (p.intro) f.appendChild(body(p.intro));
    (p.notes || []).forEach(function (n) { f.appendChild(noteSec(n)); });
    return f;
  }
  function keyOf(p) { return String(p.id || p.posted_at || ''); }
  var openKeys = {};
  function mini(p) {
    var k = keyOf(p), d = h('details', { cls: 'mini' + dayCls(p) });
    if (openKeys[k]) d.open = true;
    d.addEventListener('toggle', function () { if (d.open) openKeys[k] = true; else delete openKeys[k]; });
    var names = (p.notes || []).map(nameOf), lead = names.length ? names.slice(0, 4).join(', ') + (names.length > 4 ? ', +' + (names.length - 4) + ' more' : '') : 'Summary only';
    d.appendChild(h('summary', { cls: 'mini-h' }, [
      h('span', { cls: 'mini-top' }, [titleEl('span', 'Influencer tracking', p), h('span', { cls: 'chev', 'aria-hidden': 'true' })]),
      stamp(p.posted_at), h('span', { cls: 'mini-lead', text: lead })
    ]));
    var b = h('div', { cls: 'mini-b' }); b.appendChild(postBody(p)); d.appendChild(b);
    return d;
  }
  function sorted(d) { return (d && d.posts || []).slice().sort(function (a, b) { return new Date(b.posted_at) - new Date(a.posted_at); }); }
  function renderIndex(d) {
    root.textContent = '';
    var posts = sorted(d);
    if (!posts.length) { root.appendChild(h('p', { cls: 'empty-s', text: 'No influencer tracking posted yet. L posts here every 12 hours.' })); stat.textContent = ''; return; }
    var cur = posts[0], older = posts.slice(1);
    var main = h('article', { cls: 'post cur soc-post' + dayCls(cur) }, [titleEl('h2', 'Influencer tracking', cur), stamp(cur.posted_at)]);
    main.appendChild(postBody(cur));
    if (!older.length) root.appendChild(main);
    else {
      var rail = h('aside', { cls: 'earlier', 'aria-label': 'Earlier posts' }, [h('h2', { cls: 'earlier-h', text: 'Earlier' })]);
      older.forEach(function (p) { rail.appendChild(mini(p)); });
      root.appendChild(h('div', { cls: 'an-cols' }, [main, rail]));
    }
    stat.textContent = posts.length + ' post' + (posts.length === 1 ? '' : 's') + '. Times shown in Pacific Time and UTC.';
  }
  function renderSlug(d) {
    root.textContent = '';
    var nm = INF[SLUG] ? INF[SLUG].name : SLUG, items = [];
    sorted(d).forEach(function (p) { (p.notes || []).forEach(function (n) { if (n.slug === SLUG) items.push({ p: p, n: n }); }); });
    if (!items.length) { root.appendChild(h('p', { cls: 'empty-s', text: 'No notes on ' + nm + ' yet. L posts influencer tracking every 12 hours.' })); stat.textContent = ''; return; }
    items.forEach(function (it, i) {
      root.appendChild(h('article', { cls: 'post sn-card' + (i ? '' : ' cur') + dayCls(it.p) }, [titleEl('h2', nm + ' ·', it.p), stamp(it.p.posted_at), body(it.n.body)]));
    });
    stat.textContent = items.length + ' note' + (items.length === 1 ? '' : 's') + ', newest first. Times shown in Pacific Time and UTC.';
  }
  var render = SLUG ? renderSlug : renderIndex;
  function go() {
    C.load('l-social.json').then(render).catch(function (e) {
      if (/HTTP 404/.test(e.message)) render(null); else stat.textContent = 'Could not load the posts (' + e.message + '). Retrying in 5 minutes.';
    });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
