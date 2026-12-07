import {API_BASE_URL} from '../api/axios';
export const mediaSrc=v=>v?.startsWith('/uploads/')?API_BASE_URL.replace(/\/api\/?$/,'')+v:v;

// Same-origin, opt-in precomputed card thumbnail; backend falls back to original.
export const cardMediaSrc=v=>typeof v==='string'&&/^\/uploads\/(?:legacy-article-covers\/[A-Za-z0-9_-]+|loker-job-media\/[a-f0-9]{32})\.webp$/.test(v)?mediaSrc(v)+'?variant=card-v1':mediaSrc(v);
