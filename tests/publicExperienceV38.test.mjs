import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {jobsDestination,removeCriterion,vacancyDate} from '../src/utils/publicJourney.mjs';
test('home search encodes the city and position without adding empty filters',()=>{
 assert.equal(jobsDestination('  ',''),'/lowongan-kerja');
 assert.equal(jobsDestination('  R&D  ','Kota Bekasi'),'/lowongan-kerja?q=R%26D&city=Kota+Bekasi');
 assert.equal(jobsDestination('','Brebes'),'/lowongan-kerja?city=Brebes');
});
test('removing a province clears dependent filters and pagination only',()=>{
 const q=new URLSearchParams('q=Admin&provinceCode=33&regencyCode=3329&districtCode=332902&page=2&sort=popular');
 assert.equal(String(removeCriterion(q,'provinceCode')),'q=Admin&sort=popular');
 assert.equal(q.get('page'),'2');
});
test('vacancy date uses Jakarta day boundaries and ignores invalid dates',()=>{
 assert.match(vacancyDate('2026-12-14T19:00:00Z'),/15 Des 2026/);
 assert.equal(vacancyDate('unknown'),'');
});
test('shared password control uses an accessible non-submit icon in all local credentials forms',()=>{
 const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
 const eye=read('components/PasswordEye.jsx');
 assert.match(eye,/type="button"/);assert.match(eye,/aria-label=/);assert.match(eye,/aria-pressed=/);
 assert.doesNotMatch(eye,/>\s*(Lihat|Show|Hide)\s*</);
 for(const form of ['pages/Login','pages/Register','pages/ForgotPassword','components/HaloRecoveryRequestV15'])assert.match(read(form+'.jsx'),/<PasswordEye /);
});
