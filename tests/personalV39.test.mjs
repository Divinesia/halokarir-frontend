import test from 'node:test';
import assert from 'node:assert/strict';
import { profileChecks, progressFor, careerView, nextTask } from '../src/utils/careerJourney.mjs';
import { careerSearchLink, careerPrefill } from '../src/utils/jobDiscoveryV17b.mjs';
test('Personal profile guides a new member to their next missing section', () => {
  const profile = { personal: { headline: ' ', summary: null } };
  assert.equal(progressFor(profileChecks(profile)).percent, 0);
  Object.assign(profile, { personal: { headline: 'Admin', summary: 'Administrasi' }, education: [{}] });
  assert.equal(progressFor(profileChecks(profile)).percent, 60);
  assert.match(nextTask(profileChecks(profile), {})[1], /tab=skills$/);
  profile.skills = ['Excel'];
  profile.personal.preferredCity = 'Brebes';
  const complete = profileChecks(profile);
  assert.equal(progressFor(complete).percent, 100);
  assert.match(nextTask(complete, { documents: 0 })[1], /create=CV$/);
  assert.equal(nextTask(complete, { documents: 1, applications: 2 })[1], '/dashboard/lamaran');
});
test('Explicit dashboard tabs take precedence over search handoff', () => {
  const params = new URLSearchParams('careerSearch=1');
  assert.equal(careerView('', params), 'alerts');
  assert.equal(careerView('#lowongan-tersimpan', params), 'saved');
  assert.equal(careerView('#riwayat-lowongan', params), 'recent');
  assert.equal(careerView('', new URLSearchParams()), 'overview');
});
test('Search handoff retains filters without activating email or accepting account keys', () => {
  const url = new URL(
    careerSearchLink(
      new URLSearchParams(
        'employmentType=INTERNSHIP&educationLevel=S1&regencyCode=3329&frequency=DAILY&ownerId=1',
      ),
    ),
    'https://example.test',
  );
  const v = careerPrefill(url.searchParams);
  assert.equal(v.employmentType, 'INTERNSHIP');
  assert.equal(v.educationLevel, 'S1');
  assert.equal(v.regencyCode, '3329');
  assert.equal(v.frequency, 'OFF');
  assert.ok(!('ownerId' in v));
});
