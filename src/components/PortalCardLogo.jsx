import {useState} from 'react';
import {validBrandAsset} from '../utils/haloBranding.mjs';
import {mediaSrc} from '../utils/lokerMedia';
// The public gallery/dist is shared. A portal card is not a cross-origin embed.
export function portalLogoCandidates(portal,theme='light'){
 const order=theme==='dark'?[portal.logoDark,portal.logo,portal.logoIcon]:[portal.logo,portal.logoDark,portal.logoIcon];
 return [...new Set(order.filter(validBrandAsset))];
}
function Logo({paths,name,className}){
 const [index,setIndex]=useState(0);
 return paths[index]?<img className={className} src={mediaSrc(paths[index])} alt={name} loading="lazy" decoding="async" onError={()=>setIndex(i=>i+1)}/>:<span className={className} role="img" aria-label={name}>{name}</span>;
}
export default function PortalCardLogo({portal,className='',theme='light'}){
 const paths=portalLogoCandidates(portal,theme),name=portal.name||'Portal';
 return <Logo key={JSON.stringify([name,paths])} paths={paths} name={name} className={className}/>;
}
