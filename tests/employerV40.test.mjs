import test from 'node:test';
import assert from 'node:assert/strict';
import {
  employerStep,
  legalChecklist,
  companyPath,
  jobsPath,
  applicantsPath,
  stageFromUrl,
  vacancyFilter,
} from '../src/utils/employerV40.mjs';
import { companyDocumentsReady } from '../src/utils/journeyStatus.mjs';
test('Unverified companies never get a direct submission or applicant action', () => {
  for (const status of [undefined, 'UNVERIFIED', 'PENDING', 'REVISION_REQUIRED', 'SUSPENDED', 'REJECTED']) {
    assert.equal(employerStep(status, true, { counts: { SUBMITTED: 2 } })[1], companyPath);
  }
});
test('Verified employers see outstanding work and portal restrictions', () => {
  const action = (access, stats) => employerStep('VERIFIED', access, stats, true)[1];
  assert.equal(action(true, { counts: { SUBMITTED: 3 }, upcoming: 1 }), applicantsPath + '?stage=SUBMITTED');
  assert.equal(action(true, { upcoming: 2 }), applicantsPath + '?stage=upcoming');
  assert.equal(action(false, {}), applicantsPath);
  assert.equal(action(true, {}), jobsPath + '/baru');
});
test('Required legal files agree with the company submit condition', () => {
  for (const entityType of ['PT', 'PT_PERORANGAN', 'CV', 'KOPERASI', 'YAYASAN', 'UMKM', 'LAINNYA']) {
    for (const kinds of [[], ['NIB'], ['NPWP', 'NIB'], ['AKTA', 'NIB', 'NPWP']]) {
      const company = { entityType, documents: kinds.map((kind) => ({ kind })) };
      assert.deepEqual(legalChecklist(company).map(d=>d.kind), ['NIB','NPWP']);
      assert.equal(companyDocumentsReady(company), kinds.includes('NIB') && kinds.includes('NPWP'));
      assert.equal(
        legalChecklist(company).every((d) => d.done),
        companyDocumentsReady(company),
      );
    }
  }
});
test('Upcoming interviews set both stage and order without arbitrary input', () => {
  const allowed = ['SUBMITTED', 'INTERVIEW'];
  assert.deepEqual(stageFromUrl('upcoming', allowed), ['INTERVIEW', 'INTERVIEW_ASC']);
  assert.deepEqual(stageFromUrl('SUBMITTED', allowed), ['SUBMITTED', 'NEWEST']);
  assert.deepEqual(stageFromUrl('unknown', allowed), ['', 'NEWEST']);
});
test('Vacancy shortcuts respect management filters', () => {
  assert.equal(vacancyFilter('?status=PUBLISHED'), 'PUBLISHED');
  assert.equal(vacancyFilter('?status=PENDING_REVIEW'), 'PENDING_REVIEW');
  assert.equal(vacancyFilter('?status=unknown'), '');
});
