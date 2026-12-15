/**
 * canonicalVariantResolver.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for selecting the default variant and canonical dosage
 * of a product across label generators, monographs, and public pages.
 */

function extractDoseTokens(str) {
  const matches = String(str || '')
    .toLowerCase()
    .match(/\d+(?:\.\d+)?\s*(?:mg|mcg|µg|ug|iu|g|ml)\b/gi);
  if (!matches) return [];
  return matches.map((m) => m.replace(/\s+/g, '').replace('µg', 'mcg'));
}

function dosesShareSameTokens(a, b) {
  const ta = extractDoseTokens(a);
  const tb = extractDoseTokens(b);
  if (ta.length === 0 || tb.length === 0) return false;
  // Compare base tokens (ignore trailing parenthetical "95 mg Total / Vial" if tb is a prefix of ta or vice versa)
  const minLen = Math.min(ta.length, tb.length);
  if (ta.length === tb.length) {
    return ta.every((t, idx) => t === tb[idx]);
  }
  return ta.slice(0, minLen).every((t, idx) => t === tb[idx]);
}

function matchesFormat(variant, formatParam) {
  if (!formatParam || formatParam === 'all') return true;
  const f = String(variant?.presentation || variant?.presentationName || variant?.format || '')
    .toLowerCase()
    .replace(/[-_\s]+/g, '');
  const reqF = String(formatParam).toLowerCase().replace(/[-_\s]+/g, '');
  return f.includes(reqF) || reqF.includes(f);
}

function isBulkVariant(variant) {
  const text = `${variant?.id || ''} ${variant?.dosage || ''} ${variant?.dose || ''} ${variant?.presentation || ''}`;
  return /bulk\s*api|-bulk-/i.test(text);
}

/**
 * Resolves the canonical default variant for a product using strict priority:
 *  1. Direct variantId match
 *  2. Explicit supplier/dose/format filter match
 *  3. Explicit isPreferred === true (respecting formatParam if given)
 *  4. Published non-bulk variant whose dosage matches product.dosage
 *  5. Any published non-bulk variant
 *  6. Non-legacy active variant whose dosage matches product.dosage
 *  7. First variant matching formatParam, else variants[0] || {}
 */
export function resolveCanonicalDefaultVariant(
  product = {},
  { variantParam = null, suppParam = null, doseParam = null, formatParam = null } = {}
) {
  const variants = Array.isArray(product?.variants) ? product.variants : [];
  if (variants.length === 0) return {};

  // 1. Direct variant match by ID
  if (variantParam) {
    const cleanVar = String(variantParam).toLowerCase().trim();
    const direct = variants.find((v) => {
      const vid = String(v?.id || '').toLowerCase();
      return vid === cleanVar || vid.includes(cleanVar);
    });
    if (direct) return direct;
  }

  // 2. Match by supplier + dose + format
  if (suppParam || doseParam || formatParam) {
    const filtered = variants.find((v) => {
      let matchSupp = true;
      if (suppParam && suppParam !== 'all') {
        const s = String(v.supplierId || v.supplierName || v.supplier || '')
          .toLowerCase()
          .replace(/[-_\s]+/g, '');
        const reqS = String(suppParam)
          .toLowerCase()
          .replace(/^supplier[-_]/, '')
          .replace(/[-_\s]+/g, '');
        matchSupp = s.includes(reqS) || reqS.includes(s);
      }
      let matchDose = true;
      if (doseParam && doseParam !== 'all') {
        const d = String(v.dosage || v.dose || '').toLowerCase().replace(/[-_\s]+/g, '');
        const reqD = String(doseParam).toLowerCase().replace(/[-_\s]+/g, '');
        matchDose = d === reqD || d.includes(reqD) || reqD.includes(d);
      }
      return matchSupp && matchDose && matchesFormat(v, formatParam);
    });
    if (filtered) return filtered;
  }

  // 3. Explicit preferred variant
  const preferred = variants.find((v) => v?.isPreferred === true && matchesFormat(v, formatParam));
  if (preferred) return preferred;

  const topDose = product?.dosage || product?.dose || '';

  // 4. Published non-bulk variant matching product.dosage
  const publishedMatching = variants.find(
    (v) =>
      v?.status === 'published' &&
      !isBulkVariant(v) &&
      matchesFormat(v, formatParam) &&
      dosesShareSameTokens(v.dosage || v.dose, topDose)
  );
  if (publishedMatching) return publishedMatching;

  // 5. Any published non-bulk variant
  const anyPublished = variants.find(
    (v) => v?.status === 'published' && !isBulkVariant(v) && matchesFormat(v, formatParam)
  );
  if (anyPublished) return anyPublished;

  // 6. Non-legacy variant matching product.dosage
  const nonLegacyMatching = variants.find(
    (v) =>
      !/^bioniq_/i.test(String(v?.id || '')) &&
      !isBulkVariant(v) &&
      matchesFormat(v, formatParam) &&
      dosesShareSameTokens(v.dosage || v.dose, topDose)
  );
  if (nonLegacyMatching) return nonLegacyMatching;

  // 7. Format fallback or first variant
  if (formatParam && formatParam !== 'all') {
    const byFormat = variants.find((v) => matchesFormat(v, formatParam));
    if (byFormat) return byFormat;
  }

  return variants.find((v) => v?.isPreferred) || variants[0] || {};
}

/**
 * Resolves the clean, consistent dosage display string for a variant.
 * When a blend variant stores only numbers (e.g. "10 mg + 10 mg + 75 mg") and
 * product.dosage has named actives with matching numeric tokens
 * (e.g. "BPC-157 10 mg + TB-500 10 mg + GHK-Cu 75 mg (95 mg Total / Vial)"),
 * returns the named actives without the trailing parenthetical total.
 */
export function resolveCanonicalVariantDosage(variant = {}, product = {}) {
  const rawVariantDose = String(variant?.dosage || variant?.dose || '').trim();
  const rawProductDose = String(product?.dosage || product?.dose || '').trim();

  if (!rawVariantDose) {
    return rawProductDose.replace(/\s*\([^)]*total[^)]*\)\s*$/i, '').trim() || '10 mg';
  }

  const hasActiveNames = /[a-z]{2,}\s*\d/i.test(rawVariantDose.replace(/\b(?:mg|mcg|iu|ml|g)\b/gi, ''));
  if (!hasActiveNames && rawProductDose && dosesShareSameTokens(rawVariantDose, rawProductDose)) {
    const cleanedProductDose = rawProductDose.replace(/\s*\([^)]*total[^)]*\)\s*$/i, '').trim();
    if (cleanedProductDose) return cleanedProductDose;
  }

  return rawVariantDose;
}
