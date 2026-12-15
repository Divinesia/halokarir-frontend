'use strict';
// Local integrity checks only. Hashes are not digital signatures or a security certification.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const RELEASE='V50',SOURCE='V16-SOURCE-MANIFEST.json',BUILD='halo-release.json';
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const digest=f=>sha(fs.readFileSync(f));
function safeFile(root,rel){
 if(typeof rel!=='string'||!rel||rel.includes('\\')||rel.includes(':')||rel.split('/').some(x=>!x||x==='.'||x==='..'))throw Error('Invalid relative path');
 const file=path.join(root,...rel.split('/')),base=fs.realpathSync(root);
 if(fs.realpathSync(file)!==path.join(base,...rel.split('/'))||!fs.statSync(file).isFile())throw Error('Invalid file');
 return file;
}
function verifyMap(root,files){const errors=[];if(!files||typeof files!=='object'||Array.isArray(files)||!Object.keys(files).length)return ['Manifest file map kosong/tidak valid.'];for(const [rel,hash] of Object.entries(files)){try{if(!/^[a-f0-9]{64}$/.test(hash)||digest(safeFile(root,rel))!==hash)errors.push('Hash berbeda: '+rel);}catch{errors.push('File hilang/tidak valid: '+rel);}}return errors;}
function verifySource(root,component){try{const m=JSON.parse(fs.readFileSync(safeFile(root,SOURCE),'utf8'));if(m.release!==RELEASE||m.component!==component)return ['Manifest source bukan '+RELEASE+' '+component+'.'];return verifyMap(root,m.files);}catch{return ['Manifest source tidak tersedia/tidak valid.'];}}
function walk(root,dir=''){const out=[];for(const e of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){const rel=dir?dir+'/'+e.name:e.name;if(e.isSymbolicLink())throw Error('Symlink tidak diizinkan: '+rel);if(e.isDirectory())out.push(...walk(root,rel));else if(e.isFile()){if(rel!==BUILD){if(/(?:^|\/)\.(?!htaccess$)/.test(rel)||/\.(?:pem|key|sql|log|zip)$/i.test(rel))throw Error('File tidak layak untuk dist: '+rel);out.push(rel);}}else throw Error('Jenis file tidak valid: '+rel);}return out.sort();}
function writeBuild(root,sourceHash){if(!/^[a-f0-9]{64}$/.test(sourceHash))throw Error('Source hash invalid');const files=Object.fromEntries(walk(root).map(rel=>[rel,digest(safeFile(root,rel))]));if(!Object.keys(files).length)throw Error('Dist kosong');const m={release:RELEASE,sourceSha256:sourceHash,files};fs.writeFileSync(path.join(root,BUILD),JSON.stringify(m,null,2)+'\n',{flag:'wx'});return m;}
function verifyBuild(root,expectedHash){try{const m=JSON.parse(fs.readFileSync(safeFile(root,BUILD),'utf8'));if(m.release!==RELEASE||!/^[a-f0-9]{64}$/.test(m.sourceSha256)||m.sourceSha256!==expectedHash)return ['Manifest build bukan pasangan FE '+RELEASE+'.'];const errors=verifyMap(root,m.files);for(const rel of walk(root))if(!Object.hasOwn(m.files||{},rel))errors.push('File build tidak tercatat: '+rel);return errors;}catch{return ['Manifest build hilang/tidak valid atau dist mengandung file terlarang.'];}}
function expectedFrontend(root){const m=JSON.parse(fs.readFileSync(safeFile(root,'release-v50.json'),'utf8'));if(m.release!==RELEASE||!/^[a-f0-9]{64}$/.test(m.frontendSourceSha256))throw Error('Metadata release tidak valid');return m.frontendSourceSha256;}
module.exports={RELEASE,SOURCE,BUILD,digest,safeFile,verifySource,writeBuild,verifyBuild,expectedFrontend};
