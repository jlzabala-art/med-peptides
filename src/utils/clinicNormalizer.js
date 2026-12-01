/**
 * Canonical Clinic Normalizer (Single Source of Truth)
 * ─────────────────────────────────────────────────────────────────────────────
 * Prevents clinic name drift, duplicates in ClinicPicker, and legacy aliases
 * such as "Nova Plastic Surgery Clinic" or "NOVA Clinic · Dubai Healthcare City, Dubai, UAE"
 * from ever appearing on labels, dropdowns, AI extractions, or Firestore documents.
 */

export const CANONICAL_NOVA_CLINIC_ID = 'the-nova-clinic';
export const CANONICAL_NOVA_CLINIC_NAME = 'The Nova Clinic';
export const CANONICAL_NOVA_CITY = 'Dubai';
export const CANONICAL_NOVA_COUNTRY = 'United Arab Emirates';

const NOVA_VARIANT_RE =
  /(?:^|[\s/·\-_(])(?:the\s+)?nova(?:\s*(?:clinic|plastic\s*surgery|aesthetics(?:\s*&\s*wellness)?|day\s*surgery|by\s*aesthetics|dubai)|[_-]clinic)\b/i;

const NOVA_EXACT_SLUGS = new Set([
  'nova',
  'nova clinic',
  'the nova clinic',
  'the nova clinic dubai',
  'nova clinic dubai',
  'nova_clinic',
  'the-nova-clinic',
  'nova-clinic',
  'nova plastic surgery',
  'nova plastic surgery clinic',
  'nova aesthetics',
  'nova aesthetics & wellness',
]);

/**
 * Returns true if the given clinic name or ID is any variant/alias of The Nova Clinic.
 * Explicitly excludes unrelated brands such as Novomed.
 *
 * @param {string} raw
 * @returns {boolean}
 */
export function isNovaClinicVariant(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return false;
  const low = s.toLowerCase();
  if (low.includes('novomed')) return false;
  if (NOVA_EXACT_SLUGS.has(low)) return true;
  return NOVA_VARIANT_RE.test(s);
}

/**
 * Normalizes any clinic display name into its canonical form.
 * Any Nova Clinic / Nova Plastic Surgery / Nova Aesthetics / Nova Dubai Healthcare City variant
 * collapses deterministically to "The Nova Clinic".
 *
 * @param {string} rawName
 * @returns {string}
 */
export function normalizeClinicName(rawName = '') {
  const s = String(rawName || '').trim();
  if (!s) return '';
  if (isNovaClinicVariant(s)) {
    return CANONICAL_NOVA_CLINIC_NAME;
  }
  return s;
}

/**
 * Normalizes a clinic tuple ({ clinicId, clinicName, clinic }).
 * Preserves empty values if the clinic was intentionally omitted on a label.
 *
 * @param {{ clinicId?: string|null, clinicName?: string|null, clinic?: string|null }} input
 * @returns {{ clinicId: string, clinicName: string, clinic: string, isNova: boolean }}
 */
export function normalizeClinicTuple(input = {}) {
  const rawId = String(input.clinicId || '').trim();
  const rawName = String(input.clinicName || input.clinic || '').trim();

  if (isNovaClinicVariant(rawName) || isNovaClinicVariant(rawId)) {
    return {
      clinicId: CANONICAL_NOVA_CLINIC_ID,
      clinicName: CANONICAL_NOVA_CLINIC_NAME,
      clinic: CANONICAL_NOVA_CLINIC_NAME,
      isNova: true,
    };
  }

  return {
    clinicId: rawId,
    clinicName: rawName,
    clinic: rawName,
    isNova: false,
  };
}

/**
 * Sanitizes free-form text (e.g. labelMarkdown or doctor attribution strings)
 * so legacy "Nova Plastic Surgery Clinic" strings cannot leak through.
 *
 * @param {string} text
 * @returns {string}
 */
export function sanitizeNovaClinicText(text = '') {
  if (!text || typeof text !== 'string') return text;
  return text
    .replace(/NOVA\s+Aesthetics\s*&\s*Wellness\s*\/\s*NOVA\s+PLASTIC\s+SURGERY\s+CLINIC/gi, CANONICAL_NOVA_CLINIC_NAME)
    .replace(/NOVA\s+Clinic\s*\/\s*NOVA\s+Plastic\s+Surgery\s+Clinic/gi, CANONICAL_NOVA_CLINIC_NAME)
    .replace(/NOVA\s+Plastic\s+Surgery\s+Clinic(?:\s*[,·\-–]\s*Dubai(?:\s*,\s*UAE)?)?/gi, CANONICAL_NOVA_CLINIC_NAME)
    .replace(/NOVA\s+Clinic\s*[·\-–]\s*Dubai\s+Healthcare\s+City(?:,\s*Dubai(?:,\s*UAE)?)?/gi, CANONICAL_NOVA_CLINIC_NAME)
    .replace(/NOVA\s+Clinic\s+Day\s+Surgery\s+Center(?:,\s*Dubai)?/gi, CANONICAL_NOVA_CLINIC_NAME)
    .replace(/NOVA\s+Aesthetics\s*&\s*Wellness/gi, CANONICAL_NOVA_CLINIC_NAME);
}
