// Retry hints are UI only; backend enforces every limit.
export function retrySeconds(value,fallback=0){const n=Number(value);return Number.isFinite(n)&&n>0?Math.min(86400,Math.ceil(n)):fallback;}
export function authRetry(error){if(error?.response?.status!==429)return 0;return retrySeconds(error.response.data?.retryAfterSeconds||error.response.headers?.['retry-after'],60);}
export function deliverySeconds(data){return retrySeconds(data?.resendAfterSeconds,60);}
export function retryText(seconds,en=false){return en?`Try again in ${seconds} seconds.`:`Coba lagi dalam ${seconds} detik.`;}
