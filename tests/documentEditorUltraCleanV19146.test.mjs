import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {letterPlaceholderIssues,placeholderFields,placeholderParts} from '../src/utils/letterPlaceholders.mjs';
import {letterExamples} from '../src/utils/lokerLetterExamples.mjs';
const read=p=>readFileSync(new URL('../src/'+p,import.meta.url),'utf8');
const page=read('pages/LokerDocuments.jsx'),layout=read('components/LetterEditorLayout.jsx'),css=read('styles/LetterEditorUltraClean.css'),text=read('components/LetterPlaceholderText.jsx');
test('placeholder detection preserves original text, exact selection offsets, repeated tokens and newline positions',()=>{
 const source='Dengan hormat,\nSaya [[nama lengkap]] bekerja di [[perusahaan]].\n[[nama lengkap]] 😀';
 const parts=placeholderParts(source);assert.equal(parts.map(x=>x.text).join(''),source);
 const issues=letterPlaceholderIssues({type:'RESIGN',data:{body:source}});
 assert.deepEqual(issues.map(x=>x.line),[2,2,3]);assert.deepEqual(issues.map(x=>x.text),['[[nama lengkap]]','[[perusahaan]]','[[nama lengkap]]']);
 for(const i of issues){assert.equal(source.slice(i.start,i.end),i.text);assert.equal(i.step,2);assert.equal(i.label,'Isi surat');}
 assert.notEqual(issues[0].start,issues[2].start);
});
test('all supported letter types detect tokens in subject, body, recipient and closing, including hidden email fields',()=>{
 for(const type of ['COVER_LETTER','RESIGN','LEAVE','PERMISSION','INTERNSHIP']){
  const data=Object.fromEntries(placeholderFields.map(([k])=>[k,`[[${k}]]`]));
  const issues=letterPlaceholderIssues({type,data:{...data,letterFormat:'EMAIL'}},true);
  assert.equal(issues.length,9);assert.equal(issues.find(i=>i.field==='body').label,'Letter body');assert.equal(issues.find(i=>i.field==='companyAddress').step,1);assert.equal(issues.find(i=>i.field==='approvalName').step,3);
 }
 assert.deepEqual(letterPlaceholderIssues({type:'CV',data:{body:'[[not a letter]]'}}),[]);
 assert.deepEqual(letterPlaceholderIssues(null),[]);
});
test('Indonesian and English example text is detected, completed text and ordinary single brackets are not flagged',()=>{
 for(const type of ['COVER_LETTER','RESIGN','LEAVE','PERMISSION','INTERNSHIP'])for(const language of ['id','en']){
  for(const ex of letterExamples(type,language)){
   const issues=letterPlaceholderIssues({type,data:{body:ex.body,subject:ex.subject}});
   assert.ok(issues.length>0,`${type} ${language} ${ex.label}`);
   const fill=value=>placeholderParts(value).map(p=>p.placeholder?'Contoh data terisi':p.text).join('');
   assert.equal(letterPlaceholderIssues({type,data:{body:fill(ex.body),subject:fill(ex.subject)}}).length,0);
  }
 }
 assert.equal(placeholderParts('Surat [catatan biasa] selesai.').filter(p=>p.placeholder).length,0);
 assert.equal(placeholderParts('😀 [[posisi]]').find(p=>p.placeholder).start,3);
});
test('save guard precedes API; draft is an explicit action; preview markers are escaped React text',()=>{
 assert.match(page,/if\(asDraft!==true&&letterPlaceholderIssues\(editor,en\)\.length\)/);
 assert.ok(page.indexOf('if(asDraft!==true')<page.indexOf("await api.put('/loker/documents/'"));
 assert.match(page,/onSaveDraft=\{\(\)=>save\(true\)\}/);assert.match(layout,/onClick=\{onSaveDraft\}/);
 assert.match(layout,/role="alert"/);assert.match(layout,/onIssue\(issue\)/);assert.match(layout,/setSelectionRange\(focusIssue.start,focusIssue.end\)/);
 assert.match(layout,/setStep\(focusIssue.step\);setView\('edit'\)/);assert.match(page,/data-letter-field/);assert.match(page,/aria-invalid/);
 assert.match(page,/doc.type==='CV'\?b.text:<LetterPlaceholderText/);assert.match(page,/<LetterPlaceholderText text=\{examples\[exampleIndex\]\?\.body\}/);
 assert.match(text,/<mark key=\{i\} className="hk-placeholder-mark">\{part.text\}<\/mark>/);assert.doesNotMatch(text,/dangerouslySetInnerHTML/);
 assert.match(css,/\.hk-placeholder-mark\{color:#b91c1c/);
});
test('CV four stages retain all profile fields, career groups, photo, visibility, typography and attachments',()=>{
 assert.match(page, /<LetterEditorLayout key=\{editor\.templateKey\} cv/);assert.match(page,/customSteps=\{cvSteps\}/);
 for(const key of ['fullName','headline','email','phone','city','address','summary','summaryEn','education','experience','skills','languages','certifications','organizations','achievements','portfolio'])assert.ok(page.includes(`'${key}'`));
 assert.match(page,/cvPersonal\(\['fullName','headline','email','phone','city','address',\.\.\.\(editor\.templateKey==='CV_DRH'/);
 assert.match(page,/cvPersonal\(\['summary','summaryEn'\]\)/);
 assert.match(page,/d.cvProfile==='FRESH'\?\['education','experience'\]:\['experience','education'\]/);
 assert.match(page,/\['skills','languages','certifications'\]\.map\(cvEntries\)/);
 assert.match(page,/\['organizations','achievements','portfolio'\]\.map\(cvEntries\)/);
 assert.match(page,/onClick=\{usePhoto\}/);assert.match(page,/hiddenSections:e.target.checked/);assert.match(page,/settings=\{cvSettings\} attachments=\{attachmentControl\}/);
 assert.match(layout,/const baseSteps=customSteps\|\|\[/);assert.match(layout,/\{step\+1\}\/\{steps.length\}/);assert.match(css,/\.hk-cv-entry-form/);
});
