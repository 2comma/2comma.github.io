/* /chart/test network diagnostic.
   Each test reports two things:
   - Reachable: the browser got some response (no-cors fetch, or a script or image load event).
   - Data (CORS): our JavaScript could read the response (cors-mode fetch). Only for data APIs. */
(function () {
  'use strict';
  var TIMEOUT = 15000;
  var root = document.documentElement;
  var bust = function (u) { return u + (u.indexOf('?') >= 0 ? '&' : '?') + '_cb=' + Date.now(); };
  var ms = function (t0) { return Math.round(performance.now() - t0); };

  function withTimeout(promiseFactory) {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer;
    var timeout = new Promise(function (res) { timer = setTimeout(function () { if (ctrl) ctrl.abort(); res({ timeout: true }); }, TIMEOUT); });
    return Promise.race([promiseFactory(ctrl && ctrl.signal), timeout]).then(function (r) { clearTimeout(timer); return r; });
  }

  /* no-cors fetch: resolves (opaque) if the host answered at all, rejects if blocked/DNS/offline/timeout */
  function reachFetch(url, opts) {
    return withTimeout(function (signal) {
      var t0 = performance.now();
      var o = Object.assign({ mode: 'no-cors', cache: 'reload', credentials: 'omit', redirect: 'follow', signal: signal }, opts || {});
      return fetch(url, o).then(function () { return { ok: true, t: ms(t0), detail: 'responded' }; },
        function (e) { return { ok: false, t: ms(t0), detail: e && e.name === 'AbortError' ? 'timeout' : 'no response (blocked / network error)' }; });
    }).then(function (r) { return r.timeout ? { ok: false, t: TIMEOUT, detail: 'timeout' } : r; });
  }

  /* cors fetch: reads the body. opts.validate(text, response) -> {ok, detail} */
  function dataFetch(url, opts) {
    opts = opts || {};
    return withTimeout(function (signal) {
      var t0 = performance.now();
      var o = Object.assign({ mode: 'cors', cache: 'reload', credentials: 'omit', signal: signal }, opts.fetch || {});
      return fetch(url, o).then(function (res) {
        return res.text().then(function (text) {
          var v = opts.validate ? opts.validate(text, res) : { ok: res.ok, detail: '' };
          return { ok: !!v.ok, t: ms(t0), detail: 'HTTP ' + res.status + (v.detail ? ' · ' + v.detail : '') };
        });
      }, function (e) {
        return { ok: false, t: ms(t0), detail: e && e.name === 'AbortError' ? 'timeout' : 'blocked by CORS or network' };
      });
    }).then(function (r) { return r.timeout ? { ok: false, t: TIMEOUT, detail: 'timeout' } : r; });
  }

  function loadTag(tag, attrs, evName) {
    return withTimeout(function () {
      var t0 = performance.now();
      return new Promise(function (res) {
        var el = document.createElement(tag);
        Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
        var done = false;
        el.addEventListener('load', function () { if (done) return; done = true; res({ ok: true, t: ms(t0), detail: evName + ' loaded' }); cleanup(); });
        el.addEventListener('error', function () { if (done) return; done = true; res({ ok: false, t: ms(t0), detail: evName + ' failed to load' }); cleanup(); });
        function cleanup() { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 500); }
                document.body.appendChild(el);
      });
    }).then(function (r) { return r.timeout ? { ok: false, t: TIMEOUT, detail: 'timeout' } : r; });
  }

  /* ---------- validators ---------- */
  function jsonArray(minLen) {
    return function (text, res) {
      try { var j = JSON.parse(text); if (Array.isArray(j) && j.length >= (minLen || 1)) return { ok: res.ok, detail: j.length + ' candles' }; return { ok: false, detail: 'unexpected JSON' }; }
      catch (e) { return { ok: false, detail: 'not JSON' }; }
    };
  }
  function jsonCheck(fn, label) {
    return function (text, res) {
      try { var j = JSON.parse(text); var d = fn(j); return d ? { ok: res.ok, detail: d } : { ok: false, detail: 'unexpected JSON' }; }
      catch (e) { return { ok: false, detail: 'not JSON (' + (text || '').slice(0, 30).replace(/\s+/g, ' ') + ')' }; }
    };
  }
  function htmlOk(text, res) {
    return { ok: res.ok && /<html/i.test(text), detail: /<html/i.test(text) ? 'page HTML' : 'not HTML' };
  }
  /* WebSocket: reach = the socket opens; data = a message arrives after we send `sub`. */
  function wsTest(url, sub, validate) {
    return withTimeout(function () {
      var t0 = performance.now();
      return new Promise(function (res) {
        var opened = false, ws;
        try { ws = new WebSocket(url); } catch (e) { return res({ ok: false, t: ms(t0), detail: 'WebSocket blocked' }); }
        ws.onopen = function () { opened = true; if (sub) ws.send(sub); };
        ws.onmessage = function (ev) {
          var v = validate ? validate(String(ev.data)) : { ok: true, detail: 'message received' };
          if (!v.ok) return;
          res({ ok: true, t: ms(t0), detail: v.detail }); try { ws.close(); } catch (e) {}
        };
        ws.onerror = function () { res({ ok: false, t: ms(t0), detail: opened ? 'socket error' : 'WebSocket blocked or refused' }); };
        ws.onclose = function () { res({ ok: false, t: ms(t0), detail: opened ? 'closed before data' : 'WebSocket blocked or refused' }); };
      });
    }).then(function (r) { return r.timeout ? { ok: false, t: TIMEOUT, detail: 'timeout' } : r; });
  }
  function px(label, get) { return jsonCheck(function (j) { var v = get(j); return v != null && isFinite(+v) ? label + ' ' + v : null; }); }
  var now = Date.now();
  var hlBody = JSON.stringify({ type: 'candleSnapshot', req: { coin: 'HYPE', interval: '1h', startTime: now - 48 * 3600e3, endTime: now } });

  /* ---------- tests ---------- */
  var TESTS = [
    { id: 'control', name: '2comma.github.io control JSON (control, same site)', url: 'control.json',
      reach: function () { return reachFetch('control.json'); },
      data: function () { return dataFetch('control.json', { validate: jsonCheck(function (j) { return j.candles && j.candles.length ? j.candles.length + ' candles' : null; }) }); },
      dataLabel: 'same-origin fetch' },
    { id: 'cbex', name: 'Coinbase Exchange candles', url: 'https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600',
      reach: function () { return reachFetch('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600'); },
      data: function () { return dataFetch('https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=3600', { validate: jsonArray(1) }); } },
    { id: 'cb', name: 'Coinbase API (BTC spot price)', url: 'https://api.coinbase.com/v2/prices/BTC-USD/spot',
      reach: function () { return reachFetch('https://api.coinbase.com/v2/prices/BTC-USD/spot'); },
      data: function () { return dataFetch('https://api.coinbase.com/v2/prices/BTC-USD/spot', { validate: jsonCheck(function (j) { return j.data && j.data.amount ? 'BTC $' + j.data.amount : null; }) }); } },
    { id: 'hl', name: 'Hyperliquid info (POST candleSnapshot HYPE)', url: 'https://api.hyperliquid.xyz/info',
      reach: function () { return reachFetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: hlBody }); },
      data: function () { return dataFetch('https://api.hyperliquid.xyz/info', { fetch: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: hlBody }, validate: jsonArray(1) }); } },
    { id: 'bnb', name: 'Binance klines', url: 'https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=5',
      reach: function () { return reachFetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=5'); },
      data: function () { return dataFetch('https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=5', { validate: jsonArray(1) }); } },
    { id: 'bnbv', name: 'Binance data-api (vision) klines', url: 'https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=5',
      reach: function () { return reachFetch('https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=5'); },
      data: function () { return dataFetch('https://data-api.binance.vision/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=5', { validate: jsonArray(1) }); } },
    { id: 'krk', name: 'Kraken OHLC', url: 'https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=60',
      reach: function () { return reachFetch('https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=60'); },
      data: function () { return dataFetch('https://api.kraken.com/0/public/OHLC?pair=XBTUSD&interval=60', { validate: jsonCheck(function (j) { var k = j.result && Object.keys(j.result).filter(function (x) { return x !== 'last'; })[0]; return k && j.result[k].length ? j.result[k].length + ' candles' : null; }) }); } },
    { id: 'yahoo', name: 'Yahoo Finance chart API', url: 'https://query1.finance.yahoo.com/v8/finance/chart/BTC-USD?interval=1h&range=5d', note: 'CORS expected to fail; reachability is what matters',
      reach: function () { return reachFetch('https://query1.finance.yahoo.com/v8/finance/chart/BTC-USD?interval=1h&range=5d'); },
      data: function () { return dataFetch('https://query1.finance.yahoo.com/v8/finance/chart/BTC-USD?interval=1h&range=5d', { validate: jsonCheck(function (j) { return j.chart && j.chart.result ? 'chart JSON' : null; }) }); } },
    { id: 'stooq', name: 'Stooq CSV', url: 'https://stooq.com/q/d/l/?s=aapl.us&i=d',
      reach: function () { return reachFetch('https://stooq.com/q/d/l/?s=aapl.us&i=d'); },
      data: function () { return dataFetch('https://stooq.com/q/d/l/?s=aapl.us&i=d', { validate: function (text, res) { return /^Date,Open/im.test(text) ? { ok: res.ok, detail: 'CSV' } : { ok: false, detail: /verify your browser/i.test(text) ? 'JS browser-check page, not CSV' : 'not CSV' }; } }); } },
    { id: 'cfpages', name: 'twocomma-chart.pages.dev', url: 'https://twocomma-chart.pages.dev/',
      reach: function () { return reachFetch('https://twocomma-chart.pages.dev/'); },
      data: function () { return dataFetch('https://twocomma-chart.pages.dev/', { validate: htmlOk }); } },
    { id: 'cfchart', name: 'chart.twocommanews.com', url: 'https://chart.twocommanews.com/',
      reach: function () { return reachFetch('https://chart.twocommanews.com/'); },
      data: function () { return dataFetch('https://chart.twocommanews.com/', { validate: htmlOk }); } },
    { id: 'raw', name: 'raw.githubusercontent.com', url: 'https://raw.githubusercontent.com/2comma/2comma.github.io/main/chart/test/control.json',
      reach: function () { return reachFetch('https://raw.githubusercontent.com/2comma/2comma.github.io/main/chart/test/control.json'); },
      data: function () { return dataFetch('https://raw.githubusercontent.com/2comma/2comma.github.io/main/chart/test/control.json', { validate: jsonCheck(function (j) { return j.candles ? j.candles.length + ' candles' : null; }) }); } },
    { id: 'jsd', name: 'jsDelivr: lightweight-charts script', url: 'https://cdn.jsdelivr.net/npm/lightweight-charts@5/dist/lightweight-charts.standalone.production.js',
      reach: function () { return loadTag('script', { src: bust('https://cdn.jsdelivr.net/npm/lightweight-charts@5/dist/lightweight-charts.standalone.production.js') }, 'script'); }, data: null },
    { id: 'unpkg', name: 'unpkg: lightweight-charts script', url: 'https://unpkg.com/lightweight-charts@5/dist/lightweight-charts.standalone.production.js',
      reach: function () { return loadTag('script', { src: bust('https://unpkg.com/lightweight-charts@5/dist/lightweight-charts.standalone.production.js') }, 'script'); }, data: null },
    { id: 'tvjs', name: 'TradingView tv.js script', url: 'https://s3.tradingview.com/tv.js',
      reach: function () { return loadTag('script', { src: bust('https://s3.tradingview.com/tv.js') }, 'script'); }, data: null },
    { id: 'tvwww', name: 'TradingView www (favicon image)', url: 'https://www.tradingview.com/favicon.ico',
      reach: function () { return loadTag('img', { src: bust('https://www.tradingview.com/favicon.ico'), alt: '' }, 'image'); }, data: null },
    { id: 'tvs', name: 'TradingView s. (favicon image)', url: 'https://s.tradingview.com/favicon.ico', note: 'Host that serves the chart iframe inside /chart widgets',
      reach: function () { return loadTag('img', { src: bust('https://s.tradingview.com/favicon.ico'), alt: '' }, 'image'); }, data: null },
    { id: 'hlp', name: 'Candidate: Hyperliquid HIP-3 yields (POST allMids, para dex)', url: 'https://api.hyperliquid.xyz/info', note: 'Would cover US02Y, US10Y, US30Y (also STRC, PURR and silver on the xyz dex). Same host as the Hyperliquid row above.',
      reach: function () { return reachFetch('https://api.hyperliquid.xyz/info', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: 'allMids', dex: 'para' }) }); },
      data: function () { return dataFetch('https://api.hyperliquid.xyz/info', { fetch: { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'allMids', dex: 'para' }) }, validate: px('10Y yield', function (j) { return j['para:10Y']; }) }); } },
    { id: 'bgf', name: 'Candidate: Bitget futures ticker (DXYUSDT)', url: 'https://api.bitget.com/api/v2/mix/market/ticker?productType=USDT-FUTURES&symbol=DXYUSDT', note: 'Would cover DXY; the same host also lists XAGUSDT (silver), STRCUSDT and PURRUSDT.',
      reach: function () { return reachFetch('https://api.bitget.com/api/v2/mix/market/ticker?productType=USDT-FUTURES&symbol=DXYUSDT'); },
      data: function () { return dataFetch('https://api.bitget.com/api/v2/mix/market/ticker?productType=USDT-FUTURES&symbol=DXYUSDT', { validate: px('DXY', function (j) { return j.data && j.data[0] && j.data[0].lastPr; }) }); } },
    { id: 'bgs', name: 'Candidate: Bitget spot ticker (RSTRKUSDT)', url: 'https://api.bitget.com/api/v2/spot/market/tickers?symbol=RSTRKUSDT', note: 'Would cover STRK (Strategy preferred); thin market, wide spread.',
      reach: function () { return reachFetch('https://api.bitget.com/api/v2/spot/market/tickers?symbol=RSTRKUSDT'); },
      data: function () { return dataFetch('https://api.bitget.com/api/v2/spot/market/tickers?symbol=RSTRKUSDT', { validate: px('STRK', function (j) { return j.data && j.data[0] && j.data[0].lastPr; }) }); } },
    { id: 'okx', name: 'Candidate: OKX swap ticker (STRC-USDT-SWAP)', url: 'https://www.okx.com/api/v5/market/ticker?instId=STRC-USDT-SWAP', note: 'Would cover STRC; the same host lists PURR-USDT-SWAP and XAG-USDT-SWAP.',
      reach: function () { return reachFetch('https://www.okx.com/api/v5/market/ticker?instId=STRC-USDT-SWAP'); },
      data: function () { return dataFetch('https://www.okx.com/api/v5/market/ticker?instId=STRC-USDT-SWAP', { validate: px('STRC', function (j) { return j.data && j.data[0] && j.data[0].last; }) }); } },
    { id: 'gate', name: 'Candidate: Gate futures ticker (XAG_USDT)', url: 'https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=XAG_USDT', note: 'Would cover silver; the same host lists STRC_USDT and PURR_USDT.',
      reach: function () { return reachFetch('https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=XAG_USDT'); },
      data: function () { return dataFetch('https://api.gateio.ws/api/v4/futures/usdt/tickers?contract=XAG_USDT', { validate: px('silver', function (j) { return j[0] && j[0].last; }) }); } },
    { id: 'aster', name: 'Candidate: Aster futures ticker (XAGUSDT)', url: 'https://fapi.asterdex.com/fapi/v1/ticker/24hr?symbol=XAGUSDT', note: 'Would cover silver; the same host lists STRCUSDT.',
      reach: function () { return reachFetch('https://fapi.asterdex.com/fapi/v1/ticker/24hr?symbol=XAGUSDT'); },
      data: function () { return dataFetch('https://fapi.asterdex.com/fapi/v1/ticker/24hr?symbol=XAGUSDT', { validate: px('silver', function (j) { return j.lastPrice; }) }); } },
    { id: 'hlws', name: 'Candidate: Hyperliquid WebSocket (live HIP-3 prices)', url: 'wss://api.hyperliquid.xyz/ws', note: 'Live push instead of polling; some filters treat WebSockets differently from fetch.',
      reach: function () { return wsTest('wss://api.hyperliquid.xyz/ws', JSON.stringify({ method: 'subscribe', subscription: { type: 'allMids', dex: 'xyz' } }), function (t) { return { ok: true, detail: 'socket opened, message received' }; }); }, data: null },
    { id: 'bgws', name: 'Candidate: Bitget WebSocket (DXYUSDT ticker)', url: 'wss://ws.bitget.com/v2/ws/public', note: 'Same idea over a second host.',
      reach: function () { return wsTest('wss://ws.bitget.com/v2/ws/public', JSON.stringify({ op: 'subscribe', args: [{ instType: 'USDT-FUTURES', channel: 'ticker', instId: 'DXYUSDT' }] }), function (t) { var m = /"lastPr":"([^"]+)"/.exec(t); return m ? { ok: true, detail: 'live DXY ' + m[1] } : { ok: false }; }); }, data: null },
    { id: 'blofr', name: 'Candidate: BloFin REST ticker (XAG-USDT)', url: 'https://openapi.blofin.com/api/v1/market/tickers?instId=XAG-USDT', note: 'Would cover silver.',
      reach: function () { return reachFetch('https://openapi.blofin.com/api/v1/market/tickers?instId=XAG-USDT'); },
      data: function () { return dataFetch('https://openapi.blofin.com/api/v1/market/tickers?instId=XAG-USDT', { validate: px('silver', function (j) { return j.data && j.data[0] && j.data[0].last; }) }); } },
    { id: 'blofws', name: 'Candidate: BloFin WebSocket (XAG-USDT ticker)', url: 'wss://openapi.blofin.com/ws/public', note: 'Live push for silver; the subscribe confirmation arrives before the first price message and is ignored.',
      reach: function () { return wsTest('wss://openapi.blofin.com/ws/public', JSON.stringify({ op: 'subscribe', args: [{ channel: 'tickers', instId: 'XAG-USDT' }] }), function (t) { var m = /"last":"([^"]+)"/.exec(t); return m ? { ok: true, detail: 'live silver ' + m[1] } : { ok: false }; }); }, data: null },
    { id: 'bybitr', name: 'Candidate: Bybit REST ticker (linear BTCUSDT)', url: 'https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT', note: 'Connectivity check for Bybit; Bybit blocks some countries (HTTP 403 from a region block), which this row reports as returned.',
      reach: function () { return reachFetch('https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT'); },
      data: function () { return dataFetch('https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT', { validate: px('BTC', function (j) { return j.result && j.result.list && j.result.list[0] && j.result.list[0].lastPrice; }) }); } },
    { id: 'bybitws', name: 'Candidate: Bybit WebSocket', url: 'wss://stream.bybit.com/v5/public/linear', note: 'Connectivity check for Bybit over WebSocket.',
      reach: function () { return wsTest('wss://stream.bybit.com/v5/public/linear', JSON.stringify({ op: 'subscribe', args: ['tickers.BTCUSDT'] }), function (t) { var m = /"lastPrice":"([^"]+)"/.exec(t); return m ? { ok: true, detail: 'live BTC ' + m[1] } : { ok: false }; }); }, data: null }
  ];

  /* ---------- rendering ---------- */
  var tbody = document.getElementById('rows');
  var state = {};
  function pill(kind, text) { return '<span class="pill ' + kind + '">' + text + '</span>'; }
  function cell(r) {
    if (!r) return pill('na', 'n/a');
    if (r === 'pending') return pill('pending', '…');
    var k = r.ok ? 'ok' : 'blocked';
    return pill(k, r.ok ? 'OK' : 'BLOCKED') + '<span class="detail">' + r.t + ' ms · ' + esc(r.detail || '') + '</span>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function buildRows() {
    tbody.innerHTML = '';
    TESTS.forEach(function (t) {
      var tr = document.createElement('tr'); tr.id = 'row-' + t.id;
      tr.innerHTML = '<td><span class="ep-name">' + esc(t.name) + '</span><span class="ep-url">' + esc(t.url) + '</span>' + (t.note ? '<span class="ep-note">' + esc(t.note) + '</span>' : '') + '</td>' +
        '<td class="c-reach">' + cell('pending') + '</td><td class="c-data">' + (t.data ? cell('pending') : cell(null)) + '</td>';
      tbody.appendChild(tr);
    });
  }
  function update(t) {
    var tr = document.getElementById('row-' + t.id), s = state[t.id];
    tr.querySelector('.c-reach').innerHTML = cell(s.reach || 'pending');
    tr.querySelector('.c-data').innerHTML = t.data ? cell(s.data || 'pending') : cell(null);
  }

  function stamp() {
    var d = new Date();
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short' }).formatToParts(d);
    var g = function (k) { var x = p.filter(function (y) { return y.type === k; })[0]; return x ? x.value : ''; };
    return g('year') + '-' + g('month') + '-' + g('day') + ' ' + g('hour') + ':' + g('minute') + ' ' + g('timeZoneName');
  }
  function word(r) { return !r ? 'n/a' : (r.ok ? 'OK' : 'BLOCKED') + ' (' + r.t + 'ms' + (r.detail ? ', ' + r.detail : '') + ')'; }

  function summaryText(done) {
    var lines = ['/chart/test results, ' + stamp() + (done ? '' : ' (still running)')];
    lines.push('Page: ' + location.origin + location.pathname);
    TESTS.forEach(function (t) {
      var s = state[t.id] || {};
      lines.push('- ' + t.name + ': reachable ' + word(s.reach) + ' | data ' + (t.data ? word(s.data) : 'n/a'));
    });
    lines.push('- Self-hosted lightweight-charts demo: ' + (demo.result || 'pending'));
    return lines.join('\n');
  }
  var allDone = false;
  function refreshSummary() { document.getElementById('summary').value = summaryText(allDone); }

  /* ---------- demo chart ---------- */
  var demo = { result: null };
  var chartObj = null, seriesObj = null, demoData = null;
  function isLight() { var t = root.getAttribute('data-theme'); if (t) return t === 'light'; return matchMedia('(prefers-color-scheme: light)').matches; }
  function cssVar(n) { return getComputedStyle(root).getPropertyValue(n).trim(); }
  function chartTheme() {
    return {
      layout: { background: { type: 'solid', color: cssVar('--surface') }, textColor: cssVar('--muted'), fontFamily: cssVar('--font-head') || 'monospace' },
      grid: { vertLines: { color: cssVar('--line') }, horzLines: { color: cssVar('--line') } },
      rightPriceScale: { borderColor: cssVar('--line') },
      timeScale: { borderColor: cssVar('--line'), timeVisible: true, secondsVisible: false }
    };
  }
  function drawDemo() {
    var el = document.getElementById('demo-chart'), st = document.getElementById('demo-status');
    if (!window.LightweightCharts) { demo.result = 'BLOCKED (self-hosted library did not load)'; st.textContent = demo.result; refreshSummary(); return; }
    fetch('control.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      demoData = j.candles.map(function (c) { return { time: c[0], open: c[1], high: c[2], low: c[3], close: c[4] }; });
      el.innerHTML = '';
      chartObj = LightweightCharts.createChart(el, Object.assign({ autoSize: true }, chartTheme()));
      seriesObj = chartObj.addSeries(LightweightCharts.CandlestickSeries, { upColor: '#00E08A', downColor: '#FF4D5E', borderVisible: false, wickUpColor: '#00E08A', wickDownColor: '#FF4D5E' });
      seriesObj.setData(demoData);
      chartObj.timeScale().fitContent();
      requestAnimationFrame(function () {
        var canvas = el.querySelector('canvas');
        demo.result = canvas ? 'OK (' + demoData.length + ' candles drawn, library v' + (LightweightCharts.version ? LightweightCharts.version() : '5') + ')' : 'BLOCKED (no canvas)';
        st.textContent = demo.result + '. BTC-USD 1h, static snapshot from Coinbase Exchange.';
        refreshSummary();
      });
    }, function () { demo.result = 'BLOCKED (control.json did not load)'; st.textContent = demo.result; refreshSummary(); });
  }
  new MutationObserver(function () { if (chartObj) chartObj.applyOptions(chartTheme()); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  matchMedia('(prefers-color-scheme: light)').addEventListener && matchMedia('(prefers-color-scheme: light)').addEventListener('change', function () { if (chartObj) chartObj.applyOptions(chartTheme()); });

  /* ---------- run ---------- */
  var runId = 0;
  function runAll() {
    var my = ++runId; allDone = false; state = {};
    buildRows();
    var progress = document.getElementById('progress');
    var total = TESTS.length, finished = 0;
    progress.textContent = 'Running tests… 0/' + total;
    TESTS.forEach(function (t) {
      state[t.id] = {};
      var jobs = [t.reach().then(function (r) { if (my !== runId) return; state[t.id].reach = r; update(t); refreshSummary(); })];
      if (t.data) jobs.push(t.data().then(function (r) { if (my !== runId) return; state[t.id].data = r; update(t); refreshSummary(); }));
      Promise.all(jobs).then(function () { if (my !== runId) return; finished++; progress.textContent = 'Running tests… ' + finished + '/' + total; if (finished === total) { allDone = true; progress.textContent = 'Done: ' + total + ' endpoints tested.'; refreshSummary(); } });
    });
    refreshSummary();
  }

  document.getElementById('rerun').addEventListener('click', runAll);
  document.getElementById('copy').addEventListener('click', function () {
    var btn = this, text = document.getElementById('summary').value;
    function ok() { btn.textContent = 'Copied ✓'; setTimeout(function () { btn.textContent = 'Copy results'; }, 2000); }
    function fallback() { var ta = document.getElementById('summary'); ta.focus(); ta.select(); ta.setSelectionRange(0, text.length); try { if (document.execCommand('copy')) ok(); else btn.textContent = 'Select + copy below'; } catch (e) { btn.textContent = 'Select + copy below'; } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback); else fallback();
  });

  runAll();
  drawDemo();
})();
