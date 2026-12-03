/* Six accessible SVG line charts and explanations calculated from their points. */
const TrendDashboard = (() => {
  'use strict';
  const {esc, usd, integer, pct, icon, options, date} = UI;
  const format = (value, metric) => !Number.isFinite(value) ? 'N/A' : metric.unit === 'USD' ? usd(value) : metric.unit === 'percent' ? pct(value) : integer(value);
  const signed = (value, metric) => !Number.isFinite(value) ? 'N/A' : (value > 0 ? '+' : value < 0 ? '−' : '') + (metric.unit === 'USD' ? usd(Math.abs(value)) : metric.unit === 'percent' ? Math.abs(value).toFixed(2) + ' pp' : integer(Math.abs(value)) + (Math.abs(value) === 1 ? ' order' : ' orders'));
  const range = p => p.from === p.to ? date(p.from) : date(p.from) + ' – ' + date(p.to);
  const direction = v => v > 1e-9 ? 'up' : v < -1e-9 ? 'down' : 'flat';

  function basis(p, metric, isDemo = false) {
    if (metric.key === 'evidence') return `${p.evidence} of ${p.orders} completed ${p.orders === 1 ? 'order' : 'orders'} have evidence${p.orders ? ' · ' + pct(100 * p.evidence / p.orders) + ' coverage' : ''}.`;
    if (metric.key === 'tracking') return `${p.tagged} complete tags / ${p.digital} eligible digital journeys.`;
    if (metric.key === 'coverage') return `${p.responses} valid ${p.responses === 1 ? 'answer' : 'answers'} / ${p.orders} completed ${p.orders === 1 ? 'order' : 'orders'}.`;
    if (metric.key === 'promoRate') return isDemo ? `${p.allPromo} code orders / ${p.journeys} store journeys.` : `${p.promo} digital code orders / ${p.digital} eligible digital journeys.`;
    if (metric.key === 'revenue') return `${p.orders} completed ${p.orders === 1 ? 'order' : 'orders'} · product revenue after discounts.`;
    return `${p.orders} unique completed ${p.orders === 1 ? 'order' : 'orders'} / ${p.journeys} journeys.`;
  }

  function pointDetail(view, metric, index) {
    if (!view.count) return '<p class="muted">No demo activity yet. Browse the store and place a demo order to begin.</p>';
    return view.lines.map(line => {
      const p = line.points[index];
      return `<div class="point-detail-row"><span class="line-dot ${line.id === 'Dataset1' ? 'baseline' : 'outcome'}"></span><div><strong>${esc(line.label)} · ${esc(p.label)}</strong><span>${esc(range(p))}</span><small>${esc(basis(p, metric, view.isDemo))}</small></div><b>${format(p[metric.key], metric)}</b></div>`;
    }).join('');
  }

  function narrative(view, metric) {
    const line = view.lines[view.lines.length - 1], points = line.points, key = metric.key;
    if (!points.length) return {latest: 'There are no activity dates to compare yet.', movement: 'A line will appear as dated demo activity is recorded.', tone: 'flat'};
    const last = points[points.length - 1], previous = points[points.length - 2];
    let tone = 'flat', latest;
    if (!Number.isFinite(last[key])) latest = `${last.label}: no ${key === 'coverage' ? 'completed orders' : key === 'promoRate' && view.isDemo ? 'store journeys' : 'eligible digital journeys'}, so this rate is N/A.`;
    else if (!previous || !Number.isFinite(previous[key])) latest = `${last.label}: ${format(last[key], metric)}. The previous period has no valid rate to compare.`;
    else {
      const delta = last[key] - previous[key]; tone = direction(delta);
      latest = `${line.id === 'Dataset2' ? 'Outcome' : line.id === 'Dataset1' ? 'Baseline' : 'Demo'} ${previous.label} → ${last.label}: ${format(previous[key], metric)} → ${format(last[key], metric)} (${signed(delta, metric)}).`;
    }
    let movement;
    if (view.compare) {
      const gaps = KPITrends.comparison(view, key);
      const up = gaps.filter(g => g.value > 1e-9), down = gaps.filter(g => g.value < -1e-9), flat = gaps.length - up.length - down.length;
      const best = up.length ? up.reduce((a, b) => a.value > b.value ? a : b) : null;
      const worst = down.length ? down.reduce((a, b) => a.value < b.value ? a : b) : null;
      movement = gaps.length ? `Dataset 2 is higher in ${up.length}, lower in ${down.length}, and unchanged in ${flat} comparable periods.` : 'There are no periods with a valid rate in both scenarios.';
      if (best) movement += ` Largest gain: ${best.label}, ${signed(best.value, metric)}.`;
      if (worst) movement += ` Largest decline: ${worst.label}, ${signed(worst.value, metric)}.`;
      if (gaps.length < points.length) movement += ` ${points.length - gaps.length} periods have an N/A rate and are not compared.`;
    } else {
      const moves = KPITrends.changes(points, key), up = moves.filter(c => c.value > 1e-9), down = moves.filter(c => c.value < -1e-9);
      const best = up.length ? up.reduce((a, b) => a.value > b.value ? a : b) : null;
      const worst = down.length ? down.reduce((a, b) => a.value < b.value ? a : b) : null;
      movement = best ? `Largest rise: ${best.from.label} → ${best.to.label}, ${signed(best.value, metric)}.` : 'No rise between adjacent periods with valid values.';
      movement += worst ? ` Largest fall: ${worst.from.label} → ${worst.to.label}, ${signed(worst.value, metric)}.` : ' No fall between adjacent valid periods.';
    }
    if (['coverage', 'evidence'].includes(key) && last.orders < 5) movement += ` The latest period has only ${last.orders} ${last.orders === 1 ? 'order' : 'orders'}; small counts can make the result move sharply.`;
    const codeOrders = view.isDemo ? line.total.allPromo : line.total.promo;
    if (key === 'promoRate' && codeOrders < 5) movement += ` Only ${codeOrders} ${view.isDemo ? 'code orders' : 'digital code orders'} are in this whole selection, so this result is limited.`;
    return {latest, movement, tone};
  }

  function scale(view, metric) {
    if (['tracking', 'coverage'].includes(metric.key)) return {max: 100, steps: 4};
    const max = Math.max(0, ...view.lines.flatMap(l => l.points.map(p => Number.isFinite(p[metric.key]) ? p[metric.key] : 0)));
    if (!max) return {max: metric.unit === 'percent' ? 1 : metric.unit === 'USD' ? 100 : 4, steps: 4};
    if (metric.unit === 'orders') {
      const step = Math.max(1, Math.ceil(max / 4));
      return {max: step * 4, steps: 4};
    }
    const raw = max / 4, base = 10 ** Math.floor(Math.log10(raw));
    const nice = [1, 2, 2.5, 5, 10].find(n => n * base >= raw) * base;
    return {max: nice * 4, steps: 4};
  }

  function chart(view, metric) {
    if (!view.count) return '<div class="line-empty">No demo activity yet</div>';
    const W = 600, H = 246, left = 56, right = 20, top = 24, bottom = 39;
    const width = W - left - right, height = H - top - bottom;
    const yscale = scale(view, metric), n = view.count;
    const x = i => left + (n === 1 ? width / 2 : i * width / (n - 1));
    const y = v => top + height * (1 - v / yscale.max);
    const axisFormat = v => metric.unit === 'percent' ? Number(v.toFixed(2)) + '%' : metric.unit === 'USD' ? '$' + integer(v) : integer(v);
    const ticks = Array.from({length: 5}, (_, i) => {
      const value = i * yscale.max / 4;
      return `<line x1="${left}" y1="${y(value)}" x2="${W - right}" y2="${y(value)}" class="trend-gridline"/><text x="${left - 10}" y="${y(value) + 4}" text-anchor="end" class="trend-axis">${axisFormat(value)}</text>`;
    }).join('');
    const labelIndices = [...new Set([0, Math.round((n - 1) * .25), Math.round((n - 1) * .5), Math.round((n - 1) * .75), n - 1])];
    const labels = labelIndices.map(i => `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="trend-axis">${esc(view.lines[0].points[i].label)}</text>`).join('');
    const lines = view.lines.map(line => {
      let path = '', pen = false;
      line.points.forEach((p, i) => {
        if (!Number.isFinite(p[metric.key])) { pen = false; return; }
        path += `${pen ? 'L' : 'M'}${x(i).toFixed(2)},${y(p[metric.key]).toFixed(2)} `; pen = true;
      });
      const dots = line.points.map((p, i) => !Number.isFinite(p[metric.key]) ? '' : `<g data-trend-point="${i}" data-metric="${metric.key}" class="trend-point"><circle cx="${x(i)}" cy="${y(p[metric.key])}" r="10" fill="transparent"/><circle cx="${x(i)}" cy="${y(p[metric.key])}" r="3.5" fill="${line.color}" stroke="white" stroke-width="1.3" pointer-events="none"/><title>${esc(line.label + ' · ' + p.label + ' · ' + range(p) + ': ' + format(p[metric.key], metric) + '. ' + basis(p, metric))}</title></g>`).join('');
      return `<path d="${path}" fill="none" stroke="${line.color}" stroke-width="2.6" ${line.id === 'Dataset1' ? 'stroke-dasharray="7 4"' : ''} stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
    }).join('');
    return `<svg class="kpi-line-chart" viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="chart-title-${metric.key} chart-desc-${metric.key}"><title id="chart-title-${metric.key}">${esc(metric.name)} by reporting period</title><desc id="chart-desc-${metric.key}">Each point is a period result. Gaps mean the rate has no denominator. Use the period slider or the data table for exact values and dates.</desc>${ticks}<line class="trend-cursor" data-cursor="${metric.key}" x1="${x(n - 1)}" x2="${x(n - 1)}" y1="${top}" y2="${H - bottom}"/>${lines}${labels}</svg>`;
  }

  function formulaBox(view, metric) {
    const fraction = (numerator, denominator) => '<span class="formula-fraction"><span>'+esc(numerator)+'</span><span>'+esc(denominator)+'</span></span><span>× 100</span>';
    const expressions = {
      evidence: 'Count of unique completed orders with at least one valid source signal',
      revenue: 'Σ (Gross product revenue − Discounts) for completed orders',
      orders: 'Count of distinct completed Order IDs'
    };
    const rates = {
      tracking: ['Digital journeys with complete tags','Total eligible digital journeys','tagged','digital'],
      coverage: ['Completed orders with a valid discovery answer','Total completed orders','responses','orders'],
      promoRate: view.isDemo ? ['Completed orders using promo codes','Total store journeys','allPromo','journeys'] : ['Digital completed orders using promo codes','Total eligible digital journeys','promo','digital']
    };
    const rate = rates[metric.key];
    const equation = rate ? fraction(rate[0],rate[1]) : esc(expressions[metric.key]);
    return `<div class="formula-box"><div class="formula-equation">${equation}</div><div class="formula-examples">${view.lines.map(line => {
      const k = line.total;
      const result = format(k[metric.key],metric);
      const calculation = rate ? (k[rate[3]] ? integer(k[rate[2]])+' ÷ '+integer(k[rate[3]])+' × 100 = '+result : integer(k[rate[2]])+' ÷ 0 → N/A') : metric.key === 'evidence' ? 'Count of sourced orders = '+result : metric.key === 'revenue' ? 'Sum of order net revenue = '+result : 'Count of completed orders = '+result;
      return `<div><strong>${esc(line.label)}</strong><span>${esc(calculation)}</span></div>`;
    }).join('')}</div></div>`;
  }

  function card(view, metric, index) {
    if (view.isDemo && metric.key === 'promoRate') metric = {...metric, question: 'How often do store journeys end in a code order?', formula: 'Completed orders using a discount code ÷ all demo store journeys × 100. Includes direct, referral and social visits. This demo proxy is broader than the fixed digital-only scenario metric.'};
    const current = view.lines[view.lines.length - 1], total = current.total[metric.key];
    const previous = view.compare ? view.lines[0].total[metric.key] : null;
    const delta = Number.isFinite(total) && Number.isFinite(previous) ? total - previous : null;
    const story = narrative(view, metric);
    const subtitle = view.compare ? 'Dataset 2 · whole selection' : 'Whole selection';
    return `<article class="kpi-story-card" id="kpi-story-${metric.key}"><div class="kpi-story-header"><div class="eyebrow">${String(index + 1).padStart(2, '0')} / ${metric.unit === 'percent' ? 'RATE' : metric.unit === 'USD' ? 'PRODUCT REVENUE' : 'ORDER COUNT'}</div><h2>${metric.name}</h2><p>${metric.question}</p></div><div class="story-value-row"><div><strong>${format(total, metric)}</strong><span>${subtitle}</span></div>${view.compare ? `<div class="trend-change ${direction(delta || 0)}"><b>${delta === null ? 'N/A' : signed(delta, metric)}</b><span>vs Dataset 1 total${metric.unit === 'percent' ? ' rate' : ''}</span></div>` : `<div class="trend-change ${story.tone}"><b>${story.tone === 'up' ? '↑ Increased' : story.tone === 'down' ? '↓ Decreased' : 'Latest period'}</b><span>vs previous period</span></div>`}</div><div class="line-legend">${view.lines.map(l => `<span><i class="legend-line ${l.id === 'Dataset1' ? 'baseline' : 'outcome'}"></i>${esc(l.label)}</span>`).join('')}</div>${chart(view, metric)}${view.count ? `<label class="period-slider-label" for="period-${metric.key}">Inspect a period <span data-period-label="${metric.key}">${esc(current.points[view.count - 1].label)}</span></label><input class="period-slider" id="period-${metric.key}" type="range" min="0" max="${view.count - 1}" value="${view.count - 1}" step="1" data-trend-slider="${metric.key}" aria-label="Inspect period for ${metric.name}">` : ''}<div class="point-detail" id="point-detail-${metric.key}" aria-live="polite">${pointDetail(view, metric, Math.max(0, view.count - 1))}</div><div class="kpi-story"><h3>What changed?</h3><p class="latest-change ${story.tone}">${esc(story.latest)}</p><p>${esc(story.movement)}</p><h3>What should the owner do?</h3><p>${metric.action}</p></div><details class="kpi-formula"><summary>How this KPI is calculated</summary>${formulaBox(view, metric)}<p>${metric.formula}</p>${metric.unit === 'percent' ? '<p>Overall rates use the total numerator and denominator. N/A means no eligible records; it is shown as a gap, not as 0%.</p>' : ''}</details></article>`;
  }

  function table(view) {
    if (!view.count) return '';
    return `<details class="panel trend-data-table"><summary>View exact period values and dates</summary><p class="muted">These are the same values used in the six line charts. N/A means there is no denominator.</p><div class="table-wrap"><table><thead><tr><th>Scenario</th><th>Period / dates</th><th>Journeys</th><th>Evidence orders</th><th>Tracking</th><th>Discovery</th><th>Promo</th><th>Net revenue</th><th>Sales</th></tr></thead><tbody>${view.lines.flatMap(l => l.points.map(p => `<tr><td>${l.id === 'Demo' ? 'Demo store' : l.id === 'Dataset1' ? 'Dataset 1' : 'Dataset 2'}</td><td>${p.label}<small>${esc(range(p))}</small></td><td>${p.journeys}</td><td>${p.evidence}</td><td>${pct(p.tracking)}</td><td>${pct(p.coverage)}</td><td>${pct(p.promoRate)}</td><td>${usd(p.revenue)}</td><td>${p.orders}</td></tr>`)).join('')}</tbody></table></div></details>`;
  }

  function render(view, filters) {
    const outcome = view.lines[view.lines.length - 1];
    const total = outcome.total;
    const periodText = view.isDemo ? (filters.demoGrouping === 'week' ? '12 consecutive seven-day periods' : '30 consecutive calendar days') + ', ending on the latest activity date.' : `${filters.periods} equal reporting periods across each 607-day scenario. Each point shows that period’s result.`;
    return `<div class="owner-page-heading"><div><div class="eyebrow">WATCH THE CHANGE · UNDERSTAND THE REASON</div><h1>KPI Trends</h1><p>Six line charts. A clear story for every metric.</p></div><div class="heading-actions"><button class="button primary" data-action="export-trends">${icon('download')} Export chart data</button></div></div><section class="filter-panel trend-filter-panel"><div class="filters"><label>Data view<select id="trend-dataset">${options([['Compare','Compare Dataset 1 & 2'],['Dataset1','Dataset 1 · baseline'],['Dataset2','Dataset 2 · simulated outcome'],['Demo','Demo store · browser activity']],filters.dataset)}</select></label><label>Time detail${view.isDemo ? `<select id="trend-demoGrouping">${options([['day','Daily · latest 30 days'],['week','Weekly · latest 12 weeks']],filters.demoGrouping)}</select>` : `<select id="trend-periods">${options([['20','20 periods · about 1 month each'],['10','10 periods · about 2 months each'],['5','5 periods · about 4 months each']],filters.periods)}</select>`}</label><label>Evidence channel<select id="trend-channel">${options(['All channels',...Evidence.CHANNELS,'Unknown'],filters.channel)}</select></label><button class="button outline" data-action="reset-trends">Reset</button></div><p class="trend-filter-note">${periodText}${view.compare ? ' P1–P'+view.count+' align relative periods, not calendar dates.' : ''} pp = percentage points.</p></section>${view.channel !== 'All channels' ? '<div class="scope-note"><span>Channel filtering uses available source evidence. Rates now describe this subset and should not be treated as the whole-store tracking rate.</span></div>' : ''}<nav class="kpi-jump-links" aria-label="Jump to a KPI">${KPITrends.METRICS.map((m, i) => `<button class="text-button" data-action="jump-kpi" data-metric="${m.key}">${i + 1}. ${m.short}</button>`).join('')}</nav><div class="kpi-story-grid">${KPITrends.METRICS.map((m, i) => card(view, m, i)).join('')}</div>${table(view)}<div class="trend-closing-note">${icon('info')}<p>Read both the number and its denominator. A rise is a signal to investigate, not proof of a cause. Net revenue is not profit. Wider reporting periods can make small samples easier to understand.</p></div>`;
  }

  function inspect(view, key, index) {
    const metric = KPITrends.METRICS.find(m => m.key === key);
    if (!metric || !view?.count) return;
    const i = Math.max(0, Math.min(view.count - 1, Number(index)));
    const detail = document.getElementById('point-detail-' + key);
    if (!detail) return;
    detail.innerHTML = pointDetail(view, metric, i);
    document.getElementById('period-' + key).value = i;
    document.querySelector(`[data-period-label="${key}"]`).textContent = view.lines[0].points[i].label;
    const cursor = document.querySelector(`[data-cursor="${key}"]`);
    const x = 56 + (view.count === 1 ? 524 / 2 : i * 524 / (view.count - 1));
    cursor?.setAttribute('x1', x); cursor?.setAttribute('x2', x);
  }
  return {render, inspect, pointDetail, narrative, chart, format, signed};
})();
