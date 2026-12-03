'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const web = path.resolve(__dirname, '../dist');
const E = require(path.join(web, 'core.js'));
const T = require(path.join(web, 'trends.js'));
const D = JSON.parse(JSON.stringify(vm.runInNewContext(fs.readFileSync(path.join(web, 'data.js'), 'utf8') + '\nPROJECT_DATA;')));
const display = vm.createContext({Evidence: E, KPITrends: T, Intl});
vm.runInContext(fs.readFileSync(path.join(web, 'ui.js'), 'utf8') + '\n' + fs.readFileSync(path.join(web, 'trend-dashboard.js'), 'utf8') + '\nthis.Dashboard = TrendDashboard;', display);
const UI = display.Dashboard;
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`);

test('Every scenario day belongs to exactly one reporting period at all three granularities', () => {
  for (const count of [5, 10, 20]) for (const rows of Object.values(D)) {
    const bins = T.boundaries(rows, count);
    assert.equal(bins.length, count);
    for (const r of rows) assert.equal(bins.filter(b => r.Session_Date >= b.from && r.Session_Date <= b.to).length, 1);
    for (let i = 1; i < bins.length; i++) assert.equal(T.day(bins[i].from) - T.day(bins[i - 1].to), 86400000);
  }
});

test('Twenty periods match the existing coursework period calculations', () => {
  for (const rows of Object.values(D)) {
    const bins = T.boundaries(rows, 20), actual = T.series(rows, bins), expected = E.periods(rows, bins[0].from);
    actual.forEach((p, i) => { for (const metric of T.METRICS) assert.equal(p[metric.key], expected[i][metric.key]); });
  }
});

test('Charts reconcile to complete scenario counts and cents at each granularity', () => {
  for (const count of [5, 10, 20]) for (const rows of Object.values(D)) {
    const points = T.series(rows, T.boundaries(rows, count)), total = E.kpis(rows);
    for (const key of ['journeys', 'orders', 'evidence', 'digital', 'tagged', 'responses', 'promo']) assert.equal(points.reduce((s, p) => s + p[key], 0), total[key]);
    close(points.reduce((s, p) => s + p.revenue, 0), total.revenue);
  }
});

test('Overall rates are weighted using counts, not averages of period percentages', () => {
  const view = T.makeView(D, [], {dataset: 'Dataset1'}), line = view.lines[0];
  close(line.total.tracking, 515 / 858 * 100);
  close(line.total.coverage, 13 / 32 * 100);
  close(line.total.promoRate, 1 / 858 * 100);
  for (const p of line.points) {
    if (p.digital) close(p.tracking, p.tagged / p.digital * 100); else assert.equal(p.tracking, null);
    if (p.orders) close(p.coverage, p.responses / p.orders * 100); else assert.equal(p.coverage, null);
  }
});

test('Filtering a channel retains the full time axis and uses only that subset', () => {
  const view = T.makeView(D, [], {dataset: 'Dataset1', channel: 'Unknown', periods: '20'});
  assert.equal(view.count, 20);
  assert.equal(view.lines[0].points[0].from, '2025-01-01');
  assert.equal(view.lines[0].total.orders, 13);
  assert.equal(view.lines[0].total.revenue, 592.68);
  assert.equal(view.lines[0].total.evidence, 0);
});

test('Scenario lines use matching relative periods but preserve their separate dates', () => {
  const view = T.makeView(D, [], {dataset: 'Compare'});
  assert.equal(view.lines[0].points[0].from, '2025-01-01');
  assert.equal(view.lines[1].points[0].from, '2026-08-31');
  assert.equal(view.lines[0].points[0].label, view.lines[1].points[0].label);
  for (const key of ['orders', 'evidence', 'revenue']) close(T.comparison(view, key).reduce((sum, p) => sum + p.value, 0), view.lines[1].total[key] - view.lines[0].total[key]);
});

test('Zero denominators create gaps while real zero results remain plotted', () => {
  const view = T.makeView(D, [], {dataset: 'Dataset1'});
  const coverage = T.METRICS.find(m => m.key === 'coverage');
  const custom = {...view, count: 3, lines: [{...view.lines[0], points: [
    {...view.lines[0].points[0], coverage: 0},
    {...view.lines[0].points[1], coverage: null},
    {...view.lines[0].points[2], coverage: 50}
  ]}]};
  const html = UI.chart(custom, coverage);
  assert.equal((html.match(/data-trend-point=/g) || []).length, 2);
  assert.match(html, /d="M[^"L]+M/); // Two separate path segments, not a bridge across N/A.
  assert.equal(T.changes(custom.lines[0].points, 'coverage').length, 0);
});

test('Demo daily series includes empty dates and limits totals to its visible window', () => {
  const template = D.Dataset1.find(E.bought);
  const rows = [{...template, Journey_ID: 'old', Order_ID: 'old', Session_Date: '2025-01-01'}, {...template, Journey_ID: 'new', Order_ID: 'new', Session_Date: '2026-11-28'}];
  const view = T.makeView(D, rows, {dataset: 'Demo', demoGrouping: 'day'});
  assert.equal(view.count, 30);
  assert.equal(view.lines[0].total.orders, 1);
  assert.equal(view.lines[0].points.at(-1).to, '2026-11-28');
  assert.equal(view.lines[0].points[0].orders, 0);
  assert.equal(view.lines[0].points[0].coverage, null);
});

test('Weekly demo periods are exactly seven days with no overlap', () => {
  const bins = T.demoBins([{Session_Date: '2026-11-28'}], 'week');
  assert.equal(bins.length, 12);
  for (const bin of bins) assert.equal(T.day(bin.to) - T.day(bin.from), 6 * 86400000);
  assert.equal(bins.at(-1).to, '2026-11-28');
});

test('An empty demo explains its empty state and never invents a trend', () => {
  const view = T.makeView(D, [], {dataset: 'Demo'});
  assert.equal(view.count, 0);
  assert.equal(view.lines[0].total.orders, 0);
  assert.match(UI.render(view, {dataset: 'Demo', demoGrouping: 'day', channel: 'All channels'}), /No demo activity yet/);
  assert.deepEqual(T.exportRows(view), []);
});

test('Period exports contain the same metrics, dates and denominators used in charts', () => {
  const view = T.makeView(D, [], {dataset: 'Compare'}), rows = T.exportRows(view);
  assert.equal(view.count, 10);
  assert.equal(rows.length, 20);
  assert.equal(rows.reduce((s, r) => s + r.Completed_Sales, 0), 73);
  close(rows.reduce((s, r) => s + r.Net_Revenue_USD, 0), 3197.72);
  assert.ok(rows.every(r => r.Scope.startsWith('Synthetic')));
});

test('The dashboard renders six labelled line charts, explanations, sliders and formulas', () => {
  const view = T.makeView(D, [], {dataset: 'Compare'}), html = UI.render(view, {dataset: 'Compare', periods: '10', channel: 'All channels'});
  assert.equal((html.match(/class="kpi-line-chart"/g) || []).length, 6);
  assert.equal((html.match(/data-trend-slider=/g) || []).length, 6);
  assert.equal((html.match(/What should the owner do\?/g) || []).length, 6);
  for (const m of T.METRICS) { assert.ok(html.includes(m.name)); assert.ok(html.includes(m.formula)); }
  assert.ok(!html.includes('NaN') && !html.includes('undefined'));
});

test('Narrative reports measured rises and falls and marks small promo samples', () => {
  const view = T.makeView(D, [], {dataset: 'Dataset2'});
  const story = UI.narrative(view, T.METRICS.find(m => m.key === 'orders'));
  assert.match(story.movement, /Largest rise:/);
  assert.match(story.movement, /Largest fall:/);
  assert.match(UI.narrative(view, T.METRICS.find(m => m.key === 'promoRate')).movement, /Only 2 digital code orders/);
});

test('Calculation does not mutate scenarios, even after filters and exports', () => {
  const before = JSON.stringify(D);
  for (const channel of ['Unknown', 'Paid Social', 'All channels']) T.exportRows(T.makeView(D, [], {dataset: 'Compare', channel, periods: '5'}));
  assert.equal(JSON.stringify(D), before);
});

test('Invalid dates and repeated journeys cannot inflate a period', () => {
  assert.equal(T.day('2026-02-30'), null);
  assert.equal(T.day('not-a-date'), null);
  const row = D.Dataset1.find(E.bought), bins = [{index: 0, label: 'P1', from: row.Session_Date, to: row.Session_Date}];
  const actual = T.series([row, {...row}, {...row, Journey_ID: 'bad', Session_Date: 'bad'}], bins);
  assert.equal(actual[0].orders, 1);
});


test('Demo trend and CSV include direct code orders without counting them as digital', () => {
  const row = {...D.Dataset1.find(E.bought), Journey_ID: 'demo-code', Order_ID: 'demo-order', Session_Date: '2026-11-28', Campaign_Platform: 'Direct / untagged', Discount_Code_Used: 'Yes'};
  const view = T.makeView(D, [row], {dataset: 'Demo'});
  assert.equal(view.lines[0].total.promoRate, 100);
  assert.equal(view.lines[0].points.at(-1).promoRate, 100);
  const exported = T.exportRows(view).at(-1);
  assert.equal(exported.Digital_Code_Orders, 0);
  assert.equal(exported.All_Code_Orders, 1);
  assert.equal(exported.Promo_Eligible_Journeys, 1);
  assert.match(UI.render(view, {dataset: 'Demo', demoGrouping: 'day', channel: 'All channels'}), /1 code orders \/ 1 store journeys/);
});

test('Every KPI displays an explicit formula and correct selection totals', () => {
  const view = T.makeView(D, [], {dataset:'Compare'});
  const html = UI.render(view,{dataset:'Compare',periods:'10',channel:'All channels'});
  assert.equal((html.match(/class="formula-box"/g)||[]).length,6);
  assert.match(html,/515 ÷ 858 × 100 = 60\.02%/);
  assert.match(html,/2 ÷ 858 × 100 = 0\.23%/);
  assert.match(html,/Sum of order net revenue = \$1,811\.82/);
  const demo = T.makeView(D, [], {dataset:'Demo'});
  const demoHtml=UI.render(demo,{dataset:'Demo',demoGrouping:'day',channel:'All channels'});
  assert.match(demoHtml,/Total store journeys/);
  assert.match(demoHtml,/0 ÷ 0 → N\/A/);
});
