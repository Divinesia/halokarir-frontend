import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {legacyPublicationDestination} from '../src/utils/lokerPublicationNavigation.mjs';
const read=name=>fs.readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('legacy payment return and bookmarked checkout preserve query and hash',()=>{
 assert.equal(legacyPublicationDestination(''),'/dashboard/pembelian');
 assert.equal(legacyPublicationDestination('?order_id=LB-123&transaction_status=settlement','#publication-history'),'/dashboard/pembelian?order_id=LB-123&transaction_status=settlement#publication-history');
 assert.equal(legacyPublicationDestination('?job=11'),'/dashboard/pasang-lowongan?job=11');
 assert.equal(legacyPublicationDestination('?package=3'),'/dashboard/pasang-lowongan?package=3');
 assert.equal(legacyPublicationDestination('?document=9'),'/dashboard/checkout?document=9');
});
test('admin has distinct protected routes and a fixed list type for each',()=>{
 const app=read('App.jsx'),admin=read('pages/Admin.jsx'),publication=read('pages/LokerPublication.jsx');
 for(const [path,tab] of [['paket','packages'],['promo','promos'],['transaksi','orders']]){
  assert.ok(app.includes(`path="/admin/${path}" element={<AdminRoute>`));
  assert.ok(app.includes(`tab="${tab}"`));
  assert.ok(admin.includes(`path:'/admin/${path}',permission:'${tab==='orders'?'transactions.view':'settings.view'}'`));
 }
 assert.ok(!publication.includes('setTab(k)'));
});
test('separate user checkout and purchase pages keep payment handlers and full invoice archive',()=>{
 const app=read('App.jsx'),workspace=read('components/LokerWorkspace.jsx'),pub=read('pages/LokerPublication.jsx');
 for(const path of ['pasang-lowongan','pembelian','checkout'])assert.ok(app.includes(`path="/dashboard/${path}" element={<ProtectedRoute>`));
 assert.ok(!workspace.includes('Paket, Kuota & Transaksi'));
 assert.ok(pub.includes('<Purchases reloadToken={archiveVersion} en={en} embedded'));
 assert.ok(pub.includes("p.kind==='PACKAGE'||jobId>0"));
 for(const op of ['quote','checkout','use-credit','proof','retry','cancel'])assert.ok(pub.includes('/'+op));
});
test('FAQ drafts remain isolated from table and creation uses create permission',()=>{
 const admin=read('pages/Admin.jsx'),modal=read('components/AdminFaqDialog.jsx');
 assert.ok(admin.includes("setFaqEditing({id:'new'"));assert.ok(!admin.includes('setFaqItems(items=>[...items'));
 assert.ok(admin.includes("faq.__new?'faqs.create':'faqs.update'"));
 assert.ok(admin.includes('<AdminFaqDialog'));
 assert.ok(modal.includes('createPortal(')&&modal.includes('aria-modal="true"'));
});
