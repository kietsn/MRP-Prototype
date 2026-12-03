'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = fs.existsSync(path.join(__dirname, '../dist/commerce.js')) ? path.resolve(__dirname, '../dist') : path.resolve(__dirname, '..');
const C = require(path.join(root, 'commerce.js'));
const E = require(path.join(root, 'core.js'));
const vm = require('node:vm');
const D = vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + '\nPROJECT_DATA;');
const NOW = '2026-11-27T16:30:00Z';
const fields = {
  name: 'Alex Demo',
  email: 'alex@example.com',
  delivery: 'pickup'
};
const tagged = '?utm_source=instagram&utm_medium=paid_social&utm_campaign=winter_sauce';

function cart(id = 'mango', qty = 2) {
  return C.updateCart(C.beginJourney(C.blankState(), '', NOW), id, qty);
}

test('Cart quantities and catalog stock are validated without mutating the input', () => {
  const initial = C.blankState(),
    next = C.updateCart(initial, 'mango', 2);
  assert.deepEqual(initial.cart, []);
  assert.deepEqual(next.cart, [{
    id: 'mango',
    qty: 2
  }]);
  assert.deepEqual(C.updateCart(next, 'mango', 0).cart, []);
  for (const q of [-1, 1.5, 11, 'bad']) assert.throws(() => C.updateCart(next, 'mango', q));
  assert.throws(() => C.updateCart(next, 'missing', 1));
});
test('Promo codes normalize, replace rather than stack, and use integer cents', () => {
  const s = C.applyCode(cart(), ' social10 '),
    t = C.totals(s);
  assert.equal(s.promoCode, 'SOCIAL10');
  assert.equal(t.subtotal, 2800);
  assert.equal(t.discount, 280);
  assert.equal(t.total, 3015);
  assert.equal(C.totals(C.applyCode(s, 'FRIEND10')).discount, 280);
  assert.equal(C.totals(C.applyCode(s, '')).discount, 0);
  assert.throws(() => C.applyCode(s, 'FAKECODE'));
});
test('Shipping uses the discounted threshold, pickup is free, empty carts charge nothing', () => {
  const s = cart('original', 3);
  assert.equal(C.totals(s).shipping, 0);
  assert.equal(C.totals(C.applyCode(s, 'MARKET10')).shipping, 495);
  assert.equal(C.totals(s, 'pickup').shipping, 0);
  assert.equal(C.totals(C.blankState()).total, 0);
});
test('A repeated view reuses its active journey; a new tagged campaign creates a separate one', () => {
  const a = C.beginJourney(C.blankState(), tagged, NOW);
  const b = C.beginJourney(a, tagged, NOW);
  assert.equal(b.journeys.length, 1);
  assert.equal(b.currentJourneyId, a.currentJourneyId);
  const c = C.beginJourney(b, tagged, NOW, true);
  assert.equal(c.journeys.length, 2);
  const d = C.beginJourney(c, '?utm_source=facebook&utm_medium=influencer&utm_campaign=next', NOW);
  assert.equal(d.journeys.length, 3);
  assert.equal(E.tags(d.journeys[2]), true);
  assert.equal(E.sourceChannel(d.journeys[2]), 'Influencer');
});
test('A checkout creates one 30-field journey/order with reconciled money and clears the cart', () => {
  const s = C.applyCode(cart(), 'SOCIAL10'),
    out = C.checkout(s, fields, NOW),
    r = out.state.journeys[0];
  assert.equal(out.order.id, 'DEMO-1001');
  assert.equal(out.order.units, 2);
  assert.equal(out.order.total, 2520);
  assert.equal(out.order.journeyId, r.Journey_ID);
  assert.equal(Object.keys(r).length, 30);
  assert.deepEqual(Object.keys(r).sort(), Object.keys(D.Dataset1[0]).sort());
  assert.equal(r.Gross_Revenue_USD, 28);
  assert.equal(r.Discount_USD, 2.8);
  assert.equal(r.Net_Revenue_USD, 25.2);
  assert.deepEqual(E.validate(out.state.journeys).errors, []);
  assert.deepEqual(out.state.cart, []);
  assert.equal(out.state.promoCode, '');
  assert.equal(out.state.currentJourneyId, null);
  assert.equal(s.orders.length, 0);
  assert.throws(() => C.checkout(out.state, fields, NOW), /empty/);
});
test('Realistic shipping totals stay separate from the product revenue KPI', () => {
  const out = C.checkout(cart('original', 1), {
    ...fields,
    delivery: 'ship',
    address: '123 Demo Lane',
    city: 'Austin',
    postal: '78701'
  }, NOW);
  assert.equal(out.order.total, 1695);
  assert.equal(out.order.shipping, 495);
  assert.equal(E.kpis(out.state.journeys).revenue, 12);
});
test('A post-purchase answer improves evidence without adding sales or revenue', () => {
  const first = C.checkout(cart(), fields, NOW),
    initial = E.kpis(first.state.journeys);
  assert.equal(initial.orders, 1);
  assert.equal(initial.evidence, 0);
  assert.equal(initial.responses, 0);
  const saved = C.updateAnswer(first.state, first.order.id, 'Farmers Market'),
    k = E.kpis(saved.journeys);
  assert.equal(k.evidence, 1);
  assert.equal(k.responses, 1);
  assert.equal(k.coverage, 100);
  assert.equal(k.orders, initial.orders);
  assert.equal(k.revenue, initial.revenue);
  assert.equal(E.kpis(C.updateAnswer(saved, first.order.id, 'Other').journeys).responses, 0);
  assert.throws(() => C.updateAnswer(saved, first.order.id, 'Invented channel'));
});
test('A tagged and discounted checkout feeds all six KPIs; two source signals count once', () => {
  let s = C.beginJourney(C.blankState(), tagged, NOW);
  s = C.updateCart(s, 'mango', 2);
  s = C.applyCode(s, 'SOCIAL10');
  const out = C.checkout(s, {
      ...fields,
      answer: 'Paid Social'
    }, NOW),
    k = E.kpis(out.state.journeys);
  assert.equal(k.orders, 1);
  assert.equal(k.evidence, 1);
  assert.equal(k.digital, 1);
  assert.equal(k.tagged, 1);
  assert.equal(k.tracking, 100);
  assert.equal(k.coverage, 100);
  assert.equal(k.promoRate, 100);
  assert.equal(k.revenue, 25.2);
  assert.equal(out.state.journeys[0].UTM_Campaign, 'winter_sauce');
});
test('Cancellation restores stock, retains an audit record, and removes sales from KPIs', () => {
  const out = C.checkout(cart('ghost', 3), fields, NOW);
  assert.equal(C.available(out.state, 'ghost'), 15);
  const cancelled = C.updateStatus(out.state, out.order.id, 'Cancelled');
  assert.equal(cancelled.orders.length, 1);
  assert.equal(cancelled.orders[0].status, 'Cancelled');
  assert.equal(C.available(cancelled, 'ghost'), 18);
  assert.equal(E.kpis(cancelled.journeys).orders, 0);
  assert.equal(E.kpis(cancelled.journeys).revenue, 0);
  assert.deepEqual(E.validate(cancelled.journeys).errors, []);
  assert.throws(() => C.updateStatus(cancelled, out.order.id, 'New'));
  assert.throws(() => C.updateAnswer(cancelled, out.order.id, 'Paid Social'));
});
test('An order follows New → Preparing → Shipped and cannot skip ahead or reopen', () => {
  const out = C.checkout(cart(), fields, NOW);
  assert.throws(() => C.updateStatus(out.state, out.order.id, 'Shipped'));
  const prepared = C.updateStatus(out.state, out.order.id, 'Preparing');
  const shipped = C.updateStatus(prepared, out.order.id, 'Shipped');
  assert.equal(shipped.orders[0].status, 'Shipped');
  assert.throws(() => C.updateStatus(shipped, out.order.id, 'Cancelled'));
  assert.throws(() => C.updateStatus(shipped, 'missing', 'New'));
});
test('Checkout checks stock again, including stale carts after earlier purchases', () => {
  let s = C.checkout(cart('ghost', 10), fields, NOW).state;
  assert.equal(C.available(s, 'ghost'), 8);
  assert.throws(() => C.updateCart(s, 'ghost', 9));
  s.cart = [{
    id: 'ghost',
    qty: 9
  }];
  assert.throws(() => C.checkout(s, fields, NOW), /available/);
});
test('Invalid contact and shipping fields cannot create orders', () => {
  const s = cart();
  for (const change of [{
      name: ''
    }, {
      email: 'not-email'
    }, {
      delivery: 'ship'
    }, {
      delivery: 'ship',
      address: 'x',
      city: 'x',
      postal: 'abcde'
    }]) assert.throws(() => C.checkout(s, {
    ...fields,
    ...change
  }, NOW));
  assert.equal(s.orders.length, 0);
});
test('Independent visits and multiple orders keep unique IDs and non-buyers in the data', () => {
  let s = C.beginJourney(C.blankState(), tagged, NOW);
  s = C.beginJourney(s, '', NOW, true);
  s = C.updateCart(s, 'original', 1);
  s = C.checkout(s, fields, NOW).state;
  s = C.beginJourney(s, tagged, NOW);
  s = C.updateCart(s, 'mango', 1);
  s = C.checkout(s, fields, NOW).state;
  assert.equal(s.orders.length, 2);
  assert.equal(s.journeys.length, 3);
  assert.equal(new Set(s.journeys.map(r => r.Journey_ID)).size, 3);
  assert.equal(s.orders[0].id, 'DEMO-1002');
  assert.equal(E.kpis(s.journeys).digital, 2);
  assert.equal(E.kpis(s.journeys).orders, 2);
  assert.deepEqual(E.validate(s.journeys).errors, []);
});
test('Demo operations leave both fixed datasets byte-for-byte unchanged', () => {
  const before = JSON.stringify(D);
  const out = C.checkout(cart(), fields, NOW);
  C.updateAnswer(out.state, out.order.id, 'Influencer');
  C.updateStatus(out.state, out.order.id, 'Cancelled');
  assert.equal(JSON.stringify(D), before);
});

