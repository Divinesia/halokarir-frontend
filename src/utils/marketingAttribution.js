/**
 * LokerBumiayu / Tahap 4: first-party, consent-gated campaign attribution.
 * No server-side fingerprinting, no user identity, no storage before optional consent.
 * Incoming campaign params are temporarily held IN MEMORY until the visitor opts in.
 */
import { readConsent } from './privacyConsent';

export const CAMPAIGN_STORAGE_KEY = 'lokerbumiayu:campaign-attribution-v1';
const RETENTION_MS = 90 * 24 * 60 * 60 * 1000;
const UTM_FIELDS = Object.freeze({
  utm_source: 'source', utm_medium: 'medium', utm_campaign: 'campaign',
  utm_content: 'content', utm_term: 'term', utm_id: 'campaignId',
});
const CLICK_FIELDS = ['gclid', 'gbraid', 'wbraid'];
let pendingTouch = null;

const access = () => {
  const choice = readConsent();
  return {
    analytics: choice?.analytics === true,
    marketing: choice?.marketing === true && choice?.gpc !== true,
    decided: Boolean(choice),
  };
};
const sanitize = (raw, maxLength = 100) => {
  if (typeof raw !== 'string') return '';
  const value = raw.trim();
  // UTM labels must not be used to smuggle emails, phones, URLs or HTML into GA4.
  if (!value || value.length > maxLength || /[@<>\r\n]|https?:\/\/|\b\d{11,}\b/i.test(value)) return '';
  return /^[\p{L}\p{N} _.,+\-:/()|%]{1,100}$/u.test(value) ? value : '';
};
const safeClickId = (value) => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return /^[A-Za-z0-9._~%-]{1,256}$/.test(trimmed) ? trimmed : '';
};
const cleanTouch = (touch, allowClickIds) => {
  if (!touch || typeof touch !== 'object') return null;
  const result = {};
  for (const field of Object.values(UTM_FIELDS)) {
    const value = sanitize(touch[field]);
    if (value) result[field] = value;
  }
  if (allowClickIds) {
    for (const field of CLICK_FIELDS) {
      const value = safeClickId(touch[field]);
      if (value) result[field] = value;
    }
  }
  const clickType = CLICK_FIELDS.find((field) => Boolean(safeClickId(touch[field])));
  if (clickType && allowClickIds) {
    result.clickType = clickType;
    // Source/medium fallback for Google Ads auto-tagged campaigns.
    if (!result.source) result.source = 'google';
    if (!result.medium) result.medium = 'cpc';
  }
  return Object.keys(result).length ? result : null;
};
const parseUrl = (input) => {
  try {
    const url = new URL(String(input || window.location.href), window.location.origin);
    const touch = {};
    for (const [param, target] of Object.entries(UTM_FIELDS)) {
      if (url.searchParams.has(param)) touch[target] = url.searchParams.get(param);
    }
    for (const field of CLICK_FIELDS) {
      if (url.searchParams.has(field)) touch[field] = url.searchParams.get(field);
    }
    const result = cleanTouch(touch, true);
    return result ? { ...result, landingPath: url.pathname.slice(0, 160) || '/', capturedAt: Date.now() } : null;
  } catch (_) { return null; }
};
const write = (value) => {
  try { localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(value)); } catch (_) {}
};
export const clearCampaignAttribution = () => {
  pendingTouch = null;
  try { localStorage.removeItem(CAMPAIGN_STORAGE_KEY); } catch (_) {}
};
export const readCampaignAttribution = () => {
  const choice = access();
  if (!choice.analytics && !choice.marketing) return null;
  try {
    const saved = JSON.parse(localStorage.getItem(CAMPAIGN_STORAGE_KEY) || 'null');
    if (!saved || saved.version !== 1 || !saved.updatedAt || Date.now() - Number(saved.updatedAt) > RETENTION_MS || Number(saved.updatedAt) > Date.now() + 60000) {
      localStorage.removeItem(CAMPAIGN_STORAGE_KEY);
      return null;
    }
    const first = cleanTouch(saved.first, choice.marketing);
    const last = cleanTouch(saved.last, choice.marketing);
    if (!first && !last) return null;
    return { version: 1, first, last, updatedAt: Number(saved.updatedAt) };
  } catch (_) { return null; }
};
const saveTouch = (touch) => {
  const choice = access();
  if (!touch || (!choice.analytics && !choice.marketing)) return;
  const old = readCampaignAttribution();
  const clean = cleanTouch(touch, choice.marketing);
  if (!clean) return;
  const now = Date.now();
  write({ version: 1, first: old?.first || clean, last: clean, updatedAt: now });
};
export const captureCampaignAttribution = (url) => {
  const parsed = parseUrl(url);
  if (!parsed) return;
  const choice = access();
  if (choice.analytics || choice.marketing) saveTouch(parsed);
  else if (!choice.decided) pendingTouch = parsed;
  // A visitor who rejected tracking never gets a stored campaign record.
};
export const syncCampaignAttributionConsent = () => {
  const choice = access();
  if (!choice.decided) return; // Preserve the in-memory landing click while the banner is unanswered.
  if (!choice.analytics && !choice.marketing) {
    clearCampaignAttribution();
    return;
  }
  const old = readCampaignAttribution();
  if (old && !choice.marketing) {
    // Withdrawing Advertising also removes any previously stored Google click IDs.
    write({ ...old, first: cleanTouch(old.first, false), last: cleanTouch(old.last, false) });
  }
  if (pendingTouch) {
    saveTouch(pendingTouch);
    pendingTouch = null;
  }
};
export const campaignEventParameters = () => {
  const choice = access();
  if (!choice.analytics) return {};
  const touch = readCampaignAttribution()?.first;
  if (!touch) return {};
  // Campaign labels, not unique ad click IDs. Custom dimensions must be configured in GA4.
  return Object.fromEntries(Object.entries({
    utm_source: touch.source, utm_medium: touch.medium,
    utm_campaign: touch.campaign, utm_content: touch.content,
    utm_term: touch.term, utm_id: touch.campaignId,
    attribution_model: 'first_touch',
  }).filter(([, value]) => Boolean(value)));
};
