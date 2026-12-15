import {HaloPwaInstall} from './HaloPwaV21';
import HaloNotificationCenterV17b from './HaloNotificationCenterV17b';
import HaloMobileNavigationV12 from './HaloMobileNavigationV12';
import {CatalystNavSection,useCatalystDrawer,WorkspaceSkipLink} from './CatalystWorkspace';
import HaloBrandLogo from './HaloBrandLogo';
import LokerProfilePhoto from './LokerProfilePhoto';
import api from '../api/axios';
import {navigationTitle} from '../utils/lokerNavigationLabels';
import {useState,useEffect} from 'react';
import {NavLink,Link,useNavigate,useLocation} from 'react-router-dom';
import {LayoutDashboard,UserRound,Files,Briefcase,CreditCard,Building2,Settings,Menu,X,Sun,Moon,Globe,LogOut,ExternalLink,Shield,Send,Users,FolderOpen,PanelLeftClose,PanelLeftOpen,Receipt,Megaphone} from 'lucide-react';
import {useAuthStore} from '../store/authStore';
import {useAppStore} from '../store/appStore';
import {useSiteConfigStore} from '../store/siteConfigStore';
export default function LokerWorkspace({children,title}){
 const {user,logout}=useAuthStore(),{lang,theme,toggleTheme,toggleLang}=useAppStore(),{config}=useSiteConfigStore(),[open,setOpen]=useState(false),[collapsed,setCollapsed]=useState(()=>{try{return localStorage.getItem('lb-workspace-collapsed')==='1'}catch{return false}}),navigate=useNavigate(),{pathname}=useLocation();
 const catalystDrawer=useCatalystDrawer(open,setOpen);
 const limited=config.universalWorkspaceEnabled===true&&config.universalPublicOnly===true;const en=lang==='en',company=user?.accountType==='COMPANY',admin=user?.role==='ADMIN';
 const [portalAccess,setPortalAccess]=useState(false);useEffect(()=>{let live=true;setPortalAccess(false);if(config.networkEnabled&&user?.role==='FREE'&&!company&&!user?.isDemo)api.get('/portal-admin/access').then(r=>{if(live)setPortalAccess(!!r.data.assignments?.length)}).catch(()=>{});return()=>{live=false}},[limited,config.networkEnabled,user?.id,user?.role,user?.isDemo,company,pathname]);
 const links=admin?(limited?[]:[['/admin',en?'Admin panel':'Panel Admin',Shield]]):[['/dashboard',en?'Dashboard':'Ringkasan',LayoutDashboard],...(company?[['/dashboard/perusahaan',en?'Company & verification':'Profil & Verifikasi',Building2],...(!user?.isDemo?[['/dashboard/pelamar',en?'Applicants':'Pelamar',Users],['/dashboard/dokumen',en?'Company documents':'Dokumen Perusahaan',Files]]:[])]:!user?.isDemo?[['/lowongan-kerja',en?'Find jobs':'Cari Lowongan',Briefcase],['/dashboard/biodata',en?'Career profile':'Profil Karier',UserRound],['/dashboard/berkas',en?'Supporting Files':'Berkas Pendukung',FolderOpen],['/dashboard/dokumen',en?'My documents':'Dokumen Saya',Files],['/dashboard/lamaran',en?'My applications':'Lamaran Saya',Send]]:[]),['/dashboard/lowongan',en?'My jobs':'Lowongan Saya',Briefcase],...(!user?.isDemo?[['/dashboard/lowongan/baru',en?'Post a Job':'Pasang Lowongan',Megaphone],['/dashboard/kuota',en?'Packages & credits':'Paket & Kuota',CreditCard],['/dashboard/pembelian',en?'Payments & invoices':'Pembayaran & Tagihan',Receipt]]:[])];
 const primary=links.filter(([to])=>!['/dashboard/lowongan','/dashboard/lowongan/baru','/dashboard/kuota','/dashboard/pembelian'].includes(to));
 const business=links.filter(([to])=>limited&&!config.universalCommerceEnabled?config.universalJobManagementEnabled===true&&['/dashboard/lowongan','/dashboard/lowongan/baru'].includes(to):['/dashboard/lowongan','/dashboard/lowongan/baru','/dashboard/kuota','/dashboard/pembelian'].includes(to));
 const account=[...(!admin&&!user?.isDemo?[[(config.networkEnabled&&config.isNetworkHub!==true&&!import.meta.env.DEV&&!['localhost','127.0.0.1'].includes(window.location.hostname)?'https://halokarir.com/dashboard/affiliate':'/dashboard/affiliate'),en?'Affiliate program':'Program Affiliate',Users]]:[]),...(portalAccess?[['/dashboard/portal',en?'Portal workspace':'Ruang Kerja Portal',Shield]]:[]),['/account-settings',en?'Account settings':'Pengaturan Akun',Settings]];
 const renderLink=([to,label,Icon])=>to.startsWith('https://')?<a key={to} href={to} className="lb-admin-nav" onClick={()=>setOpen(false)}><Icon size={18}/><span>{label}</span></a>:<NavLink key={to} title={navigationTitle(to,en,label)} aria-label={navigationTitle(to,en,label)} end={!['/dashboard/dokumen','/dashboard/lamaran'].includes(to)} to={to} onClick={()=>setOpen(false)} className={({isActive})=>'lb-admin-nav '+(isActive?'lb-admin-nav-active':'')}><Icon size={18}/><span>{navigationTitle(to,en,label)}</span></NavLink>;
 const accountLabel=admin?'Administrator':company?(en?'Company account':'Akun Perusahaan'):(en?'Job seeker account':'Akun pencari kerja');
 return <div className={'lb-workspace pm-admin hk-admin-shell hk-catalyst-shell '+(collapsed?'lb-workspace-collapsed':'')}>
   {!open&&<WorkspaceSkipLink en={en} targetId="hk-workspace-content"/>}
   <aside id="hk-workspace-navigation" ref={catalystDrawer.sidebarRef} role={open?'dialog':undefined} aria-modal={open?true:undefined} tabIndex={open?-1:undefined} aria-label={en?'Workspace navigation':'Navigasi ruang kerja'} className={'lb-workspace-sidebar '+(open?'is-open':'')}>
     <div className="lb-workspace-brand hk-cat-sidebar-head"><Link to="/" reloadDocument={config.isNetworkHub===true} onClick={()=>setOpen(false)}><HaloBrandLogo config={config} theme={theme}/></Link><button className="lb-workspace-mobile" data-hk-drawer-close data-autofocus="true" type="button" onClick={()=>setOpen(false)} aria-label={en?'Close menu':'Tutup menu'}><X size={20}/></button></div>
     <nav className="hk-cat-sidebar-body" aria-label={en?'Workspace':'Ruang kerja'}>
       <CatalystNavSection title={admin?(en?'Administration':'Administrasi'):company?(en?'Recruitment':'Rekrutmen'):(en?'My career':'Karier saya')}>{primary.map(renderLink)}</CatalystNavSection>
       {business.length>0&&<CatalystNavSection title={en?'Job publication':'Publikasi lowongan'}>{business.map(renderLink)}</CatalystNavSection>}
       <CatalystNavSection title={en?'Account & access':'Akun & akses'}>{account.map(renderLink)}</CatalystNavSection>
     </nav>
     <div className="lb-workspace-bottom hk-cat-sidebar-footer"><HaloPwaInstall en={en} sidebar/>
       <Link title={en?'Visit website':'Lihat Website'} aria-label={en?'Visit website':'Lihat Website'} className="lb-admin-nav" to="/" reloadDocument={config.isNetworkHub===true} onClick={()=>setOpen(false)}><ExternalLink size={18}/><span>{en?'Visit website':'Lihat Website'}</span></Link>
       <button title={en?'Sign out':'Keluar'} aria-label={en?'Sign out':'Keluar'} className="lb-admin-nav" type="button" onClick={()=>void logout()}><LogOut size={18}/><span>{en?'Sign out':'Keluar'}</span></button>
       <div className="lb-workspace-identity lb-workspace-profile hk-cat-profile">{!admin&&!company&&!user?.isDemo&&!user?.deletionRequestedAt?<LokerProfilePhoto key={user?.id} user={user} en={en}/>:<span className="hk-cat-avatar" aria-hidden="true">{(user?.namaLengkap||user?.email||'U').slice(0,1).toUpperCase()}</span>}<div className="lb-workspace-profile-text hk-cat-profile-copy"><strong>{user?.namaLengkap}</strong><small>{accountLabel}</small></div></div>
     </div>
   </aside>
   {open&&<button type="button" className="lb-workspace-overlay" tabIndex={-1} aria-label={en?'Close menu':'Tutup menu'} onClick={()=>setOpen(false)}/>}
   <main ref={catalystDrawer.mainRef} className="lb-workspace-main hk-cat-main">
     <header className="lb-workspace-header"><button ref={catalystDrawer.triggerRef} className="lb-workspace-mobile" type="button" onClick={()=>setOpen(true)} aria-label={en?'Open menu':'Buka menu'} aria-expanded={open} aria-controls="hk-workspace-navigation"><Menu size={22}/></button><button type="button" className="lb-sidebar-toggle" title={en?'Toggle sidebar':'Ciutkan / perluas sidebar'} aria-label={en?'Toggle sidebar':'Ciutkan / perluas sidebar'} aria-expanded={!collapsed} onClick={()=>setCollapsed(v=>{try{localStorage.setItem('lb-workspace-collapsed',v?'0':'1')}catch{}return !v})}>{collapsed?<PanelLeftOpen size={21}/>:<PanelLeftClose size={21}/>}</button><strong>{navigationTitle(pathname,en,title)||navigationTitle('/dashboard',en)}</strong><div className="lb-workspace-tools"><HaloNotificationCenterV17b key={user?.id} en={en} canOpenPortal={portalAccess} canOpenPayments={!limited||config.universalCommerceEnabled===true}/><button type="button" onClick={toggleLang} aria-label="Change language"><Globe size={18}/> {lang.toUpperCase()}</button><button type="button" onClick={toggleTheme} aria-label="Change theme">{theme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button></div></header>
     <div id="hk-workspace-content" tabIndex={-1} className="lb-workspace-content lb-admin-embedded hk-cat-content hk-clean-content">{children}</div>
   </main>
   <HaloMobileNavigationV12 scope="workspace" allowed={[...primary,...business,...account].map(([to])=>to)} onMenu={()=>setOpen(true)} menuOpen={open} menuId="hk-workspace-navigation"/>
 </div>
}
