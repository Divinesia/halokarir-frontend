import { createContext, useContext } from 'react';
import { Megaphone, X, ArrowRight } from 'lucide-react';

// Keep announcement state in the site gate; only public navigation consumes it.
export const SiteAnnouncementContext = createContext(null);

export default function SiteAnnouncement({ lang = 'id' }) {
  const notice = useContext(SiteAnnouncementContext);
  if (!notice) return null;
  const text = key => String((lang === 'en' ? notice.data?.[`${key}En`] : notice.data?.[`${key}Id`]) || notice.data?.[`${key}Id`] || notice.data?.[`${key}En`] || '').trim();
  const title = text('title');
  const body = text('body');
  if (!title && !body) return null;
  const external = notice.link.startsWith('https://');
  return (
    <div className="hk-announcement" data-has-link={Boolean(notice.link)} lang={lang}>
      <div className="hk-announcement-inner">
        <span className="hk-announcement-icon" aria-hidden="true"><Megaphone size={19}/></span>
        <div className="hk-announcement-copy" role="status">
          {title && <strong className="hk-announcement-title">{title}</strong>}
          {body && <span className="hk-announcement-body">{body}</span>}
        </div>
        {notice.link && <a className="hk-announcement-cta" href={notice.link} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>
          <span>{lang === 'en' ? 'Learn more' : 'Selengkapnya'}</span><ArrowRight size={15} aria-hidden="true"/>
        </a>}
        <button type="button" className="hk-announcement-close" aria-label={lang === 'en' ? 'Dismiss announcement' : 'Tutup pengumuman'} onClick={notice.dismiss}><X size={19} aria-hidden="true"/></button>
      </div>
    </div>
  );
}
