import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {groupCheckoutMethods,resolveCheckoutMethod} from '../src/utils/checkoutMethods.mjs';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
const categories=[{id:'va',methods:['bca_va','permata_va']},{id:'wallet',methods:['other_qris','gopay']},{id:'manual',methods:['manual_transfer']}];
const other={id:'other'};
const option=(method,type='MIDTRANS')=>({method,type,label:method});
test('checkout groups only enabled backend channels, preserving exact method and type; unknown active methods retained',()=>{
 const manual=option('manual_transfer','MANUAL'),permata=option('permata_va'),qris=option('other_qris'),unknown=option('new_channel');
 const groups=groupCheckoutMethods([manual,unknown,permata,qris,permata],categories,other);
 assert.deepEqual(groups.map(g=>g.category.id),['va','wallet','manual','other']);
 assert.deepEqual(groups.flatMap(g=>g.options),[permata,qris,manual,unknown]);
 assert.equal(groups[2].options[0],manual);
 assert.deepEqual(groupCheckoutMethods([],categories,other),[]);
 assert.deepEqual(groupCheckoutMethods(null,categories,other),[]);
});
test('multiple payment methods require explicit choice; one method may be auto selected; invalid selection cleared',()=>{
 const manual=option('manual_transfer','MANUAL'),permata=option('permata_va');
 assert.equal(resolveCheckoutMethod('',[manual,permata]),'');
 assert.equal(resolveCheckoutMethod('permata_va',[manual,permata]),'permata_va');
 assert.equal(resolveCheckoutMethod('unknown',[manual,permata]),'');
 assert.equal(resolveCheckoutMethod('',[manual]),'manual_transfer');
 assert.equal(resolveCheckoutMethod('permata_va',[]),'');
});
test('actual checkout uses native radio cards inside body portal, not a select',()=>{
 const p=read('pages/LokerPublication.jsx'),dialog=read('components/LokerFormDialog.jsx'),cards=read('components/CheckoutPaymentMethods.jsx');
 const checkout=p.slice(p.indexOf('<LokerFormDialog wide presentation="checkout"'),p.indexOf('</LokerFormDialog>',p.indexOf('<LokerFormDialog wide presentation="checkout"')));
 assert.match(checkout,/<CheckoutPaymentMethods options=\{options\} value=\{method\}/);
 assert.doesNotMatch(checkout,/<select/);
 assert.match(cards,/<fieldset[^>]+disabled=\{disabled\}/);
 assert.match(cards,/<input type="radio" name=\{id\+'-method'\} value=\{o.method\} checked=\{value===o.method\}/);
 assert.match(cards,/onChange\(o.method\)/);
 assert.match(checkout,/setMethod\(v\);setQuote\(null\);setNotice\(''\)/);
 assert.match(dialog,/presentation==='checkout'\?' hk-checkout-dialog'/);
 assert.match(dialog,/document.body/);
});
test('open order warning provides Purchases action and does not enable another payment; amount never invented',()=>{
 const p=read('pages/LokerPublication.jsx');
 assert.match(p,/disabled=\{busy\|\|!!openOrder\}/);
 assert.match(p,/openOrder\?<div className="hk-checkout-blocked"/);
 assert.match(p,/\{openOrder.id\}/);
 assert.match(p,/Link to="\/dashboard\/pembelian" className="lb-button lb-outline"/);
 assert.match(p,/\{!openOrder&&<button type="button" className="lb-button" disabled=\{busy\|\|!payment/);
 assert.match(p,/quote&&payment\?money\(quote.amount\):'—'/);
 assert.match(p,/expectedAmount:q.amount,expectedEnvironment:q.environment/);
 assert.match(p,/useEffect\(\(\)=>\{setQuote\(null\)\},\[method\]\)/);
});
test('portal-specific checkout and other body dialog styles follow their own width and shared theme',()=>{
 const css=read('styles/HaloCheckoutV191412.css'),shared=read('styles/HaloUltraCleanV191410.css');
 assert.match(css,/\.lb-form-dialog\.hk-checkout-dialog \.lb-form-dialog-body\{container:hk-checkout-body \/ inline-size/);
 assert.match(css,/@container hk-checkout-body \(min-width:720px\)/);
 assert.match(css,/\.hk-payment-option\.is-selected/);
 assert.match(css,/\.hk-payment-option:focus-within/);
 assert.match(css,/var\(--lb-surface\)/);
 assert.match(shared,/container:hk-clean-dialog \/ inline-size/);
 assert.match(shared,/@container hk-clean-dialog \(max-width:480px\)/);
 assert.match(shared,/\.lb-faq-modal \.lb-faq-modal-body/);
 assert.match(shared,/\.lb-editor-dialog \.lb-editor-dialog-body/);
});
test('legacy admin category and role dialogs have explicit clean scope and keep existing action handlers',()=>{
 const admin=read('pages/Admin.jsx'),shared=read('styles/HaloUltraCleanV191410.css');
 for(const id of ['admin-email-log-title','admin-blog-category-title','admin-role-title'])assert.ok(admin.includes(`aria-labelledby="${id}" className={\`hk-clean-admin-dialog `));
 assert.match(admin,/onClick=\{handleSaveBlogCategory\}/);
 assert.match(admin,/onClick=\{saveAdminRole\}/);
 assert.match(admin,/hk-clean-permission-grid/);
 assert.match(shared,/@container hk-clean-admin-dialog \(max-width:550px\)/);
});
