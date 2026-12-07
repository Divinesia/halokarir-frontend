import { PageSkeleton } from './LoadingSkeleton';
import { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { hasActiveToken, refreshAccessSession, useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { useSiteConfigStore } from '../store/siteConfigStore';

const loginRedirect = (location) => (
  <Navigate
    to="/login"
    replace
    state={{ from: `${location.pathname}${location.search}${location.hash}` }}
  />
);

function SessionGate({ children, adminOnly = false }) {
  const location = useLocation();
  const lang = useAppStore((state) => state.lang);
  const theme = useAppStore((state) => state.theme);
  const user = useAuthStore((state) => state.user);
  const token = useAuthStore((state) => state.token);
  const status = useAuthStore((state) => state.status);
  const {config,loaded,error,load}=useSiteConfigStore();
  const hub=config.isNetworkHub===true||window.location.hostname==='halokarir.com';
  const central=loaded&&config.networkEnabled&&config.centralAdminUrl;
  const localDev=['localhost','127.0.0.1','[::1]'].includes(window.location.hostname);
  const redirectAdmin=adminOnly&&central&&!hub&&!localDev;
  const accountPath='/account?next='+encodeURIComponent(adminOnly?location.pathname:location.pathname+location.search);
  const requiresAdmin=adminOnly;
  useEffect(()=>{
    if(redirectAdmin){try{const u=new URL(config.centralAdminUrl);if(u.protocol==='https:'&&u.origin!==window.location.origin)window.location.replace(u.origin+location.pathname);}catch{}return;}
    if(hub&&status==='anonymous')window.location.replace(accountPath);
  },[redirectAdmin,config.centralAdminUrl,location.pathname,hub,requiresAdmin,status,accountPath]);

  // Pertahankan halaman tetap terpasang saat token akses kedaluwarsa.
  // Token pendek diperbarui via refresh cookie HttpOnly; gangguan jaringan
  // sementara bukan alasan untuk membongkar halaman dan draft pengguna.
  // Sesi yang benar-benar dicabut akan menghapus user dari authStore dan
  // dialihkan ke login melalui pemeriksaan di bawah.
  useEffect(() => {
    if (user && status !== 'loading' && status !== 'signing-out' && !hasActiveToken(token)) {
      void refreshAccessSession();
    }
  }, [user, token, status]);

  if (status === 'signing-out') return <PageSkeleton pathname={location.pathname} label={lang === 'en' ? 'Signing out securely…' : 'Menyelesaikan proses keluar…'} />;
  if (status === 'loading') return <PageSkeleton pathname={location.pathname} label={lang === 'en' ? 'Checking your secure session…' : 'Memeriksa sesi aman Anda…'} />;

  // Hanya tampilan pemeriksaan sesi saat belum ada user sama sekali.
  // Untuk user aktif yang tertunda refresh, pertahankan halaman dan draft lokal.
  if (status === 'error' && !user) {
    return (
      <main className={`min-h-[100dvh] flex items-center justify-center px-4 ${theme === 'dark' ? 'bg-[#07111f] text-white' : 'bg-slate-50 text-slate-900'}`}>
        <section className={`w-full max-w-md rounded-3xl border p-6 text-center shadow-xl ${theme === 'dark' ? 'bg-[#0d1a2b] border-[#1e3855]' : 'bg-white border-slate-200'}`}>
          <h1 className="text-xl font-black">{lang === 'en' ? 'Session check unavailable' : 'Pemeriksaan sesi belum tersedia'}</h1>
          <p className={`mt-2 text-sm ${theme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>{lang === 'en' ? 'Your session could not be checked because the server or network is temporarily unavailable.' : 'Sesi Anda belum dapat diperiksa karena server atau jaringan sementara tidak tersedia.'}</p>
          <button type="button" onClick={() => refreshAccessSession({ force: true })} className="mt-5 rounded-xl lb-button px-5 py-3 font-black text-white transition-colors">
            {lang === 'en' ? 'Try Again' : 'Coba Lagi'}
          </button>
        </section>
      </main>
    );
  }

  // Jangan me-unmount halaman hanya karena access token sudah habis ketika
  // refresh otomatis/retry masih berlangsung. Semua mutasi tetap diverifikasi
  // server; jika refresh mengembalikan 401/403, authStore menghapus user.
  if (redirectAdmin||hub&&!user&&status==='anonymous')return <PageSkeleton pathname={location.pathname}/>;
  if(adminOnly&&!loaded&&!localDev){return error?<main className="p-8"><p>{lang==='en'?'Site configuration unavailable.':'Konfigurasi website belum tersedia.'}</p><button className="lb-button" onClick={()=>load({force:true})}>{lang==='en'?'Retry':'Coba lagi'}</button></main>:<PageSkeleton pathname={location.pathname}/>;}
  if (!user) return loginRedirect(location);
  if (requiresAdmin && user.role !== 'ADMIN') return hub?<main className="p-8"><h1 className="text-xl font-bold">{lang==='en'?'Administrator access required':'Khusus administrator'}</h1><p className="my-4">{lang==='en'?'Use an administrator account to continue.':'Gunakan akun administrator untuk melanjutkan.'}</p><a className="lb-button" href="/account">HaloKarir Account</a> <a href="/">{lang==='en'?'Home':'Beranda'}</a></main>:<Navigate to="/dashboard" replace />;
  if (user.deletionRequestedAt && !['/account-settings', '/settings'].includes(location.pathname)) {
    return <Navigate to="/account-settings" replace />;
  }
  return children;
}

export const ProtectedRoute = ({ children }) => <SessionGate>{children}</SessionGate>;
export const AdminRoute = ({ children }) => <SessionGate adminOnly>{children}</SessionGate>;
