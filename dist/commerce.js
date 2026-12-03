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
    promoOrigin: '',
    customCodes: [],
    cartContacts: [],
    newsletter: [],
    emailHistory: [],
    sequence: 1001
  });

  function available(state, id) {
    const p = product(id);
    if (!p) return 0;
    return Math.max(0, p.stock - state.orders.filter(o => o.status !== 'Cancelled' && !o.generated).flatMap(o => o.items).filter(i => i.id === id).reduce((n, i) => n + i.qty, 0));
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
      promoCode: value,
      promoOrigin: value ? 'manual' : ''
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
      platform: source === 'farmers_market' && medium === 'qr' ? 'farmers_market_qr' : ['instagram', 'facebook', 'tiktok', 'friend_referral'].includes(source) ? source : 'Direct / untagged'
    };
  }

  function campaignPromo(search) {
    const c = campaign(search);
    if (!c.name) return '';
    if (['instagram','facebook','tiktok'].includes(c.source)) {
      if (c.medium === 'paid_social') return 'SOCIAL10';
      if (c.medium === 'influencer') return 'CREATOR10';
    }
    if (c.source === 'farmers_market' && c.medium === 'qr') return 'MARKET10';
    if (c.source === 'friend_referral' && c.medium === 'referral') return 'FRIEND10';
    return '';
  }

  function beginJourney(state, search = '', now = new Date().toISOString(), force = false, autoPromo = true) {
    const next = clone(state),
      c = campaign(search),
      old = next.journeys.find(j => j.Journey_ID === next.currentJourneyId && j.Converted === 0);
    if (old && !force && (old.UTM_Source || '') === c.source && (old.UTM_Medium || '') === c.medium && (old.UTM_Campaign || '') === c.name) return next;
    // Apply the campaign offer once per new journey, never on an ordinary rerender.
    const offer = autoPromo ? campaignPromo(search) : '';
    if (offer) { next.promoCode = offer; next.promoOrigin = 'campaign'; }
    else if (next.promoOrigin === 'campaign') { next.promoCode = ''; next.promoOrigin = ''; }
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
    next.promoOrigin = '';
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

  // A generated batch is a labelled simulation, not a sample of measured performance.
  // Replace previous generated activity while retaining real browser demo checkouts and signups.
  function generateOrders(state, count, now = new Date().toISOString(), random = Math.random) {
    const n = Number(count);
    if (!Number.isInteger(n) || n < 1 || n > 100) throw Error('Choose a whole number from 1 to 100.');
    const next = clone(state);
    next.orders = next.orders.filter(o => !o.generated);
    next.journeys = next.journeys.filter(r => r.Customer_Type !== 'Generated demo visitor');
    next.cartContacts = (next.cartContacts || []).filter(c => !c.generated);
    next.newsletter = (next.newsletter || []).filter(c => !c.generated);
    const pick = a => a[Math.min(a.length - 1, Math.floor(random() * a.length))];
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const days = () => new Date(Date.parse(now) - Math.floor(random() * 14) * 86400000).toISOString();
    const social = () => {
      const source = pick(['instagram','facebook','tiktok']), medium = pick(['paid_social','paid_social','influencer']);
      return {query: '?utm_source='+source+'&utm_medium='+medium+'&utm_campaign=demo_sauce', answer: medium === 'influencer' ? 'Influencer' : 'Paid Social', code: medium === 'influencer' ? 'CREATOR10' : 'SOCIAL10'};
    };
    const offline = () => pick([{query:'',answer:'Farmers Market',code:'MARKET10'},{query:'',answer:'Word of Mouth',code:'FRIEND10'},{query:'?utm_source=friend_referral&utm_medium=referral&utm_campaign=demo_friends',answer:'Word of Mouth',code:'FRIEND10'}]);
    const total = Math.max(n, Math.round(n * (35.8 + random() * 0.8)));
    const digitalTotal = Math.round(total * 0.572);
    const digitalOrders = Math.max(1, Math.round(n * (0.55 + random() * 0.04)));
    const unknown = Math.floor(n * (0.04 + random() * 0.033));
    const sourced = n - unknown;
    const responses = Math.min(sourced, Math.max(sourced - digitalOrders, Math.ceil(n * (0.7074 + random() * 0.04))));
    const nonDigitalSourced = sourced - digitalOrders;
    const promoCount = Math.max(1, Math.ceil(n * (0.122 + random() * 0.014)));
    const digitalPromo = Math.min(digitalOrders, promoCount, Math.max(1, Math.ceil(digitalTotal * 0.002331)));
    const configs = [];
    for (let i = 0; i < digitalOrders; i++) configs.push({...social(), digital:true, responds:i < responses - nonDigitalSourced, promo:i < digitalPromo});
    for (let i = 0; i < n - digitalOrders; i++) {
      const known = i < nonDigitalSourced;
      configs.push({...offline(), ...(known ? {} : {query:''}), digital:false, responds:known, promo:i < promoCount - digitalPromo});
    }
    const baskets = [[['flight',1],['mango',1]],[['flight',1],['ghost',1]],[['ghost',3]],[['mango',2],['ghost',1]],[['original',4]],[['flight',1],['original',1]],[['chipotle',2],['ghost',1]]];
    const batch = uid('BATCH');
    const names = ['Alex','Jordan','Taylor','Morgan','Sam','Casey','Riley','Jamie','Avery','Cameron'];
    const orders = [], journeys = [];
    for (const [i, c] of shuffle(configs).entries()) {
      const at = days(), name = pick(names) + ' Demo ' + (i+1), email = 'buyer-'+batch.toLowerCase()+'-'+(i+1)+'@example.com';
      // The sample generator retains its existing Dataset 2 redemption proportions.
      let mini = beginJourney(blankState(), c.query, at, true, false);
      mini.sequence = next.sequence++;
      mini.cart = pick(baskets).map(([id,qty]) => ({id,qty}));
      if (c.promo) mini = applyCode(mini,c.code);
      const result = checkout(mini,{name,email,delivery:'pickup',answer:c.responds?c.answer:'No response'},at);
      result.order.generated = true;
      result.state.journeys[0].Customer_Type = 'Generated demo visitor';
      orders.push(result.order);
      journeys.push(result.state.journeys[0]);
    }
    for (let i = 0; i < total - n; i++) {
      const at = days(), c = i < digitalTotal - digitalOrders ? social() : offline();
      const r = beginJourney(blankState(),c.query,at,true,false).journeys[0];
      r.Customer_Type = 'Generated demo visitor';
      journeys.push(r);
    }
    next.orders = [...orders,...next.orders].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
    next.journeys.push(...journeys);
    const abandoned = Math.max(1,Math.round(n*0.25)), subscribed = Math.max(1,Math.round(n*0.2));
    const nonbuyers = journeys.filter(r=>!r.Converted);
    for (let i=0;i<abandoned;i++) next.cartContacts.push({name:pick(names)+' Demo',email:'cart-'+batch.toLowerCase()+'-'+(i+1)+'@example.com',journeyId:nonbuyers[i].Journey_ID,createdAt:days(),generated:true});
    for (let i=0;i<subscribed;i++) next.newsletter.push({name:pick(names)+' Demo',email:'news-'+batch.toLowerCase()+'-'+(i+1)+'@example.com',createdAt:days(),generated:true});
    return next;
  }

  function contact(fields) {
    const email = String(fields.email || '').trim().toLowerCase(), name = String(fields.name || '').trim().slice(0,100);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) throw Error('Enter a valid sample email address.');
    return {email,name:name || email.split('@')[0]};
  }
  function subscribe(state, fields, now = new Date().toISOString()) {
    const c = contact(fields), next = clone(state);
    next.newsletter = (next.newsletter || []).filter(x=>x.email.toLowerCase()!==c.email);
    next.newsletter.unshift({...c,createdAt:now});
    return next;
  }
  function saveCartContact(state, fields, now = new Date().toISOString()) {
    if (!state.cart.length) throw Error('Add an item to your cart first.');
    const c = contact(fields), next = clone(state);
    next.cartContacts = (next.cartContacts || []).filter(x=>x.email.toLowerCase()!==c.email);
    next.cartContacts.unshift({...c,journeyId:next.currentJourneyId,createdAt:now});
    return next;
  }
  const EMAIL_TEMPLATES = {
    purchased:{label:'Purchased',subject:'Thanks for your order!',body:'Thank you for shopping with Holy Fuego. We hope you enjoy your sauces. Let us know what you think!'},
    cart:{label:'Added to cart (not purchased)',subject:'Still thinking about your sauces?',body:'Your favorite sauces are waiting. Come back to the store when you are ready.'},
    newsletter:{label:'Newsletter subscribers',subject:'A little flavor for your inbox',body:'Thanks for joining our newsletter. Explore our latest sauces and upcoming offers.'}
  };
  function emailRecipients(state, segment) {
    if (!Object.hasOwn(EMAIL_TEMPLATES,segment)) throw Error('Choose a customer group.');
    const purchases = state.orders.filter(o=>o.status!=='Cancelled');
    const purchasedEmails = new Set(purchases.map(o=>o.email.toLowerCase()));
    const rows = segment==='purchased' ? purchases : segment==='cart' ? (state.cartContacts||[]).filter(c=>!purchasedEmails.has(c.email.toLowerCase())) : state.newsletter||[];
    return [...new Map(rows.map(c=>[c.email.toLowerCase(),{name:c.name,email:c.email.toLowerCase()}])).values()];
  }
  function sendDemoEmail(state, fields, now = new Date().toISOString()) {
    const group = fields.segment, all = emailRecipients(state,group);
    const recipients = fields.recipient==='all' ? all : all.filter(c=>c.email===fields.recipient);
    const subject = String(fields.subject||'').trim().slice(0,200), body = String(fields.body||'').trim().slice(0,5000);
    if (!recipients.length) throw Error('No matching recipients. Add a demo contact first.');
    if (!subject || !body) throw Error('Enter a subject and message.');
    const next = clone(state);
    next.emailHistory = [{id:uid('EMAIL'),segment:group,recipients,subject,body,createdAt:now},...(next.emailHistory||[])].slice(0,100);
    return {state:next,count:recipients.length};
  }

  // Clear demo analytics without resetting the customer cart, custom codes or real demo signups.
  function clearDemoOrders(state) {
    const next = clone(state);
    next.orders = [];
    next.journeys = [];
    next.currentJourneyId = null;
    if (next.promoOrigin === 'campaign') { next.promoCode = ''; next.promoOrigin = ''; }
    next.cartContacts = (next.cartContacts || []).filter(c => !c.generated).map(c => ({...c, journeyId:null}));
    next.newsletter = (next.newsletter || []).filter(c => !c.generated);
    return next;
  }
  const api = {
    clearDemoOrders, generateOrders, subscribe, saveCartContact, EMAIL_TEMPLATES, emailRecipients, sendDemoEmail,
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
    campaignPromo,
    beginJourney,
    checkout,
    updateStatus,
    updateAnswer
  };
  if (typeof module === 'object') module.exports = api;
  else root.Commerce = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
