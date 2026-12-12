import {useEffect,useRef,useState} from 'react';
import api from '../api/axios';
import {useAuthStore} from '../store/authStore';
const fields=['title','titleEn','companyName','province','city','district','category','educationLevel','employmentType','workMode','provinceCode','regencyCode','districtCode','categoryId','salaryMin','salaryMax','applyMethod','applyTarget','description','descriptionEn','requirements','requirementsEn','requiresCoverLetter','attachmentRequirements'];
export function draftPayload(form){return Object.fromEntries(fields.filter(k=>form?.[k]!==undefined).map(k=>[k,form[k]]));}
const snapshot=form=>JSON.stringify(draftPayload(form));
function localRead(key){try{const d=JSON.parse(sessionStorage.getItem(key)||'null');return d&&typeof d==='object'&&!Array.isArray(d)?draftPayload(d):null;}catch{return null;}}
const localWrite=(key,value)=>{try{sessionStorage.setItem(key,JSON.stringify(draftPayload(value)));}catch{}};
const localRemove=key=>{try{sessionStorage.removeItem(key);}catch{}};
// A single in-flight CAS save per editor. A stale device may never overwrite a newer version.
export default function useServerJobDraft({enabled,ownerId,localKey,blank,form,setForm,setMedia,busy}){
 const ref=useRef(null),[state,setState]=useState({status:'loading',backup:null,updatedAt:null}),[reload,setReload]=useState(0);
 const latestForm=useRef(form);latestForm.current=form;
 function notify(c,patch){if(ref.current===c)setState(old=>({...old,...patch}));}
 function assertCurrent(c){if(ref.current!==c||Number(useAuthStore.getState().user?.id)!==ownerId)throw Error('Editor no longer active.');}
 useEffect(()=>{
  if(!enabled){ref.current=null;return;}
  const c={revision:null,last:snapshot(blank),ready:false,blocked:false,paused:false,pending:null,backup:localRead(localKey)};ref.current=c;setState({status:'loading',backup:null,updatedAt:null});
  api.get('/loker/job-draft').then(({data})=>{
   if(ref.current!==c)return;assertCurrent(c);if(!data||!Object.hasOwn(data,'draft')||(data.draft!==null&&(!data.draft?.revision||!data.draft?.payload)))throw Error('Invalid draft response');const d=data.draft,restored={...blank,...(d?.payload||{})};c.revision=d?.revision||null;c.last=snapshot(restored);c.ready=true;setForm(restored);notify(c,{status:d?'saved':'ready',updatedAt:d?.updatedAt||null,backup:c.backup&&snapshot({...blank,...c.backup})!==c.last?c.backup:null});
  }).catch(error=>{if(ref.current===c)notify(c,{status:'load-error',loadCode:[401,403,404,429,500,502,503,504].includes(error?.response?.status)?error.response.status:null,backup:c.backup});});
  return()=>{if(ref.current===c)ref.current=null;};
 },[enabled,ownerId,localKey,reload]);
 async function persist(c,value,force=false){
  assertCurrent(c);if(!c.ready||c.blocked)throw Error('Draft not ready or conflict.');
  while(c.pending)await c.pending;
  assertCurrent(c);if(c.paused&&!force)return c.revision;if(c.blocked)throw Error('Draft conflict.');
  const payload=draftPayload(value),serialized=JSON.stringify(payload);
  if(serialized===c.last&&(!force||c.revision))return c.revision;
  notify(c,{status:'saving',backup:null});
  const request=api.put('/loker/job-draft',{expectedOwnerId:ownerId,revision:c.revision,payload}).then(({data})=>{
   c.revision=data.revision;c.last=serialized;notify(c,{status:snapshot(latestForm.current)===serialized?'saved':'dirty',updatedAt:data.updatedAt});return c.revision;
  }).catch(e=>{if(e?.response?.status===409)c.blocked=true;notify(c,{status:c.blocked?'conflict':'error'});throw e;});
  c.pending=request;try{return await request;}finally{if(c.pending===request)c.pending=null;}
 }
 useEffect(()=>{
  const c=ref.current;if(!enabled||!c?.ready||!form||form.id)return;
  if(snapshot(form)===c.last)return;
  localWrite(localKey,form);if(c.blocked||c.paused||busy)return;notify(c,{status:'dirty'});const timer=setTimeout(()=>{if(ref.current===c&&!c.paused&&!c.blocked)void persist(c,form).catch(()=>{});},1000);
  return()=>clearTimeout(timer);
 },[enabled,ownerId,form,busy,state.status==='loading',reload]);
 async function prepare(value){const c=ref.current;if(!c)throw Error('Draft not ready.');c.paused=true;try{return await persist(c,value,true);}catch(e){c.paused=false;throw e;}}
 function release(error){const c=ref.current;if(c){c.paused=false;if(error?.response?.status===409&&String(error.response.data?.message||'').includes('Draf telah berubah')){c.blocked=true;notify(c,{status:'conflict'});}}}
 function consumed(){const c=ref.current;if(c){c.paused=true;c.ready=false;}localRemove(localKey);setState({status:'consumed',backup:null,updatedAt:null});}
 async function discard(){const c=ref.current;if(!c||!c.ready||c.blocked)return;assertCurrent(c);c.paused=true;try{while(c.pending)await c.pending;assertCurrent(c);notify(c,{status:'saving'});if(c.revision)await api.post('/loker/job-draft/discard',{expectedOwnerId:ownerId,revision:c.revision});assertCurrent(c);c.revision=null;c.last=snapshot(blank);c.backup=null;localRemove(localKey);setMedia({});setForm({...blank});notify(c,{status:'ready',updatedAt:null,backup:null});}catch(e){if(e?.response?.status===409)c.blocked=true;notify(c,{status:c.blocked?'conflict':'error'});}finally{c.paused=false;}}
 return {...state,prepare,release,consumed,discard,ready:enabled&&state.status!=='loading'&&state.status!=='load-error',saveNow:()=>{const c=ref.current;if(c?.ready&&!c.paused&&form)void persist(c,form,true).catch(()=>{});},reload:()=>{setMedia({});setReload(v=>v+1)},restore:()=>{if(state.backup){setMedia({});setForm({...blank,...state.backup});setState(s=>({...s,backup:null}));}},hideBackup:()=>{localRemove(localKey);setState(s=>({...s,backup:null}));}};
}
