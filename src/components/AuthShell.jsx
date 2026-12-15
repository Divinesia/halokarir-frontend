import HaloBrandLogo from './HaloBrandLogo';
import {Briefcase, FileText, ShieldCheck, ArrowLeft} from 'lucide-react';
import {Link} from './LokerPublicNavigation';
import {useSiteConfigStore} from '../store/siteConfigStore';
import '../styles/LokerAuth.css';

export default function AuthShell({theme,lang,title,subtitle,children,badge,step=1}) {
 const config=useSiteConfigStore(s=>s.config);const en=lang==='en';
 const brand=config?.brandName||'HaloKarir Network';
 const benefits=en?[[Briefcase,'Find your next job','Explore vacancies across Indonesia.'],[FileText,'Build your career profile','Manage your CV and supporting documents.'],[ShieldCheck,'Recruit with confidence','Publish vacancies and manage applications.']]:[[Briefcase,'Temukan pekerjaan','Jelajahi lowongan dari berbagai wilayah di Indonesia.'],[FileText,'Siapkan dokumen karier','Kelola biodata, CV dan berkas pendukung Anda.'],[ShieldCheck,'Rekrut dengan mudah','Publikasikan lowongan dan kelola lamaran.']];
 return <main id="lb-main-content" tabIndex={-1} className="lb-auth-shell" data-auth-theme={theme}>
  <div className="lb-auth-layout">
   <aside className="lb-auth-story" aria-label={(en?'About ':'Tentang ')+brand}>
    <div className="lb-auth-story-copy"><span className="lb-auth-kicker">{brand} · {en?'Career portal':'Portal karier'}</span><h2>{en?'Your next career starts here.':'Langkah karier Anda dimulai di sini.'}</h2><p>{en?'One place to discover opportunities, prepare documents and manage recruitment.':'Satu tempat untuk mencari peluang, menyiapkan dokumen dan mengelola rekrutmen.'}</p></div>
    <div className="lb-auth-benefits">{benefits.map(([Icon,name,desc])=><div className="lb-auth-benefit" key={name}><span><Icon size={21} aria-hidden="true"/></span><div><strong>{name}</strong><p>{desc}</p></div></div>)}</div>
    <p className="lb-auth-story-note"><ShieldCheck size={17} aria-hidden="true"/>{en?'Applying for a job is free.':'Melamar pekerjaan tidak dipungut biaya.'}</p>
   </aside>
   <section className="lb-auth-card" aria-labelledby="lb-auth-title">
    <Link to="/" className="lb-auth-back"><ArrowLeft size={16} aria-hidden="true"/>{en?'Back to website':'Kembali ke beranda'}</Link>
    <div className="lb-auth-brand-slot"><HaloBrandLogo className="lb-auth-logo" config={config} theme={theme}/></div>
    <div className="lb-auth-step"><span>{badge||(en?'Account access':'Akses akun')}</span>{step!=null&&<span>{en?'Step':'Langkah'} {step} / 2</span>}</div>
    <h1 id="lb-auth-title">{title}</h1>
    {subtitle&&<p className="lb-auth-subtitle">{subtitle}</p>}
    {children}
   </section>
  </div>
 </main>;
}
