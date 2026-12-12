import api from '../api/axios';
import {migrateAnalyticsStorage} from './haloAnalyticsStorage.mjs';
migrateAnalyticsStorage();

export const PRIVACY_CONSENT_KEY = 'halokarir:privacy-consent-v2';
export const PRIVACY_ANON_ID_KEY = 'halokarir:privacy-browser-id-v1';
export const PRIVACY_AUDIT_QUEUE_KEY = 'halokarir:privacy-audit-queue-v1';
export let PRIVACY_CONSENT_VERSION = null;
let memoryConsent=null, ephemeralId=null, syncInFlight=null, flushInFlight=null, memoryQueue=[], consentStorageFailed=false, queueStorageFailed=false;
export function setPrivacyPolicyVersion(version){
 if(typeof version!=='string'||!version||version.length>40)return false;
 const changed=PRIVACY_CONSENT_VERSION!==version;
 PRIVACY_CONSENT_VERSION=version;
 try{window.__halokarirPrivacy?.setPolicyVersion?.(version);}catch{}
 if(changed)notifyRuntime(readConsent()||null);
 return true;
}
export const PRIVACY_CONSENT_TTL_MS = 365 * 24 * 60 * 60 * 1000;

export const PRIVACY_EVENT_OPEN = 'halokarir:open-privacy-choices';
export const PRIVACY_EVENT_CHANGED = 'halokarir:privacy-consent-changed';
export const PRIVACY_EVENT_AUDIT_ERROR = 'halokarir:privacy-audit-error';

const MAX_PENDING_AUDIT_EVENTS = 24;
const nowIso = () => new Date().toISOString();

