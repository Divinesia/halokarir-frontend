import {registrationEmail} from '../utils/documentJourneyV5032.mjs';
import {authRetry,deliverySeconds,retryText} from '../utils/authJourneyV501.mjs';
import {accountHelp,registrationIntent} from '../utils/journeyV47.mjs';
import {uiError} from '../utils/portalUiCopy.mjs';
import PasswordEye from '../components/PasswordEye';
import HaloOtpField from '../components/HaloOtpField';
import HaloSsoButton from '../components/HaloSsoButton';
import {onboardingDestination,accountDestination,suggestedAccount} from '../utils/lokerMarketing.mjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Globe2, KeyRound, Lock, Mail, Phone, UserRound } from 'lucide-react';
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
  if(data.message==='Terdaftar!')return lang==='en'?'This email is already registered. Sign in or reset your password.':'Email ini sudah terdaftar. Masuk atau atur ulang kata sandi Anda.';
  return uiError(error,lang==='en',fallback);
};

export default function Register() {
  const [namaLengkap, setNama] = useState('');
  const {search,state}=useLocation();
  const intent=new URLSearchParams(search);
  const next=onboardingDestination(intent.get('next'));
  const [accountType,setAccountType]=useState(()=>intent.get('type')==='company'?'COMPANY':intent.get('type')==='personal'?'PERSONAL':suggestedAccount(next)||'PERSONAL');
  const [email,setEmail]=useState(()=>typeof state?.email==='string'?state.email:'');
  const [noHp, setNoHp] = useState('');
  const [countryCode, setCountryCode] = useState('ID');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const requestLock=useRef(false);
  const [countdown, setCountdown] = useState(0);
  const [retry,setRetry]=useState(0),[notice,setNotice]=useState('');
  useEffect(()=>{if(!retry)return;const timer=window.setTimeout(()=>setRetry(v=>Math.max(0,v-1)),1000);return()=>window.clearTimeout(timer);},[retry]);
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
    sub: lang === 'id' ? 'Pilih jenis akun. Kami akan mengirim kode 6 digit ke email Anda untuk menyelesaikan pendaftaran.' : 'Choose an account type. We’ll email you a six-digit code to complete registration.',
    titleOtp: lang === 'id' ? 'Verifikasi email Anda' : 'Verify your email',
    otpSub: lang === 'id' ? `Masukkan kode verifikasi dari email ${email}.` : `Enter the verification code from ${email}.`,
    name: lang === 'id' ? 'Nama lengkap' : 'Full Name',
    email: lang === 'id' ? 'Alamat email' : 'Email Address',
    phone: lang === 'id' ? 'Nomor HP atau WhatsApp' : 'Phone / WhatsApp',
    phoneInvalid: lang === 'id' ? 'Nomor HP/WhatsApp tidak valid.' : 'Phone / WhatsApp number is invalid.',
    country: lang === 'id' ? 'Negara' : 'Country',
    pass: lang === 'id' ? 'Kata sandi' : 'Password',
    otp: lang === 'id' ? 'Kode verifikasi' : 'Verification code',
    send: lang === 'id' ? 'Kirim kode verifikasi' : 'Send verification code',
    verify: lang === 'id' ? 'Verifikasi dan masuk' : 'Verify & Continue',
    wait: lang === 'id' ? 'Memproses…' : 'Processing...',
    has: lang === 'id' ? 'Sudah memiliki akun?' : 'Already have an account?',
    login: lang === 'id' ? 'Masuk' : 'Sign in',
    resend: lang === 'id' ? 'Kirim ulang kode' : 'Resend code',
    resendWait: lang === 'id' ? 'Kirim ulang dalam' : 'Resend in',
    change: lang === 'id' ? 'Ubah data pendaftaran' : 'Change registration data',
    meta: lang === 'id' ? 'Daftar' : 'Register',
    terms: lang === 'id' ? 'Syarat & Ketentuan' : 'Terms of Service',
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
    if(requestLock.current||retry)return;
    if (!isValidPhone(noHp, countryCode)) {
      await alertError(lang === 'id' ? 'Periksa Nomor HP' : 'Check Phone Number', t.phoneInvalid);
      return;
    }

    if(!legalLoaded||(legalRequired&&(!legalAvailable||!legalAccepted)))return;
    const proof=currentProof();
    requestLock.current=true;setLoading(true);
    try {
      const response=await api.post('/auth/register', { email, password, namaLengkap, noHp: normalizePhone(noHp, countryCode), countryCode, accountType,...proof });
      setLegalProof(proof);
      setStep(2);
      setCountdown(deliverySeconds(response.data));
      setNotice(response.data.delivery==='existing'?(lang==='id'?'Gunakan kode email terakhir yang masih berlaku.':'Use the last valid email code.'):'');
      setOtpCode('');
    } catch (error) {
      const wait=authRetry(error);if(wait){setRetry(wait);setNotice(lang==='id'?'Tunggu sebelum meminta kode baru.':'Wait before requesting a new code.');return;}
      await alertError(
        lang === 'id' ? 'Gagal Mendaftar' : 'Registration Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Terjadi kesalahan saat mendaftar.' : 'An error occurred during registration.')
      );
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (countdown > 0 || loading || requestLock.current || retry) return;
    requestLock.current=true;setLoading(true);
    try {
      const response=await api.post('/auth/register', { email, password, namaLengkap, noHp: normalizePhone(noHp, countryCode), countryCode, accountType,...legalProof });
      setCountdown(deliverySeconds(response.data));
      setNotice(response.data.delivery==='existing'?(lang==='id'?'Gunakan kode email terakhir yang masih berlaku.':'Use the last valid email code.'):'');
      if(response.data.delivery==='existing')return;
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
      const wait=authRetry(error);if(wait){setRetry(wait);setNotice(lang==='id'?'Tunggu sebelum meminta kode baru.':'Wait before requesting a new code.');return;}
      await alertError(lang === 'id' ? 'Gagal Mengirim Kode' : 'Could Not Resend Code', localizedApiError(error, lang, lang === 'id' ? 'Gagal mengirim ulang kode.' : 'Failed to resend the code.'));
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if(loading||requestLock.current||retry)return;
    requestLock.current=true;setLoading(true);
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
      const wait=authRetry(error);if(wait){setRetry(wait);setNotice(lang==='id'?'Permintaan verifikasi dibatasi sementara.':'Verification requests are temporarily limited.');return;}
      await alertError(
        lang === 'id' ? 'Verifikasi Gagal' : 'Verification Failed',
        localizedApiError(error, lang, lang === 'id' ? 'Kode verifikasi salah atau sudah kedaluwarsa.' : 'Incorrect or expired OTP code.')
      );
    } finally {
      requestLock.current=false;setLoading(false);
    }
  };

  return (
    <div className="lb-auth-page" data-auth-theme={theme}>
      <Helmet>
        <title>{t.meta} | {legalConfig.brandName || 'HaloKarir'}</title>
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
          <form onSubmit={handleRegister} className="lb-auth-form" aria-busy={loading}><fieldset disabled={loading} className="lb-auth-form hk-auth-fields">
            <fieldset className="hk-auth-account-types"><legend>{lang==='en'?'Account type':'Jenis akun'}</legend><div>{[['PERSONAL',lang==='en'?'Job seeker':'Pencari kerja'],['COMPANY',lang==='en'?'Company':'Perusahaan']].map(([value,label])=><label key={value}><input type="radio" name="accountType" value={value} checked={accountType===value} onChange={()=>setAccountType(value)}/><span>{label}</span></label>)}</div><small className="lb-auth-muted font-normal">{accountHelp(accountType,lang==='en')}</small></fieldset>
            {registrationIntent(next,accountType,suggestedAccount(next),lang==='en')&&<p role="status" className="lb-auth-warning text-sm">{registrationIntent(next,accountType,suggestedAccount(next),lang==='en')}</p>}
            <HaloSsoButton returnTo={next} mode="register" accountType={accountType.toLowerCase()}/>
            <label className="grid gap-2 text-sm font-black">
              {t.name}
              <div className="relative lb-auth-control">
                <UserRound size={18} className={muted} aria-hidden="true" />
                <input
                  required
                  autoComplete="name"
                  minLength={2} maxLength={80}
                  value={namaLengkap}
                  onChange={(e) => setNama(e.target.value)}
                  className={`w-full pl-11 pr-4 py-3.5 rounded-xl border outline-none ${input}`}
                  placeholder="Budi Santoso"
                />
              </div>
            </label>

            <label className="grid gap-2 text-sm font-black">
              {registrationEmail(accountType,lang==='en').label}
              <div className="relative lb-auth-control">
                <Mail size={18} className={muted} aria-hidden="true" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-11 pr-4 py-3.5 rounded-xl border outline-none ${input}`}
                  placeholder={registrationEmail(accountType,lang==='en').placeholder}
                  aria-describedby={accountType==='COMPANY'?'company-email-hint':undefined}
                />
              </div>
              {accountType==='COMPANY'&&<small id="company-email-hint" className="lb-auth-muted font-normal">{registrationEmail(accountType,lang==='en').hint}</small>}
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
                <PasswordEye visible={showPassword} en={lang==='en'} onToggle={()=>setShowPassword(v=>!v)} />
              </div>
              {password.length > 0 && (
                <p role="status" className={`text-[11px] ${password.length >= 8 ? muted : 'lb-auth-warning'}`}>
                  {password.length >= 8
                    ? (lang === 'id' ? 'Panjang kata sandi sudah memenuhi syarat.' : 'Password length meets the requirement.')
                    : (lang === 'id' ? 'Gunakan minimal 8 karakter.' : 'Use at least 8 characters.')}
                </p>
              )}
            </label>

            <div className="hk-register-choices">
              {legalAvailable&&<><label><input type="checkbox" checked={legalAccepted} onChange={e=>setLegalAccepted(e.target.checked)} required={legalAvailable} disabled={!legalLoaded}/><span>{lang==='en'?'I agree to the ':'Saya menyetujui '}<Link to={lang==='en'?'/en/terms':'/terms'} target="_blank" rel="noopener noreferrer" className="lb-auth-link underline">{t.terms}</Link>{lang==='en'?' and acknowledge the ':' dan telah membaca '}<Link to={lang==='en'?'/en/privacy':'/privacy'} target="_blank" rel="noopener noreferrer" className="lb-auth-link underline">{t.privacy}</Link>. <strong>{lang==='en'?'(Required)':'(Wajib)'}</strong></span></label>
              <label><input type="checkbox" checked={marketingConsent} onChange={e=>setMarketingConsent(e.target.checked)} disabled={!legalAvailable}/><span>{lang==='en'?'Email me reminders and offers from HaloKarir.':'Saya ingin menerima pengingat dan penawaran HaloKarir melalui email.'} <strong>{lang==='en'?'(Optional)':'(Opsional)'}</strong></span></label></>}
              {legalRequired&&!legalAvailable&&legalLoaded&&<p role="status" className={muted}>{lang==='en'?'Registration policies are not available in this language. Switch languages or contact support.':'Kebijakan pendaftaran belum lengkap dalam bahasa ini. Ganti bahasa atau hubungi tim bantuan.'}</p>}
            </div>
            <button disabled={loading||retry>0||!legalLoaded||(legalRequired&&(!legalAvailable||!legalAccepted))} className="lb-auth-primary">{loading ? t.wait : t.send}</button>
            <p className="lb-auth-muted text-sm text-center">{lang==='en'?'Your account is activated after email verification. Registration is free.':'Akun Anda aktif setelah verifikasi email. Pendaftaran gratis.'}</p></fieldset>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="lb-auth-form">
            <label className="grid gap-2 text-sm font-black">
              {t.otp}
              <HaloOtpField label={t.otp} value={otpCode} onChange={setOtpCode} autoSubmit disabled={loading||retry>0}/>
            </label>

            <button disabled={loading || retry>0 || otpCode.length !== 6} className="lb-auth-primary">
              {loading ? t.wait : t.verify}
            </button>

            <div className="text-center space-y-3">
              <p className={`text-xs ${muted}`}>{lang==='en'?'Check your inbox and spam folder. Use the most recent code if you request another.':'Periksa kotak masuk dan folder spam. Gunakan kode terbaru jika meminta pengiriman ulang.'}</p>
              {countdown > 0
                ? <p className={`text-xs ${muted}`}>{t.resendWait} <span className="font-black lb-auth-link">{countdown}s</span></p>
                : <button type="button" disabled={loading||retry>0} onClick={handleResendOtp} className="text-sm font-black lb-auth-link">{t.resend}</button>}
              <button
                type="button" disabled={loading}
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

        {(notice||retry>0)&&<p role="status" className="lb-auth-muted text-sm">{notice} {retry>0&&retryText(retry,lang==='en')}</p>}
        {step===1&&<p className="lb-auth-bottom">
          {t.has}{' '}
          <Link to={next==='/dashboard'?'/login':'/login?'+new URLSearchParams({next}).toString()} className="font-black lb-auth-link hover:underline">{t.login}</Link>
        </p>}
      </AuthShell>

      <StoreFooter />
    </div>
  );
}
