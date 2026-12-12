import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {galleryCanInsert} from '../src/utils/galleryAssetUrl.mjs';
const image={id:'/uploads/users/12/a.png',name:'Logo'};
test('quick selection respects picker mode, trash, and valid physical path',()=>{
 for(const mode of ['image','media'])assert.equal(galleryCanInsert(image,mode,false,'image'),true);
 for(const mode of [null,'file','audio'])assert.equal(galleryCanInsert(image,mode,false,'image'),false);
 assert.equal(galleryCanInsert(image,'image',true,'image'),false);
 assert.equal(galleryCanInsert({id:'/private_uploads/logo.png'},'image',false,'image'),false);
 assert.equal(galleryCanInsert({id:'/uploads/users/12/a.mp3'},'audio',false,'audio'),true);
});
test('double click passes actual clicked asset to the shared insertion handler; single click only selects',()=>{
 const s=readFileSync(new URL('../src/components/AdminGalleryPicker.jsx',import.meta.url),'utf8');
 assert.match(s,/onDoubleClick=\{\(\)=>\{if\(k==='image'\)pick\(a,selected===a.id\?label:''\);\}\}/);
 assert.match(s,/onClick=\{\(\)=>\{setSelected\(a.id\)/);
 assert.match(s,/busyRef.current\|\|!onSelect\|\|!galleryCanInsert/);
 assert.match(s,/t\('Sisipkan file','Insert file'\),\(\)=>pick\(\)/);
});
