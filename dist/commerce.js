/* Pure commerce rules. Amounts are integer cents. No payment is collected. */
(function(root) {
  'use strict';
  const PRODUCTS = [{
    id: 'original',
    name: 'Original Fire',
    note: 'The everyday favorite',
    description: 'A bright, tangy red chili sauce with a warm finish. Made for eggs, tacos and everything in between.',
    price: 1200,
    heat: 2,
    flavor: 'Tangy · classic · balanced',
    pair: 'Tacos, eggs & pizza',
    color: '#b63e23',
    light: '#f3c3a4',
    size: '5 fl oz · 148 mL',
    stock: 36,
    category: 'Classics',
    badge: 'Start here',
    ingredients: 'Red chili, vinegar, garlic, salt and spices.'
  }, {
    id: 'mango',
    name: 'Mango Habanero',
    note: 'Sweet meets a little wild',
    description: 'Sunny mango leads the way, followed by the fruity heat of habanero. A sweet-heat match for grilled food.',
    price: 1400,
    heat: 3,
    flavor: 'Fruity · tropical · lively',
    pair: 'Grilled chicken & bowls',
    color: '#db8b1f',
    light: '#f8df9a',
    size: '5 fl oz · 148 mL',
    stock: 28,
    category: 'Fruit & Fire',
    badge: 'Sweet heat',
    ingredients: 'Mango, habanero, vinegar, lime, salt and spices.'
  }, {
    id: 'chipotle',
    name: 'Smoky Chipotle',
    note: 'Slow smoke. Big flavor.',
    description: 'Deep smoky peppers with a rich, earthy finish. The bottle to reach for when the grill is on.',
    price: 1400,
    heat: 2,
    flavor: 'Smoky · rich · rounded',
    pair: 'Burgers & roasted vegetables',
    color: '#713e30',
    light: '#d9bc9d',
    size: '5 fl oz · 148 mL',
    stock: 24,
    category: 'Classics',
    badge: '',
    ingredients: 'Chipotle peppers, tomato, vinegar, garlic, salt and spices.'
  }, {
    id: 'jalapeno',
    name: 'Jalapeño Lime',
    note: 'Keep it fresh',
    description: 'Fresh green chili and a clean lime kick. Gentle heat that brings a little sunshine to the table.',
    price: 1200,
    heat: 1,
    flavor: 'Fresh · citrus · crisp',
    pair: 'Fish tacos & avocado toast',
    color: '#53764b',
    light: '#d9e4b6',
    size: '5 fl oz · 148 mL',
    stock: 30,
    category: 'Classics',
    badge: 'Easy going',
    ingredients: 'Jalapeño, lime, vinegar, onion, salt and spices.'
  }, {
    id: 'ghost',
    name: 'Ghost Pepper',
    note: 'For the brave ones',
    description: 'An intense pepper-forward sauce with a long, hot finish. Start with a drop and find your level.',
    price: 1600,
    heat: 5,
    flavor: 'Bold · fiery · lingering',
    pair: 'Chili, wings & brave friends',
    color: '#4b334b',
    light: '#d4c0d2',
    size: '5 fl oz · 148 mL',
    stock: 18,
    category: 'Extra Hot',
    badge: 'Extra hot',
    ingredients: 'Ghost pepper, red chili, vinegar, garlic, salt and spices.'
  }, {
    id: 'flight',
    name: 'The Flavor Flight',
    note: 'Three bottles. No wrong turns.',
    description: 'Meet the range with Original Fire, Mango Habanero and Jalapeño Lime. A little heat for every kind of meal.',
    price: 3200,
    heat: 3,
    flavor: 'Classic · sweet · fresh',
    pair: 'Sharing & finding your favorite',
    color: '#285a57',
    light: '#c7d8ca',
    size: '3 × 5 fl oz bottles',
    stock: 12,
    category: 'Sets',
    badge: 'The tasting set',
    ingredients: 'A demonstration set of Original Fire, Mango Habanero and Jalapeño Lime.'
  }];
  const CODES = {
    SOCIAL10: 'Paid Social',
    CREATOR10: 'Influencer',
    MARKET10: 'Farmers Market',
    FRIEND10: 'Word of Mouth'
  };
  const STATUSES = ['New', 'Preparing', 'Shipped', 'Cancelled'];
  const VALID_ANSWERS = ['Paid Social', 'Influencer', 'Farmers Market', 'Word of Mouth', 'Other', 'Don’t recall', 'No response'];
  const product = id => PRODUCTS.find(p => p.id === id),
    clone = v => JSON.parse(JSON.stringify(v));
  const uid = prefix => prefix + '-' + (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const blankState = () => ({
    version: 1,
    cart: [],
    orders: [],
    journeys: [],
    currentJourneyId: null,
    promoCode: '',
    customCodes: [],
    sequence: 1001
  });

  function available(state, id) {
    const p = product(id);
    if (!p) return 0;
    return Math.max(0, p.stock - state.orders.filter(o => o.status !== 'Cancelled').flatMap(o => o.items).filter(i => i.id === id).reduce((n, i) => n + i.qty, 0));
  }

  function updateCart(state, id, quantity) {
    const qty = Number(quantity);
    if (!product(id) || !Number.isInteger(qty) || qty < 0) throw Error('Choose a valid product quantity.');
    if (qty > Math.min(10, available(state, id))) throw Error('That quantity is not available. Maximum 10 per product.');
    const next = clone(state);
    next.cart = next.cart.filter(i => i.id !== id);
    if (qty) next.cart.push({
      id,
      qty
    });
    return next;
  }

  const starterCodes = Object.entries(CODES).map(([code, channel]) => ({code, channel, percent: 10}));

  function promoCodes(state) {
    return [...(state.customCodes || []), ...starterCodes];
  }

  function createCode(state, fields) {
    const code = fields.code.trim().toUpperCase();
    const percent = Number(fields.percent);
    if (!/^[A-Z0-9][A-Z0-9_-]{0,29}$/.test(code)) throw Error('Use up to 30 letters, numbers, hyphens or underscores. Start with a letter or number.');
    if (!Number.isInteger(percent) || percent < 1 || percent > 100) throw Error('Enter a whole discount percentage from 1 to 100.');
    if (!Object.values(CODES).includes(fields.channel)) throw Error('Choose a promotion channel.');
    if (promoCodes(state).some(p => p.code === code)) throw Error('That code already exists. Choose another name.');
    return {...state, customCodes: [{code, channel: fields.channel, percent}, ...(state.customCodes || [])]};
  }

  function promoReport(state) {
    const rows = promoCodes(state).map(p => ({...p, uses: 0, discount: 0, net: 0}));
    const byCode = new Map(rows.map(row => [row.code, row]));
    for (const order of state.orders) {
      const row = byCode.get(order.promoCode);
      if (row && order.status !== 'Cancelled') {
        row.uses++;
        row.discount += order.discount;
        row.net += order.net;
      }
    }
    return rows;
  }

  function applyCode(state, code) {
    const value = String(code || '').trim().toUpperCase();
    if (value && !promoCodes(state).some(p => p.code === value)) throw Error('Code not found. Check the spelling and try again.');
    return {
      ...state,
      promoCode: value
    };
  }

  function totals(state, delivery = 'ship') {
    const subtotal = state.cart.reduce((n, i) => n + product(i.id).price * i.qty, 0);
    const percent = promoCodes(state).find(p => p.code === state.promoCode)?.percent || 0;
    const discount = Math.round(subtotal * percent / 100);
    const net = subtotal - discount,
      shipping = !subtotal || delivery === 'pickup' || net >= 3500 ? 0 : 495;
    return {
      subtotal,
      percent,
      discount,
      net,
      shipping,
      total: net + shipping,
      units: state.cart.reduce((n, i) => n + i.qty, 0)
    };
  }

  function campaign(search) {
    const p = new URLSearchParams(search || '');
    const source = (p.get('utm_source') || '').trim().toLowerCase().slice(0, 80),
      medium = (p.get('utm_medium') || '').trim().toLowerCase().slice(0, 80),
      name = (p.get('utm_campaign') || '').trim().slice(0, 120);
    return {
      source,
      medium,
      name,
      platform: ['instagram', 'facebook', 'tiktok', 'friend_referral'].includes(source) ? source : 'Direct / untagged'
    };
  }

  function beginJourney(state, search = '', now = new Date().toISOString(), force = false) {
    const next = clone(state),
      c = campaign(search),
      old = next.journeys.find(j => j.Journey_ID === next.currentJourneyId && j.Converted === 0);
    if (old && !force && (old.UTM_Source || '') === c.source && (old.UTM_Medium || '') === c.medium && (old.UTM_Campaign || '') === c.name) return next;
    const id = uid('DEMO-JRN');
    next.journeys.push({
      Journey_ID: id,
      Order_ID: null,
      Customer_ID: uid('DEMO-CUST'),
      Session_Date: now.slice(0, 10),
      Customer_Type: 'Demo visitor',
      Device_Type: 'Browser',
      Region: 'Demo',
      State: '',
      Marketing_Channel: 'Unknown',
      Campaign_ID: c.name || 'Unassigned',
      Campaign_Platform: c.platform,
      UTM_Source: c.source || null,
      UTM_Medium: c.medium || null,
      UTM_Campaign: c.name || null,
      Touchpoint_Count: 1,
      Touchpoint_Path: '',
      First_Touch_Channel: '',
      Last_Touch_Channel: '',
      Impressions: 0,
      Clicks: 0,
      Sessions: 1,
      Converted: 0,
      Units: 0,
      Gross_Revenue_USD: 0,
      Discount_USD: 0,
      Net_Revenue_USD: 0,
      Marketing_Cost_Allocated_USD: 0,
      Discount_Code_Used: 'No',
      Survey_Discovery_Channel: 'No response',
      Attribution_Confidence: 'Unassessed'
    });
    next.currentJourneyId = id;
    return next;
  }

  function checkout(state, fields, now = new Date().toISOString()) {
    if (!state.cart.length) throw Error('Your cart is empty. Add a sauce first.');
    for (const i of state.cart)
      if (!product(i.id) || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > Math.min(10, available(state, i.id))) throw Error('A cart quantity is no longer available. Please review your cart.');
    const name = String(fields.name || '').trim(),
      email = String(fields.email || '').trim();
    if (!name || name.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) throw Error('Enter a name and valid demo email.');
    const delivery = fields.delivery === 'pickup' ? 'pickup' : 'ship';
    const address = String(fields.address || '').trim().slice(0, 160),
      city = String(fields.city || '').trim().slice(0, 80),
      postal = String(fields.postal || '').trim().slice(0, 15);
    if (delivery === 'ship' && (!address || !city || !/^\d{5}(-\d{4})?$/.test(postal))) throw Error('Enter a demo address, city and five-digit US ZIP code.');
    const answer = VALID_ANSWERS.includes(fields.answer) ? fields.answer : 'No response';
    let next = clone(state);
    if (!next.journeys.some(j => j.Journey_ID === next.currentJourneyId && j.Converted === 0)) next = beginJourney(next, '', now, true);
    const amount = totals(next, delivery),
      id = 'DEMO-' + next.sequence++,
      items = next.cart.map(i => ({
        ...i,
        name: product(i.id).name,
        price: product(i.id).price
      }));
    const order = {
      id,
      journeyId: next.currentJourneyId,
      createdAt: now,
      status: 'New',
      name,
      email,
      delivery,
      address,
      city,
      postal,
      answer,
      items,
      promoCode: next.promoCode,
      ...amount
    };
    Object.assign(next.journeys.find(j => j.Journey_ID === next.currentJourneyId), {
      Order_ID: id,
      Converted: 1,
      Units: amount.units,
      Gross_Revenue_USD: amount.subtotal / 100,
      Discount_USD: amount.discount / 100,
      Net_Revenue_USD: amount.net / 100,
      Discount_Code_Used: next.promoCode ? 'Yes' : 'No',
      Survey_Discovery_Channel: answer
    });
    next.orders.unshift(order);
    next.cart = [];
    next.promoCode = '';
    next.currentJourneyId = null;
    return {
      state: next,
      order
    };
  }

  function updateStatus(state, id, status) {
    const next = clone(state),
      o = next.orders.find(o => o.id === id);
    if (!o || !STATUSES.includes(status)) throw Error('Choose a valid order and status.');
    const allowed = {
      New: ['New', 'Preparing', 'Cancelled'],
      Preparing: ['Preparing', 'Shipped', 'Cancelled'],
      Shipped: ['Shipped'],
      Cancelled: ['Cancelled']
    };
    if (!allowed[o.status].includes(status)) throw Error('Use the next step in the order process. Shipped and cancelled orders cannot be reopened.');
    o.status = status;
    if (status === 'Cancelled') Object.assign(next.journeys.find(j => j.Journey_ID === o.journeyId), {
      Converted: 0,
      Order_ID: null,
      Units: 0,
      Gross_Revenue_USD: 0,
      Discount_USD: 0,
      Net_Revenue_USD: 0,
      Discount_Code_Used: 'No'
    });
    return next;
  }

  function updateAnswer(state, id, answer) {
    if (!VALID_ANSWERS.includes(answer)) throw Error('Choose one of the discovery answers.');
    const next = clone(state),
      o = next.orders.find(o => o.id === id);
    if (!o || o.status === 'Cancelled') throw Error('Choose an active demo order.');
    o.answer = answer;
    next.journeys.find(j => j.Journey_ID === o.journeyId).Survey_Discovery_Channel = answer;
    return next;
  }
  const api = {
    PRODUCTS,
    CODES,
    STATUSES,
    VALID_ANSWERS,
    product,
    clone,
    blankState,
    available,
    updateCart,
    createCode,
    promoReport,
    applyCode,
    totals,
    campaign,
    beginJourney,
    checkout,
    updateStatus,
    updateAnswer
  };
  if (typeof module === 'object') module.exports = api;
  else root.Commerce = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
