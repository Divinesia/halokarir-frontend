import {checkoutStep} from '../utils/journeyV47.mjs';
import '../styles/CommerceV41.css';
import { useState } from 'react';
import { Calculator, CheckCircle2, Wallet, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { planCost, nextExpiry } from '../utils/commerceV41.mjs';
const rp = (n) => 'Rp ' + Math.round(n).toLocaleString('id-ID');
export function UnitPrice({ product, en }) {
  const cost = planCost(product, 1);
  if (!cost || product.kind !== 'PACKAGE') return null;
  return (
    <p className="shop-unit">
      {Number.isInteger(cost.unit) ? '' : '≈ '}
      {rp(cost.unit)} {en ? 'per credit' : 'per kuota'}
    </p>
  );
}
export function PackageCompare({ items, en }) {
  const [count, setCount] = useState('3');
  const t = (id, eng) => (en ? eng : id);
  if (items.length < 2) return null;
  const n = /^[1-9]\d{0,2}$/.test(count) ? Number(count) : 0;
  return (
    <details className="shop-compare">
      <summary>
        <span>
          <Calculator size={19} />
          {t('Bandingkan biaya publikasi', 'Compare posting costs')}
        </span>
      </summary>
      <div className="shop-box">
        <label>
          {t('Berapa lowongan yang ingin dipasang?', 'How many jobs will you post?')}
          <input
            type="number"
            inputMode="numeric"
            min="1"
            max="999"
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
        </label>
        <p>
          {t(
            'Estimasi sebelum promo dan biaya pembayaran. Publikasi satuan dihitung per lowongan. Paket dihitung satu kali sesuai harga penuh.',
            'Estimates exclude discounts and payment fees. Single posts are priced per job. Each pack is shown at its full price.',
          )}
        </p>
        <div aria-live="polite">
          {!n ? (
            <p>{t('Masukkan angka 1 hingga 999.', 'Enter a number from 1 to 999.')}</p>
          ) : (
            items.map((p) => {
              const cost = planCost(p, n);
              if (!cost) return null;
              return (
                <div className="shop-row" key={p.id}>
                  <div>
                    <strong>{(en && p.nameEn) || p.name}</strong>
                    {p.audience === "COMPANY" ? <small>{t("Khusus perusahaan","Companies only")}</small> : p.audience === "PERSONAL" ? <small>{t("Khusus akun personal","Personal accounts only")}</small> : null}
                    <small>
                      {p.publicationDays} {t('hari tayang', 'days per job')} ·{' '}
                      {p.kind === 'SINGLE'
                        ? n + ' × ' + rp(p.price)
                        : p.credits +
                          t(' kuota', ' credits') +
                          ' · ' +
                          p.validityDays +
                          t(' hari masa berlaku', ' days validity')}
                    </small>
                  </div>
                  <div>
                    <b>
                      {cost.short
                        ? t('Kurang ', 'Short by ') + cost.short + t(' kuota', ' credits')
                        : rp(cost.base)}
                    </b>
                    {p.kind === 'PACKAGE' && (
                      <small>
                        {cost.short
                          ? t('Harga paket ', 'Pack price ') + rp(cost.base)
                          : cost.spare
                            ? t('Sisa ', 'Unused ') + cost.spare + t(' kuota', ' credits')
                            : t('Kuota sesuai kebutuhan', 'Exact number of credits')}
                      </small>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </details>
  );
}
export function CheckoutProgress({ en, payment, quote }) {
  const step = checkoutStep(payment,quote);
  return (
    <ol className="shop-steps" aria-label={en ? 'Checkout steps' : 'Tahap pembayaran'}>
      {(en ? ['Method', 'Review total', 'Confirm'] : ['Metode', 'Cek total', 'Konfirmasi']).map((v, i) => (
        <li key={v} aria-current={step === i ? 'step' : undefined} data-done={i < step}>
          {i < step ? <CheckCircle2 size={16} /> : <b>{i + 1}</b>}
          {v}
        </li>
      ))}
    </ol>
  );
}
export function CreditSummary({ grants, en }) {
  const next = nextExpiry(grants);
  return (
    <section className="shop-credit">
      <Wallet size={22} />
      <div>
        <h2>
          {grants.reduce((sum, g) => sum + g.remaining, 0)}{' '}
          {en ? 'credits usable here' : 'kuota siap digunakan di portal ini'}
        </h2>
        <p>
          {next
            ? (en ? 'Earliest expiry · ' : 'Kedaluwarsa terdekat · ') +
              next.remaining +
              (en ? ' credits on ' : ' kuota pada ') +
              new Date(next.expiresAt).toLocaleDateString(en ? 'en-GB' : 'id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })
            : en
              ? 'Check available credit packages or pay for one approved job.'
              : 'Lihat paket kuota yang tersedia atau bayar satuan setelah lowongan disetujui.'}
        </p>
      </div>
      {next && (
        <Link className="lb-button" to="/dashboard/lowongan?status=AWAITING_PAYMENT">
          {en ? 'Select job' : 'Pilih lowongan'}
          <ArrowRight size={16} />
        </Link>
      )}
    </section>
  );
}
export function PaymentGuide({ order: o, en }) {
  const t = (id, eng) => (en ? eng : id);
  const message = {
    MANUAL_PENDING: o.needsProofRevision
      ? t('Perbaiki bukti sesuai catatan pemeriksa.', 'Correct the proof using the review notes.')
      : t(
          'Jika sudah transfer, unggah bukti pembayaran.',
          'If you have transferred the funds, upload your receipt.',
        ),
    MANUAL_REVIEW: t('Bukti sudah diterima. Tunggu hasil pemeriksaan.', 'Receipt received. Awaiting review.'),
    PAID_REVIEW: t(
      'Pembayaran sedang diperiksa. Jangan bayar ulang.',
      'Payment under review. Do not pay again.',
    ),
    REVERSED: t(
      'Periksa riwayat dan hubungi dukungan bila diperlukan.',
      'Review the history and contact support if needed.',
    ),
    CHECKOUT_UNKNOWN: t('Periksa status sebelum mencoba lagi.', 'Check the status before trying again.'),
    INITIALIZING: t('Tunggu hingga sesi pembayaran siap.', 'Please wait for your payment session.'),
    PENDING: t(
      'Jika sudah membayar, periksa status terlebih dahulu.',
      'Already paid? Check your payment status first.',
    ),
  };
  return message[o.status] ? <p className="shop-help">{message[o.status]}</p> : null;
}
export function ReceiptDetails({ order: o, en }) {
  return (
    <details className="shop-receipt">
      <summary>{en ? 'Breakdown' : 'Rincian biaya'}</summary>
      <dl>
        {[
          [en ? 'Price' : 'Harga', o.price],
          [en ? 'Discount' : 'Diskon', o.discount],
          [en ? 'Fee' : 'Biaya', o.paymentFee],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v == null ? '—' : rp(v)}</dd>
          </div>
        ))}
      </dl>
      {o.originSite?.name && <p>{o.originSite.name}</p>}
      {o.paidAt && (
        <p>
          {en ? 'Paid on ' : 'Dibayar pada '}
          {new Date(o.paidAt).toLocaleString(en ? 'en-GB' : 'id-ID')}
        </p>
      )}
    </details>
  );
}
