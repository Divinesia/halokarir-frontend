import {uiError} from '../utils/portalUiCopy.mjs';
import {confirmDialog} from '../utils/haloAlertsV16d';
import HaloLegacyMobileNavV16c from '../components/HaloLegacyMobileNavV16c';
import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {startHaloSso} from '../utils/haloSso.mjs';
import {request,restore,takeCallback} from './session.mjs';
import './style.css';
import Dashboard from './Dashboard.jsx';
function Account(){
 const [config,setConfig]=useState(null),[session,setSession]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let live=true;(async()=>{try{
  let payload,callbackError;try{payload=takeCallback();}catch(e){callbackError=e;}
  const cfg=await request('sso/config');if(!cfg.enabled||!cfg.clientId||!cfg.site)throw Error('Akun portal belum diaktifkan.');
  if(!live)return;setConfig(cfg);document.title=cfg.site.name+' — HaloKarir Account';
  try{if(callbackError)throw callbackError;const data=await restore(payload);if(live)setSession(data);}catch(e){if(live&&e.status!==401)setError(uiError(e));}
 }catch(e){if(live)setError(uiError(e));}finally{if(live)setLoading(false);}})();return()=>{live=false;};},[]);
 async function enter(mode){setBusy(true);setError('');try{await startHaloSso(config.accountUrl,'/account',mode,config.clientId);}catch(e){setError(uiError(e));setBusy(false);}}
 async function logout(all){if(all&&!(await confirmDialog('Keluar dari seluruh sesi HaloKarir pada semua perangkat dan portal?')))return;setBusy(true);setError('');try{if(all){const fresh=await request('refresh',{});await request('sso/logout-all',{},fresh.token);}else {await request('logout',{});setSession(null);location.replace('/');return;}setSession(null);}catch(e){if(e.status===401)setSession(null);setError(uiError(e));}finally{setBusy(false);}}
 const name=config?.site?.name||'HaloKarir Network';
 return <main className={session?.user?'hk-cat-satellite':''}><header><a href="/" className="brand">{name}</a><span className="tag">HaloKarir Network</span></header><section className="card"><p className="eyebrow">HaloKarir Account</p><h1>{loading?'Memeriksa sesi':session?.user?'Akun saya':'Masuk ke akun Anda'}</h1><p className="muted">Satu akun untuk jaringan HaloKarir. Sesi masuk portal ini terpisah dari portal lain.</p>{loading?<p role="status">Memuat informasi akun…</p>:null}{error&&<p role="alert" className="alert">{error}</p>}{!loading&&config&&(session?.user?<><dl><dt>Nama</dt><dd>{session.user.namaLengkap}</dd><dt>Email</dt><dd>{session.user.email}</dd><dt>Portal</dt><dd>{name}</dd></dl>{config.site.dashboardEnabled&&<Dashboard token={session.token}/>}<div className="actions"><a className="button" href="/lowongan-kerja">Lihat lowongan</a><a className="button secondary" href={config.originPortal+'/dashboard'}>Dashboard portal asal</a><button disabled={busy} onClick={()=>logout(false)} className="secondary">Keluar dari portal ini</button><button disabled={busy} onClick={()=>logout(true)} className="secondary danger">Keluar dari seluruh sesi</button></div></>:<div className="actions"><button disabled={busy} onClick={()=>enter('login')}>Lanjutkan dengan HaloKarir Account</button><button className="secondary" disabled={busy} onClick={()=>enter('register')}>Daftar akun</button><button className="secondary" disabled={busy} onClick={()=>enter('reset')}>Lupa kata sandi</button></div>)}<aside>Gunakan portal asal untuk layanan CV, pengiriman lamaran, publikasi lowongan, dan pembayaran aktual.</aside></section><footer><a href="/">Kembali ke katalog lowongan</a></footer><HaloLegacyMobileNavV16c/></main>;
}
createRoot(document.getElementById('root')).render(<Account/>);
