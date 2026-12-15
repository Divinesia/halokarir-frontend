import {useState} from 'react';
import api,{getApiErrorMessage} from '../api/axios';
import LokerFormDialog from './LokerFormDialog';
import '../styles/HaloJobDistribution.css';
export function distributionReason(job,en=false){return ({NO_DESTINATION:en?'No destination selected':'Portal tujuan belum ditentukan',NO_ACTIVE_DESTINATION:en?'No active destination':'Tidak ada portal tujuan aktif',NOT_PUBLISHED:en?'Not published':'Belum terbit atau ditutup',SCHEDULED:en?'Scheduled':'Menunggu jadwal terbit',EXPIRED:en?'Expired':'Masa tayang berakhir',PUBLIC_RESTRICTED:en?'Public eligibility not met':'Belum memenuhi syarat publikasi',LIVE:en?'Live':'Sedang tayang'})[job.visibilityReason]||'';}
export function PortalChoices({sites,selected,onChange,en=false,disabled=false}){
 const t=(a,b)=>en?b:a;
 return <fieldset className="hk-dist-choice-list" disabled={disabled}><legend>{t('Portal tujuan','Destination portals')} · {selected.length}</legend>{sites.map(s=>{const active=s.active??['HUB','ACTIVE'].includes(s.operationalStatus),checked=selected.includes(s.id);return <label key={s.id} className="hk-dist-choice"><input type="checkbox" checked={checked} disabled={!active&&!checked} onChange={e=>onChange(e.target.checked?[...selected,s.id]:selected.filter(id=>id!==s.id))}/><span><strong>{s.name}</strong><small>{s.hostname||''}{!active?' · '+t('Nonaktif','Inactive'):''}</small></span></label>})}</fieldset>;
}
export default function JobDistributionDialog({job,sites,en=false,onClose,onSaved}){
 const t=(a,b)=>en?b:a;
 const [selected,setSelected]=useState(()=> (job.selectedSites||[]).map(s=>s.id));
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const available=sites.some(s=>selected.includes(s.id)&&(s.active??['HUB','ACTIVE'].includes(s.operationalStatus)));
 async function save(e){e.preventDefault();if(busy||!available)return;setBusy(true);setError('');try{const r=await api.put('/admin/network/distribution/'+job.id,{siteIds:selected});onSaved(r.data);onClose();}catch(e){setError(getApiErrorMessage(e));}finally{setBusy(false);}}
 return <LokerFormDialog title={t('Atur distribusi lowongan','Manage job distribution')} description={job.title} en={en} busy={busy} error={error} onClose={onClose} wide><form className="lb-form hk-dist-form" onSubmit={save}>
 <p>{t('Centang hanya portal yang boleh menampilkan lowongan ini. HaloKarir dan portal asal tidak wajib dipilih. Lokasi pekerjaan tidak mengubah pilihan.','Select only the portals allowed to display this job. HaloKarir and the origin portal are optional. Job location does not change your selection.')}</p>
 <PortalChoices sites={sites} selected={selected} onChange={setSelected} en={en} disabled={busy}/>
 {!available&&<p role="status" className="lb-muted">{t('Pilih minimal satu portal aktif.','Select at least one active portal.')}</p>}
 <p className="lb-muted">{t('Portal pilihan hanya tayang saat lowongan aktif dan portal tersedia. Portal asal, biaya, dan kuota tidak berubah. Mesin pencari menggunakan satu URL canonical yang aktif.','Selected portals display the job only when both the job and portal are active. Origin, fees and credits are unchanged. Search engines use one active canonical URL.')}</p>
 <div className="lb-row"><button type="submit" className="lb-button" disabled={busy||!available}>{busy?t('Menyimpan…','Saving…'):t('Simpan distribusi','Save distribution')}</button><button type="button" className="lb-button lb-outline" disabled={busy} onClick={onClose}>{t('Batal','Cancel')}</button></div></form></LokerFormDialog>;
}