test('Owner codes work in older carts and track only uncancelled checkouts', () => {
  const oldCart = cart();
  delete oldCart.customCodes;
  const offer = {code: ' summer15 ', percent: '15', channel: 'Paid Social'};
  const created = C.createCode(oldCart, offer);
  const report = state => C.promoReport(state).find(p => p.code === 'SUMMER15');
  assert.throws(() => C.createCode(created, offer), /already exists/);
  assert.throws(() => C.createCode(created, {...offer, code: 'SOCIAL10'}), /already exists/);
  for (const percent of [0, 101, 2.5]) assert.throws(() => C.createCode(oldCart, {...offer, percent}));
  const applied = C.applyCode(JSON.parse(JSON.stringify(created)), 'summer15');
  assert.equal(report(applied).uses, 0);
  const {order, state} = C.checkout(applied, fields, NOW);
  assert.equal(order.discount, 420);
  assert.deepEqual(report(state), {code: 'SUMMER15', channel: 'Paid Social', percent: 15, uses: 1, discount: 420, net: 2380});
  assert.equal(E.kpis(state.journeys).evidence, 0);
  const cancelled = report(C.updateStatus(state, order.id, 'Cancelled'));
  assert.deepEqual([cancelled.uses, cancelled.discount, cancelled.net], [0, 0, 0]);
});


