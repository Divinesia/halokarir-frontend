import { LoadingSkeleton } from './LoadingSkeleton';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Images, ExternalLink, X, Check, RefreshCw, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import api, { getApiErrorMessage } from '../api/axios';
import AdminGalleryPicker from './AdminGalleryPicker';
import {TableFilter} from './LokerAdminTable';

const CATEGORIES = [
  { value: 'COMPANY', id: 'Perusahaan', en: 'Company' },
  { value: 'UNIVERSITY', id: 'Universitas', en: 'University' },
  { value: 'SCHOOL', id: 'Sekolah', en: 'School' },
  { value: 'COMMUNITY', id: 'Komunitas', en: 'Community' },
  { value: 'ORGANIZATION', id: 'Organisasi', en: 'Organization' },
  { value: 'EVENT', id: 'Penyelenggara Event', en: 'Event Organizer' },
  { value: 'OTHER', id: 'Lainnya', en: 'Other' },
];
const EMPTY_FORM = { name: '', category: 'COMPANY', logoUrl: '', websiteUrl: '', isActive: false, sortOrder: 0, startDate: '', endDate: '' };
const datePart = (value) => value ? String(value).slice(0, 10) : '';

export default function AdminPartnersPanel({ lang = 'id', theme = 'dark', canEdit = false }) {
  const dark = theme === 'dark';
  const en = lang === 'en';
  const t = (id, eng) => en ? eng : id;
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [status,setStatus]=useState(''),[category,setCategory]=useState('');
  const [debounced, setDebounced] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const modalRef = useRef(null);
  const [reloadKey, setReloadKey] = useState(0);
  const input = `w-full min-w-0 rounded-xl border px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40 ${dark ? 'border-[#37516b] bg-[#091827] text-white' : 'border-slate-300 bg-white text-slate-900'}`;
  const panel = dark ? 'border-[#2b425c] bg-[#0e2034] text-slate-100' : 'border-slate-200 bg-white text-slate-900';
  const mute = dark ? 'text-slate-400' : 'text-slate-500';

  useEffect(() => {
    const timeout = setTimeout(() => { setDebounced(search.trim()); setPage(1); }, 300);
    return () => clearTimeout(timeout);
  }, [search]);
  const load = useCallback(async (signal) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/admin/partners', { params: { page, limit: 20, search: debounced,status,category }, signal });
      if (signal?.aborted) return;
      setRows(Array.isArray(res.data?.partners) ? res.data.partners : []);
      setTotal(Number(res.data?.pagination?.total || 0));
      setTotalPages(Math.max(1, Number(res.data?.pagination?.totalPages || 1)));
    } catch (err) {
      if (signal?.aborted || err?.code === 'ERR_CANCELED') return;
      setError(getApiErrorMessage(err) || t('Gagal memuat mitra.', 'Could not load partners.'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [page, debounced, reloadKey, en,status,category]);
  useEffect(() => { const controller = new AbortController(); void load(controller.signal); return () => controller.abort(); }, [load]);
  const reload = () => setReloadKey(v => v + 1);
  const beginCreate = () => { setForm({ ...EMPTY_FORM }); setEditing('new'); setNotice(''); setError(''); };
  const beginEdit = item => {
    setForm({ ...EMPTY_FORM, ...item, websiteUrl: item.websiteUrl || '', startDate: datePart(item.startDate), endDate: datePart(item.endDate) });
    setEditing(item.id);
    setNotice(''); setError('');
  };
  const setField = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const close = () => { if (!busy) { setGalleryOpen(false); setEditing(null); } };
  useEffect(() => {
    if (editing === null) return undefined;
    const handler = event => { if (event.key === 'Escape' && !galleryOpen && !busy) close(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [editing, galleryOpen, busy]);
  useEffect(() => {
    if (editing === null) return undefined;
    const nextFrame = window.requestAnimationFrame(() => modalRef.current?.focus());
    return () => window.cancelAnimationFrame(nextFrame);
  }, [editing]);
  useEffect(() => {
    if (editing === null) return undefined;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; };
  }, [editing]);
  const valid = useMemo(() => {
    const name = form.name.trim();
    if (!name || name.length > 160) return false;
    if (!form.logoUrl.trim()) return false;
    if (form.endDate && form.startDate && form.endDate < form.startDate) return false;
    if (form.websiteUrl && !/^https:\/\//i.test(form.websiteUrl)) return false;
    return true;
  }, [form]);
  const save = async event => {
    event.preventDefault();
    if (!canEdit || !valid || busy) return;
    setBusy(true); setError('');
    try {
      const payload = {
        name: form.name.trim(), category: form.category, logoUrl: form.logoUrl.trim(), websiteUrl: form.websiteUrl.trim(),
        isActive: form.isActive === true, sortOrder: Number(form.sortOrder || 0), startDate: form.startDate || null, endDate: form.endDate || null,
      };
      if (editing === 'new') await api.post('/admin/partners', payload);
      else await api.put(`/admin/partners/${editing}`, payload);
      setEditing(null);
      setNotice(t('Data mitra berhasil disimpan.', 'Partner saved successfully.'));
      reload();
    } catch (err) {
      setError(getApiErrorMessage(err) || t('Gagal menyimpan mitra.', 'Could not save partner.'));
    } finally { setBusy(false); }
  };
  const remove = async item => {
    if (!canEdit || busy) return;
    const result = await Swal.fire({
      title: t('Hapus mitra?', 'Delete partner?'),
      text: t(`Logo ${item.name} akan dihapus dari daftar mitra. File asli di Galeri tidak akan dihapus.`, `Remove ${item.name} from the partner list? The Gallery image will be preserved.`),
      icon: 'warning', showCancelButton: true,
      confirmButtonText: t('Hapus', 'Delete'), cancelButtonText: t('Batal', 'Cancel'),
      confirmButtonColor: '#dc2626'
    });
    if (!result.isConfirmed) return;
    setBusy(true); setError('');
    try {
      await api.delete(`/admin/partners/${item.id}`);
      if (rows.length === 1 && page > 1) setPage(page - 1);
      else reload();
      setNotice(t('Mitra berhasil dihapus.', 'Partner deleted.'));
    } catch (err) { setError(getApiErrorMessage(err) || t('Gagal menghapus mitra.', 'Could not delete partner.')); }
    finally { setBusy(false); }
  };

  return (
    <section className="min-w-0 space-y-4">
      <div className={`rounded-2xl border p-4 sm:p-5 ${panel}`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div><h2 className="text-lg font-bold">{t('Mitra & Kolaborator', 'Partners & Collaborators')}</h2><p className={`mt-1 text-sm ${mute}`}>{t('Kelola logo resmi yang diizinkan tampil di Beranda.', 'Manage approved partner logos displayed on the homepage.')}</p></div>
          {canEdit && <button type="button" onClick={beginCreate} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-4 py-3 text-sm font-bold text-slate-950 hover:bg-cyan-400"><Plus size={17}/>{t('Tambah Mitra', 'Add Partner')}</button>}
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-md"><Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-55"/><input value={search} onChange={event => setSearch(event.target.value)} placeholder={t('Cari nama atau kategori...', 'Search by name or category...')} className={`${input} pl-10`} type="search"/></div>
          <TableFilter en={en} label="Status" value={status} onChange={v=>{setStatus(v);setPage(1)}} options={[["active",t("Aktif","Active")],["inactive",t("Nonaktif","Inactive")]]}/><TableFilter en={en} label={t("Kategori","Category")} value={category} onChange={v=>{setCategory(v);setPage(1)}} options={CATEGORIES.map(c=>[c.value,c[en?"en":"id"]])}/><div className={`flex items-center gap-2 text-xs ${mute}`}><span>{t(`Total ${total} mitra`, `${total} partners`)}</span><button type="button" aria-label={t('Muat ulang', 'Refresh')} title={t('Muat ulang', 'Refresh')} onClick={reload} className="rounded-lg border border-slate-500/25 p-2"><RefreshCw size={16}/></button></div>
        </div>
      </div>
      {error && !editing && <p role="alert" className="rounded-xl border border-red-500/40 p-3 text-sm text-red-500">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-emerald-500/40 p-3 text-sm text-emerald-500">{notice}</p>}
      <div className={`overflow-hidden rounded-2xl border ${panel}`}>
        {loading ? <LoadingSkeleton kind="rows" count={4} /> : !rows.length ? <div className="p-10 text-center"><Images className="mx-auto mb-3 text-slate-400" size={28}/><h3 className="font-semibold">{t('Belum ada mitra', 'No partners yet')}</h3><p className={`mt-2 text-sm ${mute}`}>{t('Section mitra otomatis tersembunyi di Beranda sampai mitra aktif ditambahkan.', 'The partners section stays hidden until an active partner is added.')}</p></div>
          : <div className="lb-panel lb-table-wrap"><table><thead><tr><th>Logo</th><th>{t('Nama','Name')}</th><th>{t('Kategori','Category')}</th><th>Status</th><th>{t('Urutan','Order')}</th><th>{t('Aksi','Action')}</th></tr></thead><tbody>{rows.map(item=><tr key={item.id}><td><img src={item.logoUrl} alt={`Logo ${item.name}`} loading="lazy" className="h-12 w-20 object-contain"/></td><td><strong>{item.name}</strong>{item.websiteUrl&&<p><a href={item.websiteUrl} target="_blank" rel="noopener noreferrer">{t('Website mitra','Partner website')}<ExternalLink size={12} className="inline"/></a></p>}</td><td>{CATEGORIES.find(c=>c.value===item.category)?.[en?'en':'id']||item.category}</td><td>{item.isActive?t('Aktif','Active'):t('Nonaktif','Inactive')}<p>{datePart(item.startDate)||'—'} – {datePart(item.endDate)||'—'}</p></td><td>{item.sortOrder}</td><td><div className="lb-row"><button type="button" className="lb-button lb-outline" onClick={()=>beginEdit(item)}>{canEdit?t('Edit','Edit'):t('Lihat','View')}</button>{canEdit&&<button type="button" className="lb-button lb-outline" disabled={busy} onClick={()=>remove(item)}>{t('Hapus','Delete')}</button>}</div></td></tr>)}</tbody></table></div>}
      </div>
      {totalPages > 1 && <div className="flex flex-wrap items-center justify-center gap-3"><button type="button" disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)} className="rounded-lg border border-slate-500/30 px-3 py-2 disabled:opacity-35"><ChevronLeft size={18}/></button><span className="text-xs">{t('Halaman', 'Page')} {page} / {totalPages}</span><button type="button" disabled={page >= totalPages || loading} onClick={() => setPage(p => p + 1)} className="rounded-lg border border-slate-500/30 px-3 py-2 disabled:opacity-35"><ChevronRight size={18}/></button></div>}
      {editing !== null && <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 p-2 sm:p-5" onMouseDown={event => { if (event.target === event.currentTarget) close(); }}><div ref={modalRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={editing === 'new' ? t('Tambah Mitra', 'Add Partner') : t('Edit Mitra', 'Edit Partner')} className={`flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border shadow-2xl ${panel}`}>
        <div className="flex shrink-0 items-center justify-between border-b border-slate-500/25 p-4 sm:p-5"><div><h3 className="font-bold">{editing === 'new' ? t('Tambah Mitra', 'Add Partner') : t('Edit Mitra', 'Edit Partner')}</h3><p className={`mt-1 text-xs ${mute}`}>{t('Terbitkan logo hanya jika kerja sama sudah disetujui.', 'Publish a logo only after approval for its use.')}</p></div><button type="button" onClick={close} disabled={busy} aria-label={t('Tutup', 'Close')} className="rounded-lg border border-slate-500/30 p-2 disabled:opacity-35"><X size={18}/></button></div>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col"><div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2"><label className="block sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold">{t('Nama mitra *', 'Partner name *')}</span><input required maxLength={160} disabled={!canEdit} className={input} value={form.name} onChange={e => setField('name', e.target.value)}/></label>
            <label><span className="mb-1.5 block text-xs font-semibold">{t('Kategori', 'Category')}</span><select className={input} disabled={!canEdit} value={form.category} onChange={e => setField('category', e.target.value)}>{CATEGORIES.map(category => <option key={category.value} value={category.value}>{category[en ? 'en' : 'id']}</option>)}</select></label>
            <label><span className="mb-1.5 block text-xs font-semibold">{t('Urutan tampilan', 'Display order')}</span><input type="number" min="0" max="99999" step="1" className={input} disabled={!canEdit} value={form.sortOrder} onChange={e => setField('sortOrder', e.target.value)}/></label>
            <label className="sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold">{t('Website mitra (opsional, HTTPS)', 'Partner website (optional, HTTPS)')}</span><input type="url" placeholder="https://example.org" className={input} disabled={!canEdit} value={form.websiteUrl} onChange={e => setField('websiteUrl', e.target.value)}/></label>
            <label><span className="mb-1.5 block text-xs font-semibold">{t('Tanggal mulai (opsional)', 'Start date (optional)')}</span><input type="date" className={input} disabled={!canEdit} value={form.startDate || ''} onChange={e => setField('startDate', e.target.value)}/></label>
            <label><span className="mb-1.5 block text-xs font-semibold">{t('Tanggal akhir (opsional)', 'End date (optional)')}</span><input type="date" className={input} disabled={!canEdit} value={form.endDate || ''} onChange={e => setField('endDate', e.target.value)}/></label>
            <div className="sm:col-span-2"><label htmlFor="pm-partner-logo" className="mb-1.5 block text-xs font-semibold">{t('Logo mitra *', 'Partner logo *')}</label><div className="flex flex-col gap-2 sm:flex-row"><input id="pm-partner-logo" required disabled={!canEdit} value={form.logoUrl} onChange={e => setField('logoUrl', e.target.value)} className={input} placeholder="/uploads/..."/><button type="button" disabled={!canEdit} onClick={() => setGalleryOpen(true)} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-cyan-500/40 px-3 py-2.5 text-sm font-bold text-cyan-500 hover:bg-cyan-500/10 disabled:opacity-40"><Images size={16}/>{t('Pilih dari Galeri', 'Choose from Gallery')}</button></div>{form.logoUrl && <div className="mt-3 flex h-28 max-w-sm items-center justify-center rounded-xl border border-slate-500/20 bg-white p-3"><img src={form.logoUrl} alt={t('Pratinjau logo', 'Logo preview')} className="h-full w-full object-contain"/></div>}</div>
            <label className="sm:col-span-2 flex items-center gap-3 rounded-xl border border-slate-500/25 p-3"><input type="checkbox" disabled={!canEdit} className="h-4 w-4 accent-cyan-500" checked={form.isActive === true} onChange={e => setField('isActive', e.target.checked)}/><span className="text-sm"><span className="font-semibold">{t('Aktifkan logo di Beranda', 'Show logo on Homepage')}</span><span className={`mt-1 block text-xs ${mute}`}>{t('Pastikan institusi menyetujui penggunaan nama dan logo.', 'Confirm that the partner has authorized use of its name and logo.')}</span></span></label>
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-500/35 p-3 text-sm text-red-500">{error}</p>}
        </div><div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-slate-500/20 p-4"><button type="button" disabled={busy} onClick={close} className="rounded-xl border border-slate-500/30 px-4 py-2.5 text-sm font-semibold">{t('Batal', 'Cancel')}</button>{canEdit && <button disabled={!valid || busy} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 disabled:opacity-40"><Check size={16}/>{busy ? t('Menyimpan...', 'Saving...') : t('Simpan Mitra', 'Save Partner')}</button>}</div></form>
        <AdminGalleryPicker purpose="partner" open={galleryOpen} lang={lang} theme={theme} onClose={() => setGalleryOpen(false)} onSelect={asset => { setField('logoUrl', String(asset?.url || '')); setGalleryOpen(false); }}/>
      </div></div>}
      <p className={`flex items-start gap-2 text-xs ${mute}`}><ShieldCheck size={16} className="shrink-0"/>{t('Hanya mitra aktif dalam periode kerja sama yang ditampilkan. Menghapus daftar mitra tidak menghapus aset galeri.', 'Only active partners within their collaboration period are published. Deleting a partner does not delete its Gallery asset.')}</p>
    </section>
  );
}
