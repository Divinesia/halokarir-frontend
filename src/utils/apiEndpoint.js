// FE–BE shared URL normalization. No localStorage tokens or credentials here.
// Without VITE_API_URL, production uses same-origin /api (not /auth/*).
export const resolveApiBaseUrl = (raw = '') => {
  if(typeof document!=='undefined'&&(document.querySelector('meta[name="halo-same-origin-api"]')?.getAttribute('content')==='true'||['universal-account','universal-public'].includes(document.querySelector('meta[name="halo-portal-mode"]')?.getAttribute('content'))))return '/api';
  const value = String(raw || '').trim().replace(/\/+$/, '');
  if (!value) return '/api';
  return /\/api$/i.test(value) ? value : `${value}/api`;
};