test('Friend referral links record Word of Mouth without changing the social-platform KPI scope', () => {
  const referral = '?utm_source=friend_referral&utm_medium=referral&utm_campaign=shared_link';
  const s = C.updateCart(C.beginJourney(C.blankState(), referral, NOW), 'mango', 1);
  const out = C.checkout(s, {...fields, cardNumber: '4242 4242 4242 4242', cvv: '123'}, NOW);
  const r = out.state.journeys[0];
  assert.equal(r.Campaign_Platform, 'friend_referral');
  assert.equal(E.sourceChannel(r), 'Word of Mouth');
  assert.equal(E.evidence(r), true);
  assert.equal(E.digital(r), false);
  assert.equal(E.kpis([r]).evidence, 1);
  assert.equal(E.kpis([r]).tracking, null);
  assert.equal(E.evidence({...r, UTM_Medium: 'paid_social'}), false);
  assert.equal(E.evidence({...r, UTM_Campaign: ''}), false);
  assert.equal(JSON.stringify(out.state).includes('4242 4242 4242 4242'), false);
  assert.equal(Object.hasOwn(out.order, 'cvv'), false);
});


test('Demo promo conversion includes direct and referral codes, but fixed proxy stays digital-only', () => {
  const direct = C.checkout(C.applyCode(cart(), 'SOCIAL10'), fields, NOW);
  let s = direct.state;
  assert.equal(E.kpis(s.journeys, true).promoRate, 100);
  assert.equal(E.kpis(s.journeys).promoRate, null);
  s = C.beginJourney(s, '?utm_source=friend_referral&utm_medium=referral&utm_campaign=shared_link', NOW, true);
  s = C.updateCart(s, 'original', 1);
  const referral = C.checkout(C.applyCode(s, 'FRIEND10'), fields, NOW);
  s = C.beginJourney(referral.state, '', NOW, true);
  s = C.updateCart(s, 'original', 1);
  const plain = C.checkout(s, fields, NOW);
  assert.equal(E.kpis(plain.state.journeys, true).allPromo, 2);
  assert.equal(E.kpis(plain.state.journeys, true).promoRate, 100 * 2 / 3);
  assert.equal(E.kpis(plain.state.journeys, true).tracking, null);
  const cancelled = C.updateStatus(plain.state, referral.order.id, 'Cancelled');
  assert.equal(E.kpis(cancelled.journeys, true).promoRate, 100 / 3);
});

