// Browser-only PWA runtime. No account data or consent persisted by this module.
const SW='/halo-sw.js';
let installEvent=null,registration=null,started=false,waiting=false,installed=false,error=false,updateActivated=false,updateRequested=false;
const listeners=new Set();
let lastCheck=0,checking=null,updateTimer=null;
const UPDATE_INTERVAL=60*60*1000;
function clearUpdateRequest(){clearTimeout(updateTimer);updateTimer=null;updateRequested=false;}
function refreshWaiting(){waiting=!!registration?.waiting&&!!navigator.serviceWorker.controller;if(!waiting)clearUpdateRequest();broadcast();}
function checkOnReturn(){if(registration&&navigator.onLine&&document.visibilityState==='visible'&&Date.now()-lastCheck>=UPDATE_INTERVAL)void checkUpdate().catch(()=>{});}
const broadcast=()=>listeners.forEach(fn=>fn());
export const pwaSnapshot=()=>({installable:!!installEvent,waiting,updating:!!registration?.installing,installed,error,updateActivated,updateRequested,ready:!!registration,online:typeof navigator!=='undefined'?navigator.onLine:true});
export const subscribePwa=fn=>{listeners.add(fn);return()=>listeners.delete(fn);};
export function standalone(){return !!(window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true);}
export function available(){return typeof window!=='undefined'&&window.isSecureContext&&'serviceWorker' in navigator;}
export function startPwa(){
 if(started||!available()||/^\/(?:en\/)?auth(?:\/|$)/.test(location.pathname))return;started=true;
 installed=standalone();
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e;broadcast();});
 window.addEventListener('appinstalled',()=>{installEvent=null;installed=true;broadcast();});
 window.addEventListener('online',()=>{broadcast();checkOnReturn();});window.addEventListener('offline',broadcast);
 document.addEventListener('visibilitychange',checkOnReturn);window.addEventListener('focus',checkOnReturn);window.setInterval(checkOnReturn,UPDATE_INTERVAL);
 window.addEventListener('pagehide',resetDeviceNotices);
 const mode=window.matchMedia('(display-mode: standalone)');const modeChanged=()=>{installed=standalone();broadcast();};if(mode.addEventListener)mode.addEventListener('change',modeChanged);else mode.addListener?.(modeChanged);
 let previousController=navigator.serviceWorker.controller;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{const next=navigator.serviceWorker.controller;if(next&&previousController&&next!==previousController)updateActivated=true;previousController=next;clearUpdateRequest();refreshWaiting();});
 void navigator.serviceWorker.getRegistration('/').then(existing=>{
   const script=existing?.active?.scriptURL||existing?.installing?.scriptURL||existing?.waiting?.scriptURL;
   if(script&&new URL(script).pathname!==SW)throw Error('Existing service worker uses another script');
   return navigator.serviceWorker.register(SW,{scope:'/',updateViaCache:'none'});
 }).then(r=>{
   if(new URL(r.active?.scriptURL||r.installing?.scriptURL||r.waiting?.scriptURL||SW,location.origin).pathname!==SW)throw Error('Unexpected worker');
   registration=r;error=false;waiting=!!r.waiting&&!!navigator.serviceWorker.controller;
   const watch=w=>w?.addEventListener('statechange',refreshWaiting);watch(r.installing);
   r.addEventListener('updatefound',()=>watch(r.installing));broadcast();checkOnReturn();
 }).catch(()=>{error=true;broadcast();});
}
export async function installPwa(){const e=installEvent;if(!e)return 'manual';installEvent=null;broadcast();try{await e.prompt();return (await e.userChoice)?.outcome||'unknown';}catch{return 'error';}}
export async function checkUpdate(){if(!registration)throw Error('Worker unavailable');if(checking)return checking;lastCheck=Date.now();checking=(async()=>{await registration.update();const worker=registration.installing;if(worker&&!['installed','activated','redundant'].includes(worker.state))await new Promise(resolve=>{let timer;const done=()=>{clearTimeout(timer);worker.removeEventListener('statechange',change);resolve();};const change=()=>{if(['installed','activated','redundant'].includes(worker.state))done();};worker.addEventListener('statechange',change);timer=setTimeout(done,8000);change();});refreshWaiting();return waiting;})().finally(()=>{checking=null;});return checking;}
export function activateUpdate(){const w=registration?.waiting;if(!w||updateRequested)return false;try{w.postMessage({type:'HK_ACTIVATE_UPDATE'});updateRequested=true;broadcast();updateTimer=setTimeout(()=>{clearUpdateRequest();refreshWaiting();},10000);return true;}catch{return false;}}
export function activeRegistration(){return registration?.active?registration:null;}
export const notificationSupported=()=>available()&&typeof Notification!=='undefined'&&typeof ServiceWorkerRegistration!=='undefined'&&'showNotification' in ServiceWorkerRegistration.prototype;
// Session-only consent. First successful poll is the baseline; no old alerts.
let owner=null,enabled=false,seen=new Set(),count=0,lastShown=0,epoch=0;
const tag='hk-v21-inbox';
export const noticeSnapshot=uid=>({enabled:owner===uid&&enabled,permission:typeof Notification==='undefined'?'unsupported':Notification.permission});
function clearBadge(){try{void navigator.clearAppBadge?.().catch(()=>{});}catch{}}
function closeNotices(){try{void activeRegistration()?.getNotifications({tag}).then(rows=>rows.forEach(n=>n.close())).catch(()=>{});}catch{}}
export function resetDeviceNotices(){epoch++;owner=null;enabled=false;seen=new Set();count=0;lastShown=0;clearBadge();closeNotices();broadcast();}
export async function enableDeviceNotices(uid,stillCurrent){
 if(!uid||!notificationSupported()||!activeRegistration())return 'unsupported';
 const revision=epoch;
 let permission;try{permission=await Notification.requestPermission();}catch{return 'error';}
 if(revision!==epoch||!stillCurrent())return 'changed';
 if(permission!=='granted')return permission;
 if(owner!==uid){owner=uid;seen=new Set();count=0;lastShown=0;}
 enabled=true;broadcast();return 'granted';
}
export function disableDeviceNotices(){resetDeviceNotices();}
// Resolve the current portal's icon revision, without trusting arbitrary manifest URLs.
async function currentNotificationBrand(){
 const fallback={name:'HaloKarir Network',icon:'/android-chrome-192x192.png'};
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),1500);
 try{
  const r=await fetch('/halo-app.webmanifest',{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal});
  if(!r.ok)return fallback;
  const m=await r.json(),icon=m.icons?.find(i=>i.sizes==='192x192'&&i.type==='image/png'&&i.purpose==='any')?.src;
  if(typeof icon!=='string'||!/^\/android-chrome-192x192\.png\?v=[a-f0-9]{20}$/.test(icon))return fallback;
  const name=typeof m.name==='string'?m.name.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,100):'';
  return {name:name||fallback.name,icon};
 }catch{return fallback;}finally{clearTimeout(timer);}
}
export async function observeInbox(uid,data,stillCurrent,en=false){
 if(!enabled||owner!==uid||!stillCurrent()||!Array.isArray(data?.items))return;
 if(Notification.permission!=='granted'){resetDeviceNotices();return;}
 const current=new Set(data.items.filter(x=>!x.read&&typeof x.id==='string').map(x=>x.id));
 const first=count===0;count++;
 const fresh=[...current].some(id=>!seen.has(id));
 for(const item of data.items)if(typeof item.id==='string')seen.add(item.id);
 while(seen.size>150)seen.delete(seen.values().next().value);
 const rev=epoch;
 if(standalone()){try{if(data.unread>0)await navigator.setAppBadge?.(data.unread);else clearBadge();}catch{}}
 if(rev!==epoch||!stillCurrent()){clearBadge();return;}
 if(first||!fresh||Date.now()-lastShown<60000||!enabled||owner!==uid)return;
 const reg=activeRegistration();if(!reg)return;try{if(await reg.pushManager?.getSubscription())return;}catch{}if(rev!==epoch||!stillCurrent()||!enabled||owner!==uid)return;lastShown=Date.now();
 const brand=await currentNotificationBrand();if(rev!==epoch||!stillCurrent()||!enabled||owner!==uid)return;
 try{await reg.showNotification(brand.name,{body:en?'New account update. Open the application to view details.':'Ada pembaruan akun. Buka aplikasi untuk melihat detail.',tag,renotify:false,icon:brand.icon});if(rev!==epoch||!stillCurrent())closeNotices();}catch{}
}
