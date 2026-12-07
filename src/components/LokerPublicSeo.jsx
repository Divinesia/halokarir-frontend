import {useEffect,useState} from 'react';
import {useLocation} from 'react-router-dom';
import {Helmet} from 'react-helmet-async';
import api,{API_BASE_URL} from '../api/axios';
import {useSiteConfigStore} from '../store/siteConfigStore';
import {brandAssetUrl,sharingUrl} from '../utils/brandPresentation.mjs';
import {hasInitialServerSeo,clearServerSeo} from '../utils/haloPageBootstrap.mjs';
// data-loker-seo-server is owned by the initial HTML until navigation.
const clearServerHead=()=>clearServerSeo();
export default function LokerPublicSeo(){
 const {pathname,search}=useLocation(),key=pathname+search;
 const config=useSiteConfigStore(s=>s.config);
 const [result,setResult]=useState(null),[initialKey]=useState(key);
 useEffect(()=>{
   if(hasInitialServerSeo(key))return;
   if(key!==initialKey)clearServerHead();
   let live=true;const controller=new AbortController();
   api.get('/loker/seo',{params:{path:pathname,search},signal:controller.signal}).then(r=>{
     if(live&&r.data?.title){clearServerHead();setResult({key,seo:r.data});}
   }).catch(()=>{if(live&&!document.head.querySelector('[data-loker-seo-server]'))setResult({key,seo:null});});
   return()=>{live=false;controller.abort();};
 },[key,pathname,search,initialKey]);
 // Initial server HTML is authoritative until a successful request or client navigation.
 if(!result&&(hasInitialServerSeo(key)||key===initialKey&&document.head.querySelector('[data-loker-seo-server]')))return null;
 const lang=/^\/en(?:\/|$)/.test(pathname)?'en':'id',origin=window.location.origin;
 const brand=config.brandName||'HaloKarir Network';
 const fallback={title:brand,brandName:brand,robots:'noindex,nofollow',lang};
 const s=result?.key===key&&result.seo?result.seo:fallback;
 const image=(s.image&&(brandAssetUrl(s.image,origin,API_BASE_URL)||s.image))||((s.canonical||s===fallback)?brandAssetUrl(config.seoImage,origin,API_BASE_URL):'');
 const imageAlt=s.imageAlt||s.title,share=s.canonical?sharingUrl(s.shareUrl||pathname,origin)||sharingUrl(pathname,origin):'';
 const width=Number(s.imageWidth),height=Number(s.imageHeight);
 return <Helmet defer={false} htmlAttributes={{lang:s.lang||lang}}>
  <title>{s.title}</title>
  <meta name="description" content={s.description||''}/><meta name="robots" content={s.robots||'noindex,nofollow'}/>
  {s.keywords&&<meta name="keywords" content={s.keywords}/>}{s.author&&<meta name="author" content={s.author}/>}
  {s.adsensePublisherId&&!String(s.robots).includes('noindex')&&<meta name="google-adsense-account" content={s.adsensePublisherId}/>}
  {s.canonical&&<link rel="canonical" href={s.canonical}/>} {(s.alternates||[]).map(a=><link key={a.lang} rel="alternate" hrefLang={a.lang} href={a.href}/>)}
  <meta property="og:type" content={s.ogType||'website'}/><meta property="og:site_name" content={s.brandName||brand}/>
  <meta property="og:locale" content={(s.lang||lang)==='en'?'en_US':'id_ID'}/>{s.alternates?.some(a=>a.lang!==lang&&a.lang!=='x-default')&&<meta property="og:locale:alternate" content={lang==='en'?'id_ID':'en_US'}/>}
  <meta property="og:title" content={s.title}/><meta property="og:description" content={s.description||''}/>{share&&<meta property="og:url" content={share}/>}
  {image&&<meta property="og:image" content={image}/>}{image&&/^https:\/\//i.test(image)&&<meta property="og:image:secure_url" content={image}/>}{image&&<meta property="og:image:alt" content={imageAlt}/>}
  {image&&s.image&&Number.isSafeInteger(width)&&width>0&&<meta property="og:image:width" content={String(width)}/>}{image&&s.image&&Number.isSafeInteger(height)&&height>0&&<meta property="og:image:height" content={String(height)}/>}{image&&s.image&&s.imageType&&<meta property="og:image:type" content={s.imageType}/>}
  <meta name="twitter:card" content={image?'summary_large_image':'summary'}/><meta name="twitter:title" content={s.title}/><meta name="twitter:description" content={s.description||''}/>{image&&<meta name="twitter:image" content={image}/>}{image&&<meta name="twitter:image:alt" content={imageAlt}/>}
  {s.article?.publishedAt&&<meta property="article:published_time" content={s.article.publishedAt}/>} {s.article?.updatedAt&&<meta property="article:modified_time" content={s.article.updatedAt}/>}{s.article?.author&&<meta property="article:author" content={s.article.author}/>}{s.article?.section&&<meta property="article:section" content={s.article.section}/>}{(s.article?.tags||[]).map((tag,i)=><meta key={i} property="article:tag" content={tag}/>)}
  {s.schema&&<script type="application/ld+json">{JSON.stringify(s.schema).replace(/</g,'\\u003c')}</script>}
 </Helmet>;
}
