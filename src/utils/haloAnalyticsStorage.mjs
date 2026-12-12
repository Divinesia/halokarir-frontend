// One-time compatibility for existing browser data. Never creates or extends consent.
const LEGACY_PREFIX = 'lokerbumiayu:';
const PREFIX = 'halokarir:';
const keys = ['privacy-consent-v2','privacy-browser-id-v1','privacy-audit-queue-v1','conversion-event-sent-v1','subscription-conversion-pending-v1','campaign-attribution-v1'];
export function migrateAnalyticsStorage(storage) {
  try {
    storage ??= globalThis.localStorage;
    for (const suffix of keys) {
      const oldKey = LEGACY_PREFIX + suffix, newKey = PREFIX + suffix;
      const oldValue = storage.getItem(oldKey);
      if (oldValue === null) continue;
      if (storage.getItem(newKey) === null) storage.setItem(newKey, oldValue);
      storage.removeItem(oldKey);
    }
  } catch (_) { /* storage blocked: consent remains denied unless verified in memory */ }
}
