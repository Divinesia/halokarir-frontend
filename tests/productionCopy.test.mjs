import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../src/',import.meta.url));
const forbidden=/\b(?:tahap\s+\d|stage\s+\d|portal pilot|pilot portal|pilot terbatas|limited pilot|dikembangkan secara bertahap|being developed|draf untuk pengembangan|draft for development|uji sandbox di development|test sandbox in development|jalankan backfill)\b/i;
function files(dir){return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(join(dir,e.name)):[join(dir,e.name)]);}
test('UI copy has no development roadmap phrases in active JSX',()=>{
 for(const f of files(root).filter(f=>f.endsWith('.jsx')))assert.doesNotMatch(readFileSync(f,'utf8'),forbidden,f);
});
