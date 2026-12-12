import {newsMatch} from './lokerArticlePath.mjs';
/**
 * HaloKarir — consent-aware measurement.
 * No raw email, phone, name, OTP, token, or payment credentials leave the app.
 * Conversion labels are supplied by the advertiser's own Google Ads account.
 */
import { readConsent, setPrivacyPolicyVersion } from './privacyConsent';
import { campaignEventParameters } from './marketingAttribution';

// Runtime IDs are supplied by /api/public/site-config, never by frontend env.
// Admin labels take precedence; legacy build-time labels are a fallback.
let runtimeSignupLabel=null,runtimePurchaseLabel=null;
let siteCode='unknown';
let trackingDestination = { gaId: '', adsId: '', gaEnabled: false, adsEnabled: false };
const validGa = (v) => /^G-[A-Z0-9]{6,20}$/.test(String(v || '').trim().toUpperCase());
const validAds = (v) => /^AW-\d{6,20}$/.test(String(v || '').trim().toUpperCase());
const SIGNUP_LABEL = /^[A-Za-z0-9_-]{4,120}$/.test(String(import.meta.env.VITE_GOOGLE_ADS_SIGNUP_LABEL || ''))
  ? String(import.meta.env.VITE_GOOGLE_ADS_SIGNUP_LABEL) : '';
const PURCHASE_LABEL = /^[A-Za-z0-9_-]{4,120}$/.test(String(import.meta.env.VITE_GOOGLE_ADS_PURCHASE_LABEL || ''))
  ? String(import.meta.env.VITE_GOOGLE_ADS_PURCHASE_LABEL) : '';
const DEDUPE_KEY = 'halokarir:conversion-event-sent-v1';
const PENDING_KEY = 'halokarir:subscription-conversion-pending-v1';
const DAY_MS = 86400000;
let lastPageViewSignature = '';
let verifiedSignupReceipt=null;
export function queueVerifiedSignup(id){if(typeof id==='string'&&/^[a-f0-9]{64}$/.test(id))verifiedSignupReceipt={id,expires:Date.now()+60000};}
export function consumeVerifiedSignup(){let receipt=verifiedSignupReceipt;verifiedSignupReceipt=null;try{const saved=JSON.parse(sessionStorage.getItem('halo-signup-receipt-v198')||'null');sessionStorage.removeItem('halo-signup-receipt-v198');if(!receipt&&saved&&/^[a-f0-9]{64}$/.test(saved.id||''))receipt=saved;}catch{}if(!receipt||!Number.isFinite(receipt.expires)||receipt.expires<=Date.now()||receipt.expires>Date.now()+60000)return false;return trackMarketingEvent('sign_up',{method:'email_otp'},{dedupeId:receipt.id,adsType:'signup'});}

const readJson = (key, fallback) => {
  try { const value = JSON.parse(localStorage.getItem(key) || 'null'); return value ?? fallback; }
  catch (_) { return fallback; }
};
const writeJson = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
};
const preferences = () => {
  try {
    const value = readConsent();
    // The independent Ads measurement choice remains selectable under GPC.
    // Consent Mode still enforces ad_storage/ad_user_data/ad_personalization restrictions.
    return { analytics: value?.analytics === true, ads: value?.marketing === true };
  } catch (_) { return { analytics: false, ads: false }; }
};

export const clearMarketingStateWhenOptedOut = () => {
  const choice = preferences();
  if (choice.analytics || choice.ads) return;
  // Pending conversion receipts exist only for optional measurement; don't keep
  // order/user identifiers after tracking is declined or withdrawn.
  verifiedSignupReceipt=null;
  try { sessionStorage.removeItem('halo-signup-receipt-v198'); } catch (_) {}
  try { localStorage.removeItem(PENDING_KEY); } catch (_) {}
  try { localStorage.removeItem(DEDUPE_KEY); } catch (_) {}
  lastPageViewSignature = '';
};

