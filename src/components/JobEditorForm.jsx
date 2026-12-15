import {PortalChoices} from './JobDistributionDialog';
import {DraftReview} from './EmployerV40';
import {JobWritingV23} from './HaloIntelligenceV23';
import {confirmDialog} from '../utils/haloAlertsV16d';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Briefcase,CheckCircle,Eye,Save,ImagePlus} from 'lucide-react';
import {Link} from 'react-router-dom';
import {CategoryField,RegionFields} from './LokerMasterFields';
import LokerJobEditor from './LokerJobEditor';
import {MediaField} from './LokerJobMedia';
import {education} from '../utils/lokerDiscovery';
import {vaultKinds,sensitiveKinds,kindLabel} from '../utils/lokerVault';
import {uiLabel} from '../utils/portalUiCopy.mjs';
import {jobChoices,jobFormIssues,jobLabel,jobPlain,jobSteps} from '../utils/lokerJobForm.mjs';
import '../styles/JobEditorUltraClean.css';

export default function JobEditorForm({form,setForm,media,setMedia,admin,isCompany,editId,originOptions,config,en,busy,error,base,onSave}){
 const t=(a,b)=>en?b:a;
 const [step,setStep]=useState(0),[attempted,setAttempted]=useState(false),[checkedSteps,setCheckedSteps]=useState([]),[masterIssues,setMasterIssues]=useState([]),[preview,setPreview]=useState(false);
 const root=useRef(null),focusRequest=useRef(null),heading=useRef(null),saveLock=useRef(false);
 const issues=jobFormIssues(form,{isCompany,en});
 const visibleIssues=[...issues,...masterIssues].filter(i=>attempted||checkedSteps.includes(i.step));
 const put=(key,value)=>setForm(f=>({...f,[key]:value}));
 const choose=(key,value)=>{setForm(f=>({...f,[key]:value,...(key==='applyMethod'?{applyTarget:'',requiresCoverLetter:false,attachmentRequirements:{}}:{})}));};
 function go(index){if(busy||saveLock.current)return;setStep(index);requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}));requestAnimationFrame(()=>heading.current?.scrollIntoView({block:'nearest'}));}
 const getMasterIssues=()=>{
  const defs=[['categoryId',0,'category',0],['provinceCode',1,'region',0],['regencyCode',1,'region',1],['districtCode',1,'region',2]];
  return defs.flatMap(([key,index,group,position])=>{
   // A saved code is not enough: wait until the actual select options arrive.
   const select=root.current?.querySelector(`[data-job-master="${group}"]`)?.querySelectorAll('select')[position];
   if(!form[key]||!select||(!select.disabled&&String(select.value)===String(form[key])))return [];
   return [{key,step:index,label:jobLabel(key,en),message:t('Pilihan belum tersedia. Tunggu pemuatan atau pilih kembali.','Option unavailable. Wait for loading or select again.')}];
  });
 };
 function focusIssue(issue){
  focusRequest.current=issue;setStep(issue.step);
  // The target can be in a hidden step or optional translation details.
  requestAnimationFrame(()=>{
   if(focusRequest.current!==issue)return;
   const group=root.current?.querySelector(`[data-job-field="${issue.key}"]`);
   const master=issue.key==='categoryId'?root.current?.querySelector('[data-job-master="category"] select'):['provinceCode','regencyCode','districtCode'].includes(issue.key)?root.current?.querySelector('[data-job-master="region"]')?.querySelectorAll('select')[['provinceCode','regencyCode','districtCode'].indexOf(issue.key)]:null;
   if(group?.closest('details'))group.closest('details').open=true;
   const control=master||group?.querySelector('[contenteditable="true"]')||group?.querySelector('input,textarea,select');
   const target=control&&!control.disabled?control:heading.current;
   target?.focus({preventScroll:true});target?.scrollIntoView({block:'center'});focusRequest.current=null;
  });
 }
 function next(){
  setCheckedSteps(old=>old.includes(step)?old:[...old,step]);
  const masters=getMasterIssues();setMasterIssues(masters);
  const invalid=[...issues,...masters].find(i=>i.step===step);
  if(invalid){focusIssue(invalid);return;}go(Math.min(step+1,jobSteps.length-1));
 }
 async function submit(e){
  e.preventDefault();if(busy||saveLock.current)return;
  if(step!==jobSteps.length-1){next();return;}
  setAttempted(true);const masters=getMasterIssues();setMasterIssues(masters);
  const invalid=[...issues,...masters].sort((a,b)=>a.step-b.step)[0];
  if(invalid){focusIssue(invalid);return;}
  saveLock.current=true;try{await onSave();}finally{saveLock.current=false;}
 }
 useEffect(()=>{if(error&&!busy)root.current?.querySelector('[data-job-save-error]')?.scrollIntoView({block:'nearest'});},[error,busy]);
 const fieldErrors=key=>visibleIssues.filter(i=>i.key===key);
 const input=(key,placeholder,optional=false)=><label data-job-field={key}>{jobLabel(key,en)}{optional&&<small>{t('Opsional','Optional')}</small>}<input value={form[key]||''} onChange={e=>put(key,e.target.value)} maxLength={191} required={!optional} placeholder={placeholder} aria-invalid={fieldErrors(key).length>0||undefined}/></label>;
 const select=(key,options)=><label data-job-field={key}>{jobLabel(key,en)}<select value={form[key]||''} required onChange={e=>choose(key,e.target.value)} aria-invalid={fieldErrors(key).length>0||undefined}>{Object.entries(options).map(([value,labels])=><option key={value} value={value}>{labels[en?1:0]}</option>)}</select></label>;
 const rich=(key,optional=false)=><div data-job-field={key} className="hk-job-rich-field" aria-invalid={fieldErrors(key).length>0||undefined}><LokerJobEditor label={jobLabel(key,en)+(optional?t(' (opsional)',' (optional)'):'')} en={en} value={form[key]||''} disabled={busy} onChange={value=>put(key,value)}/><small>{(form[key]||'').length.toLocaleString(en?'en-US':'id-ID')} / 12.000 {t('batas panjang isian','field length limit')}</small></div>;
 const methodOptions=Object.fromEntries(Object.entries(jobChoices.applyMethod).filter(([key])=>isCompany||key!=='INTERNAL'));
 const targetPlaceholder={EMAIL:'hr@example.com',WHATSAPP:'6281234567890',EXTERNAL_URL:'https://...',WALK_IN:t('Alamat, jadwal, dan instruksi kedatangan','Address, schedule and arrival instructions'),OTHER:t('Tuliskan instruksi lamaran','Enter application instructions')}[form.applyMethod];
 const stepTitles=[t('Informasi lowongan','Job information'),t('Lokasi & ketentuan kerja','Location & working arrangements'),t('Deskripsi & kualifikasi','Description & requirements'),t('Cara melamar','How to apply'),t('Logo & flyer lowongan','Logo & recruitment flyer')];
 const stepDescriptions=[t('Mulai dari posisi yang ditawarkan dan identitas pemberi kerja.','Start with the role and employer identity.'),t('Tentukan wilayah administratif, kategori kerja, dan jenjang pendidikan.','Choose the administrative region, work arrangements and education level.'),t('Jelaskan tanggung jawab dan persyaratan dengan jelas.','Describe responsibilities and requirements clearly.'),t('Tentukan bagaimana kandidat mengirimkan lamaran.','Choose how candidates submit applications.'),t('Lengkapi materi visual jika tersedia. Logo dan flyer tidak wajib.','Add visual assets if available. Logo and flyer are optional.')];
 const completeCount=jobSteps.slice(0,4).filter((_,i)=>!issues.some(x=>x.step===i)).length;
 const currentIssues=visibleIssues.filter(i=>i.step===step);
 const hasMedia=(kind)=>media[kind]===null?false:!!(media[kind]||form[kind+'Url']);
 const summaryText=jobPlain(form.description),summaryRequirements=jobPlain(form.requirements);
 const truncate=s=>s.length>240?s.slice(0,240)+'…':s;
 return <form ref={root} className="hk-job-form lb-form" onSubmit={submit} noValidate>
  <header className="hk-job-editor-top"><div className="hk-job-editor-title"><span className="hk-job-editor-icon"><Briefcase size={22}/></span><div><h2>{form.id?t('Edit informasi lowongan','Edit job information'):t('Buat lowongan baru','Create a new job')}</h2><p>{admin?t('Simpan informasi sebelum mengelola publikasi.','Save the information before managing publication.'):t('Simpan lowongan, lalu ajukan untuk diperiksa admin.','Save the job, then submit it for admin review.')}</p></div></div><span className="hk-job-editor-status">{form.status?uiLabel(form.status,en):t('Belum disimpan','Not saved')}</span></header>
  <nav className="hk-job-steps" aria-label={t('Tahapan pengisian lowongan','Job form steps')}>
   {jobSteps.map((item,i)=><button type="button" key={i} disabled={busy} aria-current={step===i?'step':undefined} onClick={()=>go(i)}><span className="hk-job-step-number">{checkedSteps.includes(i)&&!issues.some(x=>x.step===i)&&!masterIssues.some(x=>x.step===i)?<CheckCircle size={16}/>:i+1}</span><span>{item[en?1:0]}</span>{visibleIssues.some(x=>x.step===i)&&<span className="hk-job-step-error" aria-label={t('Perlu dilengkapi','Needs attention')}>!</span>}</button>)}
  </nav>
  {attempted&&visibleIssues.length>0&&<div className="hk-job-validation" role="alert"><strong>{t('Masih ada informasi yang perlu dilengkapi.','Some information still needs attention.')}</strong><p>{t('Pilih bagian berikut untuk langsung menuju kolomnya.','Select an item to go directly to its field.')}</p><div>{visibleIssues.map(i=><button type="button" disabled={busy} key={i.key} onClick={()=>focusIssue(i)}>{i.label} · {i.message}</button>)}</div></div>}
  {error&&<p data-job-save-error className="lb-error hk-job-save-error" role="alert">{error}</p>}
  <div className="hk-job-editor-grid">
   <section className="hk-job-card">
    <div className="hk-job-card-heading"><div><h3 ref={heading} tabIndex={-1}>{stepTitles[step]}</h3><p>{stepDescriptions[step]}</p></div><span>{step+1} / {jobSteps.length}</span></div>
    <fieldset disabled={busy} className="hk-job-fieldset">
     <div className="hk-job-stage" hidden={step!==0}>
      {!editId&&admin&&originOptions.length>0&&<label>{t('Portal asal','Origin portal')}<select value={form.originSiteId||''} onChange={e=>put('originSiteId',e.target.value||undefined)}><option value="">{t('Portal saat ini','Current portal')}</option>{originOptions.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
      {!editId&&admin&&originOptions.length>0&&<div className="hk-job-subsection"><PortalChoices sites={originOptions} selected={form.distributionSiteIds??[Number(form.originSiteId||config.siteId||originOptions.find(s=>s.kind==='NETWORK')?.id)].filter(id=>originOptions.some(s=>s.id===id))} onChange={ids=>put('distributionSiteIds',ids)} en={en} disabled={busy}/><p className="hk-job-note">{t('Pilihan portal menentukan tempat lowongan tayang. Jika tidak diubah, hanya portal asal yang dipilih.','The selected portals determine where the job appears. If unchanged, only the origin portal is selected.')}</p></div>}
      {!admin&&!editId&&config.universalJobManagementEnabled&&<p className="hk-job-note">{t('Portal asal','Origin portal')}: <strong>{config.brandName}</strong></p>}
      {input('title',t('Contoh: Staff Administrasi','Example: Administration Staff'))}
      {!isCompany?input('companyName',t('Nama perusahaan atau usaha','Company or business name')):<p className="hk-job-note">{t('Nama perusahaan dan logo mengikuti profil perusahaan Anda.','The company name and logo come from your company profile.')}</p>}
      <div data-job-master="category"><CategoryField value={form.categoryId} onChange={v=>{put('categoryId',v);setMasterIssues([])}}/></div>
      <div className="hk-job-subsection">{input('titleEn','Example: Administration Staff',true)}</div>
     </div>
     <div className="hk-job-stage" hidden={step!==1}>
      <h4>{t('Lokasi penempatan','Work location')}</h4>
      <div data-job-master="region" className="hk-job-fields"><RegionFields value={form} onChange={v=>{setForm(f=>({...f,...v}));setMasterIssues([])}}/></div>
      <div className="hk-job-subsection"><h4>{t('Ketentuan pekerjaan','Work arrangements')}</h4><div className="hk-job-fields">{select('employmentType',jobChoices.employmentType)}{select('workMode',jobChoices.workMode)}<label>{t('Jenjang pendidikan','Education level')}<small>{t('Opsional','Optional')}</small><select value={form.educationLevel||''} onChange={e=>put('educationLevel',e.target.value)}><option value="">{t('Tidak ditentukan','Not specified')}</option>{Object.entries(education).map(([k,v])=><option key={k} value={k}>{v[en?1:0]}</option>)}</select></label></div></div>
     </div>
     <div className="hk-job-stage" hidden={step!==1}>
      <div className="hk-job-subsection"><h4>{t('Gaji bulanan (opsional)','Monthly salary (optional)')}</h4><p className="hk-job-note">{t('Isi nominal rupiah tanpa titik atau koma. Kosongkan bila tidak ingin menampilkan gaji.','Enter IDR without separators. Leave blank to omit salary.')}</p><div className="hk-job-fields">{['salaryMin','salaryMax'].map(k=><label key={k} data-job-field={k}>{jobLabel(k,en)} (Rp)<input type="text" inputMode="numeric" maxLength={10} value={form[k]??''} onChange={e=>put(k,e.target.value)} placeholder={k==='salaryMin'?'3000000':'4500000'} aria-invalid={fieldErrors(k).length>0||undefined}/></label>)}</div></div>
     </div>
     <div className="hk-job-stage" hidden={step!==2}>
      <div className="hk-job-writing-tools" role="group" aria-label={t('Bantuan penulisan opsional','Optional writing help')}><button type="button" className="hk-job-example-action" title={t('Isi contoh format, lalu sesuaikan dengan pekerjaan yang sebenarnya.','Insert an example format, then adapt it to the actual job.')} disabled={busy} onClick={async ()=>{if((jobPlain(form.description)||jobPlain(form.requirements))&&!(await confirmDialog(t('Ganti deskripsi dan kualifikasi dengan contoh?','Replace description and requirements with an example?'))))return;setForm(f=>({...f,description:t('<p>Jelaskan tanggung jawab utama posisi ini:</p><ul><li>[Tugas harian]</li><li>[Target atau hasil yang diharapkan]</li><li>[Tim atau bagian yang terkait]</li></ul>','<p>Describe the main responsibilities:</p><ul><li>[Daily tasks]</li><li>[Expected results]</li><li>[Team or department]</li></ul>'),requirements:t('<ul><li>[Pendidikan atau pengalaman yang dibutuhkan]</li><li>[Keahlian yang diperlukan]</li><li>[Persyaratan lain yang relevan]</li></ul>','<ul><li>[Required education or experience]</li><li>[Relevant skills]</li><li>[Other relevant requirements]</li></ul>')}));}}>{t('Gunakan contoh format','Use example format')}</button><JobWritingV23 {...{form,setForm,en,busy}}/></div>{rich('description')}{rich('requirements')}
      <details className="hk-job-translations"><summary>{t('Versi bahasa Inggris (opsional)','English version (optional)')}{(form.descriptionEn||form.requirementsEn)&&<span>{t('Berisi data','Contains text')}</span>}</summary><div>{rich('descriptionEn',true)}{rich('requirementsEn',true)}</div></details>
     </div>
     <div className="hk-job-stage" hidden={step!==3}>
      {select('applyMethod',methodOptions)}
      {form.applyMethod==='INTERNAL'?<><label className="hk-job-checkbox"><input type="checkbox" checked={!!form.requiresCoverLetter} onChange={e=>put('requiresCoverLetter',e.target.checked)}/>{t('Wajibkan surat lamaran','Require cover letter')}</label><div className="hk-job-subsection"><h4>{t('Persyaratan Berkas Pendukung','Supporting file requirements')}</h4><p className="hk-job-note">{t('CV selalu wajib. KTP, NPWP dan SKCK tidak diminta pada lamaran awal.','CV is always required. Sensitive identity documents are excluded from initial applications.')}</p><div className="hk-job-fields">{Object.keys(vaultKinds).filter(k=>!sensitiveKinds.includes(k)).map(k=><label key={k}>{kindLabel(k,en)}<select value={form.attachmentRequirements?.[k]||''} onChange={e=>{const value=e.target.value;setForm(f=>{const next={...f.attachmentRequirements};if(value)next[k]=value;else delete next[k];return {...f,attachmentRequirements:next}})}}><option value="">{t('Tidak diperlukan','Not requested')}</option><option value="OPTIONAL">{t('Opsional','Optional')}</option><option value="REQUIRED">{t('Wajib','Required')}</option></select></label>)}</div></div></>:<label data-job-field="applyTarget">{form.applyMethod==='EMAIL'?t('Email tujuan lamaran','Application email'):form.applyMethod==='WHATSAPP'?t('Nomor WhatsApp','WhatsApp number'):form.applyMethod==='EXTERNAL_URL'?t('Tautan lamaran (HTTPS)','Application link (HTTPS)'):jobLabel('applyTarget',en)}{['EMAIL','WHATSAPP','EXTERNAL_URL'].includes(form.applyMethod)?<input type={form.applyMethod==='EMAIL'?'email':form.applyMethod==='EXTERNAL_URL'?'url':'tel'} value={form.applyTarget||''} required maxLength={2000} placeholder={targetPlaceholder} onChange={e=>put('applyTarget',e.target.value)} aria-invalid={fieldErrors('applyTarget').length>0||undefined}/>:<textarea value={form.applyTarget||''} required maxLength={2000} placeholder={targetPlaceholder} onChange={e=>put('applyTarget',e.target.value)} aria-invalid={fieldErrors('applyTarget').length>0||undefined}/>}<small>{form.applyMethod==='WHATSAPP'?t('Gunakan kode negara, tanpa spasi atau tanda hubung.','Use the country code, without spaces or hyphens.'):t('Pastikan tujuan lamaran aktif dan benar.','Make sure the application destination is active and correct.')}</small></label>}
     </div>
     <div className="hk-job-stage" hidden={step!==4}>
     {isCompany&&<DraftReview en={en} issues={[...issues,...masterIssues]} titles={stepTitles} go={go}/>}
      <div className="hk-job-media-grid">{!isCompany&&<MediaField label={t('Logo perusahaan','Company logo')} en={en} url={form.logoUrl} file={media.logo} disabled={busy} onChange={v=>setMedia(m=>({...m,logo:v}))}/>}<MediaField kind="flyer" label={t('Flyer lowongan','Recruitment flyer')} en={en} url={form.flyerUrl} file={media.flyer} disabled={busy} onChange={v=>setMedia(m=>({...m,flyer:v}))}/></div>
      {isCompany&&<p className="hk-job-note">{t('Logo diambil otomatis dari profil perusahaan.','The company profile logo is used automatically.')}</p>}
      <button type="button" className="lb-button lb-outline" aria-expanded={preview} onClick={()=>setPreview(v=>!v)}><Eye size={16}/>{preview?t('Tutup pratinjau','Close preview'):t('Pratinjau lengkap','Full preview')}</button>{preview&&<section className="hk-job-summary-card" aria-label={t('Pratinjau informasi lowongan','Job information preview')}><h3>{form.title||t('Judul belum diisi','Title not entered')}</h3><p>{form.companyName||t('Profil perusahaan','Company profile')} · {form.city||form.regencyCode||'—'}</p><p>{jobChoices.employmentType[form.employmentType]?.[en?1:0]||'—'} · {jobChoices.workMode[form.workMode]?.[en?1:0]||'—'}</p>{(form.salaryMin||form.salaryMax)&&<p>{[form.salaryMin,form.salaryMax].filter(Boolean).map(n=>'Rp'+Number(n).toLocaleString('id-ID')).join(' – ')} / {t('bulan','month')}</p>}<h4>{t('Deskripsi pekerjaan','Job description')}</h4><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{summaryText||'—'}</p><h4>{t('Kualifikasi','Requirements')}</h4><p style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{summaryRequirements||'—'}</p><h4>{t('Cara melamar','How to apply')}</h4><p style={{overflowWrap:'anywhere'}}>{uiLabel(form.applyMethod,en)}{form.applyMethod!=='INTERNAL'&&form.applyTarget?' · '+form.applyTarget:''}</p><p className="lb-muted">{t('Pratinjau teks; tampilan publik akhir dapat berbeda.','Text preview; final public layout may differ.')}</p></section>}<p className="hk-job-note">{t('Periksa ringkasan dan simpan setelah data lengkap. Menyimpan tidak otomatis menerbitkan lowongan.','Review the summary and save when complete. Saving does not automatically publish the job.')}</p>
     </div>
    </fieldset>
    {currentIssues.length>0&&<div className="hk-job-validation hk-job-inline-validation" role="alert"><strong>{t('Periksa isian pada tahap ini','Review this step')}</strong>{currentIssues.map(i=><button key={i.key} type="button" disabled={busy} onClick={()=>focusIssue(i)}>{i.label}: {i.message}</button>)}</div>}
    <footer className="hk-job-card-footer"><div>{step>0?<button type="button" className="lb-button lb-outline" disabled={busy} onClick={()=>go(step-1)}><ArrowLeft size={16}/>{t('Kembali','Back')}</button>:<Link className="lb-button lb-outline" to={base} aria-disabled={busy} onClick={e=>{if(busy)e.preventDefault()}}>{t('Batal','Cancel')}</Link>}</div>{step<jobSteps.length-1?<button type="button" className="lb-button" disabled={busy} onClick={next}>{t('Lanjut','Next')}<ArrowRight size={16}/></button>:<button type="submit" className="lb-button" disabled={busy}><Save size={16}/>{busy?t('Menyimpan…','Saving…'):isCompany?t('Simpan ke Lowongan Saya','Save to My jobs'):t('Simpan lowongan','Save job')}</button>}</footer>
   </section>
   <aside className="hk-job-summary" aria-label={t('Ringkasan lowongan','Job summary')}>
    <div className="hk-job-summary-heading"><h3><Eye size={18}/>{t('Ringkasan lowongan','Job summary')}</h3><span>{t('Pratinjau','Preview')}</span></div>
    <div className="hk-job-summary-card"><span className="hk-job-summary-kicker">{t('Posisi','Position')}</span><h4>{form.title||t('Judul lowongan Anda','Your job title')}</h4><p>{isCompany?(form.companyName||t('Profil perusahaan Anda','Your company profile')):(form.companyName||t('Nama perusahaan','Company name'))}</p><div className="hk-job-summary-tags">{[jobChoices.employmentType[form.employmentType],jobChoices.workMode[form.workMode]].filter(Boolean).map((v,i)=><span key={i}>{v[en?1:0]}</span>)}</div><dl><div><dt>{t('Lokasi','Location')}</dt><dd>{form.provinceCode&&form.regencyCode?t('Wilayah dipilih','Region selected'):t('Belum dipilih','Not selected')}</dd></div><div><dt>{t('Pendidikan','Education')}</dt><dd>{education[form.educationLevel]?.[en?1:0]||t('Tidak ditentukan','Not specified')}</dd></div><div><dt>{t('Cara melamar','How to apply')}</dt><dd>{jobChoices.applyMethod[form.applyMethod]?.[en?1:0]||'—'}</dd></div></dl><h5>{t('Deskripsi','Description')}</h5><p className="hk-job-summary-text">{truncate(summaryText)||t('Deskripsi belum diisi.','Description is empty.')}</p><h5>{t('Kualifikasi','Requirements')}</h5><p className="hk-job-summary-text">{truncate(summaryRequirements)||t('Kualifikasi belum diisi.','Requirements are empty.')}</p><div className="hk-job-summary-media"><ImagePlus size={17}/>{isCompany?t('Logo profil perusahaan','Company profile logo'):hasMedia('logo')?t('Logo tersedia','Logo selected'):t('Tanpa logo','No logo')} · {hasMedia('flyer')?t('Flyer tersedia','Flyer selected'):t('Tanpa flyer','No flyer')}</div></div>
    <div className="hk-job-progress"><div><strong>{t('Kelengkapan isian','Required information')}</strong><span>{completeCount}/4</span></div><progress value={completeCount} max={4} aria-label={t('Kelengkapan informasi wajib','Required information progress')}/><p>{t('Lengkapi informasi wajib. Media bersifat opsional.','Complete the required information. Media is optional.')}</p></div>
   </aside>
  </div>
 </form>;
}
