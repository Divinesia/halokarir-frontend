import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {publicPageKey,createPublicPageLoader,preparePublicPage} from '../src/utils/publicPageRoutes.mjs';
import {summarizeBundle} from '../scripts/bundleReport.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('public route resolver handles localized paths, facets, old and dated article URLs',()=>{
 for(const [path,key] of [['/lowongan-kerja','jobs'],['/lowongan-kerja/staff','jobDetail'],['/lowongan-kerja/kategori/it','facet'],['/artikel','articles'],['/artikel/old-slug','articleDetail'],['/news/2026/12/7/slug.html','articleDetail'],['/cv-builder','cv'],['/kontak','contact'],['/faq','faq'],['/privacy','legal'],['/cookies','legal'],['/terms','legal'],['/harga','pricing']]){
  assert.equal(publicPageKey(path),key,path);assert.equal(publicPageKey('/en'+path+'/'),key,path);
 }
 assert.equal(publicPageKey('/artikel','?b=2026&c=12&d=7&e=slug'),'articleDetail');
 assert.equal(publicPageKey('/en/artikel','?b=2026&c=2&d=30&e=slug'),'articles');
 for(const path of ['/','/en','/admin','/dashboard/dokumen','/login','/account','/api/loker/jobs','/unknown'])assert.equal(publicPageKey(path),null,path);
});
test('preload and lazy route share one promise and preserve loaded component',async()=>{
 let calls=0;const Component=()=>null;const loader=createPublicPageLoader(async()=>{calls++;return Component});
 assert.equal(loader.current(),undefined);const promise=loader.load();assert.equal(loader.load(),promise);await preparePublicPage(loader);assert.equal(loader.current(),Component);assert.equal((await promise).default,Component);assert.equal(calls,1);
});
test('failed module is handled by React error boundary after preload, not swallowed as valid',async()=>{
 let calls=0;const loader=createPublicPageLoader(()=>{calls++;throw new Error('chunk failure')});await preparePublicPage(loader);await assert.rejects(loader.load(),/chunk failure/);assert.equal(loader.current(),undefined);assert.equal(calls,1);
 const invalid=createPublicPageLoader(()=>undefined);await preparePublicPage(invalid);await assert.rejects(invalid.load(),/Invalid public page module/);
});
test('bounded initial preload cannot wait indefinitely and later resolution still works',async()=>{
 let release;const loader=createPublicPageLoader(()=>new Promise(r=>{release=r}));await preparePublicPage(loader,5);assert.equal(loader.current(),undefined);const Page=()=>null;release(Page);await loader.load();assert.equal(loader.current(),Page);await preparePublicPage(undefined);
});
test('main static graph excludes heavy route source modules; shared hooks are not a barrel of pages',()=>{
 const visited=new Set(),external=new Set();function visit(p){if(visited.has(p))return;visited.add(p);const s=readFileSync(p,'utf8');for(const m of s.matchAll(/^\s*(?:import\s+(?:[^\n;]*?\s+from\s+)?|export\s+[^\n;]*?\s+from\s+)['"]([^'"]+)['"]/gm)){const id=m[1];if(!id.startsWith('.')){external.add(id);continue;}if(/\.css$/.test(id))continue;const abs=resolve(dirname(p),id),found=[abs,...['.jsx','.js','.mjs','.ts','.tsx'].map(e=>abs+e)].find(v=>existsSync(v));if(found)visit(found);}}
 visit(resolve('src/main.jsx'));const files=[...visited].map(v=>v.replace(/\\/g,'/'));assert.ok(files.some(p=>p.endsWith('/LokerHome.jsx')));assert.ok(files.some(p=>p.endsWith('/LokerPortal.jsx')));
 for(const name of ['LokerPublicJobs','LokerPublicJobDetail','LokerPublicArticles','LokerPublicArticleDetail','LokerEditorialCards','LokerPublicCv','LokerPublicSupport','LokerPublicLegal','LokerDiscovery','LokerRichTextEditor','Register'])assert.ok(!files.some(p=>p.endsWith('/'+name+'.jsx')),name);
 assert.ok(!external.has('libphonenumber-js/max'));assert.ok(!external.has('dompurify'));assert.ok(!external.has('@tiptap/react'));
});
test('direct server HTML is retained during bounded route import; route guards and SEO owner stay intact',()=>{
 const main=read('src/main.jsx'),routes=read('src/components/LokerPublicRoutes.jsx'),app=read('src/App.jsx');assert.match(main,/if\(initialPageBootstrap && root\?\.querySelector\(':scope > \.halo-initial-page'\)\)/);assert.match(main,/prepareInitialPublicRoute\(window.location\)\.then\(mount,mount\)/);assert.match(routes,/articleRequest\(pathname,search\)\?<ArticleDetail\/>:<EditorialList\/>/);assert.match(routes,/useState\(\(\)=>loader.current\(\)\|\|Deferred\)/);assert.match(app,/<HaloUniversalPublicGate><Routes>/);assert.match(app,/<AppErrorBoundary>/);assert.match(read('src/pages/LokerPortal.jsx'),/<LokerPublicSeo\/>/);
});
test('route report includes entry and matched route static imports once, not secondary lazy chunks',()=>{
 const ch=(fileName,code,imports=[],modules={},isEntry=false)=>({type:'chunk',fileName,code,imports,modules,isEntry});const report=summarizeBundle({main:ch('main.js','aaa',['shared.js'],{'C:\\src\\pages\\LokerHome.jsx':{}},true),shared:ch('shared.js','bb'),job:ch('jobs.js','cccc',['shared.js','filters.js'],{'/project/src/pages/LokerPublicJobs.jsx':{}}),filters:ch('filters.js','dd'),other:ch('other.js','eeeeeeee')});const entry=report.entries[0];const home=entry.publicRoutes.find(r=>r.route==='home'),jobs=entry.publicRoutes.find(r=>r.route==='jobs');assert.equal(entry.initialBytes,5);assert.equal(home.initialBytes,5);assert.equal(jobs.initialBytes,11);assert.equal(jobs.additionalBytes,6);assert.equal(jobs.files.length,4);assert.ok(!jobs.files.includes('other.js'));assert.equal(entry.publicRoutes.find(r=>r.route==='cv').available,false);
});
