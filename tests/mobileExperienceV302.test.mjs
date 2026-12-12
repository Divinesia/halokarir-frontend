import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {tabWrapTarget,dialogTabStops,isVisibleFocusTarget} from '../src/utils/modalFocus.mjs';
import {tablePageSummary} from '../src/utils/tablePageSummary.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('modal tab wraps when focus is outside, container focused or controls disappear',()=>{
 const a={},b={},dialog={};assert.equal(tabWrapTarget([a,b],{},false,dialog),a);assert.equal(tabWrapTarget([a,b],dialog,true,dialog),b);assert.equal(tabWrapTarget([a,b],a,true,dialog),b);assert.equal(tabWrapTarget([a,b],b,false,dialog),a);assert.equal(tabWrapTarget([a,b],a,false,dialog),null);assert.equal(tabWrapTarget([],null,false,dialog),dialog);
});
test('modal stops skip invisible, inert, disabled, negative tabindex and unselected radio',()=>{
 const form={},tree={},make=(props={})=>({isConnected:true,focus(){},matches(sel){return sel===':disabled'?this.disabled:sel==='input[type="radio"]'?this.radio:false},closest(){return this.inert?{}:null},getClientRects(){return this.hidden?[]:[{}]},ownerDocument:{defaultView:{getComputedStyle:n=>({visibility:n.visibility||'visible'})}},getRootNode:()=>tree,tabIndex:0,form,...props});
 const a=make(),disabled=make({disabled:true}),hidden=make({hidden:true}),inert=make({inert:true}),negative=make({tabIndex:-1}),cssHidden=make({visibility:'hidden'}),r1=make({radio:true,name:'group'}),r2=make({radio:true,name:'group',checked:true}),positive=make({tabIndex:1});
 assert.equal(isVisibleFocusTarget(inert),false);assert.deepEqual(dialogTabStops({querySelectorAll:()=>[a,disabled,hidden,inert,negative,cssHidden,r1,r2,positive]}),[positive,a,r2]);
});
test('table range is bounded when totals shrink and invalid numbers do not leak to UI',()=>{
 assert.deepEqual(tablePageSummary(4,21,20),{page:2,pages:2,total:21,outOfRange:true,from:21,to:21});assert.deepEqual(tablePageSummary(1,0,20),{page:1,pages:1,total:0,outOfRange:false,from:0,to:0});assert.deepEqual(tablePageSummary(Infinity,NaN,Infinity),{page:1,pages:1,total:0,outOfRange:false,from:0,to:0});
});
test('workspace and administrator skip navigation targets are focusable and drawer closes on route changes',()=>{
 for(const [file,id] of [['src/components/LokerWorkspace.jsx','hk-workspace-content'],['src/pages/Admin.jsx','hk-admin-content']]){const s=read(file);assert.ok(s.includes(`targetId="${id}"`));assert.ok(s.includes(`id="${id}" tabIndex={-1}`));}
 const drawer=read('src/components/CatalystWorkspace.jsx');assert.match(drawer,/previousKey\.current!==key/);assert.match(drawer,/target\?\.focus/);
});
test('responsive polish is loaded and includes scoped keyboard table focus and narrow mobile header',()=>{
 assert.match(read('src/main.jsx'),/HaloMobileExperience\.css/);const css=read('src/styles/HaloMobileExperience.css');assert.match(css,/max-width:380px/);assert.match(css,/safe-area-inset-bottom/);assert.match(css,/\[tabindex="0"\]:focus-visible/);assert.match(read('src/components/HaloNotificationCenterV17b.jsx'),/aria-haspopup="dialog" aria-expanded=\{open\}/);
});
