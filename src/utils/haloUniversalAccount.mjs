import {safeReturn} from './haloSso.mjs';
import {workspacePath,jobWorkspacePath} from './haloUniversalPublic.mjs';
// Accept only bounded same-origin public or enabled workspace paths. Do not accept admin or commerce routes.
export function portalReturn(value,workspace=false,commerce=false){
 const fallback=workspace?'/dashboard':'/account';
 if(typeof value!=='string'||value.length>600||value.includes('#'))return fallback;
 const raw=safeReturn(value);if(raw!==value)return fallback;
 const [p,q='']=raw.split('?');
 if(/[\\%\x00-\x20\x7f]/.test(p)||p.includes('//'))return fallback;
 if(p==='/account'||p==='/dashboard')return fallback;
 if(workspace&&(workspacePath.test(p)||jobWorkspacePath.test(p)||commerce&&/^\/dashboard\/(?:publikasi|pasang-lowongan|pembelian|checkout|kuota)\/?$/.test(p))){
  const params=new URLSearchParams(q),out=new URLSearchParams();
  if(p==='/dashboard/dokumen'&&["CV","COVER_LETTER","RESIGN","LEAVE","PERMISSION","INTERNSHIP","INTERVIEW_CONFIRM","INTERVIEW_RESCHEDULE","APPLICATION_FOLLOWUP","CAREER_RECOMMEND_REQ","PKL_REQUEST","RESEARCH_REQUEST","OBSERVATION_REQUEST","SCHOLARSHIP_REQUEST","MOTIVATION_LETTER","ACADEMIC_RECOMMEND_REQ","INDUSTRY_VISIT_REQ","SCHOOL_PERMISSION","SALARY_REQUEST","TRANSFER_REQUEST","PROMOTION_REQUEST","PAKLARING_REQUEST","WFH_REQUEST","INTERVIEW_INVITE","MEETING_INVITE","TRAINING_INVITE","RECRUITMENT_UPDATE","BUSINESS_THANKS","INFORMATION_REQUEST"].includes(params.get('create')))out.set('create',params.get('create'));
  if(['/dashboard/dokumen','/dashboard/berkas'].includes(p)&&/^[A-Za-z0-9_-]{1,191}$/.test(params.get('apply')||''))out.set('apply',params.get('apply'));
  if(commerce&&p==='/dashboard/pasang-lowongan'){for(const k of ['package','job'])if(/^[1-9]\d{0,9}$/.test(params.get(k)||''))out.set(k,params.get(k));if(params.get('buy')==='credits')out.set('buy','credits');}
  if(commerce&&p==='/dashboard/checkout'&&/^[1-9]\d{0,9}$/.test(params.get('document')||''))out.set('document',params.get('document'));
  if(p==='/account-settings'&&['profile','security','sessions','notifications'].includes(params.get('tab')))out.set('tab',params.get('tab'));
  return p+(out.size?'?'+out:'');
 }
 if(/^\/(?:en(?:\/|$))?(?:|(?:lowongan-kerja|artikel|perusahaan)(?:\/[A-Za-z0-9_-]+){0,2}\/?|(?:kontak|faq|jaringan|privacy|cookies|terms|cv-builder)\/?)$/.test(p))return p;
 return fallback;
}
export function accountMode(path,provided){return ['login','register','reset'].includes(provided)?provided:path==='/register'?'register':path==='/forgot-password'?'reset':'login';}
// Preserve the validated return destination and account type while switching entry modes.
export function accountNavigation(mode,returnTo,accountType,legacy=false){
 const pathname=mode==='register'?'/register':mode==='reset'?'/forgot-password':'/login';
 const params=new URLSearchParams({next:safeReturn(returnTo)});
 if(['personal','company'].includes(accountType))params.set('type',accountType);
 if(legacy&&pathname==='/login')params.set('legacy','1');
 return {pathname,search:'?'+params.toString()};
}
