import {useEffect,useRef} from 'react';
import {Home,Search,PlusCircle,Bookmark,UserRound,LayoutDashboard,Briefcase,Users,Building2,Send,Settings,Menu,Shield} from 'lucide-react';
import {useLocation} from 'react-router-dom';
import {Link,useRouteLanguage} from './LokerPublicNavigation';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {useAuthStore} from '../store/authStore';
import {mobileNavScope,mobileLinkActive,workspaceQuickPaths} from '../utils/haloMobileNavV16c.mjs';
import {hasAdSenseScript} from './LokerAdSense';
import './HaloMobileNavigationV12.css';
const workspaceItems={
 '/dashboard':['Ringkasan','Overview',LayoutDashboard],'/lowongan-kerja':['Cari Kerja','Find jobs',Search],'/dashboard/lamaran':['Lamaran','Applications',Send],'/account-settings':['Akun','Account',Settings],'/dashboard/lowongan':['Lowongan','My jobs',Briefcase],'/dashboard/pelamar':['Pelamar','Applicants',Users],'/dashboard/perusahaan':['Perusahaan','Company',Building2],'/admin':['Admin','Admin',Shield],
};
export default function HaloMobileNavigationV12({scope='public',allowed=[],onMenu,menuOpen=false,menuId,forcePublic=false}){
 const {pathname,hash}=useLocation(),en=useRouteLanguage()==='en';
 const {config,loaded}=useSiteConfigStore(),user=useAuthStore(s=>s.user);
 const navRef=useRef(null),visible=mobileNavScope(pathname)===scope||(forcePublic&&scope==='public');
 useEffect(()=>{if(!visible||!navRef.current)return;const nav=navRef.current,root=document.documentElement;
  const measure=()=>{const h=Math.ceil(nav.getBoundingClientRect().height);if(h>0)root.style.setProperty('--hk-bottom-nav-measured',`${h}px`);};
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;observer?.observe(nav);window.addEventListener('resize',measure);measure();
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);root.style.removeProperty('--hk-bottom-nav-measured');};
 },[visible]);
 if(!visible)return null;
 const limited=config.universalPublicOnly===true;
 const canAccount=loaded&&(!limited||config.portalAccountEnabled);
 const canPost=loaded&&(!limited||config.universalJobManagementEnabled)&&!user?.isDemo&&!user?.deletionRequestedAt;
 const post=canPost?(user?(user.role==='ADMIN'?(limited?'/account':'/admin/lowongan/baru'):'/dashboard/lowongan/baru'):(limited?'/login?next=%2Fdashboard%2Flowongan%2Fbaru':'/harga')):null;
 const account=limited&&!config.universalAuthEnabled?'/account':user?(user.role==='ADMIN'&&!limited?'/admin':limited&&!config.universalWorkspaceEnabled?'/account':'/dashboard'):'/login';
 let items;
 if(scope==='workspace')items=workspaceQuickPaths({company:user?.accountType==='COMPANY',admin:user?.role==='ADMIN',deleting:!!user?.deletionRequestedAt,allowed}).map(to=>[to,...workspaceItems[to]]);
 else if(scope==='admin')items=[['/','Website','Website',Home],['/admin','Admin','Admin',Shield],['/account-settings','Akun','Account',Settings]];
 else if(user?.accountType==='PERSONAL'&&!user.isDemo&&user.role!=='ADMIN'&&!user.deletionRequestedAt&&(!limited||config.universalWorkspaceEnabled&&canAccount))items=[['/','Beranda','Home',Home],['/lowongan-kerja','Lowongan','Jobs',Search],['/dashboard/lamaran','Lamaran','Applications',Send],['/dashboard#lowongan-tersimpan','Tersimpan','Saved',Bookmark],['/dashboard','Akun','Account',UserRound]];
 else items=[['/','Beranda','Home',Home],['/lowongan-kerja','Cari Kerja','Find jobs',Search],...(post?[[post,'Pasang','Post job',PlusCircle]]:[]),['/lowongan-kerja#hk-saved-jobs','Tersimpan','Saved',Bookmark],...(canAccount?[[account,'Akun','Account',UserRound]]:[])];
 // A document-mode switch on universal portals must go through the server gate.
 const reload=to=>((limited||config.isNetworkHub===true)&&((scope==='public')!== (mobileNavScope(to)==='public') || /^\/(?:login|account)(?:[/?#]|$)/.test(to)))||hasAdSenseScript()&&to.split(/[?#]/)[0]!==pathname;
 return <nav ref={navRef} className="hk-mobile-navigation-v12" data-hk-mobile-scope={scope} aria-label={en?'Quick navigation':'Navigasi cepat'}>{items.map(([to,idLabel,enLabel,Icon])=><Link key={to} to={to} reloadDocument={reload(to)} aria-current={mobileLinkActive(pathname,hash,to)?'page':undefined}><Icon size={21} aria-hidden="true"/><span>{en?enLabel:idLabel}</span></Link>)}{onMenu&&<button type="button" onClick={onMenu} aria-controls={menuId} aria-expanded={menuOpen} aria-label={menuOpen?(en?'Close full menu':'Tutup menu lengkap'):(en?'Open full menu':'Buka menu lengkap')}><Menu size={21} aria-hidden="true"/><span>{en?'Menu':'Menu'}</span></button>}</nav>;
}
