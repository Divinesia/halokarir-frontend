import {useEffect,useRef,useState} from 'react';
import {ImagePlus,X,ZoomIn,Trash2,RefreshCw} from 'lucide-react';
import {mediaSrc,cardMediaSrc} from '../utils/lokerMedia';
import {validPublicMediaFile} from '../utils/lokerMediaLimits.mjs';
export function ZoomImage({src,alt,className='',en=false}){const dialog=useRef(null);const [failed,setFailed]=useState(false),[zoomed,setZoomed]=useState(false);useEffect(()=>setFailed(false),[src]);if(!src)return null;if(failed)return className==='lb-media-edit-preview'?<div className="lb-media-empty" role="status">{en?'Image preview unavailable':'Pratinjau gambar tidak tersedia'}</div>:null;return <><button type="button" className={'lb-zoom-image '+className} aria-label={(en?'Enlarge ':'Perbesar ')+alt} onClick={()=>{dialog.current?.showModal();setZoomed(true)}}><img src={/^(?:lb-job-logo|lb-job-flyer-thumb|lb-directory-logo)$/.test(className)?cardMediaSrc(src):mediaSrc(src)} alt={alt} loading="lazy" fetchPriority={/^(?:lb-job-logo|lb-job-flyer-thumb|lb-directory-logo)$/.test(className)?'low':'auto'} decoding="async" onError={()=>setFailed(true)}/><span className="lb-image-zoom"><ZoomIn size={16}/></span></button><dialog ref={dialog} className="lb-media-dialog" onClose={()=>setZoomed(false)} onClick={e=>{if(e.target===e.currentTarget)dialog.current.close()}}><div className="lb-media-dialog-inner"><button type="button" className="lb-button lb-outline" aria-label={en?'Close':'Tutup'} onClick={()=>dialog.current.close()}><X size={19}/></button>{zoomed&&<img src={mediaSrc(src)} alt={alt} decoding="async"/>}</div></dialog></>}
export function MediaField({label,url,file,onChange,en=false,disabled=false,kind='logo'}){
 const [preview,setPreview]=useState('');const [error,setError]=useState('');const picker=useRef(null);
 useEffect(()=>{if(!file){setPreview('');return;}const object=URL.createObjectURL(file);setPreview(object);return()=>URL.revokeObjectURL(object)},[file]);
 const current=file===null?'':file?preview:url,flyer=kind==='flyer';
 const pick=()=>{if(!disabled)picker.current?.click()};
 const change=e=>{const next=e.target.files?.[0];e.target.value='';if(!next)return;if(!validPublicMediaFile(next)){setError(en?'Choose a JPG, PNG or WebP image, max 3 MB.':'Pilih gambar JPG, PNG atau WebP, maksimal 3 MB.');return;}setError('');onChange(next);};
 return <section className="lb-panel lb-job-media-field hk-media-compact">
  <div className="lb-media-heading"><h3>{label}</h3><span className="lb-media-optional">{en?'Optional':'Opsional'}</span></div>
  <input ref={picker} type="file" hidden aria-label={label} accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={change}/>
  <div className="hk-media-tile">{current?<><ZoomImage key={current} src={current} alt={label} en={en} className="lb-media-edit-preview"/><div className="hk-media-tile-actions"><button type="button" disabled={disabled} onClick={pick}><RefreshCw size={16}/>{en?'Change':'Ganti'}</button><button type="button" disabled={disabled} onClick={()=>{setError('');onChange(null)}}><Trash2 size={16}/>{en?'Remove':'Hapus'}</button></div></>:<button type="button" className="hk-media-select" disabled={disabled} onClick={pick}><ImagePlus size={26}/><strong>{en?'Choose image':'Pilih gambar'}</strong><small>{en?'Tap to select':'Ketuk untuk memilih'}</small></button>}</div>
  {file&&<small className="lb-muted lb-media-filename">{file.name} · {Math.ceil(file.size/1024)} KB</small>}
  <small className="lb-muted">{en?'Recommended':'Ideal'}: {flyer?'1080 × 1350 px (4:5)':'512 × 512 px (1:1)'} · JPG, PNG, WebP · {en?'Max':'Maks.'} 3 MB.</small>
  {error&&<p role="alert" className="lb-error">{error}</p>}
  <small className="lb-muted">{en?'Public images only.':'Khusus gambar publik. Jangan unggah dokumen pribadi.'}</small>
 </section>;
}
export async function saveMedia(api,base,files){for(const [kind,file] of Object.entries(files)){if(file===undefined)continue;const url=base+'/'+kind;if(file===null){await api.delete(url);continue;}if(!validPublicMediaFile(file))throw new Error('Gambar JPG, PNG atau WebP maksimal 3 MB / max 3 MB.');const body=new FormData();body.append('image',file);await api.post(url,body,{timeout:120000});}}
