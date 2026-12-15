// A referral is an explicit user choice, never a public page mutation.
export function affiliateCode(raw){return /^HK[A-F0-9]{16}$/.test(raw||'')?raw:'';}
export function affiliateDestination(raw){const code=affiliateCode(raw);return '/dashboard/affiliate'+(code?'?ref='+code:'');}
export function affiliateLinks({hostname,origin,dev=false,ref='',en=false}){
 const local=dev||['localhost','127.0.0.1','[::1]'].includes(hostname);
 const hub=local?'':'https://halokarir.com',next=affiliateDestination(ref),q=encodeURIComponent(next);
 return {dashboard:hub+next,login:hub+(local?'/login?next=':'/account?mode=login&next=')+q,register:hub+(local?'/register?next=':'/account?mode=register&next=')+q,share:(local?origin:hub)+(en?'/en':'')+'/affiliate'+(affiliateCode(ref)?'?ref='+ref:'')};
}
