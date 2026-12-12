import {useEffect,useLayoutEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {useAuthStore} from '../store/authStore';
import {readConsent,getGlobalPrivacyControl,getDoNotTrack,PRIVACY_EVENT_CHANGED,PRIVACY_CONSENT_KEY} from '../utils/privacyConsent';
import {eligiblePixels,createPublicPixelRuntime} from '../utils/haloPublicPixels364.mjs';
let runtime;
function update(){
 if(!import.meta.env.PROD)return;
 const {config,loaded,error}=useSiteConfigStore.getState(),{status}=useAuthStore.getState();
 const consent=readConsent();const choice=consent?{...consent,gpc:getGlobalPrivacyControl(),dnt:getDoNotTrack()}:null;
 const ids=eligiblePixels(config,loaded&&!error,window.location,choice,status,document.referrer);
 if(!runtime&&!ids.meta&&!ids.tiktok)return;
 runtime||=createPublicPixelRuntime(window,document);runtime.init(ids);
}
export default function HaloPublicPixels(){
 const location=useLocation();
 useLayoutEffect(()=>{if(runtime?.active())update();},[location.pathname,location.search]);
 useEffect(()=>{if(!import.meta.env.PROD)return;const unsubscribeConfig=useSiteConfigStore.subscribe(update),unsubscribeAuth=useAuthStore.subscribe(update);const storage=e=>{if(e.key===PRIVACY_CONSENT_KEY||e.key===null)update();};window.addEventListener(PRIVACY_EVENT_CHANGED,update);window.addEventListener('storage',storage);window.addEventListener('focus',update);const timer=setInterval(update,15000);update();return()=>{unsubscribeConfig();unsubscribeAuth();window.removeEventListener(PRIVACY_EVENT_CHANGED,update);window.removeEventListener('storage',storage);window.removeEventListener('focus',update);clearInterval(timer);};},[]);
 return null;
}
