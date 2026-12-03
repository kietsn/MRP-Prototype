/* Owner views keep fixed coursework data separate from browser shopping activity. */
const Owner = (() => {
  const {
    esc,
    usd,
    integer,
    pct,
    date,
    icon,
    options,
    empty,
    status,
    kpiCards,
    bars,
    trend
  } = UI;
  const NAV = [
    ['overview', 'Overview', 'grid'],
    ['orders', 'Orders', 'orders'],
    ['trends', 'KPI Trends', 'chart'],
    ['analysis', 'Data Analysis', 'chart'],
    ['comparison', 'Before & after', 'compare'],
    ['capture', 'Evidence tools', 'link'],
    ['emails', 'Email follow-ups', 'orders'],
    ['methods', 'Data & methods', 'info'],
    ['guide', '4-minute guide', 'info']
  ];
  const START = {
    Dataset1: '2025-01-01',
    Dataset2: '2026-08-31'
  };
  const datasetName = k => ({
    Dataset1: 'Dataset 1 · baseline',
    Dataset2: 'Dataset 2 · simulated outcome',
    Demo: 'Demo store · browser activity'
  } [k]);

  function shell(body, active) {
    return `<div class="owner-shell"><aside class="owner-sidebar"><a href="#owner/overview" class="wordmark">Holy <span>Fuego</span></a><div class="workspace-label">OWNER WORKSPACE</div><nav aria-label="Owner navigation">${NAV.map(([key,text,symbol])=>`<a href="#owner/${key}" class="${key===active?'active':''}" ${key===active?'aria-current="page"':''}>${icon(symbol)}${text}${key==='orders'&&App.state.orders.filter(o=>o.status==='New').length?`<b>${App.state.orders.filter(o=>o.status==='New').length}</b>`:''}</a>`).join('')}</nav><div class="sidebar-bottom"><div class="demo-dot">Demo workspace</div><p>Customer orders stay in this browser. Fixed project datasets stay separate.</p><a href="#shop">Open customer store ${icon('arrow')}</a></div></aside><div class="owner-content"><header class="owner-topbar"><div><span class="workspace-breadcrumb">Workspace</span><span>/</span><strong>${NAV.find(x=>x[0]===active)?.[1]||'Orders'}</strong></div><div><span class="local-badge">● Browser demo</span><a class="button small-button" href="#shop">Customer view ${icon('arrow')}</a></div></header><main id="main" class="owner-main">${body}</main><footer class="owner-footer">Team 3 · Master's Project · AI-assisted prototype. Synthetic scenarios and browser demo activity are separate. No real payment or shipment is processed.</footer></div></div>`;
  }
  const heading = (tag, title, description, actions = '') => `<div class="owner-page-heading"><div><div class="eyebrow">${tag}</div><h1>${title}</h1><p>${description}</p></div>${actions?`<div class="heading-actions">${actions}</div>`:''}</div>`;

  function ordersTable(orders) {
    if (!orders.length) return empty('No matching demo orders.', 'Place a demo order from the customer view, or clear your order filters.', '<a class="button primary" href="#shop">Open customer store</a>');
    return `<div class="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Date</th><th>Status</th><th>Source evidence</th><th class="number">Product net</th><th></th></tr></thead><tbody>${orders.map(o=>{const r=App.state.journeys.find(j=>j.Journey_ID===o.journeyId);return `<tr><td><a class="table-link" href="#owner/order/${o.id}">${o.id}</a><small>${o.units} items${o.generated?' · Generated':''}</small></td><td>${esc(o.name)}<small>${esc(o.email)}</small></td><td>${date(o.createdAt)}</td><td>${status(o.status)}</td><td><span class="source-chip ${Evidence.evidence(r)?'':'missing'}">${esc(Evidence.sourceChannel(r))}</span></td><td class="number">${o.status==='Cancelled'?'Excluded':usd(o.net/100)}</td><td><a class="icon-link" href="#owner/order/${o.id}" aria-label="View order ${o.id}">${icon('arrow')}</a></td></tr>`;}).join('')}</tbody></table></div>`;
  }

  function demoGenerator() {
    return `<section class="panel demo-generator"><div><div class="eyebrow">SIMULATED ACTIVITY</div><h2>Generate demo orders</h2><p>Generate 1–100 sample orders. Replaces the previous generated batch.</p></div><form id="generate-orders-form" class="inline-form"><label>Number of orders<input name="count" type="number" min="1" max="100" step="1" value="41" required></label><button class="button primary" type="submit">Generate demo orders</button><button class="button outline" type="button" data-action="clear-demo-orders">Clear demo orders</button></form></section>`;
  }

  function emails() {
    const group = App.emailSegment, template = Commerce.EMAIL_TEMPLATES[group], recipients = Commerce.emailRecipients(App.state,group), history = App.state.emailHistory || [];
    const counts = Object.entries(Commerce.EMAIL_TEMPLATES).map(([key,t])=>[key,t.label,Commerce.emailRecipients(App.state,key).length]);
    return shell(heading('CUSTOMER ENGAGEMENT','Email follow-ups','Choose customers and send a simulated follow-up. No real emails are sent.')+
      `<div class="overview-metrics">${counts.map(([key,label,n])=>`<section class="kpi-card"><div class="kpi-label">${esc(label)}</div><strong>${n}</strong><p>Unique eligible contacts</p></section>`).join('')}</div><div class="owner-grid"><section class="panel"><h2>Compose a follow-up</h2><form id="followup-form" class="followup-form"><label>Customer group<select id="email-segment" name="segment">${options(counts.map(([key,label,n])=>[key,label+' ('+n+')']),group)}</select></label><label>Recipients<select name="recipient" required>${options([['all','All in this group'],...recipients.map(c=>[c.email,c.name+' · '+c.email])],'all')}</select></label><label>Subject<input name="subject" maxlength="200" value="${esc(template.subject)}" required></label><label>Message<textarea name="body" maxlength="5000" rows="6" required>${esc(template.body)}</textarea></label><button class="button primary" type="submit" ${recipients.length?'':'disabled'}>Send demo email</button><p class="small muted">Messages are recorded locally in the simulated sent history only.</p></form></section><section class="panel"><h2>Customer list</h2><p class="muted">${recipients.length} unique contacts · ${esc(template.label)}</p><div class="email-contact-list">${recipients.length?recipients.map(c=>`<div class="receipt-line"><span>${esc(c.name)}</span><small>${esc(c.email)}</small></div>`).join(''):'<p>No contacts yet. Generate demo orders or use the customer store to add contacts.</p>'}</div></section></div><section class="panel"><h2>Sent history (simulation)</h2>${history.length?history.map(h=>`<details class="email-history-item"><summary><strong>${esc(h.subject)}</strong> · ${esc(Commerce.EMAIL_TEMPLATES[h.segment]?.label||h.segment)} · ${h.recipients.length} recipient(s) · ${date(h.createdAt)}</summary><p>${esc(h.body)}</p><p class="small muted">${h.recipients.map(c=>esc(c.email)).join(', ')}</p></details>`).join(''):'<p class="muted">No simulated emails sent yet.</p>'}</section>`,'emails');
  }

  function overview() {
    const k = Evidence.kpis(App.state.journeys);
    return shell(heading('YOUR STORE, AT A GLANCE', 'Good decisions start with good evidence.', 'Follow demo orders from checkout to source collection and see what still needs attention.', '<a class="button primary" href="#owner/trends">Explore KPI trends ' + icon('arrow') + '</a>') + `<div class="overview-metrics">${[['Demo sales',k.orders,'Confirmed, non-cancelled checkouts','bag'],['Product net revenue',usd(k.revenue),'After discounts, excluding shipping','chart'],['Orders to prepare',App.state.orders.filter(o=>o.status==='New').length,'New orders awaiting a status update','orders'],['Missing source evidence',k.orders-k.evidence,'Orders with neither tags nor an answer','link']].map(([label,value,note,symbol])=>`<section class="kpi-card"><div class="kpi-label">${label}${icon(symbol)}</div><strong>${value}</strong><p>${note}</p></section>`).join('')}</div><section class="panel"><div class="panel-heading"><div><h2>Recent demo orders</h2><p class="muted">A customer checkout appears here immediately.</p></div><a href="#owner/orders" class="text-link">View all orders ${icon('arrow')}</a></div>${ordersTable(App.state.orders.slice(0,5))}</section><div class="owner-grid"><section class="panel"><h2>What needs attention?</h2>${[[`${k.orders-k.responses} orders need a discovery answer`,'Open an order and record the answer the customer supplied.','orders'],[`${k.digital-k.tagged} digital journeys have incomplete tags`,'Use consistent campaign links and check all three UTM fields.','capture'],['Compare business targets','Review six approved targets and the candidate for marketing budget review.','comparison']].map(([title,text,route])=>`<div class="task-row"><div><strong>${title}</strong><p>${text}</p></div><a href="#owner/${route}" class="icon-link" aria-label="Open ${route}">${icon('arrow')}</a></div>`).join('')}</section><section class="panel"><div class="panel-heading"><div><h2>Demo stock on hand</h2><p class="muted">Orders reduce stock. Cancellation restores it.</p></div><span class="tag">Illustrative stock</span></div>${bars(Commerce.PRODUCTS.map(p=>({name:p.name,value:Commerce.available(App.state,p.id)})))}</section></div>`, 'overview');
  }

  function filteredOrders() {
    const q = App.orderFilters.search.toLowerCase();
    return App.state.orders.filter(o => (App.orderFilters.status === 'All statuses' || o.status === App.orderFilters.status) && (!q || `${o.id} ${o.name} ${o.email}`.toLowerCase().includes(q)));
  }

  function orders() {
    return shell(heading('CUSTOMER ACTIVITY', 'Every order, one clear view.', 'Manage demo orders from the customer storefront. Shipping and payment are simulated.', '<button class="button outline" data-action="export-orders">' + icon('download') + ' Export order summary</button>') + `<section class="panel"><div class="filters compact"><label class="search-field">${icon('search')}<input id="order-search" type="search" aria-label="Search demo orders" placeholder="Search order or customer…" value="${esc(App.orderFilters.search)}"></label><label><span class="sr-only">Order status</span><select id="order-status-filter">${options(['All statuses',...Commerce.STATUSES],App.orderFilters.status)}</select></label><button class="text-button" data-action="reset-order-filters">Reset</button></div><div id="orders-table">${ordersTable(filteredOrders())}</div></section><p class="small muted">Order exports leave out customer contact details.</p>`, 'orders');
  }

  function orderDetail(id) {
    const o = App.state.orders.find(x => x.id === id);
    if (!o) return shell(empty('Order not found.', 'Only orders saved in this browser are available.', '<a class="button primary" href="#owner/orders">Back to orders</a>'), 'orders');
    const r = App.state.journeys.find(j => j.Journey_ID === o.journeyId),
      allowed = {
        New: ['New', 'Preparing', 'Cancelled'],
        Preparing: ['Preparing', 'Shipped', 'Cancelled'],
        Shipped: ['Shipped'],
        Cancelled: ['Cancelled']
      } [o.status];
    return shell(`<div class="breadcrumbs"><a href="#owner/orders">Orders</a><span>/</span>${o.id}</div>` + heading('DEMO ORDER', o.id, `${date(o.createdAt)} · ${o.units} items · ${o.delivery==='pickup'?'Demo pickup':'Demo shipping'}`, status(o.status)) + `<div class="owner-grid"><section class="panel"><h2>Order details</h2>${o.items.map(i=>`<div class="receipt-line"><span>${esc(i.name)} × ${i.qty}</span><strong>${usd(i.price*i.qty/100)}</strong></div>`).join('')}<div class="receipt-line"><span>Discount · ${esc(o.promoCode||'None')}</span><strong>−${usd(o.discount/100)}</strong></div><div class="receipt-line"><span>Product net revenue</span><strong>${usd(o.net/100)}</strong></div><div class="receipt-line"><span>Demo shipping</span><strong>${usd(o.shipping/100)}</strong></div><div class="receipt-total"><span>Order total</span><strong>${usd(o.total/100)}</strong></div><p class="small muted">${o.status==='Cancelled'?'Cancelled orders are excluded from sales and revenue KPIs.':'The revenue KPI excludes shipping and tax.'}</p><form id="status-form" class="inline-form" data-id="${id}"><label>Order status<select name="status">${options(allowed,o.status)}</select></label><button class="button primary" ${allowed.length===1?'disabled':''}>Update status</button></form><p class="small muted">New → Preparing → Shipped. Cancellation is available before shipping.</p></section><section class="panel"><h2>Customer & source evidence</h2><dl class="detail-list">${[['Demo customer',o.name],['Email',o.email],['Delivery',o.delivery==='pickup'?'Demo pickup':`${o.address}, ${o.city} ${o.postal}`],['Available source',Evidence.sourceChannel(r)],['Campaign platform',r.Campaign_Platform],['UTM source / medium',`${r.UTM_Source||'Missing'} / ${r.UTM_Medium||'Missing'}`],['Campaign',r.UTM_Campaign||'Missing']].map(([k,v])=>`<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><form id="owner-answer-form" data-id="${id}"><label>Customer's discovery answer<select name="answer">${options(Commerce.VALID_ANSWERS,o.answer)}</select></label><button class="button primary" ${o.status==='Cancelled'?'disabled':''}>Save answer</button></form><p class="chart-note">Record the answer the customer supplied. Attribution does not prove causation.</p><a href="#owner/analysis" class="text-link" data-action="demo-analysis">Analyze demo activity ${icon('arrow')}</a></section></div>`, 'orders');
  }

  function sourceRows() {
    return App.analysis.dataset === 'Demo' ? App.state.journeys : PROJECT_DATA[App.analysis.dataset];
  }

  function analysisRows() {
    const f = App.analysis;
    return sourceRows().filter(r => (f.channel === 'All channels' || Evidence.sourceChannel(r) === f.channel) && (!f.from || r.Session_Date >= f.from) && (!f.to || r.Session_Date <= f.to) && (!f.search || `${r.Journey_ID} ${r.Order_ID||''} ${r.Campaign_Platform} ${r.Survey_Discovery_Channel} ${r.UTM_Campaign||''}`.toLowerCase().includes(f.search.toLowerCase())));
  }

  function dataTable(rows) {
    const pages = Math.max(1, Math.ceil(rows.length / 12));
    App.analysis.page = Math.min(App.analysis.page, pages);
    const page = App.analysis.page;
    return `<div class="table-wrap"><table><thead><tr><th>Journey / order</th><th>Date</th><th>Source evidence</th><th>Platform</th><th>Tags</th><th>Discovery answer</th><th class="number">Product net</th></tr></thead><tbody>${rows.length?rows.slice((page-1)*12,page*12).map(r=>`<tr><td><span class="mono">${esc(r.Journey_ID)}</span><small>${esc(r.Order_ID||'No completed sale')}</small></td><td>${esc(r.Session_Date)}</td><td><span class="source-chip ${Evidence.evidence(r)?'':'missing'}">${esc(Evidence.sourceChannel(r))}</span></td><td>${esc(r.Campaign_Platform)}</td><td>${Evidence.marketQrTags(r)?'<span class="tag">Market QR</span>':Evidence.referralTags(r)?'<span class="tag">Referral</span>':Evidence.digital(r)?Evidence.tags(r)?'<span class="tag">Complete</span>':'<span class="tag orange">Missing</span>':'<span class="muted">Not eligible</span>'}</td><td>${esc(r.Survey_Discovery_Channel)}</td><td class="number">${usd(Number(r.Net_Revenue_USD))}</td></tr>`).join(''):'<tr><td colspan="7" class="empty-cell">No journeys match these filters.</td></tr>'}</tbody></table></div><div class="pagination"><span>${rows.length?(page-1)*12+1:0}–${Math.min(page*12,rows.length)} of ${rows.length} journeys</span><div><button data-action="data-page" data-page="${page-1}" ${page<=1?'disabled':''}>Previous</button><span>Page ${page} of ${pages}</span><button data-action="data-page" data-page="${page+1}" ${page>=pages?'disabled':''}>Next</button></div></div>`;
  }

  function guide() { return shell(Walkthrough.content(), 'guide'); }

  function trends() {
    App.trendModel = KPITrends.makeView(PROJECT_DATA, App.state.journeys, App.trends);
    return shell(TrendDashboard.render(App.trendModel, App.trends), 'trends');
  }

  function analysis() {
    const f = App.analysis,
      rows = analysisRows(),
      isDemo = f.dataset === 'Demo',
      k = Evidence.kpis(rows, isDemo),
      cs = Evidence.channels(rows, f.model),
      coverage = k.orders ? 100 * k.evidence / k.orders : 0;
    const points = isDemo ? [...new Set(rows.map(r => r.Session_Date))].sort().slice(-14).map(d => ({
      label: d.slice(5),
      value: Evidence.kpis(rows.filter(r => r.Session_Date === d)).revenue
    })) : Evidence.periods(rows, START[f.dataset]).map(p => ({
      label: 'P' + (p.period + (f.dataset === 'Dataset2' ? 20 : 0)),
      value: p.revenue
    }));
    return shell(heading('EXPLORE · EXPLAIN · DECIDE', 'Data Analysis', 'Explore records and source gaps. Open KPI Trends for six line charts and their stories.', '<button class="button primary" data-action="export-analysis">' + icon('download') + ' Export filtered data</button>') + `<div class="dataset-tabs" role="group" aria-label="Analysis dataset">${['Dataset1','Dataset2','Demo'].map(key=>`<button data-action="analysis-dataset" data-dataset="${key}" class="${f.dataset===key?'active':''}"><strong>${key==='Demo'?'Demo store':key==='Dataset1'?'Dataset 1':'Dataset 2'}</strong><span>${key==='Demo'?App.state.journeys.length+' browser journeys':key==='Dataset1'?'Baseline · 1,500 journeys':'Outcome · 1,500 journeys'}</span></button>`).join('')}</div>${isDemo ? demoGenerator() : ''}<section class="filter-panel"><div class="filters"><label>Evidence channel<select id="analysis-channel">${options(['All channels',...Evidence.CHANNELS,'Unknown'],f.channel)}</select></label><label>From<input type="date" id="analysis-from" value="${f.from}"></label><label>To<input type="date" id="analysis-to" value="${f.to}"></label><button class="button outline" data-action="reset-analysis">Reset filters</button></div><div class="filter-bottom"><span><strong>${rows.length}</strong> of ${sourceRows().length} journeys · <strong>${k.orders}</strong> completed sales</span><span>${datasetName(f.dataset)}</span></div>${f.from&&f.to&&f.from>f.to?'<p class="form-error">The start date must be on or before the end date.</p>':''}</section>${kpiCards(k, isDemo)}<div class="owner-grid analysis-charts"><section class="panel"><div class="panel-heading"><div><h2>Where does revenue appear?</h2><p class="muted">Product revenue credited by the selected rule.</p></div><select id="analysis-model" aria-label="Channel attribution rule">${options(isDemo?[['available','Available evidence']]:[['available','Available evidence'],['recorded','Design label (synthetic)'],['first','First touch (synthetic)'],['last','Last touch (synthetic)'],['linear','Linear credit (synthetic)']],f.model)}</select></div>${bars(cs.map(c=>({name:c.name,value:c.revenue,money:true,color:c.name==='Unknown'?'var(--orange)':'var(--green)'})))}<p class="chart-note">${f.model==='available'?'Complete tags take priority, then a valid answer. Otherwise the order remains Unknown.':'These models use synthetic design labels or paths. They are teaching comparisons, not recovered tracking.'} Total: ${usd(k.revenue)}.</p></section><section class="panel"><div class="panel-heading"><div><h2>How much can we explain?</h2><p class="muted">Source evidence among completed orders.</p></div></div><div class="evidence-ring-wrap"><div class="evidence-ring" style="--coverage:${coverage}%"><div><strong>${k.orders?pct(coverage):'N/A'}</strong><span>source coverage</span></div></div><div class="ring-legend"><p><i></i><span>With evidence<strong>${k.evidence} orders</strong></span></p><p><i class="orange"></i><span>Without evidence<strong>${k.orders-k.evidence} orders</strong></span></p></div></div><p class="chart-note">Tags OR a valid answer count as evidence. An order with both counts once. A promo code alone does not count.</p></section></div><section class="panel"><div class="panel-heading"><div><h2>Product net revenue over time</h2><p class="muted">${isDemo?'Up to the last 14 activity dates in this selection.':'20 reporting periods of 30–31 days. Date and channel filters apply.'}</p></div><span class="tag">After discounts</span></div>${trend(points)}<p class="chart-note">Revenue excludes shipping, tax and business costs. It is not profit.</p></section><section class="insight-section"><div class="section-heading"><h2>What should the owner do?</h2><span class="muted small">Insights from the current selection</span></div><div class="insight-cards">${[['01 / SOURCE GAPS',`${k.orders-k.evidence} orders need a source.`,'Prioritize orders with neither complete tags nor a valid answer. Source evidence helps explain a sale; it does not prove causation.'],['02 / DATA COLLECTION',`${k.digital-k.tagged} digital journeys need tags.`,k.digital?'Use consistent source, medium and campaign labels. Missing tags remain in the denominator.':'No eligible digital journeys in this selection. Open a tagged store link to test digital tracking.'],['03 / CUSTOMER ANSWERS',`${k.orders-k.responses} buyers have no valid answer.`,'Keep the question short and optional. Other and Don’t recall stay outside the numerator. More answers do not create more sales.']].map(([n,t,p])=>`<article><span>${n}</span><h3>${t}</h3><p>${p}</p></article>`).join('')}</div></section><section class="panel"><div class="panel-heading"><div><h2>Explore the underlying records</h2><p class="muted">One row per journey. Non-buyers stay visible.</p></div><form id="record-search-form" class="record-search"><input type="search" name="search" aria-label="Search analysis records" placeholder="Journey, order or campaign…" value="${esc(f.search)}"><button type="submit" aria-label="Search records">${icon('search')}</button></form></div><div id="analysis-records">${dataTable(rows)}</div></section>`, 'analysis');
  }

  function businessTargets() {
    const a = Evidence.kpis(PROJECT_DATA.Dataset1), b = Evidence.kpis(PROJECT_DATA.Dataset2);
    const share = k => k.orders ? 100 * k.evidence / k.orders : null;
    const rate = (n,d) => d ? n/d : null;
    const rows = [
      ['Orders with Source Evidence (coverage)', a.evidence+'/'+a.orders+' · '+pct(share(a)), '≥95%', b.evidence+'/'+b.orders+' · '+pct(share(b)), share(b)!==null && share(b)>=95],
      ['Digital Tracking Completeness', a.tagged+'/'+a.digital+' · '+pct(a.tracking), '≥90%', b.tagged+'/'+b.digital+' · '+pct(b.tracking), b.tracking!==null && b.tracking>=90],
      ['Discovery Response Coverage', a.responses+'/'+a.orders+' · '+pct(a.coverage), '≥75%', b.responses+'/'+b.orders+' · '+pct(b.coverage), b.coverage!==null && b.coverage>=75],
      ['Promo Code Conversion Rate (proxy)', a.promo+'/'+a.digital+' · '+pct(a.promoRate), '≥2 per 858 digital journeys', b.promo+'/'+b.digital+' · '+pct(b.promoRate), rate(b.promo,b.digital)!==null && rate(b.promo,b.digital)>=2/858],
      ['Net Revenue', usd(a.revenue), '≥'+usd(1663.08)+' (+20%)', usd(b.revenue), b.revenue>=1663.08],
      ['Completed Sales', integer(a.orders), '≥40 (+25%)', integer(b.orders), b.orders>=40]
    ];
    const met = rows.filter(r=>r[4]).length;
    const channels = Evidence.channels(PROJECT_DATA.Dataset1, 'available');
    const paid = channels.find(c=>c.name==='Paid Social'), influencer = channels.find(c=>c.name==='Influencer');
    return `<section class="panel" id="business-targets"><div class="panel-heading"><div><div class="eyebrow">PROJECT CHARTER · BUSINESS SUCCESS</div><h2>Business Targets</h2><p>Full fixed scenarios only · independent of demo orders or dashboard filters.</p></div><span class="tag">${met} of 6 targets met</span></div><div class="table-wrap"><table class="comparison-table"><thead><tr><th scope="col">Measure</th><th scope="col">Dataset 1</th><th scope="col">Target</th><th scope="col">Dataset 2</th><th scope="col">Result</th></tr></thead><tbody>${rows.map(r=>`<tr><th scope="row">${esc(r[0])}</th><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td class="after">${esc(r[3])}</td><td><span class="tag ${r[4]?'':'orange'}">${r[4]?'Met':'Not met'}</span></td></tr>`).join('')}</tbody></table></div><p class="chart-note">Promo conversion is a proxy; the exact threshold is 2/858, not the rounded display of 0.23%. Tracking completeness applies only to eligible digital journeys. Revenue and sales gains are assumptions, not causal effects.</p><div class="insight-cards"><article><span>01 / SOURCE EVIDENCE</span><h3>Close the remaining source gap</h3><p>${Math.max(0,Math.ceil(.95*b.orders)-b.evidence)} more sourced order(s) needed at the simulated order count.</p></article><article><span>02 / DISCOVERY</span><h3>Collect more valid answers</h3><p>${Math.max(0,Math.ceil(.75*b.orders)-b.responses)} more valid discovery answer(s) needed at the simulated order count.</p></article><article><span>03 / BUDGET REVIEW</span><h3>Investigate Paid Social</h3><p>Baseline Paid Social: ${usd(paid.revenue)} from ${integer(paid.orders)} orders; Influencer: ${usd(influencer.revenue)} from ${integer(influencer.orders)}. Compare all four channels and Unknown in Data Analysis.</p></article></div><p>Review actual channel spending, margins and offer exposure in a pilot before reducing a budget. The datasets do not measure ROI or spend coverage.</p><a class="text-link" href="#owner/analysis">Explore channel evidence ${icon('arrow')}</a></section>`;
  }

  function comparison() {
    const a = Evidence.kpis(PROJECT_DATA.Dataset1),
      b = Evidence.kpis(PROJECT_DATA.Dataset2),
      rows = [
        ['Orders with Source Evidence', integer(a.evidence), integer(b.evidence), '+19 orders'],
        ['Digital Tracking Completeness', pct(a.tracking), pct(b.tracking), '+' + (b.tracking - a.tracking).toFixed(2) + ' pp'],
        ['Discovery Response Coverage', pct(a.coverage), pct(b.coverage), '+' + (b.coverage - a.coverage).toFixed(2) + ' pp'],
        ['Promo Code Conversion Rate', pct(a.promoRate), pct(b.promoRate), '+' + (b.promoRate - a.promoRate).toFixed(2) + ' pp'],
        ['Net Revenue', usd(a.revenue), usd(b.revenue), '+' + usd(b.revenue - a.revenue)],
        ['Completed Sales', integer(a.orders), integer(b.orders), '+9 orders']
      ];
    return shell(heading('FIXED PROJECT SCENARIOS', 'Better tracking. A clearer picture.', 'Compare the baseline with the simulated outcome using the same six KPI rules.', `<button class="button outline" data-action="export-comparison">${icon('download')} Export comparison</button>`) + `<div class="scope-note">${icon('info')}<span>Both datasets are synthetic. The comparison shows an assumed scenario, not measured business growth caused by this app.</span></div><section class="panel"><div class="panel-heading"><div><h2>The six project KPIs</h2><p class="muted">1,500 journeys in each dataset · 858 eligible digital journeys in each</p></div><a class="text-link" href="data/Team3_Dataset_Comparison.xlsx" download>Download workbook ${icon('download')}</a></div><div class="table-wrap"><table class="comparison-table"><thead><tr><th>Metric</th><th>Dataset 1<br><small>Baseline</small></th><th>Dataset 2<br><small>Simulated outcome</small></th><th>Change</th></tr></thead><tbody>${rows.map(r=>`<tr><th>${r[0]}</th><td>${r[1]}</td><td class="after">${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table></div><p class="chart-note">pp = percentage points. Percentages and changes are calculated before rounding. The promo KPI is a proxy: digital orders with a code divided by eligible digital journeys.</p></section>${businessTargets()}<div class="owner-grid"><section class="panel"><div class="eyebrow">TRACKING IMPROVEMENT</div><h2>Fewer sales without a source</h2>${bars([{name:'Dataset 1 · orders without evidence',value:a.orders-a.evidence,color:'var(--orange)'},{name:'Dataset 2 · orders without evidence',value:b.orders-b.evidence}],13)}<p>Source coverage increases from <strong>${pct(100*a.evidence/a.orders)}</strong> to <strong>${pct(100*b.evidence/b.orders)}</strong>. The owner can explain more orders, but three still need evidence.</p><p class="chart-note">Complete tags or a valid discovery answer count. A promo code alone is not source evidence.</p></section><section class="panel"><div class="eyebrow">REVENUE BRIDGE</div><h2>What makes up the sales gap?</h2><div class="receipt-line"><span>Dataset 1 net revenue</span><strong>${usd(a.revenue)}</strong></div><div class="receipt-line"><span>Nine additional orders · gross</span><strong>+${usd(447.10)}</strong></div><div class="receipt-line"><span>Discounts on those orders</span><strong>−${usd(21.18)}</strong></div><div class="receipt-total"><span>Dataset 2 net revenue</span><strong>${usd(b.revenue)}</strong></div><p class="chart-note">Net revenue is 30.73% higher and completed sales are 28.13% higher in the scenario. Nine assumed orders explain the gap; better tracking alone does not create sales.</p></section></div><section class="panel"><div class="panel-heading"><div><h2>What still needs work?</h2><p class="muted">The simulated outcome does not meet every project target.</p></div><span class="tag orange">Room to improve</span></div><div class="insight-cards"><article><span>SOURCE COVERAGE TARGET · 95%</span><h3>38 of 41 orders have evidence.</h3><p>At this order count, 39 orders need evidence to reach at least 95%. One more valid source is needed.</p></article><article><span>DISCOVERY ANSWER TARGET · 75%</span><h3>29 of 41 buyers gave a valid answer.</h3><p>At this order count, 31 valid answers are needed to reach at least 75%. Keep the question short and optional.</p></article><article><span>NEXT STEP · REAL VALIDATION</span><h3>Test the process with real users.</h3><p>Check usability, tag quality and response rates. Measure real results before claiming a business improvement.</p></article></div></section>`, 'comparison');
  }

  function capture() {
    const codes = Commerce.promoReport(App.state);
    const marketQR = `<section class="panel"><div class="eyebrow">03 / FARMERS MARKET</div><h2>Farmers Market QR code</h2><p class="muted">Create a scannable code for your market booth. Visits and orders from this link are attributed to Farmers Market. Customers automatically receive MARKET10.</p><form id="market-qr-form" class="inline-form"><label>Campaign name<input name="campaign" value="farmers_market" required maxlength="80" pattern="[A-Za-z0-9_-]+"></label><button class="button primary" type="submit">Generate QR code</button></form><div id="market-qr-result" aria-live="polite"></div><p class="chart-note">Use the same browser to see demo activity in the owner dashboard. A scan on another device is stored on that device.</p></section>`;
    const codeForm = `<section class="panel">
      <div class="eyebrow">02 / PROMO CODES</div>
      <h2>Create a promo code</h2>
      <p class="muted">Choose a discount and the channel where you plan to share the code.</p>
      <form id="create-code-form">
        <label>Promo code<input name="code" placeholder="SUMMER15" maxlength="30" required></label>
        <div class="form-row">
          <label>Discount (%)<input name="percent" type="number" min="1" max="100" step="1" value="10" required></label>
          <label>Promotion channel<select name="channel">${options(Object.values(Commerce.CODES), 'Paid Social')}</select></label>
        </div>
        <p id="create-code-error" class="form-error" role="alert"></p>
        <button class="button primary">Create code</button>
      </form>
    </section>`;
    const report = `<section class="panel">
      <h2>Promo code tracking</h2>
      <p class="muted">Each use is a demo order placed with the code in this browser. Cancelled orders are excluded.</p>
      <div class="table-wrap"><table>
        <thead><tr><th>Code</th><th>Promotion channel</th><th>Discount</th><th>Uses</th><th>Discount given</th><th>Net product sales</th></tr></thead>
        <tbody>${codes.map(c => `<tr><th scope="row">${esc(c.code)}</th><td>${esc(c.channel)}</td><td>${c.percent}%</td><td>${c.uses}</td><td>${usd(c.discount / 100)}</td><td>${usd(c.net / 100)}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="chart-note">Net product sales exclude shipping. A code shows which offer was used. Campaign tags and discovery answers supply source evidence.</p>
    </section>`;
    return shell(heading('PUT THE SOLUTION INTO PRACTICE', 'Collect evidence at the right moment.', 'Build a campaign link, generate a market QR code, and track promo codes.') + `<div class="owner-grid"><section class="panel"><div class="eyebrow">01 / CAMPAIGN LINK</div><h2>Give a customer visit a source</h2><p class="muted">Build a tagged link, open the store, and place a demo order. The source travels from the visit into owner analysis, and the matching 10% discount is applied automatically.</p><form id="campaign-form"><label>Platform<select name="source">${options([['instagram','Instagram'],['facebook','Facebook'],['tiktok','TikTok'],['friend_referral','Friend Referral / Word of Mouth']],'instagram')}</select></label><label>Medium<select name="medium">${options([['paid_social','Paid social'],['influencer','Influencer'],['referral','Referral']],'paid_social')}</select></label><label>Campaign name<input name="campaign" value="winter_sauce" required maxlength="80" pattern="[A-Za-z0-9_-]+"><small>Use letters, numbers, underscores or hyphens.</small></label><button class="button primary">Build customer link ${icon('arrow')}</button></form><div id="campaign-result" aria-live="polite"></div><p class="chart-note">Friend referral links count as Word of Mouth evidence in the demo, not as eligible social-platform journeys.</p><p class="chart-note">This is a demo link builder. It does not publish ads or send messages.</p></section>${codeForm}</div>${marketQR}${report}<section class="panel"><h2>Working with a customer order?</h2><p>Use the Orders tab to view a demo order, update its status or record the customer's answer. Those changes appear in the Demo store analysis.</p><a href="#owner/orders" class="text-link">Open demo orders ${icon('arrow')}</a></section>`, 'capture');
  }

  function methods() {
    const definitions = [
      ['Orders with Source Evidence', 'Count of unique completed orders with complete digital tags OR a valid discovery answer. Both signals still count as one order. A promo code alone does not count. In the demo, complete friend referral tags and Farmers Market QR tags also count as source evidence; neither is included in the social-platform tracking KPI.'],
      ['Digital Tracking Completeness', 'Tagged eligible digital journeys ÷ all eligible digital journeys × 100. Eligible platforms are Instagram, Facebook and TikTok. A complete tag has a source matching the platform, a paid_social or influencer medium, and a campaign name.'],
      ['Discovery Response Coverage', 'Completed orders with a valid discovery answer ÷ all completed orders × 100. Valid answers are Paid Social, Influencer, Farmers Market and Word of Mouth. Other, Don’t recall and No response do not count.'],
      ['Promo Code Conversion Rate', 'Digital completed orders with a discount code ÷ eligible digital journeys × 100. This is a proxy because the fixed data do not contain a separate count of journeys exposed to a code.'],
      ['Net Revenue', 'Sum of product gross revenue minus order discounts for unique completed orders. Shipping, tax and business costs are excluded. This is revenue, not profit.'],
      ['Completed Sales', 'Count of unique completed order IDs. In the browser demo, an accepted checkout is a sale until it is cancelled. New and Preparing orders count; cancelled orders do not.']
    ];
    return shell(heading('A CLEAR VIEW UNDER THE HOOD', 'Data, rules and limits.', 'Understand what is measured, how it is calculated and what this prototype demonstrates.') + `<section class="panel"><h2>Where the data comes from</h2><div class="insight-cards"><article><span>FIXED SCENARIOS</span><h3>Dataset 1 & Dataset 2</h3><p>Two read-only synthetic CSV datasets, with 1,500 journeys and 30 fields each. They feed the report comparison. Store actions never edit them.</p></article><article><span>BROWSER ACTIVITY</span><h3>Demo store</h3><p>Customer visits, cart actions and orders run in this browser. Completed checkouts and answers flow into owner analysis. They are stored locally.</p></article></div></section><section class="panel"><h2>The six KPI definitions</h2><p class="muted">Ratios use pooled counts from the selected records. A zero denominator displays N/A.</p><div class="definitions">${definitions.map(([t,d])=>`<details><summary>${t}</summary><p>${d}</p></details>`).join('')}</div></section><div class="owner-grid"><section class="panel"><h2>How the application works</h2><ol class="method-list"><li><strong>Customer view:</strong> search products, use a cart, apply one code and place a demo order.</li><li><strong>Commerce rules:</strong> JavaScript checks quantities and stock, calculates amounts in cents, and connects each order to one journey.</li><li><strong>Data analysis:</strong> the same KPI functions read fixed data or demo journeys.</li><li><strong>Browser storage:</strong> cart, demo orders and promo codes persist in this browser. Another device has separate data.</li><li><strong>Offline checks:</strong> Node tests check rules. Python checks fixed records, file hashes and the scenario revenue bridge.</li></ol><p class="chart-note">This static prototype has no server API, login, shared database or payment service. The owner switch is a demonstration control, not an access restriction. No email or shipment is sent. Use sample details.</p></section><section class="panel"><h2>Scenario assumptions</h2><p>Dataset 1 models incomplete tracking. Dataset 2 models improved collection and nine additional orders. Both are planned synthetic scenarios, not observed client records.</p><ul class="method-list"><li>The baseline uses about 60% digital tag completeness and about 40% valid discovery answers.</li><li>The scenario generator uses the paired synthetic records and seed <strong>20261125</strong>. Numeric distributions are simulation assumptions.</li><li>The periods are separate 607-day windows, shown in KPI Trends as ten reporting periods by default.</li><li>Channel design labels and touchpoint paths are available for teaching comparisons. They are not recovered source evidence.</li></ul><p class="chart-note">Better tracking makes the source of sales clearer. It does not establish that tracking caused the assumed revenue increase.</p></section></div><section class="panel"><div class="panel-heading"><div><h2>Download and inspect</h2><p class="muted">All files describe synthetic coursework data.</p></div></div><div class="download-grid"><a href="data/Dataset1.csv" download>${icon('download')} Dataset 1 CSV</a><a href="data/Dataset2.csv" download>${icon('download')} Dataset 2 CSV</a><a href="data/Team3_Dataset_Comparison.xlsx" download>${icon('download')} Comparison workbook</a><a href="data/Scenario_Reproduction.zip" download>${icon('download')} Scenario reproduction files</a></div></section><section class="panel"><h2>Research and authorship</h2><p>The measurement approach uses campaign tags and a short customer discovery question. See <a href="https://support.google.com/analytics/answer/11242870" target="_blank" rel="noopener">Google's URL campaign guidance</a> and <a href="https://www.pewresearch.org/writing-survey-questions/" target="_blank" rel="noopener">Pew Research Center's survey question guidance</a>. The specific scenario percentages are assumptions, not figures taken from those sources.</p><p class="small muted">This is an AI-assisted implementation. The team should review the source code, verify the calculations and explain the choices in its own words. Source files and a code walkthrough are included in the project download.</p></section><section class="panel reset-panel"><div><h2>Start a fresh store demonstration</h2><p class="muted">Clear this browser's cart, visits and demo orders. Your promo codes stay available.</p></div><button class="button outline" data-action="reset-store">Reset demo store</button></section>`, 'methods');
  }
  return {
    emails,
    shell,
    overview,
    orders,
    orderDetail,
    analysis,
    trends,
    guide,
    comparison,
    capture,
    methods,
    filteredOrders,
    ordersTable,
    analysisRows,
    dataTable,
    datasetName
  };
})();
