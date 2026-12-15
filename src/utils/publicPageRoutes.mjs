import {articleRequest} from './lokerArticlePath.mjs';

// Route keys are fixed; never construct an import path from the URL.
export function publicPageKey(pathname,search=''){
 const path=String(pathname||'').replace(/^\/en(?=\/|$)/,'').replace(/\/+$/,'')||'/';
 const lower=path.toLowerCase();
 if(lower==='/lowongan-kerja')return 'jobs';
 if(/^\/lowongan-kerja\/[^/]+\/[^/]+$/i.test(path))return 'facet';
 if(/^\/lowongan-kerja\/[^/]+$/i.test(path))return 'jobDetail';
 if(lower==='/artikel')return articleRequest(pathname,search)?'articleDetail':'articles';
 if(/^\/(?:artikel\/[^/]+|news\/[^/]+\/[^/]+\/[^/]+\/[^/]+)$/i.test(path))return 'articleDetail';
 if(lower==='/cv-builder')return 'cv';
 if(lower==='/kontak')return 'contact';
 if(lower==='/faq')return 'faq';
 if(['/privacy','/cookies','/terms'].includes(lower))return 'legal';
 if(lower==='/harga')return 'pricing';
 if(lower==='/affiliate')return 'affiliate';
 return null;
}

// One in-flight import per page. A rejected import is passed to React's error
// boundary; no reload loop, no bypass of route permissions, no eager prefetch.
export function createPublicPageLoader(importPage){
 let promise,component;
 return {
  load(){return promise??=Promise.resolve().then(importPage).then(value=>{if(typeof value!=='function')throw new Error('Invalid public page module');component=value;return {default:value};});},
  current(){return component;}
 };
}

// Keep server-rendered content in #root until the selected route has loaded.
// If the network fails or stalls, mount the regular React fallback/error path.
export async function preparePublicPage(loader,timeoutMs=8000){
 if(!loader)return;
 let timer;
 try{await Promise.race([loader.load(),new Promise(resolve=>{timer=setTimeout(resolve,timeoutMs);})]);}
 catch{/* React.lazy will surface the original rejection. */}
 finally{clearTimeout(timer);}
}
