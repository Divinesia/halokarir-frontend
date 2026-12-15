import {authRetry,deliverySeconds,retryText} from '../utils/authJourneyV501.mjs';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {uiError} from '../utils/portalUiCopy.mjs';
import PasswordEye from '../components/PasswordEye';
import {loginVerification} from '../utils/loginVerificationV16b.mjs';
import HaloRecoveryRequestV15 from '../components/HaloRecoveryRequestV15';
import HaloOtpField from '../components/HaloOtpField';
import HaloSsoButton from '../components/HaloSsoButton';
import {onboardingDestination,registerPath,suggestedAccount,accountDestination} from '../utils/lokerMarketing.mjs';
import { PageSkeleton } from '../components/LoadingSkeleton';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/axios';
import { hasActiveToken, refreshAccessSession, useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { StoreFooter, StoreNavbar } from '../components/StoreChrome';
import AuthShell from '../components/AuthShell';

const localizedApiError = (error, lang, fallback) => {
  return uiError(error,lang==='en',fallback);
};

export default function Login() {
  const portalBrand=useSiteConfigStore(s=>s.config.brandName);
  const location=useLocation();
  const [email,setEmail]=useState(()=>typeof location.state?.email==='string'?location.state.email:'');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [needsTotp,setNeedsTotp]=useState(false),[totp,setTotp]=useState(''),[challenge,setChallenge]=useState(''),[recoveryMode,setRecoveryMode]=useState(false);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [retry,setRetry]=useState(0),[notice,setNotice]=useState('');
  const requestLock=useRef(false);
  const backToLogin=()=>{setStep(1);setNeedsTotp(false);setTotp('');setChallenge('');setPassword('');setRecoveryMode(false);setOtpCode('');setCountdown(0);setNotice('');};
  useEffect(()=>{if(!retry)return;const timer=window.setTimeout(()=>setRetry(v=>Math.max(0,v-1)),1000);return()=>window.clearTimeout(timer);},[retry]);
  const [showPassword, setShowPassword] = useState(false);
  const [manualLoginAfterSessionError, setManualLoginAfterSessionError] = useState(false);
  const login = useAuthStore((state) => state.login);
  const { theme, lang } = useAppStore();
  const navigate = useNavigate();
  const recoveryPage=new URLSearchParams(location.search).get('mode')==='recovery';
  const sessionUser = useAuthStore(state => state.user);
  const sessionToken = useAuthStore(state => state.token);
  const sessionStatus = useAuthStore(state => state.status);
  const requestedFrom = location.state?.from;
  const returnTo = typeof requestedFrom === 'string' && requestedFrom.startsWith('/') && !requestedFrom.startsWith('//') && !requestedFrom.includes('\\') && !/^\/login(?:[/?#]|$)/.test(requestedFrom)
    ? requestedFrom : onboardingDestination(new URLSearchParams(location.search).get('next'));
  const resumeFor=user=>requestedFrom===returnTo?returnTo:accountDestination(returnTo,user?.accountType);

  const t = useMemo(() => ({
    title: lang === 'id' ? 'Masuk ke akun Anda' : 'Sign in to your account',
    sub: lang === 'id' ? 'Lanjutkan aktivitas karier, dokumen, atau rekrutmen Anda.' : 'Continue your career, document or recruitment activities.',
    titleOtp: lang === 'id' ? 'Verifikasi email' : 'Verify your email',
    otpSub: lang === 'id' ? `Masukkan kode verifikasi 6 digit dari email ${email}.` : `Enter the 6-digit verification code from ${email}.`,
    email: lang === 'id' ? 'Alamat email' : 'Email Address',
    password: lang === 'id' ? 'Kata sandi' : 'Password',
    otp: lang === 'id' ? 'Kode verifikasi email' : 'Email verification code',
    login: lang === 'id' ? 'Masuk' : 'Sign In',
    verify: lang === 'id' ? 'Verifikasi kode' : 'Verify code',
    checking: lang === 'id' ? 'Memeriksa...' : 'Checking...',
    forgot: lang === 'id' ? 'Lupa kata sandi?' : 'Forgot password?',
    noAccount: lang === 'id' ? 'Belum punya akun?' : "Don't have an account?",
    register: lang === 'id' ? 'Daftar gratis' : 'Sign up for free',
    resend: lang === 'id' ? 'Kirim ulang kode' : 'Resend code',
    wait: lang === 'id' ? 'Kirim ulang dalam' : 'Resend in',
    change: lang === 'id' ? 'Kembali ke halaman masuk' : 'Back to sign in',
    meta: lang === 'id' ? 'Masuk' : 'Sign In',
  }), [lang, email]);

  const input = 'lb-auth-input';
  const muted = 'lb-auth-muted';

  useEffect(() => {
    if (countdown <= 0 || step !== 2) return undefined;
    const timer = window.setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown, step]);

  const alertError = (title, text) => Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: '#08076d',
    background: theme === 'dark' ? '#1f2937' : '#fff',
    color: theme === 'dark' ? '#fff' : '#111827'
  });

  const handleLogin = async (event) => {
    event.preventDefault();
    if(requestLock.current||retry)return;
    requestLock.current=true;setNotice('');setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const method=loginVerification(response.data);
      if (!method) throw new Error('LOGIN_UI_MISMATCH');
      if (method) {
        const authenticator=method==='AUTHENTICATOR';
        setRecoveryMode(false);setNeedsTotp(authenticator);setChallenge(authenticator?response.data.challenge:'');setTotp('');
        if(authenticator)setPassword('');
        setStep(2);
        setCountdown(authenticator?0:deliverySeconds(response.data));
        if(!authenticator&&response.data.delivery==='existing')setNotice(lang==='id'?'Gunakan kode email terakhir yang masih berlaku.':'Use the last email code that is still valid.');
        setOtpCode('');
      }
    } catch (error) {
      const wait=authRetry(error);if(wait){setRetry(wait);setNotice(error?.response?.data?.code==='TOTP_ATTEMPT_LIMIT'?(lang==='id'?'Batas percobaan verifikasi tercapai.':'Verification attempt limit reached.'):(lang==='id'?'Permintaan dibatasi sementara.':'Requests are temporarily limited.'));return;}
      await alertError(
        lang === 'id' ? 'Gagal Masuk' : 'Login Failed',
        error.message==='LOGIN_UI_MISMATCH'?(lang==='id'?'Metode verifikasi berubah atau tidak tersedia. Muat ulang halaman masuk atau hubungi dukungan.':'The verification method has changed or is unavailable. Reload the sign-in page or contact support.'):localizedApiError(error, lang, lang === 'id' ? 'Email atau kata sandi tidak sesuai.' : 'The email or password is incorrect.')
      );
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (needsTotp || countdown > 0 || requestLock.current || retry) return;
    requestLock.current=true;setNotice('');setLoading(true);
    try {
      const response=await api.post('/auth/login', { email, password });
      const method=loginVerification(response.data);
      if(!method){setStep(1);setPassword('');setOtpCode('');setCountdown(0);throw new Error('LOGIN_UI_MISMATCH');}
      if(method==='AUTHENTICATOR'){setRecoveryMode(false);setNeedsTotp(true);setChallenge(response.data.challenge);setPassword('');setTotp('');setOtpCode('');setCountdown(0);return;}
      setNeedsTotp(false);setChallenge('');setTotp('');setOtpCode('');
      setCountdown(deliverySeconds(response.data));
      if(response.data.delivery==='existing'){setNotice(lang==='id'?'Gunakan kode email terakhir yang masih berlaku.':'Use the last email code that is still valid.');return;}
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        timer: 1800,
        showConfirmButton: false,
        title: lang === 'id' ? 'Kode verifikasi dikirim ulang' : 'Code resent',
        background: theme === 'dark' ? '#1f2937' : '#fff',
        color: theme === 'dark' ? '#fff' : '#111827'
      });
    } catch (error) {
      const wait=authRetry(error);if(wait){setCountdown(wait);setNotice(lang==='id'?'Tunggu sebelum meminta kode email baru.':'Wait before requesting a new email code.');return;}
      await alertError(lang === 'id' ? 'Gagal Mengirim Kode' : 'Could Not Resend Code', error.message==='LOGIN_UI_MISMATCH'?(lang==='id'?'Metode verifikasi berubah. Muat ulang halaman dan masuk kembali.':'Verification changed. Reload and sign in again.'):localizedApiError(error, lang, lang === 'id' ? 'Gagal mengirim ulang kode.' : 'Failed to resend the code.'));
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    if(requestLock.current||retry)return;
    requestLock.current=true;setNotice('');setLoading(true);
    try {
      const verifyRes = await api.post('/auth/verify-login-otp', { email, ...(needsTotp?{challenge,authenticatorCode:totp.trim()}: {otpCode}) });
      setTotp('');setChallenge('');setPassword('');setOtpCode('');
      login(verifyRes.data.user, verifyRes.data.token);
      await Swal.fire({
        icon: 'success',
        title: lang === 'id' ? 'Berhasil Masuk!' : 'Login Successful!',
        text: `${lang === 'id' ? 'Selamat datang kembali' : 'Welcome back'}, ${verifyRes.data.user.namaLengkap}!`,
        timer: 1400,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1f2937' : '#fff',
        color: theme === 'dark' ? '#fff' : '#111827'
      });
      navigate(verifyRes.data.user.role === 'ADMIN' ? '/admin' : resumeFor(verifyRes.data.user), { replace: true });
    } catch (error) {
      const wait=authRetry(error);if(wait){if(error?.response?.data?.code==='TOTP_ATTEMPT_LIMIT')backToLogin();setRetry(wait);setNotice(lang==='id'?'Batas percobaan verifikasi tercapai.':'Verification attempt limit reached.');return;}
      if(['LOGIN_RESTART','OTP_ALREADY_USED','SESSION_REVOKED'].includes(error?.response?.data?.code)){setStep(1);setNeedsTotp(false);setChallenge('');setTotp('');setOtpCode('');setPassword('');setCountdown(0);setRecoveryMode(false);}
      await alertError(
        lang === 'id' ? 'Verifikasi Gagal' : 'Verification Failed',
        localizedApiError(error, lang, needsTotp?(lang==='id'?'Kode Authenticator tidak valid. Coba kode baru atau masuk kembali.':'Invalid authenticator code. Try a new code or sign in again.'):(lang === 'id' ? 'Kode verifikasi salah atau sudah kedaluwarsa.' : 'Incorrect or expired OTP code.'))
      );
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  if (sessionUser && hasActiveToken(sessionToken)) return <Navigate to={sessionUser.role === 'ADMIN' ? '/admin' : resumeFor(sessionUser)} replace />;

  if (sessionStatus === 'loading') return <PageSkeleton pathname="/login" label={lang === 'id' ? 'Memeriksa sesi perangkat Anda…' : 'Checking your device session…'} />;

  if (sessionStatus === 'error' && !manualLoginAfterSessionError) {
    return (
      <div className="lb-auth-page" data-auth-theme={theme}>
        <Helmet><title>{t.meta} | {portalBrand || 'HaloKarir'}</title><meta name="robots" content="noindex,nofollow"/></Helmet>
        <StoreNavbar />
        <AuthShell theme={theme} lang={lang} step={null} badge={lang==='id'?'Sesi perangkat':'Device session'} title={lang === 'id' ? 'Sesi perangkat belum dapat diperiksa' : 'Your device session could not be checked yet'} subtitle={lang === 'id' ? 'Anda belum dianggap logout. Coba periksa kembali sesi perangkat tepercaya; jika memang ingin berganti akun, gunakan login manual.' : 'You are not treated as signed out yet. Retry your trusted-device session first, or use manual sign-in if you want to switch accounts.'}>
          <div className="lb-auth-session-actions" role="status" aria-live="polite">
            <button type="button" onClick={() => void refreshAccessSession({ force: true })} className="lb-auth-primary">{lang === 'id' ? 'Coba Sesi Lagi' : 'Retry Session'}</button>
            <button type="button" onClick={() => setManualLoginAfterSessionError(true)} className="lb-auth-secondary">{lang === 'id' ? 'Masuk Manual' : 'Sign In Manually'}</button>
          </div>
        </AuthShell>
        <StoreFooter />
      </div>
    );
  }

  if(recoveryPage)return <div className="lb-auth-page" data-auth-theme={theme}><Helmet><title>{lang==='en'?'Account recovery':'Pemulihan akses akun'} | HaloKarir</title><meta name="robots" content="noindex,nofollow"/></Helmet><StoreNavbar/><AuthShell theme={theme} lang={lang} step={null} title={lang==='en'?'Account recovery':'Pemulihan akses akun'} subtitle={lang==='en'?'Request help if you cannot access your authenticator.':'Ajukan bantuan jika Anda tidak dapat mengakses aplikasi Authenticator.'}><HaloRecoveryRequestV15 email={email} en={lang==='en'}/><Link className="lb-auth-link" onClick={backToLogin} to={'/login?'+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.search)),mode:'login',legacy:'1'})}>{lang==='en'?'Back to sign in':'Kembali ke halaman masuk'}</Link></AuthShell><StoreFooter/></div>;
  return (
    <div className="lb-auth-page" data-auth-theme={theme}>
      <Helmet>
        <title>{t.meta} | {portalBrand || 'HaloKarir'}</title>
        <meta name="robots" content="noindex,nofollow" />
        <meta name="description" content={t.sub} />
      </Helmet>

      <StoreNavbar />

      <AuthShell
        theme={theme}
        lang={lang}
        step={step}
        title={step === 1 ? t.title : needsTotp?(recoveryMode?(lang==='id'?'Gunakan kode pemulihan':'Use a recovery code'):(lang==='id'?'Verifikasi Authenticator':'Authenticator verification')):t.titleOtp}
        subtitle={step === 1 ? t.sub : needsTotp?(recoveryMode?(lang==='id'?'Masukkan salah satu kode pemulihan yang disimpan saat aktivasi.':'Enter one of the recovery codes saved during setup.'):(lang==='id'?'Buka Google Authenticator atau aplikasi sejenis, lalu masukkan kode 6 digit yang sedang aktif. Tidak ada kode email yang dikirim untuk tahap ini.':'Open your authenticator app and enter its current 6-digit code. No email OTP is needed.')):t.otpSub}
      >
        {step === 1 ? (
          <form onSubmit={handleLogin} className="lb-auth-form">
            <HaloSsoButton returnTo={returnTo}/>
            <label className="grid gap-2 text-sm font-black">
              {t.email}
              <div className="relative lb-auth-control">
                <Mail size={18} className={muted} aria-hidden="true" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-11 pr-4 py-3.5 rounded-xl border outline-none ${input}`}
                  placeholder="nama@email.com"
                />
              </div>
            </label>

            <label className="grid gap-2 text-sm font-black">
              {t.password}
              <div className="relative lb-auth-control">
                <Lock size={18} className={muted} aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  maxLength={72}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-11 pr-12 py-3.5 rounded-xl border outline-none ${input}`}
                  placeholder="••••••••"
                />
                <PasswordEye visible={showPassword} en={lang==='en'} onToggle={()=>setShowPassword(v=>!v)} />
              </div>
            </label>

            <div className="flex justify-end">
              <Link to="/forgot-password" state={{email,from:returnTo}} className="text-sm font-black lb-auth-link hover:underline">{t.forgot}</Link>
            </div>

            <button disabled={loading||retry>0} className="lb-auth-primary">
              {loading ? t.checking : t.login}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="lb-auth-form">
            {!needsTotp&&<label className="grid gap-2 text-sm font-black">
              {t.otp}
              <HaloOtpField label={t.otp} value={otpCode} onChange={setOtpCode} autoSubmit disabled={loading||retry>0}/>
            </label>}

            {needsTotp&&<>
              <div className="hk-portal-auth-notice" role="status"><ShieldCheck size={20} aria-hidden="true"/><div><strong>{lang==='id'?'Authenticator aktif':'Authenticator enabled'}</strong><p>{lang==='id'?'Tidak ada OTP login yang dikirim melalui email.':'No sign-in OTP is sent by email.'}</p></div></div>
              <label className="grid gap-2 text-sm font-black">{recoveryMode?(lang==='id'?'Kode pemulihan':'Recovery code'):(lang==='id'?'Kode Authenticator':'Authenticator code')}
                {recoveryMode?<input className={input} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={24} required value={totp} onChange={e=>setTotp(e.target.value)} placeholder={lang==='id'?'24 karakter kode pemulihan':'24-character recovery code'}/>:<HaloOtpField autoComplete="off" label={lang==='id'?'Kode Authenticator':'Authenticator code'} value={totp} onChange={setTotp} autoSubmit disabled={loading||retry>0}/>}
              </label>

            </>}
            <button disabled={loading || retry>0 || (needsTotp?(!challenge||!(recoveryMode?/^[a-f0-9]{24}$/i:/^\d{6}$/).test(totp.trim())):otpCode.length !== 6)} className="lb-auth-primary">
              {loading ? t.checking : lang==='id'?'Verifikasi dan masuk':'Verify and sign in'}
            </button>

            <div className="text-center space-y-3">
              {needsTotp&&<details className="hk-auth-help-options" open={recoveryMode||undefined}><summary className="lb-auth-link text-sm">{lang==='id'?'Tidak dapat mengakses Authenticator?':'Cannot access your authenticator?'}</summary><div className="grid gap-2 mt-3"><button type="button" disabled={loading} className="lb-auth-secondary" onClick={()=>{setRecoveryMode(v=>!v);setTotp('')}}>{recoveryMode?(lang==='id'?'Kembali ke Authenticator':'Back to authenticator'):(lang==='id'?'Gunakan kode pemulihan':'Use a recovery code')}</button><Link className="lb-auth-link text-sm" to={'/login?'+new URLSearchParams({mode:'recovery',legacy:'1',next:returnTo})} onClick={e=>{if(loading){e.preventDefault();return;}backToLogin();}}>{lang==='id'?'Tidak punya kode pemulihan? Ajukan bantuan':'No recovery code? Request account help'}</Link></div></details>}
              {!needsTotp&&(countdown > 0
                ? <p className={`text-xs ${muted}`}>{t.wait} <span className="font-black lb-auth-link">{countdown}s</span></p>
                : <button type="button" disabled={loading||retry>0} onClick={handleResendOtp} className="text-sm font-black lb-auth-link">{t.resend}</button>)}
              <button
                type="button"
                disabled={loading} onClick={backToLogin}
                className={`block mx-auto text-xs font-bold ${muted} hover:underline`}
              >
                ← {t.change}
              </button>
            </div>
          </form>
        )}

        {(notice||retry>0)&&<p role="status" className="lb-auth-muted text-sm">{notice} {retry>0&&retryText(retry,lang==='en')}</p>}
        {step===1&&<p className="lb-auth-bottom"><Link className="lb-auth-link" to={'/login?'+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.search)),mode:'recovery',legacy:'1'})}>{lang==='en'?'Account access help':'Bantuan akses akun'}</Link></p>}
        {step===1&&<p className="lb-auth-bottom">
          {t.noAccount}{' '}
          <Link to={registerPath(returnTo,suggestedAccount(returnTo))} state={{email}} className="font-black lb-auth-link hover:underline">{t.register}</Link>
        </p>}
      </AuthShell>

      <StoreFooter />
    </div>
  );
}
