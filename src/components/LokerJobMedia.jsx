import {useEffect,useRef,useState} from 'react';
import {ImagePlus,X,ZoomIn} from 'lucide-react';
import {mediaSrc,cardMediaSrc} from '../utils/lokerMedia';
import {validPublicMediaFile} from '../utils/lokerMediaLimits.mjs';
export function ZoomImage({src,alt,className='',en=false}){const dialog=useRef(null);const [failed,setFailed]=useState(false),[zoomed,setZoomed]=useState(false);useEffect(()=>setFailed(false),[src]);if(!src||failed)return null;return <><button type="button" className={'lb-zoom-image '+className} aria-label={(en?'Enlarge ':'Perbesar ')+alt} onClick={()=>{dialog.current?.showModal();setZoomed(true)}}><img src={/^(?:lb-job-logo|lb-job-flyer-thumb|lb-directory-logo)$/.test(className)?cardMediaSrc(src):mediaSrc(src)} alt={alt} loading="lazy" decoding="async" onError={()=>setFailed(true)}/><span className="lb-image-zoom"><ZoomIn size={16}/></span></button><dialog ref={dialog} className="lb-media-dialog" onClose={()=>setZoomed(false)} onClick={e=>{if(e.target===e.currentTarget)dialog.current.close()}}><div className="lb-media-dialog-inner"><button type="button" className="lb-button lb-outline" aria-label={en?'Close':'Tutup'} onClick={()=>dialog.current.close()}><X size={19}/></button>{zoomed&&<img src={mediaSrc(src)} alt={alt} decoding="async"/>}</div></dialog></>}
export function MediaField({label,url,file,onChange,en=false,disabled=false,kind='logo'}){
 const [preview,setPreview]=useState('');const [error,setError]=useState('');
 useEffect(()=>{if(!file){setPreview('');return;}const object=URL.createObjectURL(file);setPreview(object);return()=>URL.revokeObjectURL(object)},[file]);
 const current=file===null?'':preview||url,flyer=kind==='flyer';
 const guidance=flyer?(en?'Recommended: 1080 × 1350 px (portrait, 4:5). Other ratios are accepted.':'Ideal: 1080 × 1350 px (potret, 4:5). Rasio lain tetap dapat digunakan.'):(en?'Recommended: 512 × 512 px (square, 1:1). Use a clear logo with enough margins.':'Ideal: 512 × 512 px (persegi, 1:1). Gunakan logo yang jelas dengan ruang tepi cukup.');
 return <section className="lb-panel lb-job-media-field">
   <div className="lb-media-heading"><h3>{label}</h3><span className="lb-media-optional">{en?'Optional':'Opsional'}</span></div>
   <p className="lb-muted lb-media-guide">{flyer?(en?'No flyer? You can still publish a job with a written description and requirements.':'Tidak memiliki poster lowongan? Lowongan tetap dapat diterbitkan dengan deskripsi dan kualifikasi tertulis.'):(en?'A logo helps readers recognize the company.':'Logo membantu pengunjung mengenali perusahaan.')}</p>
   {current?<ZoomImage src={current} alt={label} en={en} className={'lb-media-edit-preview '+(flyer?'lb-media-edit-flyer':'lb-media-edit-logo')}/>:<div className="lb-media-empty"><ImagePlus size={28} aria-hidden="true"/><span>{en?'No image selected':'Belum ada gambar'}</span></div>}
   <div className="lb-media-spec"><span>{guidance}</span><small>JPG / JPEG, PNG, WebP · {en?'Max':'Maksimal'} 3 MB {en?'per image':'per gambar'}</small></div>
   <label className="lb-media-input lb-media-picker"><ImagePlus size={20} aria-hidden="true"/><span>{current?(en?'Change image':'Ganti gambar'):(en?'Choose image':'Pilih gambar')}</span><input aria-label={label} type="file" accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={e=>{const next=e.target.files?.[0];e.target.value='';if(!next)return;if(!validPublicMediaFile(next)){setError(en?'Choose a JPG, PNG or WebP image, max 3 MB.':'Pilih gambar JPG, PNG atau WebP, maksimal 3 MB.');return;}setError('');onChange(next);}}/></label>
   {file&&<small className="lb-muted lb-media-filename">{file.name} · {Math.ceil(file.size/1024)} KB</small>}
   {current&&<button type="button" className="lb-button lb-outline" disabled={disabled} onClick={()=>{setError('');onChange(null)}}>{en?'Remove image':'Hapus gambar'}</button>}
   {error&&<p role="alert" className="lb-error">{error}</p>}
   <small className="lb-muted">{en?'Public images only. Do not upload private identity documents.':'Khusus gambar publik. Jangan unggah dokumen identitas pribadi.'}</small>
 </section>;
}
export async function saveMedia(api,base,files){for(const [kind,file] of Object.entries(files)){if(file===undefined)continue;const url=base+'/'+kind;if(file===null){await api.delete(url);continue;}if(!validPublicMediaFile(file))throw new Error('Gambar JPG, PNG atau WebP maksimal 3 MB / max 3 MB.');const body=new FormData();body.append('image',file);await api.post(url,body,{timeout:120000});}}
