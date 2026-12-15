import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {publicationCatalog,packageCatalogState,approvedJobPath,singlePublicationPath} from '../src/utils/publicationJourneyV503.mjs';
import {vacancyFilter} from '../src/utils/employerV40.mjs';
import {onboardingDestination} from '../src/utils/lokerMarketing.mjs';
import {portalReturn} from '../src/utils/haloUniversalAccount.mjs';
const single={id:1,kind:'SINGLE',audience:'PERSONAL'}, pack={id:2,kind:'PACKAGE',audience:'ALL'};
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('personal account with only single product gets an explicit single-publication alternative, never a fake credit pack',()=>{
 const c=publicationCatalog([single],{creditOnly:true});assert.deepEqual(c.primary,[]);assert.deepEqual(c.singles,[single]);assert.equal(c.singleFallback,true);
});
test('eligible credit packages are shown first and remain distinct from single products',()=>{
 const c=publicationCatalog([single,pack],{creditOnly:true});assert.deepEqual(c.primary,[pack]);assert.equal(c.singleFallback,false);
 assert.deepEqual(publicationCatalog([single,pack],{jobId:9}).primary,[single]);
 assert.deepEqual(publicationCatalog([single,pack]).primary,[single,pack]);
});
test('empty catalog and invalid response are not treated as the same state',()=>{
 assert.equal(packageCatalogState({status:'fulfilled',value:{data:[]}}),'ready');assert.equal(publicationCatalog([],{creditOnly:true}).singleFallback,false);
 for(const response of [null,{status:'rejected'},{status:'fulfilled',value:{data:{}}}])assert.equal(packageCatalogState(response),'error');
});
test('single payment starts from a job; no jobs goes to editor, multiple go to approved filter',()=>{
 assert.equal(singlePublicationPath([]),'/dashboard/lowongan/baru');assert.equal(singlePublicationPath([{id:7}]),'/dashboard/pasang-lowongan?job=7');assert.equal(singlePublicationPath([{id:7},{id:8}]),approvedJobPath);assert.equal(vacancyFilter('?status=AWAITING_PAYMENT'),'AWAITING_PAYMENT');
});
test('direct credit package links survive onboarding and cross-portal account return',()=>{
 const path='/dashboard/pasang-lowongan?buy=credits&package=2';const normalized='/dashboard/pasang-lowongan?package=2&buy=credits';assert.equal(onboardingDestination(path),normalized);assert.equal(portalReturn(path,true,true),normalized);
});
test('quota UI adapts CTA, fallback is same-page and API failure has retry',()=>{
 const p=read('pages/LokerPublication.jsx');assert.match(p,/catalog\.singles\.length\?\(en\?'View single publication':'Lihat Publikasi Satuan'\)/);assert.match(p,/catalog\.singleFallback&&<section/);assert.match(p,/catalog\.singles\.map/);assert.match(p,/catalogState==='error'&&<section/);assert.match(p,/onClick=\{\(\)=>run\(load\)\}/);assert.doesNotMatch(p,/Semua Layanan/);
});
test('personal job filter works and there is a single status control for users; checkout still uses backend quote and job readiness',()=>{
 const p=read('pages/LokerDashboard.jsx'),c=read('pages/LokerPublication.jsx');assert.match(p,/useState\(\(\)=>!admin\?vacancyFilter/);assert.match(p,/\{admin&&<div><TableTabs/);assert.match(c,/if\(selectedPackage\.kind==='SINGLE'&&!jobReady\)return/);assert.match(c,/expectedAmount:q.amount,expectedEnvironment:q.environment/);assert.match(c,/api\.post\('\/loker\/publication\/use-credit'/);
});
