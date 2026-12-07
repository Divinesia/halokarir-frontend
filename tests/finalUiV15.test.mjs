import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {uiLabel,uiError,safeUiText} from '../src/utils/portalUiCopy.mjs';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('V15 localized labels do not change server enum values',()=>{
 assert.equal(uiLabel('AWAITING_PAYMENT'),'Menunggu pembayaran');
 assert.equal(uiLabel('PENDING',true),'Pending verification');
 assert.equal(uiLabel('PACKAGE'),'Paket kuota');
 assert.equal(uiLabel('sandbox'),'Mode uji coba');
 assert.equal(uiLabel('SURAT_KUASA'),'Surat kuasa');
 assert.equal(uiLabel('VERIFY'),'Setujui verifikasi');
});
test('V15 error adapter suppresses transport errors and internal details but preserves validation',()=>{
 assert.equal(safeUiText('Invalid `prisma.user.findMany()` invocation:'),'');
 assert.equal(safeUiText('<html>Bad Gateway</html>'),'');
 assert.equal(uiError({response:{data:{message:'Nominal pembayaran tidak sesuai.'}}}),'Nominal pembayaran tidak sesuai.');
 assert.equal(uiError({response:{data:{message:'Nominal tidak sesuai.',messageEn:'Amount does not match.'}}},true),'Amount does not match.');
 assert.match(uiError({code:'ECONNABORTED'}),/belum terkonfirmasi/);
 assert.match(uiError({response:{status:429}}),/Terlalu banyak/);
 assert.equal(uiError({code:'ERR_CANCELED'}),'');
});
test('V15 public data and region option loads abort obsolete requests and guard route keys',()=>{
 for(const f of ['pages/LokerPortal.jsx','components/LokerMasterFields.jsx']){
 const s=read(f);assert.match(s,/new AbortController\(\)/);assert.match(s,/signal:controller.signal/);assert.match(s,/controller.abort\(\)/);assert.match(s,/state.path===path/);
 }
});
test('V15 lazy workspace, companies and zoom content preserve loading boundaries',()=>{
 const app=read('App.jsx'),portal=read('pages/LokerPortal.jsx'),media=read('components/LokerJobMedia.jsx');
 assert.match(app,/const CompanyAccount=lazy/);assert.match(app,/<Suspense fallback=\{<RouteSkeleton\/>\}/);
 assert.match(portal,/const LokerWorkspace=lazy/);assert.match(media,/zoomed&&<img/);assert.match(media,/onClose=\{\(\)=>setZoomed\(false\)\}/);
});
test('V15 mobile rules scoped to public and Catalyst layouts; consent boot order retained',()=>{
 const css=read('styles/HaloFinalUIV15.css');assert.match(css,/max-width:639px/);assert.match(css,/font-size:16px/);assert.match(css,/min-height:44px/);assert.match(css,/overflow-x:auto/);assert.doesNotMatch(css,/(?:html|body)\s*\{[^}]*overflow\s*:\s*hidden/);
 assert.match(read('main.jsx'),/HaloPublicMarketingV13\.css[\s\S]*HaloFinalUIV15\.css/);
});
