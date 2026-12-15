/**
 * productTypeResolver.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure, centralized domain resolver for `/p/[slug]` pages & metadata.
 * Eliminates duplicated product classification logic between `generateMetadata`
 * and `PublicProductRoute`.
 */

import { isPharmapolisPelletSlug } from '../../data/pharmapolisPelletsRegistry.js';
import { isKnownInjectableSlug } from '../../data/aestheticInjectablesEnrichment.js';

export function resolveProductDomain(product = {}, slug = '') {
  const slugLower = String(slug || '').toLowerCase().trim();
  const catLower = String(product.category || product.categoryId || '').toLowerCase();
  const typeLower = String(product.type || product.productType || product.primaryType || '').toLowerCase();
  const brandLower = String(product.brand || '').toLowerCase();
  const suppLower = String(product.supplierId || '').toLowerCase();
  const canonLower = String(product.canonicalKey || '').toLowerCase();
  const nameLower = String(product.name || '').toLowerCase();

  const isLabEquipment =
    typeLower === 'lab_equipment' ||
    catLower === 'equipment' ||
    catLower === 'lab_equipment' ||
    slugLower.startsWith('telstar-') ||
    suppLower.includes('telstar') ||
    brandLower.includes('telstar');

  const isPellet =
    !isLabEquipment &&
    (isPharmapolisPelletSlug(slugLower) ||
      catLower.includes('pellet') ||
      product.is_pellet === true ||
      product.isPellet === true ||
      String(product.subcategory || '').toLowerCase().includes('pellet'));

  const isNorma =
    !isLabEquipment &&
    !isPellet &&
    (brandLower.includes('norma') ||
      suppLower.includes('norma') ||
      canonLower.includes('norma') ||
      slugLower.includes('norma') ||
      slugLower === 'testosterone-enanthate-norma-250mg' ||
      slugLower === 'testosterone-enanthate');

  const isTeletest =
    !isLabEquipment &&
    (slugLower.startsWith('teletest-') ||
      suppLower.includes('teletest') ||
      canonLower.includes('teletest') ||
      nameLower.includes('teletest') ||
      brandLower.includes('teletest'));

  const isEterna =
    !isLabEquipment &&
    (slugLower.includes('eterna') ||
      suppLower.includes('eterna') ||
      canonLower.includes('eterna') ||
      nameLower.includes('eterna'));

  const isAesthetic =
    !isLabEquipment &&
    !isPellet &&
    !isNorma &&
    (catLower === 'aesthetic' ||
      catLower === 'aesthetic injectables' ||
      catLower === 'aesthetic injectable' ||
      catLower === 'aesthetic_injectable' ||
      catLower === 'dermal_filler' ||
      catLower === 'skin_booster' ||
      catLower === 'biostimulator' ||
      catLower === 'hybrid_biostimulator' ||
      catLower === 'polynucleotide' ||
      catLower === 'body_contouring' ||
      catLower === 'injectable' ||
      String(product.category_taxonomy || '').toLowerCase() === 'aesthetic injectables' ||
      typeLower === 'aesthetic_injectable' ||
      product.is_aesthetic === true ||
      product.is_aesthetic_injectable === true ||
      isKnownInjectableSlug(slugLower));

  const isCosmetics =
    !isLabEquipment &&
    !isAesthetic &&
    (catLower === 'cosmetic' ||
      catLower === 'cosmetics' ||
      catLower === 'topical' ||
      catLower === 'hair cosmetics' ||
      catLower === 'cosmeceutical' ||
      catLower === 'trichology_hair_care' ||
      catLower === 'nutricosmetics' ||
      product.is_cosmetic === true ||
      slugLower.startsWith('colway-') ||
      slugLower.startsWith('mcg-'));

  const isRawApi =
    !isLabEquipment &&
    !isPellet &&
    !isNorma &&
    !isTeletest &&
    !isEterna &&
    !isAesthetic &&
    !isCosmetics &&
    (typeLower === 'raw_api' ||
      typeLower === 'raw_material' ||
      typeLower === 'excipient' ||
      typeLower === 'compounding_material' ||
      catLower === 'raw_material' ||
      catLower === 'compounding_material' ||
      catLower === 'excipients' ||
      catLower === 'excipients & vehicles' ||
      catLower === 'raw_api' ||
      product.is_raw_api === true ||
      String(product.supplierItemId || '').toLowerCase().startsWith('fagron__') ||
      /fagron.*(?:api|compounding|inventory)/i.test(String(product.importBatch || '')) ||
      /compounding\s*base|compounding\s*vehicle|excipient|raw\s*material|bulk\s*api/i.test(
        `${product.subcategory || ''} ${product._previousCategory || ''} ${product.routeSuggestion || ''}`
      ) ||
      (Array.isArray(product.atlasGoalTags) &&
        product.atlasGoalTags.some((t) => /compounding\s*operations/i.test(String(t)))) ||
      (Array.isArray(product.variants) &&
        product.variants.length > 0 &&
        product.variants.every((v) => /custom\s*\/\s*magistral/i.test(String(v?.dosage || v?.dose || '')))));

  let domain = 'peptide';
  let typeSuffix = 'Clinical Monograph';
  let sectionLabel = 'Catalog';
  let sectionUrl = '/catalog';

  if (isLabEquipment) {
    domain = 'lab_equipment';
    typeSuffix = 'Telstar Laboratory & GMP Freeze Dryers (2027)';
    sectionLabel = 'Telstar Lyophilizers';
    sectionUrl = '/collection/telstar-lyophilizers';
  } else if (isPellet) {
    domain = 'pellet';
    typeSuffix = 'EU GMP Subcutaneous Pellets';
    sectionLabel = 'Hormone Pellets';
    sectionUrl = '/pricing/pellets';
  } else if (isNorma) {
    domain = 'norma';
    typeSuffix = 'EU GMP Human Pharmaceuticals & TRT';
    sectionLabel = 'Human Pharmaceuticals & TRT';
    sectionUrl = '/catalog';
  } else if (isTeletest) {
    domain = 'teletest';
    typeSuffix = 'Clinical Genomics & Diagnostics';
    sectionLabel = 'TeleTest Analytika®';
    sectionUrl = '/collection/teletest';
  } else if (isEterna) {
    domain = 'eterna';
    typeSuffix = 'Precision Genomics & Epigenetics';
    sectionLabel = 'Genomics & Longevity';
    sectionUrl = '/c/CAT-MU9L9GBN';
  } else if (isCosmetics) {
    domain = 'cosmetics';
    typeSuffix = 'Premium Cosmetic Care';
    sectionLabel = brandLower.includes('mcg') ? 'MCG Trichology' : 'Cosmetics';
    sectionUrl = brandLower.includes('mcg') ? '/collection/mcg' : '/collection/colway';
  } else if (isAesthetic) {
    domain = 'aesthetic';
    typeSuffix = 'Clinical Aesthetics Monograph';
    sectionLabel = 'Aesthetics';
    sectionUrl = '/catalog';
  } else if (isRawApi) {
    domain = 'raw_api';
    typeSuffix = 'Compounding API';
    sectionLabel = 'Compounding APIs';
    sectionUrl = '/catalog';
  }

  return {
    domain,
    typeSuffix,
    sectionLabel,
    sectionUrl,
    isLabEquipment,
    isPellet,
    isNorma,
    isTeletest,
    isEterna,
    isAesthetic,
    isCosmetics,
    isRawApi,
  };
}

