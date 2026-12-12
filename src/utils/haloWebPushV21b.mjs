import {activeRegistration,notificationSupported,disableDeviceNotices} from './haloPwaV21.mjs';
export const pushSupported=()=>notificationSupported()&&typeof PushManager!=='undefined';
export function decodeVapid(key){if(typeof key!=='string'||!/^[A-Za-z0-9_-]{87}$/.test(key))throw Error('Invalid VAPID key');const bytes=Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')+'='),c=>c.charCodeAt(0));if(bytes.length!==65||bytes[0]!==4)throw Error('Invalid VAPID key');return bytes;}
export async function workerCapable(reg=activeRegistration()){if(!reg?.active||typeof MessageChannel==='undefined')return false;return new Promise(resolve=>{const channel=new MessageChannel();const done=v=>{clearTimeout(timer);channel.port1.close();resolve(v);};const timer=setTimeout(()=>done(false),1500);channel.port1.onmessage=e=>done(e.data?.version===1);try{reg.active.postMessage({type:'HK_PUSH_CAPABILITY'},[channel.port2]);}catch{done(false);}});}
export async function currentSubscription(){return activeRegistration()?.pushManager?.getSubscription()||null;}
export async function dropLocalPush(){try{const s=await currentSubscription();if(s)await s.unsubscribe();const rows=await activeRegistration()?.getNotifications({tag:'hk-v21b-push'});rows?.forEach(x=>x.close());}catch{}}
export async function subscribeDevice({publicKey,existing,owned,stillCurrent,permissionRequest}){
 const reg=activeRegistration();if(!reg||!pushSupported()||!stillCurrent())throw Error('Push unavailable');
 // Call from the explicit button gesture (especially required on iOS).
 const permission=await (permissionRequest||Notification.requestPermission());if(permission!=='granted'||!stillCurrent())throw Error('Permission unavailable');
 const key=decodeVapid(publicKey);let sub=existing;
 const old=sub?.options?.applicationServerKey;const same=old&&new Uint8Array(old).length===key.length&&new Uint8Array(old).every((v,i)=>v===key[i]);
 if(sub&&(!owned||!same)){await sub.unsubscribe();sub=null;}
 if(!stillCurrent())throw Error('Account changed');
 if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
 if(!stillCurrent()){if(!existing||existing!==sub)await sub.unsubscribe().catch(()=>{});throw Error('Account changed');}
 disableDeviceNotices();return sub;
}
// Show a compact invitation only when activation is available and not already on.
export function showPushInvitation(state,device){return !!(state?.enabled&&state.capable&&!state.subscribed&&!device?.enabled&&['default','granted'].includes(device?.permission));}
