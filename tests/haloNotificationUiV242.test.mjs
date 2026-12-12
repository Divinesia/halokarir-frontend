import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {showPushInvitation} from '../src/utils/haloWebPushV21b.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const ready={enabled:true,capable:true,subscribed:false};
test('compact invitation only for eligible, non-subscribed devices with available permission',()=>{
 for(const permission of ['default','granted'])assert.equal(showPushInvitation(ready,{permission,enabled:false}),true);
 for(const s of [null,{}, {waiting:true},{error:true},{unsupported:true},{...ready,enabled:false},{...ready,capable:false},{...ready,subscribed:true}])assert.equal(showPushInvitation(s,{permission:'granted',enabled:false}),false);
 for(const d of [null,{permission:'denied'},{permission:'unsupported'},{permission:'granted',enabled:true}])assert.equal(showPushInvitation(ready,d),false);
});
test('inbox lists notifications before the optional invitation; settings belong to the account tab',()=>{
 const inbox=read('src/components/HaloNotificationCenterV17b.jsx'),push=read('src/components/HaloWebPushV21b.jsx'),account=read('src/pages/LokerAccount.jsx');
 assert(inbox.indexOf('items.map(x=>')<inbox.indexOf('mode="invite"'));
 assert.match(inbox,/hk-inbox-filter/);assert.match(inbox,/aria-pressed=\{onlyUnread\}/);assert.match(inbox,/Tandai semua dibaca/);assert.match(inbox,/mark\(\[x.id\]\)/);
 assert.doesNotMatch(inbox,/enableDeviceNotices|disableDeviceNotices|Kirim tes|Nonaktifkan notifikasi perangkat/);
 const invite=push.slice(push.indexOf("if(mode==='invite')"),push.indexOf('return <section className="hk-pwa-notice-options"'));
 assert.match(invite,/if\(state\?\.subscribed===true\)return null/);assert.doesNotMatch(invite,/run\('disable'\)|run\('test'\)|setJobs|enableDeviceNotices/);
 assert.match(push,/setState\(old=>\(\{\.\.\.old,subscribed:true,local:true/);assert.match(push,/run\('disable'\)/);assert.match(push,/run\('test'\)/);
 assert.match(account,/!user\?\.isDemo\?\[\['notifications'/);assert.match(account,/mode="settings"/);assert.match(account,/user.accountType==='PERSONAL'&&<Notifications/);
});
test('production-facing copy excludes internal rollout, release and worker terminology while retaining availability and limits',()=>{
 for(const p of ['src/pages/LokerAccount.jsx','src/components/HaloUniversalPublicGate.jsx','src/components/HaloPwaV21.jsx','src/components/HaloWebPushV21b.jsx','src/components/JobSeekerV17.jsx','src/pages/HaloGuides.jsx','src/components/AdminPortalDeployment.jsx']){
  const s=read(p);assert.doesNotMatch(s,/migrasi jaringan selesai|network migration is complete|tahap lanjutan|later stages|preview migrasi V19\.7|Preview the V19\.7 migration|service worker yang menunggu|worker baru akan diaktifkan|cron Web Push berjalan|Web Push cron to run|batch 15 menit/);
 }
 assert.match(read('src/components/JobSeekerV17.jsx'),/antrean dan batas pengiriman/);
 assert.match(read('src/pages/HaloGuides.jsx'),/Pengaturan Akun → Notifikasi/);
});
