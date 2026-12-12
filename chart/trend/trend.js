/* VIX / yield explanations: copied verbatim from /chart/lite/lite.js INFO at build time (same text as /chart and /chart/lite). */
var INFO = (function () {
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
  };  return INFO;
})();
/* /chart/trend/: reads /chart-data/data/trend.json (built by 2comma/chart-data scripts/macro.py) and l-notes.json. */
(function () {
  var C = window.CI, h = C.h, root = document.getElementById('cards'), stat = document.getElementById('status');
  var PH = '\n\n(Placeholder explanation, L to confirm.)';
  function explain(n, key, fallback) { var t = C.expl(n, key); return t ? t : fallback + PH; }
  function errCard(title, cat, r) { return C.card({ title: title, cat: cat }, [h('p', { cls: 'err', text: 'Unavailable right now' + (r && r.reason ? ': ' + r.reason : '') + '. Shown as unknown rather than guessed.' })]); }
  function staleNote(x) { return x && x.stale ? h('p', { cls: 'meta2 warn', text: 'Showing the last good data: ' + (x.stale_reason || 'latest fetch failed') }) : null; }

  function spark(d) {
    var s = d.spark || []; if (s.length < 10) return null;
    var W = 300, H1 = 70, H2 = 40, G = 8, n = s.length;
    var px = s.map(function (r) { return r[1]; }), rs = s.map(function (r) { return r[2]; });
    var lo = Math.min.apply(null, px), hi = Math.max.apply(null, px);
    var X = function (i) { return (i / (n - 1)) * W; }, Y1 = function (v) { return H1 - (v - lo) / (hi - lo || 1) * (H1 - 4) - 2; }, Y2 = function (v) { return H1 + G + H2 - (v / 100) * H2; };
    var p1 = '', p2 = '';
    s.forEach(function (r, i) { p1 += (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y1(r[1]).toFixed(1); if (r[2] != null) p2 += (p2 ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y2(r[2]).toFixed(1); });
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + (H1 + G + H2)); svg.setAttribute('class', 'spark'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'BTC daily close and RSI 14, last ' + n + ' days');
    function el(tag, a) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; }
    [30, 70].forEach(function (v) { el('line', { x1: 0, x2: W, y1: Y2(v), y2: Y2(v), style: 'stroke:var(--line)', 'stroke-dasharray': '3 3' }); });
    el('path', { d: p1, fill: 'none', style: 'stroke:var(--amber)', 'stroke-width': 1.5 });
    el('path', { d: p2, fill: 'none', style: 'stroke:var(--info)', 'stroke-width': 1.2 });
    var idx = {}; s.forEach(function (r, i) { idx[new Date(r[0] * 1000).toISOString().slice(0, 10)] = i; });
    (d.signals || []).forEach(function (g) {
      var a = idx[g.from], b = idx[g.to]; if (a == null || b == null) return;
      var col = g.kind === 'bull' ? 'var(--brand)' : 'var(--down)';
      el('line', { x1: X(a), x2: X(b), y1: Y1(g.price_from), y2: Y1(g.price_to), style: 'stroke:' + col, 'stroke-width': 2, 'stroke-dasharray': g.developing ? '4 3' : '' });
      el('line', { x1: X(a), x2: X(b), y1: Y2(g.rsi_from), y2: Y2(g.rsi_to), style: 'stroke:' + col, 'stroke-width': 2, 'stroke-dasharray': g.developing ? '4 3' : '' });
    });
    return svg;
  }

  function divergence(d, n) {
    if (!d || d.ok === false) return errCard('Divergence · BTC', 'crypto', d);
    var info = 'RSI divergence score for BTC (daily), from \u2212100 (strong bearish) to +100 (strong bullish).\n\n' +
      '+60 to +100: Strong bullish divergence. ' + d.bands[0].meaning + '\n+20 to +59: Bullish divergence. ' + d.bands[1].meaning +
      '\n\u221219 to +19: No clear divergence. ' + d.bands[2].meaning + '\n\u221259 to \u221220: Bearish divergence. ' + d.bands[3].meaning +
      '\n\u2212100 to \u221260: Strong bearish divergence. ' + d.bands[4].meaning + '\n\nHow it is computed: ' + d.method;
    var cls = d.score >= 20 ? 'up' : d.score <= -20 ? 'dn' : 'mut';
    var body = [h('div', { cls: 'big' }, [h('span', { cls: 'v ' + cls, text: C.sgn(d.score, 0) }), h('span', { cls: 'l ' + cls, text: d.label })]),
      h('p', { cls: 'mut', style: 'margin:0;font-size:14px', text: d.meaning }),
      spark(d),
      C.kv([['RSI 14 (daily)', C.num(d.rsi14, 1)], ['Last daily close', '$' + C.num(d.close, 2) + ' (' + d.last_bar + ')']])];
    if ((d.signals || []).length) body.push(h('ul', { cls: 'sigs' }, d.signals.map(function (g) {
      return h('li', { text: (g.kind === 'bull' ? 'Bullish' : 'Bearish') + (g.developing ? ' (developing, unconfirmed)' : '') + ': ' + g.from + ' \u2192 ' + g.to + ', price $' + C.num(g.price_from) + ' \u2192 $' + C.num(g.price_to) + ', RSI ' + g.rsi_from + ' \u2192 ' + g.rsi_to + ' (strength ' + g.strength + ')' });
    })));
    else body.push(h('p', { cls: 'meta2', text: 'No divergence between recent swing points (last 20 days). Chart: amber = price, blue = RSI (dashed lines at 30/70).' }));
    body.push(staleNote(d), C.meta(d.source, d.as_of));
    var x = C.expl(n, 'divergence'); if (x) info += "\n\nL: " + x;
    return C.card({ title: 'Divergence · BTC', tag: '1D', cat: 'crypto', info: info }, body);
  }

  function fng(d, n) {
    if (!d || d.ok === false) return errCard('Fear & Greed · crypto', 'crypto', d);
    var bands = (d.bands_observed || []).slice().sort(function (a, b) { return a.min - b.min; });
    if (bands.length) { bands[0] = Object.assign({}, bands[0], { min: 0 }); bands[bands.length - 1] = Object.assign({}, bands[bands.length - 1], { max: 100 }); }
    var col = { 'Extreme Fear': 'var(--down)', 'Fear': 'color-mix(in srgb,var(--down) 55%,var(--amber))', 'Neutral': 'var(--dim)', 'Greed': 'color-mix(in srgb,var(--brand) 60%,var(--amber))', 'Extreme Greed': 'var(--brand)' };
    var act = { 'Extreme Fear': 'Panic and forced selling. Historically some of the better long-term entry zones; contrarians scale in slowly and avoid panic-selling.',
      'Fear': 'Cautious market. Accumulate selectively, with stops.', 'Neutral': 'No edge from sentiment; follow the trend.',
      'Greed': 'Strong momentum. Hold winners, tighten stops, avoid chasing.', 'Extreme Greed': 'Euphoria; historically near local tops. Consider taking profit and cutting leverage.' };
    var lvl = bands.map(function (b) { return b.min + '\u2013' + b.max + ' ' + b['class'] + ': ' + (act[b['class']] || ''); }).join('\n');
    var info = explain(n, 'fear_greed', 'Crypto Fear & Greed (0\u2013100) from alternative.me: volatility, momentum/volume, social media, BTC dominance and search trends. Low = fear, high = greed.\n\nLevels (ranges from alternative.me\'s own labels) and what a trader might do:\n' + lvl);
    var bar = h('div', { cls: 'bar', role: 'img', 'aria-label': 'Fear and Greed ' + d.value + ' of 100' });
    bands.forEach(function (b) { bar.appendChild(h('span', { style: 'width:' + (b.max - b.min + 1) + '%;background:' + (col[b['class']] || 'var(--line)') })); });
    bar.appendChild(h('i', { cls: 'mk', style: 'left:calc(' + d.value + '% - 1px)' }));
    var c = d.value <= 46 ? 'dn' : d.value >= 55 ? 'up' : 'mut';
    return C.card({ title: 'Fear & Greed · crypto', cat: 'crypto', info: info }, [
      h('div', { cls: 'big' }, [h('span', { cls: 'v ' + c, text: String(d.value) }), h('span', { cls: 'l ' + c, text: d['class'] }), h('span', { cls: 'd', text: 'of 100 · ' + d.date })]),
      bar, h('div', { cls: 'bar-l' }, [h('span', { text: '0 Extreme Fear' }), h('span', { text: 'Extreme Greed 100' })]),
      h('p', { cls: 'mut', style: 'font-size:14px', text: act[d['class']] ? 'What it can mean: ' + act[d['class']] + ' (placeholder, L to confirm)' : '' }),
      C.kv([['Yesterday', C.num(d.prev_day)], ['7-day average', C.num(d.avg_7d, 1)], ['30-day average', C.num(d.avg_30d, 1)], ['1-year range', d.min_1y + '\u2013' + d.max_1y]]),
      staleNote(d), C.meta(d.source, d.as_of)]);
  }

  function halving(d, n) {
    if (!d || d.ok === false) return errCard('BTC halving cycle', 'crypto', d);
    var A = d.avg_complete || {}, done = (d.cycles || []).filter(function (c) { return c.complete; });
    function rng(k) { var v = done.map(function (c) { return c[k]; }).filter(function (x) { return x != null; }); return v.length ? Math.min.apply(null, v) + '\u2013' + Math.max.apply(null, v) : '—'; }
    var Df = d.definitions || {};
    var info = explain(n, 'halving', 'Every 210,000 blocks (about 4 years) the new-BTC reward per block halves, cutting new supply. Past cycles have followed a rough rhythm after each halving: a new all-time high, a cycle top, then a bear-market low. Only ' + (A.n || 0) + ' complete cycles exist, so treat this as history, not a forecast.\n\n' +
      'In the ' + (A.n || 0) + ' complete cycles, BTC first beat its old high ' + rng('days_to_new_ath') + ' days after the halving (avg ' + C.num(A.days_to_new_ath) + '), topped ' + rng('days_to_top') + ' days after (avg ' + C.num(A.days_to_top) + ') and bottomed ' + rng('days_to_low') + ' days after (avg ' + C.num(A.days_to_low) + ').\n\n' +
      'Definitions:\n\u2022 ' + Df.days_since + '\n\u2022 New ATH: ' + Df.first_new_ath + '\n\u2022 ' + Df.top + '\n\u2022 ' + Df.low + '\n\u2022 Next halving: ' + Df.est_next);
    var est = d.est_next || {}, total = d.days_since + (est.days || 0), pct = total ? Math.round(d.days_since / total * 100) : 0;
    var t = h('table', { cls: 'tbl' }, [h('thead', null, [h('tr', null, ['Halving', 'New ATH', 'Top', 'Bear low', 'Top\u2192low'].map(function (x) { return h('th', { scope: 'col', text: x }); }))])]);
    var tb = h('tbody');
    (d.cycles || []).forEach(function (c) {
      var cur = !c.complete;
      tb.appendChild(h('tr', { cls: cur ? 'cur' : null }, [
        h('td', { text: c.halving.slice(0, 4) + (cur ? ' (now)' : '') }),
        h('td', { text: c.days_to_new_ath == null ? '—' : 'day ' + c.days_to_new_ath, title: c.first_new_ath_date ? 'First daily average above $' + C.num(c.prior_ath, 2) + ' (' + c.prior_ath_date + '): ' + c.first_new_ath_date : null }),
        h('td', { text: 'day ' + c.days_to_top + (c.top_confirmed ? '' : '*'), title: '$' + C.num(c.top_price) + ' on ' + c.top_date }),
        h('td', { text: c.days_to_low == null ? '—' : 'day ' + c.days_to_low + (c.low_confirmed ? '' : '*'), title: c.low_price ? '$' + C.num(c.low_price) + ' on ' + c.low_date : null }),
        h('td', { text: c.drawdown_pct == null ? '—' : c.drawdown_pct + '%' })]));
    });
    tb.appendChild(h('tr', null, [h('td', { text: 'Avg (' + A.n + ' done)' }), h('td', { text: 'day ' + C.num(A.days_to_new_ath) }), h('td', { text: 'day ' + C.num(A.days_to_top) }), h('td', { text: 'day ' + C.num(A.days_to_low) }), h('td', { text: '' })]));
    t.appendChild(tb);
    var cur = (d.cycles || []).filter(function (c) { return !c.complete; })[0];
    return C.card({ title: 'BTC halving cycle', cat: 'crypto', info: info }, [
      h('div', { cls: 'big' }, [h('span', { cls: 'v', text: 'Day ' + C.num(d.days_since) }), h('span', { cls: 'd', text: 'since the ' + C.day(d.last_halving) + ' halving' })]),
      h('div', { cls: 'prog', role: 'img', 'aria-label': pct + '% of the way to the next halving' }, [h('span', { style: 'width:' + pct + '%' })]),
      C.kv([['Next halving (block ' + C.num(d.next_height) + ')', est.date ? '~' + C.num(est.days) + ' days, around ' + C.day(est.date) : null, 'unknown'],
        ['Blocks left', C.num(d.blocks_left) + ' (tip ' + C.num(d.tip_height) + ')'],
        ['Pace', est.avg_block_min ? est.avg_block_min + ' min/block this epoch; at 10 min: ~' + C.num(d.est_next_10min.days) + ' days' : null],
        cur ? ['This cycle', 'new ATH day ' + cur.days_to_new_ath + '; high so far $' + C.num(cur.top_price) + ' (day ' + cur.days_to_top + '); low since $' + C.num(cur.low_price) + ' (day ' + cur.days_to_low + ', ' + cur.drawdown_pct + '%)'] : null]),
      h('div', { cls: 'tblw' }, [t]),
      h('p', { cls: 'meta2', text: '* Current cycle: top and bear low are "so far" and not confirmed. Days are counted from each halving; prices are daily averages.' }),
      staleNote(d), C.meta(d.source, d.as_of)]);
  }

  function vix(d, n) {
    if (!d || d.ok === false || d.value == null) return errCard('VIX', 'macro', d);
    var v = d.value, ch = d.prev_close ? (v / d.prev_close - 1) * 100 : null;
    var band = v >= 35 ? '35+: buy aggressively (high-beta tech, growth, small caps).' : v >= 25 ? '25\u201335: scale in gradually (quality tech, financials, industrials, cyclicals).' : v >= 15 ? '15\u201325: hold, stay positioned; don\'t chase or panic.' : 'Under 15: reduce exposure; rotate into utilities, healthcare, staples and bonds.';
    var info = INFO.VIX; var x = C.expl(n, 'vix'); if (x) info += '\n\nL: ' + x;
    return C.card({ title: 'VIX', cat: 'macro', info: info }, [
      h('div', { cls: 'big' }, [h('span', { cls: 'v ' + (v >= 25 ? 'dn' : v < 15 ? 'warn' : ''), text: C.num(v, 2) }), h('span', { cls: 'd ' + (ch > 0 ? 'dn' : ch < 0 ? 'up' : ''), text: ch == null ? '' : C.sgn(ch, 1, '%') + ' vs previous close' })]),
      C.kv([['AskLivermore band', band], ['Previous close', C.num(d.prev_close, 2)], ['Quote time', d.mtime ? C.when(new Date(d.mtime * 1000).toISOString()) : null]]),
      staleNote(d), C.meta(d.source, d.as_of, 'refreshed every 10 min in US market hours, hourly otherwise')]);
  }

  function yields(d, n) {
    if (!d || d.ok === false) return errCard('Treasury yields', 'macro', d);
    var T = d.tenors || {};
    var info = '2-year: ' + INFO.US02Y + '\n\n10- and 30-year: ' + INFO.US10Y + '\n\n' +
      explain(n, 'yields', 'Curve (10Y minus 2Y): below 0 means the curve is inverted, so markets expect cuts or a slowdown; inversions have often preceded recessions. A move back above 0 after a long inversion has often come close to the slowdown itself. The 3-month bill tracks the Fed funds rate.');
    var t = h('table', { cls: 'tbl' }, [h('thead', null, [h('tr', null, ['Tenor', 'Yield', '1 day', '1 month'].map(function (x) { return h('th', { scope: 'col', text: x }); }))])]);
    var tb = h('tbody');
    ['3M', '2Y', '10Y', '30Y'].forEach(function (k) {
      var r = T[k] || {}; function c(v) { return h('td', { cls: v > 0 ? 'dn' : v < 0 ? 'up' : '', text: v == null ? '—' : C.sgn(v * 100, 0, ' bp') }); }
      tb.appendChild(h('tr', null, [h('td', { text: k }), h('td', { text: r.value == null ? '—' : C.num(r.value, 2) + '%' }), c(r.ch_1d), c(r.ch_1m)]));
    });
    t.appendChild(tb);
    var sp = d.spread_10y_2y;
    return C.card({ title: 'Treasury yields · 2Y / 10Y / 30Y', cat: 'macro', info: info }, [
      h('div', { cls: 'big' }, [h('span', { cls: 'v', text: T['10Y'] && T['10Y'].value != null ? C.num(T['10Y'].value, 2) + '%' : '—' }), h('span', { cls: 'd', text: '10-year · ' + d.date })]),
      h('div', { cls: 'tblw' }, [t]),
      C.kv([['10Y \u2212 2Y', sp == null ? null : C.sgn(sp * 100, 0, ' bp') + (sp < 0 ? ' (inverted)' : ' (normal, upward-sloping)')], ['10Y \u2212 3M', d.spread_10y_3m == null ? null : C.sgn(d.spread_10y_3m * 100, 0, ' bp')]]),
      h('p', { cls: 'meta2', text: 'Yield up (red) is a headwind for stocks and crypto; down (green) is usually relief.' }),
      staleNote(d), C.meta(d.source, d.as_of, 'end-of-day par yields')]);
  }

  function liquidity(d, n) {
    if (!d || d.ok === false) return errCard('Liquidity', 'macro', d);
    var s = d.stablecoins || {}, f = d.fed_balance_sheet || {};
    var info = explain(n, 'liquidity', 'Stablecoin supply is dollars sitting on crypto rails, ready to buy: rising supply means new money coming in, shrinking supply means money leaving crypto. The Fed balance sheet (total assets, WALCL) grows when the Fed adds liquidity (QE) and shrinks when it drains it (QT); more liquidity has tended to help BTC and stocks.');
    var rows = [];
    if (s.ok) rows.push(['Stablecoin supply', C.usd(s.total_usd) + ' (' + s.date + ')'], ['7 days', C.usd(s.ch_7d_usd) + ' (' + C.sgn(s.ch_7d_pct, 2, '%') + ')'], ['30 days', C.usd(s.ch_30d_usd) + ' (' + C.sgn(s.ch_30d_pct, 2, '%') + ')']);
    else rows.push(['Stablecoin supply', null, 'unknown (fetch failed)']);
    if (f.ok) rows.push(['Fed balance sheet', C.usd(f.value_musd * 1e6) + ' (week of ' + f.date + ')'], ['1 week', C.usd(f.ch_1w_musd * 1e6)], ['4 weeks', C.usd(f.ch_4w_musd * 1e6)], ['52 weeks', C.usd(f.ch_52w_musd * 1e6)]);
    else rows.push(['Fed balance sheet', null, 'unknown (fetch failed)']);
    return C.card({ title: 'Liquidity · stablecoins + Fed', cat: 'macro', info: info }, [
      h('div', { cls: 'big' }, [h('span', { cls: 'v', text: s.ok ? C.usd(s.total_usd) : '—' }), h('span', { cls: 'd ' + (s.ch_30d_usd > 0 ? 'up' : s.ch_30d_usd < 0 ? 'dn' : ''), text: s.ok ? 'stablecoins, ' + C.sgn(s.ch_30d_pct, 2, '%') + ' in 30 days' : '' })]),
      C.kv(rows), staleNote(d),
      C.meta((s.source || 'DefiLlama') + '; ' + (f.source || 'FRED WALCL'), d.as_of)]);
  }

  function flows(d, n) {
    if (!d || d.ok === false) return errCard('BTC exchange flows', 'crypto', d);
    var L = d.last || {};
    var info = explain(n, 'flows', 'Exchange inflow is BTC sent to exchanges, often to sell. Outflow is BTC withdrawn, often to hold. Net inflow (positive) is usually selling pressure; net outflow (negative) is usually accumulation.') +
      '\n\n"Flash" means Coin Metrics\' preliminary daily figures, which can be revised.';
    var net = L.net_btc, c = net > 0 ? 'dn' : net < 0 ? 'up' : '';
    return C.card({ title: 'BTC exchange flows', tag: 'flash', cat: 'crypto', info: info }, [
      h('div', { cls: 'big' }, [h('span', { cls: 'v ' + c, text: C.sgn(net, 0, ' BTC') }), h('span', { cls: 'd', text: 'net ' + (net > 0 ? 'inflow' : 'outflow') + ' on ' + L.date + ' (' + C.usd(L.net_usd) + ')' })]),
      C.kv([['Inflow', C.num(L.in_btc) + ' BTC (' + C.usd(L.in_usd) + ')'], ['Outflow', C.num(L.out_btc) + ' BTC (' + C.usd(L.out_usd) + ')'],
        ['Net, last 7 days', C.sgn(d.net_7d_btc, 0, ' BTC') + ' (' + C.usd(d.net_7d_usd) + ')'], ['On exchanges', d.exch_supply_btc == null ? null : C.num(d.exch_supply_btc) + ' BTC (' + C.sgn(d.exch_supply_ch_30d_btc, 0) + ' in 30 days)'],
        ['Data status', L.status ? L.status + ' (preliminary)' : null]]),
      h('p', { cls: 'meta2', text: 'Positive net (red) = more BTC moving onto exchanges; negative (green) = more leaving.' }),
      staleNote(d), C.meta(d.source, d.as_of)]);
  }

  function render(t, n) {
        root.textContent = '';
    [divergence(t.divergence, n), window.SAI.card(t, refresh), halving(t.halving, n), vix(t.vix, n), yields(t.yields, n), liquidity(t.liquidity, n), flows(t.flows, n)].forEach(function (c) { root.appendChild(c); });
    stat.textContent = 'Data built ' + C.when(t.generated) + ' (' + C.ago(t.generated) + '). Refreshed every 10 min in US market hours, hourly otherwise.';
  }
  /* Market Sentiment AI Refresh: re-fetch trend.json with a cache-buster and swap only that card in place. */
  function refresh(btn) {
    btn.disabled = true; btn.textContent = 'Refreshing…';
    fetch('/chart-data/data/trend.json?r=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (t) { var old = document.getElementById('sentiment'); if (old) old.replaceWith(window.SAI.card(t, refresh)); })
      .catch(function (e) { btn.disabled = false; btn.textContent = 'Retry'; btn.title = 'Refresh failed: ' + e.message; });
  }
  function go() {
    Promise.all([C.load('trend.json'), C.load('l-analysis.json').catch(function () { return null; })])
      .then(function (r) { render(r[0], r[1]); })
      .catch(function (e) { stat.textContent = 'Could not load the trend data (' + e.message + '). Retrying in 5 minutes.'; });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
