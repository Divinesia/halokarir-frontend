import {uiError} from '../utils/portalUiCopy.mjs';
import {alertDialog} from '../utils/haloAlertsV16d';
import {universalPublicDocument,universalAccountDocument} from '../utils/haloUniversalPublic.mjs';
import { create } from 'zustand';
import { normalizePhoneCountryCode } from '../utils/phoneCountry.mjs';
import { resolveApiBaseUrl } from '../utils/apiEndpoint';

const SENSITIVE_USER_FIELDS = new Set([
  'password',
  'otpCode',
  'otpExpiresAt',
  'otpPurpose',
  'otpAttempts',
  'otpLastSentAt',
  'resetPasswordToken',
  'resetPasswordExpiresAt',
  'verificationToken',
  'verificationTokenExpiresAt',
]);

export const sanitizeAuthUser = (userData) => {
  if (!userData || typeof userData !== 'object' || Array.isArray(userData)) return null;
  return Object.fromEntries(
    Object.entries(userData).filter(([key]) => !SENSITIVE_USER_FIELDS.has(key)),
  );
};

const normalizePersistedCountryCode = (value) => normalizePhoneCountryCode(value, 'ID');
const normalizeToken = (value) => {
  if (typeof value !== 'string') return null;
  const token = value.trim();
  return token || null;
};

const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);
const AUTH_EVENT_KEY = 'lokerbumiayu:auth-event-v1';
const AUTH_CHANNEL_NAME = 'lokerbumiayu-auth-v1';
const REFRESH_EARLY_MS = 3 * 60 * 1000;
const REFRESH_RETRY_DELAYS_MS = [5_000, 15_000, 30_000, 60_000, 120_000];

// Bump on explicit identity changes. A refresh that started before logout or a
// new login must never revive an old account or clear the newer login.
let authIdentityRevision = 0;

// Migration hardening: remove the legacy persisted bearer token immediately.
// The new architecture keeps access tokens in memory only.
if (typeof window !== 'undefined') {
  try { window.localStorage.removeItem('lokerbumiayu-auth'); } catch (_) {}
  try { window.sessionStorage.removeItem('lokerbumiayu-auth'); } catch (_) {}
}

export const tokenExpiresAt = (token) => {
  try {
    const parts = String(token || '').split('.');
    if (parts.length !== 3) return 0;
    const raw = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const claims = JSON.parse(atob(raw.padEnd(Math.ceil(raw.length / 4) * 4, '=')));
    return Number.isFinite(claims.exp) ? claims.exp * 1000 : 0;
  } catch (_) { return 0; }
};

export const hasActiveToken = (token, minRemainingMs = 0) => (
  tokenExpiresAt(token) > Date.now() + Math.max(0, Number(minRemainingMs) || 0)
);

const normalizeSession = (userData, tokenValue) => {
  const user = sanitizeAuthUser(userData);
  const token = normalizeToken(tokenValue);
  return user && hasActiveToken(token)
    ? { user: { ...user, countryCode: normalizePersistedCountryCode(user.countryCode) }, token }
    : { user: null, token: null };
};

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  status: 'loading', // loading | authenticated | anonymous | error
  lastSessionError: '',

  login: (user, token) => {
    authIdentityRevision += 1;
    clearRefreshRetry();
    const next = normalizeSession(user, token);
    set({ ...next, status: next.user ? 'authenticated' : 'anonymous', lastSessionError: '' });
    if (next.user) broadcastAuthEvent('session-changed');
  },

  setSession: (user, token) => {
    authIdentityRevision += 1;
    const next = normalizeSession(user, token);
    set({ ...next, status: next.user ? 'authenticated' : 'anonymous', lastSessionError: '' });
  },

  setUser: (user) => {
    const sanitized = sanitizeAuthUser(user);
    if (!sanitized) { get().clearLocalSession('USER_CLEARED'); return; }
    // Updating profile metadata must not remove the mounted Editor just because
    // a short-lived JWT expires during a temporary network interruption.
    set({ user: { ...sanitized, countryCode: normalizePersistedCountryCode(sanitized.countryCode) } });
  },

  updateUser: (patch) => {
    const current = get();
    if (!current.user || !patch || typeof patch !== 'object' || Array.isArray(patch)) return;
    const sanitized = sanitizeAuthUser({ ...current.user, ...patch });
    if (sanitized) set({ user: { ...sanitized, countryCode: normalizePersistedCountryCode(sanitized.countryCode) } });
  },

  clearLocalSession: (reason = '') => {
    authIdentityRevision += 1;
    clearRefreshRetry();
    if (typeof window !== 'undefined') window.clearTimeout(refreshTimer);
    set({ user: null, token: null, status: 'anonymous', lastSessionError: reason });
  },

  logout: ({all=false}={}) => {
    if (logoutPromise) return logoutPromise;
    const previous = get();
    authIdentityRevision += 1;
    clearRefreshRetry();
    window.clearTimeout(refreshTimer);
    set({ status: 'signing-out', lastSessionError: '' });
    logoutPromise = (async () => {
      try {
        // Wait for any in-flight refresh to settle before clearing its cookie.
        if (refreshPromise) await refreshPromise.catch(() => false);
        const response = await fetch(`${API_BASE_URL}/auth/${all?'sso/logout-all':'logout'}`, {
          method:'POST', credentials:'include', cache:'no-store',
          headers:{Accept:'application/json','Content-Type':'application/json','X-Lokerbumiayu-Refresh':'1',...(all?{Authorization:'Bearer '+(get().token||'')}: {})},
          body:'{}', signal:AbortSignal.timeout(20000)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok || (all?data.success!==true:data.status !== 'success')) throw Object.assign(new Error('Belum berhasil keluar.'),{response:{status:response.status,data}});
        broadcastAuthEvent('logout');
        const central = networkAccountTarget(data.networkAccountUrl,window.location.origin);
        if(central){set({user:null,token:null,status:'anonymous',lastSessionError:''});window.location.replace(central);return true;}
        const target = networkSignoutTarget(data.networkSignoutUrl, window.location.origin);
        if (target) { window.location.replace(target); return true; }
        set({user:null,token:null,status:'anonymous',lastSessionError:''});
        return true;
      } catch (error) {
        // Do not report success or redirect while the server session might be live.
        set({user:previous.user,token:previous.token,status:previous.user?'authenticated':'error',lastSessionError:'AUTH_LOGOUT_UNAVAILABLE'});
        scheduleRefresh();
        (await alertDialog(uiError(error,document.documentElement?.lang?.toLowerCase().startsWith('en'),document.documentElement?.lang?.toLowerCase().startsWith('en')?'Could not sign out. Check your connection and try again.':'Belum berhasil keluar. Periksa koneksi dan coba lagi.')));
        return false;
      } finally { logoutPromise=null; }
    })();
    return logoutPromise;
  },

  isAuthenticated: () => Boolean(get().user && hasActiveToken(get().token)),
}));

