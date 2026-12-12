'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'V16-SOURCE-MANIFEST.json'),'utf8'));
let mismatches=0;
for(const [relative,expected] of Object.entries(manifest.files)){
 const filename=path.resolve(root,relative);
 if(!filename.startsWith(root+path.sep))throw Error('Invalid manifest path');
 try{const actual=crypto.createHash('sha256').update(fs.readFileSync(filename)).digest('hex');if(actual!==expected){console.log('CHANGED:',relative);mismatches++;}}catch{console.log('MISSING:',relative);mismatches++;}
}
console.log(`${manifest.release} ${manifest.component}: ${Object.keys(manifest.files).length} files checked; ${mismatches} different or missing.`);
console.log('Read-only verification; extra files, runtime config, dependencies, database and build are not checked.');
process.exitCode=mismatches?1:0;
