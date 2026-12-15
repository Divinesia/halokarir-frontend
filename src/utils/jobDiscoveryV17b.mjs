export const recentKey='halokarir:recent-jobs:v17b';
export const recentEnabledKey=recentKey+':enabled';
export function normalizeRecent(rows){if(!Array.isArray(rows))return [];const seen=new Set(),result=[];for(const j of rows){if(!j||typeof j.slug!=='string'||!(/^[A-Za-z0-9_-]{1,191}$/).test(j.slug)||seen.has(j.slug)||!Number.isFinite(j.at))continue;seen.add(j.slug);result.push({slug:j.slug,title:String(j.title||'').slice(0,191),titleEn:String(j.titleEn||'').slice(0,191),at:j.at});if(result.length===20)break;}return result;}
export function recordRecent(storage,job,now=Date.now()){if(storage.getItem(recentEnabledKey)!=='1'||!job?.active)return false;let rows=[];try{rows=normalizeRecent(JSON.parse(storage.getItem(recentKey)||'[]'));}catch{}const candidate=normalizeRecent([{...job,at:now}])[0];if(!candidate)return false;storage.setItem(recentKey,JSON.stringify([candidate,...rows.filter(j=>j.slug!==candidate.slug)].slice(0,20)));return true;}
export const extraFields=['employmentType','educationLevel','provinceCode','regencyCode','districtCode','categoryId','province','district','category','area','featured'];
export const savedFields=['q','city','workMode','salaryFloor',...extraFields];
function criteria(params){
 const out={};
 for(const key of savedFields){
  const value=params.get(key)?.trim();
  if(!value)continue;
  if(key==='workMode'&&!['ON_SITE','REMOTE','HYBRID'].includes(value))continue;
  if(key==='salaryFloor'&&(!/^\d{1,10}$/.test(value)||+value<1||+value>1000000000))continue;
  if(key==='featured'&&value!=='1')continue;
  out[key]=value.slice(0,key==='area'?191:100);
 }
 return out;
}
export function careerSearchLink(params){
 const q=new URLSearchParams(criteria(params));
 if(!q.size)return null;
 q.set('careerSearch','1');
 return '/dashboard?'+q+'#job-seeker-v17';
}
export function careerPrefill(params){
 if(params.get('careerSearch')!=='1')return null;
 const values=criteria(params);
 if(!Object.keys(values).length)return null;
 return {name:(values.q||values.city||'Pencarian lowongan').slice(0,80),q:'',city:'',workMode:'',salaryFloor:'',...values,frequency:'OFF'};
}
