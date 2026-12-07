import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeLinkAttributes,normalizeTableOptions,sanitizeRichLinks} from '../src/utils/lokerEditorOptions.mjs';
const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('link preserves title and approved SEO attributes; blank target adds safety',()=>{
 assert.deepEqual(normalizeLinkAttributes({href:' https://example.org/jobs ',title:'  Lowongan baru  ',target:'_blank',rel:'nofollow SPONSORED opener ugc nofollow'}),{href:'https://example.org/jobs',target:'_blank',rel:'nofollow sponsored ugc noopener noreferrer',title:'Lowongan baru'});
 assert.deepEqual(normalizeLinkAttributes({href:'#kontak',target:'_self',title:'',rel:'opener nonsense'}),{href:'#kontak',target:'_self',rel:null,title:null});
 assert.equal(normalizeLinkAttributes({href:'/uploads/a.pdf',target:'custom'}).target,'_self');
 for(const href of ['javascript:alert(1)','data:text/html,x','//example.org','https://x.org/'+ 'a'.repeat(2048),'https://u:p@x.org'])assert.equal(normalizeLinkAttributes({href}),null);
});
test('sanitization normalizes stored and pasted anchor attributes without changing text',()=>{
 const anchor=attrs=>({attrs:{...attrs},getAttribute(k){return this.attrs[k]??null},setAttribute(k,v){this.attrs[k]=v},removeAttribute(k){delete this.attrs[k]}});
 const a=anchor({href:'https://example.org',target:'_blank',rel:'opener sponsored',title:'Artikel'}),b=anchor({href:'javascript:alert(1)',target:'_blank',rel:'opener'}),c=anchor({href:'/uploads/doc.pdf'});
 sanitizeRichLinks({querySelectorAll(){return [a,b,c]}});
 assert.deepEqual(a.attrs,{href:'https://example.org',target:'_blank',rel:'sponsored noopener noreferrer',title:'Artikel'});assert.deepEqual(b.attrs,{});assert.deepEqual(c.attrs,{href:'/uploads/doc.pdf',target:'_self'});
});
test('table insertion options enforce bounded integer rows and columns',()=>{
 assert.deepEqual(normalizeTableOptions({rows:'20',cols:'10',withHeaderRow:true}),{rows:20,cols:10,withHeaderRow:true});
 assert.deepEqual(normalizeTableOptions({rows:1,cols:1,withHeaderRow:false}),{rows:1,cols:1,withHeaderRow:false});
 for(const [rows,cols] of [[0,3],[21,1],[1,11],[1.1,2],['',3],['NaN',4],[Infinity,3],[-1,2]])assert.equal(normalizeTableOptions({rows,cols}),null);
});
test('dialog source preserves original selection, has portal and guards job editor',()=>{
 const editor=read('components/LokerRichTextEditor.jsx'),dialog=read('components/LokerEditorDialog.jsx'),formula=read('components/LokerFormulaPanel.jsx'),table=read('components/LokerTableDialog.jsx'),link=read('components/LokerLinkDialog.jsx');
 assert.match(dialog,/createPortal\(/);assert.match(dialog,/document\.body/);assert.match(dialog,/useModalA11y\(true,onClose\)/);assert.match(editor,/sel\.doc!==editor\.state\.doc/);assert.match(editor,/openDialog\('table'\)/);assert.match(editor,/mode!=='job'\?\[TableKit/);assert.match(editor,/types:\['link'\]/);assert.match(editor,/getMarkRange/);assert.match(editor,/setMark\('link',valid\)/);assert.doesNotMatch(editor,/window\.prompt\(video/);assert.match(formula,/<LokerEditorDialog/);assert.match(table,/normalizeTableOptions/);assert.match(link,/normalizeLinkAttributes/);
 assert.match(read('pages/LokerPublicArticleDetail.jsx'),/sanitizeRichLinks\(root\)/);assert.match(read('utils/lokerLegal.js'),/sanitizeRichLinks\(fragment\)/);
});
