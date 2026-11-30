/**
 * Single Source of Truth for pharmacy label storage presets, dosage-form defaults,
 * and legacy storage string normalization across UI, API routes, and Firestore.
 */

export const CANONICAL_STORAGE = {
  REFRIGERATED: 'Keep refrigerated (2°C-8°C). Do not freeze.',
  AMBIENT: 'Store in a cool, dry place (15°C-25°C).',
  PROTECT_LIGHT: 'Protect from direct light and moisture (below 25°C).',
  FROZEN: 'Store frozen (-20°C). Protect from light.',
};

const CANONICAL_STORAGE_VALUES = new Set(Object.values(CANONICAL_STORAGE));

/**
 * Returns the 4 canonical storage preset options for the Label Studio editor.
 */
export function getStoragePresets({ isEs = false, isAmbient = true } = {}) {
  return [
    {
      icon: '❄️',
      label: isEs ? '2–8°C Refrigerado' : '2–8°C Refrigerated',
      val: CANONICAL_STORAGE.REFRIGERATED,
      isDefault: !isAmbient,
    },
    {
      icon: '🌡️',
      label: isEs ? '15–25°C Ambiente' : '15–25°C Ambient',
      val: CANONICAL_STORAGE.AMBIENT,
      isDefault: isAmbient,
    },
    {
      icon: '☀️',
      label: isEs ? 'Proteger de Luz' : 'Protect from Light',
      val: CANONICAL_STORAGE.PROTECT_LIGHT,
      isDefault: false,
    },
    {
      icon: '🧊',
      label: isEs ? '-20°C Congelado' : '-20°C Frozen',
      val: CANONICAL_STORAGE.FROZEN,
      isDefault: false,
    },
  ];
}

/**
 * Determines whether a compounding formulation should default to ambient storage.
 */
export function isAmbientDosageForm(hint = '') {
  const text = String(hint || '').toLowerCase();
  const isInjectableOrColdChain =
    /\b(pen|prefilled\s+pen|vial|inject|subcut|lyophil|retatrutide|tirzepatide|semaglutide|glutathione|bpc-?157|tb-?500|mots-?c|ghk-?cu|epitalon|cjc-?1295|ipamorelin)\b/i.test(
      text
    );
  const isExplicitTopicalOrOral =
    /\b(pellet|pellets|capsule|capsules|caps|tablet|tablets|tabs|cream|gel|topical|serum|solution|lotion|foam|oil|ointment|pomade|shampoo|trichosol|trichooil|pentravan|espumil|nourivan|spray|compounding|magistral)\b/i.test(
      text
    );

  if (isInjectableOrColdChain && !isExplicitTopicalOrOral) {
    return false;
  }
  return isExplicitTopicalOrOral;
}

/**
 * Returns the canonical default storage instruction for a label item.
 */
export function getDefaultStorageForLabel(item = {}) {
  const hint = [
    item?.productTitle,
    item?.productName,
    item?.dosageForm,
    item?.dispensingForm,
    item?.vehicle,
    item?.dose,
  ]
    .filter(Boolean)
    .join(' ');

  return isAmbientDosageForm(hint)
    ? CANONICAL_STORAGE.AMBIENT
    : CANONICAL_STORAGE.REFRIGERATED;
}

/**
 * Normalizes legacy room-temperature or generic refrigerated storage strings
 * to the 4 canonical presets while preserving genuinely custom clinical notes.
 */
export function normalizeStorageCondition(raw, fallback = null) {
  const safeFallback =
    typeof fallback === 'string' && fallback.trim()
      ? fallback.trim()
      : CANONICAL_STORAGE.AMBIENT;

  if (raw === null || raw === undefined) {
    return safeFallback;
  }

  const trimmed = String(raw)
    .replace(/[\u00A0\u2000-\u200B\u202F\u205F\u3000]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!trimmed) {
    return safeFallback;
  }

  // Preserve genuinely custom clinical directives (e.g. multi-pen or shake notes)
  if (/open\s+one\s+pen|shake\s+(?:well|gently)|after\s+reconstitution/i.test(trimmed)) {
    return trimmed;
  }

  if (
    /^store at room temperature.*(?:direct\s+light|sunlight)\.?$/i.test(trimmed) ||
    /^protect from (?:direct )?light and moisture.*25\s*°?\s*c\)\.?$/i.test(trimmed)
  ) {
    return CANONICAL_STORAGE.PROTECT_LIGHT;
  }

  if (
    /^store at room temperature(?:\s*\(15\s*°?\s*c\s*[-–—]\s*25\s*°?\s*c\))?\.?$/i.test(trimmed) ||
    /^store in a cool,?\s*dry place(?:\s*\(15\s*°?\s*c\s*[-–—]\s*25\s*°?\s*c\))?\.?$/i.test(trimmed)
  ) {
    return CANONICAL_STORAGE.AMBIENT;
  }

  if (
    /^keep refrigerated\s*\(2\s*°?\s*c\s*[-–—]\s*8\s*°?\s*c\)\.?\s*do not freeze\.?$/i.test(trimmed) ||
    /^store refrigerated at 2\s*°?\s*c\s*[-–—]\s*8\s*°?\s*c(?:\s*\(36\s*°?\s*f\s*[-–—]\s*46\s*°?\s*f\))?\.?\s*(?:protect from light\.?\s*)?(?:do not freeze\.?)?$/i.test(
      trimmed
    ) ||
    /^refrigerate at 2\s*°?\s*c\s*[-–—]\s*8\s*°?\s*c\.?\s*(?:protect from light\.?)?(?:\s*do not freeze\.?)?$/i.test(
      trimmed
    )
  ) {
    return CANONICAL_STORAGE.REFRIGERATED;
  }

  if (/^store frozen\s*\(-20\s*°?\s*c\).*$/i.test(trimmed)) {
    return CANONICAL_STORAGE.FROZEN;
  }

  return trimmed;
}

/**
 * Checks whether a storage string is one of the 4 canonical presets.
 */
export function isCanonicalStoragePreset(val) {
  return typeof val === 'string' && CANONICAL_STORAGE_VALUES.has(val);
}
