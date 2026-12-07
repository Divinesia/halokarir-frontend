// Public presentation only. Authorization, tenant resolution and canonical SEO remain server-owned.
import {validBrandAsset,validBrandColor} from './haloBranding.mjs';

const LEGACY_MAIN = Object.freeze({name:'LokerBumiayu',logoLight:'/brand/lokerbumiayu-logo-light.png',logoDark:'/brand/lokerbumiayu-logo-dark.png',logoIcon:'/brand/lokerbumiayu-icon.png',seoImage:'/og-thumbnail.png'});
export const NEUTRAL_ICON='/brand/network-neutral.svg';
export function isMainFallbackHost(host=''){
  return ['localhost','127.0.0.1','[::1]','lokerbumiayu.id','www.lokerbumiayu.id'].includes(String(host).toLowerCase());
}
export function fallbackIdentity(host=''){
  if(isMainFallbackHost(host))return {...LEGACY_MAIN};
  return {name:['halokarir.com','www.halokarir.com'].includes(String(host).toLowerCase())?'HaloKarir':String(host||'HaloKarir Network').replace(/^www\./i,''),logoLight:'',logoDark:'',logoIcon:NEUTRAL_ICON,seoImage:''};
}
export function publicAssetPath(value,origin='',apiBase='/api'){
  const v=String(value||'').trim();
  if(validBrandAsset(v)||v==='/og-thumbnail.png')return v;
  // Legacy System Settings upload responses are absolute URLs. Rebase only known local/public
  // asset paths, never fetch arbitrary hosts or keep a localhost URL after a migration.
  try{
    const base=new URL(origin),api=new URL(apiBase,base),u=new URL(v);
    if(!['http:','https:'].includes(u.protocol)||u.username||u.password||u.search||u.hash)return '';
    const migratedLocal=isMainFallbackHost(base.hostname)&&['localhost','127.0.0.1','[::1]'].includes(u.hostname);
    if(u.origin!==base.origin&&u.origin!==api.origin&&!migratedLocal)return '';
    return validBrandAsset(u.pathname)||u.pathname==='/og-thumbnail.png'?u.pathname:'';
  }catch{return '';}
}
export function brandLogo(config={},theme='light'){
  const keys=theme==='dark'?['logoDark','logoLight']:['logoLight','logoDark'];
  return keys.map(k=>publicAssetPath(config[k])).find(Boolean)||'';
}
// Only safe public paths are accepted here. Uploads are served by the configured API origin in dev.
export function brandAssetUrl(path,origin,apiBase='/api'){
  const v=publicAssetPath(path,origin,apiBase);if(!v)return '';
  try{
    const base=new URL(origin),api=new URL(apiBase,base);
    if(!['http:','https:'].includes(base.protocol)||!['http:','https:'].includes(api.protocol)||api.username||api.password)return '';
    return new URL(v,v.startsWith('/uploads/')?api.origin:base.origin).href;
  }catch{return '';}
}
export function sharingUrl(path,origin){
  try{const base=new URL(origin),u=new URL(path,base);if(!['http:','https:'].includes(base.protocol)||u.origin!==base.origin||u.username||u.password)return '';u.hash='';return u.href;}catch{return '';}
}
export function manifestModel({name,icon,primary,origin,iconSize}){
  const root=sharingUrl('/',origin);if(!root)return null;
  const label=String(name||'HaloKarir Network').trim().slice(0,100)||'HaloKarir Network';
  const entry=icon?{src:icon,...(iconSize&&/^\d+x\d+$/.test(iconSize)?{sizes:iconSize}:icon.endsWith('.svg')?{sizes:'any',type:'image/svg+xml'}:{})}:null;
  return {id:root,name:label,short_name:label.slice(0,24),start_url:root,scope:root,display:'standalone',theme_color:validBrandColor(primary)?primary:'#08076d',background_color:'#ffffff',icons:entry?[entry]:[]};
}