test('Generated demo batches approximate Dataset 2, replace only synthetic data and do not use inventory', () => {
  const manual = C.checkout(cart('original',1), fields,NOW).state;
  const stock = C.available(manual,'original');
  for(const n of [1,41,100]) {
    const s = C.generateOrders(manual,n,NOW,()=>0.4);
    const generated = s.journeys.filter(r=>r.Customer_Type==='Generated demo visitor');
    const k = E.kpis(generated,true);
    assert.equal(k.orders,n);
    assert.ok(k.tracking>=99);
    assert.ok(k.coverage>=70);
    assert.ok(k.evidence/n>=0.92);
    assert.ok(k.promoRate>=0.32);
    assert.equal(C.available(s,'original'),stock);
    assert.equal(E.validate(s.journeys).errors.length,0);
    const replaced = C.generateOrders(s,3,NOW,()=>0.6);
    assert.equal(replaced.orders.length,4);
    assert.equal(replaced.orders.filter(o=>!o.generated).length,1);
  }
  assert.throws(()=>C.generateOrders(manual,101,NOW));
});
test('Email groups deduplicate contacts, exclude converted carts, and simulate delivery only',()=>{
  let s = C.saveCartContact(cart(),{email:'buyer@example.com'},NOW);
  s = C.subscribe(s,{email:'news@example.com'},NOW);
  s = C.subscribe(s,{email:'NEWS@example.com'},NOW);
  assert.equal(C.emailRecipients(s,'cart').length,1);
  assert.equal(C.emailRecipients(s,'newsletter').length,1);
  s = C.checkout(s,{...fields,email:'buyer@example.com'},NOW).state;
  assert.equal(C.emailRecipients(s,'cart').length,0);
  assert.equal(C.emailRecipients(s,'purchased').length,1);
  const sent = C.sendDemoEmail(s,{segment:'newsletter',recipient:'all',subject:'Hello',body:'Demo message'},NOW);
  assert.equal(sent.count,1);
  assert.equal(sent.state.emailHistory[0].recipients[0].email,'news@example.com');
  assert.throws(()=>C.sendDemoEmail(s,{segment:'cart',recipient:'all',subject:'Hello',body:'Demo'}));
});


test('Clear demo orders resets manual and generated analytics without resetting cart or contacts', () => {
  let s = C.checkout(cart('original',1), fields,NOW).state;
  s = C.generateOrders(s,3,NOW);
  s = C.subscribe(s,{email:'manual@example.com'},NOW);
  s = C.updateCart(s,'mango',1);
  s = C.createCode(s,{code:'CLEAR15',percent:15,channel:'Paid Social'});
  s = C.sendDemoEmail(s,{segment:'newsletter',recipient:'manual@example.com',subject:'Hello',body:'Demo'},NOW).state;
  const cleared = C.clearDemoOrders(s);
  assert.equal(cleared.orders.length,0);
  assert.equal(cleared.journeys.length,0);
  assert.equal(cleared.currentJourneyId,null);
  assert.equal(E.kpis(cleared.journeys,true).orders,0);
  assert.equal(E.kpis(cleared.journeys,true).revenue,0);
  assert.equal(C.available(cleared,'original'),C.product('original').stock);
  assert.equal(cleared.newsletter.length,1);
  assert.equal(cleared.emailHistory.length,1);
  assert.equal(cleared.cart.length,1);
  assert.equal(cleared.customCodes[0].code,'CLEAR15');
  assert.equal(s.orders.length,4);
  assert.equal(C.checkout(cleared,fields,NOW).state.orders.length,1);
});

