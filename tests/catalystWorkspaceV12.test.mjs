import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const admin=read('src/pages/Admin.jsx'),workspace=read('src/components/LokerWorkspace.jsx'),drawer=read('src/components/CatalystWorkspace.jsx'),css=read('src/styles/HaloCatalystUI.css');
test('central admin and personal/company workspace use shared navigation and inset layout',()=>{
 for(const source of [admin,workspace]){assert.match(source,/CatalystNavSection/);assert.match(source,/hk-catalyst-shell/);assert.match(source,/hk-cat-content/);assert.match(source,/hk-cat-sidebar-footer/);assert.match(source,/aria-controls="hk-(?:admin|workspace)-navigation"/);}
 assert.match(read('src/main.jsx'),/HaloCatalystUI\.css/);
});
test('admin navigation retains all 18 entries and permission guards',()=>{
 for(const path of ['network','lowongan','perusahaan','paket','promo','transaksi','iklan','master-lowongan','dokumen'])assert.ok(admin.includes(`path:'/admin/${path}'`));
 for(const tab of ['blog','users','emailLogs','blogCategories','faqs','partners','demo','settings','roles'])assert.ok(admin.includes(`id:'${tab}'`));
 assert.match(admin,/group\.items\.filter\(tab=>tab\.superOnly\?adminAccess\?\.isSuperAdmin===true:tab\.path\?canAdmin\(tab\.permission\):canOpenAdminTab\(tab\.id\)\)/);
});
test('workspace retains company, personal, demo and delegated portal routes',()=>{
 assert.match(workspace,/user\?\.accountType==='COMPANY'/);assert.match(workspace,/!user\?\.isDemo/);assert.match(workspace,/portalAccess\?/);
 for(const path of ['perusahaan','pelamar','biodata','berkas','dokumen','lamaran','lowongan','pasang-lowongan','pembelian','portal'])assert.ok(workspace.includes(`'/dashboard/${path}'`));
 assert.match(workspace,/void logout\(\)/);assert.match(admin,/onClick=\{logout\}/);
});
test('drawer uses existing modal stack, inert main and desktop resize cleanup',()=>{
 assert.match(drawer,/useModalA11y\(open/);assert.match(drawer,/main\.inert=true/);assert.match(drawer,/main\.inert=wasInert/);assert.match(drawer,/removeEventListener\('change',resize\)/);
 assert.match(css,/@media\(max-width:900px\)/);assert.match(css,/@media\(min-width:901px\)/);assert.match(css,/prefers-reduced-motion/);
});
test('separate satellite account dashboard also receives scoped Catalyst layout',()=>{
 assert.match(read('src/satellite/main.jsx'),/hk-cat-satellite/);assert.match(read('src/satellite/Dashboard.jsx'),/hk-cat-satellite-content/);assert.match(read('src/satellite/style.css'),/\.hk-cat-satellite-nav/);
});
