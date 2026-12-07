import HaloOtpField from '../components/HaloOtpField';
import HaloSsoButton from '../components/HaloSsoButton';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/axios';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';
import { StoreFooter, StoreNavbar } from '../components/StoreChrome';
import AuthShell from '../components/AuthShell';

const localizedApiError = (error, lang, fallback) => {
  const data = error?.response?.data || {};
  return lang === 'en' ? (data.messageEn || fallback) : (data.message || fallback);
};

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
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
    sub2: lang === 'id' ? `Jika ${email} terdaftar dan aktif, kode OTP reset telah dikirim.` : `If ${email} is registered and active, a password-reset OTP has been sent.`,
    email: lang === 'id' ? 'Alamat Email' : 'Email Address',
    otp: lang === 'id' ? 'Kode OTP' : 'OTP Code',
    pass: lang === 'id' ? 'Kata Sandi Baru' : 'New Password',
    send: lang === 'id' ? 'Kirim Kode OTP' : 'Send OTP Code',
    save: lang === 'id' ? 'Simpan Kata Sandi Baru' : 'Save New Password',
    wait: lang === 'id' ? 'Memproses...' : 'Processing...',
    change: lang === 'id' ? 'Ubah email' : 'Change email',
    back: lang === 'id' ? 'Kembali ke Halaman Masuk' : 'Back to Sign In',
    meta: lang === 'id' ? 'Lupa Kata Sandi | LokerBumiayu' : 'Forgot Password | LokerBumiayu'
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
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setStep(2);
      setOtpCode('');
      setCountdown(60);
    } catch (error) {
      await alertError(
        lang === 'id' ? 'Gagal' : 'Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Kode reset belum dapat dikirim. Silakan coba lagi.' : 'The reset code could not be sent. Please try again.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, otpCode, newPassword });
      await Swal.fire({
        icon: 'success',
        title: lang === 'id' ? 'Berhasil!' : 'Success!',
        text: lang === 'id' ? 'Kata sandi Anda telah diperbarui. Silakan login kembali.' : 'Your password has been updated. Please log in again.',
        timer: 1800,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1f2937' : '#fff',
        color: theme === 'dark' ? '#fff' : '#111827'
      });
      useAuthStore.getState().clearLocalSession?.('PASSWORD_RESET');
      navigate('/login', { replace: true });
    } catch (error) {
      await alertError(
        lang === 'id' ? 'Gagal Mengatur Ulang Kata Sandi' : 'Reset Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Kode OTP salah atau telah kedaluwarsa.' : 'OTP code is incorrect or expired.')
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lb-auth-page" data-auth-theme={theme}>
      <Helmet>
        <title>{t.meta}</title>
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

            <button disabled={loading} className="lb-auth-primary">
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

            <button
              disabled={loading || otpCode.length !== 6 || newPassword.length < 8}
              className="lb-auth-primary"
            >
              {loading ? t.wait : t.save}
            </button>

            <button
              type="button"
              disabled={loading || countdown > 0}
              onClick={() => handleRequestOtp()}
              className="w-full text-xs font-black lb-auth-link hover:underline disabled:text-gray-500 disabled:cursor-not-allowed"
            >
              {countdown > 0
                ? (lang === 'id' ? `Kirim ulang OTP dalam ${countdown} detik` : `Resend OTP in ${countdown}s`)
                : (lang === 'id' ? 'Kirim ulang OTP' : 'Resend OTP')}
            </button>

            <button
              type="button"
              onClick={() => {
                setStep(1);
                setOtpCode('');
              }}
              className={`block mx-auto text-xs font-bold ${muted} hover:underline`}
            >
              ← {t.change}
            </button>
          </form>
        )}

        <p className="lb-auth-bottom">
          <Link to="/login" className="font-black lb-auth-link hover:underline">{t.back}</Link>
        </p>
      </AuthShell>

      <StoreFooter />
    </div>
  );
}
