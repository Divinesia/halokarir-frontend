import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mailLabel } from '../src/utils/mailLabels.mjs';
import { requiredCompanyFiles, companyDocumentsReady } from '../src/utils/journeyStatus.mjs';
const read = p => readFileSync(new URL('../src/'+p,import.meta.url),'utf8');

test('company checklist uses two required kinds and ignores missing or invalid collections',()=>{
  assert.deepEqual(requiredCompanyFiles,['NIB','NPWP']);
  assert.equal(companyDocumentsReady({documents:[{kind:'NIB'},{kind:'NIB'},null]}),false);
  assert.equal(companyDocumentsReady({documents:{}}),false);
  assert.equal(companyDocumentsReady({documents:[{kind:'AKTA'},{kind:'NPWP'},{kind:'NIB'}]}),true);
  const page=read('pages/LokerCompany.jsx');
  assert.match(page,/requiredCompanyFiles\.map\(field\)/);
  assert.match(page,/<details className="optional-files">/);
  assert.doesNotMatch(page,/Akta wajib|deeds required/);
});
test('regional authentication titles follow the active portal',()=>{
  for(const page of ['Login','Register','ForgotPassword']){
    const s=read('pages/'+page+'.jsx');
    assert.doesNotMatch(s,/\| LokerBumiayu/);
    assert.match(s,/brandName/);
  }
});
test('mail filter labels localize known codes and keep unknown ones legible',()=>{
  assert.equal(mailLabel('COMPANY_VERIFY','id'),'Verifikasi perusahaan');
  assert.equal(mailLabel('DELIVERED','en'),'Delivered');
  assert.equal(mailLabel('CUSTOM','id'),'CUSTOM');
});
