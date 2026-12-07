// Presentation only: the backend still owns authorization, activation and host resolution.
export function validPortalHost(value){
 return typeof value==='string'&&value.length<=253&&value.includes('.')&&/[a-z]/.test(value.split('.').at(-1))&&value.split('.').every(p=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(p));
}
export function portalEnvDraft(hosts,extra='',deployment={}){
 const input=[...(hosts||[]),...String(extra).split(',')].map(v=>String(v).trim().toLowerCase()).filter(Boolean);
 const list=[...new Set(input)];
 const excluded=new Set([deployment.parentHost,...(deployment.aliases||[])]);
 const invalid=list.filter(h=>!validPortalHost(h)||excluded.has(h));
 const overLimit=list.length>11||list.filter(h=>h!==deployment.compatibilityHost).length>10;
 return {hosts:list,invalid,overLimit,valid:!invalid.length&&!overLimit,line:'HALOKARIR_ACTIVE_PORTALS='+list.join(',')};
}
