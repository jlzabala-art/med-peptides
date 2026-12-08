#!/usr/bin/env node
/**
 * scripts/normalizeCanonicalCatalog.mjs
 *
 * Idempotent Firestore normalization & legacy cleanup for `products`:
 * - Consolidates scattered pricing fields (`price`, `masterPrice`, `wholesalePrice`,
 *   `clinicPrice`, `trade_price`, `unitPrice`, `basePrice`, `canonical_price_usd`,
 *   `variants[0].*`) into canonical `pricing: { masterPrice, mediluxePrice, wholesalePrice, clinicPrice, currency }`.
 * - Normalizes `brand` (canonical Title/Mixed Case) and `brandKey` (lowercase).
 * - Cleans up redundant legacy root pricing fields in `--apply` mode.
 *
 * Usage:
 *   node scripts/normalizeCanonicalCatalog.mjs --dry-run   (default)
 *   node scripts/normalizeCanonicalCatalog.mjs --apply
 */

import { FieldPath, FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '../src/lib/firebaseAdmin.js';

const SUPPORTED_CURRENCIES = new Set(['USD', 'EUR', 'AED', 'QAR']);
const LEGACY_ROOT_PRICING_FIELDS = [
  'trade_price',
  'unitPrice',
  'basePrice',
  'canonical_price_usd',
  'masterPrice',
  'mediluxePrice',
  'wholesalePrice',
  'clinicPrice',
];

function round2(n) {
  return Math.round(Number(n) * 100) / 100;
}

function num(val) {
  const n = Number(val);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function normalizeBrand(raw) {
  if (typeof raw !== 'string') return { brand: null, brandKey: null };
  const trimmed = raw.trim();
  if (!trimmed) return { brand: null, brandKey: null };
  const isAllLowerOrUpper = trimmed === trimmed.toLowerCase() || trimmed === trimmed.toUpperCase();
  const brand = isAllLowerOrUpper
    ? trimmed.replace(/\b\w/g, (c) => c.toUpperCase())
    : trimmed;
  return { brand, brandKey: brand.toLowerCase() };
}

function resolveCanonicalPricing(data = {}) {
  const firstVariant = Array.isArray(data.variants) && data.variants.length > 0 ? data.variants[0] : null;

  const masterPrice =
    num(data.pricing?.masterPrice) ||
    num(data.masterPrice) ||
    num(data.costPrice) ||
    num(firstVariant?.pricing?.masterPrice) ||
    num(firstVariant?.masterPrice) ||
    0;

  const basePrice =
    num(data.price) ||
    num(data.canonical_price_usd) ||
    num(data.unitPrice) ||
    num(data.basePrice) ||
    num(firstVariant?.price) ||
    0;

  const mediluxePrice =
    num(data.pricing?.mediluxePrice) ||
    num(data.mediluxePrice) ||
    (masterPrice > 0 ? round2(masterPrice * 1.15) : 0);

  const wholesalePrice =
    num(data.pricing?.wholesalePrice) ||
    num(data.wholesalePrice) ||
    num(data.trade_price) ||
    num(firstVariant?.pricing?.wholesalePrice) ||
    num(firstVariant?.wholesalePrice) ||
    (masterPrice > 0 ? round2(masterPrice * 1.3225) : 0) ||
    (basePrice > 0 ? round2(basePrice * 0.7) : 0);

  const clinicPrice =
    num(data.pricing?.clinicPrice) ||
    num(data.clinicPrice) ||
    num(firstVariant?.pricing?.clinicPrice) ||
    num(firstVariant?.clinicPrice) ||
    (masterPrice > 0 ? round2(masterPrice * 1.45) : 0) ||
    (basePrice > 0 ? round2(basePrice * 0.8) : 0);

  const rawCur = String(data.pricing?.currency || data.currency || 'USD').trim().toUpperCase();
  const currency = SUPPORTED_CURRENCIES.has(rawCur) ? rawCur : 'USD';

  return {
    masterPrice: round2(masterPrice),
    mediluxePrice: round2(mediluxePrice),
    wholesalePrice: round2(wholesalePrice),
    clinicPrice: round2(clinicPrice),
    currency,
  };
}

function pricingDiffers(existing = {}, next = {}) {
  return (
    round2(existing?.masterPrice || 0) !== next.masterPrice ||
    round2(existing?.mediluxePrice || 0) !== next.mediluxePrice ||
    round2(existing?.wholesalePrice || 0) !== next.wholesalePrice ||
    round2(existing?.clinicPrice || 0) !== next.clinicPrice ||
    String(existing?.currency || '').toUpperCase() !== next.currency
  );
}

async function main() {
  const apply = process.argv.includes('--apply');
  const dryRun = !apply;
  console.log(`\n🔍 [normalizeCanonicalCatalog] Mode: ${dryRun ? 'DRY-RUN (read-only)' : 'APPLY (writing to Firestore)'}\n`);

  const stats = {
    totalScanned: 0,
    activeOrPublished: 0,
    draftOrArchived: 0,
    needsPricingUpdate: 0,
    needsBrandUpdate: 0,
    hasLegacyRootFields: 0,
    totalDocsToUpdate: 0,
    zeroPriceTotal: 0,
    zeroPriceActive: 0,
    zeroPriceBySchedule: {},
  };

  const zeroPriceActiveSamples = [];
  const updateSamples = [];

  const BATCH_LIMIT = 250;
  let lastDoc = null;
  let writeBatch = apply ? adminDb.batch() : null;
  let batchOps = 0;

  while (true) {
    let q = adminDb
      .collection('products')
      .orderBy(FieldPath.documentId())
      .limit(BATCH_LIMIT);
    if (lastDoc) q = q.startAfter(lastDoc);

    const snap = await q.get();
    if (snap.empty) break;

    for (const doc of snap.docs) {
      stats.totalScanned += 1;
      const data = doc.data() || {};
      const status = String(data.status || 'active').toLowerCase();
      const isInactive = ['draft', 'archived', 'disabled'].includes(status);
      if (isInactive) stats.draftOrArchived += 1;
      else stats.activeOrPublished += 1;

      const canonicalPricing = resolveCanonicalPricing(data);
      const needsPricing = !data.pricing || pricingDiffers(data.pricing, canonicalPricing);

      const { brand, brandKey } = normalizeBrand(data.brand);
      const needsBrand =
        (brand !== null && data.brand !== brand) ||
        (brandKey !== null && data.brandKey !== brandKey);

      const legacyFieldsPresent = LEGACY_ROOT_PRICING_FIELDS.filter(
        (k) => data[k] !== undefined
      );
      const hasLegacy = legacyFieldsPresent.length > 0;

      if (needsPricing) stats.needsPricingUpdate += 1;
      if (needsBrand) stats.needsBrandUpdate += 1;
      if (hasLegacy) stats.hasLegacyRootFields += 1;

      const isZeroPrice =
        canonicalPricing.wholesalePrice === 0 &&
        canonicalPricing.clinicPrice === 0 &&
        canonicalPricing.masterPrice === 0 &&
        num(data.price) === 0;

      if (isZeroPrice) {
        stats.zeroPriceTotal += 1;
        if (!isInactive) {
          stats.zeroPriceActive += 1;
          const schedules = Array.isArray(data.priceScheduleIds) && data.priceScheduleIds.length > 0
            ? data.priceScheduleIds
            : [String(data.categoryId || data.category || 'uncategorized')];
          for (const s of schedules) {
            stats.zeroPriceBySchedule[s] = (stats.zeroPriceBySchedule[s] || 0) + 1;
          }
          if (zeroPriceActiveSamples.length < 20) {
            zeroPriceActiveSamples.push({
              id: doc.id,
              name: data.canonicalName || data.name || doc.id,
              brand: brand || data.brand || null,
              schedules,
              status,
            });
          }
        }
      }

      if (needsPricing || needsBrand || hasLegacy) {
        stats.totalDocsToUpdate += 1;
        if (updateSamples.length < 12) {
          updateSamples.push({
            id: doc.id,
            name: data.canonicalName || data.name || doc.id,
            needsPricing,
            beforePricing: data.pricing || null,
            afterPricing: canonicalPricing,
            needsBrand,
            beforeBrand: data.brand ?? null,
            afterBrand: brand,
            legacyFieldsPresent,
          });
        }

        if (apply) {
          const patch = {};
          if (needsPricing) {
            patch.pricing = {
              ...(data.pricing && typeof data.pricing === 'object' ? data.pricing : {}),
              ...canonicalPricing,
            };
          }
          if (needsBrand && brand !== null) {
            patch.brand = brand;
            patch.brandKey = brandKey;
          }
          for (const legacyKey of legacyFieldsPresent) {
            patch[legacyKey] = FieldValue.delete();
          }
          patch.canonicalNormalizedAt = new Date().toISOString();

          writeBatch.update(doc.ref, patch);
          batchOps += 1;
          if (batchOps >= 400) {
            await writeBatch.commit();
            writeBatch = adminDb.batch();
            batchOps = 0;
          }
        }
      }
    }

    lastDoc = snap.docs[snap.docs.length - 1];
    if (snap.docs.length < BATCH_LIMIT) break;
  }

  if (apply && batchOps > 0) {
    await writeBatch.commit();
  }

  console.log('📊 === SUMMARY REPORT ===');
  console.log(JSON.stringify(stats, null, 2));

  console.log('\n📝 === SAMPLE NORMALIZATION DIFFS (up to 12) ===');
  console.log(JSON.stringify(updateSamples, null, 2));

  console.log('\n⚠️ === ACTIVE/PUBLISHED PRODUCTS WITH ZERO PRICE (up to 20) ===');
  console.log(JSON.stringify(zeroPriceActiveSamples, null, 2));

  console.log(
    dryRun
      ? '\n✅ Dry-run complete. Zero documents were modified in Firestore.'
      : `\n✅ Apply complete. ${stats.totalDocsToUpdate} documents updated in Firestore.`
  );
}

main().catch((err) => {
  console.error('❌ Error running normalizeCanonicalCatalog:', err);
  process.exit(1);
});
