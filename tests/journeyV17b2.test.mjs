import test from 'node:test';import a from 'node:assert/strict';import fs from 'node:fs';
const read=p=>fs.readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
test('instant option is explicit opt-in and describes batch and budget limitations',()=>{const s=read('components/JobSeekerV17.jsx');a.match(s,/frequency:'OFF'/);a.match(s,/value="INSTANT"/);a.match(s,/instantAlertsEnabled/);a.match(s,/diproses setiap 15 menit/);a.match(s,/antrean dan batas pengiriman/);});
test('system health reports limits and queue aggregate without claiming provider quota',()=>{const s=read('components/HaloSystemHealthV16.jsx');a.match(s,/snapshot\?\.jobAlerts\?\.data/);a.match(s,/j\.ledger\.monthly/);a.match(s,/j\.ledger\.blockedUser/);a.match(s,/bukan jumlah email diterima atau sisa kuota Resend/);});
