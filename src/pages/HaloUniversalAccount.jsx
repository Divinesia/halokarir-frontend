import {suggestedAccount} from '../utils/lokerMarketing.mjs';
import {confirmDialog} from '../utils/haloAlertsV16d';
import {useEffect,useState} from 'react';
import {Link,useLocation,Navigate} from 'react-router-dom';
import {Helmet} from 'react-helmet-async';
import {ArrowRight,ShieldCheck,LockKeyhole,LogOut,RefreshCw} from 'lucide-react';
import api from '../api/axios';
import {useAuthStore,refreshAccessSession} from '../store/authStore';
import {useAppStore} from '../store/appStore';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {startHaloSso,safeReturn} from '../utils/haloSso.mjs';
import {accountMode,portalReturn,accountNavigation} from '../utils/haloUniversalAccount.mjs';
import AuthShell from '../components/AuthShell';

// Credentials and OTP remain at the central HaloKarir Account. This is only an entry screen.
export default function UniversalAccount({additional=false,workspace=false,mode:providedMode}){
 const location=useLocation(),{lang,theme}=useAppStore(),{config}=useSiteConfigStore();
 const {user,status,lastSessionError,logout}=useAuthStore();
 const [sso,setSso]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 const en=lang==='en',t=(id,english)=>en?english:id,mode=accountMode(location.pathname.replace(/\/$/,''),providedMode),params=new URLSearchParams(location.search);
 const returnTo=additional?portalReturn(location.state?.from||params.get('next')||'/account',workspace,true):safeReturn(location.state?.from||params.get('next')||'/dashboard');
 const accountType=['personal','company'].includes(params.get('type'))?params.get('type'):suggestedAccount(returnTo)?.toLowerCase();
 const nav=(target,legacy=false)=>accountNavigation(target,returnTo,accountType,legacy);
 useEffect(()=>{let live=true;setError('');setSso(null);api.get('/auth/sso/config',{skipAuthRefresh:true}).then(({data})=>{
   if(!data?.enabled||typeof data.clientId!=='string'||!data.clientId||!data.accountUrl)throw Error('SSO unavailable');
   const expected=new URL(config.networkParentUrl);const actual=new URL(data.accountUrl);
   if(expected.protocol!=='https:'||actual.origin!==expected.origin||actual.pathname!=='/account'||actual.search||actual.hash||actual.username||actual.password||data.clientId!==config.siteCode)throw Error('Invalid SSO configuration');
   if(live)setSso(data);
 }).catch(()=>{if(live)setError(en?'HaloKarir Account is temporarily unavailable.':'HaloKarir Account sementara belum tersedia.');});return()=>{live=false};},[retry,config.networkParentUrl,config.siteCode,en]);
 async function enter(nextMode){if(busy||!sso)return;setBusy(true);setError('');try{await startHaloSso(sso.accountUrl,returnTo,nextMode,sso.clientId,accountType);}catch{setError(en?'Unable to start secure sign-in. Check your connection and try again.':'Tidak dapat memulai sesi aman. Periksa koneksi dan coba kembali.');setBusy(false);}}
 async function exit(all){if(busy||status!=='authenticated')return;if(all&&!(await confirmDialog(en?'Sign out of every device and portal?':'Keluar dari semua perangkat dan portal?')))return;setBusy(true);try{if(all&&!await refreshAccessSession({force:true}))throw Error('Session unavailable');await logout({all});}catch{setError(en?'Sign-out failed. Try again.':'Proses keluar gagal. Coba kembali.');}finally{setBusy(false);}}
 if(user&&status==='authenticated'&&(!additional||workspace&&user.role!=='ADMIN'))return <Navigate replace to={!additional&&user.role==='ADMIN'?'/admin':returnTo}/>;
 const loading=status==='loading'||status==='signing-out';
 const title=user?t('Akun saya','Your account'):mode==='register'?t('Buat akun Anda','Create your account'):mode==='reset'?t('Lupa kata sandi?','Forgot your password?'):t('Selamat datang kembali','Welcome back');
 const subtitle=mode==='register'?t('Gunakan satu akun di seluruh jaringan HaloKarir.','One account to start your career journey.'):mode==='reset'?t('Pulihkan akses ke akun HaloKarir Anda dengan aman.','Securely recover access to your HaloKarir account.'):t('Satu akun untuk seluruh jaringan portal HaloKarir.','One account for the entire HaloKarir network.');
 const action=mode==='register'?t('Lanjut ke pendaftaran','Continue to registration'):mode==='reset'?t('Atur ulang kata sandi','Reset password'):t('Masuk dengan HaloKarir','Sign in with HaloKarir');
 const instruction=mode==='register'?t('Anda akan membuka halaman HaloKarir untuk mengisi data dan memverifikasi email.','Create and verify your account at HaloKarir. Use it on all network portals.'):mode==='reset'?t('Kami akan mengarahkan Anda ke HaloKarir untuk memverifikasi email dan membuat kata sandi baru.','Continue to HaloKarir to verify your email and set a new password.'):t('Lanjutkan ke HaloKarir untuk masuk menggunakan email dan kata sandi Anda.','Continue to HaloKarir to sign in using your email and password.');
 return <div className="lb-auth-page hk-portal-auth" data-auth-theme={theme}>
 <Helmet><title>{config.brandName} | HaloKarir Account</title><meta name="robots" content="noindex,nofollow"/><meta name="referrer" content="no-referrer"/></Helmet>
 <AuthShell theme={theme} lang={lang} badge="HaloKarir Account" step={null} title={title} subtitle={subtitle}>
 <div className="hk-portal-auth-content">
 {error&&<p className="hk-portal-auth-error" role="alert">{error}</p>}
 {loading?<div className="hk-portal-auth-notice" role="status"><RefreshCw size={18}/>{t('Memeriksa sesi Anda…','Checking your session…')}</div>:status==='error'?<><p role="alert">{t('Sesi belum dapat diperiksa.','Your session could not be checked.')}</p><button type="button" className="lb-auth-primary" onClick={()=>refreshAccessSession({force:true})}>{t('Coba lagi','Retry')}</button></>:user?<>
  <dl className="hk-portal-auth-profile"><dt>{t('Nama','Name')}</dt><dd>{user.namaLengkap}</dd><dt>Email</dt><dd>{user.email}</dd></dl>
  <p className="lb-auth-muted">{t('Anda sudah masuk dengan HaloKarir Account.','You are signed in with HaloKarir Account.')}</p>
  <Link className="lb-auth-primary hk-portal-auth-action" to="/lowongan-kerja">{t('Lihat lowongan','Browse jobs')}<ArrowRight size={17}/></Link>
  <button type="button" className="lb-auth-secondary hk-portal-auth-action" disabled={busy} onClick={()=>exit(false)}><LogOut size={17}/>{t('Keluar dari sesi jaringan ini','Sign out of this network session')}</button>
  <button type="button" className="lb-auth-secondary" disabled={busy} onClick={()=>exit(true)}>{t('Keluar dari semua sesi','Sign out everywhere')}</button>
  {lastSessionError&&<p role="alert">{t('Operasi sesi belum selesai.','Session operation incomplete.')}</p>}
 </>:<>
  <nav className="hk-portal-auth-tabs" aria-label={t('Akses akun','Account access')}>
   <Link to={nav('login')} aria-current={mode==='login'?'page':undefined}>{t('Masuk','Sign in')}</Link>
   <Link to={nav('register')} aria-current={mode==='register'?'page':undefined}>{t('Daftar','Register')}</Link>
  </nav>
  <p className="hk-portal-auth-intro">{instruction}</p>
  <div className="hk-portal-auth-notice"><ShieldCheck size={20} aria-hidden="true"/><div><strong>{t('Akses akun HaloKarir','Secure central authentication')}</strong><p>{t('Setelah verifikasi, Anda akan kembali ke portal ini.','After verification, you will return to this portal.')}</p></div></div>
  <button type="button" className="lb-auth-primary hk-portal-auth-action" disabled={!sso||busy} onClick={()=>enter(mode)} aria-busy={busy}><LockKeyhole size={18} aria-hidden="true"/><span>{busy?t('Menghubungkan…','Connecting…'):!sso&&!error?t('Menyiapkan koneksi…','Preparing connection…'):action}</span><ArrowRight size={18} aria-hidden="true"/></button>
  {!sso&&error&&<button type="button" className="lb-auth-secondary" onClick={()=>setRetry(x=>x+1)}>{t('Coba lagi','Retry')}</button>}
  <div className="hk-portal-auth-help">{mode==='reset'?<Link className="lb-auth-link" to={nav('login')}>{t('Kembali ke halaman masuk','Back to sign in')}</Link>:mode==='register'?<span>{t('Sudah punya akun?','Already have an account?')} <Link className="lb-auth-link" to={nav('login')}>{t('Masuk','Sign in')}</Link></span>:<Link className="lb-auth-link" to={nav('reset')}>{t('Lupa kata sandi?','Forgot password?')}</Link>}</div>
  {!additional&&mode==='login'&&<div className="hk-portal-auth-legacy"><Link to={nav('login',true)}>{t('Akses demo atau pemulihan akun','Demo access or account recovery')}</Link></div>}
 </>}
 </div>
 </AuthShell>
 <footer className="hk-portal-auth-footer"><span>© {config.brandName}</span><Link to="/privacy">{t('Kebijakan Privasi','Privacy Policy')}</Link><Link to="/terms">{t('Syarat & Ketentuan','Terms')}</Link><Link to="/kontak">{t('Bantuan','Help')}</Link></footer>
 </div>;
}
