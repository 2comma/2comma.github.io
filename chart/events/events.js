/* /chart/events/: reads /chart-data/data/events.json (Fed calendar, FRED/BLS, Polymarket; built by 2comma/chart-data)
   plus L's expected values and takes from l-notes.json. Nothing here is a trade call. */
(function () {
  var C = window.CI, h = C.h, root = document.getElementById('cards'), lmount = document.getElementById('lread'), stat = document.getElementById('status');
  var PH = '\n\n(Placeholder explanation, L to confirm.)';
  var ABOUT = {
    FOMC: 'The Fed\'s interest-rate decision, 8 scheduled meetings a year; the statement comes out at 2:00 PM ET on the last day. A bigger hike or fewer cuts than expected (hawkish) usually pressures stocks and crypto; cuts or dovish guidance usually help. What moves markets is the surprise against expectations, so compare with Polymarket odds and the expected decision.',
    CPI: 'Consumer Price Index: monthly consumer inflation, 8:30 AM ET. Hotter than expected pushes yields and the dollar up and usually weighs on stocks and crypto; cooler than expected is usually relief.',
    PPI: 'Producer Price Index (final demand): wholesale inflation, 8:30 AM ET, an early read on where CPI may go. Same direction as CPI but usually a smaller market reaction.',
    NFP: 'Nonfarm payrolls (the jobs report), usually the first Friday of the month at 8:30 AM ET. Much stronger than expected can mean fewer cuts (pressure on risk assets when inflation is the worry); much weaker raises growth fears or cut hopes.'
  };
  function pmBlock(p) {
    if (!p) return C.na('unknown');
    if (p.status === 'no market') return h('span', { cls: 'na', text: 'no market' + (p.reason ? ' (' + p.reason + ')' : '') });
    if (p.status !== 'ok') return C.na('unknown (could not load)');
    var w = h('div', { cls: 'pm' }, [h('div', { style: 'font-weight:600;margin-bottom:4px' }, [h('a', { href: p.market_url, target: '_blank', rel: 'noopener', text: p.title }), h('span', { cls: 'mut', style: 'font-weight:400', text: ' · $' + C.num(p.volume_usd) + ' volume' })])]);
    (p.outcomes || []).slice(0, 5).forEach(function (o) {
      var pc = Math.round(o.odds * 1000) / 10;
      w.appendChild(h('div', { cls: 'row' }, [h('span', { cls: 't', text: o.label }), h('span', { cls: 'b' }, [h('span', { style: 'width:' + Math.min(100, pc) + '%' })]), h('span', { cls: 'p', text: pc + '%' })]));
    });
    return w;
  }
  function evCard(e, n) {
    var title = { FOMC: 'FOMC · Fed rate decision', CPI: 'CPI · consumer inflation', PPI: 'PPI · producer inflation', NFP: 'NFP · jobs report' }[e.type] || e.type;
    var L = C.lState(n) !== 'awaiting' && n.events ? n.events[e.type] || {} : {};
    var lw = C.lState(n) === 'awaiting' ? 'awaiting L' : 'not given by L';
    var info = ABOUT[e.type] + PH;
    var Lx = n && n.indicators && n.indicators[e.type.toLowerCase()];
    if (e.ok === false) return C.card({ title: title, info: info }, [h('p', { cls: 'err', text: 'Unavailable right now: ' + (e.reason || 'fetch failed') + '. Shown as unknown rather than guessed.' })]);
    var nextDate = e.next_date || L.next_date || null, nextSrc = e.next_date ? '' : (L.next_date ? ' (date from L)' : '');
    var nextTxt = null;
    if (e.next_datetime) { var dd = C.daysTo(e.next_datetime); nextTxt = C.when(e.next_datetime, { weekday: 'short', year: 'numeric' }) + (dd >= 0 ? ' · in ' + dd + ' day' + (dd === 1 ? '' : 's') : ''); }
    else if (nextDate) nextTxt = C.day(nextDate) + nextSrc;
    var exp = L.expected != null ? String(L.expected) + (L.expected_period ? ' (' + L.expected_period + ')' : '') : null;
    var nexp = L.next_expected != null ? String(L.next_expected) : null;
    var rows = [
      ['Latest release', e.date ? C.day(e.date) + (e.period ? ' · ' + e.period + ' data' : '') : null, 'unknown'],
      ['Previous', e.previous ? e.previous + (e.previous_period ? ' (' + e.previous_period + ')' : '') : null, 'unknown'],
      ['Expected', exp, lw],
      ['Actual', e.actual ? e.actual + (e.preliminary ? ' (preliminary)' : '') : null, 'unknown (not released yet or not fetched)'],
      ['Next', nextTxt ? nextTxt + (e.next_label ? ' (' + e.next_label + ')' : '') + (e.next_period ? ' · ' + e.next_period + ' data' : '') : null, 'date not published yet' + (C.lState(n) === 'awaiting' ? '' : '')],
      ['Next expected', nexp, lw]];
    var take = (L.take_stocks || L.take_crypto) ? h('div', { cls: 'lnote' }, [h('b', { text: "L's take on the next " + e.type + (C.lState(n) === 'sample' ? ' (SAMPLE, not real)' : '') + (n.date ? ' · ' + n.date : '') }),
      h('div', { cls: 'take' }, [h('strong', { text: 'Stocks' }), h('span', { text: L.take_stocks || '—' }), h('strong', { text: 'Crypto' }), h('span', { text: L.take_crypto || '—' })])])
      : C.lBox(n, null, "L's take on the next " + e.type);
    var srcs = (e.sources || []).join(' · ');
    var body = [C.kv(rows), h('div', null, [h('div', { cls: 'mut', style: 'font-size:14px;margin-top:8px', text: 'Polymarket odds (next ' + e.type + ')' }), pmBlock(e.polymarket)]), take];
    (e.labels || []).forEach(function (l) { body.push(h('p', { cls: 'meta2', text: l })); });
    body.push(h('p', { cls: 'meta2', text: 'Actuals: ' + (e.data_source || e.range_source || '—') + (e.schedule_source ? '; schedule: ' + e.schedule_source : '') + (L.source ? '; expected: ' + L.source + ' (via L)' : '') + (e.polymarket && e.polymarket.as_of ? '; odds as of ' + C.when(e.polymarket.as_of) : '') }));
    body.push(h('p', { cls: 'meta2', text: 'Links: ' + srcs }));
    return C.card({ title: title, cat: 'macro', info: info, id: 'ev-' + e.id }, body);
  }
  function render(d, n) {
    lmount.textContent = ''; C.lBanner(n, lmount);
    root.textContent = '';
    var order = ['FOMC', 'CPI', 'PPI', 'NFP'];
    (d.events || []).slice().sort(function (a, b) { return order.indexOf(a.type) - order.indexOf(b.type); }).forEach(function (e) { root.appendChild(evCard(e, n)); });
    stat.textContent = 'Data built ' + C.when(d.generated) + ' (' + C.ago(d.generated) + '). Times shown in your time zone' + (C.TZ ? ' (' + C.TZ + ')' : '') + '.';
  }
  function go() {
    Promise.all([C.load('events.json'), C.load('l-notes.json').catch(function () { return null; })])
      .then(function (r) { render(r[0], r[1]); })
      .catch(function (e) { stat.textContent = 'Could not load the events data (' + e.message + '). Retrying in 5 minutes.'; });
  }
  go(); setInterval(function () { if (!document.hidden) go(); }, 300000);
})();
