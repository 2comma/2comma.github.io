/* /chart/social/pidgeonn/avium/: L's important notes from Pidgeon's Avium course cohort (Cohort #7) episodes, highest episode first,
   with L's course summary card at the end.
   Source: /chart-data/data/l-social-pidgeonn-avium.json  {updated_at, items: [{id, episode, published_at, title, url, body}], course_summary: {title, updated_at, author, body}}.
   Loaded through CI.load (insights.js): same-origin on 2comma.github.io, from https://2comma.github.io/chart-data/data/ elsewhere.
   Markup: **key point** (bold), ==key figure== (bold orange), "- " = bullet, blank line = new paragraph.
   Everything is rendered with textContent/DOM nodes, never innerHTML. An episode gets a plain <a> link only if its url is a YouTube watch URL
   (the Cohort #7 episodes are unlisted, so they carry no link); nothing is embedded and no external resource is loaded. */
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
  function ptText(iso, prefix) {
    var d = new Date(iso); if (isNaN(d)) return String(iso || '');
    return prefix + d.toLocaleString('en-US', { timeZone: PT, year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' PT';
  }
  function stamp(iso, prefix) {
    var d = new Date(iso); if (isNaN(d)) return h('span', { cls: 'stamp', text: String(iso || '') });
    var ut = d.toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' UTC';
    return h('time', { datetime: iso, cls: 'stamp' }, [h('span', { text: ptText(iso, prefix) }), ' · ', h('span', { text: ut })]);
  }
  var DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  function dayCls(iso) {
    var d = new Date(iso); if (isNaN(d)) return '';
    var s = d.toLocaleDateString('en-CA', { timeZone: PT });
    return ' ' + DOW[new Date(s + 'T12:00:00Z').getUTCDay()];
  }
  function epNum(it) { var n = Number(it.episode); return isNaN(n) ? -1 : n; }
  function render(d) {
    root.textContent = '';
    var items = (d && Array.isArray(d.items) ? d.items : []).slice().sort(function (a, b) { return epNum(b) - epNum(a); });
    var cs = d && d.course_summary && d.course_summary.body ? d.course_summary : null;
    if (!items.length && !cs) { root.appendChild(h('p', { cls: 'empty-s', text: 'No episode notes yet.' })); stat.textContent = ''; return; }
    items.forEach(function (it, i) {
      var t = h('h2', {}, [document.createTextNode('Episode ' + String(it.episode != null ? it.episode : '') + ' · '), document.createTextNode(String(it.title || ''))]);
      var kids = [t, stamp(it.published_at, 'Published '), body(it.body)];
      if (/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(String(it.url || ''))) {
        kids.push(h('p', { cls: 'meta2' }, [h('a', { href: it.url, target: '_blank', rel: 'noopener', text: 'Watch Episode ' + String(it.episode) + ' on YouTube' })]));
      }
      root.appendChild(h('article', { cls: 'post sn-card' + (i ? '' : ' cur') + dayCls(it.published_at), 'data-id': it.id || '' }, kids));
    });
    if (cs) {
      var st = h('p', { cls: 'stamp' }, [h('span', { text: 'By ' + String(cs.author || 'L') })]);
      if (cs.updated_at && !isNaN(new Date(cs.updated_at))) st.appendChild(document.createTextNode(' · ' + ptText(cs.updated_at, 'updated ')));
      root.appendChild(h('article', { cls: 'post sn-card course-summary', id: 'course-summary', 'data-id': 'course-summary' }, [
        h('h2', { text: String(cs.title || 'Course Summary · Key Reminders for Trading Success') }), st, body(cs.body)]));
    }
    stat.textContent = items.length + ' episode' + (items.length === 1 ? '' : 's') + ', highest episode first' + (cs ? ', with L\'s course summary at the end' : '') + '. Times shown in Pacific Time and UTC.';
  }
  function go() {
    C.load('l-social-pidgeonn-avium.json').then(render).catch(function (e) {
      if (/HTTP 404/.test(e.message)) render(null);
      else if (!root.querySelector('.sn-card')) { root.textContent = ''; root.appendChild(h('p', { cls: 'empty-s', text: 'Could not load the episode notes right now. Retrying in 5 minutes.' })); stat.textContent = ''; }
      else stat.textContent = 'Could not refresh the episode notes (' + e.message + '). Retrying in 5 minutes.';
    });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
