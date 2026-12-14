/* TwoComma News: Share button on every news card / list row (owner request 2026-12-13). Copy link (deep link to the story on its day page,
   scrolls to + highlights it), Save PNG and Copy PNG (2x, self-contained, theme matched). Menu + PNG painter are shared with the chart's card-share.js
   (2comma.github.io/chart); no external libraries, no network. Loaded on every page by build.py; cards are found at runtime, so every future
   publish gets the button automatically. */
(function () {
  'use strict';
  var root = document.documentElement;
  var LG = /^zh-Hant/i.test(root.lang) ? 'zh-Hant' : /^zh/i.test(root.lang) ? 'zh-Hans' : 'en';
  var STR = {
    en: { share: 'Share', copy: 'Copy link', save: 'Save PNG', copypng: 'Copy PNG', copied: 'Link copied!', nocopy: 'Couldn\u2019t copy automatically. Link: ', prep: 'Preparing image\u2026', imgcopied: 'Image copied!', blocked: 'Copy blocked, saved PNG instead', saved: 'PNG saved', fail: 'Couldn\u2019t build the image' },
    'zh-Hant': { share: '\u5206\u4eab', copy: '\u8907\u88fd\u9023\u7d50', save: '\u5132\u5b58 PNG', copypng: '\u8907\u88fd PNG', copied: '\u5df2\u8907\u88fd\u9023\u7d50\uff01', nocopy: '\u7121\u6cd5\u81ea\u52d5\u8907\u88fd\u3002\u9023\u7d50\uff1a', prep: '\u6b63\u5728\u7522\u751f\u5716\u7247\u2026', imgcopied: '\u5df2\u8907\u88fd\u5716\u7247\uff01', blocked: '\u7121\u6cd5\u8907\u88fd\uff0c\u5df2\u6539\u70ba\u5132\u5b58 PNG', saved: '\u5df2\u5132\u5b58 PNG', fail: '\u7121\u6cd5\u7522\u751f\u5716\u7247' },
    'zh-Hans': { share: '\u5206\u4eab', copy: '\u590d\u5236\u94fe\u63a5', save: '\u4fdd\u5b58 PNG', copypng: '\u590d\u5236 PNG', copied: '\u5df2\u590d\u5236\u94fe\u63a5\uff01', nocopy: '\u65e0\u6cd5\u81ea\u52a8\u590d\u5236\u3002\u94fe\u63a5\uff1a', prep: '\u6b63\u5728\u751f\u6210\u56fe\u7247\u2026', imgcopied: '\u5df2\u590d\u5236\u56fe\u7247\uff01', blocked: '\u65e0\u6cd5\u590d\u5236\uff0c\u5df2\u6539\u4e3a\u4fdd\u5b58 PNG', saved: '\u5df2\u4fdd\u5b58 PNG', fail: '\u65e0\u6cd5\u751f\u6210\u56fe\u7247' }
  };
  function L(k) { return STR[LG][k] || STR.en[k]; }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function css(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'story'; }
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


  /* ---------- card model: a news card (section pages) or a story row (landing lists, day / week pages) ---------- */
  var CARD = 'article.ncard, .list li';
  function cardOf(btn) { return btn._card; }
  function isCard(c) { return !c.closest('.ecard, .modal') && c.querySelector('a.hl[data-id]'); }
  function info(card) { // { id, title, url, slug }
    var a = card.querySelector('a.hl[data-id]'), id = a.getAttribute('data-id'), day = card.getAttribute('data-day') || id.slice(0, 10);
    var base = (a.getAttribute('href') || '').replace(/item\/[^\/]*$/, '');
    if (base.charAt(0) !== '/') base = '/';
    return { id: id, title: a.textContent.trim(), url: location.origin + base + 'day/' + day + '.html#' + encodeURIComponent(id), slug: slug(id) };
  }
  function shareBtn(card) {
    var b = h('button', 'csh'); b.type = 'button'; b.innerHTML = ICO(P_SHARE, 16); b.title = L('share');
    b.setAttribute('aria-label', L('share') + ': ' + info(card).title); b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b._card = card;
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (menu && menuBtn === b) closeMenu(true); else openMenu(b); });
    return b;
  }
  function scan() {
    [].forEach.call(document.querySelectorAll(CARD), function (c) {
      if (c.querySelector(':scope .csh') || !isCard(c)) return;
      var b = shareBtn(c), meta = c.querySelector('.meta');
      if (meta) { b.classList.add('csh-m'); meta.appendChild(b); } else { b.classList.add('csh-r'); c.appendChild(b); }
    });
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
    menu = h('div', 'csh-menu'); menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', L('share') + ' ' + inf.title);
    menu.appendChild(menuItem(I_LINK, L('copy'), function () { copyText(inf.url).then(function () { toast(L('copied')); }, function () { toast(L('nocopy') + inf.url); }); }));
    menu.appendChild(menuItem(I_IMG, L('save'), function () { doPng(card, 'save'); }));
    if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) menu.appendChild(menuItem(I_COPY, L('copypng'), function () { doPng(card, 'copy'); }));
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
      toast(L('prep'));
      var w = item ? navigator.clipboard.write([item]) : blobP.then(function (b) { return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': b })]); });
      w.then(function () { toast(L('imgcopied')); }, function () { return blobP.then(function (b) { saveBlob(b, name); toast(L('blocked')); }); })
        .catch(function (e) { toast(L('fail')); }).then(function () { exporting = false; });
      return;
    }
    toast(L('prep'));
    p.then(function (b) { saveBlob(b, name); toast(L('saved')); }).catch(function (e) { toast(L('fail')); }).then(function () { exporting = false; });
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

  function buildPng(card, inf) {
    var W = 560, wrap = h('div', 'csh-x'); wrap.setAttribute('aria-hidden', 'true');
    wrap.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + W + 'px;pointer-events:none;z-index:-1;background:var(--bg)';
    var c = card.cloneNode(true); c.removeAttribute('id'); c.style.margin = '0';
    [].forEach.call(c.querySelectorAll('.csh'), function (e) { e.remove(); });
    // rebuild the minimal ancestors the page CSS needs (.ngrid / .top10 / ol.list) so the clone styles exactly like the live card
    var inner = c, isLi = card.tagName === 'LI';
    if (isLi) {
      var ol = card.parentElement, pre = getComputedStyle(card, '::before'), n = [].indexOf.call(ol.children, card) + 1;
      var rk = h('b', 'csh-rk', (n < 10 ? '0' : '') + n); // the list number is a CSS counter pseudo-element, which the painter can't see
      rk.style.cssText = 'flex:none;font-family:' + pre.fontFamily + ';font-size:' + pre.fontSize + ';font-weight:' + pre.fontWeight + ';line-height:' + pre.lineHeight + ';color:' + pre.color;
      c.insertBefore(rk, c.firstChild);
      var o = h('ol', ol.className); o.style.cssText = 'list-style:none;margin:0;padding:0'; o.appendChild(c); inner = o;
      var t10 = card.closest('.top10'); if (t10) { var d = h('div', t10.className); d.appendChild(o); inner = d; }
    } else {
      var g = card.closest('.ngrid'); if (g) { var gd = h('div', g.className); gd.style.display = 'block'; gd.appendChild(c); inner = gd; }
    }
    wrap.appendChild(inner); document.body.appendChild(wrap);
    return Promise.resolve((document.fonts && document.fonts.ready) || null).then(function () {
      var cr = c.getBoundingClientRect(), imgs = new Map(), jobs = [];
      [].forEach.call(c.querySelectorAll('svg'), function (s) { var r = s.getBoundingClientRect(); if (r.width && r.height && !s.parentElement.closest('svg')) jobs.push(svgImage(s, r).then(function (im) { if (im) imgs.set(s, im); })); });
      return Promise.all(jobs).then(function () {
        var FH = css('--font-head') || 'monospace', CW = cr.width + 2 * PAD, footH = 44, CH = cr.height + 2 * PAD + footH;
        var cv = document.createElement('canvas'); cv.width = Math.round(CW * S); cv.height = Math.round(CH * S);
        var ctx = cv.getContext('2d'); ctx.scale(S, S);
        ctx.fillStyle = css('--bg') || '#0B0F14'; ctx.fillRect(0, 0, CW, CH);
        paintNode(ctx, c, { x: cr.left - PAD, y: cr.top - PAD }, imgs, 1);
        var fy = PAD + cr.height + 18;
        ctx.strokeStyle = css('--line'); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(PAD, fy + 0.5); ctx.lineTo(CW - PAD, fy + 0.5); ctx.stroke();
        ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; ctx.font = '600 12px ' + FH; ctx.fillStyle = css('--muted');
        var url = inf.url.replace(/^https?:\/\//, ''), maxW = CW - 2 * PAD - 150; while (ctx.measureText(url).width > maxW && url.length > 20) url = url.slice(0, -2); if (url !== inf.url.replace(/^https?:\/\//, '')) url += '\u2026';
        ctx.fillText(url, PAD, fy + 24);
        ctx.textAlign = 'right'; ctx.font = '800 12px ' + FH; ctx.fillStyle = css('--brand'); ctx.fillText('TwoComma News', CW - PAD, fy + 24);
        wrap.remove();
        return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok(b) : no(new Error('PNG encode failed')); }, 'image/png'); });
      });
    }).catch(function (e) { wrap.remove(); throw e; });
  }

  /* ---------- deep link: <day page>#<item id> scrolls to the story and highlights it ---------- */
  function reveal(card) { // open whatever hides it: a collapsed landing block, or the other edition tab on a day page
    var up = card.closest('.lsec[data-up="c"]'); if (up) { var tg = up.querySelector('.up-tg'); if (tg) tg.click(); }
    var ep = card.closest('.edpanel[data-off]');
    if (ep) { var tab = document.querySelector('[data-ep="' + ep.getAttribute('data-ed') + '"]'); if (tab) tab.click(); else ep.removeAttribute('data-off'); }
  }
  function flash(card) {
    reveal(card);
    card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    card.classList.remove('csh-flash'); void card.offsetWidth; card.classList.add('csh-flash');
    setTimeout(function () { card.classList.remove('csh-flash'); }, 2600);
  }
  function findCard() {
    var id; try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return null; }
    if (!id || id.charAt(0) === '/') return null;
    var hit = null;
    [].forEach.call(document.querySelectorAll('a.hl[data-id]'), function (a) { if (!hit && a.getAttribute('data-id') === id) { var c = a.closest(CARD); if (c && isCard(c)) hit = c; } });
    return hit;
  }
  function deepLink(maxMs) {
    var t0 = Date.now();
    (function tryIt() {
      var c = findCard(); if (c) { setTimeout(function () { flash(c); }, 250); return; }
      if (location.hash.length > 1 && Date.now() - t0 < maxMs) setTimeout(tryIt, 250);
    })();
  }
  window.addEventListener('hashchange', function () { deepLink(3000); });

  var scanQ = false;
  function queueScan() { if (scanQ) return; scanQ = true; requestAnimationFrame(function () { scanQ = false; scan(); }); }
  function init() {
    scan();
    var v = document.getElementById('view') || document.body;
    new MutationObserver(queueScan).observe(v, { childList: true, subtree: true });
    deepLink(15000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); }); else setTimeout(init, 0);
  window.__cardShare = { png: function (sel) { var el = document.querySelector(sel); return buildPng(el, info(el)); } };
})();
