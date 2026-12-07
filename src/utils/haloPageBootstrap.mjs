// Read only the server-generated inert JSON from this exact document. No persistent
// cache, cross-host reuse, localStorage, or authentication trust is introduced.
export function readPageBootstrap(doc=typeof document==='undefined'?null:document,loc=typeof window==='undefined'?null:window.location){
 try{
  const node=doc?.getElementById('halo-page-bootstrap');
  if(!node||!loc||node.getAttribute('type')!=='application/json'||node.textContent.length>384*1024)return null;
  const v=JSON.parse(node.textContent),c=v?.config;
  const mode=doc.querySelector('meta[name="halo-portal-mode"]')?.getAttribute('content');
  if(v?.version!==1||v.host!==loc.host.toLowerCase()||v.key!==loc.pathname+loc.search||![200,404].includes(v.seoStatus)||!c||typeof c!=='object'||Array.isArray(c)||typeof c.brandName!=='string'||!c.brandName.trim())return null;
  if(['universal-public','universal-account'].includes(mode)&&c.universalPublicOnly!==true)return null;
  return v;
 }catch{return null;}
}
export const initialPageBootstrap=readPageBootstrap();
export function hasInitialServerSeo(key,doc=typeof document==='undefined'?null:document,bootstrap=initialPageBootstrap){return !!(bootstrap&&bootstrap.key===key&&doc?.head.querySelector('[data-loker-seo-server]'));}
export function clearServerSeo(doc=typeof document==='undefined'?null:document){doc?.head.querySelectorAll('[data-loker-seo-server],[data-loker-seo-fallback]').forEach(n=>n.remove());}
