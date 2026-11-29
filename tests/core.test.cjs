'use strict';

// Node's built-in test runner. No npm packages are required.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = fs.existsSync(path.join(__dirname, '../dist/core.js')) ? path.resolve(__dirname, '../dist') : path.resolve(__dirname, '..');
const E = require(path.join(root, 'core.js'));
const loaded = vm.runInNewContext(fs.readFileSync(path.join(root, 'data.js'), 'utf8') + '\nPROJECT_DATA;');
const D = JSON.parse(JSON.stringify(loaded));
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

function row(overrides = {}) {
  return {
    Journey_ID: 'J-test',
    Order_ID: 'O-test',
    Converted: 1,
    Session_Date: '2025-01-01',
    Campaign_Platform: 'instagram',
    UTM_Source: '',
    UTM_Medium: '',
    UTM_Campaign: '',
    Survey_Discovery_Channel: 'No response',
    Discount_Code_Used: 'No',
    Gross_Revenue_USD: 100,
    Discount_USD: 10,
    Net_Revenue_USD: 90,
    Touchpoint_Path: 'Paid Social > Influencer',
    Marketing_Channel: 'Paid Social',
    ...overrides
  };
}

test('Fixed datasets reproduce the six reported KPIs', () => {
  const expected = {
    Dataset1: {
      journeys: 1500,
      orders: 32,
      digital: 858,
      tagged: 515,
      evidence: 19,
      responses: 13,
      promo: 1,
      allPromo: 4,
      revenue: 1385.90
    },
    Dataset2: {
      journeys: 1500,
      orders: 41,
      digital: 858,
      tagged: 858,
      evidence: 38,
      responses: 29,
      promo: 2,
      allPromo: 5,
      revenue: 1811.82
    }
  };
  for (const [name, numbers] of Object.entries(expected)) {
    const actual = E.kpis(D[name]);
    for (const [key, value] of Object.entries(numbers)) assert.equal(actual[key], value, `${name}.${key}`);
    close(actual.tracking, 100 * numbers.tagged / 858);
    close(actual.coverage, 100 * numbers.responses / numbers.orders);
    close(actual.promoRate, 100 * numbers.promo / 858);
    assert.deepEqual(E.validate(D[name]).errors, []);
  }
});

test('Source evidence uses OR, so an order with two signals counts once', () => {
  const both = row({
    UTM_Source: 'instagram',
    UTM_Medium: 'paid_social',
    UTM_Campaign: 'spring',
    Survey_Discovery_Channel: 'Farmers Market'
  });
  assert.equal(E.kpis([both]).evidence, 1);
  assert.equal(E.kpis([both]).responses, 1);
  assert.equal(E.sourceChannel(both), 'Paid Social');
  assert.equal(both.Survey_Discovery_Channel, 'Farmers Market'); // The separate answer is preserved.
});

test('Missing tags stay in the digital denominator, including non-purchases', () => {
  const tagged = row({
    UTM_Source: 'instagram',
    UTM_Medium: 'paid_social',
    UTM_Campaign: 'spring'
  });
  const missing = row({
    Journey_ID: 'J2',
    Order_ID: null,
    Converted: 0,
    Gross_Revenue_USD: 0,
    Discount_USD: 0,
    Net_Revenue_USD: 0
  });
  const offline = row({
    Journey_ID: 'J3',
    Order_ID: 'O3',
    Campaign_Platform: 'Market booth'
  });
  const k = E.kpis([tagged, missing, offline]);
  assert.equal(k.digital, 2);
  assert.equal(k.tagged, 1);
  assert.equal(k.tracking, 50);
});

test('Tags require an eligible platform, matching source, allowed medium and campaign', () => {
  const good = row({
    UTM_Source: ' Instagram ',
    UTM_Medium: 'Paid_Social',
    UTM_Campaign: 'spring'
  });
  assert.equal(E.tags(good), true);
  for (const change of [{
      UTM_Source: 'facebook'
    }, {
      UTM_Medium: 'organic'
    }, {
      UTM_Campaign: ' '
    }, {
      Campaign_Platform: 'Market booth'
    }]) {
    assert.equal(E.tags({
      ...good,
      ...change
    }), false);
  }
});

test('Discovery answers accept case channels and exclude unclear answers', () => {
  for (const value of ['Other', 'Don’t recall', 'No response', '', null]) assert.equal(E.response(row({
    Survey_Discovery_Channel: value
  })), false);
  assert.equal(E.response(row({
    Survey_Discovery_Channel: ' farmers market '
  })), true);
});

