import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const css=read('src/styles/HaloUltraCleanV191410.css');
test('clean content stylesheet loads once at main entry and scopes only public/admin/workspace content',()=>{
 const entry=read('src/main.jsx');assert.equal(entry.split('HaloUltraCleanV191410.css').length,2);
 assert.match(read('src/components/LokerWorkspace.jsx'),/lb-workspace-content lb-admin-embedded hk-cat-content hk-clean-content/);
 assert.match(read('src/pages/Admin.jsx'),/hk-cat-content hk-clean-content flex-1 overflow-y-auto/);
 assert.match(read('src/pages/LokerPortal.jsx'),/lb-wrap lb-main lb-public-main hk-clean-content/);
 assert.doesNotMatch(css,/\.hk-cat-sidebar-(?:head|body|footer)|\.hk-desktop-nav|\.hk-header-row|\.lb-workspace-sidebar/);
});
test('layout responds to available space, contains tables locally and retains specialist editor geometry',()=>{
 assert.match(css,/container:hk-clean-content \/ inline-size/);
 assert.match(css,/@container hk-clean-content \(max-width: 660px\)/);
 assert.match(css,/@container hk-clean-content \(min-width: 860px\)/);
 assert.match(css,/\.hk-clean-content :is\(\.lb-table-wrap,\.pm-admin-table-scroll\)[^{]*\{[^}]*overflow-x:auto/);
 assert.match(css,/\.hk-letter-shell \*, \.hk-job-form \*/);
 assert.match(css,/\.lb-form-dialog:not\(:where\(\.hk-letter-drawer-overlay \*\)\)/);
 assert.doesNotMatch(css,/(?:^|\n)\s*(?:body|html)\s*\{|overflow-x:\s*hidden/);
});
test('shared UI uses theme tokens and safe form controls; keeps payment and SEO wiring untouched',()=>{
 assert.match(css,/var\(--lb-surface\)/);assert.match(css,/var\(--lb-line\)/);
 assert.match(css,/--hk-clean-touch:var\(--hk-control\)/);assert.match(read('src/styles/HaloFoundation.css'),/--hk-control:\s*44px/);assert.match(css,/\[type=checkbox\],\[type=radio\],\[type=file\],\[type=range\],\[type=color\],\[type=hidden\]/);
 assert.match(css,/\.hk-checkout-summary\{position:sticky;top:84px;/);
 assert.match(read('src/pages/LokerPortal.jsx'),/<LokerPublicSeo\/>/);
 assert.match(read('src/pages/LokerPortal.jsx'),/noindex,nofollow/);
 assert.match(read('src/pages/Admin.jsx'),/const inputClass = 'hk-clean-admin-input '/);
});
