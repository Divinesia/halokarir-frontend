import {useEffect,useState} from 'react';
import {Download,RefreshCw,Smartphone,WifiOff} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import LokerFormDialog from './LokerFormDialog';
import {confirmDialog} from '../utils/haloAlertsV16d';
import {available,startPwa,subscribePwa,pwaSnapshot,installPwa,checkUpdate,activateUpdate,resetDeviceNotices} from '../utils/haloPwaV21.mjs';
import {useAuthStore} from '../store/authStore';
import './HaloPwaV21.css';
import {dropLocalPush} from '../utils/haloWebPushV21b.mjs';
function usePwa(){const [state,setState]=useState(pwaSnapshot);useEffect(()=>{const refresh=()=>setState(pwaSnapshot());const off=subscribePwa(refresh);refresh();return off;},[]);return state;}
export function HaloPwaRuntime({en=false}){
 const loc=useLocation(),state=usePwa();
 useEffect(()=>{if(!import.meta.env.DEV)startPwa();},[loc.pathname]);
 useEffect(()=>useAuthStore.subscribe((s,old)=>{if(s.user?.id!==old.user?.id||(!s.token&&old.token)||s.user?.deletionRequestedAt&&!old.user?.deletionRequestedAt){resetDeviceNotices();if(old.user?.id&&old.user?.id!==s.user?.id)void dropLocalPush();}}),[]);
 if(import.meta.env.DEV||!available()||/^\/(?:auth|login|register|forgot-password)(?:\/|$)/.test(loc.pathname)||state.online)return null;
 return <div className="hk-pwa-offline" role="status"><WifiOff size={16} aria-hidden="true"/>{en?'Offline — reconnect before submitting changes.':'Offline — sambungkan internet sebelum mengirim perubahan.'}</div>;
}
export function HaloPwaInstall({en=false,sidebar=false}){
 const state=usePwa(),[open,setOpen]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const t=(id,eng)=>en?eng:id;
 if(import.meta.env.DEV||!available())return null;
 async function install(){setBusy(true);try{const result=await installPwa();setNotice(result==='accepted'?t('Permintaan pemasangan diterima.','Installation request accepted.'):result==='dismissed'?t('Instalasi dibatalkan.','Installation dismissed.'):t('Gunakan menu instalasi browser bila tersedia.','Use your browser install menu if available.'));}finally{setBusy(false);}}
 async function update(){setBusy(true);try{const found=await checkUpdate();setNotice(found?t('Pembaruan tersedia. Simpan pekerjaan Anda sebelum melanjutkan.','Update available. Save your work before activating it.'):pwaSnapshot().updating?t('Pembaruan sedang disiapkan. Periksa kembali setelah beberapa saat.','An update is being prepared. Check again shortly.'):t('Tidak ada pembaruan yang menunggu aktivasi.','No update is waiting for activation.'));}catch{setNotice(t('Pembaruan belum dapat diperiksa.','Could not check for updates.'));}finally{setBusy(false);}}
 async function apply(){if(!(await confirmDialog(t('Pastikan pekerjaan Anda sudah tersimpan sebelum memperbarui aplikasi. Muat ulang halaman setelahnya.','Save your work before updating the app. Reload the page afterwards.'))))return;if(activateUpdate())setNotice(t('Pembaruan diminta. Muat ulang halaman setelah Anda siap.','Update requested. Reload when ready.'));}
 return <><button type="button" className={sidebar?'lb-admin-nav':'lb-footer-preferences'} onClick={()=>{setNotice('');setOpen(true)}}><Smartphone size={sidebar?18:15} aria-hidden="true"/><span>{t('Aplikasi & offline','App & offline')}</span></button>{open&&<LokerFormDialog en={en} onClose={()=>setOpen(false)} title={t('Aplikasi HaloKarir','HaloKarir app')} description={t('Pasang portal ini ke layar utama perangkat.','Install this portal on your device.')}><div className="hk-pwa-settings lb-form">
 <p role="status" className={state.error?'lb-error':'lb-muted'}>{state.error?t('Aplikasi belum dapat disiapkan. Muat ulang halaman dan coba lagi.','The app could not be prepared. Reload and try again.'):state.installed?t('Aplikasi sedang dibuka dalam mode terpasang.','The app is running in installed mode.'):state.ready?t('Aplikasi siap digunakan.','The app is ready to use.'):t('Menyiapkan aplikasi…','Preparing the app…')}</p>
 {!state.installed&&<><button type="button" className="lb-button" disabled={busy||!state.installable} onClick={install}><Download size={16}/>{t('Pasang aplikasi','Install app')}</button><div className="hk-pwa-instructions"><strong>{t('Jika tombol pasang belum tersedia','If the install button is unavailable')}</strong><p>{t('Android/desktop: buka menu browser dan pilih Pasang aplikasi atau Tambahkan ke layar utama jika tersedia. iPhone/iPad: buka Safari, Bagikan → Tambahkan ke Layar Utama.','Android/desktop: use the browser Install app or Add to home screen menu if available. iPhone/iPad: in Safari, Share → Add to Home Screen.')}</p><p>{t('Ketersediaan instalasi mengikuti browser dan perangkat.','Installation availability depends on your browser and device.')}</p></div></>}
 {state.waiting&&<p role="status" className="lb-muted">{t('Pembaruan tersedia. Simpan pekerjaan sebelum memperbarui.','An update is available. Save your work before updating.')}</p>}
 <p className="lb-muted">{t('Sambungkan internet untuk mengakses akun, dokumen, dan layanan lainnya.','Reconnect to access your account, documents and other services.')}</p>
 <button type="button" className="lb-button lb-outline" disabled={busy||!state.ready||!state.online} onClick={update}><RefreshCw size={16}/>{t('Periksa pembaruan','Check for updates')}</button>{state.waiting&&<button className="lb-button" type="button" onClick={apply}>{t('Perbarui aplikasi','Update app')}</button>}{notice&&<p className="lb-success" role="status">{notice}</p>}</div></LokerFormDialog>}</>;
}
