import {SSO_KEY} from '../utils/haloSso.mjs';
export async function request(path,body,token){
 const response=await fetch('/api/auth/'+path,{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',headers:{...(body===undefined?{}:{'Content-Type':'application/json','X-Lokerbumiayu-Refresh':'1'}),...(token?{Authorization:'Bearer '+token}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw Object.assign(new Error('Permintaan tidak dapat diproses.'),{status:response.status,response:{status:response.status,data}});
 return data;
}
export function callbackPayload(search,pending,origin,now=Date.now()){
 const params=new URLSearchParams(search),valid=v=>typeof v==='string'&&/^[A-Za-z0-9_-]{43}$/.test(v);
 if(params.getAll('code').length!==1||params.getAll('state').length!==1||!pending||!Number.isFinite(pending.expires)||pending.expires<=now||pending.redirect_uri!==origin+'/auth/sso/callback'||!valid(pending.verifier)||!valid(pending.state)||!valid(params.get('code'))||params.get('state')!==pending.state)throw Error('Sesi masuk tidak valid atau telah kedaluwarsa. Silakan masuk kembali.');
 return {code:params.get('code'),state:pending.state,code_verifier:pending.verifier,redirect_uri:pending.redirect_uri};
}
export function takeCallback(){
 if(location.pathname!=='/auth/sso/callback')return null;
 const search=location.search;
 // Remove credentials from the address bar before network I/O, even on failure.
 history.replaceState(null,'','/account');
 let pending;try{pending=JSON.parse(sessionStorage.getItem(SSO_KEY)||'null');}finally{sessionStorage.removeItem(SSO_KEY);}
 return callbackPayload(search,pending,location.origin);
}
export async function restore(payload){return payload?request('sso/exchange',payload):request('refresh',{});}
