import test from 'node:test';
import assert from 'node:assert/strict';
import {
  visibleQueues,
  queueStatus,
  queuePath,
  menuMatches,
  moduleCode,
  allowed,
} from '../src/utils/adminQueues.mjs';
test('Every task opens the same filter as the count and requires its module permission', () => {
  const rows = visibleQueues({ isSuperAdmin: true });
  assert.equal(rows.length, 4);
  for (const row of rows) {
    const link = new URL(queuePath(row), 'https://example.test');
    assert.equal(moduleCode(link.pathname), row[1]);
    const key = row[1] === 'transactions.view' ? 'orders' : row[0];
    assert.equal(queueStatus(key, link.searchParams), row[3]);
  }
});
test('Read permissions never enable job or document changes and demo is excluded from payments', () => {
  const access = { permissions: ['jobs.view', 'companies.view', 'transactions.view'] };
  assert.equal(visibleQueues(access, true).length, 2);
  assert.equal(allowed(access, moduleCode('/admin/lowongan/edit/9')), false);
  assert.equal(allowed(access, 'companies.update'), false);
  assert.equal(visibleQueues({ permissions: ['settings.view'] }).length, 0);
  assert.equal(visibleQueues({ permissions: ['*'] }).length, 4);
});
test('Unknown filters cannot be forwarded. All companies is distinct from the default queue', () => {
  assert.equal(queueStatus('companies', new URLSearchParams()), 'PENDING');
  assert.equal(queueStatus('companies', new URLSearchParams('status=ALL')), '');
  assert.equal(queueStatus('orders', new URLSearchParams('status=foo')), '');
  assert.equal(queueStatus('jobs', new URLSearchParams('status=PAID_REVIEW')), '');
});
test('Menu search accepts multiple partial words and section names', () => {
  assert.ok(menuMatches('  VERIF   opera ', 'Verifikasi perusahaan', 'Operasional'));
  assert.ok(!menuMatches('transaksi', 'Verifikasi perusahaan', 'Operasional'));
});
