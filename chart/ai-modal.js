/* TwoComma Chart: "AI" button + overlapping analysis window (owner request 2026-12-12).
   Shared by /chart/ (TradingView view) and /chart/lite/ (work-friendly view). Adds a small AI button right after each
   built-in ticker's name; the window shows analysis, a candlestick chart (15M/1H/4H/1D), support/resistance, key
   signals and, for crypto, an ESTIMATED liquidation map. Data: /chart-data/data/ai-panel.json (built by the
   2comma/chart-data GitHub Action from free public data) + live Binance spot candles for crypto.
   Network: only 2comma.github.io and data-api.binance.vision (work networks). Not financial advice. */
(function () {
  'use strict';
  var me = document.currentScript && document.currentScript.src;
  var BASE = me ? me.replace(/[^\/]*$/, '') : './';
  var DATA = location.hostname === '2comma.github.io' ? '/chart-data/data/' : 'https://2comma.github.io/chart-data/data/';
  var BN = 'https://data-api.binance.vision/api/v3/';
  var LW_SRC = BASE + 'lite/vendor/lightweight-charts.standalone.production.js';
  var CRYPTO = { BTC: 'BTCUSDT', HYPE: 'HYPEUSDT', SOL: 'SOLUSDT', XRP: 'XRPUSDT' };
  var IDS = ['BTC', 'HYPE', 'MSTR', 'STRK', 'SPCX', 'TSLA', 'AMZN', 'STRC', 'PURR', 'DXY', 'XRP', 'SOL', 'QQQ', 'GOLD', 'SILVER', 'VIX', 'US02Y', 'US10Y', 'US30Y'];
  var TFS = [['15', '15M', '15m'], ['60', '1H', '1h'], ['240', '4H', '4h'], ['D', '1D', '1d']];
  var PT = 'America/Los_Angeles';
  var root = document.documentElement;

  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function getJSON(u) { return fetch(u, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  function fmt(v, f) {
    if (typeof v !== 'number' || !isFinite(v)) return '\u2013';
    if (f === 'y') return v.toFixed(3) + '%';
    var d = v >= 1000 ? 0 : v >= 1 ? 2 : v >= 0.01 ? 4 : 6;
    return (f === 'pts' ? '' : '$') + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function usd(v) { if (v == null) return '\u2013'; var a = Math.abs(v); return a >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : a >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : a >= 1e3 ? '$' + Math.round(v / 1e3) + 'K' : '$' + Math.round(v); }
  function pct(v) { return (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(2) + '%'; }
  var fPT = new Intl.DateTimeFormat('en-US', { timeZone: PT, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  var fUTC = new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  function stamp(s) { var d = new Date(s * 1000); return fPT.format(d) + ' PT (' + fUTC.format(d) + ' UTC)'; }
  var fParts = new Intl.DateTimeFormat('en-US', { timeZone: PT, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  var offC = {};
  function ptOff(s) { var k = Math.floor(s / 3600); if (offC[k] != null) return offC[k]; var p = {}; fParts.formatToParts(new Date(k * 3600000)).forEach(function (x) { p[x.type] = x.value; });
    return (offC[k] = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - k * 3600000) / 1000)); }
  function cTime(s, iv) { if (iv === 'D') { var d = new Date(s * 1000); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; } return s + ptOff(s); }
  function css(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }

  /* ---------- data ---------- */
  var panelP = null, panelAt = 0;
  function panel() {
    if (!panelP || Date.now() - panelAt > 120000) { panelAt = Date.now(); panelP = getJSON(DATA + 'ai-panel.json?m=' + Math.floor(Date.now() / 60000)); panelP.catch(function () { panelP = null; }); }
    return panelP;
  }
  var lwP = null;
  function lw() {
    if (window.LightweightCharts) return Promise.resolve(window.LightweightCharts);
    if (!lwP) lwP = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LW_SRC; s.onload = function () { window.LightweightCharts ? ok(window.LightweightCharts) : no(new Error('chart library missing')); }; s.onerror = function () { lwP = null; no(new Error('chart library failed to load')); }; document.head.appendChild(s); });
    return lwP;
  }
  var candleCache = {};
  function candles(d, iv) {
    var key = d.id + iv, c = candleCache[key];
    if (c && Date.now() - c.at < 60000) return c.p;
    var p;
    if (CRYPTO[d.id]) {
      var bi = TFS.filter(function (t) { return t[0] === iv; })[0][2];
      p = getJSON(BN + 'klines?symbol=' + CRYPTO[d.id] + '&interval=' + bi + '&limit=300').then(function (rows) { return rows.map(function (r) { return [Math.floor(r[0] / 1000), +r[1], +r[2], +r[3], +r[4]]; }); });
    } else {
      p = getJSON(DATA + 'ai/' + d.id + '.json?m=' + Math.floor(Date.now() / 60000)).then(function (x) { return (x.iv && x.iv[iv]) || []; });
    }
    candleCache[key] = { at: Date.now(), p: p }; p.catch(function () { delete candleCache[key]; });
    return p;
  }

  /* ---------- tooltip (hover on desktop, tap on touch; stays on screen) ---------- */
  var tip = null, tipFor = null, tipPinned = false;
  function tipNode() { if (!tip) { tip = h('div', 'aim-tip'); tip.id = 'aim-tip'; tip.setAttribute('role', 'tooltip'); tip.hidden = true; document.body.appendChild(tip); } return tip; }
  function placeTip(t) {
    var el = tipNode(), r = t.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    el.style.maxWidth = Math.min(340, vw - 2 * m) + 'px';
    var w = el.offsetWidth, ht = el.offsetHeight;
    var left = Math.max(m, Math.min(r.left + r.width / 2 - w / 2, vw - m - w)), top = r.bottom + 6;
    if (top + ht > vh - m && r.top - 6 - ht >= m) top = r.top - 6 - ht;
    top = Math.max(m, Math.min(top, vh - m - ht));
    el.style.left = Math.round(left) + 'px'; el.style.top = Math.round(top) + 'px';
  }
  function showTip(t, pin) { var el = tipNode(); if (tipFor && tipFor !== t) tipFor.removeAttribute('aria-describedby'); tipFor = t; tipPinned = !!pin; el.textContent = t.getAttribute('data-tip'); el.hidden = false; t.setAttribute('aria-describedby', 'aim-tip'); placeTip(t); }
  function hideTip() { if (tipFor) tipFor.removeAttribute('aria-describedby'); tipFor = null; tipPinned = false; if (tip) tip.hidden = true; }
  function info(text, label) { var b = h('button', 'aim-i', 'i'); b.type = 'button'; b.setAttribute('data-tip', text); b.setAttribute('aria-label', label || 'More info'); return b; }

  /* ---------- modal ---------- */
  var bd = null, box = null, chart = null, series = null, lastFocus = null, cur = null, tfNow = '60', pxTimer = null;
  function close() {
    if (!bd) return; hideTip();
    if (chart) { chart.remove(); chart = series = null; }
    clearInterval(pxTimer); bd.remove(); bd = box = null; cur = null;
    document.documentElement.classList.remove('aim-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function open(id, btn) {
    close(); lastFocus = btn;
    bd = h('div', 'aim-bd'); box = h('div', 'aim'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', id + ' AI analysis'); box.tabIndex = -1;
    box.appendChild(h('div', 'aim-load', 'Loading ' + id + ' analysis\u2026'));
    bd.appendChild(box); document.body.appendChild(bd); document.documentElement.classList.add('aim-open'); box.focus();
    bd.addEventListener('click', function (e) { if (e.target === bd) close(); });
    panel().then(function (p) {
      var d = p && p.tickers && p.tickers[id];
      if (!box) return;
      if (!d) { box.innerHTML = ''; box.appendChild(head({ id: id, name: '' })); box.appendChild(h('p', 'aim-empty', 'No AI analysis for ' + id + ' yet. It is rebuilt every 10 minutes in US market hours and hourly otherwise.')); return; }
      cur = d; render(d, p);
    }, function (e) { if (!box) return; box.innerHTML = ''; box.appendChild(head({ id: id, name: '' })); box.appendChild(h('p', 'aim-empty', 'The AI analysis couldn\u2019t load (' + e.message + '). Try again in a moment.')); });
  }
  function head(d) {
    var hd = h('div', 'aim-h'), idb = h('div', 'aim-id');
    idb.appendChild(h('b', 'aim-tk', d.id)); if (d.name) idb.appendChild(h('span', 'aim-nm', d.name));
    if (d.bias) idb.appendChild(h('span', 'aim-bias ' + d.bias.toLowerCase(), d.bias));
    hd.appendChild(idb);
    var px = h('div', 'aim-px'); px.appendChild(h('span', 'aim-pv', fmt(d.price, d.fmt)));
    var ch = h('span', 'aim-ch'); px.appendChild(ch); hd.appendChild(px);
    if (d.chg24_pct != null) { ch.textContent = pct(d.chg24_pct) + (d.kind === 'crypto' ? ' 24h' : ' vs prev close'); ch.className = 'aim-ch ' + (d.chg24_pct >= 0 ? 'up' : 'dn'); }
    var x = h('button', 'aim-x', '\u00d7'); x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.addEventListener('click', close); hd.appendChild(x);
    return hd;
  }
  function sec(title, tipText, extra) { var s = h('section', 'aim-sec'), t = h('h3', 'aim-st'); t.appendChild(document.createTextNode(title)); if (tipText) t.appendChild(info(tipText, 'About ' + title)); if (extra) t.appendChild(extra); s.appendChild(t); return s; }
  var lastP = null;
  function render(d, p) {
    lastP = p; box.innerHTML = '';
    box.appendChild(head(d));
    // confidence
    var cf = h('div', 'aim-conf'), lab = h('span', 'aim-cl', 'CONFIDENCE');
    lab.appendChild(info('How the score works: ' + ((p.method && p.method.confidence) || '') + ' Right now ' + d.tally.bull + ' checks are bullish, ' + d.tally.bear + ' bearish and ' + d.tally.neutral + ' neutral. NEUTRAL means the checks disagree; the score is then the share of checks that are not on the stronger side. It measures agreement between indicators, not the chance of a price move.', 'How confidence is computed'));
    cf.appendChild(lab);
    var barw = h('div', 'aim-cbar ' + d.bias.toLowerCase()); for (var i = 0; i < 20; i++) { var sg = h('i'); if (i < Math.round(d.confidence / 5)) sg.className = 'on'; barw.appendChild(sg); }
    cf.appendChild(barw); cf.appendChild(h('b', 'aim-cv', d.confidence + '%')); box.appendChild(cf);
    // analysis
    var an = h('div', 'aim-an'); an.appendChild(h('div', 'aim-al', 'AI // ANALYSIS')); an.appendChild(h('p', null, d.analysis));
    if (d.stale) an.appendChild(h('p', 'aim-warn', 'This ticker failed to refresh on the last run; showing the copy from ' + stamp(d.generated) + '.'));
    box.appendChild(an);
    // chart
    var cs = h('div', 'aim-chart'), tabs = h('div', 'aim-tabs'); tabs.setAttribute('role', 'tablist');
    TFS.forEach(function (t) { var b = h('button', 'aim-tab', t[1]); b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.iv = t[0]; b.addEventListener('click', function () { setTf(t[0]); }); tabs.appendChild(b); });
    var src = h('span', 'aim-csrc', CRYPTO[d.id] ? 'Live Binance spot ' + CRYPTO[d.id].replace('USDT', '/USDT') : (d.src && d.src.candles) || '');
    tabs.appendChild(src); cs.appendChild(tabs);
    var host = h('div', 'aim-lw'); cs.appendChild(host); var ph = h('div', 'aim-ph', 'Loading chart\u2026'); cs.appendChild(ph);
    cs.appendChild(legend(d)); box.appendChild(cs);
    // levels + signals
    var g = h('div', 'aim-grid');
    g.appendChild(levelSec('SUPPORT LEVELS', d.support, 'sup', d.fmt, 'Support is a price area where buyers stepped in before, so falls have tended to slow or bounce there. Levels come from swing lows/highs on 4h and daily candles, merged with the 20/50/200-day EMAs and round numbers. Tap (i) on a level for why it matters.'));
    g.appendChild(levelSec('RESISTANCE LEVELS', d.resistance, 'res', d.fmt, 'Resistance is a price area where sellers stepped in before, so rallies have tended to stall there. Same method as support. Tap (i) on a level for why it matters.'));
    var ks = sec('KEY SIGNALS', 'Plain-language readings of trend (EMAs), momentum (RSI, MACD), recent change and, for crypto, futures positioning (funding, open interest, long/short ratio). Signals are context, not trade calls.'); ks.classList.add('sig');
    var ul = h('ul', 'aim-sigs'); (d.signals || []).forEach(function (s) { ul.appendChild(h('li', null, s)); }); ks.appendChild(ul); g.appendChild(ks);
    box.appendChild(g);
    // liquidation
    box.appendChild(d.liquidation ? liqSec(d, p) : noLiq(d));
    // footer
    var ft = h('div', 'aim-ft');
    var srcs = 'Candles: ' + (CRYPTO[d.id] ? 'Binance spot (' + CRYPTO[d.id] + ')' : (d.src && d.src.candles) || '?') + '.';
    if (d.kind === 'crypto') srcs += ' Futures: OKX public API (open interest, funding, long/short ratio, filled liquidations) and Hyperliquid (open interest). Liquidation map: Estimated from public futures OI & leverage tiers, not a paid liquidation feed (e.g. Coinglass).';
    if (d.id === 'GOLD') srcs += ' Uses COMEX gold futures (GC=F), not the XAUT token on the work-friendly card.';
    else if (['TSLA', 'MSTR', 'AMZN', 'QQQ', 'SPCX'].indexOf(d.id) > -1) srcs += ' Uses the real exchange-listed price, not the tokenized Binance card on the work-friendly view.';
    ft.appendChild(h('p', null, 'Analysis built ' + stamp(d.generated) + '. ' + srcs + ' Technical structure and liquidity zones only, not financial advice.'));
    box.appendChild(ft);
    tfNow = CRYPTO[d.id] ? (tfNow || '60') : (tfNow === '15' ? '60' : tfNow || '60');
    setTf(tfNow, host, ph);
    if (CRYPTO[d.id]) { livePx(d); pxTimer = setInterval(function () { if (!document.hidden) livePx(d); }, 10000); }
  }
  function livePx(d) {
    getJSON(BN + 'ticker/24hr?symbol=' + CRYPTO[d.id]).then(function (t) {
      if (!box || cur !== d) return; var v = +t.lastPrice, c = +t.priceChangePercent;
      box.querySelector('.aim-pv').textContent = fmt(v, d.fmt);
      var ch = box.querySelector('.aim-ch'); ch.textContent = pct(c) + ' 24h'; ch.className = 'aim-ch ' + (c >= 0 ? 'up' : 'dn');
    }, function () {});
  }
  function legend(d) {
    var l = h('div', 'aim-leg');
    [['sup', 'Support'], ['res', 'Resistance']].forEach(function (x) { var s = h('span', 'lg ' + x[0]); s.appendChild(h('i')); s.appendChild(document.createTextNode(x[1])); l.appendChild(s); });
    if (d.liquidation) [['ll', 'Main long-liquidation zone (est.)'], ['sl', 'Main short-liquidation zone (est.)']].forEach(function (x) { var s = h('span', 'lg ' + x[0]); s.appendChild(h('i')); s.appendChild(document.createTextNode(x[1])); l.appendChild(s); });
    return l;
  }
  function setTf(iv) {
    if (!box || !cur) return; tfNow = iv; var d = cur;
    [].forEach.call(box.querySelectorAll('.aim-tab'), function (b) { var on = b.dataset.iv === iv; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var host = box.querySelector('.aim-lw'), ph = box.querySelector('.aim-ph');
    ph.textContent = 'Loading chart\u2026'; ph.hidden = false;
    Promise.all([lw(), candles(d, iv)]).then(function (r) {
      if (!box || cur !== d || tfNow !== iv) return;
      var LW = r[0], cs = r[1];
      if (!cs.length) { ph.textContent = 'No ' + iv + ' candles for ' + d.id + ' yet. Try another timeframe.'; if (series) series.setData([]); return; }
      if (!chart) {
        var line = css('--line');
        chart = LW.createChart(host, { autoSize: true, layout: { background: { type: 'solid', color: css('--surface') }, textColor: css('--muted'), fontSize: 11, attributionLogo: false, fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' },
          grid: { vertLines: { color: line + '55' }, horzLines: { color: line + '55' } }, rightPriceScale: { borderColor: line }, timeScale: { borderColor: line, timeVisible: true, secondsVisible: false, rightOffset: 4 }, crosshair: { mode: 0 } });
        var up = css('--brand'), dn = css('--down');
        var pr = d.fmt === 'y' ? { type: 'price', precision: 3, minMove: 0.001 } : d.price >= 1 ? { type: 'price', precision: 2, minMove: 0.01 } : { type: 'price', precision: 4, minMove: 0.0001 };
        series = chart.addSeries(LW.CandlestickSeries, { upColor: up, downColor: dn, borderVisible: false, wickUpColor: up, wickDownColor: dn, priceFormat: pr });
        var green = css('--brand'), red = css('--down');
        (d.support || []).forEach(function (s, i) { series.createPriceLine({ price: s.price, color: green, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'S' + (i + 1) }); });
        (d.resistance || []).forEach(function (s, i) { series.createPriceLine({ price: s.price, color: red, lineWidth: 1, lineStyle: 2, axisLabelVisible: true, title: 'R' + (i + 1) }); });
        if (d.liquidation) {
          var cl = d.liquidation.clusters || [], L = top(cl, 'long'), S = top(cl, 'short');
          if (L) series.createPriceLine({ price: L.price, color: '#14B8A6', lineWidth: 2, lineStyle: 1, axisLabelVisible: true, title: 'Long liq (est.)' });
          if (S) series.createPriceLine({ price: S.price, color: '#F97316', lineWidth: 2, lineStyle: 1, axisLabelVisible: true, title: 'Short liq (est.)' });
        }
      }
      series.setData(cs.map(function (c) { return { time: cTime(c[0], iv), open: c[1], high: c[2], low: c[3], close: c[4] }; }));
      chart.timeScale().fitContent(); ph.hidden = true;
    }).catch(function (e) { if (box && cur === d) { ph.hidden = false; ph.textContent = 'Chart unavailable (' + e.message + ').'; } });
  }
  function top(cl, side) { var b = null; cl.forEach(function (c) { if (c.side === side && (!b || c.rel > b.rel)) b = c; }); return b; }
  function levelSec(title, arr, cls, f, tipText) {
    var s = sec(title, tipText); s.classList.add(cls);
    if (!arr || !arr.length) { s.appendChild(h('p', 'aim-none', 'No clear level in the recent data on this side of price.')); return s; }
    arr.forEach(function (l, i) {
      var r = h('div', 'aim-lv'); r.appendChild(h('span', 'aim-lk', (cls === 'sup' ? 'S' : 'R') + (i + 1)));
      r.appendChild(h('b', 'aim-lp', fmt(l.price, f))); r.appendChild(h('span', 'aim-ld', pct(l.dist_pct)));
      r.appendChild(h('span', 'aim-ls ' + l.strength, l.strength)); r.appendChild(info(l.why, 'Why ' + fmt(l.price, f) + ' matters'));
      s.appendChild(r);
    });
    return s;
  }
  function noLiq(d) {
    var s = sec('LIQUIDITY MAP'); s.classList.add('liq');
    s.appendChild(h('p', 'aim-none', 'Liquidation maps apply to leveraged crypto perpetual futures, so there is none for ' + d.id + '. Its support, resistance and signals above come from its own candles.'));
    return s;
  }
  var WHAT = 'What is liquidation? Traders using leverage (borrowed money) get force-closed by the exchange when price moves against them by about 1/leverage (10x is about 10%, 100x about 1%).\n\nLongs (betting up) get liquidated BELOW price: the exchange sells for them, which is forced selling.\nShorts (betting down) get liquidated ABOVE price: the exchange buys for them, which is forced buying (a short squeeze).\n\nBig clusters act like magnets and accelerators: price often gets pulled toward them, moves fast through them, then the pressure fades once they are cleared.';
  function liqSec(d, p) {
    var q = d.liquidation, f = d.fmt;
    var badge = h('span', 'aim-lb ' + (q.bias === 'UPSIDE LIQUIDITY' ? 'up' : q.bias === 'DOWNSIDE LIQUIDITY' ? 'dn' : 'bal'), q.bias);
    var s = sec('LIQUIDITY MAP', WHAT, badge); s.classList.add('liq');
    var fu = d.futures || {}, L = top(q.clusters, 'long'), S = top(q.clusters, 'short');
    var txt = 'Within 5% of price, the estimate puts ' + q.short_within5 + '% of the liquidation pool in shorts above and ' + q.long_within5 + '% in longs below. ';
    txt += q.bias === 'UPSIDE LIQUIDITY' ? 'More forced buying sits above, so a push up could squeeze shorts. ' : q.bias === 'DOWNSIDE LIQUIDITY' ? 'More forced selling sits below, so a drop could trigger a long-liquidation cascade. ' : 'Forced buying above and forced selling below are roughly balanced. ';
    if (S) txt += 'Biggest short cluster: ~' + fmt(S.price, f) + ' (' + pct(S.dist_pct) + '). ';
    if (L) txt += 'Biggest long cluster: ~' + fmt(L.price, f) + ' (' + pct(L.dist_pct) + '). ';
    if (fu.oi_usd_total) txt += 'Open interest tracked: ' + usd(fu.oi_usd_total) + ' (OKX ' + usd(fu.okx_oi_usd) + ' + Hyperliquid ' + usd(fu.hl_oi_usd) + ').';
    s.appendChild(h('p', 'aim-lt', txt));
    if (fu.okx_liq && fu.okx_liq.orders) s.appendChild(h('p', 'aim-real', 'Real recent liquidations (OKX, last ' + fu.okx_liq.orders + ' filled orders' + (fu.okx_liq.since ? ' since ' + stamp(fu.okx_liq.since) : '') + '): ' + usd(fu.okx_liq.long_usd) + ' longs, ' + usd(fu.okx_liq.short_usd) + ' shorts.'));
    var wrap = h('div', 'aim-lwrap');
    // bar chart
    var bc = h('div', 'aim-bars'), ttl = h('div', 'aim-bt', 'LIQUIDATION CLUSTER CHART (est.)');
    ttl.appendChild(info('Each bar is a 0.5% price band. Bar length = how much estimated leveraged positions would be force-closed there, relative to the biggest band. Red/orange bars above the price line are shorts (forced buying if price rises). Teal/green bars below are longs (forced selling if price falls). Hover or tap a bar for its numbers.', 'How to read the chart'));
    bc.appendChild(ttl);
    var key = {}; q.clusters.forEach(function (c) { key[c.price] = c; });
    var rows = q.rows, didPx = false;
    rows.forEach(function (r, i) {
      if (!didPx && r.side === 'long') { didPx = true; var cp = h('div', 'aim-cp'); cp.appendChild(h('span', null, 'Current price ' + fmt(d.price, f))); bc.appendChild(cp); }
      var row = h('div', 'aim-br ' + r.side), lab = h('span', 'aim-bl'), track = h('span', 'aim-btk'), b = h('i');
      var nearC = q.clusters.filter(function (c) { return c.side === r.side && Math.abs(c.price - r.p) / d.price < 0.0026; })[0];
      if (i % 4 === 0 || nearC) lab.textContent = fmt(r.p, f);
      b.style.width = Math.max(r.rel ? 1.5 : 0, r.rel * 100) + '%'; track.appendChild(b); row.appendChild(lab); row.appendChild(track);
      if (nearC) { row.classList.add('hot'); row.appendChild(h('span', 'aim-bz ' + nearC.size.toLowerCase(), nearC.size)); }
      row.setAttribute('data-tip', (nearC ? nearC.why + '\n\n' : '') + '~' + fmt(r.p, f) + ' band: ' + (r.share ? r.share + '% of the whole estimated pool, ' + (r.side === 'long' ? 'long liquidations (forced selling) if price falls here.' : 'short liquidations (forced buying) if price rises here.') : 'little or no estimated leverage left here.'));
      row.tabIndex = 0; bc.appendChild(row);
    });
    wrap.appendChild(bc);
    // list
    var li = h('div', 'aim-cls'); var lt = h('div', 'aim-bt', 'LIQUIDATION CLUSTERS'); lt.appendChild(info('The biggest estimated clusters, sorted by price. LARGE/MEDIUM/SMALL compares each to the biggest band on the map. Tap (i) for what happens if price gets there.', 'About the cluster list')); li.appendChild(lt);
    var priced = false;
    q.clusters.forEach(function (c) {
      if (!priced && c.side === 'long') { priced = true; li.appendChild(h('div', 'aim-cpl', 'Current price ' + fmt(d.price, f))); }
      var r = h('div', 'aim-cr'); r.appendChild(h('b', 'aim-crp', fmt(c.price, f))); r.appendChild(h('span', 'aim-crd', pct(c.dist_pct)));
      r.appendChild(h('span', 'aim-pill ' + c.side, c.side === 'long' ? 'LONGS' : 'SHORTS')); r.appendChild(h('span', 'aim-pill sz ' + c.size.toLowerCase(), c.size));
      r.appendChild(info(c.why + ' Leverage mix: mostly ' + c.lev + '. Share of estimated pool: ' + c.share + '%.', 'What happens at ' + fmt(c.price, f)));
      li.appendChild(r);
    });
    if (!priced) li.appendChild(h('div', 'aim-cpl', 'Current price ' + fmt(d.price, f)));
    wrap.appendChild(li); s.appendChild(wrap);
    var m = h('p', 'aim-meth', 'Estimated from public futures OI & leverage tiers. '); m.appendChild(info('Method: ' + ((p.method && p.method.liquidation) || ''), 'How the estimate is built')); m.appendChild(document.createTextNode(' This is a model, not a paid liquidation feed; real exchange liquidation levels are not public.'));
    s.appendChild(m);
    return s;
  }

  /* ---------- events ---------- */
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (tipFor && tipPinned) { hideTip(); return; } if (bd) close(); });
  document.addEventListener('pointerover', function (e) { var t = e.target.closest && e.target.closest('.aim [data-tip]'); if (!t || e.pointerType !== 'mouse' || tipPinned) return; showTip(t, false); });
  document.addEventListener('pointerout', function (e) { var t = e.target.closest && e.target.closest('.aim [data-tip]'); if (!t || e.pointerType !== 'mouse' || tipPinned || t.contains(e.relatedTarget)) return; if (tipFor === t) hideTip(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.aim [data-tip]');
    if (t) { e.preventDefault(); if (tipFor === t && tipPinned) hideTip(); else showTip(t, true); return; }
    if (tipFor && !(tip && tip.contains(e.target))) hideTip();
  });
  document.addEventListener('focusin', function (e) { var t = e.target.closest && e.target.closest('.aim [data-tip]'); if (t && t.matches(':focus-visible')) showTip(t, false); });
  window.addEventListener('resize', function () { if (tipFor) placeTip(tipFor); });
  document.addEventListener('scroll', function () { if (tipFor) placeTip(tipFor); }, true);

  /* ---------- AI buttons on cards ---------- */
  function addBtn(item) {
    var card = item.querySelector('.card'); if (!card || item.querySelector('.aib')) return;
    var id = item.getAttribute('gs-id'); if (IDS.indexOf(id) < 0 || card.getAttribute('data-cat') === 'custom') return;
    var tk = item.querySelector('.tk'); if (!tk) return;
    var b = h('button', 'aib', 'AI'); b.type = 'button'; b.title = id + ' AI analysis'; b.setAttribute('aria-label', 'Open ' + id + ' AI analysis'); b.setAttribute('aria-haspopup', 'dialog');
    tk.insertAdjacentElement('afterend', b);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (b._tap) { b._tap = false; return; } open(id, b); });
    // gridstack cancels the click after a touch on the card header, so a touch tap opens on pointerup
    var dn = null;
    b.addEventListener('pointerdown', function (e) { b._tap = false; dn = e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    b.addEventListener('pointerup', function (e) { var d0 = dn; dn = null; if (!d0 || Math.abs(e.clientX - d0.x) > 10 || Math.abs(e.clientY - d0.y) > 10) return; b._tap = true; open(id, b); setTimeout(function () { b._tap = false; }, 600); });
    b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
  }
  /* ---------- confidence badge on card headers (owner, 2026-12-12 1:05 AM) ----------
     "57% Bearish" between the ticker info (.card-t) and the price (.px on /chart/lite/, the action buttons on /chart/).
     Same colours as the modal's bias pill. Clicking it opens the AI window. Refreshed every 10 minutes. */
  var panelT = null;
  function badges() {
    panel().then(function (p) { panelT = (p && p.tickers) || {}; scan(); }, function () {});
  }
  function addBadge(item) {
    if (!panelT) return;
    var id = item.getAttribute('gs-id'), card = item.querySelector('.card'), d = panelT[id];
    if (!card || IDS.indexOf(id) < 0 || card.getAttribute('data-cat') === 'custom' || !d || !d.bias || d.confidence == null) return;
    var bias = String(d.bias).toLowerCase(), word = bias.charAt(0).toUpperCase() + bias.slice(1);
    var txt = d.confidence + '% ' + word;
    var b = item.querySelector('.aicb');
    if (b) { if (b.textContent !== txt || !b.classList.contains(bias)) { b.textContent = txt; b.className = 'aicb ' + bias; b.title = id + ' AI confidence: ' + txt; b.setAttribute('aria-label', id + ' AI confidence: ' + txt + '. Open AI analysis'); } return; }
    var ct = item.querySelector('.card-t'); if (!ct) return;
    b = h('button', 'aicb ' + bias, txt); b.type = 'button'; b.title = id + ' AI confidence: ' + txt;
    b.setAttribute('aria-label', id + ' AI confidence: ' + txt + '. Open AI analysis'); b.setAttribute('aria-haspopup', 'dialog');
    ct.insertAdjacentElement('afterend', b);
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (b._tap) { b._tap = false; return; } open(id, b); });
    var dn = null;
    b.addEventListener('pointerdown', function (e) { b._tap = false; dn = e.pointerType !== 'mouse' ? { x: e.clientX, y: e.clientY } : null; });
    b.addEventListener('pointerup', function (e) { var d0 = dn; dn = null; if (!d0 || Math.abs(e.clientX - d0.x) > 10 || Math.abs(e.clientY - d0.y) > 10) return; b._tap = true; open(id, b); setTimeout(function () { b._tap = false; }, 600); });
    b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
  }
  function scan() { var bdn = document.getElementById('board'); if (bdn) [].forEach.call(bdn.querySelectorAll('.grid-stack-item'), function (el) { addBtn(el); addBadge(el); }); }
  function init() {
    scan(); var bdn = document.getElementById('board');
    if (bdn) new MutationObserver(scan).observe(bdn, { childList: true, subtree: false });
    badges(); setInterval(function () { if (!document.hidden) badges(); }, 600000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && panelAt && Date.now() - panelAt > 600000) badges(); });
    new MutationObserver(function () { if (bd && cur) { var d = cur; if (chart) { chart.remove(); chart = series = null; } render(d, lastP || {}); } }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); }); else setTimeout(init, 0);
  window.__aiModal = { open: function (id) { open(id, null); }, close: close };
})();
