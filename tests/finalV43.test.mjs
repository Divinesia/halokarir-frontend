import test from 'node:test';
import assert from 'node:assert/strict';
import {publicationLedger, shouldFocusPage} from '../src/utils/releaseChecks.mjs';

test('new page receives focus after a push', () => {
  assert.equal(shouldFocusPage('/', '/harga', '', 'PUSH'), true);
});
test('keep focus on initial load, filters, history, anchors and list restoration', () => {
  for (const args of [[null,'/','','PUSH'],['/','/','','PUSH'],['/','/harga','','POP'],
    ['/','/harga','','REPLACE'],['/','/harga','#pricing','PUSH'],['/','/harga','','PUSH',true]]) {
    assert.equal(shouldFocusPage(...args),false);
  }
});
test('accept empty or populated ledgers without mutating extra fields', () => {
  for (const orders of [[], [{id:1,status:'MANUAL_PENDING'}]]) {
    const data = {orders,grants:[],uses:[],openCount:2};
    assert.equal(publicationLedger(data),data);
  }
});
test('missing and malformed transaction lists must trigger recovery', () => {
  for(const bad of [null, {}, {orders:[]}, {orders:[null],grants:[],uses:[]},
    {orders:[],grants:{},uses:[]},{orders:[],grants:[],uses:[false]}]) {
    assert.throws(()=>publicationLedger(bad),/Data transaksi belum lengkap/);
    assert.throws(()=>publicationLedger(bad,true),/Transaction data is incomplete/);
  }
});
