/* /chart/trend/ Market Sentiment AI card: dual Fear & Greed gauges, 5 metrics with live (i) reads, terminal summary.
   Data: trend.json "sentiment" (2comma/chart-data scripts/macro.py), same origin only. */
(function () {
  var C = window.CI, h = C.h, NS = 'http://www.w3.org/2000/svg', gid = 0;
  function fmtN(v, p) { return Number(v).toFixed(p); }
  function sg(v, p) { return (v > 0 ? '+' : v < 0 ? '-' : '') + fmtN(Math.abs(v), p); }
  function fgCls(v) { return v <= 25 ? 'dn' : v <= 45 ? 'sai-fear' : v < 55 ? 'warn' : v < 75 ? 'sai-greed' : 'up'; }

  function gauge(label, d) {
    var ok = d && d.ok !== false && d.value != null, v = ok ? Math.max(0, Math.min(100, +d.value)) : null, id = 'saig' + (++gid);
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 140 80'); svg.setAttribute('class', 'sai-gsvg'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label + ' Fear and Greed ' + (ok ? v + ' of 100, ' + d['class'] : 'unknown'));
    function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; }
    var defs = el('defs', {}), g = el('linearGradient', { id: id, x1: '0', x2: '1', y1: '0', y2: '0' }, defs);
    [['0', 'var(--down)'], ['0.5', 'var(--amber)'], ['1', 'var(--brand)']].forEach(function (s) { el('stop', { offset: s[0], style: 'stop-color:' + s[1] }, g); });
    var cx = 70, cy = 66, r = 52;
    el('path', { d: 'M' + (cx - r) + ' ' + cy + ' A' + r + ' ' + r + ' 0 0 1 ' + (cx + r) + ' ' + cy, fill: 'none', stroke: 'url(#' + id + ')', 'stroke-width': 10, 'stroke-linecap': 'round', opacity: ok ? 1 : 0.35 });
    if (ok) {
      var a = Math.PI * (1 - v / 100), L = r - 12;
      el('line', { x1: cx, y1: cy, x2: (cx + L * Math.cos(a)).toFixed(2), y2: (cy - L * Math.sin(a)).toFixed(2), 'class': 'sai-needle', 'stroke-width': 3, 'stroke-linecap': 'round', 'data-angle': (180 - v * 1.8).toFixed(1) });
      el('circle', { cx: cx, cy: cy, r: 4.5, 'class': 'sai-hub' });
    }
    var t1 = el('text', { x: cx - r, y: cy + 12, 'text-anchor': 'middle', 'class': 'sai-end dn' }); t1.textContent = 'FEAR';
    var t2 = el('text', { x: cx + r, y: cy + 12, 'text-anchor': 'middle', 'class': 'sai-end up' }); t2.textContent = 'GREED';
    var c = ok ? fgCls(v) : 'mut';
    return h('div', { cls: 'sai-g', 'data-gauge': label.toLowerCase(), 'data-value': ok ? String(v) : '' }, [
      h('div', { cls: 'sai-gl', text: label }), svg,
      h('div', { cls: 'sai-gv ' + c, text: ok ? String(Math.round(v)) : '—' }),
      h('div', { cls: 'sai-gc ' + c, text: ok ? String(d['class']).toUpperCase() : 'UNAVAILABLE' }),
      ok && d.stale ? h('div', { cls: 'sai-st', text: 'last good value' }) : null]);
  }

  function fundingInfo(f) {
    var v = f.value, ann = v * 3 * 365, who = v > 0 ? 'Longs are paying shorts' : v < 0 ? 'Shorts are paying longs' : 'Nobody is paying';
    var read = v >= 0.05 ? 'Very high: leveraged longs are crowded and paying up to stay in. That is when long squeezes (fast flushes down) tend to happen; contrarian read is caution, not chasing.'
      : v >= 0.03 ? 'Elevated: longs are crowded. Positioning is stretched to the upside, so a pullback can trigger liquidations; tighten stops rather than adding leverage.'
      : v >= 0.01 ? 'Normal, around the 0.01% default: a mild long tilt and balanced positioning. No crowding signal.'
      : v > 0 ? 'Below the 0.01% default: longs pay only a little, so positioning is balanced to slightly cautious. No crowding signal.'
      : v === 0 ? 'Flat: perps trade at spot and positioning is balanced.'
      : v > -0.01 ? 'Slightly negative: traders lean short, but not heavily. Mildly contrarian bullish, since shorts are the ones paying.'
      : 'Clearly negative: shorts are crowded and paying to stay in. That sets up short squeezes (fast moves up); contrarian read is bullish.';
    return 'Funding rate now: ' + sg(v, 4) + '% per 8h (about ' + sg(ann, 1) + '% a year).\n\n' + who + (v === 0 ? '.' : ' ' + fmtN(Math.abs(v), 4) + '% of position size every 8 hours.') + ' ' + read +
      '\n\nWhat it is: perpetual futures pay this every 8h to keep their price near spot. Positive = longs pay shorts (bullish crowding), negative = shorts pay longs.' +
      (f.next_funding ? '\nNext funding: ' + C.when(f.next_funding) + '.' : '') + (f.note ? '\n' + f.note + '.' : '') + '\nSource: ' + f.source + (f.stale ? ' (last good value; latest fetch failed)' : '');
  }
  function rsiInfo(b) {
    var r = b.rsi, z = r >= 80 ? ['extremely overbought', 'Momentum is stretched to the upside; on the 4H this often comes before a cool-off or sideways chop. Chasing here has poor risk/reward.']
      : r >= 70 ? ['overbought', 'Buyers are in control but the move is stretched. Strong trends can stay overbought, so treat it as "late", not as a short signal.']
      : r >= 55 ? ['bullish momentum', 'Buyers have the edge on the 4H without being stretched. Pullbacks that hold above 50 keep the uptrend intact.']
      : r > 45 ? ['neutral', 'No momentum edge either way on the 4H; price is ranging. Wait for a push above ~55 or below ~45.']
      : r > 30 ? ['bearish momentum', 'Sellers have the edge on the 4H without being washed out. Bounces that fail below 50 keep the downtrend intact.']
      : r > 20 ? ['oversold', 'Selling is stretched; on the 4H this often leads to a relief bounce, though strong downtrends can stay oversold.']
      : ['extremely oversold', 'Capitulation-level selling on the 4H; relief bounces are common from here, but wait for a higher low to confirm.'];
    return 'BTC 4H RSI now: ' + fmtN(r, 1) + ' (' + z[0] + ').\n\n' + z[1] +
      '\n\nZones: 70+ overbought, 55\u201370 bullish, 45\u201355 neutral, 30\u201345 bearish, under 30 oversold.\nRSI 14 (Wilder) on closed 4H candles; latest bar opened ' + C.when(b.rsi_bar) + '.\nSource: ' + b.source + (b.stale ? ' (last good value; latest fetch failed)' : '');
  }
  function volInfo(b) {
    var v = b.volume_trend_pct, p = b.chg_24h_pct, dir = p == null ? null : p > 0.5 ? 'up' : p < -0.5 ? 'down' : 'flat';
    var mv = p == null ? 'the move' : 'BTC ' + (dir === 'flat' ? 'roughly flat' : (dir === 'up' ? 'up ' : 'down ') + fmtN(Math.abs(p), 2) + '%') + ' over the same 24h';
    var read = v >= 10 ? (dir === 'up' ? 'Rising volume with rising price: buyers are stepping in, which confirms the move up.' : dir === 'down' ? 'Rising volume with falling price: selling has conviction, which confirms the move down (or a capitulation flush if extreme).' : 'Volume is rising while price is flat: a breakout from the range is building; watch which side wins.')
      : v <= -10 ? (dir === 'up' ? 'Price rising on shrinking volume: participation is fading, so the bounce lacks conviction and can stall or reverse.' : dir === 'down' ? 'Price falling on shrinking volume: selling pressure is drying up, a common sign of exhaustion before a bounce or base.' : 'Quiet, shrinking volume with flat price: participation is fading and the market is waiting.')
      : 'Volume is within 10% of the prior 24h: no strong confirmation or exhaustion signal; the move is running on normal participation.';
    return 'Volume trend now: ' + sg(v, 0) + '% vs the prior 24h (' + mv + ').\n\n' + read +
      '\n\nCompares BTC spot quote volume of the last 6 closed 4H bars (24h, ' + C.usd(b.vol_recent_usd) + ') with the 6 before (' + C.usd(b.vol_prior_usd) + ').\nSource: ' + b.source + (b.stale ? ' (last good value; latest fetch failed)' : '');
  }

  function row(label, val, cls, info, reason) {
    return h('div', { cls: 'sai-r' }, [h('span', { cls: 'sai-k' }, [h('span', { text: label }), info ? C.infoBtn(label, info) : null]),
      val == null ? h('span', { cls: 'sai-v na', text: '—', title: reason || 'unavailable' }) : h('span', { cls: 'sai-v ' + (cls || ''), text: val })]);
  }

  function card(t, onRefresh) {
    var s = t.sentiment || {};
    var f = s.funding || {}, g = s.global || {}, b = s.btc_4h || {};
    var fOk = f.ok && f.value != null, gOk = g.ok, bOk = b.ok;
    var rsiC = !bOk || b.rsi == null ? '' : b.rsi >= 70 || b.rsi <= 30 ? 'warn' : b.rsi >= 55 ? 'up' : b.rsi <= 45 ? 'dn' : 'mut';
    var rows = [
      row('Funding Rate', fOk ? sg(f.value, 4) + '%' : null, fOk ? (f.value > 0 ? 'up' : f.value < 0 ? 'dn' : 'mut') : '', fOk ? fundingInfo(f) : null, f.reason),
      row('BTC Dominance', gOk && g.btc_dominance != null ? fmtN(g.btc_dominance, 1) + '%' : null, 'warn', null, g.reason),
      row('Total Crypto MCap', gOk && g.total_mcap_24h_pct != null ? sg(g.total_mcap_24h_pct, 2) + '% (24h)' : null, gOk ? (g.total_mcap_24h_pct > 0 ? 'up' : g.total_mcap_24h_pct < 0 ? 'dn' : 'mut') : '', null, g.reason),
      row('RSI (BTC 4H)', bOk && b.rsi != null ? fmtN(b.rsi, 1) : null, rsiC, bOk && b.rsi != null ? rsiInfo(b) : null, b.reason),
      row('Volume Trend', bOk && b.volume_trend_pct != null ? sg(Math.round(b.volume_trend_pct), 0) + '% vs prior' : null, bOk ? (b.volume_trend_pct > 0 ? 'up' : b.volume_trend_pct < 0 ? 'dn' : 'mut') : '', bOk && b.volume_trend_pct != null ? volInfo(b) : null, b.reason)];
    var sum = s.summary && s.summary.text ? s.summary.text : 'Live summary unavailable right now.';
    var upd = s.as_of || t.generated, ud = new Date(upd);
    var btn = h('button', { type: 'button', cls: 'sai-rf', text: 'Refresh' });
    btn.addEventListener('click', function () { onRefresh(btn); });
    var brain = document.createElementNS(NS, 'svg');
    brain.setAttribute('viewBox', '0 0 24 24'); brain.setAttribute('width', '18'); brain.setAttribute('height', '18'); brain.setAttribute('aria-hidden', 'true'); brain.setAttribute('class', 'sai-brain');
    brain.innerHTML = '<path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M9.5 3.5a2.5 2.5 0 0 0-2.4 1.9A2.8 2.8 0 0 0 4.5 8.3a2.8 2.8 0 0 0-.9 4.6 2.9 2.9 0 0 0 1.6 4.4 2.7 2.7 0 0 0 4.3 2.4V3.5zM14.5 3.5a2.5 2.5 0 0 1 2.4 1.9 2.8 2.8 0 0 1 2.6 2.9 2.8 2.8 0 0 1 .9 4.6 2.9 2.9 0 0 1-1.6 4.4 2.7 2.7 0 0 1-4.3 2.4V3.5zM9.5 9H7.5M14.5 9h2M9.5 14H8M14.5 14H16"/>';
    var foot = [h('span', { cls: 'sai-up', text: isNaN(ud) ? 'Updated —' : 'Updated ' + ud.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), title: isNaN(ud) ? null : C.when(upd) }), btn];
    var notes = [];
    if (s.ok === false) notes.push('Sentiment data unavailable: ' + (s.reason || 'fetch failed'));
    ['funding', 'global', 'btc_4h', 'tradfi_fg'].forEach(function (k) { var x = s[k]; if (x && x.stale) notes.push(k + ': showing last good value'); else if (x && x.ok === false) notes.push(k + ': ' + (x.reason || 'unavailable')); });
    return h('section', { cls: 'icard sai', id: 'sentiment', 'data-cat': 'crypto', 'aria-label': 'Market Sentiment AI' }, [
      h('div', { cls: 'sai-h' }, [h('h2', null, [brain, h('span', { text: 'MARKET SENTIMENT AI' })]), h('a', { cls: 'sai-fa', href: '../analysis/', text: 'Full Analysis \u203a' })]),
      h('div', { cls: 'sai-b' }, [
        h('div', { cls: 'sai-gs' }, [gauge('CRYPTO', s.crypto_fg || t.fear_greed), gauge('TRADFI', s.tradfi_fg)]),
        h('div', { cls: 'sai-rows' }, rows),
        h('div', { cls: 'sai-term', 'aria-label': 'Summary' }, [h('span', { text: '> ' + sum }), h('span', { cls: 'sai-cur', 'aria-hidden': 'true', text: '_' })]),
        notes.length ? h('p', { cls: 'meta2 warn', text: notes.join(' · ') }) : null,
        h('div', { cls: 'sai-f' }, foot),
        h('p', { cls: 'meta2', text: 'Sources: alternative.me (crypto F&G), CNN (TradFi F&G), ' + [f.source, g.source, b.source].filter(Boolean).map(function (x) { return x.split(' (')[0]; }).join(', ') + '. Summary is rule-based from these numbers; not investment advice.' })])]);
  }
  window.SAI = { card: card };
})();
