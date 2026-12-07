import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const code=readFileSync(new URL('../src/pages/Admin.jsx',import.meta.url),'utf8');
test('central email log query and metadata use existing admin endpoint',()=>{assert.match(code,/siteCode:emailLogSite\|\|undefined,emailCategory:emailLogCategory\|\|undefined/);assert.match(code,/selectedEmailLog\.senderDomain/);assert.match(code,/selectedEmailLog\.templateKey/);assert.match(code,/selectedEmailLog\.userId/);assert.match(code,/adminAccess\?\.isSuperAdmin && <select aria-label="Portal"/);});
