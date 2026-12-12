import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultTaxValues, evaluateTax, normalizeTaxSearch, taxCalculators } from '../src/lib/taxCalculators.js';
import { grossFromNet, payroll, periods, progressivePit } from '../src/lib/taxRules.js';

const lookup = Object.fromEntries(taxCalculators.map((tool) => [tool.id, tool]));
const run = (id, inputs, year = 2027) => evaluateTax(lookup[id], { ...defaultTaxValues(lookup[id]), ...inputs }, year);
const n = (id, inputs, year) => {
  const result = run(id, inputs, year);
  assert.equal(result.state, 'result', id);
  return result.tax;
};

const examples = {
  salary: [347000, 347000], 'real-estate-transfer': [32000000, 32000000], 'securities-transfer': [250000, 250000],
  'capital-transfer': [67600000, 67600000], 'investment-income': [3000000, 3000000], 'digital-gold': [125000, 125000],
  winnings: [14000000, 14000000], 'inheritance-gifts': [26000000, 26000000], 'royalties-franchising': [7000000, 7000000],
  'other-assets': [2750000, 2750000], 'non-resident': [11000000, 11000000], 'vat-price': [800000, 1000000],
  'vat-credit': [27000000, 32000000], 'vat-revenue': [30000000, 30000000], 'vat-added-value': [7000000, 7000000],
  'household-business': [139600000, 139600000], 'corporate-income': [190400000, 190400000],
  'corporate-revenue': [18900000, 18900000], 'global-minimum': [6609400000, 6619200000],
  'foreign-contractor': [10803324, 10803324], excise: [91000000, 98000000], customs: [218580000, 218580000],
  'natural-resources': [43200000, 43200000], environmental: [0, 6000000], 'non-agricultural-land': [1368000, 1368000],
  'agricultural-land': [0, 0],
};
assert.equal(taxCalculators.length, 26);
assert.equal(Object.keys(lookup).length, 26);
for (const [id, [late26, y27]] of Object.entries(examples)) {
  test(id + ' — example in both periods', () => {
    assert.ok(lookup[id].legal.length > 0);
    assert.equal(n(id, lookup[id].example, 2026), late26);
    assert.equal(n(id, lookup[id].example, 2027), y27);
  });
}

test('TNCN progressive band boundaries and gross/net at cap and rounding edges', () => {
  for (const [base, expected] of [[0, 0], [10e6, .5e6], [30e6, 2.5e6], [60e6, 8.5e6], [100e6, 20.5e6], [110e6, 24e6]]) {
    assert.equal(progressivePit(base).reduce((acc, b) => acc + b.tax, 0), expected);
  }
  for (const period of Object.values(periods)) {
    for (const insuranceBase of [undefined, 6200000]) {
      const a = { core: true, ui: true, dependants: 1, other: 300000, exempt: 240000, region: 0, insuranceBase };
      for (const point of [10000000, 21700000, 50600000, 106200000, 114000000, 500000000]) {
        for (let delta = -10; delta <= 10; delta++) {
          const tax = payroll(point + delta, a, period);
          assert.equal(grossFromNet(tax.net, a, period).net, tax.net);
        }
      }
    }
  }
});

test('VAT arithmetic, period boundary, credit carry and direct reduction', () => {
  assert.equal(n('vat-price', { amount: '10.800.000', mode: 'inc', vatRate: 'reduced' }, 2026), 800000);
  assert.equal(n('vat-price', { amount: '11,000,000', mode: 'inc', vatRate: 'reduced' }, 2027), 1000000);
  const carry = run('vat-credit', { sales10: 1e6, input: 250000 });
  assert.equal(carry.tax, 0);
  assert.equal(carry.rows[2].value, 150000);
  assert.equal(n('vat-revenue', { amount: 1e6, activity: 'service', reduced: true }, 2026), 40000);
  assert.equal(n('vat-revenue', { amount: 1e6, activity: 'service', reduced: true }, 2027), 50000);
  assert.equal(n('vat-revenue', { amount: 1e6, activity: 'service', small: true }), 0);
});

