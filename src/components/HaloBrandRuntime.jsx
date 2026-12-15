import {useEffect} from 'react';
import {palette,brandActionPalette} from '../utils/haloBranding.mjs';
import {brandAssetUrl,NEUTRAL_ICON,manifestModel} from '../utils/brandPresentation.mjs';
import {manifestIconRevision,refreshBrandIcons} from '../utils/haloPwaBrandV49.mjs';
import {API_BASE_URL} from '../api/axios';
import {useSiteConfigStore} from '../store/siteConfigStore';
import '../styles/HaloBranding.css';

function changeLink(rel,href){
 const matches=[...document.head.querySelectorAll(`link[rel="${rel}"]`)];
 if(!matches.length){const node=document.createElement('link');node.rel=rel;document.head.appendChild(node);matches.push(node);}
 const original=matches.map(n=>({node:n,href:n.getAttribute('href'),type:n.getAttribute('type'),sizes:n.getAttribute('sizes')}));
 for(const n of matches){n.href=href;n.removeAttribute('type');n.removeAttribute('sizes');}
 return()=>original.forEach(({node,href,type,sizes})=>{for(const [k,v] of Object.entries({href,type,sizes})){if(v===null)node.removeAttribute(k);else node.setAttribute(k,v);}});
}
export default function HaloBrandRuntime(){
 const {config,loaded}=useSiteConfigStore();
 useEffect(()=>{
   if(!loaded)return;
   const root=document.documentElement,{primary,accent}=palette(config.siteBranding);
   // Theme override is limited to the existing verified network context; identity works in standalone mode too.
   const themed=config.networkEnabled&&config.siteCode;
   if(themed){root.dataset.haloBrand='true';root.style.setProperty('--halo-primary',primary);root.style.setProperty('--halo-accent',accent);const {action,hover}=brandActionPalette(primary);root.style.setProperty('--halo-action',action);root.style.setProperty('--halo-action-hover',hover);}
   // Server HTML owns standard per-host icon/manifest URLs in deployment.
   // Keep runtime master-image fallback for standalone Vite development only.
   if(document.head.querySelector('meta[name="halo-brand-assets"][content="server"]')||!import.meta.env.DEV){
     const meta=document.querySelector('meta[name="theme-color"]'),old=meta?.getAttribute('content');meta?.setAttribute('content',primary);
     // Server-rendered links are authoritative. A raw production entry still uses server-only URLs.
     if(!document.head.querySelector('meta[name="halo-brand-assets"][content="server"]')){changeLink('icon','/favicon-48x48.png');changeLink('apple-touch-icon','/apple-touch-icon.png');changeLink('manifest','/halo-app.webmanifest');}
     const controller=new AbortController();
     const timer=setTimeout(()=>controller.abort(),3000);
     void fetch('/halo-app.webmanifest',{cache:'no-store',credentials:'omit',redirect:'error',signal:controller.signal}).then(r=>r.ok?r.json():null).then(model=>{if(!controller.signal.aborted)refreshBrandIcons(manifestIconRevision(model));}).catch(()=>{}).finally(()=>clearTimeout(timer));
     return()=>{controller.abort();clearTimeout(timer);if(themed){delete root.dataset.haloBrand;root.style.removeProperty('--halo-primary');root.style.removeProperty('--halo-accent');root.style.removeProperty('--halo-action');root.style.removeProperty('--halo-action-hover');}if(old!=null)meta?.setAttribute('content',old);};
   }
   const neutral=new URL(NEUTRAL_ICON,window.location.origin).href;
   const requested=brandAssetUrl(config.logoIcon,window.location.origin,API_BASE_URL)||neutral;
   let undoIcon=()=>{},undoApple=()=>{};
   const meta=document.querySelector('meta[name="theme-color"]'),old=meta?.getAttribute('content');meta?.setAttribute('content',primary);
   // The server should supply a persistent manifest in production. Until then this is browser-only,
   // and the actual master asset is used without claiming nonexistent 192/512px variants.
   let live=true,manifestUrl='',undoManifest=()=>{};
   const applyIdentity=(icon,iconSize)=>{
     if(!live)return;
     undoIcon();undoApple();undoIcon=changeLink('icon',icon);undoApple=changeLink('apple-touch-icon',icon);
     if(!URL.createObjectURL)return;
     const model=manifestModel({name:config.brandName,icon,primary,origin:window.location.origin,iconSize});if(!model)return;
     try{undoManifest();if(manifestUrl)URL.revokeObjectURL(manifestUrl);manifestUrl=URL.createObjectURL(new Blob([JSON.stringify(model)],{type:'application/manifest+json'}));undoManifest=changeLink('manifest',manifestUrl);}catch{/* Static fallback remains available. */}
   };
   const img=new Image();img.onload=()=>applyIdentity(requested,requested.endsWith('.svg')?undefined:`${img.naturalWidth}x${img.naturalHeight}`);img.onerror=()=>applyIdentity(neutral);img.src=requested;
   return()=>{live=false;undoManifest();if(manifestUrl)URL.revokeObjectURL(manifestUrl);undoIcon();undoApple();if(themed){delete root.dataset.haloBrand;root.style.removeProperty('--halo-primary');root.style.removeProperty('--halo-accent');root.style.removeProperty('--halo-action');root.style.removeProperty('--halo-action-hover');}if(old!=null)meta?.setAttribute('content',old);};
 },[config,loaded]);return null;
}
