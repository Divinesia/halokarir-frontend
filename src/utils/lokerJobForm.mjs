import {salaryIssues} from "./jobSalary.mjs";
// UI guidance only. The backend remains authoritative for ownership, region,
// active categories, company verification, HTML sanitization and publication.
export const jobChoices=Object.freeze({
 employmentType:{FULL_TIME:['Penuh waktu','Full-time'],PART_TIME:['Paruh waktu','Part-time'],CONTRACT:['Kontrak','Contract'],INTERNSHIP:['Magang','Internship'],FREELANCE:['Lepas / freelance','Freelance']},
 workMode:{ON_SITE:['Di lokasi (on-site)','On-site'],HYBRID:['Hybrid','Hybrid'],REMOTE:['Jarak jauh (remote)','Remote']},
 applyMethod:{EMAIL:['Email','Email'],WHATSAPP:['WhatsApp','WhatsApp'],EXTERNAL_URL:['Website / tautan eksternal','Website / external link'],WALK_IN:['Datang langsung (walk-in)','Walk-in'],OTHER:['Instruksi lainnya','Other instructions'],INTERNAL:['Lamaran melalui HaloKarir Network','Apply via HaloKarir Network']}
});
export const jobFieldLabels={salaryMin:['Gaji minimum','Minimum salary'],salaryMax:['Gaji maksimum','Maximum salary'],title:['Judul lowongan','Job title'],titleEn:['Judul (bahasa Inggris)','English title'],companyName:['Nama usaha / perusahaan','Business / company name'],categoryId:['Kategori lowongan','Job category'],provinceCode:['Provinsi','Province'],regencyCode:['Kabupaten / Kota','City / regency'],districtCode:['Kecamatan','District'],employmentType:['Jenis pekerjaan','Employment type'],workMode:['Sistem kerja','Work mode'],description:['Deskripsi pekerjaan','Job description'],descriptionEn:['Deskripsi bahasa Inggris','English description'],requirements:['Kualifikasi','Requirements'],requirementsEn:['Kualifikasi bahasa Inggris','English requirements'],applyMethod:['Metode lamaran','Application method'],applyTarget:['Alamat / instruksi lamaran','Application address / instructions']};
export const jobFieldStep={salaryMin:1,salaryMax:1,title:0,titleEn:0,companyName:0,categoryId:0,provinceCode:1,regencyCode:1,districtCode:1,employmentType:1,workMode:1,description:2,descriptionEn:2,requirements:2,requirementsEn:2,applyMethod:3,applyTarget:3};
export const jobSteps=[['Informasi','Information'],['Lokasi & kerja','Location & work'],['Deskripsi','Description'],['Cara melamar','How to apply'],['Media','Media']];
export const jobLabel=(key,en=false)=>jobFieldLabels[key]?.[en?1:0]||key;
export function jobPlain(value){const s=String(value??'').trim();return /^\s*<(?:p|h[1-6]|ul|ol|blockquote|div|figure|table)\b/i.test(s)?s.replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|#160|#x0*a0);/gi,' ').replace(/\s+/g,' ').trim():s;}
export function jobFormIssues(form,{isCompany=false,en=false}={}){
 const t=(a,b)=>en?b:a, issues=[];
 const add=(key,message)=>issues.push({key,step:jobFieldStep[key],label:jobLabel(key,en),message});
 const text=k=>typeof form[k]==='string'?form[k].trim():'';
 const required=t('Wajib diisi.','Required.');
 for(const k of ['title','titleEn',...(!isCompany?['companyName']:[])]){const v=text(k);if(!v&&k!=='titleEn')add(k,required);else if(v.length>191)add(k,t('Maksimal 191 karakter.','Maximum 191 characters.'));}
 if(!Number.isSafeInteger(Number(form.categoryId))||Number(form.categoryId)<=0)add('categoryId',t('Pilih kategori.','Choose a category.'));
 for(const k of ['provinceCode','regencyCode'])if(!form[k])add(k,t('Pilih wilayah.','Choose a region.'));
 for(const k of ['employmentType','workMode'])if(!Object.hasOwn(jobChoices[k],form[k]))add(k,t('Pilih salah satu opsi.','Choose an option.'));
 for(const k of ['description','requirements','descriptionEn','requirementsEn']){const v=text(k);if(!k.endsWith('En')&&!jobPlain(v))add(k,required);else if(v.length>12000)add(k,t('Maksimal 12.000 karakter HTML.','Maximum 12,000 HTML characters.'));}
 for(const k of ['description','requirements'])if(/\[(?:Tugas harian|Target atau hasil yang diharapkan|Tim atau bagian yang terkait|Pendidikan atau pengalaman yang dibutuhkan|Keahlian yang diperlukan|Persyaratan lain yang relevan|Daily tasks|Expected results|Team or department|Required education or experience|Relevant skills|Other relevant requirements)\]/.test(text(k)))add(k,t('Lengkapi bagian contoh sebelum menyimpan.','Replace the example placeholders before saving.'));
 for(const k of salaryIssues(form))add(k,t('Masukkan nominal rupiah bulanan yang valid; maksimum tidak boleh kurang dari minimum.','Enter a valid monthly IDR amount; maximum cannot be below minimum.'));
 const method=form.applyMethod,target=text('applyTarget');
 if(!Object.hasOwn(jobChoices.applyMethod,method)||(!isCompany&&method==='INTERNAL'))add('applyMethod',t('Pilih metode yang tersedia.','Choose an available method.'));
 else if(method!=='INTERNAL'){
  if(!target)add('applyTarget',required);
  else if(target.length>2000)add('applyTarget',t('Maksimal 2.000 karakter.','Maximum 2,000 characters.'));
  else if(method==='EMAIL'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target))add('applyTarget',t('Masukkan alamat email yang valid.','Enter a valid email address.'));
  else if(method==='WHATSAPP'&&!/^\+?[0-9]{8,16}$/.test(target))add('applyTarget',t('Gunakan 8–16 digit, boleh diawali +, tanpa spasi.','Use 8–16 digits, optional leading +, no spaces.'));
  else if(method==='EXTERNAL_URL'){let u;try{u=new URL(target)}catch{}if(!u||u.protocol!=='https:'||u.username||u.password)add('applyTarget',t('Gunakan URL HTTPS yang valid, tanpa kredensial.','Use a valid HTTPS URL without credentials.'));}
 }
 return issues;
}
