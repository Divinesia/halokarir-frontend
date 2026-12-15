import {authRetry,deliverySeconds,retryText} from '../utils/authJourneyV501.mjs';
import {uiError} from '../utils/portalUiCopy.mjs';
import {useSiteConfigStore} from '../store/siteConfigStore';
import PasswordEye from '../components/PasswordEye';
import HaloOtpField from '../components/HaloOtpField';
import HaloSsoButton from '../components/HaloSsoButton';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { KeyRound, Lock, Mail } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/axios';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';
import { StoreFooter, StoreNavbar } from '../components/StoreChrome';
import AuthShell from '../components/AuthShell';

const localizedApiError = (error, lang, fallback) => {
  return uiError(error,lang==='en',fallback);
};

export default function ForgotPassword() {
  const portalBrand=useSiteConfigStore(s=>s.config.brandName);
  const location=useLocation();
  const [email,setEmail]=useState(()=>typeof location.state?.email==='string'?location.state.email:'');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword,setConfirmPassword]=useState(''),[retry,setRetry]=useState(0),[notice,setNotice]=useState('');
  const requestLock=useRef(false);
  useEffect(()=>{if(!retry)return;const timer=window.setTimeout(()=>setRetry(v=>Math.max(0,v-1)),1000);return()=>window.clearTimeout(timer);},[retry]);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const { theme, lang } = useAppStore();
  const navigate = useNavigate();

  const t = useMemo(() => ({
    title1: lang === 'id' ? 'Lupa kata sandi?' : 'Forgot your password?',
    sub1: lang === 'id' ? 'Masukkan alamat email akun Anda untuk menerima kode pengaturan ulang kata sandi.' : 'Enter your account email to receive a password reset code.',
    title2: lang === 'id' ? 'Atur kata sandi baru' : 'Set a new password',
    sub2: lang === 'id' ? `Jika ${email} terdaftar dan aktif, periksa kotak masuk atau spam untuk kode reset terakhir yang masih berlaku. Jika belum ada kode, kirim ulang setelah waktu tunggu.` : `If ${email} is registered and active, check your inbox or spam folder for the latest valid reset code. If none arrives, request another after the waiting period.`,
    email: lang === 'id' ? 'Alamat email' : 'Email Address',
    otp: lang === 'id' ? 'Kode verifikasi' : 'Verification code',
    pass: lang === 'id' ? 'Kata Sandi Baru' : 'New Password',
    send: lang === 'id' ? 'Kirim kode verifikasi' : 'Send verification code',
    save: lang === 'id' ? 'Simpan Kata Sandi Baru' : 'Save New Password',
    wait: lang === 'id' ? 'Memproses…' : 'Processing...',
    change: lang === 'id' ? 'Ubah email' : 'Change email',
    back: lang === 'id' ? 'Kembali ke Halaman Masuk' : 'Back to Sign In',
    meta: lang === 'id' ? 'Lupa Kata Sandi' : 'Forgot Password'
  }), [lang, email]);

  const input = 'lb-auth-input';
  const muted = 'lb-auth-muted';

  const alertError = (title, text) => Swal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonColor: '#08076d',
    background: theme === 'dark' ? '#1f2937' : '#fff',
    color: theme === 'dark' ? '#fff' : '#111827'
  });

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = window.setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [countdown]);

  const handleRequestOtp = async (e) => {
    e?.preventDefault?.();
    if(requestLock.current||retry||(step===2&&countdown>0))return;
    requestLock.current=true;setLoading(true);setNotice('');
    try {
      const response=await api.post('/auth/forgot-password', { email });
      setStep(2);
      setOtpCode('');
      setCountdown(deliverySeconds(response.data));
    } catch (error) {
      const wait=authRetry(error);if(wait){setRetry(wait);setNotice(lang==='id'?'Permintaan dibatasi sementara.':'Requests are temporarily limited.');return;}
      await alertError(
        lang === 'id' ? 'Gagal' : 'Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Kode reset belum dapat dikirim. Silakan coba lagi.' : 'The reset code could not be sent. Please try again.')
      );
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if(requestLock.current||retry||newPassword!==confirmPassword)return;
    requestLock.current=true;setLoading(true);setNotice('');
    try {
      await api.post('/auth/reset-password', { email, otpCode, newPassword });
      await Swal.fire({
        icon: 'success',
        title: lang === 'id' ? 'Berhasil!' : 'Success!',
        text: lang === 'id' ? 'Kata sandi Anda telah diperbarui. Silakan masuk kembali.' : 'Your password has been updated. Please log in again.',
        timer: 1800,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1f2937' : '#fff',
        color: theme === 'dark' ? '#fff' : '#111827'
      });
      useAuthStore.getState().clearLocalSession?.('PASSWORD_RESET');
      navigate('/login', { replace: true,state:{from:location.state?.from,email} });
    } catch (error) {
      const wait=authRetry(error);if(wait){setRetry(wait);setNotice(lang==='id'?'Permintaan dibatasi sementara.':'Requests are temporarily limited.');return;}
      await alertError(
        lang === 'id' ? 'Gagal Mengatur Ulang Kata Sandi' : 'Reset Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Kode verifikasi salah atau sudah kedaluwarsa.' : 'The verification code is incorrect or expired.')
      );
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  return (
    <div className="lb-auth-page" data-auth-theme={theme}>
      <Helmet>
        <title>{t.meta} | {portalBrand || 'HaloKarir'}</title>
        <meta name="robots" content="noindex,nofollow" />
        <meta name="description" content={t.sub1} />
      </Helmet>

      <StoreNavbar />

      <AuthShell
        theme={theme}
        lang={lang}
        step={step}
        title={step === 1 ? t.title1 : t.title2}
        subtitle={step === 1 ? t.sub1 : t.sub2}
        badge={lang === 'id' ? 'Pemulihan Akun' : 'Account Recovery'}
      >
        {step === 1 ? (
          <form onSubmit={handleRequestOtp} className="lb-auth-form"><HaloSsoButton mode="reset"/>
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

            <button disabled={loading||retry>0} className="lb-auth-primary">
              {loading ? t.wait : t.send}
            </button>
          </form>
        ) : (
          <form onSubmit={handleResetPassword} className="lb-auth-form">
            <label className="grid gap-2 text-sm font-black">
              {t.otp}
              <HaloOtpField label={t.otp} value={otpCode} onChange={setOtpCode}/>
            </label>

            <label className="grid gap-2 text-sm font-black">
              {t.pass}
              <div className="relative lb-auth-control">
                <Lock size={18} className={muted} aria-hidden="true" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  minLength={8}
                  maxLength={72}
                  required
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={`w-full pl-11 pr-12 py-3.5 rounded-xl border outline-none ${input}`}
                  placeholder={lang === 'id' ? 'Minimal 8 karakter' : 'Minimum 8 characters'}
                />
                <PasswordEye visible={showPassword} en={lang==='en'} onToggle={()=>setShowPassword(v=>!v)} />
              </div>
            </label>

            <label className="grid gap-2 text-sm font-black">{lang==='id'?'Konfirmasi kata sandi baru':'Confirm new password'}<input className="lb-auth-input" type="password" autoComplete="new-password" required minLength={8} maxLength={72} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)}/></label>
            {confirmPassword&&newPassword!==confirmPassword&&<p role="status" className="lb-auth-muted text-sm">{lang==='id'?'Konfirmasi kata sandi belum sama.':'Passwords do not match.'}</p>}
            <p className="lb-auth-muted text-sm">{lang==='id'?'Pengaturan ulang kata sandi tidak menonaktifkan Authenticator. Anda akan diminta masuk kembali.':'Resetting your password does not disable your authenticator. You will need to sign in again.'}</p>
            <button
              disabled={loading || retry>0 || otpCode.length !== 6 || newPassword.length < 8 || newPassword!==confirmPassword}
              className="lb-auth-primary"
            >
              {loading ? t.wait : t.save}
            </button>

            <button
              type="button"
              disabled={loading || countdown > 0 || retry>0}
              onClick={() => handleRequestOtp()}
              className="w-full text-xs font-black lb-auth-link hover:underline disabled:text-gray-500 disabled:cursor-not-allowed"
            >
              {countdown > 0
                ? (lang === 'id' ? `Kirim ulang kode dalam ${countdown} detik` : `Resend code in ${countdown}s`)
                : (lang === 'id' ? 'Kirim ulang kode' : 'Resend code')}
            </button>

            <button
              type="button" disabled={loading}
              onClick={() => {
                setStep(1);
                setOtpCode('');setNewPassword('');setConfirmPassword('');
              }}
              className={`block mx-auto text-xs font-bold ${muted} hover:underline`}
            >
              ← {t.change}
            </button>
          </form>
        )}

        {(notice||retry>0)&&<p role="status" className="lb-auth-muted text-sm">{notice} {retry>0&&retryText(retry,lang==='en')}</p>}
        <p className="lb-auth-bottom">
          <Link to="/login" className="font-black lb-auth-link hover:underline">{t.back}</Link>
        </p>
      </AuthShell>

      <StoreFooter />
    </div>
  );
}
