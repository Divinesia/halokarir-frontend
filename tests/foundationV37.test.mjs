import {test} from 'node:test';
import assert from 'node:assert/strict';
import {jobTotal,jobResults,listUrl} from '../src/utils/jobResults.mjs';
import {companyDocumentsReady,documentFee} from '../src/utils/journeyStatus.mjs';
test('V45 unified list uses the backend total and retains zero or unknown',()=>{assert.equal(jobTotal({total:35}),35);assert.equal(jobTotal({total:0}),0);assert.equal(jobTotal(null),null);});
test('V45 unified search includes featured and regular jobs; filters and pagination use one feed',()=>{const params=new URLSearchParams('city=Bumiayu&page=3&workMode=REMOTE&regular=1');const {main,extra}=jobResults(params);assert.doesNotMatch(main,/regular=|featured=/);assert.match(main,/page=3/);assert.match(main,/city=Bumiayu/);assert.equal(extra,null);params.set('featured','1');assert.match(jobResults(params).main,/featured=1/);assert.equal(jobResults(params).extra,null);});
test('Return links stay within the local jobs catalogue',()=>{
 const path='/en/lowongan-kerja?q=admin&page=3';assert.equal(listUrl(path),path);
 for(const bad of ['//example.com','/admin',null])assert.equal(listUrl(bad),'/lowongan-kerja');
});
test('Document completion follows entity requirements independently of approval',()=>{
 const c={status:'PENDING',entityType:'PT',documents:[{kind:'NIB'},{kind:'NPWP'}]};
 assert.equal(companyDocumentsReady(c),true);
 assert.equal(companyDocumentsReady({...c,documents:[{kind:'NIB'},{kind:'AKTA'}]}),false);
 assert.equal(companyDocumentsReady({...c,entityType:'UMKM'}),true);
 c.documents.push({kind:'AKTA'});assert.equal(companyDocumentsReady(c),true);
 assert.equal(companyDocumentsReady(null),false);
});
test('Document prices respect free mode, audience and unavailable prices',()=>{
 const docs={items:[{audience:'COMPANY',downloadPrice:0},{audience:'PERSONAL',downloadPrice:25000},{downloadPrice:1}]};
 assert.match(documentFee(docs,'PERSONAL',false),/Rp25\.000/);
 assert.match(documentFee(docs,'COMPANY',false),/gratis/);
 assert.match(documentFee({...docs,downloadMode:'FREE'},'PERSONAL',true),/Free/);
 assert.doesNotMatch(documentFee(null,'PERSONAL',false),/Rp|gratis/);
});
