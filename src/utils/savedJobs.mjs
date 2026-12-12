export const savedJobsKey='halokarir:saved-public-jobs:v1';
export const maxSavedJobs=100;
export function normalizeSavedJobs(value){
 if(!Array.isArray(value))return [];
 const seen=new Set(),out=[];
 for(const item of value){if(!item||typeof item.slug!=='string'||!(/^[A-Za-z0-9_-]{1,191}$/).test(item.slug)||seen.has(item.slug))continue;seen.add(item.slug);out.push({slug:item.slug,title:String(item.title||'').slice(0,191),titleEn:String(item.titleEn||'').slice(0,191)});if(out.length>=maxSavedJobs)break;}return out;
}
export function toggleSavedJobs(value,job){const current=normalizeSavedJobs(value),candidate=normalizeSavedJobs([job])[0];if(!candidate)return current;if(current.some(x=>x.slug===candidate.slug))return current.filter(x=>x.slug!==candidate.slug);return [candidate,...current].slice(0,maxSavedJobs);}
