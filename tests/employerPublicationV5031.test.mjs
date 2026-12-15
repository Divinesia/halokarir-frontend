import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {employerPublicationAccess as access,employerPublicationMessage as message} from '../src/utils/employerV40.mjs';
const state=status=>({data:{company:{status}}});
const source=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('personal and demo journeys are not gated by company verification',()=>{
 assert.deepEqual(access(false,{error:'error'}),{status:'NOT_REQUIRED',canDraft:true,canPublish:true});
});
test('missing profile, pending request and failed profile lookup are distinct',()=>{
 for(const [s,status] of [[{data:{company:null}},'MISSING'],[{loading:true},'LOADING'],[{error:'network'},'UNKNOWN'],[{data:{}},'UNKNOWN']]){
  assert.deepEqual(access(true,s),{status,canDraft:false,canPublish:false});
  assert.ok(message(status,false));assert.ok(message(status,true));
 }
});
test('saved company can draft but only verified company can submit and publish',()=>{
 for(const status of ['UNVERIFIED','PENDING','REVISION_REQUIRED','REJECTED','SUSPENDED','VERIFIED']){
  const a=access(true,state(status));assert.equal(a.canDraft,true);assert.equal(a.canPublish,status==='VERIFIED');
 }
});
test('job workspace guards editor and routes nonverified payment actions to profile',()=>{
 const s=source('pages/LokerDashboard.jsx');assert.match(s,/editorMode&&companyAccess\.canDraft&&form/);assert.match(s,/const needsVerification=!companyAccess\.canPublish/);assert.match(s,/j\.status==='AWAITING_PAYMENT'&&\(needsVerification\?<Link/);assert.match(s,/!admin&&!needsVerification&&\['DRAFT','REVISION_REQUIRED'\]/);
});
test('direct publication page guards one-job payments and credit usage; advance package purchase remains possible',()=>{
 const s=source('pages/LokerPublication.jsx');assert.match(s,/const jobReady=companyAccess\.canPublish&&!!job/);assert.match(s,/if\(selectedPackage\.kind==='SINGLE'&&!jobReady\)return/);assert.match(s,/disabled=\{busy\|\|!jobReady\|\|!selectedGrant\}/);assert.match(s,/Anda dapat membeli kuota di muka/);assert.match(s,/disabled=\{busy\|\|\(p.kind==='SINGLE'&&!jobReady\)\}/);
});
