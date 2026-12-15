import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {draftPayload,draftSnapshot,hasDraftInput,draftActions,manualSaveLabel} from '../src/utils/draftEditorV5033.mjs';
const blank={title:'',description:'',employmentType:'FULL_TIME',workMode:'ON_SITE',applyMethod:'EMAIL'};
test('empty editor defaults, optional empty fields and rich text do not create drafts',()=>{
 assert.equal(hasDraftInput({...blank,provinceCode:'',categoryId:null,requiresCoverLetter:false,attachmentRequirements:{},description:'<p><br></p><p>&nbsp;</p>'},blank),false);
 assert.equal(hasDraftInput({...blank,title:'Developer'},blank),true);
 assert.equal(hasDraftInput({...blank,workMode:'REMOTE'},blank),true);
 assert.equal(hasDraftInput({...blank,description:'<p>Developer</p>'},blank),true);
 assert.equal(draftSnapshot({...blank,categoryId:1}),draftSnapshot({...blank,categoryId:'1'}));
});
test('draft actions follow actual server revision, input, media and operation',()=>{
 const actions=(status,hasDraft=false,hasInput=false,hasMedia=false)=>draftActions({status,hasDraft,hasInput,hasMedia});
 assert.deepEqual(actions('ready'),{save:false,discard:false,reload:false});assert.deepEqual(actions('deleted'),actions('ready'));
 assert.deepEqual(actions('dirty',false,true),{save:true,discard:true,reload:false});assert.deepEqual(actions('saved',true,true),{save:false,discard:true,reload:false});assert.deepEqual(actions('restored',true,true),actions('saved',true,true));
 assert.deepEqual(actions('ready',false,false,true),{save:false,discard:true,reload:false});assert.deepEqual(actions('discarding',true,true),actions('ready'));
 assert.deepEqual(actions('conflict',true,true),{save:false,discard:false,reload:true});assert.equal(actions('discard-error',true,true).discard,true);
});
test('manual editor status is honest before first save and during generic operations',()=>{
 assert.equal(manualSaveLabel({en:false,exists:false}),'Belum disimpan');assert.equal(manualSaveLabel({en:false,dirty:true}),'Perubahan belum disimpan');assert.equal(manualSaveLabel({en:true,busy:true}),'Processing…');assert.equal(manualSaveLabel({en:false}),'Tersimpan');
});
// Run actual hook with deterministic hook/effect scheduler, mocked API and timers.
// This is a lifecycle simulation, not a React DOM/browser test.
const source=readFileSync(new URL('../src/utils/useServerJobDraft.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'').replace(/^export \{draftPayload\};\n/m,'').replace('export default function','function')+'\nuseServerJobDraft;';
const defer=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject};};
function harness({draft=null,hold=false,discardError=null,backup=null}={}){
 const slots=[],timers=new Map(),store=new Map(),puts=[],posts=[];let timerId=0,index=0,effects=[],changed=true,form={...blank},media={},result,busy=false,active=true,owner=7,server=draft;const requests=[];
 if(backup)store.set('key',JSON.stringify(backup));
 const api={get:async()=>({data:{draft:server}}),put:(_url,body)=>{puts.push(body);const reply=()=>{server={revision:'r'+puts.length,payload:body.payload,updatedAt:'2026-12-15'};return {data:server}};if(!hold)return Promise.resolve(reply());const d=defer();requests.push({finish:()=>d.resolve(reply()),fail:d.reject});return d.promise;},post:async(_url,body)=>{posts.push(body);if(discardError)throw discardError;assert.equal(body.revision,server?.revision??null);server=null;return {data:{ok:true}};}};
 const useState=initial=>{const i=index++;if(!slots[i])slots[i]={value:initial};return [slots[i].value,v=>{const next=typeof v==='function'?v(slots[i].value):v;if(!Object.is(next,slots[i].value)){slots[i].value=next;changed=true;}}];};
 const useRef=initial=>{const i=index++;return slots[i]??(slots[i]={current:initial});};
 const useEffect=(fn,deps)=>{const i=index++;const prev=slots[i];if(!prev||deps.some((v,j)=>!Object.is(v,prev.deps[j]))){effects.push(()=>{prev?.cleanup?.();slots[i]={deps,cleanup:fn()};});}};
 const hook=vm.runInNewContext(source,{useState,useRef,useEffect,api,useAuthStore:{getState:()=>({user:{id:owner}})},draftPayload,snapshot:draftSnapshot,hasDraftInput,sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},setTimeout:fn=>{const id=++timerId;timers.set(id,fn);return id;},clearTimeout:id=>timers.delete(id)});
 const render=()=>{let n=0;while(changed){assert.ok(++n<30,'render loop');changed=false;index=0;effects=[];result=hook({enabled:active,ownerId:7,localKey:'key',blank,form,setForm:v=>{form=v;changed=true;},setMedia:v=>{media=v;changed=true;},busy});effects.forEach(fn=>fn());}};
 const flush=async()=>{for(let i=0;i<12;i++){await Promise.resolve();render();}};
 return {puts,posts,store,requests,flush,edit:v=>{form={...blank,...v};changed=true;render();},tick:()=>{for(const [id,fn] of [...timers]){timers.delete(id);fn();}},get result(){return result},get form(){return form},get server(){return server},get media(){return media},get timers(){return timers.size},start:()=>render(),setHold:v=>hold=v};
}
test('empty form never writes on load, manual save or rich editor normalization',async()=>{
 const h=harness();h.start();await h.flush();assert.equal(h.result.status,'ready');h.result.saveNow();h.edit({description:'<p><br></p>'});h.tick();await h.flush();assert.equal(h.puts.length,0);assert.equal(h.store.size,0);
});
test('discard invalidates scheduled save, resets media/form and resumes only on new input',async()=>{
 const h=harness({draft:{revision:'old',payload:{title:'Old'},updatedAt:'2026-12-15'}});h.start();await h.flush();assert.equal(h.result.status,'restored');h.edit({title:'Changed'});assert.equal(h.timers,1);await h.result.discard();await h.flush();h.tick();await h.flush();assert.equal(h.puts.length,0);assert.equal(h.posts[0].revision,'old');assert.equal(h.result.status,'deleted');assert.equal(h.result.hasDraft,false);assert.equal(h.form.title,'');assert.equal(h.store.size,0);assert.equal(h.result.resetKey,1);h.edit({title:'New'});h.tick();await h.flush();assert.equal(h.puts.length,1);assert.equal(h.puts[0].revision,null);assert.equal(h.result.status,'saved');
});
test('discard waits for in-flight save and cancels a second save already waiting in queue',async()=>{
 const h=harness({hold:true});h.start();await h.flush();h.edit({title:'First'});h.tick();await h.flush();assert.equal(h.puts.length,1);h.edit({title:'Second'});h.tick();await h.flush();assert.equal(h.puts.length,1);const deletion=h.result.discard();await h.flush();assert.equal(h.result.status,'discarding');assert.equal(h.posts.length,0);h.requests[0].finish();await deletion;await h.flush();h.tick();await h.flush();assert.equal(h.puts.length,1);assert.equal(h.posts[0].revision,'r1');assert.equal(h.server,null);assert.equal(h.result.status,'deleted');assert.equal(h.store.size,0);
});
test('failed discard preserves form and server draft; CAS conflict requires reload',async()=>{
 const saved={revision:'old',payload:{title:'Old'},updatedAt:'2026-12-15'};const h=harness({draft:saved,discardError:Object.assign(Error('conflict'),{response:{status:409}})});h.start();await h.flush();await h.result.discard();await h.flush();assert.equal(h.result.status,'conflict');assert.equal(h.result.hasDraft,true);assert.equal(h.form.title,'Old');assert.equal(h.server.revision,'old');
 const h2=harness({draft:saved,discardError:Error('offline')});h2.start();await h2.flush();await h2.result.discard();await h2.flush();assert.equal(h2.result.status,'discard-error');assert.equal(h2.form.title,'Old');assert.equal(h2.result.hasDraft,true);
});
test('prepare preserves CAS token for normal creation; consumed cannot autosave again',async()=>{
 const h=harness();h.start();await h.flush();h.edit({title:'New'});const revision=await h.result.prepare(h.form);await h.flush();assert.equal(revision,'r1');h.result.consumed();await h.flush();h.tick();await h.flush();assert.equal(h.result.status,'consumed');assert.equal(h.puts.length,1);assert.equal(h.store.size,0);
});
test('different browser backup remains explicit and does not autosave until restored',async()=>{
 const h=harness({backup:{...blank,title:'Local only'}});h.start();await h.flush();assert.equal(h.result.backup.title,'Local only');h.tick();await h.flush();assert.equal(h.puts.length,0);h.result.restore();await h.flush();h.tick();await h.flush();assert.equal(h.puts.length,1);assert.equal(h.puts[0].payload.title,'Local only');assert.equal(h.store.size,0);
});
