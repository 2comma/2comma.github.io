/* TwoComma Chart: Share/Export on every card (owner request 2026-12-13). Shared by /chart/, /chart/lite/, /chart/trend/,
   /chart/events/, /chart/analysis/ and chart.twocommanews.com. Copy link (deep link + highlight), Save PNG, Copy PNG.
   PNGs are drawn on a plain canvas from the card's own DOM (no external libraries); chart cards add a lightweight-charts render.
   Network: only this origin, 2comma.github.io and data-api.binance.vision (work networks). */
(function () {
  'use strict';
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/[^\/]*$/, '') : './';
  var DATA = location.hostname === '2comma.github.io' ? '/chart-data/data/' : 'https://2comma.github.io/chart-data/data/';
  var BN = 'https://data-api.binance.vision/api/v3/';
  var LW_SRC = BASE + 'lite/vendor/lightweight-charts.standalone.production.js';
  var CRYPTO = { BTC: 'BTCUSDT', HYPE: 'HYPEUSDT', SOL: 'SOLUSDT', XRP: 'XRPUSDT' };
  var BN_IV = { '5': '5m', '15': '15m', '60': '1h', '240': '4h', 'D': '1d', 'W': '1w' };
  var PT = 'America/Los_Angeles', root = document.documentElement;
  var board = document.getElementById('board'), cardsRoot = document.getElementById('cards'), postsRoot = document.getElementById('posts');
  var KIND = board ? (document.querySelector('script[src*="lightweight-charts"]') && location.pathname.indexOf('/lite') > -1 ? 'lite' : (board.querySelector('.lw') ? 'lite' : 'grid')) : cardsRoot ? 'ins' : postsRoot ? 'post' : null;
  if (!KIND) return;
  if (KIND === 'grid' && /\/lite\/?$/.test(location.pathname)) KIND = 'lite';

  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function css(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }
  function getJSON(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function slug(s) { return String(s || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'card'; }
  function ymd() { var n = new Date(); return '' + n.getFullYear() + ('0' + (n.getMonth() + 1)).slice(-2) + ('0' + n.getDate()).slice(-2); }

  /* ---------- icons ---------- */
  var ICO = function (p, s) { return '<svg viewBox="0 0 24 24" width="' + (s || 14) + '" height="' + (s || 14) + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>'; };
  var P_SHARE = '<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>';
  var I_LINK = ICO('<path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/>');
  var I_IMG = ICO('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>');
  var I_COPY = ICO('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>');

  /* ---------- toast + clipboard ---------- */
  var toastEl = null, toastT = null;
  function toast(msg) {
    if (!toastEl) { toastEl = h('div', 'csh-toast'); toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { if (toastEl) toastEl.hidden = true; }, 2600);
  }
  function copyText(t) {
    function fallback() {
      return new Promise(function (ok, no) {
        var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
        document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, t.length);
        var good = false; try { good = document.execCommand('copy'); } catch (e) {}
        ta.remove(); good ? ok() : no(new Error('copy blocked'));
      });
    }
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).catch(fallback);
    return fallback();
  }
  function saveBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 4000);
  }

  /* ---------- card model: what each page's cards are ---------- */
  function cardOf(btn) { return btn._card; }
  function info(card) { // { id, title, url, slug }
    if (KIND === 'lite' || KIND === 'grid') {
      var id = card.getAttribute('gs-id');
      return { id: id, title: id, url: location.origin + location.pathname + '?card=' + encodeURIComponent(id), slug: slug(id) };
    }
    var t = card._shTitle || '';
    return { id: card.id, title: t, url: location.origin + location.pathname + '#' + card.id, slug: slug(card.id) };
  }

  /* ---------- share button ---------- */
  function shareBtn(card, title) {
    var b = h('button', 'csh'); b.type = 'button'; b.innerHTML = ICO(P_SHARE, 16); b.title = 'Share';
    b.setAttribute('aria-label', 'Share ' + title); b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b._card = card;
    function act() { if (menu && menuBtn === b) closeMenu(true); else openMenu(b); }
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (b._tap) { b._tap = false; return; } act(); });
    // gridstack cancels the click after a touch on the card header, so a touch tap acts on pointerup
    var dn = null;
    b.addEventListener('pointerdown', function (e) { b._tap = false; e.stopPropagation(); dn = e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    b.addEventListener('pointerup', function (e) { var d0 = dn; dn = null; if (!d0 || Math.abs(e.clientX - d0.x) > 10 || Math.abs(e.clientY - d0.y) > 10) return; e.preventDefault(); b._tap = true; act(); setTimeout(function () { b._tap = false; }, 600); });
    b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    b.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
    return b;
  }
  var usedIds = {};
  function uniqueId(base, el) { var id = base, n = 2; while (true) { var o = document.getElementById(id); if (!o || o === el) return id; id = base + '-' + (n++); } }
  function ptDate(iso) {
    var d = new Date(iso); if (isNaN(d)) return null;
    var p = {}; new Intl.DateTimeFormat('en-US', { timeZone: PT, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    return { d: p.year + '-' + p.month + '-' + p.day, hm: p.hour + p.minute };
  }

  /* ---------- pin to /chart/notes/ (localStorage) ---------- */
  var PIN_KEY = 'twocomma_chart_pinned_cards_v1';
  var P_PIN = '<path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/>';
  function loadPins() {
    try { var raw = localStorage.getItem(PIN_KEY); var a = raw ? JSON.parse(raw) : []; return Array.isArray(a) ? a : []; }
    catch (e) { return []; }
  }
  function savePins(arr) {
    try { localStorage.setItem(PIN_KEY, JSON.stringify(arr)); return true; }
    catch (e) { toast('Could not save pin (storage full)'); return false; }
  }
  function pageRelPath() {
    try {
      var bp = new URL(BASE, location.href).pathname;
      if (location.pathname.indexOf(bp) === 0) return location.pathname.slice(bp.length);
    } catch (e) {}
    return location.pathname.replace(/^\//, '');
  }
  function pageSourceLabel() {
    var t = (document.title || '').replace(/^TwoComma Chart\s*[·\-–]\s*/i, '').trim();
    return t || 'Chart';
  }
  function cardPinId(el) {
    var rel = pageRelPath().replace(/index\.html$/, '');
    var cid = (KIND === 'lite' || KIND === 'grid') ? String(el.getAttribute('gs-id') || '') : String(el.getAttribute('data-id') || el.id || '');
    return rel + '#' + (cid || slug(el._shTitle || 'card'));
  }
  function inlineMd(node) {
    if (!node) return '';
    if (node.nodeType === 3) return node.nodeValue || '';
    if (node.nodeType !== 1) return '';
    if (node.matches('.csh,.cpin,.inf,.rm,.tvl,.aib,.sai-rf,.sai-cur,.chev')) return '';
    var tag = node.tagName;
    if (tag === 'BR') return '\n';
    var inner = '';
    for (var i = 0; i < node.childNodes.length; i++) inner += inlineMd(node.childNodes[i]);
    if (tag === 'STRONG' || tag === 'B') return inner.trim() ? '**' + inner.trim() + '**' : '';
    if (node.classList && node.classList.contains('fig')) return inner.trim() ? '==' + inner.trim() + '==' : '';
    return inner;
  }
  function extractBody(el) {
    var blocks = [];
    if (KIND === 'post') {
      var rootEl = el.matches('details.mini') ? (el.querySelector('.mini-b') || el) : el;
      var kids = rootEl.children || [];
      for (var i = 0; i < kids.length; i++) {
        var c = kids[i];
        if (c.matches('.csh,.cpin,h2,.stamp,.mini-top,.meta2,summary')) continue;
        if (c.tagName === 'UL' || c.tagName === 'OL') {
          var lis = [];
          [].forEach.call(c.querySelectorAll(':scope > li'), function (li) {
            var txt = inlineMd(li).replace(/\s+/g, ' ').trim();
            if (txt) lis.push('- ' + txt);
          });
          if (lis.length) blocks.push(lis.join('\n'));
        } else if (c.classList && c.classList.contains('sn-body')) {
          [].forEach.call(c.children, function (sc) {
            if (sc.tagName === 'UL' || sc.tagName === 'OL') {
              var slis = [];
              [].forEach.call(sc.querySelectorAll(':scope > li'), function (li) {
                var txt = inlineMd(li).replace(/\s+/g, ' ').trim();
                if (txt) slis.push('- ' + txt);
              });
              if (slis.length) blocks.push(slis.join('\n'));
            } else {
              var st = inlineMd(sc).replace(/[ \t]+/g, ' ').trim();
              if (st) blocks.push(st);
            }
          });
        } else {
          var pt = inlineMd(c).replace(/[ \t]+/g, ' ').trim();
          if (pt) blocks.push(pt);
        }
      }
    } else if (KIND === 'ins') {
      [].forEach.call(el.querySelectorAll('.ic-b > *, .sai-b > *'), function (c) {
        if (c.matches('.csh,.cpin,canvas,svg')) return;
        var t = (c.textContent || '').replace(/\s+/g, ' ').trim();
        if (t) blocks.push(t);
      });
    } else {
      var sym = el.getAttribute('gs-id') || '';
      var px = el.querySelector('.px');
      var tf = el.querySelector('.tf,.badge');
      var parts = [];
      if (sym) parts.push('**' + sym + '**');
      if (px && px.textContent.trim()) parts.push('==' + px.textContent.replace(/\s+/g, ' ').trim() + '==');
      if (tf && tf.textContent.trim()) parts.push(tf.textContent.trim());
      if (parts.length) blocks.push(parts.join(' · '));
    }
    var out = blocks.join('\n\n').trim();
    return out || (el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 600);
  }
  function cardSnapshot(el, label) {
    var rel = pageRelPath().replace(/index\.html$/, '');
    var href = (KIND === 'lite' || KIND === 'grid')
      ? ('../' + rel + '?card=' + encodeURIComponent(el.getAttribute('gs-id') || ''))
      : ('../' + rel + (el.id ? '#' + encodeURIComponent(el.id) : ''));
    var st = el.querySelector('.stamp, .mini-d');
    var hEl = KIND === 'post' ? (el.matches('article') ? el.querySelector('h2') : el.querySelector('.mini-top > span')) : (KIND === 'ins' ? el.querySelector('.ic-h h2, .sai-h h2') : null);
    var title = ((hEl ? hEl.textContent : '') || el._shTitle || label || el.getAttribute('gs-id') || 'Card').replace(/\s+/g, ' ').trim();
    return {
      id: cardPinId(el),
      title: title,
      stamp: st ? st.textContent.replace(/\s+/g, ' ').trim() : '',
      sourceLabel: pageSourceLabel(),
      sourceHref: href,
      body: extractBody(el),
      pinnedAt: new Date().toISOString()
    };
  }
  function isPinned(id) { return loadPins().some(function (x) { return x && x.id === id; }); }
  function setPinUi(b, on, label) {
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    b.title = on ? 'Unpin from Notes' : 'Pin to Notes';
    b.setAttribute('aria-label', (on ? 'Unpin ' : 'Pin ') + (label || 'card') + (on ? ' from Notes' : ' to Notes'));
  }
  function pinBtn(el, label) {
    var b = h('button', 'cpin'); b.type = 'button';
    b.innerHTML = ICO(P_PIN, 14);
    b._el = el; b._label = label;
    setPinUi(b, isPinned(cardPinId(el)), label);
    function toggle() {
      var id = cardPinId(el), list = loadPins(), idx = -1;
      for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) { idx = i; break; }
      if (idx >= 0) {
        list.splice(idx, 1);
        if (savePins(list)) { setPinUi(b, false, label); toast('Unpinned'); }
      } else {
        list.unshift(cardSnapshot(el, label));
        if (savePins(list)) { setPinUi(b, true, label); toast('Pinned to Notes'); }
      }
    }
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (b._tap) { b._tap = false; return; } toggle(); });
    var dn = null;
    b.addEventListener('pointerdown', function (e) { b._tap = false; e.stopPropagation(); dn = e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    b.addEventListener('pointerup', function (e) { var d0 = dn; dn = null; if (!d0 || Math.abs(e.clientX - d0.x) > 10 || Math.abs(e.clientY - d0.y) > 10) return; e.preventDefault(); b._tap = true; toggle(); setTimeout(function () { b._tap = false; }, 600); });
    b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    b.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); });
    return b;
  }
  window.addEventListener('storage', function (e) {
    if (e.key && e.key !== PIN_KEY) return;
    [].forEach.call(document.querySelectorAll('.cpin'), function (b) { if (b._el) setPinUi(b, isPinned(cardPinId(b._el)), b._label); });
  });

  function scan() {
    if (KIND === 'lite' || KIND === 'grid') {
      [].forEach.call(board.querySelectorAll('.grid-stack-item'), function (it) {
        if (it.querySelector('.csh')) return;
        var ca = it.querySelector('.card-a'); if (!ca) return;
        var gid = it.getAttribute('gs-id'); ca.insertBefore(shareBtn(it, gid), ca.firstChild); ca.insertBefore(pinBtn(it, gid), ca.firstChild);
      });
    } else if (KIND === 'ins') {
      [].forEach.call(cardsRoot.querySelectorAll('section.icard'), function (s) {
        var hd = s.querySelector('.ic-h, .sai-h'); if (!hd) return;
        var t = hd.querySelector('h2'); var title = (t ? t.textContent : s.getAttribute('aria-label') || 'card').trim();
        if (!s.id) s.id = uniqueId(slug(title), s);
        s._shTitle = s.getAttribute('aria-label') || title;
        if (hd.querySelector('.csh')) return;
        var b = shareBtn(s, s._shTitle), pb = pinBtn(s, s._shTitle), inf = hd.querySelector(':scope > .inf'), fa = hd.querySelector(':scope > .sai-fa');
        if (fa) { fa.insertAdjacentElement('afterend', pb); pb.insertAdjacentElement('afterend', b); } else if (inf) { inf.insertAdjacentElement('afterend', pb); pb.insertAdjacentElement('afterend', b); } else { hd.appendChild(pb); hd.appendChild(b); }
      });
    } else if (KIND === 'post') {
      [].forEach.call(postsRoot.querySelectorAll('article.post, details.mini'), function (p) {
        var tm = p.querySelector('time[datetime]'), dt = tm && ptDate(tm.getAttribute('datetime'));
        var tEl = p.matches('article') ? p.querySelector('h2') : p.querySelector('.mini-top > span');
        var title = tEl ? tEl.firstChild && tEl.firstChild.nodeType === 3 ? tEl.firstChild.textContent : tEl.textContent : 'Analysis';
        p._shTitle = title.trim();
        if (!p.id && dt) { var base = 'post-' + dt.d, o = document.getElementById(base); p.id = !o || o === p ? base : uniqueId(base + '-' + dt.hm, p); }
        if (!p.id) p.id = uniqueId('post', p);
        if (p.querySelector('.csh')) return;
        var b = shareBtn(p, p._shTitle), allowPin = !(postsRoot && postsRoot.dataset.noPin === '1');
        if (p.matches('article')) { b.classList.add('csh-post'); p.insertBefore(b, p.firstChild); if (allowPin) { var pb = pinBtn(p, p._shTitle); pb.classList.add('cpin-post'); b.insertAdjacentElement('afterend', pb); } }
        else { var mt = p.querySelector('.mini-top'), ch = mt && mt.querySelector('.chev'); if (mt) { if (allowPin) mt.insertBefore(pinBtn(p, p._shTitle), ch || null); mt.insertBefore(b, ch || null); } }
      });
    }
  }

  /* ---------- menu ---------- */
  var menu = null, menuBtn = null, exporting = false;
  function closeMenu(refocus) {
    if (!menu) return;
    menu.remove(); menu = null;
    if (menuBtn) { menuBtn.setAttribute('aria-expanded', 'false'); if (refocus && menuBtn.isConnected) menuBtn.focus({ preventScroll: true }); }
    menuBtn = null;
  }
  function menuItem(icon, label, fn) {
    var b = h('button', 'csh-mi'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.innerHTML = icon; b.appendChild(h('span', null, label));
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeMenu(true); fn(); });
    return b;
  }
  function openMenu(btn) {
    closeMenu(); menuBtn = btn; btn.setAttribute('aria-expanded', 'true');
    var card = cardOf(btn), inf = info(card);
    menu = h('div', 'csh-menu'); menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Share ' + inf.title);
    menu.appendChild(menuItem(I_LINK, 'Copy link', function () { copyText(inf.url).then(function () { toast('Link copied!'); }, function () { toast('Couldn\u2019t copy automatically. Link: ' + inf.url); }); }));
    menu.appendChild(menuItem(I_IMG, 'Save PNG', function () { doPng(card, 'save'); }));
    if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) menu.appendChild(menuItem(I_COPY, 'Copy PNG', function () { doPng(card, 'copy'); }));
    document.body.appendChild(menu);
    var r = btn.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, w = menu.offsetWidth, mh = menu.offsetHeight, m = 8;
    var top = r.bottom + 6; if (top + mh > vh - m && r.top - 6 - mh >= m) top = r.top - 6 - mh;
    menu.style.left = Math.round(Math.max(m, Math.min(r.right - w, vw - m - w))) + 'px'; menu.style.top = Math.round(top) + 'px';
    menu.addEventListener('keydown', function (e) {
      var items = [].slice.call(menu.querySelectorAll('.csh-mi')), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    menu.querySelector('.csh-mi').focus({ preventScroll: true });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu) { e.stopPropagation(); closeMenu(true); } }, true);
  document.addEventListener('pointerdown', function (e) { if (menu && !menu.contains(e.target) && !(menuBtn && menuBtn.contains(e.target))) closeMenu(); }, true);
  window.addEventListener('resize', function () { closeMenu(); });
  document.addEventListener('scroll', function (e) { if (menu && !menu.contains(e.target)) closeMenu(); }, true);

  function doPng(card, mode) {
    if (exporting) return; exporting = true;
    var inf = info(card), name = inf.slug + '-' + ymd() + '.png';
    var p = buildPng(card, inf);
    if (mode === 'copy') {
      var blobP = p.then(function (r) { return r; });
      var item; try { item = new window.ClipboardItem({ 'image/png': blobP }); } catch (e) { item = null; }
      toast('Preparing image\u2026');
      var w = item ? navigator.clipboard.write([item]) : blobP.then(function (b) { return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': b })]); });
      w.then(function () { toast('Image copied!'); }, function () { return blobP.then(function (b) { saveBlob(b, name); toast('Copy blocked, saved PNG instead'); }); })
        .catch(function (e) { toast('Couldn\u2019t build the image (' + (e && e.message || 'error') + ')'); }).then(function () { exporting = false; });
      return;
    }
    toast('Preparing image\u2026');
    p.then(function (b) { saveBlob(b, name); toast('PNG saved'); }).catch(function (e) { toast('Couldn\u2019t build the image (' + (e && e.message || 'error') + ')'); }).then(function () { exporting = false; });
  }

  /* ---------- PNG: clone the card off screen at a fixed width and paint its layout boxes, text and SVGs on a 2x canvas ---------- */
  var S = 2, PAD = 24;
  function rr(ctx, x, y, w, hh, r) { r = Math.max(0, Math.min(r, w / 2, hh / 2)); ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function rad(cs, r) { var v = cs.borderTopLeftRadius || '0'; return v.indexOf('%') > -1 ? Math.min(r.width, r.height) * parseFloat(v) / 100 : parseFloat(v) || 0; }
  function vis(c) { return c && c !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(c); }
  var SVG_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'fill-opacity', 'stroke-opacity', 'stop-color', 'stop-opacity', 'font-family', 'font-size', 'font-weight', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'visibility', 'display'];
  function svgImage(svg, r) {
    var c = svg.cloneNode(true), src = [svg].concat([].slice.call(svg.querySelectorAll('*'))), dst = [c].concat([].slice.call(c.querySelectorAll('*')));
    src.forEach(function (el, i) { var cs = getComputedStyle(el), st = ''; SVG_PROPS.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) st += p + ':' + v + ';'; }); dst[i].setAttribute('style', st); dst[i].removeAttribute('class'); });
    c.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); c.setAttribute('width', Math.round(r.width * S)); c.setAttribute('height', Math.round(r.height * S));
    if (!c.getAttribute('viewBox')) c.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
    var xml = new XMLSerializer().serializeToString(c);
    return new Promise(function (ok) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); });
  }
  function tt(s, tr) { return tr === 'uppercase' ? s.toUpperCase() : tr === 'lowercase' ? s.toLowerCase() : tr === 'capitalize' ? s.replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : s; }
  function paintNode(ctx, el, O, imgs, alpha) {
    if (el.nodeType === 3) return paintText(ctx, el, O, alpha);
    if (el.nodeType !== 1) return;
    var cs = getComputedStyle(el); if (cs.display === 'none') return;
    var a = alpha * (parseFloat(cs.opacity) || (cs.opacity === '0' ? 0 : 1)); if (a <= 0.01) return;
    var tag = el.tagName.toLowerCase(), r = el.getBoundingClientRect(), x = r.left - O.x, y = r.top - O.y, R = rad(cs, r), hidden = cs.visibility === 'hidden';
    if (!hidden && r.width && r.height) {
      ctx.globalAlpha = a;
      if (vis(cs.backgroundColor)) { ctx.fillStyle = cs.backgroundColor; if (cs.display === 'inline') [].forEach.call(el.getClientRects(), function (q) { ctx.fillRect(q.left - O.x, q.top - O.y, q.width, q.height); }); else { rr(ctx, x, y, r.width, r.height, R); ctx.fill(); } }
      var bw = ['Top', 'Right', 'Bottom', 'Left'].map(function (s) { return { w: parseFloat(cs['border' + s + 'Width']) || 0, c: cs['border' + s + 'Color'], s: cs['border' + s + 'Style'] }; });
      var same = bw.every(function (b) { return b.w === bw[0].w && b.c === bw[0].c; });
      if (same && bw[0].w && vis(bw[0].c) && bw[0].s !== 'none') { ctx.strokeStyle = bw[0].c; ctx.lineWidth = bw[0].w; if (bw[0].s === 'dashed') ctx.setLineDash([4, 3]); rr(ctx, x + bw[0].w / 2, y + bw[0].w / 2, r.width - bw[0].w, r.height - bw[0].w, Math.max(0, R - bw[0].w / 2)); ctx.stroke(); ctx.setLineDash([]); }
      else if (bw.some(function (b) { return b.w; })) {
        ctx.save(); rr(ctx, x, y, r.width, r.height, R); ctx.clip();
        if (bw[0].w && vis(bw[0].c)) { ctx.fillStyle = bw[0].c; ctx.fillRect(x, y, r.width, bw[0].w); }
        if (bw[2].w && vis(bw[2].c)) { ctx.fillStyle = bw[2].c; ctx.fillRect(x, y + r.height - bw[2].w, r.width, bw[2].w); }
        if (bw[3].w && vis(bw[3].c)) { ctx.fillStyle = bw[3].c; ctx.fillRect(x, y, bw[3].w, r.height); }
        if (bw[1].w && vis(bw[1].c)) { ctx.fillStyle = bw[1].c; ctx.fillRect(x + r.width - bw[1].w, y, bw[1].w, r.height); }
        ctx.restore();
      }
      if (cs.display === 'list-item' && cs.listStyleType !== 'none') {
        var lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5; ctx.fillStyle = cs.color; ctx.beginPath(); ctx.arc(x - 11, y + lh / 2, Math.max(2, parseFloat(cs.fontSize) * 0.16), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (tag === 'svg') { var im = imgs.get(el); if (im && !hidden) { ctx.globalAlpha = a; ctx.drawImage(im, x, y, r.width, r.height); ctx.globalAlpha = 1; } return; }
    if (el._shot) { if (el._shot.img) ctx.drawImage(el._shot.img, x, y, r.width, r.height); return; }
    if (tag === 'canvas' || tag === 'iframe' || tag === 'script' || tag === 'style') return;
    if (tag === 'img') { if (el.complete && el.naturalWidth) try { ctx.drawImage(el, x, y, r.width, r.height); } catch (e) {} return; }
    var clip = cs.overflowX !== 'visible' || cs.overflowY !== 'visible';
    if (clip) { ctx.save(); rr(ctx, x, y, r.width, r.height, R); ctx.clip(); }
    for (var n = el.firstChild; n; n = n.nextSibling) paintNode(ctx, n, O, imgs, a);
    if (clip) ctx.restore();
  }
  var rng = document.createRange();
  function paintText(ctx, node, O, alpha) {
    var txt = node.nodeValue; if (!txt || !/\S/.test(txt)) return;
    var p = node.parentElement, cs = getComputedStyle(p); if (cs.visibility === 'hidden') return;
    ctx.globalAlpha = alpha; ctx.fillStyle = cs.color; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.font = (cs.fontStyle === 'italic' ? 'italic ' : '') + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    if ('letterSpacing' in ctx) ctx.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    var m = ctx.measureText('Hg'), A = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * 0.8, D = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * 0.2;
    var under = /underline/.test(cs.textDecorationLine || cs.textDecoration || ''), tr = cs.textTransform;
    var re = /\S+/g, mt;
    while ((mt = re.exec(txt))) {
      rng.setStart(node, mt.index); rng.setEnd(node, mt.index + mt[0].length);
      var rects = rng.getClientRects();
      if (rects.length === 1) drawW(tt(mt[0], tr), rects[0]);
      else for (var i = 0; i < mt[0].length; i++) { rng.setStart(node, mt.index + i); rng.setEnd(node, mt.index + i + 1); var q = rng.getClientRects()[0]; if (q) drawW(tt(mt[0][i], tr), q); }
    }
    function drawW(w, q) {
      if (!q.width) return;
      var by = q.top - O.y + A + (q.height - A - D) / 2;
      ctx.fillText(w, q.left - O.x, by);
      if (under) ctx.fillRect(q.left - O.x, by + 2, q.width, 1);
    }
    ctx.globalAlpha = 1; if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
  }
  function lw() {
    if (window.LightweightCharts) return Promise.resolve(window.LightweightCharts);
    if (!lw.p) lw.p = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LW_SRC; s.onload = function () { window.LightweightCharts ? ok(window.LightweightCharts) : no(new Error('chart library missing')); }; s.onerror = function () { lw.p = null; no(new Error('chart library failed to load')); }; document.head.appendChild(s); });
    return lw.p;
  }
  var fParts = new Intl.DateTimeFormat('en-US', { timeZone: PT, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }), offC = {};
  function ptOff(s) { var k = Math.floor(s / 3600); if (offC[k] != null) return offC[k]; var p = {}; fParts.formatToParts(new Date(k * 3600000)).forEach(function (x) { p[x.type] = x.value; }); return (offC[k] = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - k * 3600000) / 1000)); }
  function cTime(s, iv) { if (iv === 'D' || iv === 'W') { var d = new Date(s * 1000); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; } return s + ptOff(s); }
  /* render candles off screen at exactly w*2 x h*2 device pixels and return the screenshot canvas */
  function chartShot(LW, w, hh, bars, pf) {
    var dpr = window.devicePixelRatio || 1, k = S / dpr, host = h('div');
    host.style.cssText = 'position:fixed;left:-99999px;top:0;pointer-events:none;width:' + (w * k) + 'px;height:' + (hh * k) + 'px';
    document.body.appendChild(host);
    var line = css('--line'), up = css('--brand'), dn = css('--down'), c = null, shot = null;
    try {
      c = LW.createChart(host, { width: Math.round(w * k), height: Math.round(hh * k), layout: { background: { type: 'solid', color: css('--surface') }, textColor: css('--muted'), fontSize: 11 * k, attributionLogo: false, fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' },
        grid: { vertLines: { color: line + '66' }, horzLines: { color: line + '66' } }, rightPriceScale: { borderColor: line }, timeScale: { borderColor: line, timeVisible: true, secondsVisible: false, rightOffset: 3 }, crosshair: { mode: 0 } });
      var sr = c.addSeries(LW.CandlestickSeries, { upColor: up, downColor: dn, borderVisible: false, wickUpColor: up, wickDownColor: dn, priceFormat: pf || { type: 'price' } });
      sr.setData(bars); c.timeScale().fitContent(); shot = c.takeScreenshot();
    } catch (e) { shot = null; }
    if (c) c.remove(); host.remove();
    return shot;
  }
  function tfSel() { var s = document.getElementById('tf'); return s ? { v: s.value, t: s.options[s.selectedIndex].text } : { v: '60', t: '1h' }; }
  function fmtPx(v, f) { if (typeof v !== 'number' || !isFinite(v)) return '\u2013'; if (f === 'y') return v.toFixed(3) + '%'; var d = v >= 1 ? 2 : v >= 0.01 ? 4 : 6; return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); }
  /* /chart/ (TradingView iframes can't be screenshotted): candles from Binance (crypto) or the chart-data JSON (built-ins) */
  function fullCandles(it, iv) {
    var t = it._t || {}, id = it.getAttribute('gs-id'), sym = String(t.sym || ''), m = /^(?:BINANCE:)?([A-Z0-9]{2,15})USDT$/.exec(sym);
    var bsym = t.cat === 'custom' ? (m ? m[1] + 'USDT' : null) : CRYPTO[id] || null;
    if (bsym) {
      return Promise.all([getJSON(BN + 'klines?symbol=' + bsym + '&interval=' + BN_IV[iv] + '&limit=300'), getJSON(BN + 'ticker/24hr?symbol=' + bsym).catch(function () { return null; })]).then(function (r) {
        var cs = r[0].map(function (k) { return [Math.floor(k[0] / 1000), +k[1], +k[2], +k[3], +k[4]]; }), last = cs.length ? cs[cs.length - 1][4] : null;
        return { cs: cs, iv: iv, px: r[1] ? +r[1].lastPrice : last, chg: r[1] ? +r[1].priceChangePercent : null, chgL: '24h', src: 'Binance spot ' + bsym.replace('USDT', '/USDT') };
      });
    }
    if (t.cat === 'custom') return Promise.reject(new Error('no public candle feed'));
    var tryIv = function (d) { var order = [iv, iv === '5' ? '15' : iv === 'W' ? 'D' : iv, '60', 'D']; for (var i = 0; i < order.length; i++) if (d.iv && d.iv[order[i]] && d.iv[order[i]].length) return order[i]; return null; };
    return getJSON(DATA + 'ai/' + id + '.json?m=' + Math.floor(Date.now() / 60000)).catch(function () { return getJSON(DATA + id + '.json?m=' + Math.floor(Date.now() / 60000)); }).then(function (d) {
      var use = tryIv(d); if (!use) throw new Error('no candles');
      return getJSON(DATA + 'ai-panel.json?m=' + Math.floor(Date.now() / 60000)).catch(function () { return null; }).then(function (p) {
        var cs = d.iv[use], q = p && p.tickers && p.tickers[id], fmt = (q && q.fmt) || (t.fmt) || null;
        return { cs: cs, iv: use, px: q && q.price != null ? q.price : cs[cs.length - 1][4], chg: q ? q.chg24_pct : null, chgL: q && q.kind === 'crypto' ? '24h' : 'vs prev close', fmt: fmt, src: (q && q.src && q.src.candles) || d.src || 'Snapshot' };
      });
    });
  }
  function buildPng(card, inf) {
    var W = KIND === 'post' ? (card.matches('article') ? 820 : 640) : KIND === 'ins' ? 640 : 960;
    var wrap = h('div', 'csh-x'); wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + W + 'px;pointer-events:none;z-index:-1;background:var(--bg)' + ((KIND === 'lite' || KIND === 'grid') ? ';height:560px' : '');
    var src = (KIND === 'lite' || KIND === 'grid') ? card.querySelector('.card') : card, c = src.cloneNode(true);
    c.removeAttribute('id'); [].forEach.call(c.querySelectorAll('[id]'), function (e) { if (!(e instanceof SVGElement)) e.removeAttribute('id'); });
    if (c.tagName === 'DETAILS') c.open = true;
    c.style.height = (KIND === 'lite' || KIND === 'grid') ? '100%' : ''; c.style.margin = '0'; c.style.position = 'relative'; c.style.inset = 'auto';
    wrap.appendChild(c); document.body.appendChild(wrap);
    var tf = tfSel(), jobs = [];
    var chartBox = null, chartP = Promise.resolve();
    if (KIND === 'lite' || KIND === 'grid') {
      var hd = c.querySelector('.card-h'), chip = h('span', 'csh-tf', tf.t);
      var anchor = hd.querySelector('.px') || hd.querySelector('.card-a'); hd.insertBefore(chip, anchor);
      var cb = c.querySelector('.card-b'); cb.innerHTML = ''; chartBox = h('div', 'csh-cb'); cb.appendChild(chartBox);
      if (KIND === 'lite') {
        var ser = card._series;
        chartP = lw().then(function (LW) {
          var r = chartBox.getBoundingClientRect(), bars = ser && ser.data ? ser.data().slice() : [];
          var img = bars.length ? chartShot(LW, r.width, r.height, bars, ser.options().priceFormat) : (card._chart ? card._chart.takeScreenshot() : null);
          chartBox._shot = { img: img };
          if (!img) chartBox.appendChild(h('div', 'csh-note', 'Chart not loaded yet'));
        }).catch(function () { chartBox._shot = { img: null }; chartBox.appendChild(h('div', 'csh-note', 'Chart unavailable')); });
      } else {
        var iv = BN_IV[tf.v] ? tf.v : '60';
        chartP = Promise.all([lw(), fullCandles(card, iv)]).then(function (r) {
          var d = r[1], br = chartBox.getBoundingClientRect();
          var px = h('span', 'csh-px'); px.appendChild(h('b', null, fmtPx(d.px, d.fmt)));
          if (d.chg != null && isFinite(d.chg)) px.appendChild(h('span', d.chg >= 0 ? 'up' : 'dn', (d.chg >= 0 ? '+' : '\u2212') + Math.abs(d.chg).toFixed(2) + '% ' + d.chgL));
          hd.insertBefore(px, hd.querySelector('.card-a'));
          var src2 = h('div', 'csh-src', d.src + (d.iv !== iv ? ' \u00b7 ' + ({ '15': '15m', '60': '1h', '240': '4h', 'D': '1D' }[d.iv] || d.iv) + ' candles (closest available)' : '')); c.insertBefore(src2, c.querySelector('.card-b'));
          br = chartBox.getBoundingClientRect();
          var last = d.cs[d.cs.length - 1][4], pf = d.fmt === 'y' ? { type: 'price', precision: 3, minMove: 0.001 } : last >= 1 ? { type: 'price', precision: 2, minMove: 0.01 } : { type: 'price', precision: 6, minMove: 0.000001 };
          chartBox._shot = { img: chartShot(r[0], br.width, br.height, d.cs.map(function (k) { return { time: cTime(k[0], d.iv), open: k[1], high: k[2], low: k[3], close: k[4] }; }), pf) };
        }).catch(function (e) {
          chartBox._shot = { img: null };
          chartBox.appendChild(h('div', 'csh-note', 'Live chart for ' + inf.id + ' is only available on TradingView (' + (e && e.message || 'no public candle feed') + '). Open: ' + inf.url));
        });
      }
    }
    return Promise.all([chartP, (document.fonts && document.fonts.ready) || Promise.resolve()]).then(function () {
      var cr = c.getBoundingClientRect(), imgs = new Map();
      [].forEach.call(c.querySelectorAll('svg'), function (s) { if (s.closest('.csh')) return; var r = s.getBoundingClientRect(); if (r.width && r.height && !s.parentElement.closest('svg')) jobs.push(svgImage(s, r).then(function (im) { if (im) imgs.set(s, im); })); });
      return Promise.all(jobs).then(function () {
        var FH = css('--font-head') || 'monospace', FB = css('--font-body') || 'sans-serif', CW = cr.width + 2 * PAD, footH = 44, CH = cr.height + 2 * PAD + footH;
        var cv = document.createElement('canvas'); cv.width = Math.round(CW * S); cv.height = Math.round(CH * S);
        var ctx = cv.getContext('2d'); ctx.scale(S, S);
        ctx.fillStyle = css('--bg') || '#0B0F14'; ctx.fillRect(0, 0, CW, CH);
        paintNode(ctx, c, { x: cr.left - PAD, y: cr.top - PAD }, imgs, 1);
        var fy = PAD + cr.height + 18;
        ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(PAD, fy + 0.5); ctx.lineTo(CW - PAD, fy + 0.5); ctx.stroke();
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.font = '600 12px ' + FH; ctx.fillStyle = css('--muted');
        var url = inf.url, maxW = CW - 2 * PAD - 150; while (ctx.measureText(url).width > maxW && url.length > 20) url = url.slice(0, -2); if (url !== inf.url) url += '\u2026';
        ctx.fillText(url, PAD, fy + 24);
        ctx.textAlign = 'right'; ctx.font = '800 12px ' + FH; ctx.fillStyle = css('--brand'); ctx.fillText('TwoComma Chart', CW - PAD, fy + 24);
        wrap.remove();
        return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('PNG encode failed')); }, 'image/png'); });
      });
    }).catch(function (e) { wrap.remove(); throw e; });
  }

  /* ---------- deep links: ?card=ID (grid pages) or #id (trend, events, analysis); scroll + brief highlight ---------- */
  function flash(el) {
    var tgt = (KIND === 'lite' || KIND === 'grid') ? el.querySelector('.card') || el : el;
    if (tgt.tagName === 'DETAILS' && !tgt.open) tgt.open = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    tgt.classList.remove('csh-flash'); void tgt.offsetWidth; tgt.setAttribute('data-csh-linked', '1'); tgt.classList.add('csh-flash');
    setTimeout(function () { tgt.classList.remove('csh-flash'); }, 2300);
  }
  function findTarget() {
    if (KIND === 'lite' || KIND === 'grid') {
      var q; try { q = new URLSearchParams(location.search).get('card'); } catch (e) { q = null; } if (!q) return null;
      var want = q.trim().toUpperCase(), hit = null;
      [].forEach.call(board.querySelectorAll('.grid-stack-item'), function (it) { if (!hit && String(it.getAttribute('gs-id')).toUpperCase() === want) hit = it; });
      return { el: hit, done: function () { try { var u = new URL(location.href); u.searchParams.delete('card'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {} } };
    }
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return null;
    var el = document.getElementById(id); return { el: el && (el.matches('section.icard, article.post, details.mini') ? el : null), done: function () {} };
  }
  function deepLink(maxMs) {
    var t0 = Date.now();
    (function tryIt() {
      var t = findTarget(); if (!t) return;
      if (t.el) { setTimeout(function () { flash(t.el); t.done(); }, 250); return; }
      if (Date.now() - t0 < maxMs) setTimeout(tryIt, 250); else t.done();
    })();
  }
  window.addEventListener('hashchange', function () { if (KIND !== 'lite' && KIND !== 'grid') deepLink(3000); });

  var scanQ = false;
  function queueScan() { if (scanQ) return; scanQ = true; requestAnimationFrame(function () { scanQ = false; scan(); }); }
  function init() {
    scan();
    new MutationObserver(queueScan).observe(board || cardsRoot || postsRoot, { childList: true, subtree: true });
    deepLink(15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); }); else setTimeout(init, 0);
  window.__cardShare = { kind: KIND, png: function (sel) { var el = document.querySelector(sel); return buildPng(el, info(el)); } };
})();
