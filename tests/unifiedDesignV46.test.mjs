import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {brandActionPalette,palette} from '../src/utils/haloBranding.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const contrast=hex=>{const lin=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return 1.05/(.05+.2126*lin[0]+.7152*lin[1]+.0722*lin[2]);};
test('brand action and hover maintain white-text contrast without changing actual portal branding',()=>{
 const configured={primaryColor:'#fff100',accentColor:'#00ddee'};assert.deepEqual(palette(configured),{primary:'#fff100',accent:'#00ddee'});
 for(const color of ['#ffffff','#fff100','#00ffff','#ff0000','#08c9ca','#000000','#11116b','#08076d','bad',null]){
  const {action,hover}=brandActionPalette(color);assert.match(action,/^#[\da-f]{6}$/);assert(contrast(action)>=4.8-1e-9,color);assert(contrast(hover)>=contrast(action),color);
 }
 assert.equal(brandActionPalette('#11116b').action,'#11116b');
});
test('theme runtime sets and cleans readable controls, not raw logo or SEO theme color',()=>{
 const s=read('src/components/HaloBrandRuntime.jsx');assert.match(s,/brandActionPalette\(primary\)/);for(const token of ['--halo-action','--halo-action-hover']){assert(s.includes(`setProperty('${token}'`));assert.equal(s.split(`removeProperty('${token}')`).length,3);}
 assert.match(s,/setAttribute\('content',primary\)/);
});
test('shared design tokens own application geometry; auth no longer redefined by public or workspace styles',()=>{
 const css=read('src/styles/HaloFoundation.css');assert.match(css,/--hk-control:\s*44px/);assert.match(css,/--hk-control-large:\s*48px/);assert.match(css,/--hk-card:\s*12px/);assert.match(css,/--hk-dialog-radius:\s*16px/);
 for(const file of ['HaloUltraCleanV191410.css','PublicExperience.css'])assert.doesNotMatch(read('src/styles/'+file),/\.lb-auth-card[^{}]*\{[^}]*border-radius/);
 const auth=read('src/styles/LokerAuth.css');assert.match(auth,/--auth-primary:var\(--lb-action/);assert.match(auth,/min-height:var\(--hk-control-large\)/);
});
test('pagination uses one mobile grid, one desktop layout and accessible numbered links',()=>{
 const css=read('src/styles/HaloPagination.css'),jsx=read('src/components/Pagination.jsx');assert.equal((css.match(/@media\(min-width:/g)||[]).length,1);assert.match(css,/grid-template-columns:44px minmax\(0,1fr\) 44px/);assert.match(css,/\.hk-page-numbers\{display:flex/);assert.match(jsx,/aria-current="page"/);assert.match(jsx,/onChange\?\.\(n\)/);
});
test('danger action excludes brand override and restore is not styled as destructive',()=>{
 const css=read('src/styles/LokerNavyActions.css');assert.match(css,/\.lb-button:not\(\.lb-outline,\.hk-cat-danger,\.lb-danger-action\)/);assert.match(read('src/styles/HaloCatalystUI.css'),/\.hk-cat-danger\{background:var\(--hk-danger-bg\)/);assert.match(read('src/components/LokerJobModerationDialog.jsx'),/restoring\?"lb-button":"lb-button hk-cat-danger"/);
});
test('body dialog keeps labelled description and V45 distribution still uses backend contract',()=>{
 const modal=read('src/components/LokerFormDialog.jsx');assert.match(modal,/aria-describedby=\{description\?/);assert.match(modal,/id=\{`\$\{id\}-description`\}/);assert.match(modal,/useModalA11y/);
 const dist=read('src/components/JobDistributionDialog.jsx');assert.match(dist,/api\.put\('\/admin\/network\/distribution\/'\+job.id,\{siteIds:selected\}\)/);assert.match(dist,/job.selectedSites/);
});