export const configureAdsTracking = (config = {}) => {
  siteCode=/^[a-z][a-z0-9-]{1,47}$/.test(config.siteCode||'')?config.siteCode:'unknown';
  runtimeSignupLabel=(config.networkEnabled||Object.hasOwn(config,'googleAdsSignupLabel'))?(/^[A-Za-z0-9_-]{4,120}$/.test(config.googleAdsSignupLabel||'')?config.googleAdsSignupLabel:''):null;runtimePurchaseLabel=(config.networkEnabled||Object.hasOwn(config,'googleAdsPurchaseLabel'))?(/^[A-Za-z0-9_-]{4,120}$/.test(config.googleAdsPurchaseLabel||'')?config.googleAdsPurchaseLabel:''):null;
  const gaId = String(config.googleAnalyticsId || '').trim().toUpperCase();
  const adsId = String(config.googleAdsId || '').trim().toUpperCase();
  const previousGa = trackingDestination.gaId;
  trackingDestination = {
    gaId: config.googleAnalyticsEnabled === true && validGa(gaId) ? gaId : '',
    adsId: config.googleAdsEnabled === true && validAds(adsId) ? adsId : '',
    gaEnabled: config.googleAnalyticsEnabled === true && validGa(gaId),
    adsEnabled: config.googleAdsEnabled === true && validAds(adsId),
  };
  if (previousGa !== trackingDestination.gaId) lastPageViewSignature = '';
  // Apply the new destinations and policy together before any consent event can send tracking.
  try { window.__halokarirPrivacy?.setTrackingConfig?.(trackingDestination, config.privacyPolicyVersion); } catch (_) {}
  setPrivacyPolicyVersion(config.privacyPolicyVersion);
};

/** @returns {boolean} Whether the event was dispatched to at least one opted-in, configured destination. */
export const trackMarketingEvent = (eventName, params = {}, { dedupeId = null, adsType = '' } = {}) => {
  const allowed = new Set(['sign_up', 'job_apply', 'view_pricing', 'begin_checkout', 'purchase', 'marketing_cta', 'search', 'view_job', 'click_apply', 'begin_application', 'submit_application', 'begin_job_post', 'save_job_draft', 'submit_job_review', 'view_article', 'publish_job']);
  if (!allowed.has(eventName)) return false;
  const choice = preferences();
  const adsLabel = adsType === 'signup' ? (runtimeSignupLabel??SIGNUP_LABEL) : adsType === 'purchase' ? (runtimePurchaseLabel??PURCHASE_LABEL) : '';
  const useAds = choice.ads && trackingDestination.adsEnabled && Boolean(trackingDestination.adsId && adsLabel);
  const useGa = choice.analytics && trackingDestination.gaEnabled && Boolean(trackingDestination.gaId);
  if ((!useGa && !useAds) || typeof window?.gtag !== 'function') return false;

  // Dedupe only actual emissions. Never mark events when consent/configuration is absent.
  const dedupe = readJson(DEDUPE_KEY, {});
  const now = Date.now();
  for (const [key, timestamp] of Object.entries(dedupe || {})) {
    if (!Number.isFinite(Number(timestamp)) || now - Number(timestamp) > 90 * DAY_MS) delete dedupe[key];
  }
  const key = dedupeId ? `${eventName}:${String(dedupeId).slice(0, 160)}` : '';
  if (key && dedupe[key]) return false;

  // Explicit event allowlist: accidentally passing raw form data cannot leak PII.
  const clean = {};
  const safeText = (input, max = 80) => {
    const value = typeof input === 'string' ? input.trim() : '';
    return value && value.length <= max && /^[A-Za-z0-9 _.-]+$/.test(value) ? value : '';
  };
  for (const field of ['method', 'source', 'payment_type']) {
    const value = safeText(params?.[field]);
    if (value) clean[field] = value;
  }
  if (params?.currency === 'IDR') clean.currency = 'IDR';
  if (Number.isFinite(Number(params?.value)) && Number(params.value) >= 0) clean.value = Number(params.value);
  if (typeof params?.transaction_id === 'string' && /^[A-Za-z0-9._-]{1,128}$/.test(params.transaction_id)) {
    clean.transaction_id = params.transaction_id;
  }
  if (Array.isArray(params?.items)) {
    clean.items = params.items.slice(0, 5).map((item) => ({
      item_id: safeText(item?.item_id), item_name: safeText(item?.item_name),
      price: Number.isFinite(Number(item?.price)) ? Math.max(0, Number(item.price)) : 0,
      quantity: Math.max(1, Math.min(100, Number(item?.quantity) || 1)),
    }));
  }
  const publicUrl=location.origin+(/^\/(?:en\/)?harga\/?$/.test(location.pathname)?location.pathname:'/');
  if (useGa) window.gtag('event', eventName, { ...clean, ...campaignEventParameters(), site_code:siteCode, page_location:publicUrl,page_referrer:location.origin+'/',send_to: trackingDestination.gaId });
  if (useAds) {
    window.gtag('event', 'conversion', {
      send_to: `${trackingDestination.adsId}/${adsLabel}`, page_location:publicUrl,page_referrer:location.origin+'/',
      ...(Number.isFinite(Number(clean.value)) ? { value: Number(clean.value) } : {}),
      ...(clean.currency ? { currency: String(clean.currency) } : {}),
      // Under GPC, omit the order identifier entirely from Ads conversion pings.
      ...(!readConsent()?.gpc && clean.transaction_id ? { transaction_id: String(clean.transaction_id) } : {}),
    });
  }
  if (key) { dedupe[key] = now; writeJson(DEDUPE_KEY, dedupe); }
  return true;
};

