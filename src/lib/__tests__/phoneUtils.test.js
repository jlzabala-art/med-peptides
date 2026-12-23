import { describe, it, expect } from 'vitest';
import {
  normalizePhoneE164,
  formatPhoneDisplay,
  buildWhatsAppUrl,
} from '@/utils/phoneUtils';

describe('phoneUtils (libphonenumber-js)', () => {
  it('normalizes UAE, KSA, ES, and IT numbers to E.164', () => {
    expect(normalizePhoneE164('+971 50 123 4567')).toBe('+971501234567');
    expect(normalizePhoneE164('0501234567', 'AE')).toBe('+971501234567');
    expect(normalizePhoneE164('+966 55 123 4567')).toBe('+966551234567');
    expect(normalizePhoneE164('+34 612 345 678')).toBe('+34612345678');
    expect(normalizePhoneE164('not-a-phone')).toBeNull();
    expect(normalizePhoneE164('')).toBeNull();
  });

  it('formats international phone numbers for display', () => {
    expect(formatPhoneDisplay('+971501234567')).toBe('+971 50 123 4567');
    expect(formatPhoneDisplay('raw-value')).toBe('raw-value');
  });

  it('builds safe WhatsApp deep links', () => {
    expect(buildWhatsAppUrl('+971 50 123 4567', 'Hello Atlas')).toBe(
      'https://wa.me/971501234567?text=Hello%20Atlas'
    );
    expect(buildWhatsAppUrl('123')).toBeNull();
  });
});
