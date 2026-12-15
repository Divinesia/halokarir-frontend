import {confirmDialog} from '../utils/haloAlertsV16d';
import { LoadingSkeleton } from './LoadingSkeleton';
import { useCallback, useEffect, useState } from 'react';
import api, {getApiErrorMessage} from '../api/axios';

const displayDate = (value) => value ? new Date(value).toLocaleString('id-ID', { dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Jakarta' }) : '-';
const money = value => `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
const yesterdayWib = () => new Date(Date.now() + 7 * 3600000 - 86400000).toISOString().slice(0, 10);
const styleField = (theme) => `w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-cyan-500 ${theme === 'dark' ? 'border-slate-700 bg-[#091524] text-white' : 'border-slate-200 bg-white text-slate-900'}`;

export default function AdminDailyReportPanel({ lang = 'id', theme = 'light', canEdit = false }) {
  const english = lang === 'en';
  const [enabled, setEnabled] = useState(false);
  const [recipients, setRecipients] = useState('');
  const [date, setDate] = useState(yesterdayWib);
  const [logs, setLogs] = useState([]);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    const response = await api.get('/admin/daily-report', { timeout: 30000 });
    setEnabled(!!response.data?.settings?.enabled);
    setRecipients((response.data?.settings?.recipients || []).join(', '));
    setLogs(Array.isArray(response.data?.logs) ? response.data.logs : []);
    setLoaded(true);
  }, []);

  useEffect(() => {
    let active = true;
    api.get('/admin/daily-report', {timeout:30000})
      .then(response => {
        if (!active) return;
        setEnabled(!!response.data?.settings?.enabled);
        setRecipients((response.data?.settings?.recipients || []).join(', '));
        setLogs(Array.isArray(response.data?.logs) ? response.data.logs : []);
        setLoaded(true);
      })
      .catch(err => { if(active){setLoaded(true);setError(getApiErrorMessage(err,english?'Unable to load the report.':'Gagal memuat laporan.',lang));} });
    return () => {active = false;};
  }, []);

  const save = async () => {
    setBusy('save');setMessage('');setError('');
    try {
      const response = await api.put('/admin/daily-report', {enabled, recipients}, {timeout:30000});
      setEnabled(!!response.data?.settings?.enabled);
      setRecipients((response.data?.settings?.recipients || []).join(', '));
      setMessage(english ? 'Daily report settings saved.' : 'Pengaturan laporan harian berhasil disimpan.');
      await refresh();
    } catch(err) {setError(getApiErrorMessage(err,english?'Unable to save the settings.':'Gagal menyimpan pengaturan.',lang));}
    finally {setBusy('');}
  };
  const showPreview = async () => {
    setBusy('preview');setMessage('');setError('');
    try {
      const response = await api.post('/admin/daily-report/preview', {date}, {timeout:90000});
      setPreview(response.data?.report || null);
      setMessage(english?'Preview generated. No email was sent.':'Pratinjau berhasil dibuat. Belum ada email yang dikirim.');
    } catch(err) {setError(getApiErrorMessage(err,english?'Unable to create the preview.':'Gagal membuat pratinjau.',lang));}
    finally {setBusy('');}
  };
  const send = async () => {
    if (!canEdit || busy || !enabled) return;
    const yes = (await confirmDialog(english
      ? `Send the daily report for ${date}? Previously delivered emails will not be resent.`
      : `Kirim laporan untuk ${date}? Email yang sudah terkirim tidak akan dikirim ulang.`));
    if (!yes) return;
    setBusy('send');setMessage('');setError('');
    try {
      const response = await api.post('/admin/daily-report/send', {date}, {timeout:120000});
      const sent = response.data?.result?.sent?.length || 0;
      const skipped = response.data?.result?.skipped?.length || 0;
      setMessage(sent ? (english ? `Sent to ${sent} recipients; ${skipped} already sent/in progress.` : `Berhasil dikirim ke ${sent} penerima; ${skipped} dilewati (sudah terkirim/sedang diproses).`) : (english ? 'No new emails were sent. Review the delivery log.' : 'Tidak ada email baru yang dikirim. Periksa log pengiriman.'));
      await refresh();
    } catch(err) {
      const body = err?.response?.data || {};
      const failures = Array.isArray(body?.results?.failed) ? body.results.failed : [];
      const detail = failures.length ? (english ? `${failures.length} recipient(s) could not be reached. Review the email log for details.` : `${failures.length} penerima belum berhasil menerima laporan. Periksa log email untuk rincian.`) : '';
      // Provider details remain in the restricted delivery log, not the alert.
      const summary = getApiErrorMessage(err,english?'Failed to send report.':'Gagal mengirim laporan.',lang);
      setError(detail && !summary.includes(detail) ? `${summary}\n${detail}` : summary);
      // Allow admins to inspect SEND_FAILED and its provider error immediately
      // instead of keeping the prior (successful) fetch's stale log entries.
      try { await refresh(); } catch (refreshError) { console.warn('[DAILY_REPORT] Log refresh:', refreshError?.message || refreshError); }
    }
    finally {setBusy('');}
  };

  const row = (name, amount, currency=false) => (
    <div key={name} className="flex items-center justify-between gap-3 border-b border-slate-500/15 py-1.5 text-xs">
      <span className="opacity-75">{name}</span>
      <span className="font-bold tabular-nums">{currency ? money(amount) : Number(amount || 0).toLocaleString('id-ID')}</span>
    </div>
  );
  return <section className={`min-w-0 rounded-2xl border p-4 sm:p-5 ${theme === 'dark' ? 'border-[#29415d] bg-[#0b192a]' : 'border-cyan-100 bg-cyan-50/40'}`}>
    <div className="mb-4">
      <h3 className="font-black text-lg text-cyan-500">{english ? 'Daily Business Report' : 'Laporan Bisnis Harian'}</h3>
      <p className="mt-1 text-xs opacity-70">{english
        ? 'Daily email at 07:00 Jakarta time with the completed previous day, operational follow-ups, and month-to-date figures.'
        : 'Email otomatis setiap pukul 07.00 WIB berisi data kemarin, tindak lanjut operasional, dan rekap bulan berjalan.'}</p>
    </div>
    {!loaded ? <LoadingSkeleton kind="form" count={3} /> : <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex items-center gap-3 text-sm font-semibold">
          <input type="checkbox" className="h-4 w-4 accent-cyan-500" checked={enabled} disabled={!canEdit||!!busy} onChange={e=>setEnabled(e.target.checked)}/>
          {english?'Enable automatic delivery':'Aktifkan laporan otomatis'}
        </label>
        <p className="text-xs opacity-70">{english?'Schedule: 07:00 WIB (via cPanel Cron Job)':'Jadwal: 07.00 WIB (melalui Cron Job cPanel)'}</p>
        <div className="sm:col-span-2">
          <label className="mb-1.5 block text-xs font-bold">{english?'Recipient emails (max 10, comma separated)':'Email penerima (maks. 10, pisahkan dengan koma)'}</label>
          <textarea rows={2} value={recipients} disabled={!canEdit||!!busy} onChange={e=>setRecipients(e.target.value)} className={styleField(theme)} placeholder="owner@example.com, admin@example.com"/>
          <p className="mt-1 text-[11px] opacity-65">{english?'Only owner/admin email addresses. Configure Cron Job on the server separately.':'Gunakan email owner/admin. Cron Job di server tetap harus dipasang terpisah.'}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        {canEdit && <button type="button" disabled={!!busy} onClick={save} className="rounded-lg bg-cyan-500 px-4 py-2 text-xs font-black text-slate-950 disabled:opacity-50">{busy==='save'?'Menyimpan...':english?'Save Settings':'Simpan Pengaturan'}</button>}
        <div className="min-w-[170px]"><label className="mb-1 block text-xs font-bold">{english?'Report Date (WIB)':'Tanggal Laporan (WIB)'}</label><input type="date" max={yesterdayWib()} value={date} disabled={!!busy} onChange={e=>{setDate(e.target.value);setPreview(null);}} className={styleField(theme)}/></div>
        <button type="button" disabled={!!busy||!date} onClick={showPreview} className="rounded-lg border border-cyan-500 px-4 py-2 text-xs font-black text-cyan-500 disabled:opacity-50">{busy==='preview'?'Memproses...':english?'Preview Data':'Pratinjau Data'}</button>
        {canEdit && <button type="button" disabled={!!busy||!date||!enabled} onClick={send} className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-black text-white disabled:opacity-50">{busy==='send'?'Mengirim...':english?'Send Report Now':'Kirim Laporan Sekarang'}</button>}
      </div>
      {message && <p role="status" className="mt-3 rounded-lg bg-emerald-500/10 p-3 text-xs text-emerald-500">{message}</p>}
      {error && <p role="alert" className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-red-500/10 p-3 text-xs text-red-500">{error}</p>}
      {preview && <div className="mt-4 rounded-xl border border-cyan-500/25 p-3">
        <h4 className="mb-2 text-sm font-black">{english?'Report Preview':'Pratinjau Laporan'} · {preview.date}</h4>
        <div className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          {row('Pengguna baru',preview.day?.users)}{row('Pembayaran publikasi',preview.day?.publicationPayments)}
          {row('Pembayaran dokumen',preview.day?.documentPayments)}{row('Lowongan diterbitkan',preview.day?.jobs)}
          {row('Pembayaran pending',preview.day?.paymentsPending)}{row('Pembayaran dibatalkan',preview.day?.paymentsCanceled)}
          {row('Nilai transaksi berhasil',preview.day?.revenue,true)}{row('Lamaran masuk',preview.day?.applications)}
        </div>
        <p className="mt-2 text-[11px] opacity-70">{preview.accountingNote}</p>
      </div>}
      <div className="mt-5">
        <h4 className="mb-2 font-black text-sm">{english?'Delivery history':'Riwayat Pengiriman'}</h4>
        <div className="max-h-[220px] space-y-2 overflow-y-auto">
          {logs.length ? logs.map(log=><div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-500/20 p-2.5 text-xs">
            <div className="min-w-0"><p className="font-bold break-all">{log.recipient}</p><p className="opacity-70">{log.metadata?.reportDate||'-'} · {displayDate(log.createdAt)}</p></div>
            <div className="text-right"><p className={`font-black ${['DELIVERED','ACCEPTED','SENT'].includes(log.status)?'text-emerald-500':['SEND_FAILED','BOUNCED','FAILED'].includes(log.status)?'text-red-500':'text-amber-500'}`}>{log.status}</p>{log.errorMessage && <p className="mt-1 max-w-full whitespace-pre-wrap break-words text-left text-red-400 opacity-90" title={log.errorMessage}>{log.errorMessage}</p>}</div>
          </div>) : <p className="text-xs opacity-60">{english?'No reports have been sent.':'Belum ada email laporan yang dikirim.'}</p>}
        </div>
      </div>
    </>}
  </section>;
}
