/* TwoComma Chart lite: self-hosted lightweight-charts on gridstack cards.
   Network: only same-origin (2comma.github.io) and data-api.binance.vision, for work networks that block
   TradingView and most data hosts. Crypto polls Binance live; everything else reads the snapshot JSON
   published by the 2comma/chart-data GitHub Action at /chart-data/data/<ID>.json. */
(function () {
  'use strict';
  var root = document.documentElement, LW = window.LightweightCharts;
  var KT = 'chartlite-tickers-v1', KL = 'chartlite-layout-v1', KI = 'chartlite-interval-v1';
  var COLS = 12, DEF_W = 4, DEF_H = 7;
  var BINANCE = 'https://data-api.binance.vision/api/v3/';
  // Same rule as ai-modal.js: chart.twocommanews.com has no /chart-data/, so it reads the same files on 2comma.github.io (CORS *).
  var SNAP = location.hostname === '2comma.github.io' ? '/chart-data/data/' : 'https://2comma.github.io/chart-data/data/';
  var LIVE_MS = 5000, SNAP_MS = 120000, STALE_S = 25 * 60, BARS = 400;
  var PT = 'America/Los_Angeles';

  // kind: 'bn' = Binance live (sym = USDT pair; tz = tokenized stock/gold, trades 24/7 and can drift from the real market); 'snap' = snapshot JSON. fmt: 'y' = yield in %.
  var DEFAULTS = [
    { id: 'BTC', name: 'Bitcoin', kind: 'bn', sym: 'BTCUSDT', cat: 'crypto' },
    { id: 'HYPE', name: 'Hyperliquid', kind: 'bn', sym: 'HYPEUSDT', cat: 'crypto' },
    { id: 'MSTR', name: 'Strategy', kind: 'bn', sym: 'MSTRBUSDT', tz: 1, cat: 'stock' },
    { id: 'STRK', name: 'Strategy Strike preferred', kind: 'snap', cat: 'stock' },
    { id: 'TSLA', name: 'Tesla', kind: 'bn', sym: 'TSLABUSDT', tz: 1, cat: 'stock' },
    { id: 'SPCX', name: 'SpaceX', kind: 'bn', sym: 'SPCXBUSDT', tz: 1, cat: 'stock' },
    { id: 'ANT', name: 'Anthropic', kind: 'bn', sym: 'ANTBUSDT', tz: 1, cat: 'stock' },
    { id: 'ORCL', name: 'Oracle', kind: 'bn', sym: 'ORCLBUSDT', tz: 1, cat: 'stock' },
    { id: 'AMZN', name: 'Amazon', kind: 'bn', sym: 'AMZNBUSDT', tz: 1, cat: 'stock' },
    { id: 'STRC', name: 'Strategy Stretch preferred', kind: 'snap', cat: 'stock' },
    { id: 'PURR', name: 'Hyperliquid Strategies', kind: 'snap', cat: 'stock' },
    { id: 'DXY', name: 'US Dollar Index', kind: 'snap', cat: 'macro' },
    { id: 'XRP', name: 'XRP', kind: 'bn', sym: 'XRPUSDT', cat: 'crypto' },
    { id: 'SOL', name: 'Solana', kind: 'bn', sym: 'SOLUSDT', cat: 'crypto' },
    { id: 'QQQ', name: 'Invesco QQQ', kind: 'bn', sym: 'QQQBUSDT', tz: 1, cat: 'stock' },
    { id: 'GOLD', name: 'Gold (XAUT token)', kind: 'bn', sym: 'XAUTUSDT', tz: 1, cat: 'macro' },
    { id: 'SILVER', name: 'Silver futures', kind: 'snap', cat: 'macro' },
    { id: 'VIX', name: 'Volatility Index', kind: 'snap', cat: 'macro' },
    { id: 'US02Y', name: 'US 2Y yield', kind: 'snap', fmt: 'y', cat: 'macro' },
    { id: 'US10Y', name: 'US 10Y yield', kind: 'snap', fmt: 'y', cat: 'macro' },
    { id: 'US30Y', name: 'US 30Y yield', kind: 'snap', fmt: 'y', cat: 'macro' }
  ];
  var BN_IV = { '5': '5m', '15': '15m', '60': '1h', '240': '4h', 'D': '1d', 'W': '1w' };
  var SRC_LABEL = { 'Yahoo Finance': 'Yahoo Finance', 'CNBC': 'CNBC' };

  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function byId(id) { for (var i = 0; i < DEFAULTS.length; i++) if (DEFAULTS[i].id === id) return DEFAULTS[i]; return null; }
  function valid(t) { return t && typeof t.id === 'string' && (t.kind === 'snap' ? !!byId(t.id) : t.kind === 'bn' && /^[A-Z0-9]{2,20}USDT$/.test(t.sym || '')); }

  var tickers = load(KT, null);
  // Migrate saved boards: any built-in ticker takes its current definition (e.g. TSLA moved from snapshot to live Binance token).
  if (Array.isArray(tickers)) tickers = tickers.map(function (t) {
    var d = t && typeof t.id === 'string' ? byId(t.id) : null;
    return d && (t.kind !== d.kind || t.sym !== d.sym || !!t.tz !== !!d.tz || t.name !== d.name) ? Object.assign({}, d) : t;
  });
  if (!Array.isArray(tickers) || !tickers.every(valid)) tickers = DEFAULTS.map(function (d) { return Object.assign({}, d); });
  // One-time migration (2026-12-15): saved custom boards get ORCL once, after AMZN (or at the end if AMZN was removed).
  // The flag is set even for boards without a saved list, so a later removal of ORCL never brings it back.
  var KO = 'chartlite-orcl-added-v1';
  if (!load(KO, false)) {
    if (Array.isArray(load(KT, null)) && !tickers.some(function (t) { return t.id === 'ORCL'; })) {
      var ai = -1; tickers.forEach(function (t, i) { if (t.id === 'AMZN') ai = i; });
      tickers.splice(ai < 0 ? tickers.length : ai + 1, 0, Object.assign({}, byId('ORCL')));
      save(KT, tickers);
    }
    save(KO, true);
  }
  // One-time migration (2026-12-21, CHEE request): swap SPCX and TSLA, then put Anthropic (ANT) and Oracle (ORCL)
  // right after SPCX. Applies to boards saved in this browser too; the saved positions are reset so the new order shows.
  // The flag is set even without a saved list, so removing ANT or ORCL later never brings them back.
  var KM = 'chartlite-spcx-ant-orcl-v1';
  if (!load(KM, false)) {
    if (Array.isArray(load(KT, null))) {
      var ix = function (id) { for (var i = 0; i < tickers.length; i++) if (tickers[i].id === id) return i; return -1; };
      var si = ix('SPCX'), ti = ix('TSLA');
      if (si > -1 && ti > -1) { var sw = tickers[si]; tickers[si] = tickers[ti]; tickers[ti] = sw; }
      var extra = [];
      ['ANT', 'ORCL'].forEach(function (id) {
        var i = ix(id);
        if (i > -1) extra.push(tickers.splice(i, 1)[0]);
        else if (byId(id)) extra.push(Object.assign({}, byId(id)));
      });
      si = ix('SPCX');
      tickers.splice.apply(tickers, [si > -1 ? si + 1 : tickers.length, 0].concat(extra));
      save(KT, tickers);
      try { localStorage.removeItem(KL); } catch (e) {}
    }
    save(KM, true);
  }
  var layout = load(KL, {}); if (!layout || typeof layout !== 'object' || Array.isArray(layout)) layout = {};
  var interval = load(KI, '60');
  var tfSel = document.getElementById('tf');
  if (!BN_IV[interval]) interval = '60';
  tfSel.value = interval;

  var board = document.getElementById('board'), statusEl = document.getElementById('status');
  var emptyEl = document.getElementById('empty'), form = document.getElementById('add-form'), input = document.getElementById('add-in');

  function say(msg, ms) { statusEl.textContent = msg; clearTimeout(say.t); if (msg) say.t = setTimeout(function () { statusEl.textContent = ''; }, ms || 6000); }

  /* ---------- time + number formatting ---------- */
  var fHM = new Intl.DateTimeFormat('en-US', { timeZone: PT, hour: 'numeric', minute: '2-digit' });
  var fDHM = new Intl.DateTimeFormat('en-US', { timeZone: PT, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  var fParts = new Intl.DateTimeFormat('en-US', { timeZone: PT, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  var fNY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' });
  function hm(s) { return fHM.format(new Date(s * 1000)) + ' PT'; }
  function dhm(s) {
    var d = new Date(s * 1000), today = fNY.format(new Date()) === fNY.format(d);
    return (today ? fHM.format(d) : fDHM.format(d)) + ' PT';
  }
  var offCache = {};
  function ptOffset(s) { // seconds to add to UTC so the chart's (UTC) axis reads Pacific time
    var h = Math.floor(s / 3600); if (offCache[h] != null) return offCache[h];
    var p = {}; fParts.formatToParts(new Date(h * 3600000)).forEach(function (x) { p[x.type] = x.value; });
    var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
    return (offCache[h] = Math.round((asUTC - h * 3600000) / 1000));
  }
  function chartTime(s, iv) {
    if (iv === 'D' || iv === 'W') { var d = new Date(s * 1000); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }; }
    return s + ptOffset(s);
  }
  function bar(c, iv) { return { time: chartTime(c[0], iv), open: c[1], high: c[2], low: c[3], close: c[4] }; }
  function fmtPx(v, t) {
    if (typeof v !== 'number' || !isFinite(v)) return '–';
    if (t.fmt === 'y') return v.toFixed(3) + '%';
    var d = v >= 1 ? 2 : v >= 0.01 ? 4 : 6;
    return v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function precisionFor(v, t) { if (t.fmt === 'y') return { precision: 3, minMove: 0.001 }; var d = v >= 1 ? 2 : v >= 0.01 ? 4 : 6; return { precision: d, minMove: Math.pow(10, -d) }; }

  /* ---------- theme ---------- */
  function css(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }
  function chartOpts() {
    var text = css('--muted'), line = css('--line');
    return {
      layout: { background: { type: 'solid', color: css('--surface') }, textColor: text, fontSize: 11, attributionLogo: false,
        fontFamily: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace' },
      grid: { vertLines: { color: line + '66' }, horzLines: { color: line + '66' } },
      rightPriceScale: { borderColor: line }, timeScale: { borderColor: line, timeVisible: true, secondsVisible: false, rightOffset: 3 },
      crosshair: { mode: 0 }
    };
  }
  function seriesColors() { var up = css('--brand'), dn = css('--down'); return { upColor: up, downColor: dn, borderVisible: false, wickUpColor: up, wickDownColor: dn }; }
  function retheme() {
    var o = chartOpts(), s = seriesColors();
    eachCard(function (el) { if (el._chart) { el._chart.applyOptions(o); el._series.applyOptions(s); } });
  }

  /* ---------- info icon (ⓘ) + tooltip: "Wiz macro framework" notes (owner, 2026-12-10) ---------- */
  // Only these built-in cards get an icon. Keyed by the built-in id; a card the visitor adds that is not one of
  // the built-ins (full view: cat 'custom') gets none. A built-in removed and re-added gets its icon back.
  var INFO = {
    VIX: 'The S&P "fear gauge," priced from options. Up means traders are paying for protection; down means calm. Above 25 is stress, and under 15 is complacency.\n\n' +
      'AskLivermore VIX bands:\n' +
      '35+ buy aggressively (high-beta tech, growth, small caps).\n' +
      '25\u201335 scale in gradually (quality tech, financials, industrials, cyclicals).\n' +
      '15\u201325 hold, stay positioned and don\'t chase or panic.\n' +
      'Under 15 reduce exposure and rotate into utilities, healthcare, staples and bonds.',
    QQQ: 'Tracks the Nasdaq-100 (same index as NQ futures). Shows risk appetite; tech-heavy and moves most like BTC.',
    US02Y: 'Tracks where the market thinks the Fed is heading. Up means more hikes are priced in; down means the market expects cuts or a growth scare.',
    US10Y: 'Long-term borrowing costs: mortgages, company debt, and the discount rate on growth stocks. Up is a headwind for stocks and crypto; down is usually relief. 5% on the 10-year is a big psychological line.',
    US30Y: 'Long-term borrowing costs: mortgages, company debt, and the discount rate on growth stocks. Up is a headwind for stocks and crypto; down is usually relief. 5% on the 10-year is a big psychological line.',
    DXY: 'The dollar against major currencies. A strong dollar drains global liquidity and is bad for BTC; a weak dollar is a tailwind. A broad dollar above about 104 is flagged as tight.',
    BTC: "The high-beta end of the chain. Watch whether it's leading or lagging Nasdaq.",
    GOLD: 'The hedges. Up while stocks fall means real fear and rotation into havens. Down along with stocks means liquidation: people are selling everything for cash.',
    SILVER: 'The hedges. Up while stocks fall means real fear and rotation into havens. Down along with stocks means liquidation: people are selling everything for cash.'
  };
  function addInfo(el, t) {
    var text = t.cat === 'custom' ? null : INFO[t.id]; if (!text) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'inf'; b.textContent = '\u24d8';
    b.setAttribute('aria-label', 'About ' + t.id); b._info = text;
    el.querySelector('.tk').insertAdjacentElement('afterend', b);
  }
  /* ---------- cards ---------- */
  function eachCard(fn) { [].forEach.call(board.querySelectorAll('.grid-stack-item'), fn); }
  function cardEl(t, pos) {
    var el = document.createElement('div'); el.className = 'grid-stack-item'; el._t = t;
    el.setAttribute('gs-id', t.id);
    if (pos) { el.setAttribute('gs-x', pos.x); el.setAttribute('gs-y', pos.y); el.setAttribute('gs-w', pos.w); el.setAttribute('gs-h', pos.h); }
    else { el.setAttribute('gs-w', DEF_W); el.setAttribute('gs-h', DEF_H); }
    el.innerHTML = '<div class="grid-stack-item-content card"><div class="card-h"><div class="card-t"><b class="tk"></b><span class="nm"></span></div>' +
      '<span class="px"><span class="pv">–</span><span class="ch"></span></span>' +
      '<div class="card-a"><button class="rm" type="button">×</button></div></div>' +
      '<div class="card-m"><span class="bd">loading</span><span class="src"></span></div>' +
      '<div class="card-b"><div class="lw"></div><div class="ph">Loading…</div></div></div>';
    el.firstChild.setAttribute('data-cat', t.cat || 'crypto');
    el.querySelector('.tk').textContent = t.id;
    el.querySelector('.nm').textContent = t.name || '';
    addInfo(el, t);
    el.querySelector('.src').textContent = t.kind === 'bn' ? 'Binance ' + t.sym.replace(/USDT$/, '/USDT') + (t.tz ? ' (tokenized, 24/7)' : '') : 'Snapshot';
    var rm = el.querySelector('.rm'); rm.title = 'Remove ' + t.id; rm.setAttribute('aria-label', 'Remove ' + t.id);
    return el;
  }
  function ensureChart(el) {
    if (el._chart || !LW) return;
    el._chart = LW.createChart(el.querySelector('.lw'), Object.assign({ autoSize: true }, chartOpts()));
    el._series = el._chart.addSeries(LW.CandlestickSeries, seriesColors());
  }
  function placeholder(el, msg) { var ph = el.querySelector('.ph'); ph.textContent = msg || ''; ph.hidden = !msg; }
  function badge(el, cls, text, title) {
    var b = el.querySelector('.bd'); b.className = 'bd' + (cls ? ' ' + cls : ''); b.textContent = text; b.title = title || '';
  }
  function setPrice(el, px, chg, isBp) {
    var t = el._t; el.querySelector('.pv').textContent = fmtPx(px, t);
    var c = el.querySelector('.ch');
    if (typeof chg !== 'number' || !isFinite(chg)) { c.textContent = ''; c.className = 'ch'; return; }
    c.className = 'ch ' + (chg >= 0 ? 'up' : 'dn');
    c.textContent = (chg >= 0 ? '+' : '') + (isBp ? (chg * 100).toFixed(1) + ' bp' : chg.toFixed(2) + '%');
  }
  function setBars(el, cs, iv) {
    ensureChart(el); if (!el._chart) return;
    var last = cs[cs.length - 1];
    el._series.applyOptions({ priceFormat: Object.assign({ type: 'price' }, precisionFor(last[4], el._t)) });
    el._series.setData(cs.map(function (c) { return bar(c, iv); }));
    el._lastT = last[0]; el._iv = iv;
    if (el._fitKey !== iv) { el._chart.timeScale().fitContent(); el._chart.timeScale().scrollToRealTime(); el._fitKey = iv; }
    placeholder(el, '');
  }

  /* ---------- Binance (live) ---------- */
  function getJSON(url) {
    return fetch(url, { cache: 'no-store' }).then(function (r) {
      if (!r.ok) { var e = new Error('HTTP ' + r.status); e.status = r.status; throw e; }
      return r.json();
    });
  }
  function bnRows(rows) { return rows.map(function (k) { return [Math.floor(k[0] / 1000), +k[1], +k[2], +k[3], +k[4]]; }); }
  function bnLoad(el) {
    var t = el._t, iv = interval, tok = el._tok = {};
    return getJSON(BINANCE + 'klines?symbol=' + t.sym + '&interval=' + BN_IV[iv] + '&limit=' + BARS).then(function (rows) {
      if (tok !== el._tok) return;
      if (!rows.length) throw new Error('no candles');
      setBars(el, bnRows(rows), iv); el._okAt = Date.now(); bnBadge(el);
    }).catch(function (e) {
      if (tok !== el._tok) return;
      placeholder(el, 'Couldn’t load ' + t.sym + ' from Binance (' + e.message + '). Retrying…');
      badge(el, 'err', 'offline', 'Binance request failed: ' + e.message);
    });
  }
  function bnBadge(el) {
    var age = Date.now() - (el._okAt || 0);
    if (el._okAt && age < LIVE_MS * 4) badge(el, 'live', 'live', el._t.tz ? 'Live from Binance spot, refreshed every 5 seconds. This is a tokenized version that trades 24/7, so it can differ from the real market price, especially outside US market hours.' : 'Live from Binance spot, refreshed every 5 seconds');
    else if (el._okAt) badge(el, 'stale', 'updated ' + hm(el._okAt / 1000), 'Live updates paused or failing; last update shown');
  }
  var polling = false;
  function bnPoll() {
    if (document.hidden || polling) return;
    var els = []; eachCard(function (el) { if (el._t.kind === 'bn') els.push(el); });
    if (!els.length) return;
    polling = true;
    var syms = els.map(function (el) { return el._t.sym; }).filter(function (s, i, a) { return a.indexOf(s) === i; });
    var tick = getJSON(BINANCE + 'ticker/24hr?type=MINI&symbols=' + encodeURIComponent(JSON.stringify(syms))).then(function (rows) {
      var m = {}; rows.forEach(function (r) { m[r.symbol] = r; });
      els.forEach(function (el) {
        var r = m[el._t.sym]; if (!r) return;
        var last = +r.lastPrice, open = +r.openPrice;
        setPrice(el, last, open ? (last / open - 1) * 100 : null);
      });
    }).catch(function () {});
    var kl = Promise.all(els.map(function (el) {
      if (!el._series || !el._lastT || el._iv !== interval) return bnLoad(el);
      var iv = el._iv, tok = el._tok;
      return getJSON(BINANCE + 'klines?symbol=' + el._t.sym + '&interval=' + BN_IV[iv] + '&limit=2').then(function (rows) {
        if (tok !== el._tok || iv !== interval) return;
        bnRows(rows).forEach(function (c) { if (c[0] >= el._lastT) { el._series.update(bar(c, iv)); el._lastT = c[0]; } });
        el._okAt = Date.now(); bnBadge(el);
      }).catch(function () { bnBadge(el); });
    }));
    Promise.all([tick, kl]).then(function () { polling = false; }, function () { polling = false; });
  }

  /* ---------- snapshot (GitHub Action -> same-origin JSON) ---------- */
  var snapCache = {};
  function snapGet(id, force) {
    var c = snapCache[id], now = Date.now();
    if (c && !force && now - c.at < SNAP_MS - 1000) return c.p;
    var p = getJSON(SNAP + id + '.json?m=' + Math.floor(now / 60000)).then(function (d) {
      if (!d || !d.iv) throw new Error('bad snapshot'); return d;
    });
    snapCache[id] = { at: now, p: p };
    p.catch(function () { if (snapCache[id] && snapCache[id].p === p) snapCache[id].at = 0; });
    return p;
  }
  function prevClose(d) {
    var D = d.iv && d.iv.D; if (!D || D.length < 2) return null;
    var lastT = (d.meta && d.meta.mtime) || D[D.length - 1][0];
    var sameDay = fNY.format(new Date(D[D.length - 1][0] * 1000)) === fNY.format(new Date(lastT * 1000));
    return sameDay ? D[D.length - 2][4] : D[D.length - 1][4];
  }
  function snapRender(el, force) {
    var t = el._t, iv = interval, tok = el._tok = {};
    return snapGet(t.id, force).then(function (d) {
      if (tok !== el._tok) return;
      var cs = d.iv[iv];
      if (!cs || !cs.length) { placeholder(el, 'No ' + tfSel.options[tfSel.selectedIndex].text + ' data for ' + t.id + ' yet. Try another timeframe.'); }
      else if (el._fetched !== d.fetched || el._iv !== iv || !el._series) setBars(el, cs, iv);
      el._fetched = d.fetched;
      var px = d.meta && typeof d.meta.price === 'number' ? d.meta.price : (cs && cs.length ? cs[cs.length - 1][4] : null);
      var pc = prevClose(d);
      if (t.fmt === 'y') setPrice(el, px, pc != null && px != null ? px - pc : null, true);
      else setPrice(el, px, pc ? (px / pc - 1) * 100 : null);
      var age = Date.now() / 1000 - d.fetched, mt = d.meta && d.meta.mtime;
      var src = (SRC_LABEL[d.src] || d.src || 'Snapshot') + (mt ? ' · last trade ' + dhm(mt) : '') + (d.meta && d.meta.delay ? ' · ' + d.meta.delay + ' min delayed' : '');
      el.querySelector('.src').textContent = src;
      var tip = 'Snapshot fetched ' + dhm(d.fetched) + ' from ' + (d.src || '?') + ' (' + (d.sym || t.id) + '). Refreshed every 10 min in US market hours, hourly otherwise.';
      if (age > STALE_S) badge(el, 'stale', 'stale · ' + dhm(d.fetched), tip + ' This snapshot is older than expected.');
      else badge(el, '', 'updated ' + hm(d.fetched), tip);
    }).catch(function (e) {
      if (tok !== el._tok) return;
      badge(el, 'err', 'no data', 'Snapshot unavailable: ' + e.message);
      if (!el._series || el._iv !== iv) placeholder(el, 'Snapshot for ' + t.id + ' isn’t available right now (' + e.message + '). It will retry automatically.');
    });
  }
  function loadCard(el, force) { return el._t.kind === 'bn' ? bnLoad(el) : snapRender(el, force); }

  /* ---------- grid ---------- */
  var initial = tickers.map(function (t, i) {
    var p = layout[t.id];
    if (!p) p = { x: (i % (COLS / DEF_W)) * DEF_W, y: Math.floor(i / (COLS / DEF_W)) * DEF_H, w: DEF_W, h: DEF_H };
    return cardEl(t, p);
  });
  initial.forEach(function (el) { board.appendChild(el); });
  var grid = GridStack.init({
    column: COLS, cellHeight: 60, margin: 6, float: true, animate: true,
    handle: '.card-h', draggable: { handle: '.card-h' },
    resizable: { handles: 'se' }, minRow: 1,
    columnOpts: { breakpoints: [{ w: 700, c: 1 }], layout: 'list' }
  }, board);

  if (!LW) {
    say('The chart library didn’t load. Reload the page; if it keeps failing, your network may block it.', 600000);
    eachCard(function (el) { placeholder(el, 'Chart library unavailable.'); });
  } else {
    initial.forEach(function (el) { loadCard(el); });
  }

  function saveTickers() { save(KT, tickers); emptyEl.hidden = tickers.length > 0; }
  function saveLayout() {
    if (grid.getColumn() !== COLS) return;
    grid.save(false, false).forEach(function (n) { if (n.id) layout[n.id] = { x: n.x, y: n.y, w: n.w, h: n.h }; });
    save(KL, layout);
  }
  grid.on('change', saveLayout);
  grid.on('dragstart resizestart', function () { document.body.classList.add('is-dragging'); });
  grid.on('dragstop resizestop', function () { document.body.classList.remove('is-dragging'); saveLayout(); });
  window.addEventListener('pointerup', function () { document.body.classList.remove('is-dragging'); });
  emptyEl.hidden = tickers.length > 0;

  /* ---------- remove ---------- */
  function destroy(el) { el._tok = null; if (el._chart) { el._chart.remove(); el._chart = el._series = null; } }
  board.addEventListener('click', function (e) {
    var b = e.target.closest('.rm'); if (!b) return;
    var el = b.closest('.grid-stack-item'), t = el._t;
    (window.TCConfirmRemove || function (id, yes) { if (window.confirm('Remove ' + id + '?')) yes(); })(t.id, function () {
      destroy(el); grid.removeWidget(el);
      tickers = tickers.filter(function (x) { return x.id !== t.id; });
      delete layout[t.id]; save(KL, layout); saveTickers();
      say('Removed ' + t.id + '. Type it in the box to add it back.');
    }, b);
  });

  /* ---------- add: the 20 built-ins, or any coin with a Binance spot USDT pair ---------- */
  var known = document.getElementById('known');
  DEFAULTS.forEach(function (d) { var o = document.createElement('option'); o.value = d.id; o.label = d.name; known.appendChild(o); });
  function addTicker(t) {
    tickers.push(t); saveTickers();
    var el = cardEl(t, null); board.appendChild(el);
    grid.makeWidget(el); if (LW) loadCard(el);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    saveLayout(); input.value = ''; say('Added ' + t.id + '.');
  }
  var ALIASES = { BITCOIN: 'BTC', XBT: 'BTC', SOLANA: 'SOL', DOLLAR: 'DXY', XAU: 'GOLD', XAG: 'SILVER', US2Y: 'US02Y', US10: 'US10Y', US30: 'US30Y', TNX: 'US10Y', TYX: 'US30Y' };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var raw = input.value.trim().toUpperCase().replace(/\s+/g, '').replace(/^[A-Z]+:/, '');
    if (/^[A-Z0-9]{2,}[-\/]?USDT?$/.test(raw) && !byId(raw)) raw = raw.replace(/[-\/]?USDT?$/, '');
    raw = ALIASES[raw] || raw;
    if (!/^[A-Z0-9]{1,15}$/.test(raw)) { say('Enter a ticker like TSLA, or a coin like DOGE.'); return; }
    if (tickers.some(function (x) { return x.id === raw; })) { say(raw + ' is already on the page.'); input.value = ''; return; }
    var d = byId(raw);
    if (d) { addTicker(Object.assign({}, d)); return; }
    var sym = raw + 'USDT';
    say('Checking ' + raw + ' on Binance…', 15000);
    bnSymbols().then(function (set) {
      if (set[sym]) { addTicker({ id: raw, name: raw + ' (crypto)', kind: 'bn', sym: sym, cat: 'crypto' }); return; }
      say(raw + ' isn’t available in the work-friendly view. It supports ' + DEFAULTS.map(function (x) { return x.id; }).join(', ') +
        ', plus any coin with a Binance USDT pair (e.g. DOGE). Use the full view for other stocks.', 15000);
    }, function (err) { say('Couldn’t reach Binance to check ' + raw + ' (' + err.message + '). Try again in a moment.', 10000); });
  });
  // One list of every Binance spot symbol (avoids a 400 per unknown ticker; Binance sends no CORS header on errors).
  var bnSymP = null;
  function bnSymbols() {
    if (!bnSymP) bnSymP = getJSON(BINANCE + 'ticker/price').then(function (rows) {
      var m = {}; rows.forEach(function (r) { m[r.symbol] = 1; }); return m;
    }, function (e) { bnSymP = null; throw e; });
    return bnSymP;
  }

  /* ---------- timeframe, theme, polling ---------- */
  tfSel.addEventListener('change', function () {
    interval = tfSel.value; save(KI, interval);
    eachCard(function (el) { el._fitKey = null; placeholder(el, el._series ? '' : 'Loading…'); loadCard(el); });
  });
  new MutationObserver(retheme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', retheme);

  setInterval(bnPoll, LIVE_MS);
  setInterval(function () { if (!document.hidden) eachCard(function (el) { if (el._t.kind === 'snap') snapRender(el); }); }, SNAP_MS);
  setInterval(function () { eachCard(function (el) { if (el._t.kind === 'bn') bnBadge(el); }); }, 5000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { bnPoll(); eachCard(function (el) { if (el._t.kind === 'snap') snapRender(el); }); }
  });
  var tipBtn = null, tipPinned = false, tipEl = null;
  function tipNode() {
    if (tipEl) return tipEl;
    tipEl = document.createElement('div'); tipEl.className = 'tk-tip'; tipEl.id = 'tk-tip';
    tipEl.setAttribute('role', 'tooltip'); tipEl.hidden = true;
    document.body.appendChild(tipEl);
    return tipEl;
  }
  function placeTip(b) {
    var tip = tipNode(), r = b.getBoundingClientRect(), vw = document.documentElement.clientWidth, vh = window.innerHeight, m = 8;
    tip.style.maxWidth = Math.min(320, vw - 2 * m) + 'px';
    var w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.max(m, Math.min(r.left + r.width / 2 - w / 2, vw - m - w));
    var top = r.bottom + 6;
    if (top + h > vh - m && r.top - 6 - h >= m) top = r.top - 6 - h; // flip above if it would run off the bottom
    top = Math.max(m, Math.min(top, vh - m - h)); // a tall tooltip stays fully on screen
    tip.style.left = Math.round(left) + 'px'; tip.style.top = Math.round(top) + 'px';
  }
  function showTip(b, pin) {
    var tip = tipNode();
    if (tipBtn && tipBtn !== b) tipBtn.removeAttribute('aria-describedby');
    tipBtn = b; if (pin) tipPinned = true;
    tip.textContent = b._info; tip.hidden = false;
    b.setAttribute('aria-describedby', tip.id);
    placeTip(b);
  }
  function hideTip() {
    if (tipBtn) tipBtn.removeAttribute('aria-describedby');
    tipBtn = null; tipPinned = false;
    if (tipEl) tipEl.hidden = true;
  }
  // Mouse hover shows it; a tap/click pins it open (tap again closes); a tap/click elsewhere or Escape closes it.
  // Keyboard focus shows it. The icon is a <button>, so gridstack's drag ignores presses on it (no drag starts).
  board.addEventListener('pointerover', function (e) {
    var b = e.target.closest('.inf'); if (!b || e.pointerType !== 'mouse' || b.contains(e.relatedTarget)) return;
    if (!tipPinned) showTip(b, false);
  });
  board.addEventListener('pointerout', function (e) {
    var b = e.target.closest('.inf'); if (!b || e.pointerType !== 'mouse' || b.contains(e.relatedTarget)) return;
    if (!tipPinned && tipBtn === b && document.activeElement !== b) hideTip();
  });
  function toggleTip(b) { if (tipBtn === b && tipPinned) hideTip(); else showTip(b, true); }
  board.addEventListener('click', function (e) {
    var b = e.target.closest('.inf'); if (!b) return;
    e.preventDefault();
    if (b._touchTap) { b._touchTap = false; return; } // already toggled on pointerup
    toggleTip(b);
  });
  // Touch: gridstack calls preventDefault() on touchstart anywhere on a card (drag), which stops the browser
  // from firing a click for the tap. So a touch tap on the icon is handled on pointerup instead.
  var tDown = null;
  board.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.inf'); if (b) b._touchTap = false; // stale flag from a tap that produced no click
    tDown = b && e.pointerType !== 'mouse' ? { b: b, x: e.clientX, y: e.clientY } : null;
  });
  board.addEventListener('pointerup', function (e) {
    var d = tDown; tDown = null;
    if (!d || e.pointerType === 'mouse' || e.target.closest('.inf') !== d.b) return;
    if (Math.abs(e.clientX - d.x) > 10 || Math.abs(e.clientY - d.y) > 10) return;
    d.b._touchTap = true; toggleTip(d.b);
  });
  board.addEventListener('pointercancel', function () { tDown = null; });
  board.addEventListener('focusin', function (e) {
    var b = e.target.closest('.inf'); if (b && b.matches(':focus-visible') && tipBtn !== b) showTip(b, false);
  });
  board.addEventListener('focusout', function (e) {
    var b = e.target.closest('.inf'); if (b && tipBtn === b && !tipPinned) hideTip();
  });
  document.addEventListener('pointerdown', function (e) {
    if (tipBtn && !e.target.closest('.inf') && !(tipEl && tipEl.contains(e.target))) hideTip();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && tipBtn) hideTip(); });
  window.addEventListener('scroll', function () { if (tipBtn) placeTip(tipBtn); }, true); // follow the icon (keyboard focus / Tab can scroll the page)
  window.addEventListener('resize', function () { if (tipBtn) placeTip(tipBtn); });
  grid.on('dragstart resizestart', hideTip);
  window.__chart = { grid: grid, tickers: function () { return tickers; } };
})();
