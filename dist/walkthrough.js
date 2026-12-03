/* A short, user-controlled tour. It never places orders or edits evidence for the user. */
const Walkthrough = (() => {
  const steps = [
    {view: 'Customer', title: 'Find a sauce', seconds: 30, route: 'shop',
      do: 'Try a search or heat filter. Open a product and add one bottle. Point out the newsletter signup below the store.',
      see: 'The product list responds to your choices. The product page shows price, ingredients, quantity and stock.',
      say: '“The customer can find a product by flavour, heat or price.”',
      features: 'Search · categories · heat · sorting · product details · brand story · newsletter signup', links: [['shop','Customer store'],['story','Brand story']]},
    {view: 'Customer', title: 'Check the cart', seconds: 25, route: 'cart',
      do: 'Change the quantity and check the automatically applied SOCIAL10 discount. You can remove or replace it. Point out Save your cart for later.',
      see: 'The tagged link applies the matching discount. A customer can save their email for a cart reminder. Shipping is shown separately.',
      say: '“The cart checks quantities and shows the cost clearly.”',
      features: 'Quantity changes · remove items · automatic and manual discounts · cart reminder opt-in · order totals', links: [['cart','Cart']]},
    {view: 'Customer', title: 'Place a demo order', seconds: 40, route: 'checkout',
      do: 'Select Use sample details. Try shipping or pickup, review the sample card details, then Place demo order. Choose a discovery answer and save it.',
      see: 'An order confirmation appears. You can download a receipt and find the order under Your orders.',
      say: '“The order keeps its campaign tags. The customer’s answer gives us another source signal.”',
      features: 'Sample checkout · shipping/pickup · confirmation · discovery answer · receipt · order history', links: [['checkout','Checkout'],['my-orders','Your orders']]},
    {view: 'Owner', title: 'Follow the order', seconds: 30, route: 'owner/overview',
      do: 'Check sales, source gaps and stock in Overview. Open Orders, select the new order and review its source or change its status to Preparing.',
      see: 'The owner sees the same order and its campaign fields. The status flow is New → Preparing → Shipped.',
      say: '“The customer and owner views share the demo order in this browser.”',
      features: 'Overview · stock · order search/filter · order details · status · answer capture · export · cancellation before shipping', links: [['owner/overview','Overview'],['owner/orders','Orders']]},
    {view: 'Owner', title: 'Read the six KPI stories', seconds: 55, route: 'owner/trends',
      do: 'Scan all six line charts. Move one period slider, then read What changed? and What should the owner do? Try a wider period or a channel filter.',
      see: 'Each chart shows exact dates and values. You can compare the scenarios, view one scenario or choose Demo store. Export chart data downloads the period values.',
      say: '“The charts show where a KPI rose or fell, and what the owner should check next.”',
      features: 'Six line charts · scenarios · period slider · channel filter · stories · formulas · exact-value table · CSV export', links: [['owner/trends','KPI Trends']]},
    {view: 'Owner', title: 'Check the records behind the story', seconds: 35, route: 'owner/analysis',
      do: 'Select Demo Store, generate 41 sample orders and inspect the six KPI cards. Show the date/channel filters and Clear demo orders without clicking it. Your manual order stays in the generated batch view.',
      see: 'The sample orders and supporting visits update the KPIs, charts and record table. The generator replaces the previous sample batch; Clear demo orders clears demo activity. Fixed datasets stay unchanged.',
      say: '“We can trace the dashboard numbers back to individual journeys.”',
      features: 'Generate 1–100 sample orders · clear demo activity · dataset/date/channel filters · record search · source coverage · channel revenue · attribution models · CSV export', links: [['owner/analysis','Data Analysis']]},
    {view: 'Owner', title: 'Compare the two scenarios', seconds: 25, route: 'owner/comparison',
      do: 'Compare the six KPIs, then look at missing source evidence, the revenue bridge and targets that still need work.',
      see: 'The scenarios contain 32 versus 41 sales and $1,385.90 versus $1,811.82 in net revenue. The comparison and workbook can be downloaded.',
      say: '“This is a synthetic before-and-after scenario. It shows possible improvements, not measured business growth.”',
      features: 'Six-KPI comparison · source gaps · revenue bridge · remaining targets · comparison CSV/workbook', links: [['owner/comparison','Before & after']]},
    {view: 'Owner', title: 'See how evidence is collected', seconds: 30, route: 'owner/capture',
      do: 'Build a tagged campaign link and check the matching automatic discount. Generate a Farmers Market QR code and point out Download QR. Check the promo code tracking table.',
      see: 'Paid Social gets SOCIAL10, Influencer gets CREATOR10, Friend Referral gets FRIEND10, and Farmers Market QR gets MARKET10. Each offers 10% off. The promo table records redemptions.',
      say: '“The prototype shows how we collect evidence, check it and use it to support a decision.”',
      features: 'Campaign links · automatic discounts · Farmers Market QR generation/download · promo code creation · redemption tracking · data rules · downloads · demo reset', links: [['owner/capture','Evidence tools'],['owner/methods','Data & methods']]},
    {view: 'Owner', title: 'Follow up with customers', seconds: 30, route: 'owner/emails',
      do: 'Open Email follow-ups. Choose Purchased, Added to cart, or Newsletter subscribers. Select a recipient, review the subject and message, then send a demo email.',
      see: 'The selected customers appear in the recipient list, and the message is saved in Sent history. No real email is sent.',
      say: '“The owner can follow up with buyers, remind customers about their carts, and share offers with subscribers.”',
      features: 'Customer groups · individual or group recipients · message templates · editable subject and body · simulated send history', links: [['owner/emails','Email follow-ups']]}
  ];
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  const startAt = i => steps.slice(0, i).reduce((sum, s) => sum + s.seconds, 0);
  const quickRoute = [0, 1, 2, 5, 7, 8];

  function content() {
    const {icon, esc} = UI;
    return `<div class="guide-page"><div class="guide-heading"><span class="eyebrow">CUSTOMER → OWNER → BETTER DECISIONS</span><h1>The demo in 5 minutes.</h1><p>Follow one customer order into the owner’s workspace. See every main feature without needing to read the code.</p><div class="guide-actions"><button class="button primary" data-action="tour-start">Start the full walkthrough ${icon('arrow')}</button><button class="button outline" data-action="tour-start" data-mode="quick">Quick tour · about 3 minutes</button><a class="text-link" href="QUICK_WALKTHROUGH.md" download>${icon('download')} Download the guide</a></div><p class="guide-estimate">Times are a guide, not a countdown. Use Next when you are ready; stop or jump to any step.</p></div>${App.guide.finished ? '<div class="guide-finished" role="status">✓ Tour finished. Your demo activity is still saved in this browser. You can revisit any step below.</div>' : ''}<div class="guide-prep"><div><strong>Before you start</strong><p>Use the sample checkout details. No money is charged and nothing is shipped. Starting a tour opens a tagged demo visit; you choose the product and place the order yourself.</p></div><div><strong>Keep the data clear</strong><p>Demo store shows this browser’s activity. Dataset 1 and Dataset 2 are fixed synthetic scenarios.</p></div></div><div class="guide-section-label"><span>01 / CUSTOMER VIEW</span><strong>1 minute 35 seconds</strong></div><div class="guide-steps">${steps.map((s, i) => `${i === 3 ? '</div><div class="guide-section-label"><span>02 / OWNER VIEW</span><strong>3 minutes 25 seconds</strong></div><div class="guide-steps">' : ''}<article class="guide-step"><div class="guide-step-number">${String(i + 1).padStart(2, '0')}</div><div class="guide-step-content"><div class="guide-step-top"><h2>${esc(s.title)}</h2><span>${clock(startAt(i))}–${clock(startAt(i) + s.seconds)} · ${s.seconds} sec</span></div><p><b>Try:</b> ${esc(s.do)}</p><p><b>Look for:</b> ${esc(s.see)}</p><blockquote>${esc(s.say)}</blockquote><div class="guide-step-links"><button class="text-link" data-action="tour-jump" data-step="${i}">Start at this step ${icon('arrow')}</button>${s.links.map(([href, title]) => `<a href="#${href}" class="text-link">${esc(title)}</a>`).join('')}</div><details><summary>Features covered</summary><p>${esc(s.features)}</p></details></div></article>`).join('')}</div></div>`;
  }

  function dock() {
    const {esc, icon} = UI, g = App.guide, s = steps[g.step];
    if (!g.active || !s) return '';
    const route = g.mode === 'quick' ? quickRoute : steps.map((_, i) => i);
    const position = route.indexOf(g.step), last = position === route.length - 1;
    return `<div class="tour-dock-card ${g.collapsed ? 'collapsed' : ''}"><div class="tour-dock-top"><div><span>${esc(s.view)} · ${position + 1} of ${route.length}</span><strong>${esc(s.title)}</strong></div><button class="tour-close" data-action="tour-exit" aria-label="Exit walkthrough">×</button></div><div class="tour-progress"><span style="width:${(position + 1) / route.length * 100}%"></span></div>${g.collapsed ? '' : `<div class="tour-dock-body"><p>${esc(s.do)}</p><details><summary>What should I see?</summary><p>${esc(s.see)}</p><p>${esc(s.say)}</p></details><div class="tour-page-links">${s.links.map(([href,title]) => `<a href="#${href}">${esc(title)} ${icon('arrow')}</a>`).join('')}</div></div>`}<div class="tour-dock-controls"><button class="text-button" data-action="tour-toggle">${g.collapsed ? 'Show instructions' : 'Hide instructions'}</button><div><button class="button outline small-button" data-action="tour-back" ${position <= 0 ? 'disabled' : ''}>Back</button><button class="button primary small-button" data-action="tour-next">${last ? 'Finish' : 'Next'} ${icon('arrow')}</button></div></div></div>`;
  }
  function refreshDock() {
    const el = document.getElementById('tour-dock');
    if (!el) return;
    el.hidden = !App.guide.active;
    el.innerHTML = dock();
    document.body.classList.toggle('tour-active', App.guide.active);
  }
  function go(index, start = false, mode = App.guide.mode) {
    if (!Number.isInteger(index) || !steps[index]) return;
    App.guide = {...App.guide, active: true, finished: false, step: index, mode, collapsed: false};
    if (index === 0 && start) {
      const url = new URL(location.href);
      url.search = '';
      url.searchParams.set('utm_source', 'instagram');
      url.searchParams.set('utm_medium', 'paid_social');
      url.searchParams.set('utm_campaign', 'guided_demo');
      history.pushState(null, '', url.search + '#shop');
      ensureJourney(true, url.search);
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (index === 4) App.trends = defaultTrends();
    if (index === 5) resetAnalysis('Demo');
    navigate(steps[index].route);
    refreshDock();
    window.scrollTo(0, 0);
  }
  function action(name, el) {
    if (name === 'tour-start') go(0, true, el.dataset.mode === 'quick' ? 'quick' : 'full');
    if (name === 'tour-jump') go(Number(el.dataset.step), Number(el.dataset.step) === 0, 'full');
    if (name === 'tour-toggle') { App.guide.collapsed = !App.guide.collapsed; refreshDock(); }
    if (name === 'tour-exit') { App.guide.active = false; refreshDock(); }
    if (['tour-next', 'tour-back'].includes(name)) {
      const route = App.guide.mode === 'quick' ? quickRoute : steps.map((_, i) => i), position = route.indexOf(App.guide.step);
      const next = position + (name === 'tour-next' ? 1 : -1);
      if (next >= route.length) {
        App.guide.active = false; App.guide.finished = true; refreshDock(); navigate('owner/guide');
      } else if (next >= 0) go(route[next]);
    }
  }
  return {steps, quickRoute, content, dock, refreshDock, go, action};
})();
