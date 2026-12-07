import test from 'node:test';import assert from 'node:assert/strict';import {safeReturn,base64url} from '../src/utils/haloSso.mjs';
test('SSO local return path only',()=>{assert.equal(safeReturn('/dashboard/lowongan'),' /dashboard/lowongan'.trim());for(const s of ['https://evil.test','//evil.test','/\\evil.test','/auth/sso/callback','/login','/\nevil'])assert.equal(safeReturn(s),'/dashboard');});
test('PKCE base64url encoding',()=>{assert.equal(base64url(new Uint8Array([255,254,253])),'__79');});
