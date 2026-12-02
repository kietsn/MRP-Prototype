/* Shared display helpers: all user-supplied text is escaped before rendering. */
const UI = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  } [c]));
  const usd = v => new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(v);
  const integer = v => new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2
  }).format(v);
  const pct = v => v === null || !Number.isFinite(v) ? 'N/A' : v.toFixed(2) + '%';
  const date = v => new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(v));
  const paths = {
    bag: '<path d="M5 7h14l1 14H4L5 7Zm3 1V6a4 4 0 0 1 8 0v2"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    chart: '<path d="M4 3v17h17M8 15v-4m5 4V6m5 9V9"/>',
    orders: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6"/>',
    compare: '<path d="M4 7h15l-4-4m4 14H4l4 4M19 7l-4 4M4 17l4-4"/>',
    link: '<path d="m9 15 6-6m-5-3 2-2a5 5 0 0 1 7 7l-2 2m-3 5-2 2a5 5 0 0 1-7-7l2-2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-11v1"/>',
    check: '<path d="m5 12 4 4L19 6"/>',
    search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4"/>',
    truck: '<path d="M3 6h11v12H3V6Zm11 5h4l3 4v3h-7"/><circle cx="7" cy="19" r="2"/><circle cx="17" cy="19" r="2"/>',
    flame: '<path d="M12 3c2 5 6 5 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 0 3 2 4 2 4s2-4 1-8Z"/>'
  };
  const icon = n => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[n]||paths.arrow}</svg>`;
  const options = (values, s) => values.map(v => {
    const [value, label] = Array.isArray(v) ? v : [v, v];
    return `<option value="${esc(value)}" ${String(value)===String(s)?'selected':''}>${esc(label)}</option>`;
  }).join('');
  const heat = n => `<span class="heat" aria-label="Heat level ${n} of 5">${Array.from({length:5},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}<span>${['','Mild','Medium','Hot','Very hot','Extra hot'][n]}</span></span>`;

  function bottle(p, small = false) {
    if (p.id === 'flight' && !small) return `<div class="bottle-set" aria-label="Three-bottle flavor flight">${['jalapeno','original','mango'].map(id=>bottle(Commerce.product(id),true)).join('')}</div>`;
    const names = p.name.split(' ');
    return `<svg class="bottle" viewBox="0 0 220 370" role="img" aria-label="Illustration of ${esc(p.name)} hot sauce"><ellipse cx="110" cy="352" rx="60" ry="9" fill="#1e332b" opacity=".12"/><path d="M83 62h54v55c0 22 35 33 35 64v144c0 15-10 22-25 22H73c-15 0-25-7-25-22V181c0-31 35-42 35-64V62Z" fill="${p.color}"/><path d="M66 181c0-26 30-44 30-66V75" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="10" stroke-linecap="round"/><rect x="78" y="29" width="64" height="47" rx="6" fill="#202e28"/><path d="M85 36v30m10-30v30m10-30v30m10-30v30m10-30v30m10-30v30" stroke="#596359" stroke-width="2"/><rect x="47" y="191" width="126" height="128" rx="2" fill="#fff7e7"/><path d="M48 197h124M48 312h124" stroke="${p.color}" stroke-width="2"/><text x="110" y="221" text-anchor="middle" fill="#233d35" font-family="Georgia,serif" font-size="21" font-weight="bold">Holy</text><text x="110" y="246" text-anchor="middle" fill="#233d35" font-family="Georgia,serif" font-size="23" font-weight="bold">Fuego</text><text x="110" y="263" text-anchor="middle" fill="#6b6c57" font-family="Arial,sans-serif" font-size="6" letter-spacing="1">GOOD SAUCE. GOOD TIMES.</text><text x="110" y="284" text-anchor="middle" fill="${p.color}" font-family="Arial,sans-serif" font-size="10" font-weight="bold">${esc(names[0].toUpperCase())}</text><text x="110" y="298" text-anchor="middle" fill="${p.color}" font-family="Arial,sans-serif" font-size="10" font-weight="bold">${esc(names.slice(1).join(' ').toUpperCase())}</text></svg>`;
  }
  const empty = (title, body, action = '') => `<div class="empty-state"><div class="empty-icon">${icon('bag')}</div><h2>${title}</h2><p>${body}</p>${action}</div>`;
  const status = v => `<span class="status ${v.toLowerCase()}">${esc(v)}</span>`;

  function kpiCards(k, isDemo = false) {
    return `<div class="kpi-grid">${[
 ['Orders with Source Evidence',integer(k.evidence),`${k.evidence} of ${k.orders} completed orders`,'link'],['Digital Tracking Completeness',pct(k.tracking),`${k.tagged} tagged / ${k.digital} eligible journeys`,'chart'],['Discovery Response Coverage',pct(k.coverage),`${k.responses} valid answers / ${k.orders} orders`,'orders'],['Promo Code Conversion Rate',pct(k.promoRate),isDemo ? `Demo proxy · ${k.allPromo} code orders / ${k.journeys} store journeys` : `Proxy · ${k.promo} digital code orders / ${k.digital} journeys`,'compare'],['Net Revenue',usd(k.revenue),'Product revenue after discounts · before costs','bag'],['Completed Sales',integer(k.orders),'Unique completed orders','check']
 ].map(([name,value,detail,symbol])=>`<section class="kpi-card"><div class="kpi-label">${name}${icon(symbol)}</div><strong>${value}</strong><p>${detail}</p></section>`).join('')}</div>`;
  }

  function bars(rows, max) {
    const cap = max || Math.max(...rows.map(r => r.value), 1);
    return `<div class="bars">${rows.map(r=>`<div class="bar-row"><div><span>${esc(r.name)}</span><strong>${r.money?usd(r.value):integer(r.value)}</strong></div><div class="bar-track"><span style="width:${Math.max(0,Math.min(100,r.value/cap*100))}%;background:${r.color||'var(--green)'}"></span></div></div>`).join('')}</div>`;
  }

  function trend(points) {
    const max = Math.max(...points.map(p => p.value), 1);
    return points.length ? `<div class="trend" role="img" aria-label="Revenue by reporting period">${points.map(p=>`<div class="trend-column" title="${esc(p.label)}: ${usd(p.value)}"><span class="trend-amount">${usd(p.value)}</span><div style="height:${Math.max(p.value?3:0,p.value/max*130)}px"></div><span>${esc(p.label)}</span></div>`).join('')}</div>` : '<p class="muted">No activity in this selection yet.</p>';
  }
  return {
    esc,
    usd,
    integer,
    pct,
    date,
    icon,
    options,
    heat,
    bottle,
    empty,
    status,
    kpiCards,
    bars,
    trend
  };
})();