test('Farmers Market QR journeys provide source evidence without entering the social tracking denominator', () => {
  const query = '?utm_source=farmers_market&utm_medium=qr&utm_campaign=market_booth';
  const s = C.updateCart(C.beginJourney(C.blankState(),query,NOW,true),'mango',1);
  const out = C.checkout(s,fields,NOW);
  const row = out.state.journeys[0], k = E.kpis([row],true);
  assert.equal(row.Campaign_Platform,'farmers_market_qr');
  assert.equal(E.sourceChannel(row),'Farmers Market');
  assert.equal(E.marketQrTags(row),true);
  assert.equal(k.evidence,1);
  assert.equal(k.responses,0);
  assert.equal(k.digital,0);
  assert.equal(k.tracking,null);
  assert.equal(E.channels([row],'available').find(c=>c.name==='Farmers Market').revenue,12.6);
  assert.equal(E.marketQrTags({...row,UTM_Campaign:''}),false);
  assert.equal(E.marketQrTags({...row,UTM_Medium:'paid_social'}),false);
  assert.deepEqual(E.validate([row]).errors,[]);
});
test('Market QR library generates a valid-sized SVG matrix locally', () => {
  const QR = require(path.join(root,'qrcode.js'));
  const qr = QR(0,'M');
  qr.addData('https://mrp-prototype-bepy.onrender.com/?utm_source=farmers_market&utm_medium=qr&utm_campaign=market_booth#shop');
  qr.make();
  assert.ok(qr.getModuleCount()>=21);
  assert.equal(qr.isDark(0,0),true);
  assert.match(qr.createSvgTag(5,20),/<svg/);
});

test('Valid campaign links apply their matching codes and record the actual discount', () => {
  for (const [source,medium,code] of [['instagram','paid_social','SOCIAL10'],['facebook','paid_social','SOCIAL10'],['tiktok','paid_social','SOCIAL10'],['instagram','influencer','CREATOR10'],['facebook','influencer','CREATOR10'],['tiktok','influencer','CREATOR10'],['friend_referral','referral','FRIEND10'],['farmers_market','qr','MARKET10']]) {
    const query = '?utm_source='+source+'&utm_medium='+medium+'&utm_campaign=test_offer';
    const s = C.updateCart(C.beginJourney(C.blankState(),query,NOW),'mango',1);
    assert.equal(s.promoCode,code);
    assert.equal(s.promoOrigin,'campaign');
    assert.equal(C.totals(s).discount,140);
    const {state,order} = C.checkout(s,fields,NOW);
    assert.equal(order.promoCode,code);
    assert.equal(order.net,1260);
    assert.equal(state.journeys[0].Discount_Code_Used,'Yes');
    assert.equal(E.kpis(state.journeys,true).promoRate,100);
    assert.equal(C.promoReport(state).find(p=>p.code===code).uses,1);
    assert.equal(state.promoCode,'');
    assert.equal(state.promoOrigin,'');
  }
});
test('Campaign discounts are not reapplied on rerender, do not stack, and do not leak to unrelated journeys', () => {
  let s = C.beginJourney(C.blankState(),tagged,NOW);
  s = C.applyCode(s,'');
  assert.equal(C.beginJourney(s,tagged,NOW).promoCode,'');
  s = C.applyCode(s,'FRIEND10');
  assert.equal(C.beginJourney(s,tagged,NOW).promoCode,'FRIEND10');
  s = C.beginJourney(s,'?utm_source=facebook&utm_medium=influencer&utm_campaign=new_offer',NOW);
  assert.equal(s.promoCode,'CREATOR10');
  assert.equal(C.beginJourney(s,'',NOW,true).promoCode,'');
  for (const query of ['', '?utm_source=instagram&utm_medium=paid_social', '?utm_source=unknown&utm_medium=paid_social&utm_campaign=test', '?utm_source=friend_referral&utm_medium=influencer&utm_campaign=test']) {
    assert.equal(C.beginJourney(C.blankState(),query,NOW).promoCode,'');
  }
  assert.equal(C.clearDemoOrders(s).promoCode,'');
});
test('Generated sample redemption proportions stay unchanged by campaign offers', () => {
  const s = C.generateOrders(C.blankState(),41,NOW,()=>0.4);
  const k = E.kpis(s.journeys,true);
  assert.ok(k.allPromo>=5 && k.allPromo<=6);
  assert.equal(k.promo,2);
});
