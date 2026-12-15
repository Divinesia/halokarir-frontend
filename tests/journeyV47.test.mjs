import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {accountHelp,registrationIntent,requiredAttachmentKinds,applicationReady,checkoutStep,applicationSubmitted} from '../src/utils/journeyV47.mjs';
import {onboardingDestination} from '../src/utils/lokerMarketing.mjs';
import {portalReturn} from '../src/utils/haloUniversalAccount.mjs';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('Registration explains both account types in ID and EN without granting access',()=>{
 assert.match(accountHelp('PERSONAL'),/kirim lamaran/);assert.match(accountHelp('COMPANY'),/verifikasi/);
 assert.match(accountHelp('PERSONAL',true),/apply/);assert.match(accountHelp('COMPANY',true),/verification/);
 assert.equal(registrationIntent('/dashboard/lamaran/baru/job','PERSONAL','PERSONAL'),'');
 assert.match(registrationIntent('/dashboard/lamaran/baru/job','COMPANY','PERSONAL'),/pencari kerja/);
 assert.match(registrationIntent('/dashboard/perusahaan','PERSONAL','COMPANY',true),/company/);
});
test('Registration and SSO retain intended destination while rejecting unrelated query data',()=>{
 for(const path of ['/dashboard/dokumen?apply=job-1','/dashboard/berkas?apply=job-1']){
  assert.equal(onboardingDestination(path+'&token=secret'),path);
  assert.equal(portalReturn(path+'&token=secret',true,true),path);
 }
 assert.equal(onboardingDestination('/dashboard/pasang-lowongan?job=25&token=x'),'/dashboard/pasang-lowongan?job=25');
 assert.equal(onboardingDestination('/dashboard/berkas?apply=%2Fadmin'),'/dashboard/berkas');
 assert.equal(portalReturn('/dashboard/berkas?apply=%2Fadmin',true,true),'/dashboard/berkas');
 assert.equal(onboardingDestination('//evil.test'),'/dashboard');
});
test('Required supporting files are checked by type and selected ownership payload',()=>{
 const requirements={KTP:'REQUIRED',IJAZAH:'REQUIRED',PHOTO:'OPTIONAL'},docs=[{id:1,kind:'KTP'},{id:2,kind:'IJAZAH'},{id:3,kind:'PHOTO'}];
 assert.deepEqual(requiredAttachmentKinds(requirements,docs,[1,3]),['IJAZAH']);
 assert.deepEqual(requiredAttachmentKinds(requirements,docs,[1,2]),[]);
 assert.deepEqual(requiredAttachmentKinds(requirements,docs,[99]),['KTP','IJAZAH']);
 assert.deepEqual(requiredAttachmentKinds(null,null,null),[]);
});
test('Application readiness enforces selected CV, required letter, files and consent; existing application blocked',()=>{
 const base={job:{requiresCoverLetter:true},existing:null,cvReady:true,letterReady:true,missing:[],consent:true};
 assert.equal(applicationReady(base),true);
 for(const patch of [{job:null},{existing:{id:1}},{cvReady:false},{letterReady:false},{missing:['KTP']},{missing:null},{consent:false}])assert.equal(applicationReady({...base,...patch}),false);
 assert.equal(applicationReady({...base,job:{requiresCoverLetter:false},letterReady:false}),true);
});
test('Checkout steps and application confirmation reflect actual state',()=>{
 assert.equal(checkoutStep(null,null),0);assert.equal(checkoutStep(null,{amount:100}),0);assert.equal(checkoutStep({method:'QRIS'},null),1);assert.equal(checkoutStep({method:'QRIS'},{amount:100}),2);
 assert.equal(applicationSubmitted({submitted:true},false),true);assert.equal(applicationSubmitted({submitted:true},true),false);assert.equal(applicationSubmitted(null,false),false);
});
test('Forms bind shared readiness and prevent duplicate registration requests; success only after API response',()=>{
 const app=read('pages/LokerApplications.jsx'),reg=read('pages/Register.jsx');
 assert.match(app,/missing=\{missing\.length\}/);assert.match(app,/disabled=\{busy\|\|!ready\}/);assert.match(app,/locked\.current\|\|!allowed\|\|!cvReady\|\|!consent\|\|!ready/);assert.match(app,/await api\.post\(endpoint\+'\/submit\/'[\s\S]*?state:\{submitted:true\}/);
 assert.match(app,/disabled=\{busy\} className="hk-application-fields"/);assert.match(reg,/requestLock\.current=true;setLoading\(true\)/);assert.equal((reg.match(/requestLock\.current=false;setLoading\(false\)/g)||[]).length,3);
 assert.match(reg,/disabled=\{loading\} className="lb-auth-form hk-auth-fields"/);
});
