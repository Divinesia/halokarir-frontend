import HaloIconButton from './HaloIconButton';
import {confirmDialog} from '../utils/haloAlertsV16d';
import LokerFormDialog from './LokerFormDialog';
import {mediaSrc} from '../utils/lokerMedia';
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Images, Plus, Trash2, Pencil } from 'lucide-react';
import AdminGalleryPicker from './AdminGalleryPicker';

const isLegacySlide = item => /^built-in-(venue|editor|presentation)$/.test(String(item?.id||'')) || /^\/showcase\/home-hero-(venue|editor|presentation)\.webp(?:[?#]|$)/.test(String(item?.image||''));

const safeImage=value=>{if(!value||value.length>400||/[\r\n\u0000-\u001F<>]/.test(value))return false;if(/^\/(?!\/)[a-zA-Z0-9/_?#&%.=+~-]*$/.test(value))return true;try{const url=new URL(value);return url.protocol==='https:'&&!url.username&&!url.password&&(!url.port||url.port==='443')&&!/\s/.test(value)}catch{return false}};

const nextId = () => `hero-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

export default function AdminHeroSliderEditor({ value = '[]', onChange, canEdit = false, lang = 'id', theme = 'dark' }) {
  const isEn = lang === 'en';
  const dark = theme === 'dark';
  const text = (id, en) => isEn ? en : id;
  const [gallerySlideId, setGallerySlideId] = useState('');
  const [draft,setDraft]=useState(null); const [draftError,setDraftError]=useState('');
  const parsed = useMemo(() => {
    try {
      const rows = JSON.parse(String(value || '[]'));
      if (Array.isArray(rows)) return { slides: rows.filter(item=>item&&typeof item==='object'&&!isLegacySlide(item)), legacy:rows.some(isLegacySlide), error: false };
    } catch (_) { /* Show a warning instead of silently hiding corrupt saved data. */ }
    return { slides: [], error: true };
  }, [value]);
  const slides = parsed.slides;
  const update = next => onChange?.(JSON.stringify(next));
  const updateField = (id, field, nextValue) => setDraft(item=>item?.id===id?{...item,[field]:nextValue}:item);
  const closeDraft=()=>{setGallerySlideId('');setDraft(null);setDraftError('')};
  const apply=e=>{e.preventDefault();if(!canEdit||!draft)return;const image=String(draft.image||'').trim();if(!safeImage(image)){setDraftError(text('Pilih gambar atau masukkan URL HTTPS/path gambar yang aman.','Select an image or enter a safe HTTPS/local image path.'));return;}const row={...draft,image};const exists=slides.some(x=>x.id===row.id);if(!exists&&slides.length>=30)return;update(exists?slides.map(x=>x.id===row.id?row:x):[...slides,row]);closeDraft()};
  const shift = (index, direction) => {
    const other = index + direction;
    if (other < 0 || other >= slides.length) return;
    const next = [...slides];
    [next[index], next[other]] = [next[other], next[index]];
    update(next);
  };
  const add = () => {
    if (slides.length >= 30) return;
    setDraftError('');setDraft({ id: nextId(), image: '', labelId: '', labelEn: '', detailId: '', detailEn: '' });
  };
  const inputClass = `w-full min-w-0 rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-cyan-500/40 disabled:opacity-60 ${dark ? 'border-slate-700 bg-slate-900 text-white' : 'border-slate-200 bg-white text-slate-900'}`;
  const cardClass = `rounded-xl border p-3 sm:p-4 ${dark ? 'border-slate-700 bg-[#101f32]' : 'border-slate-200 bg-slate-50'}`;

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h4 className="text-base font-bold">{text('Manajemen Slider Hero', 'Hero Slider Management')}</h4>
          <p className="max-w-3xl text-sm opacity-70 leading-relaxed">{text('Kelola gambar, judul, dan deskripsi slider beranda. Jika daftar kosong, slider tidak ditampilkan.', 'Manage homepage slider images, titles, and descriptions. When the list is empty, the slider is hidden.')}</p>
          <p className="text-xs opacity-60">{text('Urutan mengikuti posisi kartu. Perubahan berlaku setelah Simpan Pengaturan Bagian Ini.', 'Cards appear in the order shown. Changes go live after Save This Section.')}</p>
        </div>
        <span className="shrink-0 rounded-full border border-cyan-500/30 px-3 py-1.5 text-xs font-bold text-cyan-500">{slides.length ? `${slides.length} ${text('slide kustom', 'custom slides')}` : text('Slider nonaktif', 'Slider hidden')}</span>
      </div>

      {parsed.error && <p role="alert" className="rounded-xl border border-red-500/30 p-3 text-sm text-red-500">{text('Daftar slide tersimpan tidak valid. Periksa pengaturan sebelum menggantinya.', 'Saved slider data is invalid. Review settings before replacing it.')}</p>}

      {parsed.legacy && <div className={cardClass}><p>{text('Daftar memuat banner yang tidak ditampilkan. Rapikan daftar untuk menyimpan banner yang dipilih.', 'Some banners are not displayed. Clean the list to keep the selected banners.')}</p><button type="button" disabled={!canEdit} className="lb-button lb-outline" onClick={()=>update(slides)}>{text('Rapikan Daftar Banner','Clean Banner List')}</button></div>}
      {slides.length===0&&<div className="lb-settings-empty"><Images size={26}/><p>{text('Belum ada banner beranda. Tambahkan slide dan pilih gambar dari File Manager.','No homepage banners. Add a slide and choose an image from File Manager.')}</p></div>}

      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!canEdit || slides.length >= 30} onClick={add} className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-3 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-400 disabled:opacity-50"><Plus size={16}/>{text('Tambah Slide', 'Add Slide')}</button>
        {slides.length > 0 && <button type="button" disabled={!canEdit} onClick={async () => { if ((await confirmDialog(text('Hapus semua slide dan sembunyikan slider?', 'Remove all slides and hide the slider?')))) update([]); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-500/30 px-3 py-2.5 text-sm font-semibold hover:bg-slate-500/10 disabled:opacity-50"><Trash2 size={16}/>{text('Hapus Semua Slide', 'Remove All Slides')}</button>}
      </div>

      {slides.map((slide, index) => (
        <div key={slide.id} className={cardClass}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold">{text('Slide', 'Slide')} {index + 1}</span>
            <div className="flex items-center gap-1.5">
              <button type="button" disabled={!canEdit || index === 0} onClick={() => shift(index, -1)} title={text('Pindahkan ke atas', 'Move up')} aria-label={text('Pindahkan slide ke atas', 'Move slide up')} className="rounded-lg border border-slate-500/30 p-2 disabled:opacity-35"><ArrowUp size={16}/></button>
              <button type="button" disabled={!canEdit || index === slides.length - 1} onClick={() => shift(index, 1)} title={text('Pindahkan ke bawah', 'Move down')} aria-label={text('Pindahkan slide ke bawah', 'Move slide down')} className="rounded-lg border border-slate-500/30 p-2 disabled:opacity-35"><ArrowDown size={16}/></button>
              <button type="button" disabled={!canEdit} onClick={() => update(slides.filter(item => item.id !== slide.id))} title={text('Hapus slide', 'Delete slide')} aria-label={text('Hapus slide', 'Delete slide')} className="rounded-lg border border-red-500/30 p-2 text-red-500 disabled:opacity-35"><Trash2 size={16}/></button>
            </div>
          </div>
          <div className="lb-row"><div className="w-28 aspect-video rounded-lg overflow-hidden border border-slate-500/25 shrink-0">{slide.image?<img src={mediaSrc(slide.image)} alt="" className="w-full h-full object-contain"/>:<Images size={28}/>}</div><div className="min-w-0 flex-1"><strong>{(isEn?slide.labelEn:slide.labelId)||text('Tanpa judul','Untitled')}</strong><p className="text-xs opacity-70 break-all">{slide.image}</p></div><HaloIconButton icon="edit" label="Edit" type="button" className="lb-button lb-outline" disabled={!canEdit} onClick={()=>{setDraft({...slide});setDraftError('')}} /></div>
        </div>
      ))}
      {draft&&<LokerFormDialog title={slides.some(x=>x.id===draft.id)?text('Edit Slide','Edit Slide'):text('Tambah Slide','Add Slide')} en={isEn} error={draftError} onClose={closeDraft} wide><form className="lb-form" onSubmit={apply}>          <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,240px)_minmax(0,1fr)]">
            <div className="min-w-0 space-y-2">
              <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-slate-500/25 bg-slate-950/10">
                {draft.image ? <img src={mediaSrc(draft.image)} alt={draft.labelId || text('Gambar slide','Slide image')} loading="lazy" className="h-full w-full object-contain"/> : <Images size={30} className="opacity-30"/>}
              </div>
              <label htmlFor={`hero-img-${draft.id}`} className="block text-xs font-bold">{text('URL gambar (wajib)', 'Image URL (required)')}</label>
              <input id={`hero-img-${draft.id}`} value={draft.image || ''} disabled={!canEdit} onChange={e => updateField(draft.id, 'image', e.target.value)} placeholder="/uploads/... atau https://..." className={inputClass}/>
              <button type="button" disabled={!canEdit} onClick={() => setGallerySlideId(draft.id)} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 px-3 py-2.5 text-xs font-bold text-cyan-500 hover:bg-cyan-500/10 disabled:opacity-50"><Images size={15}/>{text('Sisipkan Gambar', 'Insert Image')}</button>
            </div>
            <div className="grid min-w-0 gap-3 sm:grid-cols-2">
              {[
                ['labelId', 'Judul (Indonesia)', 'Title (Indonesian)', 85],
                ['labelEn', 'Judul (English)', 'Title (English)', 85],
                ['detailId', 'Deskripsi (Indonesia)', 'Description (Indonesian)', 350],
                ['detailEn', 'Deskripsi (English)', 'Description (English)', 350]
              ].map(([field, id, en, max]) => (
                <div className="min-w-0" key={field}>
                  <label htmlFor={`hero-${draft.id}-${field}`} className="mb-1.5 block text-xs font-semibold">{text(id, en)}</label>
                  {field.startsWith('detail') ? <textarea id={`hero-${draft.id}-${field}`} rows={3} maxLength={max} disabled={!canEdit} placeholder={text(id,en)} value={draft[field] || ''} onChange={e => updateField(draft.id, field, e.target.value)} className={`${inputClass} resize-y`}/> : <input id={`hero-${draft.id}-${field}`} maxLength={max} disabled={!canEdit} placeholder={text(id,en)} value={draft[field] || ''} onChange={e => updateField(draft.id, field, e.target.value)} className={inputClass}/>}
                </div>
              ))}
            </div>
          </div>
<div className="lb-row"><button type="button" className="lb-button lb-outline" onClick={closeDraft}>{text('Batal','Cancel')}</button><button type="submit" className="lb-button" disabled={!canEdit}>{text('Terapkan','Apply')}</button></div></form></LokerFormDialog>}
      <p className="text-xs opacity-65">{text('Maksimal 30 slide. Semua gambar dipilih dari Galeri yang sudah tersedia atau melalui URL HTTPS/path lokal yang aman.', 'Maximum 30 slides. Images come from the existing Gallery or a safe HTTPS/local path.')}</p>
      <AdminGalleryPicker open={Boolean(gallerySlideId)} lang={lang} theme={theme} purpose="hero" onClose={() => setGallerySlideId('')} onSelect={asset => {
        const id = gallerySlideId;
        if (id && asset?.url) updateField(id, 'image', String(asset.url));
        setGallerySlideId('');
      }}/>
    </div>
  );
}
