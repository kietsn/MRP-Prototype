/* Application controller: routes, browser persistence and user actions. */
'use strict';
const App = {
  storageKey: 'spend-pray-commerce-v1',
  practiceKey: 'spend-pray-practice-v1',
  state: Commerce.blankState(),
  working: structuredClone(PROJECT_DATA.Dataset1),
  selectedEvidence: '',
  guide: {active: false, step: 0, mode: 'full', collapsed: false, finished: false},
  catalog: {
    search: '',
    category: 'All sauces',
    heat: 'all',
    sort: 'featured'
  },
  analysis: {
    dataset: 'Dataset1',
    channel: 'All channels',
    from: '',
    to: '',
    search: '',
    model: 'available',
    page: 1
  },
  trends: {dataset: 'Compare', periods: '20', channel: 'All channels', demoGrouping: 'day'},
  trendModel: null,
  orderFilters: {
    search: '',
    status: 'All statuses'
  },
  route: '',
  confirmAction: null
};

function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(App.storageKey));
    if (s && s.version === 1 && Array.isArray(s.cart) && Array.isArray(s.orders) && Array.isArray(s.journeys) && Number.isInteger(s.sequence) && !Evidence.validate(s.journeys).errors.length && s.cart.every(i => Commerce.product(i.id) && Number.isInteger(i.qty) && i.qty > 0 && i.qty <= 10)) App.state = s;
  } catch (e) {
    console.warn('Demo storage could not be loaded. Starting with a fresh in-memory state.');
  }
  try {
    const w = JSON.parse(localStorage.getItem(App.practiceKey));
    if (Array.isArray(w) && w.length === 1500 && !Evidence.validate(w).errors.length) App.working = w;
  } catch (e) {
    console.warn('Practice storage could not be loaded.');
  }
}

function saveState() {
  try {
    localStorage.setItem(App.storageKey, JSON.stringify(App.state));
  } catch (e) {
    toast('Browser storage is unavailable. Keep this tab open to retain this demo.');
  }
}

function savePractice() {
  try {
    localStorage.setItem(App.practiceKey, JSON.stringify(App.working));
  } catch (e) {
    toast('Practice changes will last only while this tab is open.');
  }
}
let toastTimer;

function toast(message, cart = false) {
  const el = document.getElementById('toast');
  el.innerHTML = UI.icon('check') + '<span>' + UI.esc(message) + '</span>' + (cart ? '<a href="#cart">View cart →</a>' : '');
  el.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('visible'), 4500);
}

function navigate(route) {
  if (location.hash === '#' + route) render();
  else location.hash = route;
}

function ensureJourney(force = false, search = location.search) {
  App.state = Commerce.beginJourney(App.state, search, new Date().toISOString(), force);
  saveState();
}

function render() {
  const route = location.hash.slice(1) || 'shop';
  App.route = route;
  let html;
  if (route === 'shop' || route === 'story' || route.startsWith('product/')) ensureJourney();
  if (route.startsWith('owner/order/')) html = Owner.orderDetail(route.slice(12));
  else if (route.startsWith('owner/')) {
    const view = route.slice(6);
    html = (['overview', 'orders', 'trends', 'analysis', 'comparison', 'capture', 'methods', 'guide'].includes(view) ? Owner[view] : Owner.overview)();
  } else if (route.startsWith('product/')) html = Storefront.productPage(route.slice(8));
  else if (route.startsWith('order/')) html = Storefront.confirmation(route.slice(6));
  else html = ({
    'shop': Storefront.shop,
    'guide': Walkthrough.page,
    'cart': Storefront.cart,
    'checkout': Storefront.checkout,
    'my-orders': Storefront.myOrders,
    'story': Storefront.story
  } [route] || Storefront.shop)();
  document.getElementById('app').innerHTML = html;
  document.title = route.startsWith('owner/') ? 'Owner workspace | Holy Fuego' : 'Holy Fuego | A little heat. A lot of flavor.';
  document.getElementById('main')?.setAttribute('tabindex', '-1');
  Walkthrough.refreshDock();
}

function downloadFile(name, text, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], {
      type
    })),
    a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadCsv(name, rows) {
  if (!rows.length) {
    toast('No records match this selection.');
    return;
  }
  downloadFile(name, Evidence.csv(rows), 'text/csv;charset=utf-8');
}

function resetAnalysis(dataset = App.analysis.dataset) {
  App.analysis = {
    dataset,
    channel: 'All channels',
    from: '',
    to: '',
    search: '',
    model: 'available',
    page: 1
  };
}