test('Promo proxy counts digital code orders, not every order using a code', () => {
  const digital = row({
    Discount_Code_Used: 'Yes'
  });
  const offline = row({
    Journey_ID: 'J2',
    Order_ID: 'O2',
    Campaign_Platform: 'Market booth',
    Discount_Code_Used: 'Yes'
  });
  const nonBuyer = row({
    Journey_ID: 'J3',
    Order_ID: null,
    Converted: 0,
    Gross_Revenue_USD: 0,
    Discount_USD: 0,
    Net_Revenue_USD: 0
  });
  const k = E.kpis([digital, offline, nonBuyer]);
  assert.equal(k.promo, 1);
  assert.equal(k.allPromo, 2);
  assert.equal(k.promoRate, 50);
});

test('Empty denominators return null for the UI to display N/A', () => {
  const k = E.kpis([]);
  assert.equal(k.tracking, null);
  assert.equal(k.coverage, null);
  assert.equal(k.promoRate, null);
  assert.equal(k.orders, 0);
  assert.equal(k.revenue, 0);
});

test('KPI counts protect against duplicate IDs and validation flags the input', () => {
  const one = row();
  assert.equal(E.kpis([one, {
    ...one
  }]).orders, 1);
  assert.equal(E.kpis([one, {
    ...one
  }]).revenue, 90);
  const repeatedOrder = {
    ...one,
    Journey_ID: 'J2'
  };
  assert.equal(E.kpis([one, repeatedOrder]).orders, 1);
  assert.ok(E.validate([one, repeatedOrder]).errors.includes('Duplicate or missing order ID'));
  assert.ok(E.validate([one, {
    ...one
  }]).errors.includes('Duplicate or missing journey ID'));
});

test('Validation rejects broken amounts and non-purchase order records', () => {
  assert.ok(E.validate([row({
    Net_Revenue_USD: 95
  })]).errors.includes('Revenue does not reconcile'));
  assert.ok(E.validate([row({
    Gross_Revenue_USD: -1
  })]).errors.includes('Invalid money'));
  assert.ok(E.validate([row({
    Converted: 0
  })]).errors.includes('Non-purchase has order or revenue'));
  assert.equal(E.validate([row()]).errors.length, 0);
  assert.equal(E.validate([row()]).warnings.length, 2);
});

test('All twenty periods partition each dataset and reconcile orders and revenue', () => {
  for (const [name, start] of Object.entries({
      Dataset1: '2025-01-01',
      Dataset2: '2026-08-31'
    })) {
    const p = E.periods(D[name], start);
    assert.equal(p.length, 20);
    assert.equal(p.reduce((sum, x) => sum + x.journeys, 0), 1500);
    assert.equal(p.reduce((sum, x) => sum + x.orders, 0), E.kpis(D[name]).orders);
    close(p.reduce((sum, x) => sum + x.revenue, 0), E.kpis(D[name]).revenue);
    assert.equal(E.periodOf(D[name][0], start), 1);
  }
  assert.equal(E.periodOf(row({
    Session_Date: '2024-12-31'
  }), '2025-01-01'), null);
  assert.equal(E.periodOf(row({
    Session_Date: '2026-08-31'
  }), '2025-01-01'), null);
});

test('Five channel-credit views preserve the dataset total', () => {
  for (const rows of Object.values(D)) {
    for (const model of ['available', 'recorded', 'first', 'last', 'linear']) {
      const channels = E.channels(rows, model);
      close(channels.reduce((sum, x) => sum + x.revenue, 0), E.kpis(rows).revenue);
      close(channels.reduce((sum, x) => sum + x.orders, 0), E.kpis(rows).orders);
    }
  }
  const unknown = E.channels(D.Dataset1).find(x => x.name === 'Unknown');
  assert.equal(unknown.orders, 13);
  assert.equal(unknown.revenue, 592.68);
});

test('Saving one discovery answer changes evidence, not sales or revenue', () => {
  const working = structuredClone(D.Dataset1);
  const order = working.find(x => x.Order_ID === 'BASE-ORD-100005');
  assert.ok(order);
  assert.equal(E.evidence(order), false);
  order.Survey_Discovery_Channel = 'Farmers Market';
  const k = E.kpis(working);
  assert.equal(k.evidence, 20);
  assert.equal(k.responses, 14);
  assert.equal(k.coverage, 43.75);
  assert.equal(k.orders, 32);
  assert.equal(k.revenue, 1385.90);
  assert.equal(E.kpis(D.Dataset1).evidence, 19);
  assert.equal(E.kpis(D.Dataset2).evidence, 38);
});

test('CSV output quotes commas, quotes, missing values and newlines', () => {
  assert.equal(E.csv([{
    a: 'Hello, "team"',
    b: null
  }, {
    a: 'two\nlines',
    b: 2
  }]), '\uFEFF"a","b"\r\n"Hello, ""team""",""\r\n"two\nlines","2"');
  assert.equal(E.csv([]), '');
});
