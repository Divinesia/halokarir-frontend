import HaloIconButton from './HaloIconButton';
import {useEffect,useState} from 'react';
import {Globe,Settings2} from 'lucide-react';
import api,{getApiErrorMessage} from '../api/axios';
import LokerFormDialog from './LokerFormDialog';
import {TableSearch,TablePager} from './LokerAdminTable';
import {LoadingSkeleton} from './LoadingSkeleton';
import {uiLabel} from '../utils/portalUiCopy.mjs';
import JobDistributionDialog,{distributionReason} from './JobDistributionDialog';
import '../styles/HaloJobDistribution.css';
const msg=e=>getApiErrorMessage(e);
export default function HaloDistributionPanel({en=false,portals}){
 const tr=(id,eng)=>en?eng:id;
 const [data,setData]=useState(null),[summary,setSummary]=useState(null),[page,setPage]=useState(1),[q,setQ]=useState(''),[revision,setRevision]=useState(0),[error,setError]=useState(''),[editing,setEditing]=useState(null),[busy,setBusy]=useState(false),[dialogError,setDialogError]=useState('');
 useEffect(()=>{let live=true;setData(null);setError('');api.get('/admin/network/distribution',{params:{page,q}}).then(r=>{if(live){setData(r.data);if(page>Math.max(1,Math.ceil(r.data.total/r.data.limit)))setPage(Math.max(1,Math.ceil(r.data.total/r.data.limit)))}}).catch(e=>{if(live)setError(msg(e))});return()=>{live=false}},[page,q,revision,portals]);
 useEffect(()=>{let live=true;api.get('/admin/network/summary').then(r=>{if(live)setSummary(r.data)}).catch(e=>{if(live)setError(msg(e))});return()=>{live=false}},[revision,portals]);
 const open=j=>{setDialogError('');setEditing({job:j,selected:j.publications.filter(p=>p.state==='PLANNED').map(p=>p.siteId)});};
 const toggle=async(s,checked)=>{if(busy)return;setBusy(true);setDialogError('');try{await api.put(`/admin/network/distribution/${editing.job.id}/${s.id}`,{selected:checked});setEditing(v=>v?{...v,selected:checked?[...new Set([...v.selected,s.id])]:v.selected.filter(x=>x!==s.id)}:v);setRevision(v=>v+1)}catch(e){setDialogError(msg(e))}finally{setBusy(false)}};
 return <section className="lb-panel" style={{marginTop:24}}><h2><Globe size={20}/> {tr('Distribusi Lowongan','Job distribution')}</h2>
 <p className="lb-muted">{data?.explicit?tr('Tentukan portal tujuan secara manual. Pilihan tersimpan berbeda dari portal yang sedang tayang. Tidak ada distribusi otomatis berdasarkan wilayah.','Choose destinations manually. Saved selections are distinct from live portals. No automatic regional distribution.'):tr('Ketersediaan tayangan mengikuti status lowongan dan pengaturan masing-masing portal.','Availability depends on job status and portal settings.')}</p>
 {summary&&<div className="lb-table-wrap" tabIndex={0} role="region" aria-label={en?'Portal performance':'Kinerja portal'}><table><thead><tr><th>Portal</th><th>{tr('Akun','Accounts')}</th><th>{tr('Artikel','Articles')}</th><th>{tr('Lowongan asal','Jobs by origin')}</th>{summary.sites.some(s=>s.liveJobs!==undefined)&&<><th>{tr('Tujuan ditetapkan','Assigned jobs')}</th><th>{tr('Sedang tayang','Live jobs')}</th></>}<th>{tr('Transaksi','Orders')}</th><th>{tr('Pembayaran bruto tercatat*','Recorded gross payments*')}</th></tr></thead><tbody>{summary.sites.map(s=><tr key={s.id??'unknown'}><td>{s.id===null?tr('Belum teratribusi','Unattributed'):s.name}</td><td>{s.users}</td><td>{s.articles}</td><td>{s.jobs}</td>{summary.sites.some(s=>s.liveJobs!==undefined)&&<><td>{s.selectedJobs??'—'}</td><td>{s.liveJobs??'—'}</td></>}<td>{s.orders}</td><td>{new Intl.NumberFormat(en?'en-ID':'id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number(s.paidGross||0))}</td></tr>)}</tbody></table><p className="lb-muted">{tr('Kolom asal menghitung setiap lowongan sekali. Kolom tujuan dan sedang tayang menghitung per portal; satu lowongan dapat dihitung di beberapa portal. * Pembayaran bruto mencakup transaksi nyata dan transfer manual yang lunas. Transaksi uji, pembatalan, dan pembayaran dalam pemeriksaan dikecualikan.','Origin counts each job once. Assigned and live counts are per portal; one job may count in several portals. * Gross payments include settled live and manual payments. Tests, reversals and pending reviews are excluded.')}</p></div>}
 <div className="lb-table-toolbar"><TableSearch en={en} value={q} onChange={v=>{setQ(v);setPage(1)}} placeholder={tr('Cari judul, perusahaan, kota...','Search title, company, city...')}/><HaloIconButton icon="refresh" label={tr('Muat ulang','Reload')} type="button" className="lb-button lb-outline" onClick={()=>setRevision(v=>v+1)} /></div>{error&&<p className="lb-error" role="alert">{error}</p>}{!data&&!error&&<LoadingSkeleton kind="rows"/>} {data&&<>
  <div className="lb-table-wrap hk-distribution" role="region" tabIndex={0} aria-label={tr('Distribusi lowongan','Job distribution')}>
   <table><thead><tr><th>{tr('Lowongan','Job')}</th><th>{tr('Status','Status')}</th>
    <th>{data.explicit?tr('Distribusi & SEO','Distribution & SEO'):tr('Portal tujuan','Destinations')}</th><th>{tr('Aksi','Action')}</th></tr></thead>
    <tbody>{data.jobs.map(j=><tr key={j.id}>
     <td><strong>{j.title}</strong><p className="lb-muted">{[j.companyName,j.city,j.district].filter(Boolean).join(' · ')}</p>
      {data.universal&&<small>{tr('Asal','Origin')} · {j.originName||tr('Belum teratribusi','Unattributed')}</small>}</td>
     <td>{uiLabel(j.status==='PUBLISHED'&&j.expiresAt&&new Date(j.expiresAt)<=new Date()?'EXPIRED':j.status,en)}</td>
     <td>{data.explicit?<><small className="lb-muted">{tr('Tujuan','Selected destinations')}</small><div className="hk-dist-sites">{j.selectedSites?.length?j.selectedSites.map(s=><span key={s.id}>{s.name}{!s.active?' · '+tr('Nonaktif','Inactive'):''}</span>):tr('Belum ditentukan','Not selected')}</div><small className="lb-muted">{tr('Tayang di','Live on')}</small><div className="hk-dist-sites">{j.visibleSites?.length?j.visibleSites.map(s=><span key={s.id}>{s.name}</span>):(distributionReason(j,en)||tr('Tidak sedang tayang','Not currently live'))}</div><small className="lb-muted">{tr('Canonical SEO','SEO canonical')}: {j.canonicalSite?.hostname||'—'}{!j.visibleSites?.length&&j.canonicalSite?' · '+tr('saat aktif','when active'):''}</small></>
      :j.publications.map(p=>data.sites.find(s=>s.id===p.siteId)?.name||p.siteId).join(', ')||'—'}</td>
     <td><button type="button" aria-label={tr('Atur','Manage')+' '+j.title} className="lb-button lb-outline" disabled={j.status==='DELETED'} onClick={()=>open(j)}><Settings2 size={16}/> {tr('Atur','Manage')}</button></td>
    </tr>)}</tbody>
   </table>
   {!data.jobs.length&&<p>{tr('Tidak ada lowongan yang sesuai.','No matching jobs.')}</p>}
  </div>
  <TablePager page={page} limit={data.limit} total={data.total} onChange={setPage} en={en}/>
 </>}
 {editing&&data?.explicit&&<JobDistributionDialog job={editing.job} sites={data.sites} en={en} onClose={()=>setEditing(null)} onSaved={()=>setRevision(v=>v+1)}/>}
 {editing&&!data?.explicit&&<LokerFormDialog en={en} title={tr('Atur Distribusi Lowongan','Manage job distribution')} description={editing.job.title} busy={busy} error={dialogError} onClose={()=>setEditing(null)}><div className="lb-form hk-dist-form">{data.sites.map(s=><label key={s.id} className="lb-row"><input type="checkbox" checked={s.status==='PILOT'||editing.selected.includes(s.id)} disabled={busy||s.status==='PILOT'} onChange={e=>toggle(s,e.target.checked)}/><span>{s.name}</span></label>)}<button type="button" className="lb-button" disabled={busy} onClick={()=>setEditing(null)}>{tr('Selesai','Done')}</button></div></LokerFormDialog>}
 </section>
}
