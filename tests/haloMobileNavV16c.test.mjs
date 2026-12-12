import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {mobileNavScope,mobileLinkActive,workspaceQuickPaths} from '../src/utils/haloMobileNavV16c.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('every public content route, including detail, legal, auth, guide and 404, gets public navigation',()=>{
 const paths=['/','/en','/lowongan-kerja','/en/lowongan-kerja/job','/lowongan-kerja/kategori/admin','/artikel','/artikel/news','/news/2026/12/01/foo.html','/en/news/2026/12/01/foo.html','/perusahaan','/perusahaan/example','/harga','/cv-builder','/jaringan','/kontak','/faq','/panduan','/panduan-perusahaan','/privacy','/cookies','/terms','/login','/register','/forgot-password','/account','/missing'];
 for(const p of paths)assert.equal(mobileNavScope(p),'public',p);
});
test('workspace and admin route scopes exclude duplicate public nav; callback is intentionally excluded',()=>{
 for(const p of ['/dashboard','/dashboard/portal','/dashboard/lamaran','/dashboard/lamaran/baru/test','/dashboard/pelamar','/dashboard/perusahaan','/dashboard/lowongan','/dashboard/lowongan/baru','/dashboard/lowongan/edit/2','/dashboard/dokumen','/dashboard/biodata','/dashboard/berkas','/dashboard/checkout','/dashboard/kuota','/dashboard/pembelian','/account-settings?tab=sessions'])assert.equal(mobileNavScope(p),'workspace',p);
 for(const p of ['/admin','/admin/operasional','/admin/lowongan/edit/2','/admin/transaksi'])assert.equal(mobileNavScope(p),'admin',p);
 assert.equal(mobileNavScope('/auth/sso/callback'),null);
});
test('workspace shortcuts are restricted to the caller sidebar links, including demo and disabled services',()=>{
 const allowed=['/dashboard','/lowongan-kerja','/dashboard/lamaran','/account-settings','/dashboard/lowongan','/dashboard/pelamar','/dashboard/perusahaan'];
 assert.deepEqual(workspaceQuickPaths({allowed}),allowed.slice(0,4));
 assert.deepEqual(workspaceQuickPaths({allowed,company:true}),['/dashboard','/dashboard/lowongan','/dashboard/pelamar','/dashboard/perusahaan']);
 assert.deepEqual(workspaceQuickPaths({company:true,allowed:['/dashboard','/dashboard/perusahaan']}),['/dashboard','/dashboard/perusahaan']);
 assert.deepEqual(workspaceQuickPaths({allowed,deleting:true}),['/account-settings']);
 assert.deepEqual(workspaceQuickPaths({admin:true,allowed:['/admin','/account-settings']}),['/admin','/account-settings']);
});
test('active navigation handles language, details and saved hash without double active',()=>{
 assert(mobileLinkActive('/en/lowongan-kerja/posisi','','/lowongan-kerja'));
 assert(!mobileLinkActive('/lowongan-kerja','#hk-saved-jobs','/lowongan-kerja'));
 assert(mobileLinkActive('/en/lowongan-kerja','#hk-saved-jobs','/lowongan-kerja#hk-saved-jobs'));
 assert(!mobileLinkActive('/dashboard/lamaran','','/dashboard'));
 assert(mobileLinkActive('/dashboard/lowongan/edit/123','','/dashboard/lowongan'));
});
test('layout integration covers public, workspace, admin, legacy and reserves space for apply/support',()=>{
 const css=read('src/components/HaloMobileNavigationV12.css');
 assert.match(read('src/components/SiteOperationalUI.jsx'),/<HaloMobileNavigationV12\/>/);
 assert.match(read('src/components/LokerWorkspace.jsx'),/scope="workspace" allowed=\{\[\.\.\.primary,\.\.\.business,\.\.\.account\]/);
 assert.match(read('src/pages/Admin.jsx'),/scope="admin" onMenu=/);
 assert.match(read('src/satellite/main.jsx'),/<HaloLegacyMobileNavV16c\/>/);
 assert.match(read('src/pilot-content/main.jsx'),/<HaloLegacyMobileNavV16c accountUrl=\{m.accountUrl\}/);
 assert.match(css,/max-width:900px/);assert.match(css,/safe-area-inset-bottom/);assert.match(css,/hk-trust-apply-bar\{bottom:var\(--hk-bottom-nav-space\)/);assert.match(css,/hk-mobile-support\{bottom:calc/);assert.match(css,/dialog\[open\]/);assert.match(css,/data-anchor-status="displayed"/);
});
