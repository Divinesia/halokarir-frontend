import { CreditCard, Landmark, Receipt, Smartphone, Store } from 'lucide-react';

export const PAYMENT_CATEGORIES = [
  { id: 'va', title: { id: 'Transfer Bank', en: 'Bank Transfer' }, icon: Landmark, methods: ['bca_va', 'permata_va', 'bni_va', 'bri_va', 'echannel', 'cimb_va', 'danamon_va', 'bsi_va', 'seabank_va', 'saqu_va', 'other_va'] },
  { id: 'ewallet', title: { id: 'E-Wallet & QRIS', en: 'E-Wallet & QRIS' }, icon: Smartphone, methods: ['gopay', 'shopeepay', 'other_qris', 'dana', 'ovo'] },
  { id: 'credit_card', title: { id: 'Kartu Kredit / Debit', en: 'Credit / Debit Card' }, icon: CreditCard, methods: ['credit_card', 'google_pay'] },
  { id: 'minimarket', title: { id: 'Minimarket', en: 'Convenience Store' }, icon: Store, methods: ['indomaret', 'alfamart'] },
  { id: 'cardless', title: { id: 'Kredit Tanpa Kartu', en: 'Cardless Credit' }, icon: Receipt, methods: ['kredivo', 'akulaku'] },
  { id: 'manual', title: { id: 'Transfer Manual', en: 'Manual Transfer' }, icon: Landmark, methods: ['manual_transfer'] },
];

export const PAYMENT_METHOD_LABELS = {
  bca_va: { id: 'BCA Virtual Account', en: 'BCA Virtual Account' },
  permata_va: { id: 'Permata Virtual Account', en: 'Permata Virtual Account' },
  bni_va: { id: 'BNI Virtual Account', en: 'BNI Virtual Account' },
  bri_va: { id: 'BRI Virtual Account', en: 'BRI Virtual Account' },
  echannel: { id: 'Mandiri Bill Payment', en: 'Mandiri Bill Payment' },
  cimb_va: { id: 'CIMB Virtual Account', en: 'CIMB Virtual Account' },
  danamon_va: { id: 'Danamon Virtual Account', en: 'Danamon Virtual Account' },
  bsi_va: { id: 'BSI Virtual Account', en: 'BSI Virtual Account' },
  seabank_va: { id: 'SeaBank Virtual Account', en: 'SeaBank Virtual Account' },
  saqu_va: { id: 'Saqu Virtual Account', en: 'Saqu Virtual Account' },
  other_va: { id: 'Virtual Account Bank Lain', en: 'Other Bank Virtual Account' },
  gopay: { id: 'GoPay & QRIS', en: 'GoPay & QRIS' },
  shopeepay: { id: 'ShopeePay & QRIS', en: 'ShopeePay & QRIS' },
  other_qris: { id: 'QRIS Lainnya', en: 'Other QRIS' },
  dana: { id: 'DANA', en: 'DANA' },
  ovo: { id: 'OVO', en: 'OVO' },
  credit_card: { id: 'Pembayaran Kartu Kredit/Debit', en: 'Credit / Debit Card Payment' },
  google_pay: { id: 'Google Pay™', en: 'Google Pay™' },
  indomaret: { id: 'Indomaret', en: 'Indomaret' },
  alfamart: { id: 'Alfamart', en: 'Alfamart' },
  kredivo: { id: 'Kredivo', en: 'Kredivo' },
  akulaku: { id: 'Akulaku PayLater', en: 'Akulaku PayLater' },
  manual_transfer: { id: 'Transfer Manual', en: 'Manual Transfer' },
};

export const paymentCategoryLabel = (category, lang = 'id') => {
  const title = category?.title;
  if (title && typeof title === 'object') return String(title[lang === 'en' ? 'en' : 'id'] || title.id || title.en || '');
  return String(title || '');
};

export const paymentMethodLabel = (code, lang = 'id') => {
  const row = PAYMENT_METHOD_LABELS[String(code || '')];
  if (!row) return code ? String(code) : '';
  return String(row[lang === 'en' ? 'en' : 'id'] || row.id || row.en || code || '-');
};
