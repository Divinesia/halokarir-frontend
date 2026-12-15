// Compare meaningful input, not optional empty fields or editor-generated empty HTML.
const fields=['title','titleEn','companyName','province','city','district','category','educationLevel','employmentType','workMode','provinceCode','regencyCode','districtCode','categoryId','salaryMin','salaryMax','applyMethod','applyTarget','description','descriptionEn','requirements','requirementsEn','requiresCoverLetter','attachmentRequirements'];
export function draftPayload(form){return Object.fromEntries(fields.filter(k=>form?.[k]!==undefined).map(k=>[k,form[k]]));}
const rich=new Set(['description','descriptionEn','requirements','requirementsEn']);
export function draftSnapshot(form){
 const values=draftPayload(form);return JSON.stringify(fields.map(k=>{
  const v=values[k];if(k==='requiresCoverLetter')return v===true;
  if(k==='attachmentRequirements')return Object.entries(v||{}).sort(([a],[b])=>a.localeCompare(b));
  const text=String(v??'').trim();
  if(rich.has(k)&&!text.replace(/<[^>]*>/g,'').replace(/&nbsp;|&#160;|&#x[aA]0;/gi,' ').trim())return '';
  return text;
 }));
}
export const hasDraftInput=(form,blank)=>!!form&&draftSnapshot({...blank,...form})!==draftSnapshot(blank);
export function draftActions({status,hasDraft,hasInput,hasMedia}){
 const blocked=['loading','load-error','conflict','discarding','consumed'].includes(status);
 return {save:!blocked&&status!=='saving'&&hasInput&&(!hasDraft||!['saved','restored'].includes(status)),discard:!blocked&&(hasDraft||hasInput||hasMedia),reload:['load-error','conflict'].includes(status)};
}
export function manualSaveLabel({en,busy=false,dirty=false,exists=true}){
 return busy?(en?'Processing…':'Memproses…'):dirty?(en?'Unsaved changes':'Perubahan belum disimpan'):exists?(en?'Saved':'Tersimpan'):(en?'Not saved yet':'Belum disimpan');
}
