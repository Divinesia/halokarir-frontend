import {typographyStyle} from '../utils/documentTypography.mjs';
import {useEffect,useRef,useState} from 'react';
import api from '../api/axios';
import {attachmentMargin,A4_WIDTH_PT,previewAttachmentSize,previewAttachmentIds} from '../utils/documentAttachmentPreview.mjs';

function AttachmentPage({id,index,title,en,docType,docLanguage,fontStyle}){
 const [url,setUrl]=useState(''),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0),[natural,setNatural]=useState(null),[area,setArea]=useState({width:0,height:0});
 const areaRef=useRef(null);
 useEffect(()=>{
  const controller=new AbortController();let active=true,objectUrl;
  setUrl('');setFailed(false);setNatural(null);
  api.get(`/loker/vault/${id}/image`,{responseType:'blob',signal:controller.signal}).then(({data})=>{
   if(!active)return;
   if(data?.type!=='image/jpeg')throw Error('Invalid image');
   objectUrl=URL.createObjectURL(data);setUrl(objectUrl);
  }).catch(()=>{if(active)setFailed(true)});
  return()=>{active=false;controller.abort();if(objectUrl)URL.revokeObjectURL(objectUrl)};
 },[id,retry]);
 useEffect(()=>{
  const node=areaRef.current;if(!node)return;
  const measure=()=>{const {width,height}=node.getBoundingClientRect();setArea(old=>old.width===width&&old.height===height?old:{width,height})};
  measure();if(typeof ResizeObserver!=='undefined'){const observer=new ResizeObserver(measure);observer.observe(node);return()=>observer.disconnect()}
  window.addEventListener('resize',measure);return()=>window.removeEventListener('resize',measure);
 },[]);
 const size=natural&&previewAttachmentSize(natural.width,natural.height,area.width,area.height,docType);
 return <section className="hk-preview-sheet" aria-label={`${en?'Attachment':'Lampiran'} ${index+1}`}>
  <div className="hk-preview-page-label">{en?'Attachment':'Lampiran'} {index+1}</div>
  <div className="hk-preview-attachment-paper" style={{...fontStyle,'--attachment-margin':`${attachmentMargin(docType)/A4_WIDTH_PT*100}%`}}>
   <div className="hk-preview-attachment-title">{docLanguage==='en'?'Attachment':'Lampiran'} {index+1}: {title||`#${id}`}</div>
   <div ref={areaRef} className="hk-preview-attachment-image-area">
    {failed?<div className="hk-preview-attachment-message" role="status"><p>{en?'Attachment unavailable. It may have been removed or could not be loaded.':'Lampiran tidak tersedia. Berkas mungkin telah dihapus atau gagal dimuat.'}</p><button type="button" className="lb-button lb-outline" onClick={()=>setRetry(v=>v+1)}>{en?'Retry':'Coba lagi'}</button></div>:<>
     {(!url||!size)&&<p className="hk-preview-attachment-message" role="status">{en?'Loading attachment…':'Memuat lampiran…'}</p>}
     {url&&<img src={url} alt={title||`${en?'Attachment':'Lampiran'} ${index+1}`} draggable={false} onLoad={e=>setNatural({width:e.currentTarget.naturalWidth,height:e.currentTarget.naturalHeight})} onError={()=>setFailed(true)} style={size?{width:size.width,height:size.height}:{width:0,height:0,visibility:'hidden'}}/>}
    </>}
   </div>
   <div className="hk-preview-attachment-watermark" aria-hidden="true">HALOKARIR · PREVIEW</div>
  </div>
 </section>
}
export default function DocumentAttachmentPreview({doc,en}){
 const ids=previewAttachmentIds(doc.data),hasAttachments=ids.length>0,selectionKey=ids.slice().sort((a,b)=>a-b).join(',');
 const [titles,setTitles]=useState({}),[metaFailed,setMetaFailed]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{
  if(!hasAttachments)return;
  const controller=new AbortController();let active=true;
  setMetaFailed(false);
  api.get('/loker/vault',{signal:controller.signal}).then(({data})=>{if(active)setTitles(Object.fromEntries((data.items||[]).map(item=>[item.id,item.title])))}).catch(()=>{if(active)setMetaFailed(true)});
  return()=>{active=false;controller.abort()};
 },[hasAttachments,selectionKey,retry]);
 if(!hasAttachments)return null;
 return <section className="hk-preview-attachments" aria-label={en?'Attachment pages':'Halaman lampiran'}>
  <div className="hk-preview-attachments-heading"><strong>{en?'Attachment pages':'Halaman lampiran'} · {ids.length}</strong><p className="lb-muted">{en?'One image per A4 page, in the selected order. Small images are not enlarged.':'Satu gambar per lembar A4, sesuai urutan pilihan. Gambar kecil tidak diperbesar.'}</p>{metaFailed&&<button type="button" className="lb-button lb-outline" onClick={()=>setRetry(v=>v+1)}>{en?'Reload attachment names':'Muat ulang nama lampiran'}</button>}</div>
  {ids.map((id,index)=><AttachmentPage key={id} id={id} index={index} title={titles[id]} en={en} docType={doc.type} docLanguage={doc.language} fontStyle={typographyStyle(doc)}/>)}
 </section>
}
