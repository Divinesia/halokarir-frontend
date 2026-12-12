import {createContext,useContext,useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {readConsent,PRIVACY_EVENT_CHANGED,PRIVACY_CONSENT_KEY} from '../utils/privacyConsent';
import {initialPageBootstrap} from '../utils/haloPageBootstrap.mjs';
import {clientId,eligible,allowedByCmp,seoAllowsAds} from '../utils/adsensePolicy315.mjs';
import api from '../api/axios';
const AdContext=createContext({ready:false,client:''});
let adScript=null,adKey='',adClient='',reloading=false;
const initialKey=window.location.pathname+window.location.search;
// Capture the initial server metadata before React clears it on navigation.
const initialSeo=initialPageBootstrap?{statusCode:initialPageBootstrap.seoStatus,robots:document.querySelector('meta[name="robots"]')?.content,adsensePublisherId:document.querySelector('meta[name="google-adsense-account"]')?.content}:null;
export const hasAdSenseScript=()=>!!adScript;
function reload(){if(!reloading){reloading=true;window.location.reload();}}
function load(client,key){if(adScript){if(adClient!==client||adKey!==key)reload();return adScript;}
 adClient=client;adKey=key;
 window.adsbygoogle=window.adsbygoogle||[];window.adsbygoogle.requestNonPersonalizedAds=1;
 adScript=new Promise((resolve,reject)=>{const s=document.createElement('script');s.async=true;s.crossOrigin='anonymous';s.setAttribute('data-privacy-treatments','disablePersonalization');s.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client='+encodeURIComponent(client);s.onload=resolve;s.onerror=()=>{s.remove();adScript=null;adClient='';adKey='';reject(Error('AdSense unavailable'))};document.head.appendChild(s)});return adScript;
}
export function AdSenseProvider({children}){
 const {config,loaded}=useSiteConfigStore();const route=useLocation(),key=route.pathname+route.search;
 const [consent,setConsent]=useState(()=>readConsent()),[cmp,setCmp]=useState(false),[seo,setSeo]=useState(null),[scriptReady,setScriptReady]=useState('');
 const client=clientId(config.adsensePublisherId);
 const safe=eligible(config,loaded,{pathname:route.pathname,protocol:window.location.protocol,hostname:window.location.hostname},consent,navigator.globalPrivacyControl);
 // A loaded advertising library cannot reliably be unloaded in an SPA. Reload on route/config changes.
 useLayoutEffect(()=>{if(adScript&&(adKey!==key||adClient!==client||!safe))reload();},[key,client,safe]);
 useEffect(()=>{const sync=()=>{const c=readConsent();setConsent(c);if(adScript&&(!c?.marketing||c.gpc||navigator.globalPrivacyControl===true))reload();};const storage=e=>{if(e.key===PRIVACY_CONSENT_KEY||e.key===null)sync()};sync();window.addEventListener(PRIVACY_EVENT_CHANGED,sync);window.addEventListener('storage',storage);window.addEventListener('focus',sync);return()=>{window.removeEventListener(PRIVACY_EVENT_CHANGED,sync);window.removeEventListener('storage',storage);window.removeEventListener('focus',sync)}},[]);
 useEffect(()=>{setCmp(false);if(!safe)return;let active=true,id,registered=false;const callback=(d,ok)=>{if(!active)return;id=d?.listenerId;const allowed=!!ok&&allowedByCmp(d);setCmp(allowed);if(adScript&&!allowed)reload();};const subscribe=()=>{if(!registered&&typeof window.__tcfapi==='function'){registered=true;try{window.__tcfapi('addEventListener',2,callback)}catch{registered=false}}};subscribe();const timer=setInterval(subscribe,1000);return()=>{active=false;clearInterval(timer);if(id!=null)try{window.__tcfapi('removeEventListener',2,()=>{},id)}catch{}}},[safe]);
 useEffect(()=>{if(!safe||!cmp)return;if(key===initialKey&&initialSeo){setSeo({key,client,allowed:seoAllowsAds(initialSeo,client)});return;}let active=true;const controller=new AbortController();api.get('/loker/seo',{params:{path:route.pathname,search:route.search},signal:controller.signal}).then(({data})=>{if(active)setSeo({key,client,allowed:seoAllowsAds(data,client)})}).catch(()=>{if(active)setSeo({key,client,allowed:false})});return()=>{active=false;controller.abort()}},[safe,cmp,key,client,route.pathname,route.search]);
 const permitted=safe&&cmp&&seo?.key===key&&seo?.client===client&&seo.allowed;
 useEffect(()=>{if(!permitted||reloading||window.location.pathname+window.location.search!==key)return;let active=true;const c=readConsent();if(!c?.marketing||c.gpc||navigator.globalPrivacyControl===true)return;load(client,key).then(()=>{if(active)setScriptReady(key+'|'+client)}).catch(()=>{});return()=>{active=false}},[permitted,client,key]);
 return <AdContext.Provider value={{client,ready:!!(permitted&&!reloading&&scriptReady===key+'|'+client)}}>{children}</AdContext.Provider>;
}
// Optional manual ad units. Auto Ads does not depend on any slot being configured.
export default function LokerAdSense({placement}){const {config}=useSiteConfigStore();const {ready,client}=useContext(AdContext),ref=useRef(null);const slot=placement==='job'?config.adsenseJobSlot:config.adsenseArticleSlot;const enabled=ready&&/^\d{5,20}$/.test(slot||'');
 useEffect(()=>{if(!enabled||!ref.current||reloading)return;const node=ref.current,c=readConsent();if(!c?.marketing||c.gpc||navigator.globalPrivacyControl===true||node.dataset.requested)return;node.dataset.requested='true';try{window.adsbygoogle.push({})}catch{}},[enabled,client,slot]);
 if(!enabled)return null;return <aside className="lb-panel lb-adsense"><small>{document.documentElement.lang==='en'?'Advertisement':'Iklan'}</small><ins key={client+slot} ref={ref} className="adsbygoogle" style={{display:'block'}} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true"/></aside>;
}
