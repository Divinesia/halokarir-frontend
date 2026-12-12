import {legalHtml} from '../utils/lokerLegal';
import {LoadingSkeleton} from '../components/LoadingSkeleton';
import {openPrivacyChoices} from '../utils/privacyConsent';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {Layout,useLang} from './LokerPortal';
import PrivacyRequests from '../components/PrivacyRequests';
import LegalAcceptance from '../components/LegalAcceptance';
import {Link} from 'react-router-dom';
export function Legal({kind}){
 const en=useLang(),lang=en?'en':'id';const {config,loaded,loading,error}=useSiteConfigStore();const titles={privacy:en?'Privacy policy':'Kebijakan Privasi',cookies:en?'Cookie policy':'Kebijakan Cookie',terms:en?'Terms of service':'Syarat & Ketentuan'};const text=config.legal?.[kind]?.[lang],meta=config.legalMeta?.[kind]?.[lang];
 return <Layout title={titles[kind]} noIndex><h1>{titles[kind]}</h1><div className="lb-panel lb-legal">
 {text&&<div className="mb-4 space-y-1"><p className="font-semibold">{config.brandName} · {config.companyName}</p>{meta?.effectiveDate&&<p className="lb-muted text-sm">{en?'Effective date':'Berlaku sejak'}: {meta.effectiveDate}</p>}{meta?.publishedAt&&<p className="lb-muted text-sm">{en?'Last updated':'Diperbarui'}: {meta.publishedAt.slice(0,10)}</p>}</div>}
 {!loaded&&loading?<LoadingSkeleton kind="text"/>:error&&!loaded?<p className="lb-error">{error}</p>:text?<div className="lb-rich lb-policy-content" dangerouslySetInnerHTML={{__html:legalHtml(text)}}/>:<><p>{en?'The approved policy is not available.':'Kebijakan resmi belum tersedia.'}</p><p>{en?'Please contact us for further information. Do not submit personal data until the approved policy is available.':'Hubungi kami untuk informasi lebih lanjut. Jangan mengirimkan data pribadi sebelum kebijakan resmi tersedia.'}</p>{kind==='cookies'&&<p>{en?'Essential cookies support authentication and preferences. Optional analytics require consent.':'Cookie esensial mendukung autentikasi dan preferensi. Analitik opsional memerlukan persetujuan.'}</p>}</>}
 {kind!=='terms'&&<><button type="button" className="lb-button" onClick={()=>openPrivacyChoices(kind==='cookies'?'COOKIE_POLICY':'PRIVACY_POLICY')}>{en?'Manage cookie preferences':'Atur Preferensi Cookie'}</button></>}
 {kind==='privacy'&&<div className="mt-4"><h2>{en?'Your data and communication preferences':'Data dan preferensi komunikasi Anda'}</h2><p>{en?'Use account settings to manage your information, optional marketing emails and account deletion, or contact support about privacy requests.':'Gunakan pengaturan akun untuk mengelola informasi, email marketing, dan penghapusan akun, atau hubungi tim dukungan mengenai permintaan privasi.'}</p><div className="flex flex-wrap gap-2"><Link className="lb-button lb-outline" to="/account-settings">{en?'Account settings':'Pengaturan akun'}</Link><Link className="lb-button lb-outline" to={en?'/en/kontak':'/kontak'}>{en?'Contact support':'Hubungi kami'}</Link></div></div>}
 </div>{kind!=='cookies'&&<LegalAcceptance config={config} en={en}/>} {kind==='privacy'&&<PrivacyRequests en={en}/>}</Layout>
}
