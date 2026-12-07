import test from 'node:test';
import assert from 'node:assert/strict';
import {makePublicRead,catalogKey} from '../src/utils/publicReadDedup.mjs';
test('public allowlist excludes pricing, detail, private and auth routes',()=>{
 assert.equal(catalogKey('/loker/jobs?limit=6&regular=1'),catalogKey('/loker/jobs?regular=1&limit=6'));assert.equal(catalogKey('/loker/master/regencies?provinceCode=33'),'/loker/master/regencies?provinceCode=33');for(const p of ['/loker/jobs/a','/loker/publication/me','/loker/pricing','/loker/mine','/auth/me','https://other.example/loker/jobs'])assert.equal(catalogKey(p),null);
});
test('identical in-flight reads coalesce; settled responses never cached and sessions separate',async()=>{
 let calls=0;const read=makePublicRead(async()=>++calls);const p=read('/loker/discovery'),q=read('/loker/discovery');assert.deepEqual(await Promise.all([p,q]),[1,1]);assert.equal(await read('/loker/discovery'),2);assert.deepEqual(await Promise.all([read('/loker/discovery',{partition:'a'}),read('/loker/discovery',{partition:'b'})]),[3,4]);assert.deepEqual(await Promise.all([read('/loker/pricing'),read('/loker/pricing')]),[5,6]);
});
test('abort one consumer leaves other consumer alive; abort all cancels underlying request',async()=>{
 let underlying,resolve,calls=0;const read=makePublicRead((_,{signal})=>{calls++;underlying=signal;return new Promise((r,j)=>{resolve=r;signal.addEventListener('abort',()=>j(Error('aborted')),{once:true});});});const a=new AbortController(),b=new AbortController();const p=read('/loker/discovery',{signal:a.signal}),q=read('/loker/discovery',{signal:b.signal});await Promise.resolve();a.abort();await assert.rejects(p,{code:'ERR_CANCELED'});assert.equal(underlying.aborted,false);resolve('ok');assert.equal(await q,'ok');assert.equal(calls,1);const c=new AbortController();const r=read('/loker/discovery',{signal:c.signal});await Promise.resolve();c.abort();await assert.rejects(r,{code:'ERR_CANCELED'});await Promise.resolve();assert.equal(underlying.aborted,true);
});
test('failed shared request can be retried',async()=>{let n=0;const read=makePublicRead(async()=>{if(++n===1)throw Error('network');return n});await assert.rejects(read('/loker/discovery'));assert.equal(await read('/loker/discovery'),2);});
