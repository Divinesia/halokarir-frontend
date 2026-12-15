// Only canonical same-origin icon paths with a server-generated revision are accepted.
export function manifestIconRevision(model){
 const icons=Array.isArray(model?.icons)?model.icons:[];
 const icon=icons.find(i=>i?.sizes==='192x192'&&i.type==='image/png'&&i.purpose==='any');
 return typeof icon?.src==='string'?(/^\/android-chrome-192x192\.png\?v=([a-f0-9]{20})$/.exec(icon.src)?.[1]||''):'';
}
export function refreshBrandIcons(revision,head=document.head){
 if(!/^[a-f0-9]{20}$/.test(revision))return;
 for(const link of head.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]')){
  const href=link.getAttribute('href')||'';
  const m=/^(\/(?:favicon\.ico|favicon-(?:16|32|48)x(?:16|32|48)\.png|apple-touch-icon\.png))(?:\?v=[a-zA-Z0-9.]+)?$/.exec(href);
  if(m)link.setAttribute('href',m[1]+'?v='+revision);
 }
}
export const inAppBrowser=ua=>/FBAN|FBAV|FB_IAB|Instagram|TikTok|musical_ly|Line\//i.test(String(ua||''));
