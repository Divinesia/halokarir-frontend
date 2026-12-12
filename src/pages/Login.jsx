import {loginVerification} from '../utils/loginVerificationV16b.mjs';
import HaloRecoveryRequestV15 from '../components/HaloRecoveryRequestV15';
import HaloOtpField from '../components/HaloOtpField';
import HaloSsoButton from '../components/HaloSsoButton';
import {onboardingDestination,registerPath,suggestedAccount,accountDestination} from '../utils/lokerMarketing.mjs';
import { PageSkeleton } from '../components/LoadingSkeleton';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/axios';
import { hasActiveToken, refreshAccessSession, useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { StoreFooter, StoreNavbar } from '../components/StoreChrome';
import AuthShell from '../components/AuthShell';

const localizedApiError = (error, lang, fallback) => {
  const data = error?.response?.data || {};
  return lang === 'en' ? (data.messageEn || fallback) : (data.message || fallback);
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [needsTotp,setNeedsTotp]=useState(false),[totp,setTotp]=useState(''),[challenge,setChallenge]=useState(''),[recoveryMode,setRecoveryMode]=useState(false);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [manualLoginAfterSessionError, setManualLoginAfterSessionError] = useState(false);
  const login = useAuthStore((state) => state.login);
  const { theme, lang } = useAppStore();
  const navigate = useNavigate();
  const location = useLocation();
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
    otpSub: lang === 'id' ? `Kode OTP 6 digit telah dikirim ke ${email}.` : `A 6-digit OTP code was sent to ${email}.`,
    email: lang === 'id' ? 'Alamat Email' : 'Email Address',
    password: lang === 'id' ? 'Kata Sandi' : 'Password',
    otp: lang === 'id' ? 'Kode OTP email' : 'Email OTP code',
    login: lang === 'id' ? 'Masuk' : 'Sign In',
    verify: lang === 'id' ? 'Verifikasi OTP' : 'Verify OTP',
    checking: lang === 'id' ? 'Memeriksa...' : 'Checking...',
    forgot: lang === 'id' ? 'Lupa kata sandi?' : 'Forgot password?',
    noAccount: lang === 'id' ? 'Belum punya akun?' : "Don't have an account?",
    register: lang === 'id' ? 'Daftar gratis' : 'Sign up for free',
    resend: lang === 'id' ? 'Kirim ulang OTP' : 'Resend OTP',
    wait: lang === 'id' ? 'Kirim ulang dalam' : 'Resend in',
    change: lang === 'id' ? 'Ubah email atau kata sandi' : 'Change email or password',
    meta: lang === 'id' ? 'Masuk | LokerBumiayu' : 'Sign In | LokerBumiayu',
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
    setLoading(true);
    try {
      const response = await api.post('/auth/login', { email, password });
      const method=loginVerification(response.data);
      if (!method) throw new Error('LOGIN_UI_MISMATCH');
      if (method) {
        const authenticator=method==='AUTHENTICATOR';
        setRecoveryMode(false);setNeedsTotp(authenticator);setChallenge(authenticator?response.data.challenge:'');setTotp('');
        if(authenticator)setPassword('');
        setStep(2);
        setCountdown(authenticator?0:60);
        setOtpCode('');
      }
    } catch (error) {
      await alertError(
        lang === 'id' ? 'Gagal Masuk' : 'Login Failed',
        error.message==='LOGIN_UI_MISMATCH'?(lang==='id'?'Metode verifikasi tidak cocok. Muat ulang halaman login atau hubungi dukungan.':'Verification method mismatch. Reload the sign-in page or contact support.'):localizedApiError(error, lang, lang === 'id' ? 'Email atau kata sandi tidak sesuai.' : 'The email or password is incorrect.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (needsTotp || countdown > 0 || loading) return;
    setLoading(true);
    try {
      const response=await api.post('/auth/login', { email, password });
      const method=loginVerification(response.data);
      if(!method){setStep(1);setPassword('');setOtpCode('');setCountdown(0);throw new Error('LOGIN_UI_MISMATCH');}
      if(method==='AUTHENTICATOR'){setRecoveryMode(false);setNeedsTotp(true);setChallenge(response.data.challenge);setPassword('');setTotp('');setOtpCode('');setCountdown(0);return;}
      setNeedsTotp(false);setChallenge('');setTotp('');setOtpCode('');
      setCountdown(60);
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        timer: 1800,
        showConfirmButton: false,
        title: lang === 'id' ? 'OTP dikirim ulang' : 'OTP resent',
        background: theme === 'dark' ? '#1f2937' : '#fff',
        color: theme === 'dark' ? '#fff' : '#111827'
      });
    } catch (error) {
      await alertError(lang === 'id' ? 'Gagal Mengirim Kode' : 'Could Not Resend Code', error.message==='LOGIN_UI_MISMATCH'?(lang==='id'?'Metode verifikasi berubah. Muat ulang halaman dan masuk kembali.':'Verification changed. Reload and sign in again.'):localizedApiError(error, lang, lang === 'id' ? 'Gagal mengirim ulang OTP.' : 'Failed to resend the OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    if(loading)return;
    setLoading(true);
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
      if(['LOGIN_RESTART','OTP_ALREADY_USED','SESSION_REVOKED'].includes(error?.response?.data?.code)){setStep(1);setNeedsTotp(false);setChallenge('');setTotp('');setOtpCode('');setPassword('');setCountdown(0);setRecoveryMode(false);}
      await alertError(
        lang === 'id' ? 'Verifikasi Gagal' : 'Verification Failed',
        localizedApiError(error, lang, needsTotp?(lang==='id'?'Kode Authenticator tidak valid. Coba kode baru atau masuk kembali.':'Invalid authenticator code. Try a new code or sign in again.'):(lang === 'id' ? 'Kode OTP salah atau telah kedaluwarsa.' : 'Incorrect or expired OTP code.'))
      );
    } finally {
      setLoading(false);
    }
  };

  if (sessionUser && hasActiveToken(sessionToken)) return <Navigate to={sessionUser.role === 'ADMIN' ? '/admin' : resumeFor(sessionUser)} replace />;

  if (sessionStatus === 'loading') return <PageSkeleton pathname="/login" label={lang === 'id' ? 'Memeriksa sesi perangkat Anda…' : 'Checking your device session…'} />;

  if (sessionStatus === 'error' && !manualLoginAfterSessionError) {
    return (
      <div className="lb-auth-page" data-auth-theme={theme}>
        <Helmet><title>{t.meta}</title><meta name="robots" content="noindex,nofollow"/></Helmet>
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

  if(recoveryPage)return <div className="lb-auth-page" data-auth-theme={theme}><Helmet><title>{lang==='en'?'Account recovery':'Pemulihan akses akun'} | HaloKarir</title><meta name="robots" content="noindex,nofollow"/></Helmet><StoreNavbar/><AuthShell theme={theme} lang={lang} step={null} title={lang==='en'?'Account recovery':'Pemulihan akses akun'} subtitle={lang==='en'?'Request help if you cannot access your authenticator.':'Ajukan bantuan jika Anda tidak dapat mengakses aplikasi Authenticator.'}><HaloRecoveryRequestV15 en={lang==='en'}/><Link className="lb-auth-link" to={'/login?'+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.search)),mode:'login',legacy:'1'})}>{lang==='en'?'Back to sign in':'Kembali ke halaman masuk'}</Link></AuthShell><StoreFooter/></div>;
  return (
    <div className="lb-auth-page" data-auth-theme={theme}>
      <Helmet>
        <title>{t.meta}</title>
        <meta name="robots" content="noindex,nofollow" />
        <meta name="description" content={t.sub} />
      </Helmet>

      <StoreNavbar />

      <AuthShell
        theme={theme}
        lang={lang}
        step={step}
        title={step === 1 ? t.title : needsTotp?(recoveryMode?(lang==='id'?'Gunakan kode pemulihan':'Use a recovery code'):(lang==='id'?'Verifikasi Authenticator':'Authenticator verification')):t.titleOtp}
        subtitle={step === 1 ? t.sub : needsTotp?(recoveryMode?(lang==='id'?'Masukkan salah satu kode pemulihan yang disimpan saat aktivasi.':'Enter one of the recovery codes saved during setup.'):(lang==='id'?'Buka Google Authenticator atau aplikasi sejenis, lalu masukkan kode 6 digit yang sedang aktif. OTP email tidak diperlukan.':'Open your authenticator app and enter its current 6-digit code. No email OTP is needed.')):t.otpSub}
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
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className={`lb-auth-password-toggle ${muted}`}
                  aria-label={showPassword ? (lang==='id'?'Sembunyikan kata sandi':'Hide password') : (lang==='id'?'Tampilkan kata sandi':'Show password')} aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </label>

            <div className="flex justify-end">
              <Link to="/forgot-password" className="text-sm font-black lb-auth-link hover:underline">{t.forgot}</Link>
            </div>

            <button disabled={loading} className="lb-auth-primary">
              {loading ? t.checking : t.login}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="lb-auth-form">
            {!needsTotp&&<label className="grid gap-2 text-sm font-black">
              {t.otp}
              <HaloOtpField label={t.otp} value={otpCode} onChange={setOtpCode} autoSubmit disabled={loading}/>
            </label>}

            {needsTotp&&<>
              <div className="hk-portal-auth-notice" role="status"><ShieldCheck size={20} aria-hidden="true"/><div><strong>{lang==='id'?'Authenticator aktif':'Authenticator enabled'}</strong><p>{lang==='id'?'Tidak ada OTP login yang dikirim melalui email.':'No sign-in OTP is sent by email.'}</p></div></div>
              <label className="grid gap-2 text-sm font-black">{recoveryMode?(lang==='id'?'Kode pemulihan':'Recovery code'):(lang==='id'?'Kode Authenticator':'Authenticator code')}
                {recoveryMode?<input className={input} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={24} required value={totp} onChange={e=>setTotp(e.target.value)} placeholder={lang==='id'?'24 karakter kode pemulihan':'24-character recovery code'}/>:<HaloOtpField autoComplete="off" label={lang==='id'?'Kode Authenticator':'Authenticator code'} value={totp} onChange={setTotp} autoSubmit disabled={loading}/>}
              </label>
              <button type="button" disabled={loading} className="text-sm font-bold lb-auth-link" onClick={()=>{setRecoveryMode(v=>!v);setTotp('')}}>{recoveryMode?(lang==='id'?'Gunakan kode Authenticator':'Use authenticator code'):(lang==='id'?'Gunakan kode pemulihan':'Use a recovery code')}</button>
            </>}
            <button disabled={loading || (needsTotp?(!challenge||!(recoveryMode?/^[a-f0-9]{24}$/i:/^\d{6}$/).test(totp.trim())):otpCode.length !== 6)} className="lb-auth-primary">
              {loading ? t.checking : needsTotp?(lang==='id'?'Verifikasi Authenticator':'Verify authenticator'):t.verify}
            </button>

            <div className="text-center space-y-3">
              {!needsTotp&&(countdown > 0
                ? <p className={`text-xs ${muted}`}>{t.wait} <span className="font-black lb-auth-link">{countdown}s</span></p>
                : <button type="button" onClick={handleResendOtp} className="text-sm font-black lb-auth-link">{t.resend}</button>)}
              <button
                type="button"
                onClick={() => {
                  setStep(1);setNeedsTotp(false);setTotp('');setChallenge('');setPassword('');setRecoveryMode(false);
                  setOtpCode('');
                  setCountdown(0);
                }}
                className={`block mx-auto text-xs font-bold ${muted} hover:underline`}
              >
                ← {t.change}
              </button>
            </div>
          </form>
        )}

        {(step===1||needsTotp)&&<p className="lb-auth-bottom"><Link className="lb-auth-link" to={'/login?'+new URLSearchParams({...Object.fromEntries(new URLSearchParams(location.search)),mode:'recovery',legacy:'1'})}>{lang==='en'?'Account access help':'Bantuan akses akun'}</Link></p>}
        <p className="lb-auth-bottom">
          {t.noAccount}{' '}
          <Link to={registerPath(returnTo,suggestedAccount(returnTo))} className="font-black lb-auth-link hover:underline">{t.register}</Link>
        </p>
      </AuthShell>

      <StoreFooter />
    </div>
  );
}