/**
 * Manual SPA page views. The google tag config uses send_page_view:false.
 * Also disable automatic browser-history page views in GA4 Enhanced Measurement.
 * Deduplicates React StrictMode reruns; a genuine new React Router history key counts.
 */
export const trackMarketingPageView = (location) => {
  if (!preferences().analytics || !trackingDestination.gaEnabled || !trackingDestination.gaId || typeof window?.gtag !== 'function') {
    lastPageViewSignature = '';
    return false;
  }
  const rawPath = String(location?.pathname || '/').slice(0, 240);
  if(!newsMatch(rawPath)&&!/^\/(?:en(?:\/|$))?(?:$|(?:lowongan-kerja|artikel|perusahaan|harga|cv-builder|kontak|faq|panduan|panduan-perusahaan)(?:\/[^/]+){0,2}\/?$)/.test(rawPath))return false;
  // Only the allowlisted public routes above may be tracked.
  const pathname = rawPath;
  const search = String(location?.search || '').slice(0, 2048);
  const signature = `${String(location?.key || 'initial')}:${pathname}${search}`;
  if (lastPageViewSignature === signature) return false;
  const filtered = new URLSearchParams();
  const incoming = new URLSearchParams(search);
  // Functional queries may contain invitations, tokens, or private state: never send them to GA4.
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id']) {
    const value = incoming.get(key);
    if (value && value.length <= 100 &&
      !/[@<>\r\n]|https?:\/\/|\b\d{11,}\b/i.test(value) &&
      /^[\p{L}\p{N} _.,+\-:/()|%]{1,100}$/u.test(value)) filtered.set(key, value);
  }
  // Raw gclid/gbraid/wbraid are intentionally omitted from GA4 page_location.
  // Google tag manages permitted click attribution natively after Advertising opt-in.
  const query = filtered.toString();
  const pageLocation = `${window.location.origin}${pathname}${query ? `?${query}` : ''}`;
  window.gtag('event', 'page_view', {
    send_to: trackingDestination.gaId, site_code:siteCode, page_location: pageLocation, page_path: pathname, page_referrer: window.location.origin+'/',
  });
  lastPageViewSignature = signature;
  return true;
};

// UX analytics are non-critical and must never interrupt a user's task.
export function trackJourneyEvent(event,params={}){try{return trackMarketingEvent(event,params);}catch{return false;}}
