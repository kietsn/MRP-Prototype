/* Period-level KPI calculations. Fixed records are read, never rewritten. */
(function (root) {
  'use strict';
  const E = typeof module === 'object' ? require('./core.js') : root.Evidence;
  const DAY = 86400000;
  const METRICS = [
    {key: 'evidence', name: 'Orders with Source Evidence', unit: 'orders', short: 'Source evidence', question: 'Can we explain where sales came from?', formula: 'Unique completed orders with complete digital tags OR a valid discovery answer. Demo referral and market QR tags also count. Each order counts once.', action: 'Review orders with no source. Check coverage alongside the order count: more sales can also mean more orders with evidence.'},
    {key: 'tracking', name: 'Digital Tracking Completeness', unit: 'percent', short: 'Digital tracking', question: 'Are campaign links collecting the right details?', formula: 'Digital journeys with valid source, medium and campaign ÷ all eligible digital journeys × 100. Non-buyers stay in the denominator.', action: 'Check campaign links for a missing source, medium or campaign. Keep incomplete digital journeys in the calculation.'},
    {key: 'coverage', name: 'Discovery Response Coverage', unit: 'percent', short: 'Discovery answers', question: 'Are buyers telling us how they found the store?', formula: 'Completed orders with a valid discovery answer ÷ all completed orders × 100. Other, Don’t recall and missing answers do not count.', action: 'Keep the discovery question short and optional. Review unanswered orders without guessing an answer for the customer.'},
    {key: 'promoRate', name: 'Promo Code Conversion Rate', unit: 'percent', short: 'Promo conversion', question: 'How often do digital journeys end in a code order?', formula: 'Digital completed orders using a discount code ÷ all eligible digital journeys × 100. This is a proxy, not a coupon-exposure conversion rate.', action: 'Compare code orders with the eligible journey count. Check discounts and net revenue before expanding an offer; this rate does not measure profit.'},
    {key: 'revenue', name: 'Net Revenue', unit: 'USD', short: 'Net revenue', question: 'Is product revenue rising or falling?', formula: 'Sum of product revenue after discounts on unique completed orders. Shipping, tax and business costs are excluded.', action: 'Compare revenue with completed sales and discounts. A higher total can come from more orders or larger orders; it does not establish the cause or profit.'},
    {key: 'orders', name: 'Completed Sales', unit: 'orders', short: 'Completed sales', question: 'Are more customer journeys ending in an order?', formula: 'Number of unique completed order IDs. Cancelled demo orders are excluded by the store’s journey records.', action: 'Compare order counts with visits and checkout activity. Review the shopping journey when sales fall, then test a specific improvement.'}
  ];
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  function day(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value))) return null;
    const ms = Date.parse(value + 'T00:00:00Z');
    return Number.isFinite(ms) && iso(ms) === value ? ms : null;
  }
  const unique = rows => [...new Map(rows.map(r => [r.Journey_ID, r])).values()];
  const matchChannel = (r, channel) => channel === 'All channels' || E.sourceChannel(r) === channel;

  function boundaries(rows, count = 10) {
    if (![5, 10, 20].includes(Number(count))) throw new Error('Choose 5, 10 or 20 reporting periods.');
    const dates = rows.map(r => day(r.Session_Date)).filter(d => d !== null);
    if (!dates.length) return [];
    const first = Math.min(...dates), days = (Math.max(...dates) - first) / DAY + 1;
    return Array.from({length: Number(count)}, (_, i) => ({
      index: i, label: 'P' + (i + 1),
      from: iso(first + Math.ceil(i * days / count) * DAY),
      to: iso(first + (Math.ceil((i + 1) * days / count) - 1) * DAY)
    }));
  }

  function series(rows, bins, channel = 'All channels', demo = false) {
    const valid = unique(rows).filter(r => day(r.Session_Date) !== null && matchChannel(r, channel));
    return bins.map(bin => ({...bin, ...E.kpis(valid.filter(r => r.Session_Date >= bin.from && r.Session_Date <= bin.to), demo)}));
  }

  function demoBins(rows, grouping = 'day') {
    if (!['day', 'week'].includes(grouping)) throw new Error('Choose daily or weekly demo periods.');
    const dates = rows.map(r => day(r.Session_Date)).filter(d => d !== null);
    if (!dates.length) return [];
    const end = Math.max(...dates), span = grouping === 'week' ? 7 : 1;
    const count = grouping === 'week' ? 12 : 30;
    const first = end - (count * span - 1) * DAY;
    return Array.from({length: count}, (_, i) => ({
      index: i,
      label: grouping === 'week' ? 'W' + (i + 1) : iso(first + i * DAY).slice(5),
      from: iso(first + i * span * DAY),
      to: iso(first + ((i + 1) * span - 1) * DAY)
    }));
  }

  function makeView(data, demo, filters = {}) {
    const dataset = ['Compare', 'Dataset1', 'Dataset2', 'Demo'].includes(filters.dataset) ? filters.dataset : 'Compare';
    const channel = filters.channel || 'All channels';
    const compare = dataset === 'Compare';
    const definitions = compare ? [['Dataset1', 'Dataset 1 · baseline'], ['Dataset2', 'Dataset 2 · simulated outcome']] : [[dataset, dataset === 'Demo' ? 'Demo store · browser activity' : dataset === 'Dataset1' ? 'Dataset 1 · baseline' : 'Dataset 2 · simulated outcome']];
    const lines = definitions.map(([id, label]) => {
      const rows = id === 'Demo' ? demo : data[id];
      const bins = id === 'Demo' ? demoBins(rows, filters.demoGrouping || 'day') : boundaries(rows, Number(filters.periods || 10));
      const selected = unique(rows).filter(r => day(r.Session_Date) !== null && matchChannel(r, channel) && bins.length && r.Session_Date >= bins[0].from && r.Session_Date <= bins[bins.length - 1].to);
      return {id, label, color: id === 'Dataset1' ? '#a24d22' : '#216453', points: series(rows, bins, channel, id === 'Demo'), total: E.kpis(selected, id === 'Demo')};
    });
    return {dataset, channel, compare, lines, count: lines[0]?.points.length || 0, isDemo: dataset === 'Demo'};
  }

  function changes(points, key) {
    const result = [];
    for (let i = 1; i < points.length; i++) {
      const before = points[i - 1][key], after = points[i][key];
      if (Number.isFinite(before) && Number.isFinite(after)) result.push({from: points[i - 1], to: points[i], value: after - before});
    }
    return result;
  }
  function comparison(view, key) {
    if (!view.compare) return [];
    return view.lines[0].points.flatMap((point, i) => {
      const next = view.lines[1].points[i];
      return Number.isFinite(point[key]) && Number.isFinite(next?.[key]) ? [{index: i, label: point.label, before: point[key], after: next[key], value: next[key] - point[key]}] : [];
    });
  }
  function exportRows(view) {
    return view.lines.flatMap(line => line.points.map(p => ({
      Dataset: line.label, Evidence_Channel: view.channel, Period: p.label, From: p.from, To: p.to,
      Journeys: p.journeys, Eligible_Digital_Journeys: p.digital, Tagged_Digital_Journeys: p.tagged,
      Completed_Sales: p.orders, Orders_With_Source_Evidence: p.evidence,
      Valid_Discovery_Answers: p.responses, Digital_Code_Orders: p.promo,
      ...(view.isDemo ? {All_Code_Orders: p.allPromo, Promo_Eligible_Journeys: p.journeys} : {}),
      Digital_Tracking_Percent: p.tracking, Discovery_Coverage_Percent: p.coverage,
      Promo_Conversion_Percent: p.promoRate, Net_Revenue_USD: p.revenue,
      Scope: view.isDemo ? 'Browser demonstration; no real payments' : 'Synthetic scenario; not observed business outcomes'
    })));
  }
  const api = {METRICS, day, boundaries, series, demoBins, makeView, changes, comparison, exportRows};
  if (typeof module === 'object') module.exports = api;
  else root.KPITrends = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
