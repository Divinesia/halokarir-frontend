import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeFormula,formulaPresets,mediaUploadType,MAX_FORMULA_LENGTH} from '../src/utils/lokerFormula.mjs';
const source=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8');
test('formula presets and Unicode source pass bounded validation',()=>{
 for(const [,latex] of formulaPresets)assert.equal(normalizeFormula(latex),latex);
 assert.equal(normalizeFormula('α + β = γ'),'α + β = γ');
 for(const invalid of ['', 'a'.repeat(MAX_FORMULA_LENGTH+1),'{{x}', '}'.repeat(2),'\\href{javascript:alert(1)}{x}','\\htmlData{a=b}{x}','\\includegraphics{x}','\\def\\x{\\x}', '\\newcommand{\\x}{1}', '\\edef\\a{a}', '{'.repeat(33)+'x'+'}'.repeat(33)])assert.equal(normalizeFormula(invalid),'',invalid);
});
test('media paste/drop permits only public gallery file types with size caps',()=>{
 for(const [ext,kind,max] of [['jpg','image',10],['png','image',10],['webp','image',10],['mp3','audio',15],['m4a','audio',15],['wav','audio',15],['ogg','audio',15],['mp4','video',15],['pdf','document',10]]){assert.equal(mediaUploadType({name:'file.'+ext,size:max*1048576}),kind);assert.equal(mediaUploadType({name:'file.'+ext,size:max*1048576+1}),'');}
 for(const ext of ['svg','exe','html','php','zip','constructor','__proto__'])assert.equal(mediaUploadType({name:'bad.'+ext,size:10}),'');
});
test('math is stored as plain LaTeX, rendered safely and loaded on formula articles',()=>{
 const node=source('components/LokerMathNode.js'),render=source('utils/lokerMathRender.js'),portal=source('pages/LokerPublicArticleDetail.jsx');
 assert.match(node,/data-lb-latex/);assert.match(node,/renderText/);assert.match(render,/trust:false/);assert.match(render,/maxExpand:200/);assert.match(render,/MAX_FORMULAS/);assert.match(portal,/import\('\.\.\/utils\/lokerMathRender'\)/);assert.match(portal,/<ArticleBody content=/);
});
test('compact job mode, direction and authenticated media insertion contracts',()=>{
 const editor=source('components/LokerRichTextEditor.jsx'),admin=source('pages/Admin.jsx'),picker=source('components/AdminGalleryPicker.jsx'),legal=source('utils/lokerLegal.js');
 assert.match(editor,/textDirection:'auto'/);assert.match(editor,/setTextDirection/);assert.match(editor,/handlePaste/);assert.match(editor,/handleDrop/);assert.match(editor,/mode==='article'\?\[DisplayImage/);assert.match(editor,/allowBase64:false/);assert.match(editor,/insertContentAt\(\{from:selection.from,to:selection.to\}/);assert.match(admin,/blogUploadCountRef.current>0/);assert.match(admin,/\/gallery\/media/);assert.match(picker,/galleryCanInsert\(asset,selectKind,trash/);assert.match(legal,/setAttribute\('dir','auto'\)/);
});
let katex;
try{katex=(await import('katex')).default;}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e;}
test('installed KaTeX renders all equation templates with real renderer',{skip:!katex?'Install frontend dependencies before renderer integration test':false},()=>{
 for(const [,latex] of formulaPresets){const html=katex.renderToString(latex,{displayMode:true,trust:false,strict:'error',maxExpand:200,maxSize:12,throwOnError:true,macros:Object.create(null)});assert.match(html,/class="katex/);assert.doesNotMatch(html,/<script\b/i);}
});
