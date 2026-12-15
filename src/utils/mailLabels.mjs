// Preserve the original API values on the filters.
const terms = new Map(Object.entries({
  AUTH: ['Akses akun', 'Account access'],
  NOTIFY: ['Notifikasi', 'Notifications'],
  NEWS: ['Berita', 'News'],
  ACCEPTED: ['Diterima penyedia', 'Accepted by provider'],
  SENT: ['Terkirim', 'Sent'],
  DELIVERED: ['Diterima server tujuan', 'Delivered'],
  DELIVERY_DELAYED: ['Pengiriman tertunda', 'Delivery delayed'],
  BOUNCED: ['Ditolak server tujuan', 'Bounced'],
  COMPLAINED: ['Dilaporkan sebagai spam', 'Spam complaint'],
  FAILED: ['Gagal', 'Failed'],
  SEND_FAILED: ['Gagal dikirim', 'Sending failed'],
  SUPPRESSED: ['Pengiriman diblokir', 'Suppressed'],
  SECURITY: ['Keamanan', 'Security'],
  BILLING: ['Tagihan', 'Billing'],
  ORDERS: ['Pesanan', 'Orders'],
  DEFAULT: ['Umum', 'General'],
  DAILY_REPORT: ['Laporan harian', 'Daily report'],
  APPLICATION_NEW: ['Lamaran baru', 'New application'],
  WEEKLY_JOBS: ['Lowongan mingguan', 'Weekly jobs'],
  COMPANY_VERIFY: ['Verifikasi perusahaan', 'Company verification'],
}));
export const mailLabel = (code, lang) => terms.get(code)?.[lang === 'en' ? 1 : 0] ?? (code || '—');
