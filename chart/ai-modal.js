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
  var IDS = ['BTC', 'HYPE', 'MSTR', 'STRK', 'SPCX', 'ANT', 'TSLA', 'AMZN', 'ORCL', 'STRC', 'PURR', 'DXY', 'XRP', 'SOL', 'QQQ', 'GOLD', 'SILVER', 'VIX', 'US02Y', 'US10Y', 'US30Y'];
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
    if (!bd) return; hideTip(); closeMenu(); stripUrl();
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
    bd.addEventListener('click', function (e) { if (e.target === bd && Date.now() - menuClosedAt > 400) close(); });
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
    if (d.bias) { idb.appendChild(h('span', 'aim-bias ' + d.bias.toLowerCase(), d.bias)); idb.appendChild(shareBtn()); }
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
    lastP = p; closeMenu(); box.innerHTML = '';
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
    else if (['TSLA', 'MSTR', 'AMZN', 'ORCL', 'QQQ', 'SPCX', 'ANT'].indexOf(d.id) > -1) srcs += ' Uses the real exchange-listed price, not the tokenized Binance card on the work-friendly view.';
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
      if (!chart) { var mk = makeChart(LW, host, d, 1, null); chart = mk.chart; series = mk.series; }
      series.setData(cs.map(function (c) { return { time: cTime(c[0], iv), open: c[1], high: c[2], low: c[3], close: c[4] }; }));
      chart.timeScale().fitContent(); ph.hidden = true;
    }).catch(function (e) { if (box && cur === d) { ph.hidden = false; ph.textContent = 'Chart unavailable (' + e.message + ').'; } });
  }
  function makeChart(LW, host, d, k, size) {
    var line = css('--line'), lwd = function (n) { return Math.max(1, Math.round(n * k)); };
    var o = { layout: { background: { type: 'solid', color: css('--surface') }, textColor: css('--muted'), fontSize: 11 * k, attributionLogo: false, fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' },
      grid: { vertLines: { color: line + '55' }, horzLines: { color: line + '55' } }, rightPriceScale: { borderColor: line }, timeScale: { borderColor: line, timeVisible: true, secondsVisible: false, rightOffset: 4 }, crosshair: { mode: 0 } };
    if (size) { o.width = size[0]; o.height = size[1]; } else o.autoSize = true;
    var c = LW.createChart(host, o);
    var up = css('--brand'), dn = css('--down');
    var pr = d.fmt === 'y' ? { type: 'price', precision: 3, minMove: 0.001 } : d.price >= 1 ? { type: 'price', precision: 2, minMove: 0.01 } : { type: 'price', precision: 4, minMove: 0.0001 };
    var sr = c.addSeries(LW.CandlestickSeries, { upColor: up, downColor: dn, borderVisible: false, wickUpColor: up, wickDownColor: dn, priceFormat: pr });
    (d.support || []).forEach(function (s, i) { sr.createPriceLine({ price: s.price, color: up, lineWidth: lwd(1), lineStyle: 2, axisLabelVisible: true, title: 'S' + (i + 1) }); });
    (d.resistance || []).forEach(function (s, i) { sr.createPriceLine({ price: s.price, color: dn, lineWidth: lwd(1), lineStyle: 2, axisLabelVisible: true, title: 'R' + (i + 1) }); });
    if (d.liquidation) {
      var cl = d.liquidation.clusters || [], L = top(cl, 'long'), S = top(cl, 'short');
      if (L) sr.createPriceLine({ price: L.price, color: '#14B8A6', lineWidth: lwd(2), lineStyle: 1, axisLabelVisible: true, title: 'Long liq (est.)' });
      if (S) sr.createPriceLine({ price: S.price, color: '#F97316', lineWidth: lwd(2), lineStyle: 1, axisLabelVisible: true, title: 'Short liq (est.)' });
    }
    return { chart: c, series: sr };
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

  /* ---------- share / export (owner request 2026-12-13): copy a deep link or save/copy a PNG of the analysis ---------- */
  var menu = null, menuBtn = null, menuClosedAt = 0, toastEl = null, toastT = null, exporting = false;
  var ICO = function (p) { return '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var I_SHARE = ICO('<path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>');
  var I_LINK = ICO('<path d="M10 13a5 5 0 0 0 7.07 0l3-3a5 5 0 0 0-7.07-7.07l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.07 0l-3 3a5 5 0 0 0 7.07 7.07l1.5-1.5"/>');
  var I_IMG = ICO('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>');
  var I_COPY = ICO('<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>');
  function tfLabel() { var t = TFS.filter(function (x) { return x[0] === tfNow; })[0]; return t ? t[1] : '1H'; }
  function shareUrl() { return location.origin + location.pathname + '?ai=' + encodeURIComponent(cur ? cur.id : '') + '&tf=' + encodeURIComponent(tfLabel()); }
  function stripUrl() {
    try { var u = new URL(location.href); if (!u.searchParams.has('ai') && !u.searchParams.has('tf')) return; u.searchParams.delete('ai'); u.searchParams.delete('tf'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } catch (e) {}
  }
  function toast(msg) {
    if (!toastEl) { toastEl = h('div', 'aim-toast'); toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite'); document.body.appendChild(toastEl); }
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
  function shareBtn() {
    var b = h('button', 'aim-sh'); b.type = 'button'; b.innerHTML = I_SHARE + '<span>Share</span>';
    b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Share or export this analysis');
    b.addEventListener('click', function (e) { e.preventDefault(); if (menu && menuBtn === b) closeMenu(true); else openMenu(b); });
    return b;
  }
  function closeMenu(refocus) {
    if (!menu) return;
    menu.remove(); menu = null; menuClosedAt = Date.now();
    if (menuBtn) { menuBtn.setAttribute('aria-expanded', 'false'); if (refocus && menuBtn.isConnected) menuBtn.focus(); }
    menuBtn = null;
  }
  function menuItem(icon, label, fn) {
    var b = h('button', 'aim-mi'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.innerHTML = icon; b.appendChild(h('span', null, label));
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeMenu(true); fn(); });
    return b;
  }
  function openMenu(btn) {
    closeMenu(); hideTip(); menuBtn = btn; btn.setAttribute('aria-expanded', 'true');
    menu = h('div', 'aim-menu'); menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Share ' + (cur ? cur.id : '') + ' analysis');
    menu.appendChild(menuItem(I_LINK, 'Copy link', doCopyLink));
    menu.appendChild(menuItem(I_IMG, 'Save PNG', function () { doPng('save'); }));
    if (navigator.clipboard && navigator.clipboard.write && window.ClipboardItem) menu.appendChild(menuItem(I_COPY, 'Copy PNG', function () { doPng('copy'); }));
    document.body.appendChild(menu);
    var r = btn.getBoundingClientRect(), vw = document.documentElement.clientWidth, w = menu.offsetWidth, m = 8;
    menu.style.left = Math.round(Math.max(m, Math.min(r.left, vw - m - w))) + 'px'; menu.style.top = Math.round(r.bottom + 6) + 'px';
    menu.addEventListener('keydown', function (e) {
      var items = [].slice.call(menu.querySelectorAll('.aim-mi')), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); } else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    });
    menu.querySelector('.aim-mi').focus();
  }
  function doCopyLink() {
    var u = shareUrl();
    copyText(u).then(function () { toast('Link copied!'); }, function () { toast('Couldn\u2019t copy automatically. Link: ' + u); });
  }
  function doPng(mode) {
    if (exporting || !cur) return; exporting = true; toast('Preparing image\u2026');
    var d = cur;
    makePng().then(function (r) {
      var name = d.id + '-ai-analysis-' + r.ymd + '.png';
      if (mode === 'copy') {
        return navigator.clipboard.write([new window.ClipboardItem({ 'image/png': r.blob })]).then(function () { toast('Image copied!'); }, function () { saveBlob(r.blob, name); toast('Copy blocked, saved PNG instead'); });
      }
      saveBlob(r.blob, name); toast('PNG saved');
    }).catch(function (e) { toast('Couldn\u2019t build the image (' + (e && e.message || 'error') + ')'); }).then(function () { exporting = false; });
  }
  function saveBlob(blob, name) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click();
    setTimeout(function () { a.remove(); URL.revokeObjectURL(a.href); }, 4000);
  }

  /* PNG: everything is drawn on a plain canvas (no external libraries or network); the chart comes from lightweight-charts' own takeScreenshot() */
  var EW = 1200, EP = 32, ECH = 340;
  function setLS(ctx, px) { if ('letterSpacing' in ctx) ctx.letterSpacing = px + 'px'; }
  function rr(ctx, x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function wrapText(ctx, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      var ln = ''; para.split(/\s+/).filter(Boolean).forEach(function (w) { var t = ln ? ln + ' ' + w : w; if (ln && ctx.measureText(t).width > maxW) { out.push(ln); ln = w; } else ln = t; });
      out.push(ln);
    });
    return out;
  }
  function makePng() {
    var d = cur, iv = tfNow, tf = tfLabel(), url = shareUrl(), q = function (s) { return box && box.querySelector(s); };
    var chEl = q('.aim-ch'), liveSnap = { price: q('.aim-pv') ? q('.aim-pv').textContent : fmt(d.price, d.fmt), chg: chEl ? chEl.textContent : '', up: chEl ? chEl.classList.contains('up') : true };
    var liq = q('.aim-lt') ? { txt: q('.aim-lt').textContent, real: q('.aim-real') ? q('.aim-real').textContent : '', badge: q('.aim-lb') ? q('.aim-lb').textContent : '', bcls: q('.aim-lb') ? q('.aim-lb').className : '' } : null;
    var noliq = q('.aim-sec.liq .aim-none') ? q('.aim-sec.liq .aim-none').textContent : '';
    var srcTxt = q('.aim-csrc') ? q('.aim-csrc').textContent : '';
    var C = { bg: css('--surface'), s2: css('--surface2'), line: css('--line'), text: css('--text'), muted: css('--muted'), dim: css('--dim'), brand: css('--brand'), down: css('--down'), amber: css('--amber'), wed: css('--d-wed'), info: css('--info'), onfill: css('--on-fill') || '#fff' };
    var fonts = { FH: css('--font-head') || 'ui-monospace,monospace', FB: css('--font-body') || 'system-ui,sans-serif' };
    return Promise.all([lw().catch(function () { return null; }), candles(d, iv).catch(function () { return null; }), (document.fonts && document.fonts.ready) || Promise.resolve()]).then(function (r) {
      var LW = r[0], cs = r[1], shot = null;
      if (LW && cs && cs.length) {
        var dpr = window.devicePixelRatio || 1, pw = (EW - 2 * EP - 16) * 2, ph = ECH * 2, host = h('div'), mk = null;
        host.style.cssText = 'position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;width:' + Math.round(pw / dpr) + 'px;height:' + Math.round(ph / dpr) + 'px';
        document.body.appendChild(host);
        try {
          mk = makeChart(LW, host, d, 2 / dpr, [Math.round(pw / dpr), Math.round(ph / dpr)]);
          mk.series.setData(cs.map(function (c) { return { time: cTime(c[0], iv), open: c[1], high: c[2], low: c[3], close: c[4] }; }));
          mk.chart.timeScale().fitContent(); shot = mk.chart.takeScreenshot();
        } catch (e) { shot = null; }
        if (mk) mk.chart.remove(); host.remove();
      }
      var S = { d: d, tf: tf, url: url, live: liveSnap, liq: liq, noliq: noliq, src: srcTxt, shot: shot, C: C, F: fonts, built: 'Analysis built ' + stamp(d.generated) };
      var c0 = document.createElement('canvas').getContext('2d'), H = Math.ceil(paintExport(c0, 4000, S));
      var cv = document.createElement('canvas'); cv.width = EW * 2; cv.height = H * 2;
      var ctx = cv.getContext('2d'); ctx.scale(2, 2); paintExport(ctx, H, S);
      var n = new Date(), ymd = '' + n.getFullYear() + ('0' + (n.getMonth() + 1)).slice(-2) + ('0' + n.getDate()).slice(-2);
      return new Promise(function (ok, no) { cv.toBlob(function (b) { b ? ok({ blob: b, ymd: ymd }) : no(new Error('PNG encode failed')); }, 'image/png'); });
    });
  }
  function paintExport(ctx, H, S) {
    var d = S.d, C = S.C, FH = S.F.FH, FB = S.F.FB, x0 = EP, IW = EW - 2 * EP, y = EP, i;
    var bc = d.bias === 'BULLISH' ? C.brand : d.bias === 'BEARISH' ? C.down : C.amber;
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left'; setLS(ctx, 0);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, EW, H);
    // header
    ctx.font = '800 36px ' + FH; ctx.fillStyle = C.text; ctx.fillText(d.id, x0, y + 30);
    var x = x0 + ctx.measureText(d.id).width + 14;
    if (d.name) { ctx.font = '400 16px ' + FB; ctx.fillStyle = C.muted; ctx.fillText(d.name, x, y + 29); x += ctx.measureText(d.name).width + 14; }
    ctx.font = '800 12px ' + FH; setLS(ctx, 1); var bw = ctx.measureText(d.bias).width + 20;
    ctx.globalAlpha = 0.14; ctx.fillStyle = bc; rr(ctx, x, y + 8, bw, 26, 13); ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = bc; ctx.lineWidth = 1.25; rr(ctx, x, y + 8, bw, 26, 13); ctx.stroke();
    ctx.fillStyle = bc; ctx.fillText(d.bias, x + 10, y + 25); setLS(ctx, 0);
    ctx.textAlign = 'right'; ctx.font = '800 28px ' + FH; ctx.fillStyle = C.text; ctx.fillText(S.live.price, EW - EP, y + 30);
    ctx.font = '700 14px ' + FH; ctx.fillStyle = S.live.up ? C.brand : C.down; ctx.fillText(S.live.chg, EW - EP, y + 54); ctx.textAlign = 'left';
    ctx.font = '400 12px ' + FB; ctx.fillStyle = C.dim; ctx.fillText(S.built, x0, y + 56);
    y += 72; ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y + 0.5); ctx.lineTo(EW - EP, y + 0.5); ctx.stroke(); y += 16;
    // confidence
    ctx.font = '700 12px ' + FH; setLS(ctx, 1); ctx.fillStyle = C.muted; ctx.fillText('CONFIDENCE', x0, y + 13); setLS(ctx, 0);
    var bx = x0 + 130, seg = (520 - 19 * 3) / 20, on = Math.round(d.confidence / 5);
    for (i = 0; i < 20; i++) { ctx.fillStyle = i < on ? bc : C.line; rr(ctx, bx + i * (seg + 3), y + 3, seg, 10, 2); ctx.fill(); }
    ctx.font = '800 18px ' + FH; ctx.fillStyle = C.text; ctx.fillText(d.confidence + '%', bx + 534, y + 16);
    y += 38;
    // analysis
    ctx.font = '400 15px ' + FB; var al = wrapText(ctx, d.analysis, IW - 31), ah = 52 + al.length * 22 - 6;
    ctx.fillStyle = C.s2; rr(ctx, x0, y, IW, ah, 8); ctx.fill(); ctx.strokeStyle = C.line; rr(ctx, x0 + 0.5, y + 0.5, IW - 1, ah - 1, 8); ctx.stroke();
    ctx.save(); rr(ctx, x0, y, IW, ah, 8); ctx.clip(); ctx.fillStyle = C.wed; ctx.fillRect(x0, y, 3, ah); ctx.restore();
    ctx.font = '800 11px ' + FH; setLS(ctx, 1.5); ctx.fillStyle = C.wed; ctx.fillText('AI // ANALYSIS', x0 + 16, y + 22); setLS(ctx, 0);
    ctx.font = '400 15px ' + FB; ctx.fillStyle = C.text; al.forEach(function (ln, j) { ctx.fillText(ln, x0 + 16, y + 46 + j * 22); });
    y += ah + 14;
    // chart + legend
    var inner = IW - 16, lg = [['Support', C.brand, 0], ['Resistance', C.down, 0]];
    if (d.liquidation) { lg.push(['Main long-liquidation zone (est.)', '#14B8A6', 1]); lg.push(['Main short-liquidation zone (est.)', '#F97316', 1]); }
    ctx.font = '400 12px ' + FB; var lx = x0 + 8, ly = 0, lpos = lg.map(function (it) { var w = 22 + ctx.measureText(it[0]).width; if (lx + w > x0 + IW - 8) { lx = x0 + 8; ly++; } var p = { x: lx, row: ly }; lx += w + 16; return p; });
    var legH = (ly + 1) * 18, chh = 8 + 26 + 4 + ECH + 8 + legH + 6;
    ctx.fillStyle = C.bg; ctx.strokeStyle = C.line; ctx.lineWidth = 1; rr(ctx, x0 + 0.5, y + 0.5, IW - 1, chh - 1, 8); ctx.stroke();
    ctx.font = '700 12px ' + FH; var tw = ctx.measureText(S.tf).width + 20; ctx.fillStyle = C.wed; rr(ctx, x0 + 8, y + 8, tw, 24, 5); ctx.fill();
    ctx.fillStyle = C.onfill; ctx.fillText(S.tf, x0 + 18, y + 24);
    ctx.textAlign = 'right'; ctx.font = '400 11px ' + FB; ctx.fillStyle = C.dim; ctx.fillText(S.src, x0 + IW - 8, y + 24); ctx.textAlign = 'left';
    var cy = y + 38;
    if (S.shot) ctx.drawImage(S.shot, x0 + 8, cy, inner, ECH);
    else { ctx.fillStyle = C.s2; ctx.fillRect(x0 + 8, cy, inner, ECH); ctx.fillStyle = C.dim; ctx.font = '400 14px ' + FB; ctx.textAlign = 'center'; ctx.fillText('Chart unavailable', x0 + IW / 2, cy + ECH / 2); ctx.textAlign = 'left'; }
    ctx.font = '400 12px ' + FB;
    lg.forEach(function (it, j) {
      var p = lpos[j], yy = cy + ECH + 14 + p.row * 18;
      ctx.strokeStyle = it[1]; ctx.lineWidth = it[2] ? 3 : 2; ctx.setLineDash(it[2] ? [] : [4, 3]); ctx.beginPath(); ctx.moveTo(p.x, yy - 4); ctx.lineTo(p.x + 16, yy - 4); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = C.muted; ctx.fillText(it[0], p.x + 22, yy);
    });
    y += chh + 14;
    // support / resistance / signals
    var gap = 14, cw = (IW - 2 * gap) / 3;
    ctx.font = '400 13px ' + FB;
    var sigLines = (d.signals || []).map(function (t) { return wrapText(ctx, t, cw - 24 - 18); });
    var secs = [
      { t: 'SUPPORT LEVELS', col: C.brand, rows: d.support || [], k: 'S' },
      { t: 'RESISTANCE LEVELS', col: C.down, rows: d.resistance || [], k: 'R' },
      { t: 'KEY SIGNALS', col: C.wed, sig: sigLines }
    ];
    secs.forEach(function (s) { s.h = 38 + (s.sig ? s.sig.reduce(function (a, l) { return a + l.length * 18 + 6; }, 0) : s.rows.length ? s.rows.length * 36 : 22) + 6; });
    var gh = Math.max.apply(null, secs.map(function (s) { return s.h; }));
    secs.forEach(function (s, j) {
      var sx = x0 + j * (cw + gap);
      ctx.strokeStyle = C.line; ctx.lineWidth = 1; rr(ctx, sx + 0.5, y + 0.5, cw - 1, gh - 1, 8); ctx.stroke();
      ctx.save(); rr(ctx, sx, y, cw, gh, 8); ctx.clip(); ctx.fillStyle = s.col; ctx.fillRect(sx, y, cw, 3); ctx.restore();
      ctx.font = '800 12px ' + FH; setLS(ctx, 1.2); ctx.fillStyle = C.muted; ctx.fillText(s.t, sx + 12, y + 28); setLS(ctx, 0);
      var ry = y + 40;
      if (s.sig) {
        s.sig.forEach(function (ls) { ctx.fillStyle = C.wed; ctx.save(); ctx.translate(sx + 15, ry + 7); ctx.rotate(Math.PI / 4); ctx.fillRect(-3, -3, 6, 6); ctx.restore();
          ctx.font = '400 13px ' + FB; ctx.fillStyle = C.text; ls.forEach(function (ln, m) { ctx.fillText(ln, sx + 30, ry + 12 + m * 18); }); ry += ls.length * 18 + 6; });
      } else if (!s.rows.length) { ctx.font = '400 13px ' + FB; ctx.fillStyle = C.muted; ctx.fillText('No clear level on this side of price.', sx + 12, ry + 14); }
      else s.rows.forEach(function (l, m) {
        ctx.fillStyle = C.s2; rr(ctx, sx + 12, ry, cw - 24, 30, 5); ctx.fill();
        ctx.save(); rr(ctx, sx + 12, ry, cw - 24, 30, 5); ctx.clip(); ctx.fillStyle = s.col; ctx.fillRect(sx + 12, ry, 3, 30); ctx.restore();
        ctx.font = '800 11px ' + FH; ctx.fillStyle = C.dim; ctx.fillText(s.k + (m + 1), sx + 24, ry + 19);
        ctx.font = '800 14px ' + FH; ctx.fillStyle = C.text; var pt = fmt(l.price, d.fmt), ptw = ctx.measureText(pt).width; ctx.fillText(pt, sx + 52, ry + 20);
        ctx.font = '400 12px ' + FB; ctx.fillStyle = C.muted; ctx.fillText(pct(l.dist_pct), sx + 52 + ptw + 10, ry + 20);
        ctx.textAlign = 'right'; ctx.font = '700 10px ' + FH; setLS(ctx, 0.6); ctx.fillStyle = l.strength === 'strong' ? C.text : C.muted; ctx.fillText(String(l.strength).toUpperCase(), sx + cw - 20, ry + 19); setLS(ctx, 0); ctx.textAlign = 'left';
        ry += 36;
      });
    });
    y += gh + 14;
    // liquidity
    var lq = S.liq, lines1 = [], lines2 = [], lh;
    ctx.font = '400 13px ' + FB;
    if (lq) { lines1 = wrapText(ctx, lq.txt, IW - 28); ctx.font = '400 12px ' + FB; lines2 = wrapText(ctx, lq.real, IW - 28); lh = 40 + lines1.length * 19 + (lines2.length && lq.real ? lines2.length * 17 + 6 : 0) + 24; }
    else { lines1 = wrapText(ctx, S.noliq, IW - 28); lh = 40 + lines1.length * 19 + 6; }
    ctx.strokeStyle = C.line; rr(ctx, x0 + 0.5, y + 0.5, IW - 1, lh - 1, 8); ctx.stroke();
    ctx.save(); rr(ctx, x0, y, IW, lh, 8); ctx.clip(); ctx.fillStyle = C.info; ctx.fillRect(x0, y, IW, 3); ctx.restore();
    ctx.font = '800 12px ' + FH; setLS(ctx, 1.2); ctx.fillStyle = C.muted; ctx.fillText('LIQUIDITY MAP', x0 + 14, y + 28); setLS(ctx, 0);
    if (lq && lq.badge) {
      var lc = /\bup\b/.test(lq.bcls) ? '#F97316' : /\bdn\b/.test(lq.bcls) ? '#14B8A6' : C.muted;
      ctx.font = '800 10px ' + FH; setLS(ctx, 1); var lbw = ctx.measureText(lq.badge).width + 18;
      ctx.strokeStyle = lc; ctx.lineWidth = 1.25; rr(ctx, x0 + IW - 14 - lbw, y + 12, lbw, 22, 11); ctx.stroke(); ctx.fillStyle = lc; ctx.fillText(lq.badge, x0 + IW - 14 - lbw + 9, y + 27); setLS(ctx, 0);
    }
    var ty = y + 52; ctx.font = '400 13px ' + FB; ctx.fillStyle = lq ? C.text : C.muted;
    lines1.forEach(function (ln, j) { ctx.fillText(ln, x0 + 14, ty + j * 19); }); ty += lines1.length * 19;
    if (lq) {
      if (lq.real) { ctx.font = '400 12px ' + FB; ctx.fillStyle = C.muted; lines2.forEach(function (ln, j) { ctx.fillText(ln, x0 + 14, ty + 4 + j * 17); }); ty += lines2.length * 17 + 6; }
      ctx.font = '400 11px ' + FB; ctx.fillStyle = C.dim; ctx.fillText('Estimated from public futures OI & leverage tiers. A model, not a paid liquidation feed.', x0 + 14, ty + 8);
    }
    y += lh + 16;
    // footer
    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x0, y + 0.5); ctx.lineTo(EW - EP, y + 0.5); ctx.stroke(); y += 8;
    ctx.font = '400 11px ' + FB; ctx.fillStyle = C.dim;
    wrapText(ctx, 'Technical structure and liquidity zones only, not financial advice. Support and resistance come from swing highs/lows, moving averages and round numbers; the liquidation map (crypto only) is an estimate from public futures data.', IW).forEach(function (ln, j) { ctx.fillText(ln, x0, y + 12 + j * 15); y += 15; });
    y += 22;
    ctx.font = '600 12px ' + FH; ctx.fillStyle = C.muted; ctx.fillText(S.url, x0, y);
    ctx.textAlign = 'right'; ctx.font = '800 12px ' + FH; ctx.fillStyle = C.brand; ctx.fillText('TwoComma Chart', EW - EP, y); ctx.textAlign = 'left';
    return y + EP;
  }

  /* ---------- events ---------- */
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (menu) { closeMenu(true); return; } if (tipFor && tipPinned) { hideTip(); return; } if (bd) close(); });
  document.addEventListener('pointerover', function (e) { var t = e.target.closest && e.target.closest('.aim [data-tip]'); if (!t || e.pointerType !== 'mouse' || tipPinned) return; showTip(t, false); });
  document.addEventListener('pointerout', function (e) { var t = e.target.closest && e.target.closest('.aim [data-tip]'); if (!t || e.pointerType !== 'mouse' || tipPinned || t.contains(e.relatedTarget)) return; if (tipFor === t) hideTip(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('.aim [data-tip]');
    if (t) { e.preventDefault(); if (tipFor === t && tipPinned) hideTip(); else showTip(t, true); return; }
    if (tipFor && !(tip && tip.contains(e.target))) hideTip();
  });
  document.addEventListener('pointerdown', function (e) { if (menu && !menu.contains(e.target) && !(menuBtn && menuBtn.contains(e.target))) closeMenu(); }, true);
  window.addEventListener('resize', function () { closeMenu(); });
  document.addEventListener('scroll', function (e) { if (menu && !menu.contains(e.target)) closeMenu(); }, true);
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
  function deepLink() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var id = (q.get('ai') || '').trim().toUpperCase(); if (IDS.indexOf(id) < 0) return;
    var t = (q.get('tf') || '').trim().toUpperCase(); TFS.forEach(function (x) { if (x[1] === t) tfNow = x[0]; });
    open(id, null);
  }
  function init() {
    scan(); var bdn = document.getElementById('board');
    if (bdn) new MutationObserver(scan).observe(bdn, { childList: true, subtree: false });
    deepLink(); badges(); setInterval(function () { if (!document.hidden) badges(); }, 600000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && panelAt && Date.now() - panelAt > 600000) badges(); });
    new MutationObserver(function () { if (bd && cur) { var d = cur; if (chart) { chart.remove(); chart = series = null; } render(d, lastP || {}); } }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); }); else setTimeout(init, 0);
  window.__aiModal = { open: function (id) { open(id, null); }, close: close };
})();
