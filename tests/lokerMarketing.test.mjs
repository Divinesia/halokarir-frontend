import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {onboardingDestination,registerPath,suggestedAccount,accountDestination,jobLabel} from '../src/utils/lokerMarketing.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('registration returns to document builder, approved package choice or specific application',()=>{
 for(const dest of ['/dashboard/dokumen','/dashboard/lowongan/baru','/dashboard/pasang-lowongan?package=42&buy=credits','/dashboard/lamaran/baru/admin-gudang']){
  const u=new URL(registerPath(dest,'PERSONAL'),'https://local.invalid');assert.equal(u.searchParams.get('next'),dest);assert.equal(u.searchParams.get('type'),'personal');assert.equal(onboardingDestination(dest),dest);
 }
 assert.equal(suggestedAccount('/dashboard/dokumen'),'PERSONAL');assert.equal(suggestedAccount('/dashboard/perusahaan'),'COMPANY');
});
test('onboarding rejects arbitrary destinations and strips untrusted query fields',()=>{
 for(const path of ['https://other.test','//other.test','/\\other.test','/admin','/login','/dashboard/lamaran/baru/%2Fadmin','/dashboard/lamaran/baru/%E0%A4%A','/dashboard/dokumen#x','/api/admin','/dashboard/pasang-lowongan?package=7#x'])assert.equal(onboardingDestination(path),'/dashboard',path);
 assert.equal(onboardingDestination('/dashboard/pasang-lowongan?package=3&email=secret&redirect=https://example.com'),'/dashboard/pasang-lowongan?package=3');
 assert.equal(onboardingDestination('/dashboard/pasang-lowongan?package=-7'),'/dashboard/pasang-lowongan');
 assert.equal(accountDestination('/dashboard/dokumen','COMPANY'),'/dashboard');assert.equal(accountDestination('/dashboard/perusahaan','PERSONAL'),'/dashboard');assert.equal(accountDestination('/dashboard/lamaran/baru/pegawai','COMPANY'),'/dashboard');
});
test('job labels are localized rather than exposing database enum codes',()=>{assert.equal(jobLabel('FULL_TIME'),'Penuh waktu');assert.equal(jobLabel('PART_TIME',true),'Part-time');assert.equal(jobLabel('REMOTE'),'Jarak jauh');assert.equal(jobLabel('ON_SITE',true),'On-site');});
test('public flow uses existing route destinations, user pricing remains data driven and legal text stays dynamic',()=>{
 const portal=['LokerHome','LokerPortal','LokerPublicLegal'].map(n=>read('src/pages/'+n+'.jsx')).join('\n'),pricing=read('src/pages/LokerDiscovery.jsx'),app=read('src/App.jsx'),reg=read('src/pages/Register.jsx'),login=read('src/pages/Login.jsx');
 for(const route of ['/dashboard/dokumen','/dashboard/lowongan/baru','/dashboard/pasang-lowongan','/dashboard/lamaran/baru/:slug'])assert.ok(app.includes(`path="${route}"`));
 assert.ok(portal.includes('home.descriptionId'));assert.ok(portal.includes('LokerPublicSeo'));assert.ok(portal.includes('LokerAdSlot placement="HOME_TOP"'));assert.ok(portal.includes('legalHtml(text)'));
 assert.ok(pricing.includes("useData('/loker/pricing')"));assert.ok(pricing.includes('money(p.price)'));assert.ok(pricing.includes('s.data.documents.downloadMode'));
 assert.ok(reg.includes('accountDestination(next,res.data.user?.accountType)'));assert.ok(reg.includes("trackMarketingEvent('sign_up'"));assert.ok(login.includes('onboardingDestination(new URLSearchParams(location.search)'));
});
test('CTA event goes through existing consent-aware tracker without Ads conversion label',()=>{
 const source=read('src/components/LokerMarketing.jsx'),tracking=read('src/utils/marketingTracking.js');assert.ok(source.includes("trackMarketingEvent('marketing_cta',{source,method:action})"));assert.ok(tracking.includes("'marketing_cta'"));assert.ok(tracking.includes('choice.analytics && trackingDestination.gaEnabled'));assert.ok(tracking.includes("adsType === 'signup'"));assert.ok(tracking.includes("adsType === 'purchase'"));
});
test('home renders a single employer callout under the portal feature check',()=>{
 const home=read('src/pages/LokerHome.jsx');
 assert.equal(home.match(/<RecruitmentCallout\b/g)?.length,1);
 assert.match(home.replace(/\s/g,''), /\{\(!config\.universalPublicOnly\|\|\(config\.universalJobManagementEnabled&&config\.universalCommerceEnabled\)\)&&<RecruitmentCallout/);
});
