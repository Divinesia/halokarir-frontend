import {newsMatch} from '../utils/lokerArticlePath.mjs';
import {hasAdSenseScript} from './LokerAdSense';
import {Link as RouterLink,NavLink as RouterNavLink,useLocation,useNavigate} from 'react-router-dom';
import {useEffect} from 'react';
import {useAppStore} from '../store/appStore';
export const publicPath=p=>!!newsMatch(p)||/^\/(?:en(?:\/|$))?/.test(p)&&/^(?:\/|\/(?:lowongan-kerja|artikel|perusahaan)(?:\/[^/]+){0,2}\/?|\/(?:cv-builder|harga|affiliate|kontak|faq|panduan|panduan-perusahaan|jaringan|privacy|cookies|terms)\/?)$/.test(p.replace(/^\/en(?=\/|$)/,'')||'/');
export const publicLanguage=p=>/^\/en(?:\/|$)/.test(p)?'en':'id';
export function localizedPath(to,lang){if(typeof to!=='string'||!to.startsWith('/')||to.startsWith('//'))return to;const p=to.split(/[?#]/)[0];if(!publicPath(p))return to;const suffix=to.slice(p.length);const clean=p.replace(/^\/en(?=\/|$)/,'')||'/';return (lang==='en'?'/en'+(clean==='/'?'':clean):clean)+suffix;}
export function useRouteLanguage(){const {pathname}=useLocation(),lang=useAppStore(s=>s.lang);return publicPath(pathname)?publicLanguage(pathname):lang;}
export function Link({to,...props}){const lang=useRouteLanguage();const target=localizedPath(to,lang);return <RouterLink {...props} reloadDocument={props.reloadDocument||hasAdSenseScript()&&(typeof target==='string'&&!publicPath(target.split(/[?#]/)[0]))} to={target}/>;}
export function NavLink({to,...props}){const lang=useRouteLanguage();return <RouterNavLink {...props} to={localizedPath(to,lang)}/>;}
export function useLanguageSwitch(){const location=useLocation(),navigate=useNavigate(),lang=useRouteLanguage(),setLang=useAppStore(s=>s.setLang);return ()=>{const next=lang==='en'?'id':'en';setLang(next);if(publicPath(location.pathname))navigate(localizedPath(location.pathname+location.search+location.hash,next));};}
export function LanguageSync(){const {pathname}=useLocation(),lang=useRouteLanguage(),setLang=useAppStore(s=>s.setLang);useEffect(()=>{if(publicPath(pathname))setLang(lang);else if(!/^\/en(?:\/|$)/.test(pathname))document.head.querySelectorAll('[data-loker-seo-server]').forEach(n=>n.remove());document.documentElement.lang=lang;},[pathname,lang,setLang]);return null;}
