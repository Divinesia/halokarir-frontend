import {useEffect,useState} from 'react';
import {Download,RefreshCw,Smartphone,WifiOff} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import LokerFormDialog from './LokerFormDialog';
import {confirmDialog} from '../utils/haloAlertsV16d';
import {available,startPwa,subscribePwa,pwaSnapshot,installPwa,checkUpdate,activateUpdate,resetDeviceNotices} from '../utils/haloPwaV21.mjs';
import {inAppBrowser} from '../utils/haloPwaBrandV49.mjs';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {useAuthStore} from '../store/authStore';
import './HaloPwaV21.css';
import {dropLocalPush} from '../utils/haloWebPushV21b.mjs';
function usePwa(){const [state,setState]=useState(pwaSnapshot);useEffect(()=>{const refresh=()=>setState(pwaSnapshot());const off=subscribePwa(refresh);refresh();return off;},[]);return state;}
export function HaloPwaRuntime({en=false}){
 const loc=useLocation(),state=usePwa();
 useEffect(()=>{if(!import.meta.env.DEV)startPwa();},[loc.pathname]);
 useEffect(()=>useAuthStore.subscribe((s,old)=>{if(s.user?.id!==old.user?.id||(!s.token&&old.token)||s.user?.deletionRequestedAt&&!old.user?.deletionRequestedAt){resetDeviceNotices();if(old.user?.id&&old.user?.id!==s.user?.id)void dropLocalPush();}}),[]);
 if(import.meta.env.DEV||!available()||/^\/(?:en\/)?(?:auth|login|register|forgot-password)(?:\/|$)/.test(loc.pathname))return null;
 if(state.online){if(!state.installed||(!state.updateActivated&&!state.waiting))return null;return <div className="hk-pwa-update-status"><span role="status" className="hk-pwa-update-copy"><RefreshCw size={16} aria-hidden="true"/>{state.updateActivated?(en?'Update ready.':'Pembaruan siap digunakan.'):state.updateRequested?(en?'Activating update.':'Pembaruan sedang diaktifkan.'):(en?'App update available.':'Pembaruan aplikasi tersedia.')}</span><HaloPwaInstall en={en} updateBanner/></div>;}
 return <div className="hk-pwa-offline" role="status"><WifiOff size={16} aria-hidden="true"/>{en?'Offline — reconnect before submitting changes.':'Koneksi terputus. Sambungkan kembali sebelum menyimpan perubahan.'}</div>;
}
export function HaloPwaInstall({en=false,sidebar=false,updateBanner=false}){
 const state=usePwa(),[open,setOpen]=useState(false),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
 const brand=useSiteConfigStore(s=>s.config.brandName)||'HaloKarir';
 const t=(id,eng)=>en?eng:id;
 const appTitle=en?`${brand} app`:`Aplikasi ${brand}`;
 if(import.meta.env.DEV||!available())return null;
 async function install(){setBusy(true);try{const result=await installPwa();setNotice(result==='accepted'?t('Permintaan pemasangan diterima.','Installation request accepted.'):result==='dismissed'?t('Instalasi dibatalkan.','Installation dismissed.'):t('Gunakan menu instalasi browser bila tersedia.','Use your browser install menu if available.'));}finally{setBusy(false);}}
 async function update(){setBusy(true);try{const found=await checkUpdate();setNotice(found?t('Pembaruan tersedia. Simpan pekerjaan Anda sebelum melanjutkan.','Update available. Save your work before activating it.'):pwaSnapshot().updating?t('Pembaruan sedang disiapkan. Periksa kembali setelah beberapa saat.','An update is being prepared. Check again shortly.'):t('Aplikasi sudah menggunakan versi terbaru.','Your app is up to date.'));}catch{setNotice(t('Pembaruan belum dapat diperiksa.','Could not check for updates.'));}finally{setBusy(false);}}
 async function apply(){if(!(await confirmDialog(t('Pastikan pekerjaan Anda sudah tersimpan sebelum memperbarui aplikasi. Muat ulang halaman setelahnya.','Save your work before updating the app. Reload the page afterwards.'))))return;if(activateUpdate())setNotice('');else setNotice(t('Pembaruan belum siap. Periksa kembali.','The update is not ready. Check again.'));}
 return <><button type="button" className={updateBanner?'hk-pwa-update-action':sidebar?'lb-admin-nav':'lb-footer-preferences'} onClick={()=>{setNotice('');setOpen(true)}}>{updateBanner?<span>{t('Kelola pembaruan','Manage update')}</span>:<><Smartphone size={sidebar?18:15} aria-hidden="true"/><span>{appTitle}{(state.waiting||state.updateActivated)&&<span className="hk-pwa-update-label">{state.updateActivated?t('Pembaruan siap','Update ready'):t('Pembaruan tersedia','Update available')}</span>}</span></>}</button>{open&&<LokerFormDialog en={en} onClose={()=>setOpen(false)} title={appTitle} description={state.installed?t('Kelola pembaruan aplikasi.','Manage app updates.'):t('Buka portal ini langsung dari layar utama.','Open this portal from your home screen.')}><div className="hk-pwa-settings lb-form">
 {!state.online&&<p role="status" className="lb-error">{t('Koneksi terputus. Sambungkan kembali untuk melanjutkan.','You are offline. Reconnect to continue.')}</p>}
 {state.error&&state.online&&<p role="alert" className="lb-error">{t('Aplikasi belum dapat disiapkan. Muat ulang halaman dan coba lagi.','The app could not be prepared. Reload and try again.')}</p>}
 {state.installed?<p className="lb-muted">{t('Aplikasi sudah terpasang.','The app is installed.')}</p>:state.installable?
 <button type="button" className="lb-button" disabled={busy||!state.online} onClick={install}><Download aria-hidden="true" size={16}/>{t('Pasang aplikasi','Install app')}</button>:
 <div className="hk-pwa-instructions">
 <strong>{t('Cara memasang aplikasi','How to install')}</strong>
 {inAppBrowser(navigator.userAgent)&&<p>{t('Jika membuka dari media sosial, gunakan menu Buka di browser untuk pemasangan aplikasi.','If opening from social media, use Open in browser to install the app.')}</p>}
 <p><b>Android / {t('komputer','computer')}</b><br/>{t('Buka menu browser. Pilih Pasang aplikasi atau Tambahkan ke layar utama jika tersedia.','Open the browser menu and choose Install app or Add to home screen if available.')}</p>
 <p><b>iPhone / iPad</b><br/>{t('Buka di Safari, ketuk Bagikan, lalu pilih Tambahkan ke Layar Utama.','Open in Safari, tap Share, then choose Add to Home Screen.')}</p>
 </div>}
 <p className="lb-muted">{t('Anda perlu koneksi internet untuk membuka lowongan, mengirim lamaran, dan mengakses dokumen.','An internet connection is required to view vacancies, submit applications and access documents.')}</p>
 {state.updateRequested&&<p role="status">{t('Pembaruan sedang diaktifkan.','Activating update.')}</p>}{state.updateActivated&&<p role="status">{t('Pembaruan aktif. Simpan pekerjaan dan muat ulang halaman saat siap.','Update active. Save your work and reload when ready.')}</p>}{state.waiting&&!state.updateRequested&&!notice&&<p role="status" className="lb-muted">{t('Pembaruan tersedia. Simpan pekerjaan sebelum memperbarui.','An update is available. Save your work before updating.')}</p>}
 <button type="button" className="lb-button lb-outline" disabled={busy||!state.ready||!state.online||state.updating||state.updateRequested} onClick={update}><RefreshCw size={16}/>{t('Periksa pembaruan','Check for updates')}</button>{state.waiting&&<button className="lb-button" type="button" disabled={busy||!state.online||state.updateRequested} onClick={apply}>{t('Perbarui aplikasi','Update app')}</button>}{state.updateActivated&&<button type="button" className="lb-button lb-outline" disabled={!state.online} onClick={async()=>{if(await confirmDialog(t('Muat ulang setelah semua pekerjaan tersimpan?','Reload after saving all your work?')))window.location.reload();}}>{t('Muat ulang halaman','Reload page')}</button>}{notice&&<p className="lb-muted" role="status">{notice}</p>}</div></LokerFormDialog>}</>;
}
