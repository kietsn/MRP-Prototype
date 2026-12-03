/**
 * KPI and evidence rules for the Holy Fuego prototype.
 * Runs in the browser and in Node.js tests. No server or database is required.
 * See docs/CODE_WALKTHROUGH.md for the formulas and counting rules.
 * AI-assisted implementation; the team should review and explain these rules.
 */
(function(root) {
  'use strict';
  // Only these four case channels count as valid discovery answers.
  const CHANNELS = ['Paid Social', 'Influencer', 'Farmers Market', 'Word of Mouth'];
  const PLATFORMS = ['instagram', 'facebook', 'tiktok'];
  const CODES = {
    SOCIAL10: 'Paid Social',
    CREATOR10: 'Influencer',
    MARKET10: 'Farmers Market',
    FRIEND10: 'Word of Mouth'
  };
  const norm = v => String(v ?? '').trim().toLowerCase();
  const bought = r => Number(r.Converted) === 1;
  const digital = r => PLATFORMS.includes(norm(r.Campaign_Platform));
  // A complete digital tag needs a matching platform, medium and campaign.
  const tags = r => digital(r) && norm(r.UTM_Source) === norm(r.Campaign_Platform) && ['paid_social', 'influencer'].includes(norm(r.UTM_Medium)) && norm(r.UTM_Campaign) !== '';
  const response = r => CHANNELS.some(c => norm(c) === norm(r.Survey_Discovery_Channel));
  // OR avoids counting an order twice when it has both kinds of evidence.
  const referralTags = r => norm(r.Campaign_Platform) === 'friend_referral' && norm(r.UTM_Source) === 'friend_referral' && norm(r.UTM_Medium) === 'referral' && norm(r.UTM_Campaign) !== '';
  const marketQrTags = r => norm(r.Campaign_Platform) === 'farmers_market_qr' && norm(r.UTM_Source) === 'farmers_market' && norm(r.UTM_Medium) === 'qr' && norm(r.UTM_Campaign) !== '';
  const evidence = r => tags(r) || referralTags(r) || marketQrTags(r) || response(r);
  const cents = x => Math.round(Number(x || 0) * 100);
  const pct = (n, d) => d ? 100 * n / d : null;

  // Calculate the six KPIs from the selected rows, using unique IDs.
  function kpis(rows, demo = false) {
    const journeys = [...new Map(rows.map(r => [r.Journey_ID, r])).values()];
    const orders = [...new Map(journeys.filter(bought).map(r => [r.Order_ID, r])).values()];
    const d = journeys.filter(digital),
      e = orders.filter(evidence).length,
      v = orders.filter(response).length,
      c = d.filter(tags).length;
    const promo = orders.filter(r => digital(r) && norm(r.Discount_Code_Used) === 'yes').length;
    const allPromo = orders.filter(r => norm(r.Discount_Code_Used) === 'yes').length;
    return {
      journeys: journeys.length,
      orders: orders.length,
      digital: d.length,
      tagged: c,
      evidence: e,
      responses: v,
      promo,
      allPromo,
      revenue: orders.reduce((s, r) => s + cents(r.Net_Revenue_USD), 0) / 100,
      tracking: pct(c, d.length),
      coverage: pct(v, orders.length),
      // Demo visits can redeem codes without social campaign tags. Fixed scenarios retain the digital proxy.
      promoRate: demo ? pct(allPromo, journeys.length) : pct(promo, d.length)
    };
  }

  // Divide the 607 simulated days into twenty consecutive 30–31 day periods.
  function periodOf(row, start) {
    const day = Math.round((Date.parse(row.Session_Date) - Date.parse(start)) / 86400000);
    for (let i = 0; i < 20; i++)
      if (day >= Math.ceil(i * 607 / 20) && day < Math.ceil((i + 1) * 607 / 20)) return i + 1;
    return null;
  }
  // Display priority: complete digital tag, then survey answer, then Unknown.
  const sourceChannel = r => tags(r) ? (norm(r.UTM_Medium) === 'influencer' ? 'Influencer' : 'Paid Social') : referralTags(r) ? 'Word of Mouth' : marketQrTags(r) ? 'Farmers Market' : response(r) ? CHANNELS.find(c => norm(c) === norm(r.Survey_Discovery_Channel)) : 'Unknown';

  function filter(rows, {
    channel = 'All channels',
    period = 'All periods',
    start
  }) {
    return rows.filter(r => (channel === 'All channels' || sourceChannel(r) === channel) && (period === 'All periods' || periodOf(r, start) === Number(period)));
  }

  function periods(rows, start) {
    return Array.from({
      length: 20
    }, (_, i) => ({
      period: i + 1,
      ...kpis(rows.filter(r => periodOf(r, start) === i + 1))
    }));
  }

  // Allocate revenue to channels. Synthetic path models are teaching views.
  function channels(rows, model = 'available') {
    const out = Object.fromEntries([...CHANNELS, 'Unknown'].map(c => [c, {
      orders: 0,
      revenue: 0
    }]));
    for (const r of rows.filter(bought)) {
      let path = String(r.Touchpoint_Path || '').split('>').map(x => x.trim()).filter(Boolean);
      if (!path.length || path.some(x => !CHANNELS.includes(x))) path = ['Unknown'];
      let parts = model === 'available' ? [sourceChannel(r)] : model === 'recorded' ? [CHANNELS.includes(r.Marketing_Channel) ? r.Marketing_Channel : 'Unknown'] : model === 'first' ? [path[0]] : model === 'last' ? [path[path.length - 1]] : path;
      const total = cents(r.Net_Revenue_USD),
        base = Math.floor(total / parts.length),
        rem = total - base * parts.length;
      parts.forEach((p, i) => {
        out[p].orders += 1 / parts.length;
        out[p].revenue += base + (i < rem ? 1 : 0)
      });
    }
    return Object.entries(out).map(([name, v]) => ({
      name,
      orders: v.orders,
      revenue: v.revenue / 100
    }));
  }

  // Errors are broken record rules; warnings are expected evidence gaps.
  function validate(rows) {
    const errors = [],
      warn = [];
    const js = new Set(),
      os = new Set();
    for (const r of rows) {
      if (!r.Journey_ID || js.has(r.Journey_ID)) errors.push('Duplicate or missing journey ID');
      js.add(r.Journey_ID);
      if (bought(r)) {
        if (!r.Order_ID || os.has(r.Order_ID)) errors.push('Duplicate or missing order ID');
        os.add(r.Order_ID)
      } else if (r.Order_ID || cents(r.Net_Revenue_USD) || cents(r.Gross_Revenue_USD) || cents(r.Discount_USD)) errors.push('Non-purchase has order or revenue');
      for (const k of ['Gross_Revenue_USD', 'Discount_USD', 'Net_Revenue_USD'])
        if (!Number.isFinite(Number(r[k])) || Number(r[k]) < 0) errors.push('Invalid money');
      if (cents(r.Gross_Revenue_USD) - cents(r.Discount_USD) !== cents(r.Net_Revenue_USD)) errors.push('Revenue does not reconcile');
      if (digital(r) && !tags(r)) warn.push({
        id: r.Journey_ID,
        type: 'Digital tags need review'
      });
      if (bought(r) && !evidence(r)) warn.push({
        id: r.Journey_ID,
        type: 'Order has no source evidence'
      });
    }
    return {
      errors,
      warnings: warn
    };
  }

  // Quote every field so commas and quotation marks remain valid CSV.
  function csv(rows) {
    if (!rows.length) return '';
    const keys = [...new Set(rows.flatMap(Object.keys))];
    const q = v => '"' + String(v ?? '').replaceAll('"', '""') + '"';
    return '\uFEFF' + [keys.map(q).join(','), ...rows.map(r => keys.map(k => q(r[k])).join(','))].join('\r\n');
  }
  const api = {
    sourceChannel,
    CHANNELS,
    CODES,
    norm,
    bought,
    digital,
    tags,
    referralTags,
    marketQrTags,
    response,
    evidence,
    kpis,
    periodOf,
    filter,
    periods,
    channels,
    validate,
    csv
  };
  if (typeof module === 'object') module.exports = api;
  else root.Evidence = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
