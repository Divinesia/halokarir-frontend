import {confirmDialog} from '../utils/haloAlertsV16d';
import LokerRichTextEditor from './LokerRichTextEditorLazy';
import {legalHtml} from '../utils/lokerLegal';
import { LoadingSkeleton } from './LoadingSkeleton';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Save, AlertCircle, Users, ArrowUpRight } from 'lucide-react';
import AdminHeroSliderEditor from './AdminHeroSliderEditor';
import api, {getApiErrorMessage} from '../api/axios';
import { useSiteConfigStore } from '../store/siteConfigStore';

// Settings are stored in the existing AppSetting table; no Prisma migration.
// Every group is sent as a partial update, so unrelated payment/SEO settings are untouched.
const FIELDS = Object.freeze({
  identity: [
    {key:'SITE_COMPANY_NAME',id:'Nama badan usaha',en:'Company name',def:'PT Loker Digital Vision'},
    {key:'SITE_COMPANY_URL',id:'Website badan usaha',en:'Company website',def:'https://divinesia.co.id'},
    {key:'SITE_PHONE',id:'Nomor telepon perusahaan',en:'Company phone',def:'',placeholder:'6281234567890'},
    {key:'SITE_EMAIL',id:'Email perusahaan',en:'Company email',def:'',placeholder:'support@example.com'},
  ],
  operations: [
    { key: 'SITE_MAINTENANCE_ENABLED', type: 'toggle', id: 'Aktifkan mode pemeliharaan', en: 'Enable maintenance mode', noteId: 'Admin dan halaman login tetap dapat diakses. Webhook pembayaran tidak dihentikan.', noteEn: 'Admin and login stay accessible. Payment webhooks are not interrupted.', def: 'false' },
    { key: 'SITE_MAINTENANCE_TEXT_ID', type: 'textarea', id: 'Pesan pemeliharaan (Indonesia)', en: 'Maintenance message (Indonesian)', def: 'Layanan HaloKarir Network sedang dalam pemeliharaan. Silakan kembali nanti.' },
    { key: 'SITE_MAINTENANCE_TEXT_EN', type: 'textarea', id: 'Pesan pemeliharaan (Inggris)', en: 'Maintenance message (English)', def: 'HaloKarir Network is undergoing maintenance. Please check back later.' },
    { key: 'SITE_NOTICE_ENABLED', type: 'toggle', id: 'Tampilkan pengumuman website', en: 'Show website announcement', def: 'false' },
    { key: 'SITE_NOTICE_SCOPE', type: 'select', id: 'Lokasi pengumuman', en: 'Announcement placement', def: 'ALL', options: [{ value: 'ALL', id: 'Semua halaman publik', en: 'All public pages' }, { value: 'HOME', id: 'Beranda saja', en: 'Homepage only' }] },
    { key: 'SITE_NOTICE_TITLE_ID', id: 'Judul pengumuman (Indonesia)', en: 'Announcement title (Indonesian)', def: '' },
    { key: 'SITE_NOTICE_TITLE_EN', id: 'Judul pengumuman (Inggris)', en: 'Announcement title (English)', def: '' },
    { key: 'SITE_NOTICE_BODY_ID', type: 'textarea', id: 'Isi pengumuman (Indonesia)', en: 'Announcement message (Indonesian)', def: '' },
    { key: 'SITE_NOTICE_BODY_EN', type: 'textarea', id: 'Isi pengumuman (Inggris)', en: 'Announcement message (English)', def: '' },
    { key: 'SITE_NOTICE_LINK', type: 'url', id: 'Tautan pengumuman (opsional)', en: 'Announcement link (optional)', def: '', placeholder: '/lowongan-kerja atau https://...' },
    { key: 'SITE_NOTICE_START', type: 'datetime', id: 'Mulai tampil (opsional)', en: 'Display from (optional)', def: '' },
    { key: 'SITE_NOTICE_END', type: 'datetime', id: 'Selesai tampil (opsional)', en: 'Display until (optional)', def: '' },
  ],
  homepage: [
    { key: 'HOME_BADGE_ID', id: 'Label hero (Indonesia)', en: 'Hero eyebrow (Indonesian)', def: 'LOKERBUMIAYU · CAREER PORTAL' },
    { key: 'HOME_BADGE_EN', id: 'Label hero (Inggris)', en: 'Hero eyebrow (English)', def: 'LOKERBUMIAYU · CAREER PORTAL' },
    { key: 'HOME_TITLE_ID', id: 'Judul utama (Indonesia)', en: 'Main heading (Indonesian)', def: 'Temukan peluang karier Anda' },
    { key: 'HOME_TITLE_EN', id: 'Judul utama (Inggris)', en: 'Main heading (English)', def: 'Find your next career opportunity' },
    { key: 'HOME_HIGHLIGHT_ID', id: 'Teks judul berwarna (Indonesia)', en: 'Highlight heading (Indonesian)', def: '' },
    { key: 'HOME_HIGHLIGHT_EN', id: 'Teks judul berwarna (Inggris)', en: 'Highlight heading (English)', def: '' },
    { key: 'HOME_DESCRIPTION_ID', type: 'textarea', id: 'Deskripsi hero (Indonesia)', en: 'Hero description (Indonesian)', def: 'Temukan lowongan kerja terbaru dari berbagai wilayah di Indonesia, serta informasi karier yang relevan.' },
    { key: 'HOME_DESCRIPTION_EN', type: 'textarea', id: 'Deskripsi hero (Inggris)', en: 'Hero description (English)', def: 'Explore the latest vacancies and career insights across Indonesia.' },
    { key: 'HOME_CTA_TEXT_ID', id: 'Teks tombol utama (Indonesia)', en: 'Primary button (Indonesian)', def: '' , placeholder: 'Contoh: Pasang Lowongan' },
    { key: 'HOME_CTA_TEXT_EN', id: 'Teks tombol utama (Inggris)', en: 'Primary button (English)', def: '', placeholder: 'Example: Post a Job' },
    { key: 'HOME_CTA_LINK', type: 'url', id: 'Tujuan tombol utama (opsional)', en: 'Primary button URL (optional)', placeholder: '/dashboard/lowongan atau https://...', def: '' },
    { key: 'PARTNERS_ENABLED', type: 'toggle', id: 'Tampilkan Mitra & Kolaborasi di Beranda', en: 'Show Partners & Collaborators on Home', def: 'true', noteId: 'Section otomatis tersembunyi jika belum ada mitra aktif atau kerja sama di luar tanggal berlaku.', noteEn: 'Section stays hidden when no partners are active and in date.' },
    { key: 'PARTNERS_TITLE_ID', id: 'Judul mitra (Indonesia)', en: 'Partners heading (Indonesian)', def: 'Mitra & Kolaborator Kami' },
    { key: 'PARTNERS_TITLE_EN', id: 'Judul mitra (English)', en: 'Partners heading (English)', def: 'Our Partners & Collaborators' },
    { key: 'PARTNERS_DESCRIPTION_ID', type: 'textarea', id: 'Deskripsi mitra (Indonesia)', en: 'Partners description (Indonesian)', def: 'Bersama mitra untuk membuka peluang karier.' },
    { key: 'PARTNERS_DESCRIPTION_EN', type: 'textarea', id: 'Deskripsi mitra (English)', en: 'Partners description (English)', def: 'Working with partners to expand career opportunities.' },
    { key: 'HOME_HERO_SLIDES', type: 'slides', id: 'Manajemen Slider Hero', en: 'Hero Slider Management', def: '[]' },
  ],
  legal: ['PRIVACY','COOKIES','TERMS'].flatMap(kind=>['ID','EN'].map(lang=>({key:`LEGAL_${kind}_${lang}`,type:'richtext',id:`${({PRIVACY:'Kebijakan Privasi',COOKIES:'Kebijakan Cookie',TERMS:'Syarat & Ketentuan'})[kind]} (${lang})`,en:`${({PRIVACY:'Privacy Policy',COOKIES:'Cookie Policy',TERMS:'Terms & Conditions'})[kind]} (${lang})`,def:'',placeholder:'Tulis kebijakan yang telah ditinjau...',noteId:'Gunakan judul, daftar, tautan dan tabel. Maksimal 24.000 byte HTML per bahasa. Perbarui PRIVACY_POLICY_VERSION di .env bila ketentuan consent berubah.',noteEn:'Use headings, lists, links and tables. Maximum 24,000 HTML bytes per language. Update PRIVACY_POLICY_VERSION in .env when consent terms change.'}))),
  notifications: [
    {key:'NOTIFY_RECRUITMENT',type:'toggle',id:'Notifikasi perubahan seleksi melalui email',en:'Recruitment status email notifications',def:'true',noteId:'Mengirim email melalui Resend kepada pelamar saat status atau jadwal berubah.',noteEn:'Send applicant notifications via Resend when selection changes.'},
  ],
  blog: [
    { key: 'BLOG_PAGE_SIZE', type: 'select', id: 'Jumlah artikel per halaman', en: 'Articles per page', def: '8', options: [6,8,12,16,20].map(n=>({value:String(n),id:`${n} artikel`,en:`${n} articles`})) },
  ]
});
const TITLES = {
  identity:{id:'Identitas badan usaha & kontak bersama',en:'Company identity & shared contact'},
  legal: {id:'Privasi, Cookie & Ketentuan',en:'Privacy, Cookies & Terms'},
  operations: { id: 'Pemeliharaan & Pengumuman', en: 'Maintenance & Announcements' },
  homepage: { id: 'Konten Beranda', en: 'Homepage Content' },
  notifications: { id: 'Email & Notifikasi', en: 'Email & Notifications' },
  blog: { id: 'Blog & Artikel', en: 'Blog & Articles' },
};
const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0,16);
};
const toUtcISO = (local) => local ? new Date(local).toISOString() : '';

