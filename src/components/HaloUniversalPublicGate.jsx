import HaloMobileNavigationV12 from './HaloMobileNavigationV12';
import {mobileNavScope} from '../utils/haloMobileNavV16c.mjs';
import {lazy,useEffect} from 'react';
import {useLocation} from 'react-router-dom';
import {Helmet} from 'react-helmet-async';
import {StoreNavbar,StoreFooter} from './StoreChrome';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {useAppStore} from '../store/appStore';
import {PageSkeleton} from './LoadingSkeleton';
const UniversalAccount=lazy(()=>import('../pages/HaloUniversalAccount'));
import {universalPublicDocument,universalAccountDocument,publicModeRoute} from '../utils/haloUniversalPublic.mjs';
export default function HaloUniversalPublicGate({children}){
 const {pathname}=useLocation(),{config,loaded,loading,error,load}=useSiteConfigStore(),en=useAppStore(s=>s.lang)==='en';
 const enabled=universalPublicDocument(),accountMode=universalAccountDocument(),workspace=config.universalWorkspaceEnabled===true&&accountMode,mode=publicModeRoute(pathname,workspace,config.universalJobManagementEnabled===true,config.universalCommerceEnabled===true);
 useEffect(()=>{if(enabled&&!accountMode&&loaded&&config.portalAccountEnabled&&mode==='ACCOUNT')window.location.replace('/account');},[enabled,accountMode,loaded,config.portalAccountEnabled,mode]);
 if(!enabled)return children;
 if(!loaded||!config.universalPublicOnly){if(loading||(!loaded&&!error))return <PageSkeleton pathname={pathname} label={en?'Loading portal…':'Memuat portal…'}/>;return <main className="lb-wrap lb-main"><section className="lb-panel lb-empty"><h1>{en?'Portal temporarily unavailable':'Portal sementara belum tersedia'}</h1><p role="alert">{en?'Portal configuration could not be loaded. Please try again.':'Konfigurasi portal belum dapat dimuat. Silakan coba kembali.'}</p><button type="button" className="lb-button" onClick={()=>load({force:true})}>{en?'Retry':'Coba lagi'}</button></section></main>;}
 if(mode==='PUBLIC'||workspace&&mode==='WORKSPACE')return children;
 if(accountMode&&mode==='ACCOUNT'&&config.universalAuthEnabled&&config.portalAccountEnabled){if(pathname==='/auth/sso/callback')return children;return <><UniversalAccount additional workspace={workspace}/>{mobileNavScope(pathname)!=='public'&&<HaloMobileNavigationV12 forcePublic/>}</>;}
 const account=mode==='ACCOUNT';
 return <div className="lb-page hk-public-marketing"><StoreNavbar/><main className="lb-wrap lb-main lb-public-main" id="lb-main-content"><Helmet><title>{config.brandName} | {en?'Service availability':'Ketersediaan layanan'}</title><meta name="robots" content="noindex,nofollow"/></Helmet><section className="lb-panel lb-empty"><h1>{account?(en?'HaloKarir Account':'HaloKarir Account'):(en?'This service is not yet available on this portal':'Layanan ini belum tersedia pada portal ini')}</h1><p>{account?(config.portalAccountEnabled?(en?'Opening your account…':'Membuka akun Anda…'):(en?'Account access has not been enabled.':'Akses akun belum diaktifkan.')):(en?'You can still browse job openings and articles on this portal.':'Anda tetap dapat menjelajahi lowongan kerja dan artikel di portal ini.')}</p><div className="lb-row">{config.portalAccountEnabled&&<a href="/account" className="lb-button">{en?'Open HaloKarir Account':'Buka HaloKarir Account'}</a>}<a href="/" className="lb-button lb-outline">{en?'Back to home':'Kembali ke beranda'}</a></div></section></main><StoreFooter/>{mobileNavScope(pathname)!=='public'&&<HaloMobileNavigationV12 forcePublic/>}</div>;
}