/**
 * Resolves the pre-filtered `/pricing/*` destination URL for a `/p/[slug]` product.
 * Returns `null` when the product is raw bulk API (no public standard tariff).
 */
export function resolveProductPricingUrl(product = {}, options = {}) {
  const slug = String(options.slug || product?.slug || '').toLowerCase().trim();
  const domainInfo = resolveProductDomain(product, slug);

  if (domainInfo.isRawApi) return null;

  const presentation = String(options.presentation || product?.format || '').toLowerCase();
  const catLower = String(product?.category || product?.categoryId || '').toLowerCase();
  const nameLower = String(product?.canonicalName || product?.name || '').toLowerCase();

  let basePath = '/pricing/peptides';
  if (domainInfo.isLabEquipment) {
    basePath = '/pricing/telstar-freeze-dryers';
  } else if (domainInfo.isPellet) {
    basePath = '/pricing/pellets';
  } else if (domainInfo.isAesthetic) {
    basePath = '/pricing/fillers';
  } else if (domainInfo.isCosmetics) {
    basePath = '/pricing/colway';
  } else if (
    slug.includes('bloodo') ||
    catLower.includes('bloodo') ||
    nameLower.includes('bloodo')
  ) {
    basePath = '/pricing/bloodo';
  } else if (
    domainInfo.isTeletest ||
    domainInfo.isEterna ||
    catLower.includes('genomic') ||
    catLower.includes('dna') ||
    slug.includes('24genetics') ||
    slug.includes('trichotest') ||
    slug.includes('telotest') ||
    slug.includes('nutrigen') ||
    slug.includes('acnetest')
  ) {
    basePath = '/pricing/24genetics';
  } else if (presentation.includes('pen')) {
    basePath = '/pricing/dnlab-pens';
  }

  const rawTitle = String(product?.canonicalName || product?.name || slug || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const params = new URLSearchParams();
  if (rawTitle) params.set('q', rawTitle);
  if (options.dose) params.set('dose', String(options.dose).trim());
  if (options.currency) params.set('currency', String(options.currency).toUpperCase().trim());
  if (String(options.lang || '').toLowerCase() === 'es') params.set('lang', 'es');

  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}
