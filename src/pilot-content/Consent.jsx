import React,{useEffect,useState} from 'react';
import {valid,restricted,readChoice,saveChoice,startMeasurement,stopMeasurement} from './measurement.mjs';
export default function Consent({config:c}){
 const storage=()=>{try{return window.localStorage}catch{return null}};
 const [choice,setChoice]=useState(()=>valid(c)?readChoice(storage(),c):null),[open,setOpen]=useState(false);
 const blocked=restricted(navigator);
 useEffect(()=>{if(!valid(c))return;try{if(choice===true&&!blocked)startMeasurement(c,window,document,navigator);else stopMeasurement(c,window);}catch{}},[c,choice,blocked]);
 useEffect(()=>{if(!valid(c))return;const sync=()=>{const next=readChoice(storage(),c);if(next!==true){stopMeasurement(c,window);if(window.__haloPilotTag)window.location.reload();}setChoice(next);};window.addEventListener('storage',sync);return()=>window.removeEventListener('storage',sync);},[c]);
 if(!valid(c))return null;
 const choose=allow=>{const stored=saveChoice(storage(),c,allow);setChoice(stored?allow:false);setOpen(false);if(!allow){stopMeasurement(c,window);if(window.__haloPilotTag)window.location.reload();}};
 return <aside className="hk-consent" aria-label="Preferensi privasi"><button type="button" onClick={()=>setOpen(!open)}>Pengaturan cookie</button>{(open||choice===null)&&<div className="hk-consent-panel"><h2>Preferensi privasi</h2><p>Cookie penting tetap digunakan. Analitik Google bersifat opsional untuk mengukur kunjungan halaman. Iklan personal dan pengukuran iklan tidak digunakan pada portal ini.</p>{blocked&&<p>Preferensi privasi browser memblokir analitik.</p>}<div className="hk-consent-actions"><button type="button" onClick={()=>choose(false)}>Tolak analitik</button><button type="button" disabled={blocked} onClick={()=>choose(true)}>Izinkan analitik</button></div></div>}</aside>;
}
