import HaloIconButton from '../components/HaloIconButton';
import HaloSystemHealthV16 from '../components/HaloSystemHealthV16';
import HaloAdminAuditV7 from '../components/HaloAdminAuditV7';
import JobReportQueue from '../components/JobReportQueue';
import {useContext,useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {Briefcase,Building2,Wallet,AlertCircle,ArrowRight} from 'lucide-react';
import api from '../api/axios';
import {useAppStore} from '../store/appStore';
import {useAuthStore} from '../store/authStore';
import {AdminRights} from '../components/AdminQueue';
import {visibleQueues,queuePath} from '../utils/adminQueues.mjs';
import '../styles/HaloOperational.css';

const icons={jobs:Briefcase,companies:Building2,manual:Wallet,paidReview:AlertCircle};
export default function AdminOperationalOverview(){
 const access=useContext(AdminRights);
 const demo=useAuthStore(s=>!!s.user?.isDemo);
 const en=useAppStore(s=>s.lang)==='en';
 const superAdmin=access?.isSuperAdmin===true&&!demo;
 const [state,setState]=useState(null),[reload,setReload]=useState(0);
 const t=(id,eng)=>en?eng:id;
 useEffect(()=>{
  const controller=new AbortController();
  const tasks=visibleQueues(access,demo);
  Promise.all(tasks.map(async task=>{
   try{
    const {data}=await api.get(task[2],{params:{status:task[3],limit:10,page:1,countOnly:'1'},signal:controller.signal});
    return {task,total:Number.isSafeInteger(data.total)&&data.total>=0?data.total:null};
   }catch{return {task,total:null}}
  })).then(rows=>{
   if(!controller.signal.aborted)setState({access,demo,reload,rows,time:new Date()});
  });
  return ()=>controller.abort();
 },[access,demo,reload]);
 const rows=state?.access===access&&state.demo===demo?state.rows:null;
 const loading=!rows||state.reload!==reload;
 const pending=rows?.find(row=>row.total>0);
 return <section className="hk-operational ops-home">
  <header><div><h2>{t('Antrean kerja','Work queues')}</h2>
   <p role="status">{loading?t('Memuat antrean…','Loading queues…'):t('Diperiksa pukul ','Checked at ')+state.time.toLocaleTimeString(en?'en-GB':'id-ID',{hour:'2-digit',minute:'2-digit',second:'2-digit'})}</p>
  </div><HaloIconButton icon="refresh" label={t('Muat ulang','Refresh')} disabled={loading} type="button" className="lb-button lb-outline" onClick={()=>setReload(v=>v+1)}/></header>
  {rows&&<div className="hk-operational-grid" aria-busy={loading}>{rows.map(({task,total})=>{
   const Icon=icons[task[0]];
   return <Link className="hk-operational-card" data-has-work={total>0} key={task[0]} to={queuePath(task)}>
    <Icon size={21}/><strong>{total??'—'}</strong><span>{t(task[5],task[6])}</span>
    <small>{total===null?t('Jumlah belum tersedia','Count unavailable'):total===0?t('Antrean kosong','Queue empty'):t('Buka antrean','Open queue')}<ArrowRight size={14}/></small>
   </Link>
  })}</div>}
  {!loading&&(!rows.length?<p>{t('Gunakan menu untuk membuka modul yang tersedia bagi Anda.','Use the menu to open your assigned modules.')}</p>:pending?
   <Link className="ops-start" to={queuePath(pending.task)}>{t('Mulai dari ','Start with ')+t(pending.task[5],pending.task[6]).toLowerCase()}<ArrowRight size={17}/></Link>:
   <p>{rows.some(r=>r.total===null)?t('Sebagian jumlah belum tersedia. Muat ulang untuk memeriksa kembali.','Some counts are unavailable. Refresh to retry.'):t('Semua antrean di atas kosong.','All queues above are empty.')}</p>)}
  {superAdmin&&<JobReportQueue en={en}/>}
  {superAdmin&&<HaloSystemHealthV16 en={en}/>}
  {superAdmin&&<HaloAdminAuditV7 en={en}/>}
 </section>
}