function refreshProductGrid() {
  document.getElementById('product-grid').innerHTML = Storefront.grid();
  document.getElementById('product-count').textContent = Storefront.filtered().length + ' products';
}

function confirmAction(title, message, callback) {
  App.confirmAction = callback;
  const d = document.getElementById('confirm-dialog');
  d.innerHTML = `<h2 id="confirm-title">${UI.esc(title)}</h2><p>${UI.esc(message)}</p><div class="button-row"><button class="button outline" data-action="dismiss-confirm">Keep current data</button><button class="button primary" data-action="accept-confirm">Confirm</button></div>`;
  d.showModal();
}
document.addEventListener('input', e => {
  if (e.target.dataset.trendSlider) TrendDashboard.inspect(App.trendModel, e.target.dataset.trendSlider, e.target.value);
  if (e.target.id === 'product-search') {
    App.catalog.search = e.target.value;
    refreshProductGrid();
  }
  if (e.target.id === 'order-search') {
    App.orderFilters.search = e.target.value;
    document.getElementById('orders-table').innerHTML = Owner.ordersTable(Owner.filteredOrders());
  }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (['trend-dataset', 'trend-periods', 'trend-channel', 'trend-demoGrouping'].includes(el.id)) {
    App.trends[el.id.slice(6)] = el.value;
    render();
  }
  if (el.id === 'heat-filter' || el.id === 'product-sort') {
    App.catalog[el.id === 'heat-filter' ? 'heat' : 'sort'] = el.value;
    refreshProductGrid();
  }
  if (el.id === 'order-status-filter') {
    App.orderFilters.status = el.value;
    render();
  }
  if (['analysis-channel', 'analysis-from', 'analysis-to', 'analysis-model'].includes(el.id)) {
    App.analysis[el.id.slice(9)] = el.value;
    App.analysis.page = 1;
    render();
  }
  if (el.id === 'evidence-order') {
    App.selectedEvidence = el.value;
    render();
  }
  if (el.name === 'delivery') {
    const shipping = el.value === 'ship';
    document.getElementById('shipping-fields').hidden = !shipping;
    document.querySelectorAll('#shipping-fields input').forEach(i => i.required = shipping);
    document.getElementById('checkout-summary').innerHTML = Storefront.summary(el.value, true);
  }
});
document.addEventListener('pointerover', e => {
  const point = e.target.closest('[data-trend-point]');
  if (point) TrendDashboard.inspect(App.trendModel, point.dataset.metric, point.dataset.trendPoint);
});
document.addEventListener('click', async e => {
  const point = e.target.closest('[data-trend-point]');
  if (point) TrendDashboard.inspect(App.trendModel, point.dataset.metric, point.dataset.trendPoint);
  const skip = e.target.closest('.skip');
  if (skip) {
    e.preventDefault();
    document.getElementById('main')?.focus();
    return;
  }
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;
  e.preventDefault();
  try {
    if (action.startsWith('tour-')) { Walkthrough.action(action, el); return; }
    if (action === 'browse') {
      document.getElementById('catalog')?.scrollIntoView({
        behavior: 'smooth'
      });
    }
    if (action === 'category') {
      App.catalog.category = el.dataset.category;
      document.querySelectorAll('[data-action="category"]').forEach(b => b.classList.toggle('selected', b === el));
      refreshProductGrid();
    }
    if (action === 'reset-catalog') {
      App.catalog = {
        search: '',
        category: 'All sauces',
        heat: 'all',
        sort: 'featured'
      };
      render();
      document.getElementById('catalog')?.scrollIntoView();
    }
    if (action === 'quick-add') {
      const id = el.dataset.id,
        qty = App.state.cart.find(i => i.id === id)?.qty || 0;
      App.state = Commerce.updateCart(App.state, id, qty + 1);
      saveState();
      render();
      toast(Commerce.product(id).name + ' added to your cart.', true);
    }
    if (action === 'cart-qty' || action === 'remove-item') {
      App.state = Commerce.updateCart(App.state, el.dataset.id, action === 'remove-item' ? 0 : el.dataset.qty);
      saveState();
      render();
    }
    if (action === 'remove-promo') {
      App.state = Commerce.applyCode(App.state, '');
      saveState();
      render();
    }
    if (action === 'fill-checkout') {
      const f = document.getElementById('checkout-form');
      for (const [k, v] of Object.entries({
          name: 'Alex Demo',
          email: 'alex@example.com',
          address: '123 Demo Lane',
          city: 'Austin',
          postal: '78701'
        })) f.elements[k].value = v;
      toast('Sample details filled in.');
    }
    if (action === 'demo-analysis') {
      resetAnalysis('Demo');
      navigate('owner/analysis');
    }
    if (action === 'analysis-dataset') {
      resetAnalysis(el.dataset.dataset);
      render();
    }
    if (action === 'reset-analysis') {
      resetAnalysis();
      render();
    }
    if (action === 'reset-order-filters') {
      App.orderFilters = {
        search: '',
        status: 'All statuses'
      };
      render();
    }
    if (action === 'data-page') {
      App.analysis.page = Math.max(1, Number(el.dataset.page));
      document.getElementById('analysis-records').innerHTML = Owner.dataTable(Owner.analysisRows());
    }
    if (action === 'export-analysis') downloadCsv(App.analysis.dataset + '_Filtered_Journeys.csv', Owner.analysisRows());
    if (action === 'export-orders') downloadCsv('Demo_Order_Summary.csv', Owner.filteredOrders().map(o => {
      const r = App.state.journeys.find(j => j.Journey_ID === o.journeyId);
      return {
        Order_ID: o.id,
        Date: o.createdAt,
        Status: o.status,
        Units: o.units,
        Gross_USD: o.subtotal / 100,
        Discount_USD: o.discount / 100,
        Product_Net_USD: o.net / 100,
        Shipping_USD: o.shipping / 100,
        Total_USD: o.total / 100,
        Included_in_KPIs: o.status === 'Cancelled' ? 'No' : 'Yes',
        Source: Evidence.sourceChannel(r),
        Discovery_Answer: o.answer
      };
    }));
    if (action === 'reset-trends') {
      App.trends = {dataset: 'Compare', periods: '20', channel: 'All channels', demoGrouping: 'day'};
      render();
    }
    if (action === 'export-trends') downloadCsv('KPI_Trends_' + App.trends.dataset + '.csv', KPITrends.exportRows(App.trendModel));
    if (action === 'jump-kpi') {
      const card = document.getElementById('kpi-story-' + el.dataset.metric);
      card?.scrollIntoView({behavior: 'smooth', block: 'start'});
    }
    if (action === 'export-comparison') {
      const a = Evidence.kpis(PROJECT_DATA.Dataset1),
        b = Evidence.kpis(PROJECT_DATA.Dataset2);
      downloadCsv('Fixed_Scenario_KPI_Comparison.csv', [
        ['Orders with Source Evidence', 'evidence', 'orders'],
        ['Digital Tracking Completeness', 'tracking', 'percent'],
        ['Discovery Response Coverage', 'coverage', 'percent'],
        ['Promo Code Conversion Rate', 'promoRate', 'percent'],
        ['Net Revenue', 'revenue', 'USD'],
        ['Completed Sales', 'orders', 'orders']
      ].map(([metric, key, unit]) => ({
        Metric: metric,
        Dataset1: a[key],
        Dataset2: b[key],
        Change: b[key] - a[key],
        Change_Unit: unit === 'percent' ? 'percentage points' : unit,
        Scope: 'Synthetic scenario; not measured causal impact'
      })));
    }
    if (action === 'export-practice') downloadCsv('Practice_Evidence_Copy.csv', App.working);
    if (action === 'reset-practice') {
      App.working = structuredClone(PROJECT_DATA.Dataset1);
      App.selectedEvidence = '';
      savePractice();
      render();
      toast('The separate practice copy has been reset.');
    }
    if (action === 'reset-store') confirmAction('Reset demo store?', 'This removes this browser’s cart, visits and demo orders. Fixed project datasets and the practice copy are kept.', () => {
      App.state = Commerce.blankState();
      saveState();
      render();
      toast('The demo store is ready for a fresh walkthrough.');
    });
    if (action === 'dismiss-confirm') {
      document.getElementById('confirm-dialog').close();
      App.confirmAction = null;
    }
    if (action === 'accept-confirm') {
      const fn = App.confirmAction;
      document.getElementById('confirm-dialog').close();
      App.confirmAction = null;
      fn?.();
    }
    if (action === 'start-campaign') {
      const url = new URL(el.href);
      history.pushState(null, '', url.search + '#shop');
      ensureJourney(true, url.search);
      render();
      window.scrollTo(0, 0);
    }
    if (action === 'copy-campaign') {
      const field = document.getElementById('campaign-url');
      try {
        await navigator.clipboard.writeText(field.value);
        toast('Campaign link copied.');
      } catch (err) {
        field.focus();
        field.select();
        toast('Select and copy the highlighted link.');
      }
    }
    if (action === 'download-receipt') {
      const o = App.state.orders.find(x => x.id === el.dataset.id);
      if (o) downloadFile(o.id + '_Receipt.txt', ['HOLY FUEGO — DEMO RECEIPT', o.id, o.createdAt, 'Status: ' + o.status, '', ...o.items.map(i => i.name + ' × ' + i.qty + ' = ' + UI.usd(i.price * i.qty / 100)), '', 'Subtotal: ' + UI.usd(o.subtotal / 100), 'Discount: −' + UI.usd(o.discount / 100), 'Product net: ' + UI.usd(o.net / 100), 'Demo shipping: ' + UI.usd(o.shipping / 100), 'Total: ' + UI.usd(o.total / 100), '', 'No payment was collected. No real shipment or email is sent.'].join('\n'));
    }
  } catch (err) {
    toast(err.message);
  }
});
document.addEventListener('submit', e => {
  const form = e.target;
  if (!form.id) return;
  e.preventDefault();
  const fields = Object.fromEntries(new FormData(form));
  try {
    if (form.id === 'product-form') {
      const id = form.dataset.id,
        qty = App.state.cart.find(i => i.id === id)?.qty || 0;
      App.state = Commerce.updateCart(App.state, id, qty + Number(fields.quantity));
      saveState();
      render();
      toast(Commerce.product(id).name + ' added to your cart.', true);
    }
    if (form.id === 'promo-form') {
      App.state = Commerce.applyCode(App.state, fields.code);
      saveState();
      render();
      toast('10% demo discount applied.');
    }
    if (form.id === 'checkout-form') {
      const result = Commerce.checkout(App.state, fields);
      App.state = result.state;
      saveState();
      navigate('order/' + result.order.id);
    }
    if (form.id === 'customer-survey' || form.id === 'owner-answer-form') {
      App.state = Commerce.updateAnswer(App.state, form.dataset.id, fields.answer);
      saveState();
      render();
      toast('Discovery answer saved. Owner analysis is updated.');
    }
    if (form.id === 'status-form') {
      const update = () => {
        App.state = Commerce.updateStatus(App.state, form.dataset.id, fields.status);
        saveState();
        render();
        toast('Order status updated.');
      };
      if (fields.status === 'Cancelled') confirmAction('Cancel this demo order?', 'The order remains in the order list, but is removed from sales and revenue KPIs. Its stock is returned. This cannot be undone.', update);
      else update();
    }
    if (form.id === 'record-search-form') {
      App.analysis.search = fields.search || '';
      App.analysis.page = 1;
      render();
    }
    if (form.id === 'baseline-evidence-form') {
      const r = App.working.find(x => x.Order_ID === App.selectedEvidence);
      r.Survey_Discovery_Channel = fields.answer;
      if (Evidence.digital(r)) {
        r.UTM_Source = (fields.source || '').trim().toLowerCase() || null;
        r.UTM_Medium = fields.medium || null;
        r.UTM_Campaign = (fields.campaign || '').trim() || null;
      }
      savePractice();
      render();
      toast('Saved in the separate practice copy.');
    }
    if (form.id === 'campaign-form') {
      const url = new URL(location.href);
      url.search = '';
      url.searchParams.set('utm_source', fields.source);
      url.searchParams.set('utm_medium', fields.medium);
      url.searchParams.set('utm_campaign', fields.campaign.trim());
      url.hash = 'shop';
      document.getElementById('campaign-result').innerHTML = `<label>Your customer link<input id="campaign-url" readonly value="${UI.esc(url.href)}"></label><div class="button-row"><button class="button outline" data-action="copy-campaign">Copy link</button><a class="button primary" href="${UI.esc(url.href)}" data-action="start-campaign">Open tagged customer journey ${UI.icon('arrow')}</a></div>`;
    }
  } catch (err) {
    const el = document.getElementById(form.id === 'checkout-form' ? 'checkout-error' : form.id === 'promo-form' ? 'promo-error' : 'none');
    if (el) {
      el.textContent = err.message;
      el.hidden = false;
    } else toast(err.message);
  }
});
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
window.addEventListener('popstate', render);
window.addEventListener('storage', e => {
  if ([App.storageKey, App.practiceKey].includes(e.key)) {
    loadState();
    if (App.route.startsWith('owner/') || App.route === 'my-orders') render();
  }
});
loadState();
render();
