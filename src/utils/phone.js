import { getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from 'libphonenumber-js/max';

export const normalizePhoneCountryCode = (value, fallback = '') => {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && isSupportedCountry(code) ? code : fallback;
};

export const isPhoneCountrySupported = (countryCode = '') => Boolean(normalizePhoneCountryCode(countryCode));

export const getPhoneDialCode = (countryCode = 'ID') => {
  const country = normalizePhoneCountryCode(countryCode, 'ID');
  try { return `+${getCountryCallingCode(country)}`; } catch (_) { return ''; }
};

export const getPhoneInputHint = (countryCode = 'ID', lang = 'id') => {
  const country = normalizePhoneCountryCode(countryCode, 'ID');
  const dial = getPhoneDialCode(country);
  if (country === 'ID') return lang === 'en'
    ? 'Example: 081234567890 or +6281234567890'
    : 'Contoh: 081234567890 atau +6281234567890';
  return lang === 'en'
    ? `Enter a valid ${country} number. Local format is allowed; it will be saved as ${dial}… (E.164).`
    : `Masukkan nomor ${country} yang valid. Format lokal boleh digunakan; nomor akan disimpan sebagai ${dial}… (E.164).`;
};

export const sanitizePhoneInput = (value = '') => {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const hasLeadingPlus = raw.startsWith('+');
  const digits = raw.replace(/\D/g, '').slice(0, 15);
  return `${hasLeadingPlus ? '+' : ''}${digits}`.slice(0, 16);
};

export const normalizePhone = (value = '', countryCode = 'ID') => {
  const raw = String(value ?? '').trim();
  const country = normalizePhoneCountryCode(countryCode);
  if (!raw || !country) return '';
  try {
    const phone = parsePhoneNumberFromString(raw, country);
    if (!phone || !phone.isValid() || phone.country !== country) return '';
    return phone.number;
  } catch (_) {
    return '';
  }
};

export const isValidPhone = (value = '', countryCode = 'ID') => Boolean(normalizePhone(value, countryCode));

export const phoneValueForCountryChange = (nextCountryCode = 'ID') => getPhoneDialCode(nextCountryCode);
