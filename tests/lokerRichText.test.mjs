import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {safeRichUrl,plainToHtml} from '../src/utils/lokerRichText.mjs';

test('editor URLs reject executable, protocol-relative and binary data',()=>{
  for(const url of ['javascript:alert(1)','data:image/png;base64,AAAA','blob:https://example.org/a','//bad.example/a','/\\bad.example/a','https://a.example/\nfoo','https://u:p@example.org/a','file:///tmp/a'])assert.equal(safeRichUrl(url),'',url);
  for(const url of ['/uploads/blog/a.webp','https://example.org/a','http://localhost:5000/uploads/a.webp'])assert.equal(safeRichUrl(url,{media:true}),url);
  assert.equal(safeRichUrl('mailto:info@example.org'),'mailto:info@example.org');assert.equal(safeRichUrl('mailto:info@example.org',{media:true}),'');
});
test('legacy plain text is escaped and paragraphs are retained',()=>{
  assert.equal(plainToHtml('A < B\n& C\n\n"D"'),'<p>A &lt; B<br>&amp; C</p><p>&quot;D&quot;</p>');
});
test('all editor integrations use Tiptap without CKEditor dependencies',()=>{
  const json=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(json.dependencies).some(k=>/ckeditor/i.test(k)),false);
  const versions=Object.entries(json.dependencies).filter(([k])=>k.startsWith('@tiptap/')).map(([,v])=>v);
  assert.equal(new Set(versions).size,1);assert.ok(versions.length>=7);
  for(const name of ['pages/Admin.jsx','components/AdminOperationalSettings.jsx','components/LokerJobEditor.jsx']){
    const s=readFileSync(new URL('../src/'+name,import.meta.url),'utf8');assert.match(s,/LokerRichTextEditor/);assert.doesNotMatch(s,/from ['"](?:@ckeditor|ckeditor5)|FileRepository|editor\.model\.change|editor\.editing\.view/);
  }
});
