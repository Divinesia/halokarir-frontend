// Registration intent is only a UI convenience, never an authorization decision.
import {companyDocumentType} from './documentJourneyV5032.mjs';
const safeSlug=/^[\p{L}\p{N}_-]{1,191}$/u;
export function onboardingDestination(raw){
 if(typeof raw!=='string'||raw.length>600||!raw.startsWith('/')||raw.startsWith('//')||/[\\\u0000-\u0020]/.test(raw))return '/dashboard';
 let u;try{u=new URL(raw,'https://local.invalid');}catch{return '/dashboard';}
 if(u.origin!=='https://local.invalid'||u.hash)return '/dashboard';
 const p=u.pathname;
 if(p==='/dashboard/affiliate'){const ref=u.searchParams.get('ref');return p+(/^HK[A-F0-9]{16}$/.test(ref||'')?'?ref='+ref:'');}
 if(['/dashboard','/dashboard/dokumen','/dashboard/biodata','/dashboard/berkas','/dashboard/lamaran','/dashboard/lowongan','/dashboard/lowongan/baru','/dashboard/perusahaan','/dashboard/pasang-lowongan','/dashboard/kuota','/dashboard/pembelian'].includes(p)){
  if(p==='/dashboard/dokumen'){const type=u.searchParams.get('create');const q=new URLSearchParams();const apply=u.searchParams.get('apply');if(apply&&/^[A-Za-z0-9_-]{1,191}$/.test(apply))q.set('apply',apply);if(["CV","COVER_LETTER","RESIGN","LEAVE","PERMISSION","INTERNSHIP","INTERVIEW_CONFIRM","INTERVIEW_RESCHEDULE","APPLICATION_FOLLOWUP","CAREER_RECOMMEND_REQ","PKL_REQUEST","RESEARCH_REQUEST","OBSERVATION_REQUEST","SCHOLARSHIP_REQUEST","MOTIVATION_LETTER","ACADEMIC_RECOMMEND_REQ","INDUSTRY_VISIT_REQ","SCHOOL_PERMISSION","SALARY_REQUEST","TRANSFER_REQUEST","PROMOTION_REQUEST","PAKLARING_REQUEST","WFH_REQUEST","INTERVIEW_INVITE","MEETING_INVITE","TRAINING_INVITE","RECRUITMENT_UPDATE","BUSINESS_THANKS","INFORMATION_REQUEST"].includes(type))q.set('create',type);return p+(q.size?'?'+q:'');}
  if(p==='/dashboard/berkas'){const apply=u.searchParams.get('apply');return apply&&/^[A-Za-z0-9_-]{1,191}$/.test(apply)?p+'?apply='+encodeURIComponent(apply):p;}
  if(p==='/dashboard/pasang-lowongan'){
   const q=new URLSearchParams();const id=u.searchParams.get('package');if(id&&/^[1-9]\d{0,9}$/.test(id))q.set('package',id);const job=u.searchParams.get('job');if(job&&/^[1-9]\d{0,9}$/.test(job))q.set('job',job);if(u.searchParams.get('buy')==='credits')q.set('buy','credits');return p+(q.size?'?'+q:'');
  }return p;
 }
 const m=p.match(/^\/dashboard\/lamaran\/baru\/([^/]+)$/);if(m){try{const slug=decodeURIComponent(m[1]);if(safeSlug.test(slug))return '/dashboard/lamaran/baru/'+encodeURIComponent(slug);}catch{}}
 return '/dashboard';
}
export function accountDestination(raw,accountType){const dest=onboardingDestination(raw);if(/^\/dashboard\/dokumen(?:\?|$)/.test(dest)&&companyDocumentType(new URL(dest,'https://local.invalid').searchParams.get('create')))return accountType==='COMPANY'?dest:'/dashboard';if(accountType==='COMPANY'&&/^\/dashboard\/(?:dokumen|biodata|lamaran)(?:\/|\?|$)/.test(dest))return '/dashboard';if(accountType!=='COMPANY'&&dest==='/dashboard/perusahaan')return '/dashboard';return dest;}
export function registerPath(next,type){const p=new URLSearchParams();const dest=onboardingDestination(next);if(dest!=='/dashboard')p.set('next',dest);if(type==='PERSONAL'||type==='COMPANY')p.set('type',type.toLowerCase());return '/register'+(p.size?'?'+p:'');}
export function suggestedAccount(next){const p=onboardingDestination(next);if(/^\/dashboard\/dokumen(?:\?|$)/.test(p)&&companyDocumentType(new URL(p,'https://local.invalid').searchParams.get('create')))return 'COMPANY';return /^\/dashboard\/(?:dokumen|biodata|lamaran)(?:\/|\?|$)/.test(p)?'PERSONAL':p==='/dashboard/perusahaan'?'COMPANY':undefined;}
export const employmentLabels={FULL_TIME:['Penuh waktu','Full-time'],PART_TIME:['Paruh waktu','Part-time'],CONTRACT:['Kontrak','Contract'],INTERNSHIP:['Magang','Internship'],FREELANCE:['Freelance','Freelance'],ON_SITE:['Di lokasi','On-site'],HYBRID:['Hybrid','Hybrid'],REMOTE:['Jarak jauh','Remote']};
export function jobLabel(value,en=false){return employmentLabels[value]?.[en?1:0]||String(value||'').replaceAll('_',' ');}
