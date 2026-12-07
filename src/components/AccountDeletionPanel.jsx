import { LoadingSkeleton } from './LoadingSkeleton';
import { useEffect, useRef, useState } from 'react';
import { Trash2, RotateCcw, AlertTriangle } from 'lucide-react';
import api, { getApiErrorMessage } from '../api/axios';

export default function AccountDeletionPanel({ lang = 'id', theme, onSessionEnded }) {
  const id = lang === 'id';
  const [status, setStatus] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [reload, setReload] = useState(0);
  const [clock, setClock] = useState(Date.now());
  const active = useRef(true), lock = useRef(false), offset = useRef(0);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);
  useEffect(() => {
    const controller = new AbortController(); setLoading(true); setError('');
    api.get('/users/deletion', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return;
      setStatus(data); const serverTime = Date.parse(data.serverTime);
      if (Number.isFinite(serverTime)) offset.current = serverTime - Date.now();
      setClock(Date.now() + offset.current);
    }).catch(e => { if (!controller.signal.aborted) setError(getApiErrorMessage(e, id ? 'Status akun gagal dimuat.' : 'Could not load account status.', lang)); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload, id]);
  useEffect(() => { const timer = setInterval(() => setClock(Date.now() + offset.current), 1000); return () => clearInterval(timer); }, []);
  const pending = !!status?.deletionRequestedAt;
  const expired = pending && (!status?.deletionScheduledAt || Date.parse(status.deletionScheduledAt) <= clock);
  const submit = async e => {
    e.preventDefault(); if (lock.current || !status || expired) return;
    lock.current = true; setBusy(true); setError('');
    try {
      const { data } = pending ? await api.delete('/users/deletion', { data: { password } }) : await api.post('/users/deletion', { password, confirmation });
      setPassword(''); setConfirmation('');
      // Jangan melaporkan operasi akun sebagai gagal bila server sudah berhasil,
      // tetapi navigasi/refresh di callback halaman induk mengalami kendala.
      if (active.current) {
        try {
          if (onSessionEnded) await onSessionEnded({ cancelled: pending, scheduledAt: data.deletionScheduledAt });
          else setReload(value => value + 1);
        } catch (callbackError) {
          console.warn('[account-deletion] Refresh halaman induk belum berhasil:', callbackError);
          if (active.current) setReload(value => value + 1);
        }
      }
    } catch (e) {
      if (active.current) setError(getApiErrorMessage(e, id ? 'Permintaan gagal. Coba lagi.' : 'Request failed. Try again.', lang));
    } finally { lock.current = false; if (active.current) setBusy(false); }
  };
  const card = theme === 'dark' ? 'bg-[#0d1a2b] border-red-500/30 text-white' : 'bg-white border-red-200 text-gray-900';
  const input = theme === 'dark' ? 'bg-[#07111f] border-gray-700' : 'bg-gray-50 border-gray-200';
  return <section className={`rounded-2xl border p-5 sm:p-7 ${card}`} aria-labelledby="account-deletion-title">
    <h2 id="account-deletion-title" className="text-xl font-black flex items-center gap-2"><Trash2 className="text-red-500"/>{id ? 'Hapus Akun' : 'Delete Account'}</h2>
    <p className="mt-3 text-sm leading-relaxed opacity-80">{id ? 'Akun akan dinonaktifkan sekarang dan dihapus permanen setelah 30 hari. Sebelum tenggat, masuk kembali menggunakan email, kata sandi dan OTP untuk membatalkan penghapusan. Login tidak membatalkan penghapusan secara otomatis.' : 'Your account will be disabled now and permanently deleted after 30 days. Before the deadline, sign in using your email, password and OTP to cancel deletion. Signing in does not automatically cancel deletion.'}</p>
    <p className="mt-3 text-sm leading-relaxed opacity-80">{id ? 'Lowongan aktif ditutup saat permintaan dibuat dan tidak otomatis tayang kembali jika dibatalkan. Setelah tenggat, profil karier, dokumen pribadi, lamaran dan berkas legal perusahaan dihapus. Identitas akun dianonimkan; arsip transaksi dan riwayat lowongan tetap disimpan. Tidak ada refund otomatis.' : 'Active job postings are closed immediately and are not automatically republished if you cancel. After the deadline, career profiles, private documents, applications and company legal uploads are removed. Account identity is anonymized; transaction and job history are retained. No automatic refunds.'}</p>
    {loading && <LoadingSkeleton kind="rows" count={2} className="mt-4" />}
    {error && <div role="alert" className="mt-4 rounded-xl bg-red-500/10 p-3 text-red-500">{error}{!status && <button className="underline ml-2" onClick={() => setReload(n => n + 1)}>{id ? 'Coba lagi' : 'Retry'}</button>}</div>}
    {pending && <div className="mt-5 rounded-xl p-4 bg-amber-500/10 text-amber-600" role="status"><p className="font-bold flex gap-2 items-center"><AlertTriangle size={18}/>{id ? 'Penghapusan dijadwalkan' : 'Deletion scheduled'}</p><p className="mt-2">{status.deletionScheduledAt && Number.isFinite(Date.parse(status.deletionScheduledAt)) ? new Date(status.deletionScheduledAt).toLocaleString(id ? 'id-ID' : 'en-US') : '—'}</p><p className="text-sm mt-2">{expired ? (id ? 'Masa pembatalan sudah berakhir.' : 'The cancellation period has ended.') : (id ? 'Akses akun dinonaktifkan. Batalkan di bawah untuk mengaktifkan akun kembali.' : 'Account access is disabled. Cancel below to reactivate your account.')}</p></div>}
    {!loading && status && !expired && <form onSubmit={submit} className="mt-5 space-y-4">
      <label className="block text-sm font-bold">{id ? 'Kata sandi saat ini' : 'Current password'}<input type="password" autoComplete="current-password" placeholder={id?"Masukkan kata sandi":"Enter password"} value={password} onChange={e => setPassword(e.target.value)} required maxLength={512} disabled={busy} className={`block w-full mt-2 rounded-xl border px-3 py-2 ${input}`}/></label>
      {!pending && <label className="block text-sm font-bold">{id ? 'Ketik HAPUS AKUN untuk konfirmasi' : 'Type HAPUS AKUN to confirm'}<input placeholder="HAPUS AKUN" value={confirmation} onChange={e => setConfirmation(e.target.value)} required autoComplete="off" disabled={busy} className={`block w-full mt-2 rounded-xl border px-3 py-2 ${input}`}/></label>}
      <button type="submit" disabled={busy || !password || (!pending && confirmation !== 'HAPUS AKUN')} className={`flex items-center justify-center gap-2 rounded-xl px-5 py-3 font-bold text-white disabled:opacity-40 ${pending ? 'bg-cyan-600' : 'bg-red-600'}`}>{pending ? <RotateCcw size={18}/> : <Trash2 size={18}/>}{busy ? (id ? 'Memproses…' : 'Processing…') : pending ? (id ? 'Batalkan Penghapusan Akun' : 'Cancel Account Deletion') : (id ? 'Jadwalkan Hapus Akun' : 'Schedule Account Deletion')}</button>
    </form>}
  </section>;
}