// Only follow a same-network HTTPS signout handoff. The server signs the ticket.
export function networkAccountTarget(raw,currentOrigin=window.location.origin){
  try{const u=new URL(raw);return u.origin===currentOrigin&&u.protocol==='https:'&&!u.username&&!u.password&&!u.hash&&((u.pathname==='/'&&!u.search)||(u.origin==='https://halokarir.com'&&u.pathname==='/account'&&u.search==='?mode=login'))?u.href:null;}catch{return null;}
}
export function networkSignoutTarget(raw, currentOrigin) {
  try { const u=new URL(raw); const here=new URL(currentOrigin);
    if(u.protocol!=='https:'||u.username||u.password||u.port||u.pathname!=='/auth/sso/signout'||u.search||u.origin===here.origin||!/^#[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(u.hash))return null;
    if(!['halokarir.com','lokerbumiayu.id'].includes(u.hostname)||!['halokarir.com','lokerbumiayu.id'].includes(here.hostname))return null;
    return u.href;
  }catch{return null;}
}
let logoutPromise = null;
let refreshPromise = null;
let initialized = false;
let refreshTimer = null;
let authChannel = null;
let refreshRetryTimer = null;
let refreshRetryAttempt = 0;

const broadcastAuthEvent = (type) => {
  if (typeof window === 'undefined') return;
  const payload = { type, at: Date.now(), nonce: Math.random().toString(36).slice(2) };
  try { authChannel?.postMessage(payload); } catch (_) {}
  try {
    window.localStorage.setItem(AUTH_EVENT_KEY, JSON.stringify(payload));
    window.localStorage.removeItem(AUTH_EVENT_KEY);
  } catch (_) {}
};

const clearRefreshRetry = () => {
  if (typeof window === 'undefined') return;
  window.clearTimeout(refreshRetryTimer);
  refreshRetryTimer = null;
  refreshRetryAttempt = 0;
};

const scheduleRefreshRetry = (retryAfterMs = 0) => {
  if (typeof window === 'undefined') return;
  window.clearTimeout(refreshRetryTimer);
  const fallback = REFRESH_RETRY_DELAYS_MS[Math.min(refreshRetryAttempt, REFRESH_RETRY_DELAYS_MS.length - 1)];
  const offlineDelay = typeof navigator !== 'undefined' && navigator.onLine === false ? 15_000 : 0;
  const delay = Math.max(1_000, Number(retryAfterMs) || 0, offlineDelay, fallback);
  refreshRetryAttempt += 1;
  refreshRetryTimer = window.setTimeout(() => {
    refreshRetryTimer = null;
    void refreshAccessSession({ force: true });
  }, delay);
};

const scheduleRefresh = () => {
  if (typeof window === 'undefined') return;
  window.clearTimeout(refreshTimer);
  const token = useAuthStore.getState().token;
  if (!token) return;
  // Refresh several minutes before the short-lived JWT expires. This leaves room
  // for a temporary network/server hiccup without turning it into a login prompt.
  const dueIn = tokenExpiresAt(token) - Date.now() - REFRESH_EARLY_MS;
  refreshTimer = window.setTimeout(() => {
    void refreshAccessSession({ force: true });
  }, Math.max(5_000, Math.min(2_147_000_000, dueIn)));
};

export const refreshAccessSession = async ({ force = false } = {}) => {
  if(universalPublicDocument()&&!universalAccountDocument()) return false;
  if (logoutPromise || useAuthStore.getState().status === 'signing-out') return false;
  const current = useAuthStore.getState();
  if (!force && current.user && hasActiveToken(current.token, 90_000)) return true;
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    const revision = authIdentityRevision;
    const stillCurrent = () => revision === authIdentityRevision;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);
    try {
      const response = await window.fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-Lokerbumiayu-Refresh': '1',
        },
        body: '{}',
      });

      // A sign-out or another login may occur while fetch is in flight.
      if (!stillCurrent()) return false;
      if (response.status === 401 || response.status === 403) {
        clearRefreshRetry();
        useAuthStore.getState().clearLocalSession('SESSION_EXPIRED');
        return false;
      }
      if (!response.ok) {
        const currentState = useAuthStore.getState();
        const retryAfterSeconds = Number(response.headers.get('retry-after'));
        const retryAfterMs = Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
          ? Math.min(10 * 60_000, retryAfterSeconds * 1000)
          : 0;
        // 429/5xx/network problems are temporary availability failures, not proof
        // that the trusted-device session is invalid. Keep the local session and
        // retry automatically instead of sending the user back to Login.
        if (!currentState.user || !hasActiveToken(currentState.token)) {
          useAuthStore.setState({ status: 'error', lastSessionError: 'SESSION_REFRESH_TEMPORARY' });
        } else {
          useAuthStore.setState({ status: 'authenticated', lastSessionError: 'SESSION_REFRESH_TEMPORARY' });
        }
        scheduleRefreshRetry(retryAfterMs);
        return false;
      }

      const data = await response.json();
      if (!stillCurrent()) return false;
      const next = normalizeSession(data?.user, data?.token);
      if (!next.user) {
        clearRefreshRetry();
        useAuthStore.getState().clearLocalSession('SESSION_INVALID');
        return false;
      }
      clearRefreshRetry();
      useAuthStore.setState({ ...next, status: 'authenticated', lastSessionError: '' });
      scheduleRefresh();
      return true;
    } catch (_) {
      if (!stillCurrent()) return false;
      const currentState = useAuthStore.getState();
      if (!currentState.user || !hasActiveToken(currentState.token)) {
        useAuthStore.setState({ status: 'error', lastSessionError: 'SESSION_REFRESH_TEMPORARY' });
      } else {
        useAuthStore.setState({ status: 'authenticated', lastSessionError: 'SESSION_REFRESH_TEMPORARY' });
      }
      scheduleRefreshRetry();
      return false;
    } finally {
      window.clearTimeout(timeout);
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

export const initializeAuthSession = async () => {
  if (initialized) {
    const state = useAuthStore.getState();
    if (state.status === 'error' || (state.status === 'authenticated' && !hasActiveToken(state.token, REFRESH_EARLY_MS))) {
      return refreshAccessSession({ force: true });
    }
    return state.status === 'authenticated';
  }
  initialized = true;
  useAuthStore.setState({ status: 'loading', lastSessionError: '' });
  return refreshAccessSession({ force: true });
};

// Backward-compatible name used by existing flows.
export const restoreAuthSession = refreshAccessSession;

if (typeof window !== 'undefined') {
  try {
    authChannel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(AUTH_CHANNEL_NAME) : null;
    if (authChannel) {
      authChannel.onmessage = (event) => {
        const type = event?.data?.type;
        if (type === 'logout') useAuthStore.getState().clearLocalSession('SIGNED_OUT_OTHER_TAB');
        if (type === 'session-changed') void refreshAccessSession({ force: true });
      };
    }
  } catch (_) { authChannel = null; }

  const onStorage = (event) => {
    if (event.key !== AUTH_EVENT_KEY || !event.newValue) return;
    try {
      const payload = JSON.parse(event.newValue);
      if (payload?.type === 'logout') useAuthStore.getState().clearLocalSession('SIGNED_OUT_OTHER_TAB');
      if (payload?.type === 'session-changed') void refreshAccessSession({ force: true });
    } catch (_) {}
  };
  const onFocus = () => {
    const state = useAuthStore.getState();
    if (state.status === 'error' || state.status === 'authenticated') {
      void refreshAccessSession({ force: true });
    }
  };
  const onOnline = () => {
    const state = useAuthStore.getState();
    if (state.status === 'error' || state.user) void refreshAccessSession({ force: true });
  };

  window.addEventListener('pageshow', event => { if(event.persisted) onFocus(); });
  window.addEventListener('storage', onStorage);
  window.addEventListener('focus', onFocus);
  window.addEventListener('online', onOnline);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') onFocus();
  });
  useAuthStore.subscribe((state, previous) => {
    if (state.token !== previous.token) scheduleRefresh();
  });
}
