import {useEffect,useState} from 'react';
import api from '../api/axios';
import {startHaloSso} from '../utils/haloSso.mjs';
import {useAppStore} from '../store/appStore';
export default function HaloSsoButton({returnTo='/dashboard',mode='login',accountType}){
 const [config,setConfig]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);const lang=useAppStore(s=>s.lang);
 useEffect(()=>{let live=true;api.get('/auth/sso/config',{skipAuthRefresh:true}).then(r=>{if(live)setConfig(r.data)}).catch(()=>{});return()=>{live=false}},[]);
 if(!config?.enabled)return null;
 return <div className="lb-auth-session-actions" style={{marginBottom:16}}><button type="button" className="lb-auth-primary" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await startHaloSso(config.accountUrl,returnTo,mode,config.clientId,accountType)}catch{setError(lang==='en'?'Unable to open HaloKarir Account. Use portal sign-in below.':'Tidak dapat membuka HaloKarir Account. Gunakan formulir portal.');setBusy(false)}}}>{lang==='en'?'Continue with HaloKarir Account':'Lanjutkan dengan HaloKarir Account'}</button><p className="lb-auth-muted text-sm">{lang==='en'?'One account for the HaloKarir network.':'Satu akun untuk jaringan HaloKarir.'}</p>{error&&<p role="alert">{error}</p>}</div>;
}