test('household revenue, method election and 30% reduction thresholds', () => {
  assert.equal(n('household-business', { amount: 1e9 }), 0);
  assert.equal(n('household-business', { amount: '1.200.000.000', activity: 'service' }), 62800000);
  assert.equal(run('household-business', { amount: 4e9 }, 2026).state, 'blocked');
  assert.equal(n('household-business', { amount: 4e9 }, 2027), 50500000);
  assert.equal(run('household-business', { amount: 10000000001 }, 2027).state, 'blocked');
  assert.equal(run('household-business', { amount: 1.2e9, activity: 'digital' }).field, 'manualVat');
  assert.equal(n('household-business', { amount: '1.200.000.000', activity: 'digital', manualVat: 3 }), 43000000);
});

test('CIT thresholds are based on prior-year turnover; relief on current-year turnover', () => {
  for (const [previous, expected] of [[3e9, 150000000], [3000000001, 170000000], [50e9, 170000000], [50000000001, 200000000]]) {
    assert.equal(n('corporate-income', { amount: 1e9, previous }), expected);
  }
  assert.equal(n('corporate-income', { amount: 8e9, expenses: 7e9, previous: 9e9, relief: true, incentive: 20000000 }), 105000000);
  assert.equal(run('corporate-income', { amount: 10e9, other: 1, previous: 2e9, relief: true }).state, 'blocked');
  assert.equal(run('corporate-revenue', { total: 4e9, amount: 2e9, eligible: true }).state, 'blocked');
});

test('assessed assets, taxable gifts and per-ticket thresholds', () => {
  assert.equal(n('capital-transfer', { amount: 1e9, unknown: true }), 20000000);
  assert.equal(n('inheritance-gifts', { amount: 30e6, kind: 'other', exempt: true }), 1000000);
  assert.equal(n('inheritance-gifts', { amount: 30e6, kind: 'property', exempt: true }), 0);
  assert.equal(n('winnings', { awards: [{ value: 18e6, count: 5 }, { value: 23e6, count: 2 }] }), 600000);
  assert.equal(run('digital-gold', { kind: 'gold' }).state, 'blocked');
});

test('contractor examples require an explicit CIT basis and reconcile net plus taxes', () => {
  assert.equal(run('foreign-contractor', { amount: 100e6 }).state, 'blocked');
  const ex = { amount: 100e6, mode: 'net', activity: 'service' };
  assert.equal(n('foreign-contractor', { ...ex, citBasis: 'without-vat' }), 10803324);
  assert.equal(n('foreign-contractor', { ...ex, citBasis: 'with-vat' }), 11111112);
  assert.equal(n('foreign-contractor', { ...ex, activity: 'interest' }), 5263158);
  assert.equal(n('foreign-contractor', { ...ex, mode: 'gross', citBasis: 'without-vat' }), 9750000);
  assert.equal(n('foreign-contractor', { ...ex, mode: 'gross', citBasis: 'with-vat' }), 10000000);
});

test('excise dates, battery EVs, mixed tax and land bands', () => {
  assert.equal(n('excise', { product: 'ev9', amount: 1e9 }), 30000000);
  assert.equal(n('excise', { product: 'petrol', amount: 1e9 }), 0);
  assert.equal(n('excise', { product: 'petrol', amount: 1e9, fuelPeriod: 'after' }), 100000000);
  assert.equal(n('excise', { product: 'cigarettes', amount: 1000000, packs: 100 }), 950000);
  assert.equal(n('excise', { product: 'cigarettes', amount: 1950000, packs: 100, mode: 'inc' }), 950000);
  assert.equal(n('non-agricultural-land', { kind: 'unused', area: 100, price: 1e6, timing: 'h1' }), 150000);
  assert.equal(n('non-agricultural-land', { kind: 'unused', area: 100, price: 1e6, timing: 'h2' }), 200000);
  assert.equal(n('non-agricultural-land', { area: 500, price: 1e6, limit: 100 }), 390000);
});

test('unknown numeric values never silently become zero or lead to an unbounded result', () => {
  assert.equal(run('vat-price', { amount: '1,2,3' }).state, 'invalid');
  assert.equal(run('vat-price', { amount: '-1' }).state, 'invalid');
  assert.equal(run('vat-price', { amount: '' }).state, 'empty');
  assert.equal(run('vat-price', { amount: '1e6' }).state, 'invalid');
  assert.equal(run('natural-resources', { kind: 'oil', daily: 1e10, days: 366, price: 9e14 }).state, 'overflow');
  assert.equal(normalizeTaxSearch('Thuế Nhà Thầu'), 'thue nha thau');
});
