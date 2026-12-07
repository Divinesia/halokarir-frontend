import {initialPageBootstrap} from '../utils/haloPageBootstrap.mjs';
import { create } from 'zustand';
import api,{API_BASE_URL} from '../api/axios';
import {fallbackIdentity,publicAssetPath} from '../utils/brandPresentation.mjs';

const identity = fallbackIdentity(typeof window !== 'undefined' ? window.location.hostname : '');

const resolveRuntimeCanonicalUrl = () => {
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
    return String(window.location.origin).replace(/\/+$/, '');
  }

  return String(import.meta.env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
};

const FALLBACK = Object.freeze({
  brandName: identity.name,
  companyName: 'PT Loker Digital Vision',
  title: identity.name,
  seoTitle: `${identity.name} | Lowongan Kerja & Informasi Karier`,
  seoTitleEn: `${identity.name} | Jobs & Career Information`,
  seoDescription: 'Temukan lowongan kerja terbaru dan artikel karier di Indonesia.',
  seoDescriptionEn: 'Discover recent jobs and career articles in Indonesia.',
  seoKeywords: 'lowongan kerja,loker,karier,Indonesia',
  seoKeywordsEn: 'jobs,career,Indonesia',
  seoImage: identity.seoImage,
  logoLight: identity.logoLight,
  logoDark: identity.logoDark,
  logoIcon: identity.logoIcon,
  phone: '',
  email: '',
  googleAnalyticsEnabled: false,
  googleAnalyticsId: '',
  googleAdsEnabled: false,
  googleAdsId: '',
  canonicalUrl: resolveRuntimeCanonicalUrl(),
});

let inflight = null;
let requestGeneration = 0;

const normalizeLang = (lang) => (String(lang || '').toLowerCase() === 'en' ? 'en' : 'id');

const mergeSiteConfig = (raw = {}) => {
  const config = { ...FALLBACK, ...(raw || {}) };
  const canonicalUrl = String(config.canonicalUrl || FALLBACK.canonicalUrl || resolveRuntimeCanonicalUrl()).trim().replace(/\/+$/, '');
  for (const key of ['logoLight','logoDark','logoIcon','seoImage']) {
    const value = config[key];
    if (/^\/brand\/papermob-(?:logo-light|logo-dark|icon)\.png$/i.test(String(value || ''))) config[key] = FALLBACK[key];
    else config[key] = publicAssetPath(value,typeof window!=='undefined'?window.location.origin:'',API_BASE_URL);
  }
  config.brandName = String(config.brandName || FALLBACK.brandName);
  config.title = String(config.title || config.brandName);
  return { ...config, canonicalUrl };
};

export const resolveLocalizedSiteText = (config, lang, idKey, enKey, fallback = '') => {
  const source = config || FALLBACK;
  const selected = normalizeLang(lang) === 'en'
    ? (source?.[enKey] || source?.[idKey] || fallback)
    : (source?.[idKey] || source?.[enKey] || fallback);
  return String(selected || '').trim();
};

export const getLocalizedSiteConfig = (config, lang = 'id') => {
  const source = mergeSiteConfig(config || {});
  return {
    ...source,
    seoTitle: resolveLocalizedSiteText(source, lang, 'seoTitle', 'seoTitleEn', source.title || FALLBACK.title),
    seoDescription: resolveLocalizedSiteText(source, lang, 'seoDescription', 'seoDescriptionEn', ''),
    seoKeywords: resolveLocalizedSiteText(source, lang, 'seoKeywords', 'seoKeywordsEn', ''),
  };
};

export const useSiteConfigStore = create((set, get) => ({
  config: initialPageBootstrap ? mergeSiteConfig(initialPageBootstrap.config) : FALLBACK,
  loaded: !!initialPageBootstrap,
  loading: false,
  error: '',

  load: async ({ force = false } = {}) => {
    if (!force && get().loaded) return get().config;
    if (!force && inflight) return inflight;

    const generation = ++requestGeneration;
    set({ loading: true, error: '' });

    const requestOptions = force ? {
      params: { _fresh: Date.now() },
      headers: { 'Cache-Control': 'no-cache', Pragma: 'no-cache' },
    } : undefined;

    let requestPromise;
    requestPromise = api.get('/public/site-config', requestOptions)
      .then((res) => {
        if (generation !== requestGeneration) return get().config;
        const config = mergeSiteConfig(res.data?.config || {});
        set({ config, loaded: true, loading: false, error: '' });
        return config;
      })
      .catch((error) => {
        if (generation !== requestGeneration) return get().config;
        const config = mergeSiteConfig(get().config || FALLBACK);
        set({
          config,
          loaded: false,
          loading: false,
          error: error?.message || 'Gagal memuat konfigurasi website.',
        });
        return config;
      })
      .finally(() => {
        if (inflight === requestPromise) inflight = null;
      });

    inflight = requestPromise;
    return requestPromise;
  },
}));

export const getSiteConfigFallback = () => ({ ...FALLBACK });
