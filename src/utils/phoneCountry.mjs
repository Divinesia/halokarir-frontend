// The exact supported set comes from the installed libphonenumber-js/max at build time.
// No phone parsing or numbering-plan metadata is needed to restore an auth session.
const supported = new Set(__HALO_PHONE_COUNTRIES__);
export function normalizePhoneCountryCode(value, fallback = '') {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && supported.has(code) ? code : fallback;
}
