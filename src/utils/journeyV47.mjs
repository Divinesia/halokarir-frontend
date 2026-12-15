// Presentation only; eligibility, payment and publication remain server decisions.
export function accountHelp(type,en=false){
 return type==='COMPANY'
  ? (en?'Post vacancies and manage applicants after company verification.':'Pasang lowongan dan kelola pelamar setelah verifikasi perusahaan.')
  : (en?'Find jobs, save vacancies, apply and create career documents.':'Cari pekerjaan, simpan lowongan, kirim lamaran, dan buat dokumen karier.');
}
export function registrationIntent(next,selected,suggested,en=false){
 if(!suggested||selected===suggested||!next)return '';
 return suggested==='PERSONAL'?(en?'Your previous activity requires a job seeker account. Choose that account type to continue.':'Aktivitas sebelumnya memerlukan akun pencari kerja. Pilih jenis akun tersebut untuk melanjutkan.'):(en?'Your previous activity requires a company account. Choose that account type to continue.':'Aktivitas sebelumnya memerlukan akun perusahaan. Pilih jenis akun tersebut untuk melanjutkan.');
}
export function requiredAttachmentKinds(requirements,attachments,selected){
 const ids=new Set(Array.isArray(selected)?selected:[]);
 const kinds=new Set((Array.isArray(attachments)?attachments:[]).filter(x=>ids.has(x.id)).map(x=>x.kind));
 return Object.entries(requirements||{}).filter(([kind,value])=>value==='REQUIRED'&&!kinds.has(kind)).map(([kind])=>kind);
}
export function applicationReady({job,existing,cvReady,letterReady,missing,consent}){
 return !!(job&&!existing&&cvReady&&(!job.requiresCoverLetter||letterReady)&&Array.isArray(missing)&&missing.length===0&&consent);
}
export function checkoutStep(payment,quote){return !payment?0:quote?2:1;}
export function applicationSubmitted(state,company){return !company&&state?.submitted===true;}
