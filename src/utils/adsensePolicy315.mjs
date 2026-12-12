import {newsMatch} from './lokerArticlePath.mjs';
export function clientId(value){const v=typeof value==='string'?value.trim():'';return /^(?:ca-)?pub-\d{16}$/.test(v)?(v.startsWith('ca-')?v:'ca-'+v):'';}
// Auto Ads only on content pages, never workspace, login, payments, legal or utility pages.
export function contentPath(path){if(typeof path!=='string')return false;const p=path.replace(/^\/en(?=\/|$)/,'')||'/';return !!newsMatch(path)||/^(?:\/|\/(?:lowongan-kerja|artikel|perusahaan)(?:\/[A-Za-z0-9_%.-]+){0,2}\/?|\/(?:cv-builder|panduan|panduan-perusahaan)\/?)$/.test(p);}
export function seoAllowsAds(seo,client){return seo?.statusCode===200&&typeof seo.robots==='string'&&!seo.robots.includes('noindex')&&seo.adsensePublisherId===client;}
export function allowedByCmp(d){return d?.cmpStatus==='loaded'&&['tcloaded','useractioncomplete'].includes(d.eventStatus)&&(d.gdprApplies===false||(d.gdprApplies===true&&!!d.tcString&&d.purpose?.consents?.[1]===true&&d.vendor?.consents?.[755]===true));}
export function eligible(config,loaded,location,consent,gpc){return !!(loaded&&config.indexingEnabled!==false&&config.adsenseEnabled===true&&!config.maintenance?.enabled&&clientId(config.adsensePublisherId)&&contentPath(location.pathname)&&location.protocol==='https:'&&!/^(localhost|127\.|\[::1\])/.test(location.hostname)&&consent?.marketing===true&&!consent?.gpc&&gpc!==true);}
