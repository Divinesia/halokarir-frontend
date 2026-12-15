// Only known filters can be forwarded to the admin list endpoints.
export const queues = [
  [
    'jobs',
    'jobs.view',
    '/admin/loker/jobs',
    'PENDING_REVIEW',
    '/admin/lowongan',
    'Pengajuan lowongan',
    'Vacancies awaiting review',
  ],
  [
    'companies',
    'companies.view',
    '/admin/loker/companies',
    'PENDING',
    '/admin/perusahaan',
    'Verifikasi perusahaan',
    'Company verification',
  ],
  [
    'manual',
    'transactions.view',
    '/admin/loker/publication/list/orders',
    'MANUAL_REVIEW',
    '/admin/transaksi',
    'Bukti transfer',
    'Transfer receipts',
  ],
  [
    'paidReview',
    'transactions.view',
    '/admin/loker/publication/list/orders',
    'PAID_REVIEW',
    '/admin/transaksi',
    'Pembayaran perlu diperiksa',
    'Payments needing review',
  ],
];
export function allowed(access, code) {
  const codes = Array.isArray(access?.permissions) ? access.permissions : [];
  return access?.isSuperAdmin === true || codes.includes('*') || codes.includes(code);
}
export function visibleQueues(access, demo = false) {
  return queues.filter(([, code]) => allowed(access, code) && !(demo && code === 'transactions.view'));
}
export function queuePath(row) {
  return row[4] + '?status=' + row[3];
}
const statuses = {
  jobs: [
    'PENDING_REVIEW',
    'AWAITING_PAYMENT',
    'DRAFT',
    'PUBLISHED',
    'CLOSED',
    'EXPIRED',
    'REVISION_REQUIRED',
    'REJECTED',
    'DELETED',
  ],
  companies: ['PENDING', 'VERIFIED', 'REVISION_REQUIRED', 'UNVERIFIED', 'SUSPENDED', 'REJECTED'],
  orders: [
    'INITIALIZING',
    'PENDING',
    'CHECKOUT_UNKNOWN',
    'MANUAL_PENDING',
    'MANUAL_REVIEW',
    'PAID',
    'PAID_REVIEW',
    'FAILED',
    'REVERSED',
  ],
};
export function queueStatus(module, params) {
  const value = params.get('status');
  if (value === null && module === 'companies') return 'PENDING';
  return statuses[module]?.includes(value) ? value : '';
}
export function menuMatches(query, label, group) {
  const text = (group + ' ' + label).toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((part) => text.includes(part));
}
export function moduleCode(path) {
  const route = path.replace(/\/$/, '');
  if (route === '/admin/lowongan') return 'jobs.view';
  if (/^\/admin\/lowongan\/(baru|edit\/[^/]+)$/.test(route)) return 'jobs.update';
  if (route === '/admin/perusahaan') return 'companies.view';
  if (route === '/admin/transaksi') return 'transactions.view';
  return null;
}