const makeUuid = () => {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch (_) {}
  const bytes = new Uint8Array(16);
  try { if(!globalThis.crypto?.getRandomValues)throw Error('No crypto'); globalThis.crypto.getRandomValues(bytes); } catch (_) {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
};

export const getGlobalPrivacyControl = () => {
  try { return navigator.globalPrivacyControl === true; } catch (_) { return false; }
};

export const getDoNotTrack = () => {
  try {
    const value = navigator.doNotTrack ?? window.doNotTrack ?? navigator.msDoNotTrack;
    return String(value || '').toLowerCase() === '1' || String(value || '').toLowerCase() === 'yes';
  } catch (_) { return false; }
};

export const getPrivacyBrowserId = () => {
  try {
    const existing = String(localStorage.getItem(PRIVACY_ANON_ID_KEY) || '').trim();
    if (/^[A-Za-z0-9._:-]{16,80}$/.test(existing)) return existing;
    const next = `browser-${makeUuid()}`;
    localStorage.setItem(PRIVACY_ANON_ID_KEY, next);
    return next;
  } catch (_) {
    return ephemeralId ||= `ephemeral-${makeUuid()}`;
  }
};

export const makeConsent = ({ analytics = false, marketing = false, updatedAt = nowIso(), expiresAt = null } = {}) => ({
  version: PRIVACY_CONSENT_VERSION,
  necessary: true,
  analytics: Boolean(analytics),
  // Marketing represents opt-in to conversion measurement, not sale/sharing or ad cookie permission.
  marketing: Boolean(marketing),
  saleSharing: false,
  gpc: getGlobalPrivacyControl(),
  dnt: getDoNotTrack(),
  updatedAt,
  expiresAt: expiresAt || new Date(Date.now() + PRIVACY_CONSENT_TTL_MS).toISOString(),
});

export const readConsent = () => {
  try {
    if(!PRIVACY_CONSENT_VERSION)return null;
    let raw;try{raw=localStorage.getItem(PRIVACY_CONSENT_KEY)}catch{consentStorageFailed=true;}
    const parsed=consentStorageFailed?memoryConsent:(raw?JSON.parse(raw):null);
    if (!parsed || parsed.version !== PRIVACY_CONSENT_VERSION || parsed.necessary !== true) return null;
    const expiresAt = Date.parse(parsed.expiresAt || '');
    if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;
    return {
      ...makeConsent({ analytics: parsed.analytics === true, marketing: parsed.marketing === true, updatedAt: parsed.updatedAt, expiresAt: parsed.expiresAt }),
      ...parsed,
      necessary: true,
      marketing: parsed.marketing === true,
      saleSharing: false,
      gpc: getGlobalPrivacyControl(),
      dnt: getDoNotTrack(),
    };
  } catch (_) { return null; }
};

const writeConsentWithoutAudit = (consent) => {
  memoryConsent=consent;
  try { localStorage.setItem(PRIVACY_CONSENT_KEY, JSON.stringify(consent)); consentStorageFailed=false; } catch (_) {consentStorageFailed=true;}
  notifyRuntime(consent);
  return consent;
};

const notifyRuntime = (consent) => {
  try { window.__halokarirPrivacy?.applyConsent?.(consent); } catch (_) {}
  try { window.dispatchEvent(new CustomEvent(PRIVACY_EVENT_CHANGED, { detail: consent })); } catch (_) {}
};

const readQueue = () => {
  try {
    if(queueStorageFailed)return memoryQueue;
    const value = JSON.parse(localStorage.getItem(PRIVACY_AUDIT_QUEUE_KEY) || '[]');
    return Array.isArray(value) ? value.filter((row) => row?.eventId).slice(-MAX_PENDING_AUDIT_EVENTS) : memoryQueue;
  } catch (_) { return memoryQueue; }
};

const writeQueue = (rows) => {
  try {
    const deduped = Array.from(new Map((rows || []).filter((row) => row?.eventId).map((row) => [row.eventId, row])).values());
    memoryQueue=deduped.slice(-MAX_PENDING_AUDIT_EVENTS);
    localStorage.setItem(PRIVACY_AUDIT_QUEUE_KEY, JSON.stringify(memoryQueue));queueStorageFailed=false;
  } catch (_) {queueStorageFailed=true;}
};

const auditPayload = (consent, action, source, eventId = makeUuid()) => ({
  eventId,
  anonymousId: getPrivacyBrowserId(),
  policyVersion: PRIVACY_CONSENT_VERSION,
  action,
  source,
  necessary: true,
  analytics: consent?.analytics === true,
  marketing: consent?.marketing === true,
  saleSharing: false,
  gpc: getGlobalPrivacyControl(),
  dnt: getDoNotTrack(),
  locale: (typeof document !== 'undefined' ? document.documentElement?.lang : '') || 'id',
  clientRecordedAt: consent?.updatedAt || nowIso(),
});

const handlePermanentAuditError = (error, payload) => {
  const status = Number(error?.response?.status || 0);
  const code = String(error?.response?.data?.code || '');
  if (code === 'PRIVACY_POLICY_VERSION_MISMATCH') {
    const expected=error?.response?.data?.expectedPolicyVersion;
    if(payload?.policyVersion===PRIVACY_CONSENT_VERSION&&expected&&expected!==PRIVACY_CONSENT_VERSION){
      setPrivacyPolicyVersion(expected);
      try { window.dispatchEvent(new Event(PRIVACY_EVENT_OPEN)); } catch (_) {}
    }
    return true;
  }
  // 4xx validation/conflict errors are permanent for this exact event and must
  // not poison the offline queue forever. 429 remains retryable.
  return status >= 400 && status < 500 && status !== 429;
};

const postAudit = async (payload) => {
  try {
    await api.post('/privacy/consent', payload, { skipAuthLogout: true, skipAuthRefresh: true });
    return true;
  } catch (error) {
    if (handlePermanentAuditError(error, payload)) return false;
    throw error;
  }
};

const enqueueAudit = (payload) => writeQueue([...readQueue(), payload]);

export const flushConsentAuditQueue = async () => {
  if(flushInFlight)return flushInFlight;
  flushInFlight=(async()=>{for(let i=0;i<MAX_PENDING_AUDIT_EVENTS;i++){const payload=readQueue()[0];if(!payload)break;
    if(payload.policyVersion!==PRIVACY_CONSENT_VERSION){writeQueue(readQueue().filter(x=>x.eventId!==payload.eventId));continue;}
    try{const ok=await postAudit(payload);writeQueue(readQueue().filter(x=>x.eventId!==payload.eventId));if(!ok)try{window.dispatchEvent(new CustomEvent(PRIVACY_EVENT_AUDIT_ERROR));}catch{}}
    catch{break;}
  }})().finally(()=>{flushInFlight=null;});return flushInFlight;
};
const recordAudit = (consent, action, source, eventId) => {
  const payload=auditPayload(consent,action,source,eventId);enqueueAudit(payload);void flushConsentAuditQueue();return payload;
};

export const saveConsent = (input = {}, { action = 'SAVE_PREFERENCES', source = 'PREFERENCES' } = {}) => {
  if(!PRIVACY_CONSENT_VERSION)throw Error('Versi kebijakan belum tersedia. Coba lagi.');
  const previous = readConsent();
  const consent = makeConsent(input);
  const effectiveAction = (previous?.analytics === true && consent.analytics !== true || previous?.marketing === true && consent.marketing !== true) && action === 'SAVE_PREFERENCES'
    ? 'WITHDRAW'
    : action;
  const eventId = makeUuid();
  const stored = { ...consent, lastEventId: eventId };
  writeConsentWithoutAudit(stored);
  recordAudit(stored, effectiveAction, source, eventId);
  return stored;
};

export const rejectOptionalConsent = (source = 'BANNER') => saveConsent(
  { analytics: false, marketing: false },
  { action: 'REJECT_OPTIONAL', source },
);

export const acceptAllConsent = (source = 'BANNER') => saveConsent(
  { analytics: true, marketing: true },
  { action: 'ACCEPT_ALL', source },
);

export const applyStoredConsent = () => {
  const consent = readConsent();
  if (consent) notifyRuntime(consent);
  return consent;
};

const serverConsentToLocal = (remote) => {
 if(!remote||remote.policyVersion!==PRIVACY_CONSENT_VERSION)return null;
 const recorded=Date.parse(remote.clientRecordedAt||remote.recordedAt||'');
 if(!Number.isFinite(recorded)||recorded+PRIVACY_CONSENT_TTL_MS<=Date.now())return null;
 return makeConsent({analytics:remote.analytics===true,marketing:remote.marketing===true,updatedAt:new Date(recorded).toISOString(),expiresAt:new Date(recorded+PRIVACY_CONSENT_TTL_MS).toISOString()});
};
export const syncPrivacyConsentWithServer = async () => {
 if(syncInFlight)return syncInFlight;
 syncInFlight=(async()=>{
  const browserId=getPrivacyBrowserId();
  const response=await api.get('/privacy/consent/current',{params:{anonymousId:browserId},skipAuthLogout:true,skipAuthRefresh:true});
  if(!setPrivacyPolicyVersion(response.data?.policyVersion))throw Error('Versi kebijakan belum tersedia.');
  const local=readConsent();
  // A local explicit decision is authoritative on this browser. Never overwrite it with an old queued event.
  if(local){notifyRuntime(local);await flushConsentAuditQueue();return local;}
  const remote=serverConsentToLocal(response.data?.consent);
  if(remote)return writeConsentWithoutAudit(remote);
  notifyRuntime(null);return null;
 })().finally(()=>{syncInFlight=null;});return syncInFlight;
};

export const openPrivacyChoices = (source = 'PRIVACY_POLICY') => {
  try { window.dispatchEvent(new CustomEvent(PRIVACY_EVENT_OPEN, { detail: { source } })); } catch (_) {
    try { window.dispatchEvent(new Event(PRIVACY_EVENT_OPEN)); } catch (_) {}
  }
};
