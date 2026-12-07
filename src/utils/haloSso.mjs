export const SSO_KEY='halokarir:sso:v1';
export function safeReturn(value){return typeof value==='string'&&value.startsWith('/')&&!value.startsWith('//')&&!/[\\\x00-\x1f\x7f]/.test(value)&&!/^\/(?:login|auth\/sso)(?:[/?#]|$)/i.test(value)?value:'/dashboard';}
export const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export async function startHaloSso(accountUrl,returnTo,mode='login',clientId='lokerbumiayu',accountType){
 const url=new URL(accountUrl);if(url.protocol!=='https:'||url.username||url.password||url.pathname!=='/account'||url.search||url.hash)throw Error('URL akun tidak valid.');
 const verifier=base64url(crypto.getRandomValues(new Uint8Array(32))),state=base64url(crypto.getRandomValues(new Uint8Array(32)));
 const challenge=base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 const redirect_uri=location.origin+'/auth/sso/callback';
 sessionStorage.setItem(SSO_KEY,JSON.stringify({verifier,state,redirect_uri,returnTo:safeReturn(returnTo),expires:Date.now()+15*60*1000}));
 url.search=new URLSearchParams({client_id:clientId,redirect_uri,state,code_challenge:challenge,code_challenge_method:'S256',mode,...(['personal','company'].includes(accountType)?{type:accountType}:{})}).toString();location.assign(url.href);
}
