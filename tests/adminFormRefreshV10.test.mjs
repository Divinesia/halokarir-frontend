import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const src=readFileSync(new URL('../src/pages/Admin.jsx',import.meta.url),'utf8');
const body=src.slice(src.indexOf('  const fetchData = useCallback(async () => {'),src.indexOf('  const openEmailLogDetail'));
const dependencyExpression=body.match(/\}, (\[adminUserId,[^\n]+\])\);/)[1];
const depNames=dependencyExpression.slice(1,-1).split(',').map(s=>s.trim());
const identityBlock=src.slice(src.indexOf('  const adminUserId ='),src.indexOf('  const { theme, lang, toggleTheme'));
const base=Object.fromEntries(depNames.map(name=>[name,undefined]));
const access={isSuperAdmin:true};
const allowed=()=>true;
Object.assign(base,{activeTab:'settings',adminAccess:access,adminAccessLoading:false,canAdmin:allowed,canOpenAdminTab:allowed,serverTablePage:1,serverTablePageSize:20,serverTableSearch:''});
function deps(user,overrides={},children=null){return vm.runInNewContext(`${identityBlock}\n${dependencyExpression}`,{...base,...overrides,user,children});}
function changed(a,b){return a.length!==b.length||a.some((v,i)=>!Object.is(v,b[i]));}
const user={id:'admin-1',role:'ADMIN',email:'admin@example.test'};
test('same admin after token refresh or focus does not invalidate fetchData',()=>{
  const next={...user};assert.notEqual(next,user);assert.equal(changed(deps(user),deps(next)),false);
  assert.equal(changed(deps(user),deps({...user,namaLengkap:'Updated'})),false);
});
test('embedded child reference changes do not invalidate fetchData',()=>{
  assert.equal(changed(deps(user,{},{}),deps(user,{},{})),false);
  assert.equal(changed(deps(user),deps(user,{},{})),true);
});
test('real identity and role changes still invalidate fetchData',()=>{
  assert.equal(changed(deps(user),deps({...user,id:'admin-2'})),true);
  assert.equal(changed(deps(user),deps({...user,role:'FREE'})),true);
  assert.equal(changed(deps(user),deps(null)),true);
});
test('menu, filters, pagination and permissions still invalidate fetchData',()=>{
  for(const overrides of [{activeTab:'users'},{serverTablePage:2},{serverTableSearch:'admin'},{serverTablePageSize:50},{adminAccess:{isSuperAdmin:false}},{canAdmin:()=>false}])assert.equal(changed(deps(user),deps(user,overrides)),true);
});
test('fetch guards and obsolete-response invalidation remain in place',()=>{
  assert.match(body,/if \(isEmbeddedAdmin \|\| adminUserId == null \|\| adminUserRoleValue !== 'ADMIN' \|\| adminAccessLoading \|\| !adminAccess\) return;/);
  assert.match(body,/if \(!canOpenAdminTab\(activeTab\)\) return;/);
  assert.match(body,/return \(\) => \{ fetchDataRevision\.current \+= 1; \};/);
  assert.match(body,/const res = await api.get\('\/admin\/settings'\);\s*if\(requestRevision!==fetchDataRevision.current\)return;/);
  assert.match(body,/finally \{ if \(requestRevision === fetchDataRevision.current\) setIsLoading\(false\); \}/);
});
