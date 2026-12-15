import collection from './haloDocumentCollection315.mjs';
import {letterPlaceholderIssues} from './letterPlaceholders.mjs';
export const companyDocumentType=type=>collection[type]?.category==='COMPANY';
export function registrationEmail(type,en=false){return type==='COMPANY'?{label:en?'Company email':'Email perusahaan',placeholder:en?'email@yourbusiness.com':'email@namabisnis.com',hint:en?'Use an active company email, preferably on your company domain, to help verification.':'Gunakan email aktif perusahaan, sebaiknya dengan domain perusahaan, untuk memudahkan verifikasi.'}:{label:en?'Email address':'Alamat email',placeholder:en?'name@email.com':'nama@email.com',hint:''};}
export function activeTemplates(catalog,type){return (catalog?.templates||[]).filter(t=>t.type===type&&t.active===true);}
export function chooseTemplate(catalog,type,key){const options=activeTemplates(catalog,type);return options.find(t=>t.key===key)||options[0]||null;}
export function documentReview(doc,en=false){if(!doc)return [];const d=doc.data||{},p=d.personal||{},cv=doc.type==='CV',formal=doc.templateKey==='CV_DRH',items=[];const has=v=>typeof v==='string'&&!!v.trim();const add=(ok,step,id,eng)=>{if(!ok)items.push({step,label:en?eng:id})};
 add(has(doc.title),0,'Nama dokumen','Document name');add(has(p.fullName),0,'Nama lengkap','Full name');
 if(cv){add(has(p.email)&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email.trim()),0,'Email kontak yang valid','Valid contact email');if(!formal)add(has(p.headline),0,'Posisi profesional','Professional headline');
 const included=k=>!d.hiddenSections?.includes(k)&&Array.isArray(d[k])&&d[k].length>0;add(['education','experience','skills'].some(included),1,'Minimal satu pendidikan, pengalaman, atau keahlian yang ditampilkan','At least one visible education, experience, or skill entry');
 if(formal){add(has(d.formalResume?.location),4,'Kota penandatanganan','Signing city');add(has(d.formalResume?.date),4,'Tanggal penandatanganan','Signing date');add(d.formalResume?.confirmed===true,4,'Konfirmasi pernyataan','Confirm declaration');}}
 else{add(has(d.recipient),1,'Nama penerima','Recipient');add(d.letterFormat==='EMAIL'||has(d.date),2,'Tanggal surat','Letter date');add(has(d.subject),2,'Perihal','Subject');add(has(d.body),2,'Isi surat','Letter body');add(has(d.closing),3,'Salam penutup','Closing');for(const issue of letterPlaceholderIssues(doc,en))if(!items.some(i=>i.step===issue.step&&i.label===issue.label))items.push({step:issue.step,label:issue.label+(en?' — replace example text':' — ganti teks contoh')});}
 return items;
}
