import { parsePhoneNumberFromString } from 'libphonenumber-js';

const DEFAULT_COUNTRY_CANDIDATES = ['AE', 'SA', 'ES', 'IT', 'GB', 'US'];

/**
 * Parses and validates a raw phone number into E.164 format (e.g. "+971501234567").
 * Returns null if invalid or empty.
 */
export function normalizePhoneE164(raw, defaultCountry = 'AE') {
  if (!raw) return null;
  const input = String(raw).trim();
  if (!input) return null;

  const direct = parsePhoneNumberFromString(input, defaultCountry);
  if (direct && direct.isValid()) {
    return direct.number;
  }

  // Try common Atlas clinic corridors if no country prefix was given
  if (!input.startsWith('+')) {
    for (const country of DEFAULT_COUNTRY_CANDIDATES) {
      if (country === defaultCountry) continue;
      const attempt = parsePhoneNumberFromString(input, country);
      if (attempt && attempt.isValid()) {
        return attempt.number;
      }
    }
  }

  return null;
}

/**
 * Formats a phone string cleanly for international UI display.
 * Falls back to the original trimmed input if it cannot be parsed.
 */
export function formatPhoneDisplay(raw, defaultCountry = 'AE') {
  if (!raw) return '';
  const input = String(raw).trim();
  const parsed = parsePhoneNumberFromString(input, defaultCountry);
  if (parsed && parsed.isValid()) {
    return parsed.formatInternational();
  }
  return input;
}

/**
 * Builds a safe WhatsApp deep link (`https://wa.me/<digits>?text=...`).
 * Normalizes via libphonenumber-js first; returns null if phone is unusable.
 */
export function buildWhatsAppUrl(rawPhone, text = '', defaultCountry = 'AE') {
  const e164 = normalizePhoneE164(rawPhone, defaultCountry);
  const digits = e164
    ? e164.replace(/\D/g, '')
    : String(rawPhone || '').replace(/\D/g, '');

  if (!digits || digits.length < 7) return null;
  const base = `https://wa.me/${digits}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
