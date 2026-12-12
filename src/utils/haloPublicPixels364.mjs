// Only public, non-account landing pages. Never use raw form data or user identity.
const publicPath=/^\/(?:en(?:\/|$))?(?:(?:harga|cv-builder)\/?)?$/;
const queryKeys=new Set(['fbclid','ttclid','utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id']);
export function safeLanding(location){
 if(!location||location.protocol!=='https:'||!publicPath.test(location.pathname)||location.hash||/^(localhost|127\.|\[::1\])/.test(location.hostname))return false;
 const q=new URLSearchParams(location.search||'');for(const [k,v] of q){if(!queryKeys.has(k)||!(/^[A-Za-z0-9_.~%-]{1,256}$/).test(v)||q.getAll(k).length!==1)return false;}
 return true;
}
export function eligiblePixels(config,loaded,loc,consent,status,referrer=''){
 const none={meta:'',tiktok:''};
 if(!loaded||config.pixelPrivacyConfirmed!==true||status!=='anonymous'||config.maintenance?.enabled||config.indexingEnabled===false||!safeLanding(loc)||consent?.marketing!==true||consent?.gpc||consent?.dnt||consent.version!==config.privacyPolicyVersion)return none;
 try{if(new URL(config.canonicalUrl).origin!==loc.origin)return none;if(referrer){const r=new URL(referrer);if(r.origin===loc.origin&&!safeLanding(r))return none;if(r.origin!==loc.origin&&(r.pathname!=='/'||r.search||r.hash))return none;}}catch{return none;}
 return {meta:config.metaPixelEnabled===true&&/^\d{5,32}$/.test(config.metaPixelId||'')?config.metaPixelId:'',tiktok:config.tiktokPixelEnabled===true&&/^[A-Za-z0-9]{8,64}$/.test(config.tiktokPixelId||'')?config.tiktokPixelId:''};
}
export function createPublicPixelRuntime(w,d){
 let started=false,stopped=false,ids={meta:'',tiktok:''};
 const stop=()=>{if(!started||stopped)return;stopped=true;try{if(ids.meta){if(Array.isArray(w.fbq?.queue)&&!w.fbq.callMethod)w.fbq.queue.splice(0,w.fbq.queue.length);w.fbq?.('consent','revoke');}}catch{}try{if(ids.tiktok){if(Array.isArray(w.ttq))w.ttq.splice(0,w.ttq.length);w.ttq?.revokeConsent?.();w.ttq?.disableCookie?.();}}catch{}};
 const script=src=>{const s=d.createElement('script');s.async=true;s.referrerPolicy='no-referrer';s.src=src;d.head.appendChild(s);};
 // SDKs are not unloadable in an SPA. After loading, route changes use a fresh document.
 // Revocation happens BEFORE navigation; never reinitialize a stopped SDK in the same document.
 function boundary(){
  for(const method of ['pushState','replaceState']){const original=w.history[method];w.history[method]=function(state,title,url){if(url!=null){let next;try{next=new URL(url,w.location.href);}catch{stop();return original.apply(this,arguments);}if(next.origin!==w.location.origin||next.href!==w.location.href){stop();if(next.origin!==w.location.origin)throw new Error('Cross-origin history navigation');w.location[method==='replaceState'?'replace':'assign'](next.href);return;}}return original.apply(this,arguments);};}
  w.addEventListener('popstate',()=>{stop();w.location.reload();},true);
  w.addEventListener('pagehide',stop,true);
  w.addEventListener('pageshow',e=>{if(e.persisted){stop();w.location.reload();}},true);
 }
 function init(next){
  if(started){if(next.meta!==ids.meta||next.tiktok!==ids.tiktok)stop();return false;}
  if(!next.meta&&!next.tiktok)return false;
  // Don't interfere with an independently installed tag or send to unknown IDs.
  if(w.fbq||w.ttq)return false;
  ids={...next};started=true;boundary();
  try{
   if(ids.meta){const fbq=function(){if(fbq.callMethod)fbq.callMethod.apply(fbq,arguments);else fbq.queue.push(arguments);};fbq.queue=[];fbq.push=fbq;fbq.loaded=true;fbq.version='2.0';w.fbq=w._fbq=fbq;fbq.disablePushState=true;fbq('consent','grant');fbq('set','autoConfig',false,ids.meta);fbq('init',ids.meta);fbq('trackSingle',ids.meta,'PageView');script('https://connect.facebook.net/en_US/fbevents.js');}
   if(ids.tiktok){w.TiktokAnalyticsObject='ttq';const q=w.ttq=[];q.methods=['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie','holdConsent','revokeConsent','grantConsent'];q.setAndDefer=(target,name)=>{target[name]=function(){target.push([name].concat(Array.prototype.slice.call(arguments,0)));};};for(const m of q.methods)q.setAndDefer(q,m);q.instance=id=>{const target=q._i[id]||[];for(const m of q.methods)q.setAndDefer(target,m);return target;};q.load=(id,options={})=>{const src='https://analytics.tiktok.com/i18n/pixel/events.js';q._i=q._i||{};q._i[id]=[];q._i[id]._u=src;q._t=q._t||{};q._t[id]=Date.now();q._o=q._o||{};q._o[id]=options;script(src+'?sdkid='+encodeURIComponent(id)+'&lib=ttq');};q.disableCookie();q.grantConsent();q.load(ids.tiktok);q.page();}
   return true;
  }catch{stop();return false;}
 }
 return {init,stop,active:()=>started&&!stopped};
}
