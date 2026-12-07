import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const lock=JSON.parse(readFileSync(new URL('../package-lock.json',import.meta.url),'utf8'));
const ck=Object.keys(lock.packages||{}).filter(k=>/(?:^|\/)node_modules\/(?:@ckeditor\/|ckeditor5(?:\/|$))/.test(k));
if(ck.length)throw Error(`Lockfile still contains ${ck.length} CKEditor entries. Regenerate with npm install --package-lock-only --ignore-scripts.`);
for(const [name,version] of Object.entries(manifest.dependencies).filter(([k])=>k.startsWith('@tiptap/'))){if(lock.packages?.[`node_modules/${name}`]?.version!==version)throw Error(`Missing or mismatched ${name}@${version}`);}
console.log('OK: CKEditor removed; direct Tiptap versions match package.json. Run npm audit separately.');
