import {useState} from 'react';
import {brandLogo} from '../utils/brandPresentation.mjs';
import {mediaSrc} from '../utils/lokerMedia';
export default function HaloBrandLogo({config,theme,className=''}){
 const name=config?.brandName||'HaloKarir Network',src=mediaSrc(brandLogo(config,theme));
 const [failed,setFailed]=useState('');
 return src&&failed!==src?<img className={className} src={src} alt={name} onError={()=>setFailed(src)}/>:<strong className={className?`${className} halo-brand-text`:'halo-brand-text'}>{name}</strong>;
}
