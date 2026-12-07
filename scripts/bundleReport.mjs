import {gzipSync} from 'node:zlib';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

// Known public route modules. Only count the JS static closure of the entry
// and the matched route chunk(s), never later dynamic requests or CSS/assets.
const publicModules={
 home:'LokerHome',jobs:'LokerPublicJobs',jobDetail:'LokerPublicJobDetail',
 articles:'LokerPublicArticles',articleDetail:'LokerPublicArticleDetail',
 cv:'LokerPublicCv',contact:'LokerPublicSupport',faq:'LokerPublicSupport',
 legal:'LokerPublicLegal',pricing:'LokerDiscovery',facet:'LokerDiscovery',
};
const normalizedId=id=>String(id||'').replace(/\\/g,'/').split('?')[0];
// Rollup/Rolldown output imports are already resolved chunk filenames.
export function summarizeBundle(bundle){
 const chunks=Object.values(bundle).filter(x=>x.type==='chunk');
 const byName=new Map(chunks.map(c=>[c.fileName,c]));
 const sizes=new Map(chunks.map(c=>[c.fileName,{file:c.fileName,bytes:Buffer.byteLength(c.code),gzipBytes:gzipSync(c.code).length}]));
 const size=c=>sizes.get(c.fileName);
 function closure(names){const visited=new Set();function visit(name){if(visited.has(name)||!byName.has(name))return;visited.add(name);for(const dep of byName.get(name).imports||[])visit(dep);}names.forEach(visit);return visited;}
 const totals=files=>({bytes:files.reduce((n,v)=>n+v.bytes,0),gzipBytes:files.reduce((n,v)=>n+v.gzipBytes,0)});
 const entries=chunks.filter(c=>c.isEntry).map(c=>{
  const visited=closure([c.fileName]);
  const initial=[...visited].map(name=>size(byName.get(name))).sort((a,b)=>b.bytes-a.bytes);
  const publicRoutes=Object.entries(publicModules).map(([route,mod])=>{
   const suffix='/src/pages/'+mod+'.jsx';
   const targets=chunks.filter(chunk=>[chunk.facadeModuleId,...Object.keys(chunk.modules||{})].some(id=>normalizedId(id).endsWith(suffix)));
   if(!targets.length)return {route,available:false};
   const names=closure([c.fileName,...targets.map(t=>t.fileName)]),files=[...names].map(n=>sizes.get(n));
   const extra=files.filter(f=>!visited.has(f.file)),sum=totals(files);
   return {route,available:true,initialBytes:sum.bytes,initialGzipBytes:sum.gzipBytes,additionalBytes:totals(extra).bytes,files:files.map(f=>f.file)};
  });
  return {entry:c.fileName,publicRoutes,initial,initialBytes:initial.reduce((n,v)=>n+v.bytes,0),initialGzipBytes:initial.reduce((n,v)=>n+v.gzipBytes,0),deferred:chunks.filter(v=>!visited.has(v.fileName)).map(size).sort((a,b)=>b.bytes-a.bytes)};
 });
 return {entries,chunks:chunks.map(size).sort((a,b)=>b.bytes-a.bytes)};
}
export function bundleReportPlugin(){return {name:'halo-bundle-report',apply:'build',async writeBundle(_options,bundle){
 const report=summarizeBundle(bundle),dir=resolve('build-report');await mkdir(dir,{recursive:true});await writeFile(resolve(dir,'main-bundle.json'),JSON.stringify(report,null,2)+'\n');
 for(const entry of report.entries)console.log(`[HaloKarir] Initial JS ${entry.entry}: ${(entry.initialBytes/1024).toFixed(2)} KiB, gzip ${(entry.initialGzipBytes/1024).toFixed(2)} KiB (${entry.initial.length} static chunks)`);
 console.log('[HaloKarir] Report: build-report/main-bundle.json (local only, outside dist).');
}};}
