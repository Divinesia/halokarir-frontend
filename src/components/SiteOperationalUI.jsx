import HaloMobileNavigationV12 from './HaloMobileNavigationV12';
import { useEffect, useState } from 'react';
import { SiteAnnouncementContext } from './SiteAnnouncement';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

const validDate = value => !value || (Number.isFinite(Date.parse(value)) && new Date(value).getTime());
const getText = (data, lang, key) => String((lang === 'en' ? data?.[`${key}En`] : data?.[`${key}Id`]) || data?.[`${key}Id`] || data?.[`${key}En`] || '').trim();
const safeLink = value => {
  const text = String(value || '').trim();
  if (/^\/(?!\/)[a-z0-9/_?#&%.=+~-]*$/i.test(text)) return text;
  if (/^https:\/\/[a-z0-9.-]+(?::443)?(?:\/[^\s]*)?$/i.test(text)) return text;
  return '';
};

// This is a frontend maintenance gate. It does not block payment webhooks or API calls.
export default function SiteOperationalUI({ config, ready, lang = 'id', theme = 'light', children }) {
  const location = useLocation();
  const user = useAuthStore(state => state.user);
  const pathname = (location.pathname || '/').replace(/\/+$/, '') || '/';
  const isAdmin = String(user?.role || '').toUpperCase() === 'ADMIN';
  const exempt = /^(?:\/admin(?:\/|$)|\/login\/?$|\/forgot-password\/?$|\/auth\/sso\/callback\/?$|\/(?:en\/)?(?:privacy|cookies|terms)\/?$)/.test(pathname);
  const dark = theme === 'dark';
  const maintenance = config?.maintenance || {};
  const active = ready && maintenance.enabled && !isAdmin && !exempt;
  const notice = config?.notice || {};
  const [dismissed, setDismissed] = useState('');
  const noticeKey=JSON.stringify([notice.titleId,notice.titleEn,notice.bodyId,notice.bodyEn,notice.link,notice.start,notice.end]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);
  const canShowNotice = dismissed!==noticeKey && ready && notice.enabled && !active && !/^(?:\/admin|\/dashboard|\/account-settings|\/auth\/sso\/callback)(?:\/|$)/.test(pathname) &&
    (notice.scope !== 'HOME' || (pathname === '/' || pathname === '/en')) &&
    (!notice.start || (validDate(notice.start) && now >= Date.parse(notice.start))) &&
    (!notice.end || (validDate(notice.end) && now <= Date.parse(notice.end)));
  const help = config?.help || {};
  const helpNumber = /^\d{8,16}$/.test(String(help.whatsapp || '')) ? String(help.whatsapp) : '';
  const displayHelp = !active && ready && help.buttonEnabled && helpNumber && !pathname.startsWith('/admin') && !/^\/(?:dashboard\/)?checkout(?:\/|$)/.test(pathname);
  const noticeLink = safeLink(notice.link);

  if (active) return (
    <div className={`min-h-[100dvh] flex items-center justify-center p-5 ${dark ? 'bg-[#07111f] text-white' : 'bg-slate-50 text-slate-900'}`}>
      <div className={`w-full max-w-xl text-center rounded-3xl border p-8 sm:p-12 ${dark ? 'border-slate-700 bg-[#0d1a2b]' : 'border-slate-200 bg-white'}`}>
        <div className="w-14 h-14 rounded-2xl mx-auto mb-5 flex items-center justify-center bg-cyan-500/10 text-cyan-500" aria-hidden="true">⚙</div>
        <h1 className="text-2xl sm:text-3xl font-bold mb-4">{lang === 'en' ? 'We’ll be back soon' : 'Sedang Dalam Pemeliharaan'}</h1>
        <p className="text-base leading-relaxed opacity-75">{getText(maintenance, lang, 'text') || (lang === 'en' ? 'Please check back soon.' : 'Silakan kembali beberapa saat lagi.')}</p>
        <div className="mt-8 flex justify-center gap-5 text-sm">
          <a href="/login" className="underline underline-offset-4 opacity-70">{lang === 'en' ? 'Staff login' : 'Login Admin'}</a>
          <a href="/privacy" className="underline underline-offset-4 opacity-70">{lang === 'en' ? 'Privacy' : 'Privasi'}</a>
        </div>
      </div>
    </div>
  );

  // Render through the public header instead of placing a separate banner above every route.
  const announcement = canShowNotice ? { data: notice, link: noticeLink, dismiss: () => setDismissed(noticeKey) } : null;
  return <SiteAnnouncementContext.Provider value={announcement}>
    {children}
    <HaloMobileNavigationV12/>
    {displayHelp && <a href={`https://wa.me/${helpNumber}`} target="_blank" rel="noopener noreferrer" aria-label={lang === 'en' ? 'Contact customer support via WhatsApp' : 'Hubungi bantuan lewat WhatsApp'} title={getText(help,lang,'hours') || ''} className="hk-mobile-support fixed bottom-5 right-5 z-[80] shadow-lg flex items-center gap-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-3 focus-visible:ring-4 focus-visible:ring-emerald-300">
      <span aria-hidden="true">◉</span><span>{lang === 'en' ? 'Support' : 'Bantuan'}</span>
    </a>}
  </SiteAnnouncementContext.Provider>;
}
