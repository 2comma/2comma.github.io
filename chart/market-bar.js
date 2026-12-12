/* Shared by every chart page (/chart/, /chart/lite/, /chart/trend/, /chart/events/, /chart/analysis/ and chart.twocommanews.com):
   1) the one-line market-metrics strip in the header, from trend.json "sentiment" (2comma/chart-data), and
   2) the Remove-card confirmation dialog used by the x button on /chart/ and /chart/lite/ cards. */
(function () {
  var DATA = location.hostname === '2comma.github.io' ? '/chart-data/data/' : 'https://2comma.github.io/chart-data/data/';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fgc(v) { return v <= 25 ? 'dn' : v <= 45 ? 'mb-fear' : v < 55 ? 'warn' : v < 75 ? 'mb-greed' : 'up'; }
  function usdT(v) { return v >= 1e12 ? '$' + (v / 1e12).toFixed(2) + 'T' : '$' + (v / 1e9).toFixed(0) + 'B'; }
  function sg(v, p) { return (v > 0 ? '+' : v < 0 ? '-' : '') + Math.abs(v).toFixed(p) + '%'; }

  /* ---------- market strip ---------- */
  var bar = null;
  function fit() {
    if (!bar) return;
    bar.classList.remove('mb-strip');
    if (window.innerWidth < 1100 || bar.scrollWidth > bar.clientWidth + 1) bar.classList.add('mb-strip');
  }
  function item(k, v, cls, title) {
    var i = el('span', 'mb-i'); i.appendChild(el('span', 'mb-k', k));
    var s = el('span', 'mb-v ' + (cls || ''), v == null ? '\u2014' : v); if (title) { i.title = title; s.setAttribute('aria-label', v + ', ' + title); }
    i.appendChild(s); return i;
  }
  function render(t) {
    var s = (t && t.sentiment) || {}, g = s.global || {}, fg = s.crypto_fg && s.crypto_fg.value != null ? s.crypto_fg : (t && t.fear_greed) || {}, tf = s.tradfi_fg || {};
    var bias = s.summary && s.summary.bias, ch = g.ok ? g.total_mcap_24h_pct : null;
    var bc = !bias ? 'mut' : /bull/i.test(bias) ? 'up' : /bear/i.test(bias) ? 'dn' : 'warn';
    var dir = ch == null ? 'mut' : ch > 0 ? 'up' : ch < 0 ? 'dn' : 'mut';
    var items = [
      item('OVERALL TREND', bias || null, bc, s.summary && s.summary.text ? s.summary.text : null),
      item('BTC DOM', g.ok && g.btc_dominance != null ? g.btc_dominance.toFixed(1) + '%' : null, 'mb-gold', 'BTC share of total crypto market cap'),
      item('MKT CAP', g.ok && g.total_mcap_usd ? usdT(g.total_mcap_usd) : null, dir, 'Total crypto market cap'),
      item('24H \u0394', ch != null ? sg(ch, 1) : null, dir, 'Total crypto market cap change, 24h'),
      item('CRYPTO F&G', fg.value != null ? String(fg.value) : null, fg.value != null ? fgc(fg.value) : 'mut', fg['class'] ? 'Crypto Fear & Greed: ' + fg['class'] : null),
      item('TRADFI F&G', tf.ok && tf.value != null ? String(tf.value) : null, tf.ok && tf.value != null ? fgc(tf.value) : 'mut', tf['class'] ? 'CNN Fear & Greed: ' + tf['class'] : null)];
    bar.textContent = ''; items.forEach(function (i) { bar.appendChild(i); });
    bar.hidden = false; fit();
  }
  function load() {
    return fetch(DATA + 'trend.json?t=' + Math.floor(Date.now() / 60000), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(render)
      .catch(function () { if (bar && !bar.childNodes.length) bar.hidden = true; });
  }
  function initBar() {
    var w = document.querySelector('header.top > .wrap'), logo = w && w.querySelector('.logo'); if (!w || !logo) return;
    bar = el('div', 'mbar'); bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Market metrics'); bar.hidden = true;
    logo.insertAdjacentElement('afterend', bar);
    load(); setInterval(function () { if (!document.hidden) load(); }, 600000);
    window.addEventListener('resize', fit);
  }

  /* ---------- remove-card confirmation ---------- */
  var open = null;
  window.TCConfirmRemove = function (id, onYes, opener) {
    if (open) open(false);
    var bk = el('div', 'rmc-bk'), d = el('div', 'rmc'), n = 'rmc' + Date.now();
    d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', n + 't'); d.setAttribute('aria-describedby', n + 'd');
    var h = el('h2', 'rmc-t', 'Remove ' + id + '?'); h.id = n + 't';
    var p = el('p', 'rmc-d', 'This removes the ' + id + ' card from your board. You can add it back later from the ticker box.'); p.id = n + 'd';
    var a = el('div', 'rmc-a'), no = el('button', 'btn rmc-no', 'Cancel'), yes = el('button', 'btn rmc-yes', 'Remove');
    no.type = yes.type = 'button'; a.appendChild(no); a.appendChild(yes);
    d.appendChild(h); d.appendChild(p); d.appendChild(a); bk.appendChild(d); document.body.appendChild(bk);
    function close(ok) {
      document.removeEventListener('keydown', key, true); bk.remove(); open = null;
      if (ok) onYes(); else if (opener && opener.focus) opener.focus();
    }
    function key(e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); }
      else if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === no ? yes : no).focus(); }
    }
    open = close;
    no.addEventListener('click', function () { close(false); });
    yes.addEventListener('click', function () { close(true); });
    bk.addEventListener('click', function (e) { if (e.target === bk) close(false); });
    document.addEventListener('keydown', key, true);
    no.focus();
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initBar); else initBar();
})();
