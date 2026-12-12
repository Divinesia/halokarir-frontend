import {Home,Search,Newspaper,Building2,UserRound} from 'lucide-react';
import {mobileLinkActive} from '../utils/haloMobileNavV16c.mjs';
import './HaloMobileNavigationV12.css';
export default function HaloLegacyMobileNavV16c({accountUrl='/account'}){
 const path=window.location.pathname,hash=window.location.hash;
 const items=[['/','Beranda',Home],['/lowongan-kerja','Cari Kerja',Search],['/artikel','Artikel',Newspaper],['/perusahaan','Perusahaan',Building2],[accountUrl,'Akun',UserRound]];
 return <nav className="hk-mobile-navigation-v12" data-hk-mobile-scope="legacy" aria-label="Navigasi cepat">{items.map(([href,label,Icon])=><a key={label} href={href} aria-current={label==='Akun'?path==='/account'?'page':undefined:mobileLinkActive(path,hash,href)?'page':undefined}><Icon size={21} aria-hidden="true"/><span>{label}</span></a>)}</nav>;
}
