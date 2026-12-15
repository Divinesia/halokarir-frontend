import {useState} from 'react';
import {publicAssetPath,NEUTRAL_ICON} from '../utils/brandPresentation.mjs';
import {mediaSrc} from '../utils/lokerMedia';
function Logo({paths,name,className}){
 const [index,setIndex]=useState(0);
 return paths[index]&&paths[index]!==NEUTRAL_ICON?<img className={className} src={mediaSrc(paths[index])} alt={name} onError={()=>setIndex(i=>i+1)}/>:<strong className={className?`${className} halo-brand-text`:'halo-brand-text'}>{name}</strong>;
}
export default function HaloBrandLogo({config,theme,className=''}){
 const name=config?.brandName||'HaloKarir Network';
 const order=theme==='dark'?[config?.logoDark,config?.logoLight,config?.logoIcon]:[config?.logoLight,config?.logoDark,config?.logoIcon];
 const paths=[...new Set(order.map(v=>publicAssetPath(v)).filter(Boolean))];
 return <Logo key={JSON.stringify([name,paths])} paths={paths} name={name} className={className}/>;
}
