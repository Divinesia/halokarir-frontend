import {useState} from 'react';
import {Copy,Share2} from 'lucide-react';
import {articleShareLinks} from '../utils/articleSharing.mjs';
import '../styles/ArticleShare.css';

export default function ArticleShare({en=false,path,title}) {
 const {url,links}=articleShareLinks(path,window.location.origin,title);
 const [status,setStatus]=useState(''),[manual,setManual]=useState(false);
 const copy=async()=>{try{if(!navigator.clipboard?.writeText)throw Error();await navigator.clipboard.writeText(url);setManual(false);setStatus(en?'Link copied.':'Tautan disalin.');}catch{setManual(true);setStatus(en?'Select and copy the link below.':'Pilih dan salin tautan di bawah.');}};
 const native=async()=>{try{await navigator.share({title,url});setStatus(en?'Shared.':'Dibagikan.');}catch(e){if(e.name!=='AbortError')await copy();}};
 if(!url)return null;
 return <div className="hk-article-share"><span className="hk-share-label">{en?'Share article':'Bagikan artikel'}</span><div className="hk-share-actions">{links.map(link=><a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={(en?'Share on ':'Bagikan ke ')+link.name}>{link.name}</a>)}<button type="button" onClick={copy}><Copy size={16} aria-hidden="true"/>{en?'Copy link':'Salin tautan'}</button>{typeof navigator.share==='function'&&<button type="button" onClick={native}><Share2 size={16} aria-hidden="true"/>{en?'More':'Lainnya'}</button>}</div>{manual&&<input aria-label={en?'Article link':'Tautan artikel'} value={url} readOnly onFocus={e=>e.currentTarget.select()}/>}<small role="status" aria-live="polite">{status}</small></div>;
}
