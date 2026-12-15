import test from 'node:test';
import assert from 'node:assert/strict';
import { planCost, sameBreakdown, invoiceParams, nextExpiry } from '../src/utils/commerceV41.mjs';
test('Single jobs are separate purchases and credits are not prorated', () => {
  assert.equal(planCost({ kind: 'SINGLE', price: 50000 }, 3).base, 150000);
  const product = { price: 200000, kind: 'PACKAGE', credits: 5 };
  assert.deepEqual(planCost(product, 3), { base: 200000, unit: 40000, spare: 2, short: 0 });
  assert.equal(planCost(product, 6).short, 1);
  for (const n of [-1, 0, 1.2, 1000]) assert.equal(planCost(product, n), null);
  assert.equal(planCost({ ...product, credits: 0 }, 3), null);
});
test('A changed breakdown requires another review even for the same total', () => {
  const q = { price: 25000, discount: 1000, fee: 2000, amount: 26000, type: 'MIDTRANS', method: 'gopay' };
  assert.ok(sameBreakdown(q, { ...q }));
  assert.ok(!sameBreakdown(q, { ...q, discount: 1500, fee: 2500 }));
  assert.ok(!sameBreakdown(q, { ...q, price: 26000, discount: 2000 }));
});
test('Invoice filtering is independent from order status', () => {
  assert.deepEqual(invoiceParams('INVOICE'), { invoiceOnly: '1' });
  assert.deepEqual(invoiceParams('PAID'), { status: 'PAID' });
});
test('Earliest expiry can differ from local credit consumption priority', () => {
  const a = { expiresAt: '2027-02-01' },
    b = { expiresAt: '2027-01-01' };
  assert.equal(nextExpiry([a, b]), b);
  assert.equal(nextExpiry([]), null);
});
