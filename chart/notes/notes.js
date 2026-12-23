/* /chart/notes/: L's standalone notes (l-notes.json) + browser-pinned cards (localStorage),
   searchable in one place. Strict DOM rendering (textContent + safe inline tokenizer, zero innerHTML). */
(function () {
  'use strict';
  var C = window.CI, h = C.h;
  var PIN_KEY = 'twocomma_chart_pinned_cards_v1';
  var LOC_KEY = 'twocomma_chart_custom_notes_v1';
  var PT = 'America/Los_Angeles';
  var root = document.getElementById('posts');
  var stat = document.getElementById('status');
  var qEl = document.getElementById('notes-q');
  var clrEl = document.getElementById('notes-clear');
  var cntEl = document.getElementById('notes-count');
  var addBtn = document.getElementById('add-toggle');
  var addForm = document.getElementById('add-form');
  var addCancel = document.getElementById('add-cancel');
  var addTitle = document.getElementById('add-title');
  var addTags = document.getElementById('add-tags');
  var addBody = document.getElementById('add-body');
  var pills = [].slice.call(document.querySelectorAll('.nt-pill'));

  var published = [];
  var pubLoaded = false;
  var pubErr = false;
  var filter = 'all';

  /* ---------- safe inline tokenizer (zero innerHTML) ---------- */
  function inline(text, into, ctx) {
    String(text || '').split(/(\*\*[^*]+\*\*|==[^=]+==)/g).forEach(function (part) {
      if (!part) return;
      var m;
      if ((m = /^\*\*([\s\S]+)\*\*$/.exec(part)) && !ctx.bold) {
        var s = h('strong'); inline(m[1], s, { bold: true, fig: ctx.fig }); into.appendChild(s);
      } else if ((m = /^==([\s\S]+)==$/.exec(part)) && !ctx.fig) {
        var f = h('span', { cls: 'fig' }); inline(m[1], f, { bold: ctx.bold, fig: true }); into.appendChild(f);
      } else {
        into.appendChild(document.createTextNode(part));
      }
    });
  }
  function renderBody(text) {
    var wrap = h('div', { cls: 'sn-body' });
    String(text || '').replace(/\r\n/g, '\n').trim().split(/\n\s*\n/).forEach(function (blk) {
      var lines = blk.split('\n').filter(function (l) { return l.trim(); });
      if (!lines.length) return;
      if (lines.every(function (l) { return /^\s*[-*•] /.test(l); })) {
        var ul = h('ul');
        lines.forEach(function (l) { var li = h('li'); inline(l.replace(/^\s*[-*•] /, ''), li, {}); ul.appendChild(li); });
        wrap.appendChild(ul);
      } else {
        var p = h('p');
        lines.forEach(function (l, i) { if (i) p.appendChild(h('br')); inline(l, p, {}); });
        wrap.appendChild(p);
      }
    });
    return wrap;
  }

  /* ---------- time helpers ---------- */
  var fmtPT = new Intl.DateTimeFormat('en-US', { timeZone: PT, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  var fmtUTC = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  function timeLabel(iso, prefix) {
    var d = new Date(iso);
    if (!iso || isNaN(d)) return '';
    return (prefix || '') + fmtPT.format(d) + ' PT · ' + fmtUTC.format(d) + ' UTC';
  }

  /* ---------- storage helpers ---------- */
  function readArr(key) {
    try { var r = localStorage.getItem(key); var a = r ? JSON.parse(r) : []; return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function writeArr(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
  }

  function safeRelHref(href) {
    var s = String(href || '').trim();
    return /^(\.\.\/|\.\/|#)/.test(s) ? s : '';
  }
  function safeExtHref(href) {
    var s = String(href || '').trim();
    return /^https:\/\//.test(s) ? s : '';
  }

  /* ---------- combine items ---------- */
  function allItems() {
    var out = [];
    published.forEach(function (it) {
      if (!it || !it.title) return;
      out.push({
        kind: 'pub',
        id: String(it.id || ''),
        title: String(it.title || ''),
        author: String(it.author || 'L'),
        ts: String(it.published_at || ''),
        stamp: timeLabel(it.published_at, ''),
        tags: Array.isArray(it.tags) ? it.tags.map(String) : [],
        sourceLabel: String(it.source_label || ''),
        sourceUrl: safeExtHref(it.source_url),
        body: String(it.body || '')
      });
    });
    readArr(LOC_KEY).forEach(function (it) {
      if (!it || !it.title) return;
      out.push({
        kind: 'loc',
        id: String(it.id || ''),
        title: String(it.title || ''),
        author: 'You',
        ts: String(it.createdAt || ''),
        stamp: timeLabel(it.createdAt, 'Saved '),
        tags: Array.isArray(it.tags) ? it.tags.map(String) : [],
        sourceLabel: 'Local note',
        body: String(it.body || '')
      });
    });
    readArr(PIN_KEY).forEach(function (it) {
      if (!it || !it.id) return;
      out.push({
        kind: 'pin',
        id: String(it.id),
        title: String(it.title || 'Pinned card'),
        author: '',
        ts: String(it.pinnedAt || ''),
        stamp: String(it.stamp || '') || timeLabel(it.pinnedAt, 'Pinned '),
        pinnedLabel: timeLabel(it.pinnedAt, 'Pinned '),
        tags: it.sourceLabel ? [String(it.sourceLabel)] : [],
        sourceLabel: String(it.sourceLabel || 'Chart'),
        sourceHref: safeRelHref(it.sourceHref),
        body: String(it.body || '')
      });
    });
    out.sort(function (a, b) {
      var ta = Date.parse(a.ts || '') || 0, tb = Date.parse(b.ts || '') || 0;
      return tb - ta;
    });
    return out;
  }

  function matches(it, q) {
    if (filter === 'notes' && it.kind === 'pin') return false;
    if (filter === 'pinned' && it.kind !== 'pin') return false;
    if (!q) return true;
    var hay = [it.title, it.body, it.author, it.sourceLabel, it.stamp, it.pinnedLabel || '', it.ts, (it.tags || []).join(' ')].join(' ').toLowerCase();
    return q.split(/\s+/).filter(Boolean).every(function (tok) { return hay.indexOf(tok) !== -1; });
  }

  function removeLocal(key, id) {
    writeArr(key, readArr(key).filter(function (x) { return x && x.id !== id; }));
    render();
  }

  function buildCard(it) {
    var cls = 'post sn-card nt-card ' + (it.kind === 'pub' ? 'nt-pub' : it.kind === 'pin' ? 'nt-pin' : 'nt-loc');
    var art = h('article', { cls: cls, 'data-id': it.id, 'data-kind': it.kind });
    art.appendChild(h('h2', { text: it.title }));

    var meta = h('div', { cls: 'nt-meta' });
    if (it.kind === 'pub') {
      meta.appendChild(h('span', { cls: 'nt-badge pub', text: 'Note · By ' + it.author }));
    } else if (it.kind === 'pin') {
      meta.appendChild(h('span', { cls: 'nt-badge pin', text: 'Pinned · ' + it.sourceLabel }));
    } else {
      meta.appendChild(h('span', { cls: 'nt-badge loc', text: 'Local note' }));
    }
    if (it.stamp) meta.appendChild(h('span', { text: it.stamp }));
    art.appendChild(meta);

    art.appendChild(renderBody(it.body));

    if (it.tags && it.tags.length && it.kind !== 'pin') {
      var tg = h('div', { cls: 'nt-tags' });
      it.tags.forEach(function (t) { if (t.trim()) tg.appendChild(h('span', { cls: 'nt-tag', text: t.trim() })); });
      if (tg.childNodes.length) art.appendChild(tg);
    }

    var foot = h('div', { cls: 'nt-foot' });
    var left = h('span');
    if (it.kind === 'pub' && it.sourceUrl) {
      left.appendChild(h('a', { href: it.sourceUrl, target: '_blank', rel: 'noopener', text: 'Source: ' + (it.sourceLabel || 'Link') }));
    } else if (it.kind === 'pin' && it.sourceHref) {
      left.appendChild(h('a', { href: it.sourceHref, text: 'Open source card (' + it.sourceLabel + ')' }));
    } else if (it.kind === 'loc') {
      left.appendChild(document.createTextNode('Stored in this browser'));
    }
    foot.appendChild(left);

    if (it.kind === 'pin') {
      var ub = h('button', { cls: 'nt-rm', type: 'button', text: 'Unpin' });
      ub.addEventListener('click', function () { removeLocal(PIN_KEY, it.id); });
      foot.appendChild(ub);
    } else if (it.kind === 'loc') {
      var db = h('button', { cls: 'nt-rm', type: 'button', text: 'Delete' });
      db.addEventListener('click', function () { removeLocal(LOC_KEY, it.id); });
      foot.appendChild(db);
    }
    if (left.childNodes.length || foot.childNodes.length > 1) art.appendChild(foot);
    return art;
  }

  function render() {
    var q = (qEl.value || '').trim().toLowerCase();
    clrEl.hidden = !q;
    var items = allItems();
    var shown = items.filter(function (it) { return matches(it, q); });
    var nPin = items.filter(function (x) { return x.kind === 'pin'; }).length;
    var nNote = items.length - nPin;

    cntEl.textContent = q
      ? (shown.length + ' of ' + items.length + ' matching')
      : (shown.length + ' ' + (shown.length === 1 ? 'item' : 'items'));

    root.textContent = '';
    if (!shown.length) {
      var emp = h('div', { cls: 'nt-empty' });
      if (q) {
        emp.appendChild(h('p', { text: 'No notes or pinned cards match "' + qEl.value.trim() + '".' }));
        var cb = h('button', { type: 'button', text: 'Clear search' });
        cb.addEventListener('click', function () { qEl.value = ''; render(); qEl.focus(); });
        emp.appendChild(cb);
      } else if (filter === 'pinned') {
        emp.appendChild(h('p', { text: 'No pinned cards yet. Click the pin icon on any card across Analysis, Social, Trend, Events, or Chart to save it here.' }));
      } else if (!pubLoaded && !pubErr) {
        emp.appendChild(h('p', { text: 'Loading notes…' }));
      } else {
        emp.appendChild(h('p', { text: 'No notes yet.' }));
      }
      root.appendChild(emp);
    } else {
      shown.forEach(function (it) { root.appendChild(buildCard(it)); });
    }

    stat.textContent = nNote + ' ' + (nNote === 1 ? 'note' : 'notes') + ' · ' + nPin + ' pinned ' + (nPin === 1 ? 'card' : 'cards') +
      (pubErr ? ' · Could not refresh published notes right now.' : ' · Times in Pacific Time and UTC.');
  }

  /* ---------- UI events ---------- */
  qEl.addEventListener('input', render);
  clrEl.addEventListener('click', function () { qEl.value = ''; render(); qEl.focus(); });
  pills.forEach(function (p) {
    p.addEventListener('click', function () {
      filter = p.getAttribute('data-filter') || 'all';
      pills.forEach(function (x) { x.setAttribute('aria-pressed', x === p ? 'true' : 'false'); });
      render();
    });
  });
  addBtn.addEventListener('click', function () {
    addForm.hidden = !addForm.hidden;
    addBtn.setAttribute('aria-expanded', addForm.hidden ? 'false' : 'true');
    if (!addForm.hidden) addTitle.focus();
  });
  addCancel.addEventListener('click', function () {
    addForm.hidden = true;
    addBtn.setAttribute('aria-expanded', 'false');
  });
  addForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var title = (addTitle.value || '').trim();
    var body = (addBody.value || '').trim();
    if (!title || !body) return;
    var tags = (addTags.value || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean);
    var list = readArr(LOC_KEY);
    list.unshift({ id: 'local-' + Date.now(), title: title, tags: tags, body: body, createdAt: new Date().toISOString() });
    writeArr(LOC_KEY, list);
    addTitle.value = ''; addTags.value = ''; addBody.value = '';
    addForm.hidden = true; addBtn.setAttribute('aria-expanded', 'false');
    render();
  });
  window.addEventListener('storage', function (e) {
    if (!e.key || e.key === PIN_KEY || e.key === LOC_KEY) render();
  });

  function loadPublished() {
    C.load('l-notes.json').then(function (d) {
      published = (d && Array.isArray(d.items)) ? d.items : [];
      pubLoaded = true; pubErr = false;
      render();
    }).catch(function () {
      pubLoaded = true; pubErr = true;
      render();
    });
  }
  render();
  loadPublished();
  setInterval(loadPublished, 5 * 60 * 1000);
})();
