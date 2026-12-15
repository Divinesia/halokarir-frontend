import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';
import {
  PRIVACY_EVENT_OPEN,
  PRIVACY_CONSENT_KEY,
  PRIVACY_EVENT_AUDIT_ERROR,
  PRIVACY_EVENT_CHANGED,
  PRIVACY_CONSENT_VERSION,
  flushConsentAuditQueue,
  acceptAllConsent,
  applyStoredConsent,
  getGlobalPrivacyControl,
  readConsent,
  rejectOptionalConsent,
  saveConsent,
  syncPrivacyConsentWithServer,
} from '../utils/privacyConsent';
import { useModalA11y } from '../utils/accessibility';

const Toggle = ({ checked, disabled, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => !disabled && onChange?.(!checked)}
    className={`relative inline-flex h-11 w-14 shrink-0 items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${checked ? 'bg-cyan-500' : 'bg-gray-400/50'} ${disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'}`}
  >
    <span className={`inline-block h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-7' : 'translate-x-1'}`} />
  </button>
);

export default function CookieConsent() {
  const { theme, lang } = useAppStore();
  const userId = useAuthStore((state) => state.user?.id || null);
  const dark = theme === 'dark';
  const [saveError,setSaveError]=useState('');
  const [auditWarning,setAuditWarning]=useState(false);
  const [saving,setSaving]=useState(false);
  const [consent, setConsent] = useState(() => readConsent());
  const [open, setOpen] = useState(() => !readConsent());
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [analytics, setAnalytics] = useState(() => readConsent()?.analytics === true);
  const [marketing, setMarketing] = useState(() => readConsent()?.marketing === true);
  const [preferenceSource, setPreferenceSource] = useState('PREFERENCES');
  const gpc = useMemo(() => getGlobalPrivacyControl(), []);
  const detailsClose = () => {
    // Without a stored choice, Escape returns to the banner rather than
    // silently dismissing a dialog without recording a preference.
    setDetailsOpen(false);
    if (consent) setOpen(false);
  };
  const bannerRef = useRef(null);
  useEffect(() => {
    const banner = bannerRef.current;
    if (!open || detailsOpen || !banner) return;
    const root = document.documentElement;
    const measure = () => root.style.setProperty('--hk-consent-space', Math.ceil(banner.getBoundingClientRect().height) + 'px');
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(banner);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      root.style.removeProperty('--hk-consent-space');
    };
  }, [open, detailsOpen]);
  const dialogRef = useModalA11y(open && detailsOpen, detailsClose);

  const t = useMemo(() => lang === 'en' ? {
    title: 'Your privacy choices',
    intro: 'Essential cookies are always active. Choose Accept All to allow optional analytics and advertising measurement (Google, and where configured, Meta and TikTok), Reject Optional, or customize each permission.',
    accept: 'Accept All',
    reject: 'Reject Optional',
    manage: 'Manage choices',
    save: 'Save preferences',
    close: 'Close',
    back: 'Back',
    necessary: 'Required',
    necessaryDesc: 'Needed for security, authentication, consent records, and core service features. These cannot be switched off here.',
    analytics: 'Analytics',
    analyticsDesc: 'Google Analytics measures visits and usage only when this permission is granted.',
    advertising: 'Advertising measurement',
    advertisingDesc: 'Allow limited Google Ads conversion measurement and, where configured, non-personalized AdSense ads on public content. Ad cookies are permitted only with your consent and without a GPC signal. Where configured, Meta and TikTok Pixel can measure visits to selected public pages. They may process device information and advertising identifiers. Automated matching and enhanced conversions are not used by our integration.',
    notUsed: 'Optional; enabled only with consent',
    gpc: 'Global Privacy Control (GPC) is active. You may enable Google Ads conversion measurement without advertising cookies or click IDs. Google Consent Mode will keep ad_storage, ad_user_data and ad_personalization denied; measured conversions may be limited. Meta and TikTok Pixel remain disabled.',
    learn: 'Learn more',
    privacy: 'Privacy Policy',
    cookies: 'Cookie Policy',
  } : {
    title: 'Pilihan privasi Anda',
    intro: 'Cookie penting selalu aktif. Pilih Terima Semua untuk mengizinkan analitik dan pengukuran iklan opsional (Google, serta Meta dan TikTok jika dikonfigurasi), Tolak Opsional, atau sesuaikan izin masing-masing.',
    accept: 'Terima Semua',
    reject: 'Tolak Opsional',
    manage: 'Atur pilihan',
    save: 'Simpan preferensi',
    close: 'Tutup',
    back: 'Kembali',
    necessary: 'Diperlukan',
    necessaryDesc: 'Diperlukan untuk keamanan, autentikasi, catatan persetujuan, dan fungsi inti layanan. Kategori ini tidak dapat dimatikan di sini.',
    analytics: 'Analitik',
    analyticsDesc: 'Google Analytics mengukur kunjungan dan penggunaan situs hanya setelah izin diberikan.',
    advertising: 'Pengukuran iklan',
    advertisingDesc: 'Izinkan pengukuran konversi Google Ads terbatas dan, jika dikonfigurasi, iklan AdSense nonpersonal pada konten publik. Cookie iklan hanya diizinkan jika Anda setuju dan browser tidak mengaktifkan GPC. Jika dikonfigurasi, Meta dan TikTok Pixel dapat mengukur kunjungan pada halaman publik tertentu. Penyedia dapat memproses informasi perangkat dan pengenal iklan. Integrasi kami tidak menggunakan pencocokan otomatis atau enhanced conversions.',
    notUsed: 'Opsional; aktif hanya dengan persetujuan',
    gpc: 'Global Privacy Control (GPC) aktif. Anda tetap boleh memilih pengukuran konversi Google Ads tanpa cookie iklan atau ID klik. Google Consent Mode menjaga ad_storage, ad_user_data, dan ad_personalization pada status denied; hasil pengukuran mungkin terbatas. Meta dan TikTok Pixel tetap nonaktif.',
    learn: 'Pelajari lebih lanjut',
    privacy: 'Kebijakan Privasi',
    cookies: 'Kebijakan Cookie',
  }, [lang]);

  useEffect(() => {
    const stored = applyStoredConsent();
    if (stored) {
      setConsent(stored);
      setAnalytics(stored.analytics === true);
      setMarketing(stored.marketing === true);
      setOpen(false);
    }
  }, []);

  useEffect(() => {
    syncPrivacyConsentWithServer()
      .then((synced) => {
        if (!synced) {setOpen(true);return;}
        setConsent(synced);
        setAnalytics(synced.analytics === true);
        setMarketing(synced.marketing === true);
        setOpen(false);
      })
      .catch(() => {});
  }, [userId]);

  // Synchronize consent UI across open tabs. The bootstrap also updates Google tags.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== PRIVACY_CONSENT_KEY && event.key !== null) return;
      const current = readConsent();
      setConsent(current);
      setAnalytics(current?.analytics === true);
      setMarketing(current?.marketing === true);
      setOpen(!current);
      setDetailsOpen(false);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    const openPreferences = (event) => {
      const current = readConsent();
      setConsent(current);
      setAnalytics(current?.analytics === true);
      setMarketing(current?.marketing === true);
      setPreferenceSource(String(event?.detail?.source || 'PREFERENCES'));
      setDetailsOpen(true);
      setOpen(true);
    };
    window.addEventListener(PRIVACY_EVENT_OPEN, openPreferences);
    return () => window.removeEventListener(PRIVACY_EVENT_OPEN, openPreferences);
  }, []);

  const commit = (next) => {
    setConsent(next);
    setAnalytics(next.analytics === true);
    setMarketing(next.marketing === true);
    setOpen(false);
    setDetailsOpen(false);
  };

  async function persist(fn){setSaving(true);setSaveError('');try{if(!PRIVACY_CONSENT_VERSION)await syncPrivacyConsentWithServer();commit(fn());}catch(e){setSaveError(lang==='en'?'Could not save preferences. Please retry.':'Preferensi belum dapat disimpan. Coba lagi.');}finally{setSaving(false);}}
  const accept=()=>persist(()=>acceptAllConsent(detailsOpen?preferenceSource:'BANNER'));
  const reject=()=>persist(()=>rejectOptionalConsent(detailsOpen?preferenceSource:'BANNER'));
  const save=()=>persist(()=>saveConsent({analytics,marketing},{action:'SAVE_PREFERENCES',source:preferenceSource}));
  useEffect(()=>{const onChanged=()=>{const current=readConsent();setConsent(current);if(!current){setOpen(true);setAnalytics(false);setMarketing(false);}};const warning=()=>setAuditWarning(true);const retry=()=>void flushConsentAuditQueue();window.addEventListener(PRIVACY_EVENT_CHANGED,onChanged);window.addEventListener(PRIVACY_EVENT_AUDIT_ERROR,warning);window.addEventListener('online',retry);window.addEventListener('focus',retry);return()=>{window.removeEventListener(PRIVACY_EVENT_CHANGED,onChanged);window.removeEventListener(PRIVACY_EVENT_AUDIT_ERROR,warning);window.removeEventListener('online',retry);window.removeEventListener('focus',retry)}},[]);

  const shell = dark
    ? 'bg-[#101f32] border-[#29415b] text-slate-100 shadow-xl shadow-black/35'
    : 'bg-white border-slate-200 text-slate-900 shadow-xl shadow-slate-900/15';
  const muted = dark ? 'text-slate-300' : 'text-slate-600';
  const subtle = dark ? 'text-slate-400' : 'text-slate-500';
  const soft = dark ? 'bg-[#17293e] border-[#344860]' : 'bg-slate-50 border-slate-200';
  const secondaryButton = dark
    ? 'border-[#405570] text-slate-100 hover:bg-white/[0.06]'
    : 'border-slate-300 text-slate-800 hover:bg-slate-50';
  const linkColor = dark ? 'text-cyan-300' : 'text-blue-700';
  const primaryButton = 'lb-consent-primary';
  const buttonBase = 'pm-touch-target min-h-11 rounded-lg px-4 py-2.5 text-sm font-semibold text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent';

  return (
    <>
      {open && (
        <div
          ref={bannerRef}
          data-hk-cookie-open="true"
          className={detailsOpen
            ? 'fixed inset-0 z-[100000] flex items-center justify-center bg-slate-950/55 p-3 sm:p-5 pointer-events-none'
            : 'fixed inset-x-0 bottom-0 z-[100000] p-3 pb-[max(.75rem,env(safe-area-inset-bottom))] sm:p-4 pointer-events-none'}
          role={detailsOpen ? undefined : 'region'}
          aria-label={detailsOpen ? undefined : t.title}
        >
          <div
            ref={detailsOpen ? dialogRef : undefined}
            tabIndex={detailsOpen ? -1 : undefined}
            role={detailsOpen ? 'dialog' : undefined}
            aria-modal={detailsOpen ? 'true' : undefined}
            aria-labelledby={detailsOpen ? 'privacy-dialog-title' : undefined}
            aria-describedby={detailsOpen ? 'privacy-dialog-description' : undefined}
            className={`pointer-events-auto mx-auto w-full ${detailsOpen ? 'max-w-2xl' : 'max-w-5xl'} rounded-xl border max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain ${shell}`}
          >
            {auditWarning&&<p role="status" className={muted}>{lang==='en'?'A previous audit record could not be registered. Review and save your preferences again.':'Catatan persetujuan sebelumnya tidak dapat direkam. Tinjau dan simpan kembali pilihan Anda.'}</p>}{saveError&&<p role="alert" className="text-red-600 dark:text-red-300 mb-3">{saveError}</p>}
            {!detailsOpen ? (
              <div className="hk-consent-summary p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center gap-4 lg:gap-6">
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-semibold tracking-tight">{t.title}</h2>
                  <p className={`mt-1 text-sm leading-relaxed ${muted}`}>{lang==='en'?'Essential cookies keep this site running. You choose whether to allow analytics and ad measurement.':'Cookie penting menjaga situs tetap berfungsi. Anda bebas memilih cookie analitik dan pengukuran iklan.'}</p>
                  <div className="hk-policy-links mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <Link to={lang==='en'?'/en/cookies':'/cookies'} className={`${linkColor} hover:underline focus-visible:underline`}>{t.cookies}</Link>
                    <Link to={lang==='en'?'/en/privacy':'/privacy'} className={`${linkColor} hover:underline focus-visible:underline`}>{t.privacy}</Link>
                  </div>
                </div>
                <div className="hk-choices grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-wrap lg:justify-end gap-2 shrink-0">
                  <button type="button" onClick={reject} disabled={saving} className={`${buttonBase} border ${secondaryButton}`}>{t.reject}</button>
                  <button type="button" onClick={() => { setPreferenceSource('BANNER_PREFERENCES'); setDetailsOpen(true); }} disabled={saving} className={`${buttonBase} border ${secondaryButton}`}>{t.manage}</button>
                  <button type="button" onClick={accept} disabled={saving} className={`${buttonBase} ${primaryButton}`}>{t.accept}</button>
                </div>
              </div>
            ) : (
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3 justify-between">
                  <div className="min-w-0 flex-1">
                    <h2 id="privacy-dialog-title" className="text-lg font-semibold tracking-tight">{t.title}</h2>
                    <p id="privacy-dialog-description" className={`mt-1 text-sm leading-relaxed ${muted}`}>{t.intro}</p>
                  </div>
                  <button type="button" onClick={detailsClose} className={`pm-touch-target shrink-0 inline-flex items-center justify-center rounded-lg p-2 ${dark ? 'hover:bg-white/[0.06]' : 'hover:bg-slate-100'}`} aria-label={consent ? t.close : t.back} title={consent ? t.close : t.back}>
                    <X size={18} />
                  </button>
                </div>

                {gpc && <div className={`mt-3 rounded-lg border p-3 text-xs leading-relaxed ${soft}`}>{t.gpc}</div>}

                <div className="mt-4 space-y-2">
                  <div className={`rounded-lg border p-3 sm:p-4 ${soft}`}>
                    <div className="flex items-center gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{t.necessary}</div>
                        <p className={`mt-1 text-xs leading-relaxed ${muted}`}>{t.necessaryDesc}</p>
                      </div>
                      <Toggle checked disabled label={t.necessary}/>
                    </div>
                  </div>
                  <div className={`rounded-lg border p-3 sm:p-4 ${soft}`}>
                    <div className="flex items-center gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{t.analytics}</div>
                        <p className={`mt-1 text-xs leading-relaxed ${muted}`}>{t.analyticsDesc}</p>
                      </div>
                      <Toggle checked={analytics} onChange={setAnalytics} label={t.analytics}/>
                    </div>
                  </div>
                  <div className={`rounded-lg border p-3 sm:p-4 ${soft}`}>
                    <div className="flex items-center gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold">{t.advertising}</div>
                        <p className={`mt-1 text-xs leading-relaxed ${muted}`}>{t.advertisingDesc}</p>
                        <span className={`mt-2 inline-block text-xs font-medium ${subtle}`}>{t.notUsed}</span>
                      </div>
                      <Toggle checked={marketing} onChange={setMarketing} label={t.advertising}/>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <Link to={lang==='en'?'/en/cookies':'/cookies'} onClick={() => { setDetailsOpen(false); if (consent) setOpen(false); }} className={`${linkColor} hover:underline`}>{t.cookies}</Link>
                    <Link to={lang==='en'?'/en/privacy':'/privacy'} onClick={() => { setDetailsOpen(false); if (consent) setOpen(false); }} className={`${linkColor} hover:underline`}>{t.privacy}</Link>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button type="button" onClick={reject} disabled={saving} className={`${buttonBase} border ${secondaryButton}`}>{t.reject}</button>
                    <button type="button" onClick={save} disabled={saving} className={`${buttonBase} ${primaryButton}`}>{t.save}</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
