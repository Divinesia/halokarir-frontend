import {API_BASE_URL} from '../api/axios';
import {initialPageBootstrap} from './haloPageBootstrap.mjs';
import {publicMediaPath} from './publicMediaOrigin.mjs';
const config=initialPageBootstrap?.config;
const origin=typeof window==='undefined'?'':window.location.origin;
const apiOrigin=()=>{try{return new URL(API_BASE_URL,origin).origin}catch{return ''}};
const localMediaPath=v=>publicMediaPath(v,[origin,apiOrigin(),config?.networkParentUrl,config?.pilotPortalUrl,...(Array.isArray(config?.publicMediaOrigins)?config.publicMediaOrigins:[])]);
export const mediaSrc=v=>{const p=localMediaPath(v);return p?.startsWith('/uploads/')?API_BASE_URL.replace(/\/api\/?$/,'')+p:p;};

// Same-origin, opt-in precomputed card thumbnail; backend falls back to original.
export const cardMediaSrc=v=>{const p=localMediaPath(v);return typeof p==='string'&&/^\/uploads\/(?:legacy-article-covers\/[A-Za-z0-9_-]+|loker-job-media\/[a-f0-9]{32})\.webp$/.test(p)?mediaSrc(p)+'?variant=card-v1':mediaSrc(p);};
