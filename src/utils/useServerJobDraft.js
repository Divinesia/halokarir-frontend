import {useEffect,useRef,useState} from 'react';
import api from '../api/axios';
import {useAuthStore} from '../store/authStore';
import {draftPayload,draftSnapshot as snapshot,hasDraftInput} from './draftEditorV5033.mjs';
export {draftPayload};
function localRead(key){try{const d=JSON.parse(sessionStorage.getItem(key)||'null');return d&&typeof d==='object'&&!Array.isArray(d)?draftPayload(d):null;}catch{return null;}}
const localWrite=(key,value)=>{try{sessionStorage.setItem(key,JSON.stringify(draftPayload(value)));}catch{}};
const localRemove=key=>{try{sessionStorage.removeItem(key);}catch{}};
const cancel=c=>{clearTimeout(c.timer);c.timer=null;c.generation++;};
// One in-flight CAS save. Invalidated queued saves cannot recreate a discarded slot.
export default function useServerJobDraft({enabled,ownerId,localKey,blank,form,setForm,setMedia,busy}){
 const ref=useRef(null),[state,setState]=useState({status:'loading',backup:null,updatedAt:null,hasDraft:false,resetKey:0}),[reload,setReload]=useState(0);
 const latestForm=useRef(form);latestForm.current=form;
 function notify(c,patch){if(ref.current===c)setState(old=>({...old,...patch}));}
 function assertCurrent(c){if(ref.current!==c||Number(useAuthStore.getState().user?.id)!==ownerId)throw Error('Editor no longer active.');}
 useEffect(()=>{
  if(!enabled){ref.current=null;return;}
  const c={revision:null,last:snapshot(blank),ready:false,blocked:false,operation:null,pending:null,timer:null,generation:0,backup:localRead(localKey)};ref.current=c;setState(old=>({status:'loading',backup:null,updatedAt:null,hasDraft:false,resetKey:old.resetKey}));
  api.get('/loker/job-draft').then(({data})=>{
   if(ref.current!==c)return;assertCurrent(c);if(!data||!Object.hasOwn(data,'draft')||(data.draft!==null&&(!data.draft?.revision||!data.draft?.payload)))throw Error('Invalid draft response');const d=data.draft,restored={...blank,...(d?.payload||{})};c.revision=d?.revision||null;c.last=snapshot(restored);c.ready=true;latestForm.current=restored;setForm(restored);
   const backup=c.backup&&hasDraftInput(c.backup,blank)&&snapshot({...blank,...c.backup})!==c.last?c.backup:null;c.backup=backup;if(!backup)localRemove(localKey);
   notify(c,{status:d?'restored':'ready',hasDraft:!!d,updatedAt:d?.updatedAt||null,backup});
  }).catch(error=>{if(ref.current===c)notify(c,{status:'load-error',loadCode:[401,403,404,429,500,502,503,504].includes(error?.response?.status)?error.response.status:null,backup:c.backup});});
  return()=>{cancel(c);if(ref.current===c)ref.current=null;};
 },[enabled,ownerId,localKey,reload]);
 async function persist(c,value,{force=false,generation=c.generation}={}){
  assertCurrent(c);if(!c.ready||c.blocked)throw Error('Draft not ready or conflict.');
  while(c.pending)await c.pending;
  assertCurrent(c);if(generation!==c.generation||(!force&&c.operation))return c.revision;if(c.blocked)throw Error('Draft conflict.');
  if(!hasDraftInput(value,blank)){if(force)throw Error('Draft is empty.');return c.revision;}
  const payload=draftPayload(value),serialized=snapshot(value);
  if(serialized===c.last&&c.revision)return c.revision;
  notify(c,{status:'saving',backup:null});
  const request=api.put('/loker/job-draft',{expectedOwnerId:ownerId,revision:c.revision,payload}).then(({data})=>{
   if(!data?.revision)throw Error('Invalid draft revision');c.revision=data.revision;c.last=serialized;
   if(ref.current===c&&(!c.operation||c.operation==='prepare')){const matches=snapshot(latestForm.current)===serialized;if(matches){c.backup=null;localRemove(localKey);}notify(c,{status:matches?'saved':'dirty',hasDraft:true,updatedAt:data.updatedAt});}return c.revision;
  }).catch(e=>{if(e?.response?.status===409)c.blocked=true;if(c.operation!=='discard')notify(c,{status:c.blocked?'conflict':'error'});throw e;});
  c.pending=request;try{return await request;}finally{if(c.pending===request)c.pending=null;}
 }
 useEffect(()=>{
  const c=ref.current;if(!enabled||!c?.ready||!form||form.id||c.operation)return;
  cancel(c);const generation=c.generation,serialized=snapshot(form);
  if(serialized===c.last&&!c.pending){if(!c.backup)localRemove(localKey);if(['dirty','error'].includes(state.status)&&!c.blocked)notify(c,{status:c.revision?'saved':'ready'});return;}
  const input=hasDraftInput(form,blank);
  if(input)localWrite(localKey,form);else if(!c.backup)localRemove(localKey);
  if(c.blocked||busy)return;
  if(!input&&!c.revision&&!c.pending){notify(c,{status:'ready',hasDraft:false,updatedAt:null});return;}
  notify(c,{status:'dirty'});
  if(input)c.timer=setTimeout(()=>{if(ref.current===c&&generation===c.generation&&!c.operation&&!c.blocked)void persist(c,latestForm.current,{generation}).catch(()=>{});},1000);
  return()=>{if(c.generation===generation)cancel(c);};
 },[enabled,ownerId,form,busy,state.status==='loading',reload]);
 async function prepare(value){const c=ref.current;if(!c||c.operation||!c.ready||c.blocked)throw Error('Draft not ready.');cancel(c);c.operation='prepare';try{return await persist(c,value,{force:true});}catch(e){c.operation=null;throw e;}}
 function release(error){const c=ref.current;if(c&&c.operation==='prepare'){c.operation=null;if(error?.response?.status===409&&String(error.response.data?.message||'').includes('Draf telah berubah')){c.blocked=true;notify(c,{status:'conflict'});}}}
 function consumed(){const c=ref.current;if(c){cancel(c);c.operation='consumed';c.ready=false;}localRemove(localKey);setState(old=>({...old,status:'consumed',backup:null,updatedAt:null,hasDraft:false}));}
 async function discard(){const c=ref.current;if(!c||!c.ready||c.blocked||c.operation)return;assertCurrent(c);cancel(c);c.operation='discard';notify(c,{status:'discarding'});try{
  if(c.pending)await c.pending.catch(()=>{});assertCurrent(c);if(c.blocked)throw Error('Draft conflict.');
  // Even a null revision must be checked by the server (another device may have created a draft).
  await api.post('/loker/job-draft/discard',{expectedOwnerId:ownerId,revision:c.revision});assertCurrent(c);
  c.revision=null;c.last=snapshot(blank);c.backup=null;localRemove(localKey);const next={...blank};latestForm.current=next;setMedia({});setForm(next);setState(old=>({...old,status:'deleted',updatedAt:null,backup:null,hasDraft:false,resetKey:old.resetKey+1}));
 }catch(e){if(e?.response?.status===409)c.blocked=true;notify(c,{status:c.blocked?'conflict':'discard-error',hasDraft:!!c.revision});}finally{c.operation=null;}}
 return {...state,hasInput:hasDraftInput(form,blank),prepare,release,consumed,discard,ready:enabled&&!['loading','load-error'].includes(state.status),saveNow:()=>{const c=ref.current;if(c?.ready&&!c.operation&&!c.blocked&&hasDraftInput(latestForm.current,blank)){cancel(c);void persist(c,latestForm.current).catch(()=>{});}},reload:()=>{const c=ref.current;if(c?.pending||c?.operation)return;if(c)cancel(c);setMedia({});setReload(v=>v+1)},restore:()=>{const c=ref.current;if(state.backup&&c&&!c.operation){c.backup=null;setMedia({});setForm({...blank,...state.backup});setState(s=>({...s,backup:null}));}},hideBackup:()=>{const c=ref.current;if(c)c.backup=null;localRemove(localKey);setState(s=>({...s,backup:null}));}};
}
