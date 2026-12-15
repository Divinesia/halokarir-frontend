import {manualSaveLabel} from '../utils/draftEditorV5033.mjs';
import {useEffect,useId,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Check,Eye,FileText,LockKeyhole,RefreshCw,Settings2} from 'lucide-react';
import LokerFormDialog from './LokerFormDialog';
import '../styles/LetterEditorUltraClean.css';

// Presentation only: the parent owns the document, all field values, and save.
export default function LetterEditorLayout({en,title,onTitle,busy,dirty,ready,onSave,onSync,error,settingsSummary,attachmentCount,emailMode,settings,attachments,sender,recipient,content,signing,previewMeta,preview,cv=false,customSteps,issues=[],showIssues=false,onIssue,onSaveDraft,focusIssue,reviewItems=[],pdfPrice,onSaved}){
 const [step,setStep]=useState(0),[view,setView]=useState('edit'),[drawer,setDrawer]=useState(null),[zoom,setZoom]=useState(100);
 const root=useRef(null),heading=useRef(null),alertRef=useRef(null),handled=useRef(null),id=useId();
 const copy=(id,enText)=>en?enText:id;
 const baseSteps=customSteps||[
  {name:copy('Pengirim','Sender'),heading:copy('Data Pengirim','Sender details'),description:copy('Identitas dan kontak Anda dalam surat.','Your identity and contact details in the letter.'),body:sender},
  {name:copy('Tujuan','Recipient'),heading:copy('Tujuan Surat','Recipient details'),description:copy('Tentukan penerima dan perusahaan atau instansi tujuan.','Specify the recipient and destination company or institution.'),body:recipient},
  {name:copy('Isi Surat','Letter body'),heading:copy('Isi & Detail Surat','Letter content'),description:copy('Lengkapi perihal dan isi surat. Gunakan contoh jika diperlukan.','Complete the subject and body, or start from an example.'),body:content},
  {name:emailMode?copy('Penutup','Closing'):copy('Tanda Tangan','Signature'),heading:emailMode?copy('Penutup Surat','Letter closing'):copy('Penutup & Tanda Tangan','Closing & signature'),description:copy('Periksa salam penutup dan lengkapi bagian akhir surat.','Review the closing and complete the final details.'),body:signing},
 ];
 const attachmentStep={name:copy('Lampiran','Attachments'),heading:copy('Lampiran Dokumen','Document attachments'),description:copy('Tahap pengisian terakhir. Lampiran bersifat opsional.','Final input step. Attachments are optional.'),body:attachments};
 const steps=[...baseSteps,attachmentStep,{name:copy('Tinjau','Review'),heading:copy('Tinjau & Unduh','Review & download'),description:copy('Periksa pratinjau dan isian sebelum menyimpan.','Check the preview and required fields before saving.'),body:<div className="hk-doc-review"><div className="hk-doc-review-attachments"><span>{copy('Lampiran PDF','PDF attachments')}: {attachmentCount||0}</span><button type="button" className="lb-doc-helper" disabled={busy} onClick={()=>go(baseSteps.length)}>{copy('Periksa lampiran','Review attachments')}</button></div><p>{copy('Membuat, menyimpan dan melihat pratinjau gratis.','Creating, saving and previewing are free.')}</p><p className="hk-doc-price-summary">{copy('Harga unduh PDF: ','PDF download price: ')}<strong>{pdfPrice||copy('Belum tersedia','Unavailable')}</strong></p>{reviewItems.length>0?<><strong>{copy('Lengkapi sebelum mengunduh','Complete before downloading')}</strong><ul>{reviewItems.map((item,i)=><li key={i}><button type="button" className="lb-doc-helper" disabled={busy} onClick={()=>go(item.step)}>{item.label} →</button></li>)}</ul><p className="lb-muted">{copy('Anda boleh menyimpan draf untuk dilanjutkan nanti.','You can save a draft and continue later.')}</p></>:<p>{copy('Isian utama sudah terisi. Simpan untuk pemeriksaan akhir sistem.','Main fields are filled. Save for the final system check.')}</p>}<button type="button" className="lb-button lb-outline" onClick={()=>changeView('preview')}><Eye size={16}/>{copy('Lihat pratinjau A4','View A4 preview')}</button></div>}];
 const go=(i)=>{setStep(i);setView('edit');requestAnimationFrame(()=>{heading.current?.focus({preventScroll:true});heading.current?.scrollIntoView({block:'nearest'})});};
 // The target field is mounted after the step changes; focus it then.
 useEffect(()=>{
  if(!focusIssue)return;
  setStep(focusIssue.step);setView('edit');
 },[focusIssue]);
 useEffect(()=>{
  if(!focusIssue||handled.current===focusIssue||step!==focusIssue.step||view!=='edit')return;
  const frame=requestAnimationFrame(()=>{
   const el=root.current?.querySelector(`[data-letter-field="${focusIssue.field}"]`);
   if(!el)return;
   handled.current=focusIssue;
   el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
   try{el.setSelectionRange(focusIssue.start,focusIssue.end)}catch{/* unsupported input type */}
  });return()=>cancelAnimationFrame(frame);
 },[focusIssue,step,view]);
 useEffect(()=>{
  if(!showIssues||!alertRef.current)return;
  alertRef.current.focus({preventScroll:true});alertRef.current.scrollIntoView({block:'start'});
 },[showIssues]);
 const editLabel=cv?copy('Edit CV','Edit CV'):copy('Edit Surat','Edit letter');
 const changeView=v=>{setView(v);requestAnimationFrame(()=>root.current?.scrollIntoView({block:'nearest'}));};
 const saveText=busy?copy('Menyimpan…','Saving…'):copy('Simpan','Save');
 const saveButton=(extra='')=><button type="button" className={'lb-button hk-letter-save '+extra} disabled={busy||!dirty} onClick={onSave}><Check size={17} aria-hidden="true"/>{saveText}</button>;
 return <div className="hk-letter-shell" ref={root}>
  <header className="hk-letter-header">
   <div className="hk-letter-title"><label htmlFor={id+'-title'}>{copy('Nama dokumen','Document name')}</label><input type="text" id={id+'-title'} value={title} onChange={e=>onTitle(e.target.value)} disabled={busy} maxLength={150} placeholder={cv?copy('Nama CV','CV name'):copy('Nama surat','Letter name')}/></div>
   <div className="hk-letter-header-actions"><span className="hk-letter-state" data-dirty={dirty} data-busy={busy} role="status"><span aria-hidden="true"/>{manualSaveLabel({en,busy,dirty})}</span>{saveButton('hk-letter-desktop-save')}</div>
  </header>
  {error&&<p className="lb-error" role="alert">{error}</p>}
  {showIssues&&issues.length>0&&<section className="hk-placeholder-alert" ref={alertRef} tabIndex={-1} aria-label={copy('Isian surat belum lengkap','Incomplete letter fields')}>
   <div role="alert"><strong>{copy('Ada bagian surat yang belum diisi','Some letter fields still need your attention')} ({issues.length})</strong><p>{copy('Klik bagian di bawah untuk memilih teks yang harus diganti. Surat belum siap diunduh.','Select an item below to locate the text to replace. The letter is not ready to download.')}</p></div>
   <div className="hk-placeholder-issues">{issues.map(issue=><button type="button" key={issue.field+':'+issue.start} onClick={()=>onIssue(issue)} disabled={busy}><span>{issue.label}{issue.field==='body'?` · ${copy('Baris','Line')} ${issue.line}`:''}</span><mark className="hk-placeholder-mark">{issue.text}</mark></button>)}</div>
   <div className="hk-placeholder-actions"><button type="button" className="lb-button lb-outline" disabled={busy} onClick={onSaveDraft}>{copy('Simpan sebagai draf','Save as draft')}</button><button type="button" className="lb-button" disabled={busy} onClick={()=>onIssue(issues[0])}>{copy('Lengkapi isian','Complete fields')}</button></div>
  </section>}
  <div className="hk-letter-view-switch" role="group" aria-label={copy('Tampilan editor','Editor view')}>
   <button type="button" aria-pressed={view==='edit'} onClick={()=>changeView('edit')}><FileText size={16}/>{editLabel}</button>
   <button type="button" aria-pressed={view==='preview'} onClick={()=>changeView('preview')}><Eye size={16}/>{copy('Pratinjau A4','A4 preview')}</button>
  </div>
  <div className="hk-letter-workspace" data-view={view}>
   <section className="hk-letter-editor-pane" aria-label={cv?copy('Editor CV','CV editor'):copy('Editor surat','Letter editor')}>
    <div className="hk-letter-tools">
     <button type="button" className="hk-letter-tool hk-letter-settings-tool" disabled={busy} onClick={()=>setDrawer('settings')} aria-haspopup="dialog"><Settings2 size={18}/><span><strong>{cv?copy('Pengaturan CV','CV settings'):copy('Pengaturan surat','Letter settings')}</strong><small>{settingsSummary}</small></span></button>
     {onSync&&<button type="button" className="hk-letter-sync lb-doc-helper" disabled={busy} onClick={onSync}><RefreshCw size={16}/>{copy('Sinkronkan profil','Sync profile')}</button>}
    </div>
    <nav className="hk-letter-steps" data-letter={!cv} data-formal={cv&&baseSteps.length===5} data-review="true" aria-label={copy('Tahapan pengisian dokumen','Document editing steps')}>
     {steps.map((item,i)=><button key={i} type="button" disabled={busy} aria-current={step===i?'step':undefined} onClick={()=>go(i)}><span className="hk-letter-step-index" aria-hidden="true">{i+1}</span><span>{item.name}{i===baseSteps.length&&attachmentCount>0&&<small className="hk-letter-attachment-count"> ({attachmentCount})</small>}</span>{issues.some(issue=>issue.step===i)&&<span className="hk-placeholder-step-count" aria-label={copy('Isian belum lengkap','Incomplete fields')}>{issues.filter(issue=>issue.step===i).length}</span>}</button>)}
    </nav>
    <section className="hk-letter-card lb-form" aria-labelledby={id+'-step'}>
     <div className="hk-letter-card-heading"><div><h2 id={id+'-step'} ref={heading} tabIndex={-1}>{steps[step].heading}</h2><p>{steps[step].description}</p></div><span className="hk-letter-step-caption">{copy('Langkah','Step')} {step+1}/{steps.length}</span></div>
     <fieldset className="hk-letter-fields" disabled={busy} inert={busy||undefined}>{steps[step].body}</fieldset>
     <div className="hk-letter-step-footer">
      {step>0?<button type="button" className="lb-button lb-outline" disabled={busy} onClick={()=>go(step-1)}><ArrowLeft size={16}/>{copy('Kembali','Back')}</button>:<span/>}
      {step<steps.length-1?<button type="button" className="lb-button" disabled={busy} onClick={()=>go(step+1)}>{step===baseSteps.length?(attachmentCount>0?copy('Tinjau dokumen','Review document'):copy('Lanjut tanpa lampiran','Continue without attachments')):copy('Lanjut','Next')}<ArrowRight size={16}/></button>:<div className="hk-doc-final-actions">{dirty?(reviewItems.length>0?<button type="button" className="lb-button" disabled={busy} onClick={onSaveDraft}>{copy('Simpan draf','Save draft')}</button>:<button type="button" className="lb-button" disabled={busy} onClick={onSave}>{copy('Simpan & lanjut','Save & continue')}</button>):<button type="button" className="lb-button" disabled={busy||!onSaved} onClick={onSaved}>{ready?copy('Lanjut ke unduhan','Continue to download'):copy('Lihat dokumen tersimpan','View saved document')}</button>}</div>}
     </div>
    </section>
   </section>
   <aside className="hk-letter-preview-pane" aria-label={copy('Pratinjau langsung','Live preview')}>
    <div className="hk-letter-preview-heading"><h2><Eye size={18}/>{copy('Pratinjau Langsung','Live preview')}</h2><span>{previewMeta}</span></div>
    <div className="hk-letter-preview-scroll" data-zoomed={zoom>100}>
     <div className="hk-letter-preview-inner" style={{width:`${zoom}%`}}>{preview}</div>
    </div>
    <div className="hk-letter-zoom" role="group" aria-label={copy('Perbesaran pratinjau','Preview zoom')}>
     <button type="button" disabled={zoom===100} aria-label={copy('Perkecil pratinjau','Zoom out')} onClick={()=>setZoom(z=>Math.max(100,z-20))}>−</button>
     <button type="button" aria-label={copy('Kembalikan ukuran pratinjau','Reset preview zoom')} onClick={()=>setZoom(100)}>{zoom}%</button>
     <button type="button" disabled={zoom===180} aria-label={copy('Perbesar pratinjau','Zoom in')} onClick={()=>setZoom(z=>Math.min(180,z+20))}>+</button>
    </div>
    <p className="hk-letter-private"><LockKeyhole size={15}/>{copy('Pratinjau privat. Harga PDF: ','Private preview. PDF price: ')}{pdfPrice||copy('Belum tersedia','Unavailable')}</p>
   </aside>
  </div>
  <div className="hk-letter-mobile-actions"><button type="button" className="lb-button lb-outline" onClick={()=>changeView(view==='edit'?'preview':'edit')}>{view==='edit'?<Eye size={17}/>:<ArrowLeft size={17}/>} {view==='edit'?copy('Pratinjau A4','A4 preview'):editLabel}</button>{saveButton()}</div>
  {drawer&&<LokerFormDialog presentation="drawer" en={en} busy={busy} onClose={()=>setDrawer(null)} title={cv?copy('Pengaturan CV','CV settings'):copy('Pengaturan Surat','Letter settings')} description={cv?copy('Atur template, bahasa, font, fokus dan bagian CV.','Choose template, language, font, CV focus and sections.'):copy('Atur format, bahasa, template, dan tipografi.','Choose format, language, template, and typography.')}><div className="hk-letter-drawer lb-form">{settings}<div className="hk-letter-drawer-footer"><button type="button" className="lb-button" onClick={()=>setDrawer(null)} disabled={busy}>{copy('Selesai','Done')}</button></div></div></LokerFormDialog>}
 </div>;
}
