import HaloOtpField from '../components/HaloOtpField';
import HaloSsoButton from '../components/HaloSsoButton';
import {onboardingDestination,accountDestination,suggestedAccount} from '../utils/lokerMarketing.mjs';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Eye, EyeOff, Globe2, KeyRound, Lock, Mail, Phone, UserRound } from 'lucide-react';
import Swal from 'sweetalert2';
import api from '../api/axios';
import {useSiteConfigStore} from '../store/siteConfigStore';
import { useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { StoreFooter, StoreNavbar } from '../components/StoreChrome';
import AuthShell from '../components/AuthShell';
import { getPhoneDialCode, isPhoneCountrySupported, isValidPhone, normalizePhone, phoneValueForCountryChange, sanitizePhoneInput } from '../utils/phone';
import { COUNTRY_OPTIONS, getCountryName } from '../utils/countries';
import { trackMarketingEvent } from '../utils/marketingTracking';

const localizedApiError = (error, lang, fallback) => {
  const data = error?.response?.data || {};
  return lang === 'en' ? (data.messageEn || fallback) : (data.message || fallback);
};

export default function Register() {
  const [namaLengkap, setNama] = useState('');
  const {search}=useLocation();
  const intent=new URLSearchParams(search);
  const next=onboardingDestination(intent.get('next'));
  const [accountType,setAccountType]=useState(()=>intent.get('type')==='company'?'COMPANY':intent.get('type')==='personal'?'PERSONAL':suggestedAccount(next)||'PERSONAL');
  const [email, setEmail] = useState('');
  const [noHp, setNoHp] = useState('');
  const [countryCode, setCountryCode] = useState('ID');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const {config:legalConfig,loaded:legalLoaded}=useSiteConfigStore();
  const [legalAccepted,setLegalAccepted]=useState(false),[marketingConsent,setMarketingConsent]=useState(false),[legalProof,setLegalProof]=useState(null);

  const login = useAuthStore((state) => state.login);
  const { theme, lang } = useAppStore();
  const navigate = useNavigate();
  const legalLocale=lang==='en'?'en':'id',termsVersion=legalConfig.legalMeta?.terms?.[legalLocale]?.version,privacyVersion=legalConfig.legalMeta?.privacy?.[legalLocale]?.version;
  const legalAvailable=!!(legalConfig.legal?.terms?.[legalLocale]&&legalConfig.legal?.privacy?.[legalLocale]);
  const legalRequired=['id','en'].some(l=>legalConfig.legal?.terms?.[l]||legalConfig.legal?.privacy?.[l]);
  useEffect(()=>{if(step===1)setLegalAccepted(false)},[termsVersion,privacyVersion,legalLocale,step]);
  const currentProof=()=>({legalAccepted,marketingConsent,legalLocale,termsVersion,privacyVersion});

  const t = useMemo(() => ({
    title: lang === 'id' ? 'Mulai dengan akun gratis' : 'Create a free account',
    sub: lang === 'id' ? 'Pilih akun personal untuk karier Anda atau akun perusahaan untuk rekrutmen.' : 'Choose a personal account for your career or a company account for recruitment.',
    titleOtp: lang === 'id' ? 'Verifikasi email Anda' : 'Verify your email',
    otpSub: lang === 'id' ? `Kode verifikasi telah dikirim ke ${email}.` : `A verification code was sent to ${email}.`,
    name: lang === 'id' ? 'Nama Lengkap' : 'Full Name',
    email: lang === 'id' ? 'Alamat Email' : 'Email Address',
    phone: lang === 'id' ? 'No HP / WhatsApp' : 'Phone / WhatsApp',
    phoneInvalid: lang === 'id' ? 'Nomor HP/WhatsApp tidak valid.' : 'Phone / WhatsApp number is invalid.',
    country: lang === 'id' ? 'Negara' : 'Country',
    pass: lang === 'id' ? 'Kata Sandi' : 'Password',
    otp: lang === 'id' ? 'Kode OTP' : 'OTP Code',
    send: lang === 'id' ? 'Kirim Kode OTP' : 'Send OTP Code',
    verify: lang === 'id' ? 'Verifikasi & Masuk' : 'Verify & Continue',
    wait: lang === 'id' ? 'Memproses...' : 'Processing...',
    has: lang === 'id' ? 'Sudah memiliki akun?' : 'Already have an account?',
    login: lang === 'id' ? 'Masuk' : 'Sign in',
    resend: lang === 'id' ? 'Kirim ulang OTP' : 'Resend OTP',
    resendWait: lang === 'id' ? 'Kirim ulang dalam' : 'Resend in',
    change: lang === 'id' ? 'Ubah data pendaftaran' : 'Change registration data',
    meta: lang === 'id' ? 'Daftar | LokerBumiayu' : 'Register | LokerBumiayu',
    legalPrefix: lang === 'id' ? 'Dengan membuat akun, Anda menyetujui' : 'By creating an account, you agree to the',
    terms: lang === 'id' ? 'Syarat & Ketentuan' : 'Terms of Service',
    legalJoin: lang === 'id' ? 'dan mengakui' : 'and acknowledge the',
    privacy: lang === 'id' ? 'Kebijakan Privasi' : 'Privacy Policy',
    cookies: lang === 'id' ? 'Kebijakan Cookie' : 'Cookie Policy'
  }), [lang, email]);

  const input = 'lb-auth-input';
  const muted = 'lb-auth-muted';

  useEffect(() => {
    if (countdown <= 0 || step !== 2) return undefined;
    const timer = window.setInterval(() => setCountdown((v) => Math.max(0, v - 1)), 1000);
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

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!isValidPhone(noHp, countryCode)) {
      await alertError(lang === 'id' ? 'Periksa Nomor HP' : 'Check Phone Number', t.phoneInvalid);
      return;
    }

    if(!legalLoaded||(legalRequired&&(!legalAvailable||!legalAccepted)))return;
    const proof=currentProof();
    setLoading(true);
    try {
      await api.post('/auth/register', { email, password, namaLengkap, noHp: normalizePhone(noHp, countryCode), countryCode, accountType,...proof });
      setLegalProof(proof);
      setStep(2);
      setCountdown(60);
      setOtpCode('');
    } catch (error) {
      await alertError(
        lang === 'id' ? 'Gagal Mendaftar' : 'Registration Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Terjadi kesalahan saat mendaftar.' : 'An error occurred during registration.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || loading) return;
    setLoading(true);
    try {
      await api.post('/auth/register', { email, password, namaLengkap, noHp: normalizePhone(noHp, countryCode), countryCode, accountType,...legalProof });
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
      await alertError(lang === 'id' ? 'Gagal Mengirim Kode' : 'Could Not Resend Code', localizedApiError(error, lang, lang === 'id' ? 'Gagal mengirim ulang OTP.' : 'Failed to resend the OTP.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if(loading)return;
    setLoading(true);
    try {
      const res = await api.post('/auth/verify-register-otp', { email, otpCode,...legalProof });
      login(res.data.user, res.data.token);
      trackMarketingEvent('sign_up', { method: 'email_otp' }, { dedupeId: res.data.user?.id || null, adsType: 'signup' });
      await Swal.fire({
        icon: 'success',
        title: lang === 'id' ? 'Registrasi Berhasil!' : 'Registration Successful!',
        text: lang === 'id' ? 'Akun Anda berhasil diverifikasi.' : 'Your account has been verified.',
        timer: 1400,
        showConfirmButton: false,
        background: theme === 'dark' ? '#1f2937' : '#fff',
        color: theme === 'dark' ? '#fff' : '#111827'
      });
      navigate(res.data.user?.role==='ADMIN'?'/admin':accountDestination(next,res.data.user?.accountType),{replace:true});
    } catch (error) {
      await alertError(
        lang === 'id' ? 'Verifikasi Gagal' : 'Verification Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Kode OTP salah atau telah kedaluwarsa.' : 'Incorrect or expired OTP code.')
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
        <meta name="description" content={t.sub} />
      </Helmet>

      <StoreNavbar />

      <AuthShell
        theme={theme}
        lang={lang}
        step={step}
        title={step === 1 ? t.title : t.titleOtp}
        subtitle={step === 1 ? t.sub : t.otpSub}
      >
        {step === 1 ? (
          <form onSubmit={handleRegister} className="lb-auth-form"><HaloSsoButton returnTo={next} mode="register"/>
            <fieldset className="hk-auth-account-types"><legend>{lang==='en'?'Account type':'Jenis akun'}</legend><div>{[['PERSONAL',lang==='en'?'Job seeker':'Pencari kerja'],['COMPANY',lang==='en'?'Company':'Perusahaan']].map(([value,label])=><label key={value}><input type="radio" name="accountType" value={value} checked={accountType===value} onChange={()=>setAccountType(value)}/><span>{label}</span></label>)}</div><small className="lb-auth-muted font-normal">{accountType==='PERSONAL'?(lang==='en'?'Create documents, apply for jobs and submit vacancies.':'Buat dokumen, lamar pekerjaan, dan ajukan lowongan.'):(lang==='en'?'Post vacancies and manage applicants after company verification.':'Pasang lowongan dan kelola pelamar setelah verifikasi perusahaan.')}</small></fieldset>
            <label className="grid gap-2 text-sm font-black">
              {t.name}
              <div className="relative lb-auth-control">
                <UserRound size={18} className={muted} aria-hidden="true" />
                <input
                  required
                  autoComplete="name"
                  value={namaLengkap}
                  onChange={(e) => setNama(e.target.value)}
                  className={`w-full pl-11 pr-4 py-3.5 rounded-xl border outline-none ${input}`}
                  placeholder="Budi Santoso"
                />
              </div>
            </label>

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
              {t.phone}
              <div className="relative lb-auth-control">
                <Phone size={18} className={muted} aria-hidden="true" />
                <input
                  type="tel"
                  required
                  inputMode="tel"
                  autoComplete="tel"
                  value={noHp}
                  onChange={(e) => setNoHp(sanitizePhoneInput(e.target.value))}
                  onBlur={() => { const normalized = normalizePhone(noHp, countryCode); if (normalized) setNoHp(normalized); }}
                  className={`w-full pl-11 pr-4 py-3.5 rounded-xl border outline-none ${input}`}
                  placeholder={countryCode === 'ID' ? '081234567890' : `${getPhoneDialCode(countryCode)}…`}
                />
              </div>
              {noHp && !isValidPhone(noHp, countryCode) && (
                <p role="status" className="text-[11px] lb-auth-error">{t.phoneInvalid}</p>
              )}
            </label>

            <label className="grid gap-2 text-sm font-black">
              {t.country}
              <div className="relative lb-auth-control">
                <Globe2 size={18} className={muted} aria-hidden="true" />
                <select
                  required
                  autoComplete="country"
                  value={countryCode}
                  onChange={(e) => {
                    const nextCountry = e.target.value;
                    setCountryCode(nextCountry);
                    setNoHp(phoneValueForCountryChange(nextCountry));
                  }}
                  className={`w-full pl-11 pr-10 py-3.5 rounded-xl border outline-none ${input}`}
                >
                  {COUNTRY_OPTIONS.filter((country) => isPhoneCountrySupported(country.code)).map((country) => (
                    <option key={country.code} value={country.code}>{getCountryName(country.code, lang)} ({getPhoneDialCode(country.code)})</option>
                  ))}
                </select>
              </div>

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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
              {password.length > 0 && (
                <p role="status" className={`text-[11px] ${password.length >= 8 ? muted : 'lb-auth-warning'}`}>
                  {password.length >= 8
                    ? (lang === 'id' ? 'Panjang kata sandi sudah memenuhi syarat.' : 'Password length meets the requirement.')
                    : (lang === 'id' ? 'Gunakan minimal 8 karakter.' : 'Use at least 8 characters.')}
                </p>
              )}
            </label>

            <div className="grid gap-3 text-sm">
              <label className="flex items-start gap-2"><input className="mt-1 shrink-0" type="checkbox" checked={legalAccepted} onChange={e=>setLegalAccepted(e.target.checked)} required={legalAvailable} disabled={!legalLoaded}/><span>{lang==='en'?'I agree to the ':'Saya menyetujui '}<Link to={lang==='en'?'/en/terms':'/terms'} target="_blank" rel="noopener noreferrer" className="lb-auth-link underline">{t.terms}</Link>{lang==='en'?' and acknowledge the ':' dan telah membaca '}<Link to={lang==='en'?'/en/privacy':'/privacy'} target="_blank" rel="noopener noreferrer" className="lb-auth-link underline">{t.privacy}</Link>.</span></label>
              <label className="flex items-start gap-2"><input className="mt-1 shrink-0" type="checkbox" checked={marketingConsent} onChange={e=>setMarketingConsent(e.target.checked)} disabled={!legalAvailable}/><span>{lang==='en'?'Send me optional reminder and offer emails from the HaloKarir network.':'Saya ingin menerima email pengingat dan penawaran layanan dari jaringan HaloKarir (opsional).'} <span className={muted}>{lang==='en'?'You can unsubscribe at any time.':'Dapat dinonaktifkan kapan saja.'}</span></span></label>
              <p className={`text-xs ${muted}`}><Link to={lang==='en'?'/en/cookies':'/cookies'} target="_blank" rel="noopener noreferrer" className="lb-auth-link underline">{t.cookies}</Link> — {lang==='en'?'Cookie preferences are managed separately.':'Preferensi cookie diatur secara terpisah.'}</p>
              {!legalAvailable&&legalLoaded&&<p className={muted}>{lang==='en'?'The policy is not available in this language. Contact support for information.':'Kebijakan belum tersedia dalam bahasa ini. Hubungi tim dukungan untuk informasi.'}</p>}
            </div>
            <button disabled={loading||!legalLoaded||(legalRequired&&(!legalAvailable||!legalAccepted))} className="lb-auth-primary">{loading ? t.wait : t.send}</button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="lb-auth-form">
            <label className="grid gap-2 text-sm font-black">
              {t.otp}
              <HaloOtpField label={t.otp} value={otpCode} onChange={setOtpCode} autoSubmit disabled={loading}/>
            </label>

            <button disabled={loading || otpCode.length !== 6} className="lb-auth-primary">
              {loading ? t.wait : t.verify}
            </button>

            <div className="text-center space-y-3">
              {countdown > 0
                ? <p className={`text-xs ${muted}`}>{t.resendWait} <span className="font-black lb-auth-link">{countdown}s</span></p>
                : <button type="button" onClick={handleResendOtp} className="text-sm font-black lb-auth-link">{t.resend}</button>}
              <button
                type="button"
                onClick={() => {
                  setStep(1);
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

        <p className="lb-auth-bottom">
          {t.has}{' '}
          <Link to={next==='/dashboard'?'/login':'/login?'+new URLSearchParams({next}).toString()} className="font-black lb-auth-link hover:underline">{t.login}</Link>
        </p>
      </AuthShell>

      <StoreFooter />
    </div>
  );
}
