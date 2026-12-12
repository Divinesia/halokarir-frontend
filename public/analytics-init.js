(function () {
  'use strict';
  // Must run before React and before Google tags: consent defaults first.
  var CONSENT_KEY = 'halokarir:privacy-consent-v2';
  var CONSENT_VERSION = null;
  var scriptPromise = null;
  var jsInitialized = false;
  var trackingLoaded = false; // Wait for public settings before touching existing optional cookies.
  var config = { gaId: '', adsId: '', gaEnabled: false, adsEnabled: false };
  var configuredGa = {};
  var configuredAds = {};

  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag('consent', 'default', {
    analytics_storage: 'denied', ad_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500
  });
  window.gtag('set', 'ads_data_redaction', true);

  function gpcEnabled() {
    try { return navigator.globalPrivacyControl === true; } catch (_) { return false; }
  }
  function readStoredConsent() {
    try {
      var raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!CONSENT_VERSION || !parsed || parsed.version !== CONSENT_VERSION || parsed.necessary !== true) return null;
      var expiresAt = Date.parse(parsed.expiresAt || '');
      return Number.isFinite(expiresAt) && expiresAt > Date.now() ? parsed : null;
    } catch (_) { return null; }
  }
  function deleteGoogleCookies(match) {
    try {
      var names = document.cookie.split(';').map(function (part) { return part.split('=')[0].trim(); }).filter(Boolean);
      var host = location.hostname;
      var domains = [host, '.' + host];
      var pieces = host.split('.');
      if (pieces.length > 2) domains.push('.' + pieces.slice(-2).join('.'));
      names.filter(function (name) { return match.test(name); }).forEach(function (name) {
        document.cookie = name + '=; Max-Age=0; path=/; SameSite=Lax';
        domains.forEach(function (domain) { document.cookie = name + '=; Max-Age=0; path=/; domain=' + domain + '; SameSite=Lax'; });
      });
    } catch (_) {}
  }
  function loadScript(analytics, marketing) {
    if (scriptPromise) return scriptPromise;
    var activeId = analytics ? config.gaId : marketing ? config.adsId : '';
    if (!activeId) return Promise.resolve();
    scriptPromise = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.async = true;
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(activeId);
      script.setAttribute('data-halokarir-google-analytics', 'true');
      script.onload = resolve;
      script.onerror = function () { script.remove(); reject(new Error('Google tag unavailable')); };
      document.head.appendChild(script);
    }).catch(function () { scriptPromise = null; return undefined; });
    return scriptPromise;
  }
  function configureForConsent(consent) {
    if (!jsInitialized) { window.gtag('js', new Date()); jsInitialized = true; }
    if (consent.analytics && config.gaEnabled && config.gaId && !configuredGa[config.gaId]) {
      configuredGa[config.gaId] = true;
      window.gtag('config', config.gaId, {
        anonymize_ip: true, allow_google_signals: false,
        allow_ad_personalization_signals: false, send_page_view: false
      });
    }
    if (consent.marketing && config.adsEnabled && config.adsId && !configuredAds[config.adsId]) {
      configuredAds[config.adsId] = true;
      window.gtag('config', config.adsId, { allow_ad_personalization_signals: false, send_page_view: false });
    }
  }
  function applyConsent(consent) {
    if (!trackingLoaded) return Promise.resolve();
    if (!CONSENT_VERSION || consent?.version !== CONSENT_VERSION) consent = null;
    var analytics = Boolean(consent && consent.analytics === true && config.gaEnabled && config.gaId);
    var marketing = Boolean(consent && consent.marketing === true && config.adsEnabled && config.adsId);
    var adStorage = marketing && !gpcEnabled();
    if (config.gaId) window['ga-disable-' + config.gaId] = !analytics;
    if (config.adsId) window['ga-disable-' + config.adsId] = !marketing;
    window.gtag('consent', 'update', {
      analytics_storage: analytics ? 'granted' : 'denied',
      ad_storage: adStorage ? 'granted' : 'denied',
      // No remarketing or enhanced conversions; preserve V21 GPC restriction.
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    if (!analytics) deleteGoogleCookies(/^_ga(?:_|$)|^_gid$|^_gat/);
    if (!adStorage) deleteGoogleCookies(/^_gcl(?:_|$)/);
    if (!analytics && !marketing) return Promise.resolve();
    // The Consent Mode update must precede destination config and event commands.
    configureForConsent({ analytics: analytics, marketing: marketing });
    return loadScript(analytics, marketing);
  }
  function setTrackingConfig(incoming, policyVersion) {
    if (arguments.length > 1) CONSENT_VERSION = typeof policyVersion === 'string' && policyVersion.length > 0 && policyVersion.length <= 40 ? policyVersion : null;
    var next = incoming || {};
    var gaId = String(next.gaId || '').trim().toUpperCase();
    var adsId = String(next.adsId || '').trim().toUpperCase();
    var oldGaId = config.gaId;
    var oldAdsId = config.adsId;
    trackingLoaded = true;
    config = {
      gaId: /^G-[A-Z0-9]{6,20}$/.test(gaId) ? gaId : '',
      adsId: /^AW-\d{6,20}$/.test(adsId) ? adsId : '',
      gaEnabled: next.gaEnabled === true && /^G-[A-Z0-9]{6,20}$/.test(gaId),
      adsEnabled: next.adsEnabled === true && /^AW-\d{6,20}$/.test(adsId)
    };
    // Disable old destinations immediately on Admin setting changes in the same tab.
    if (oldGaId && oldGaId !== config.gaId) window['ga-disable-' + oldGaId] = true;
    if (oldAdsId && oldAdsId !== config.adsId) window['ga-disable-' + oldAdsId] = true;
    return applyConsent(readStoredConsent() || { analytics: false, marketing: false });
  }
  window.__halokarirPrivacy = {
    setPolicyVersion: function(version) { if (CONSENT_VERSION === version) return Promise.resolve(); CONSENT_VERSION = version; return applyConsent(readStoredConsent()); },
    getStoredConsent: readStoredConsent,
    applyConsent: applyConsent,
    deleteAnalyticsCookies: function () { deleteGoogleCookies(/^_ga(?:_|$)|^_gid$|^_gat/); },
    setTrackingConfig: setTrackingConfig
  };
  window.addEventListener('storage', function (event) {
    if (event.key !== CONSENT_KEY && event.key !== null) return;
    var current = readStoredConsent();
    void applyConsent(current || { analytics: false, marketing: false });
    try { window.dispatchEvent(new CustomEvent('halokarir:privacy-consent-changed', { detail: current })); } catch (_) {}
  });
  // Default is denied until React loads and validates settings from the public API.
})();


