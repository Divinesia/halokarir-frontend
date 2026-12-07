import {mkdir,readFile,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const source=path.join(root,'node_modules','@fontsource-variable','inter');
const dest=path.join(root,'public','fonts');
const version='5.2.6';
const pkg=JSON.parse(await readFile(path.join(source,'package.json'),'utf8'));
if(pkg.version!==version)throw new Error(`Expected Inter ${version}; run npm install.`);
await mkdir(dest,{recursive:true});
for(const subset of ['latin','latin-ext'])for(const style of ['normal','italic']){
 const file=`inter-${subset}-wght-${style}.woff2`;
 const from=path.join(source,'files',file);
 const data=await readFile(from);
 if(data.subarray(0,4).toString()!=='wOF2')throw new Error(`Invalid WOFF2: ${file}`);
 await copyFile(from,path.join(dest,`inter-${version}-${subset}-${style}.woff2`));
}
let license;
for(const name of ['LICENSE','LICENSE.txt','OFL.txt']){try{await readFile(path.join(source,name));license=name;break;}catch(e){if(e.code!=='ENOENT')throw e;}}
if(!license)throw new Error('Inter license not found; reinstall the official Fontsource package.');
await copyFile(path.join(source,license),path.join(dest,`inter-${version}-LICENSE.txt`));
console.log('[HaloKarir] Inter variable fonts ready in public/fonts.');
