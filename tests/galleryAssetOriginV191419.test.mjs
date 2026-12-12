import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {galleryAssetUrl} from '../src/utils/galleryAssetUrl.mjs';
const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('legacy API URL is not used for gallery previews or saved media paths',()=>{
 const id='/uploads/users/12/9af4.webp';
 for(const url of ['https://lokerbumiayu.id'+id,'http://localhost:5000'+id,id,'https://untrusted.example'+id])assert.equal(galleryAssetUrl({id,url}),id);
 for(const origin of ['https://halokarir.com','https://lokerbumiayu.id','https://lokerpurbalingga.com'])assert.equal(new URL(galleryAssetUrl({id}),origin).origin,origin);
 for(const name of ['logo.png','cover.jpg','audio.mp3','video.mp4','file.pdf'])assert.equal(galleryAssetUrl({id:'/uploads/users/12/'+name}),'/uploads/users/12/'+name);
 assert.equal(galleryAssetUrl({id:'/uploads/u12-legacy.webp'}),'/uploads/u12-legacy.webp');
});
test('invalid, private and executable paths are rejected even when a URL is supplied',()=>{
 for(const id of [undefined,'https://example.com/uploads/users/12/x.webp','//example.com/x.png','/private_uploads/file.png','/uploads/users/12/.secret.png','/uploads/users/12/../13/x.png','/uploads/users/12/x.svg','/uploads/users/12/x.png?foo=1','/uploads/users/12/%2e%2e/x.png','/uploads/.gallery-meta/12.json'])assert.equal(galleryAssetUrl({id,url:'https://example.com/x.png'}),'',String(id));
});
test('picker uses canonical path for preview, link, clipboard and selection; failed image has readable fallback',()=>{
 const s=read('components/AdminGalleryPicker.jsx');
 assert.match(s,/const validUrl=galleryAssetUrl/);assert.match(s,/src=\{mediaSrc\(url\)\}/);assert.match(s,/onError=\{\(\)=>setFailed\(true\)\}/);assert.match(s,/new URL\(mediaSrc\(assetUrl\),window.location.origin\).href/);assert.match(s,/onSelect\?\.\(\{\.\.\.asset,url,/);assert.match(read('pages/Admin.jsx'),/src=\{mediaSrc\(blogForm.coverImage\)\}/);assert.match(read('components/AdminPartnersPanel.jsx'),/src=\{mediaSrc\(form.logoUrl\)\}/);
});
