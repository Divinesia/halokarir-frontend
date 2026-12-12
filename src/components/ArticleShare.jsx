import {useState} from 'react';
import {Check, Copy, Share2} from 'lucide-react';
import {articleShareLinks} from '../utils/articleSharing.mjs';
import '../styles/ArticleShare.css';

// Brand SVG paths: Font Awesome Free, Fonticons, Inc. (https://fontawesome.com).
// Icons licensed CC BY 4.0: https://creativecommons.org/licenses/by/4.0/.
// Paths embedded unchanged; size and color adapted by CSS. Brand marks belong to their owners.
const brands = {
  "WhatsApp": {
    "viewBox": "0 0 448 512",
    "d": "M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-32.6-16.3-54-29.1-75.5-66-5.7-9.8 5.7-9.1 16.3-30.3 1.8-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 35.2 15.2 49 16.5 66.6 13.9 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z"
  },
  "Facebook": {
    "viewBox": "0 0 320 512",
    "d": "M80 299.3V512H196V299.3h86.5l18-97.8H196V166.9c0-51.7 20.3-71.5 72.7-71.5c16.3 0 29.4 .4 37 1.2V7.9C291.4 4 256.4 0 236.2 0C129.3 0 80 50.5 80 159.4v42.1H14v97.8H80z"
  },
  "X": {
    "viewBox": "0 0 512 512",
    "d": "M389.2 48h70.6L305.6 224.2 487 464H345L233.7 318.6 106.5 464H35.8L200.7 275.5 26.8 48H172.4L272.9 180.9 389.2 48zM364.4 421.8h39.1L151.1 88h-42L364.4 421.8z"
  },
  "LinkedIn": {
    "viewBox": "0 0 448 512",
    "d": "M100.28 448H7.4V148.9h92.88zM53.79 108.1C24.09 108.1 0 83.5 0 53.8a53.79 53.79 0 0 1 107.58 0c0 29.7-24.1 54.3-53.79 54.3zM447.9 448h-92.68V302.4c0-34.7-.7-79.2-48.29-79.2-48.29 0-55.69 37.7-55.69 76.7V448h-92.78V148.9h89.08v40.8h1.3c12.4-23.5 42.69-48.3 87.88-48.3 94 0 111.28 61.9 111.28 142.3V448z"
  },
  "Telegram": {
    "viewBox": "0 0 496 512",
    "d": "M248,8C111.033,8,0,119.033,0,256S111.033,504,248,504,496,392.967,496,256,384.967,8,248,8ZM362.952,176.66c-3.732,39.215-19.881,134.378-28.1,178.3-3.476,18.584-10.322,24.816-16.948,25.425-14.4,1.326-25.338-9.517-39.287-18.661-21.827-14.308-34.158-23.215-55.346-37.177-24.485-16.135-8.612-25,5.342-39.5,3.652-3.793,67.107-61.51,68.335-66.746.153-.655.3-3.1-1.154-4.384s-3.59-.849-5.135-.5q-3.283.746-104.608,69.142-14.845,10.194-26.894,9.934c-8.855-.191-25.888-5.006-38.551-9.123-15.531-5.048-27.875-7.717-26.8-16.291q.84-6.7,18.45-13.7,108.446-47.248,144.628-62.3c68.872-28.647,83.183-33.623,92.511-33.789,2.052-.034,6.639.474,9.61,2.885a10.452,10.452,0,0,1,3.53,6.716A43.765,43.765,0,0,1,362.952,176.66Z"
  }
};

function BrandIcon({name}) {
  const icon=brands[name];
  return icon ? <svg viewBox={icon.viewBox} fill="currentColor" aria-hidden="true" focusable="false"><path d={icon.d}/></svg> : <Share2 aria-hidden="true"/>;
}

export default function ArticleShare({en=false,path,title,position="top"}) {
  const {url,links}=articleShareLinks(path,window.location.origin,title);
  const [status,setStatus]=useState('');
  const [manual,setManual]=useState(false);
  const [copied,setCopied]=useState(false);
  const copyLabel=en?'Copy link':'Salin tautan';
  const copy=async()=>{
    setCopied(false);
    try {
      if(!navigator.clipboard?.writeText) throw Error();
      await navigator.clipboard.writeText(url);
      setManual(false);
      setCopied(true);
      setStatus(en?'Link copied.':'Tautan disalin.');
    } catch {
      setManual(true);
      setStatus(en?'Select and copy the link below.':'Pilih dan salin tautan di bawah.');
    }
  };
  const native=async()=>{
    try {
      await navigator.share({title,url});
      setStatus(en?'Shared.':'Dibagikan.');
    } catch(e) {
      if(e.name!=='AbortError') await copy();
    }
  };
  if(!url) return null;
  const label=position==='bottom'?(en?'Share this article':'Bagikan artikel ini'):(en?'Share article':'Bagikan artikel');
  const more=en?'More options':'Lainnya';
  return <div className={'hk-article-share hk-article-share--'+position}>
    <div className="hk-share-heading">
      <span className="hk-share-label">{label}</span>
      {typeof navigator.share==='function'&&<button className="hk-share-native" type="button" onClick={native} aria-label={en?'More sharing options':'Pilihan berbagi lainnya'}><Share2 size={16} aria-hidden="true"/><span>{more}</span></button>}
    </div>
    <div className="hk-share-actions" role="group" aria-label={label}>
      {links.map(link=>{
        const name=(en?'Share on ':'Bagikan ke ')+link.name;
        return <a key={link.name} className={'hk-share-icon hk-share-'+link.name.toLowerCase()} href={link.href} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}><BrandIcon name={link.name}/></a>;
      })}
      <button className={'hk-share-icon hk-share-copy'+(copied?' is-copied':'')} type="button" onClick={copy} aria-label={copyLabel} title={copyLabel}>{copied?<Check size={20} aria-hidden="true"/>:<Copy size={20} aria-hidden="true"/>}</button>
    </div>
    {manual&&<input aria-label={en?'Article link':'Tautan artikel'} value={url} readOnly onFocus={e=>e.currentTarget.select()}/>}
    <small role="status" aria-live="polite">{status}</small>
  </div>;
}