export default function AdminOperationalSettings({ networkEnabled=false, section, lang = 'id', theme = 'light', canEdit = false, onOpenPartners }) {
  const fields = useMemo(() => (FIELDS[section] || []).filter(f=>!(networkEnabled&&section==='homepage'&&f.key.startsWith('HOME_'))), [section,networkEnabled]);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [ready,setReady]=useState(false);
  const [legalKind,setLegalKind]=useState('PRIVACY');
  const [legalLang,setLegalLang]=useState(lang==='en'?'EN':'ID');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
    const changedSettingsRef = useRef(new Set());
  const dark = theme === 'dark';
  const label = (field) => field[lang === 'en' ? 'en' : 'id'];
  useEffect(() => {
    let alive = true;
    setLoading(true); setReady(false); setError(''); setNotice('');
    api.get('/admin/settings').then(response => {
      if (!alive) return;
      const rows = new Map((response.data?.settings || []).map(row => [row.key, String(row.value ?? '')]));
      changedSettingsRef.current = new Set();
      // A blank value means the Home currently renders its built-in copy.
      // Show that *effective* copy in the form instead of misleading blank inputs.
      setValues(Object.fromEntries(fields.map(field => {
        const value = rows.get(field.key);
        if (field.type === 'datetime') return [field.key, toLocalInput(value || '')];
        if (section === 'homepage' && field.key !== 'HOME_CTA_LINK' && field.key !== 'HOME_HERO_SLIDES') {
          return [field.key, value || field.def];
        }
        return [field.key, field.type==='richtext'?legalHtml(value ?? field.def):(value ?? field.def)];
      })));
      setReady(true);
    }).catch(err => { if (alive) setError(getApiErrorMessage(err,lang==='en'?'Unable to load settings.':'Gagal memuat pengaturan.',lang)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [section, fields]);
  const setValue = (key, value) => { changedSettingsRef.current.add(key); setValues(prev => ({...prev, [key]:value})); setNotice(''); };
  const save = async (event) => {
    event.preventDefault();
    if (!canEdit || saving || !ready) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const selectedFields = fields.filter(field => changedSettingsRef.current.has(field.key));
      if (!selectedFields.length) {setNotice(lang==='en'?'No changes to save.':'Tidak ada perubahan untuk disimpan.');return;}
      const settings = selectedFields.map(field => ({
        key: field.key,
        value: field.type === 'datetime' ? toUtcISO(values[field.key]) : field.type==='richtext'?legalHtml(values[field.key]):String(values[field.key] ?? field.def)
      }));
      if(settings.some(item=>item.key.startsWith('LEGAL_') && new TextEncoder().encode(item.value).length>24000)) throw new Error(lang==='en'?'Policy HTML exceeds 24,000 bytes.':'HTML kebijakan melebihi 24.000 byte.');
      await api.put('/admin/settings', { settings });
      changedSettingsRef.current = new Set();
      await useSiteConfigStore.getState().load({force:true});
      setNotice(lang === 'en' ? 'Settings saved successfully.' : 'Pengaturan berhasil disimpan.');
    } catch (err) {
      setError(getApiErrorMessage(err,lang==='en'?'Could not save settings.':'Gagal menyimpan pengaturan.',lang));
    } finally { setSaving(false); }
  };
  const inputStyle = `w-full min-w-0 rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-500/40 ${dark ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900'}`;
  return (
    <form onSubmit={save} className="space-y-5 w-full max-w-none min-w-0">
      <div className={`rounded-2xl border p-4 sm:p-6 ${dark ? 'bg-[#0d1a2b] border-[#29405d]' : 'bg-white border-slate-200'}`}>
        <h3 className="font-bold text-base sm:text-lg mb-4">{section==='legal'?(lang==='en'?'Policy Editor':'Editor Kebijakan'):section==='homepage'?(networkEnabled?(lang==='en'?'Network partners':'Mitra jaringan'):(lang==='en'?'Homepage Sections':'Bagian Beranda')):(TITLES[section]?.[lang] || section)}</h3>
        {loading ? <LoadingSkeleton kind="form" count={3} /> : !ready ? null : (
          <fieldset disabled={saving} className="min-w-0 border-0 p-0">
          {section==='legal'&&<div className="lb-settings-tabs">{[['PRIVACY','Kebijakan Privasi','Privacy Policy'],['COOKIES','Kebijakan Cookie','Cookie Policy'],['TERMS','Syarat & Ketentuan','Terms & Conditions']].map(([key,id,en])=><button key={key} type="button" className={'lb-button '+(legalKind===key?'':'lb-outline')} aria-pressed={legalKind===key} onClick={()=>setLegalKind(key)}>{lang==='en'?en:id}</button>)}<div className="lb-settings-languages">{['ID','EN'].map(code=><button key={code} type="button" aria-pressed={legalLang===code} className={'lb-button '+(legalLang===code?'':'lb-outline')} onClick={()=>setLegalLang(code)}>{code==='ID'?'Indonesia':'English'}</button>)}</div></div>}
          {section==='homepage'&&!networkEnabled&&<div className="lb-settings-intro"><p>{lang==='en'?'Customize the job portal hero, optional banner slides and partner section. Changes apply to the public homepage.':'Atur judul pencarian lowongan, slider opsional, dan bagian mitra. Perubahan berlaku pada beranda publik.'}</p><button type="button" disabled={!canEdit} className="lb-button lb-outline" onClick={async ()=>{if((await confirmDialog(lang==='en'?'Reset homepage text? Custom slides and partners are retained.':'Reset teks utama beranda? Slide kustom dan mitra tetap dipertahankan.')))fields.filter(f=>f.key.startsWith('HOME_')&&f.type!=='slides').forEach(f=>setValue(f.key,f.def))}}>{lang==='en'?'Reset homepage text':'Reset Teks Beranda'}</button></div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5">
            {fields.filter(field=>section!=='legal'||field.key===`LEGAL_${legalKind}_${legalLang}`).map(field => (
              <Fragment key={field.key}>
              {section==='homepage'&&['HOME_BADGE_ID','HOME_CTA_TEXT_ID','PARTNERS_ENABLED','HOME_HERO_SLIDES'].includes(field.key)&&<h4 className="lb-settings-group-title md:col-span-2">{({HOME_BADGE_ID:lang==='en'?'Search hero':'Bagian Pencarian Lowongan',HOME_CTA_TEXT_ID:lang==='en'?'Optional call to action':'Tombol Aksi Tambahan',PARTNERS_ENABLED:lang==='en'?'Partners':'Mitra & Kolaborasi',HOME_HERO_SLIDES:lang==='en'?'Homepage banner':'Banner Beranda'})[field.key]}</h4>}
              <div className={`min-w-0 ${['textarea','slides','richtext'].includes(field.type) || field.key==='PARTNERS_ENABLED' ? 'md:col-span-2' : ''}`}>
                {field.type === 'slides' ? (
                  <AdminHeroSliderEditor value={values[field.key] || '[]'} onChange={value => setValue(field.key, value)} canEdit={canEdit&&!saving} lang={lang} theme={theme} />
                ) : field.type === 'toggle' ? (
                  <label className="flex min-w-0 items-start gap-3 cursor-pointer">
                    <input type="checkbox" disabled={!canEdit} checked={values[field.key] === 'true'} onChange={e=>setValue(field.key, String(e.target.checked))} className="mt-1 h-4 w-4 shrink-0 accent-cyan-500" />
                    <span className="block min-w-0"><span className="block font-semibold text-sm">{label(field)}</span>{(field.noteId || field.noteEn) && <span className="text-xs opacity-65 leading-relaxed">{lang === 'en' ? field.noteEn : field.noteId}</span>}</span>
                  </label>
                ) : (
                  <>
                    <label htmlFor={`ops-${field.key}`} className="block mb-1.5 text-sm font-semibold">{label(field)}</label>
                    {field.type === 'richtext' ? (
                      <div className="lb-rich-editor-wrap lb-policy-editor min-w-0 w-full max-w-full"><LokerRichTextEditor key={field.key} mode="policy" language={lang} disabled={!canEdit||saving} data={values[field.key]||''} config={{placeholder:lang==='en'?'Write the reviewed policy…':'Tulis kebijakan yang telah ditinjau…'}} onChange={(_,editor)=>setValue(field.key,editor.getData())}/></div>
                    ) : field.type === 'textarea' ? (
                      <textarea id={`ops-${field.key}`} rows={section==='legal'?10:3} placeholder={field.placeholder||label(field)} disabled={!canEdit} value={values[field.key] ?? ''} onChange={e=>setValue(field.key,e.target.value)} className={`${inputStyle} resize-y`} />
                    ) : field.type === 'select' ? (
                      <select id={`ops-${field.key}`} disabled={!canEdit} value={values[field.key] ?? field.def} onChange={e=>setValue(field.key,e.target.value)} className={inputStyle}>
                        {field.options.map(opt => <option key={opt.value} value={opt.value}>{opt[lang === 'en' ? 'en' : 'id']}</option>)}
                      </select>
                    ) : (
                      <input id={`ops-${field.key}`} type={field.type === 'datetime' ? 'datetime-local' : field.type === 'number' ? 'number' : 'text'} min={field.min} max={field.max} placeholder={field.placeholder || label(field)} disabled={!canEdit} value={values[field.key] ?? ''} onChange={e=>setValue(field.key,e.target.value)} className={inputStyle} />
                    )}
                    {(field.noteId || field.noteEn) && <p className="mt-1 text-xs opacity-65 leading-relaxed">{lang === 'en' ? field.noteEn : field.noteId}</p>}
                    {field.key === 'HOME_CTA_LINK' && <p className="mt-1 text-xs opacity-65 leading-relaxed">{lang === 'en' ? 'The extra button is hidden unless both its label and destination are filled.' : 'Tombol tambahan hanya tampil jika teks tombol dan tautan tujuan diisi.'}</p>}

                  </>
                )}
              </div>
              </Fragment>
            ))}
          </div>
          </fieldset>
        )}
      </div>
      {section === 'homepage' && <div className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${dark ? 'border-slate-700 bg-[#0d1a2b]' : 'border-slate-200 bg-slate-50'}`}><div><h4 className="text-sm font-bold">{lang === 'en' ? 'Partner logos and collaborations' : 'Logo mitra dan kolaborasi'}</h4><p className="mt-1 text-xs opacity-70">{lang === 'en' ? 'Add, edit, sort, or deactivate partner logos in a dedicated manager.' : 'Tambahkan, edit, urutkan, atau nonaktifkan logo mitra melalui pengelola khusus.'}</p></div><button type="button" onClick={onOpenPartners} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-cyan-500/50 px-3 py-2 text-sm font-bold text-cyan-500 hover:bg-cyan-500/10"><Users size={16}/>{lang === 'en' ? 'Manage Partners' : 'Kelola Mitra'}<ArrowUpRight size={15}/></button></div>}
      {section === 'operations' && <div className="flex items-start gap-2 text-xs opacity-70"><AlertCircle size={16} className="shrink-0" />{lang === 'en' ? 'Maintenance blocks public navigation in the frontend; API/webhook operations continue. Test a recovery path to Admin before enabling.' : 'Mode pemeliharaan membatasi akses halaman publik. Pemrosesan pembayaran tetap berjalan. Pastikan Anda dapat kembali ke panel administrator sebelum mengaktifkannya.'}</div>}
      {!!error && <div role="alert" className="rounded-xl border border-red-400/40 p-3 text-sm text-red-500">{error}</div>}
      {!!notice && <div role="status" className="rounded-xl border border-emerald-500/40 p-3 text-sm text-emerald-500">{notice}</div>}
      {canEdit && <button type="submit" disabled={loading || saving || !ready} className="lb-button lb-settings-save"><Save size={17}/>{saving ? (lang === 'en' ? 'Saving…' : 'Menyimpan…') : (lang === 'en' ? 'Save This Section' : 'Simpan Pengaturan Bagian Ini')}</button>}
    </form>
  );
}
