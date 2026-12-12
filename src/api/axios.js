import axios from 'axios';
import {sameRequestOwner} from '../utils/sessionReplay.mjs';
import {uiError} from '../utils/portalUiCopy.mjs';
import { refreshAccessSession, useAuthStore } from '../store/authStore';
import { useAppStore } from '../store/appStore';
import { resolveApiBaseUrl } from '../utils/apiEndpoint';

const parsedTimeout = Number(import.meta.env.VITE_API_TIMEOUT_MS);
const REQUEST_TIMEOUT_MS = Number.isFinite(parsedTimeout) && parsedTimeout >= 3000
  ? Math.min(parsedTimeout, 120000)
  : 30000;

const parsedUploadTimeout = Number(import.meta.env.VITE_UPLOAD_TIMEOUT_MS);
export const UPLOAD_REQUEST_TIMEOUT_MS = Number.isFinite(parsedUploadTimeout) && parsedUploadTimeout >= 30000
  ? Math.min(parsedUploadTimeout, 300000)
  : 120000;

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_URL);

// A single language-aware fallback for UI that consumes generic API errors.
// Never show an Indonesian backend message in English mode when messageEn is absent.
export const getApiErrorMessage = (error, fallback = '', language = null) => {
  if (axios.isCancel(error) || error?.code === 'ERR_CANCELED') return '';
  const lang = language === 'en' || language === 'id'
    ? language : (useAppStore.getState().lang === 'en' ? 'en' : 'id');
  return uiError(error,lang==='en',fallback);
};

export const isRequestCanceled = (error) => (
  axios.isCancel(error) || error?.code === 'ERR_CANCELED'
);

const api = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: REQUEST_TIMEOUT_MS,
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

api.interceptors.request.use(
  (config) => {
    const {token,user} = useAuthStore.getState();
    if(config.__lokerRefreshRetry===true&&!sameRequestOwner(config.__lokerOwnerId,user)) return Promise.reject(new axios.CanceledError('Session changed'));
    config.__lokerOwnerId=user?.id??null;
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.__lokerAuthToken = token || null;
    return config;
  },
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => {
    const config=response.config||{};
    if(config.__lokerAuthToken&&!sameRequestOwner(config.__lokerOwnerId,useAuthStore.getState().user)) return Promise.reject(new axios.CanceledError('Session changed'));
    return response;
  },
  async (error) => {
    if (isRequestCanceled(error)) return Promise.reject(error);

    const status = error?.response?.status;
    const config = error?.config || {};
    const requestToken = config.__lokerAuthToken || null;
    const skipAuthRefresh = config.skipAuthRefresh === true || config.skipAuthLogout === true;

    // Bearer token expired/revoked: try the HttpOnly refresh session once, then
    // replay the original request with the newly issued short-lived access token.
    if (
      status === 401
      && requestToken
      && sameRequestOwner(config.__lokerOwnerId,useAuthStore.getState().user)
      && !skipAuthRefresh
      && config.__lokerRefreshRetry !== true
    ) {
      config.__lokerRefreshRetry = true;
      const refreshed = await refreshAccessSession({ force: true });
      const nextToken = useAuthStore.getState().token;
      if (refreshed && nextToken && sameRequestOwner(config.__lokerOwnerId,useAuthStore.getState().user)) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${nextToken}`;
        config.__lokerAuthToken = nextToken;
        return api.request(config);
      }
    }

    // Never infer "logged out" from the original API 401 after a failed refresh.
    // refreshAccessSession() is authoritative: it clears the session only when the
    // refresh endpoint explicitly says the trusted-device credential is invalid
    // (401/403). Network errors, 429 and 5xx are temporary and must not force Login.
    return Promise.reject(error);
  },
);

export default api;
