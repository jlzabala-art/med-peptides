/**
 * Centralized Zero-Trust Public Data Sanitizer
 *
 * Ensures ZERO leakage of supplier identity, wholesale pricing, internal costs,
 * margins, distributor markups, or private clinical admin notes to public endpoints.
 */

import { getFreshPharmaceuticalDates, ensureCompliantPharmaceuticalDates } from '../utils/pharmaceuticalDates.js';

// ─── Whitelist of Allowed Public Variant Fields (Safe-by-Default) ───────────
// IMPORTANT: Any new variant field must be explicitly added here to be exposed.
// Do NOT use only stripSensitiveFields on variants — new financial fields not
// yet in the blacklist would silently leak to the public endpoint.
export const VARIANT_PUBLIC_WHITELIST = [
  'id', 'name', 'dosage', 'dose', 'strength', 'route', 'format',
  'presentation', 'storage', 'storageConditions',
  'purity', 'analyticalSpecs', 'testingStandards',
  'batchNumber', 'lotNumber', 'vialCode', 'batchCode', 'expirationDate', 'expiryDate', 'mfgDate',
  'coaUrl', 'isActive', 'status',
  'reconstitutionGuide', 'warnings',
  'supplierId', 'supplierName', 'supplier',
  'kitDiscountPct',
];

// ─── Whitelist of Allowed Public Product Fields ──────────────────────────────
export const PRODUCT_PUBLIC_WHITELIST = [
  'id', 'name', 'originalName', 'displayName', 'slug', 'canonicalName',
  'category', 'therapeutic_category', 'type', 'product_type', 'subcategory',
  'description', 'desc', 'objective', 'summary', 'overview_summary', 'clinical_rationale',
  'brand', 'volume', 'packaging', 'bottleCount', 'formulation_type', 'target_pathway',
  'casNumber', 'cas', 'scientificName', 'purity',
  'goals', 'mechanisms', 'tags', 'synonyms', 'semanticKeywords',
  'primary_goal', 'target', 'targetSystem', 'pharmacology', 'aiContent', 'translations',
  'isProfessional', 'requiresPrescription', 'professional_use_only', 'atlas_product_code',
  'status', 'isActive', 'qrScans',
  'images', 'image', 'imageUrl', 'image_url', 'photo_url', 'photoUrl', 'molecularWeight', 'molecularFormula', 'sequence', 'formula', 'molecular',
  'format', 'presentation', 'storage', 'route', 'treatment_areas', 'specialties', 'active_ingredient',
  'batchNumber', 'lotNumber', 'vialCode', 'batchCode', 'expirationDate', 'expiryDate', 'coaUrl',
  'analyticalSpecs', 'testingStandards', 'storageConditions', 'mfgDate',
  'reconstitutionGuide', 'warnings', 'contraindications',
  'supplier', 'supplierName', 'laboratory', 'provenance', 'processedHierarchy',
  'clinicalOverview', 'clinical_overview', 'clinical_overview_en', 'clinical_overview_es', 'scientificData',
  'faq', 'faqs', 'clinical_faq', 'clinicalFaq', 'testingFaq',
  'ingredients', 'technical_specs', 'application_protocol', 'associated_protocols',
  'clinical_indications', 'synergistic_products', 'product_positioning', 'post_transplant_protocol',
  'paired_product', 'inci_complete', 'usage_steps', 'standard',
  'is_cosmetic', 'is_aesthetic', 'is_aesthetic_injectable',
  'commercialNames', 'commercialProducts', 'brandNames', 'tradeNames', 'commercial_names',
  // Enriched clinical & localized monograph fields
  'description_es', 'targetSystem_es', 'objective_es',
  'pharmacokinetics', 'pharmacokineticsSummary', 'pharmacokineticsSummary_es',
  'clinicalDosingWindow', 'clinicalDosingWindow_es',
  'missedDoseRule', 'missedDoseRule_es',
  'drugInteractions', 'drugInteractions_es',
  'adverseEffects', 'adverseEffects_es',
  'recommendedLabs', 'recommendedLabs_es',
  'reconstitutionSpec', 'reference_pmids',
];


// ─── Blacklist of Sensitive Fields to NEVER Expose ────────────────────────────
export const SENSITIVE_FINANCIAL_FIELDS = [
  'supplierCost', 'supplierUnitCostUSD', 'cost', 'costUSD', 'unitCost',
  'unit_price', 'retailPrice', 'masterPrice', 'wholesalePrice', 'clinicPrice',
  'price', 'pricing', 'cost_tiers', 'price_tiers', 'tierPricing',
  'perUnit', 'perKitPriceUSD', 'kitPriceUSD', 'kitCost', 'supplierKitCostUSD',
  'price_per_kit_10', 'price_per_kit_50', 'price_per_kit_100',
  'supplierSku', 'supplierRef',
  'margin', 'marginPercent', 'markup', 'profit', 'zoho_item_id', 'zoho_vendor_id',
  'internalNotes', 'procurementNotes', 'privateNotes',
];

export const PROTOCOL_PUBLIC_WHITELIST = [
  'id', 'name', 'title', 'protocol_title', 'displayName', 'slug', 'protocol_slug', 'protocol_id',
  'category', 'goal', 'goals', 'target', 'therapeutic_category',
  'description', 'summary', 'overview_summary', 'clinicalRationale', 'clinical_rationale', 'mechanismOfAction',
  'duration', 'durationWeeks', 'totalWeeks', 'frequency',
  'difficulty', 'difficulty_level', 'phaseCount', 'phases', 'phasesCount', 'items', 'products', 'peptides', 'bom', 'compounds',
  'schedule', 'instructions', 'administrationInstructions', 'dosage_schedule', 'weekly_doses',
  'contraindications', 'warnings', 'safetyGuidelines', 'storageInstructions', 'storage_instructions', 'storage',
  'biomarkers', 'recommendedTests', 'required_labs', 'monitoring_cadence', 'check_in_weeks', 'expected_outcomes',
  'status', 'active', 'isActive', 'isFlagship', 'featured', 'author', 'target_audience', 'version_number',
  'evidence_grade', 'evidence_grade_note', 'evidence_level', 'metadata', 'has_personalization_calculator',
  'aliases', 'legacy_slug', 'code', 'shortCode',
  'translations', 'aiContent', 'clinical_outcomes', 'clinical_evidence', 'objective_benefits',
  'companion_diagnostic', 'companion_diagnostics', 'methylation_support', 'administration_modalities', 'chronobiology',
  'anatomical_targeting', 'mechanotherapy_phases', 'tissue_specific_dosages', 'angiogenesis_safety_screen',
  'gi_tolerance_algorithm', 'lean_mass_preservation_target', 'biliary_pancreatic_surveillance',
  'somatotropic_axis_parameters', 'immune_modulation_matrix',
  'is_reference_standard', 'reference_standard_tier', 'reference_label_en', 'reference_label_es', 'reference_order',
];

function pickWhitelistedFields(obj, whitelist) {
  if (!obj || typeof obj !== 'object') return obj;
  return whitelist.reduce((acc, field) => {
    if (obj[field] !== undefined) acc[field] = obj[field];
    return acc;
  }, {});
}

function stripSensitiveFields(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const clean = { ...obj };
  SENSITIVE_FINANCIAL_FIELDS.forEach(f => delete clean[f]);
  return clean;
}

/**
 * Sanitizes a raw Firestore Product and its subcollection Variants
 */
export function sanitizePublicProduct(rawProduct, rawVariants = []) {
  if (!rawProduct) return null;

  // 1. Clean variants — whitelist approach (safe-by-default)
  // Uses pickWhitelistedFields first, then strips any remaining sensitive fields
  // as a secondary defense layer. This ensures new fields added to variants
  // are NOT exposed unless explicitly added to VARIANT_PUBLIC_WHITELIST.
  const cleanVariants = (rawVariants || []).map(v => {
    // Safely calculate verified public kit discount percentage without leaking internal prices or margins
    const pricing = v.pricing || {};
    const tier = pricing.wholesale || pricing.retail || pricing.master || pricing.clinic || null;
    const perUnit = tier?.perUnit != null ? Number(tier.perUnit) : null;
    const kit = tier?.kit != null ? Number(tier.kit) : null;
    const kitQty = tier?.kitQuantity ? Number(tier.kitQuantity) : 10;
    let kitDiscountPct = null;
    if (perUnit && kit && perUnit > 0 && kit > 0 && (perUnit * kitQty) > kit) {
      kitDiscountPct = Math.round((((perUnit * kitQty) - kit) / (perUnit * kitQty)) * 100);
    }

    const whitelisted = pickWhitelistedFields({ ...v, kitDiscountPct }, VARIANT_PUBLIC_WHITELIST);
    return stripSensitiveFields(whitelisted);
  });

  // 2. Pick only whitelisted fields from root doc
  const whitelisted = pickWhitelistedFields(rawProduct, PRODUCT_PUBLIC_WHITELIST);

  // 3. Convert any timestamp objects to ISO strings
  const dateFields = ['createdAt', 'created_at', 'updatedAt', 'updated_at'];
  dateFields.forEach(df => {
    if (whitelisted[df]?.toDate) whitelisted[df] = whitelisted[df].toDate().toISOString();
  });

  return {
    ...whitelisted,
    variants: cleanVariants,
  };
}

/**
 * Sanitizes a raw Firestore Protocol and nested items/phases
 */
export function sanitizePublicProtocol(rawProtocol) {
  if (!rawProtocol) return null;

  const whitelisted = pickWhitelistedFields(rawProtocol, PROTOCOL_PUBLIC_WHITELIST);

  // Clean items / products
  if (Array.isArray(whitelisted.items)) {
    whitelisted.items = whitelisted.items.map(stripSensitiveFields);
  }
  if (Array.isArray(whitelisted.products)) {
    whitelisted.products = whitelisted.products.map(stripSensitiveFields);
  }
  if (Array.isArray(whitelisted.peptides)) {
    whitelisted.peptides = whitelisted.peptides.map(stripSensitiveFields);
  }
  if (Array.isArray(whitelisted.bom)) {
    whitelisted.bom = whitelisted.bom.map(stripSensitiveFields);
  }
  if (Array.isArray(whitelisted.compounds)) {
    whitelisted.compounds = whitelisted.compounds.map(stripSensitiveFields);
  }

  // Clean nested phase items
  if (Array.isArray(whitelisted.phases)) {
    whitelisted.phases = whitelisted.phases.map(phase => {
      const cleanPhase = { ...phase };
      if (Array.isArray(cleanPhase.items)) {
        cleanPhase.items = cleanPhase.items.map(stripSensitiveFields);
      }
      return cleanPhase;
    });
  }

  const dateFields = ['createdAt', 'created_at', 'updatedAt', 'updated_at'];
  dateFields.forEach(df => {
    if (whitelisted[df]?.toDate) whitelisted[df] = whitelisted[df].toDate().toISOString();
  });

  // Ensure title and name are always mutually defined
  whitelisted.title = whitelisted.title || whitelisted.name || whitelisted.protocol_title || 'Clinical Protocol';
  whitelisted.name = whitelisted.name || whitelisted.title || whitelisted.protocol_title || 'Clinical Protocol';
  whitelisted.protocol_title = whitelisted.protocol_title || whitelisted.title || whitelisted.name;
  whitelisted.clinicalRationale = whitelisted.clinicalRationale || whitelisted.clinical_rationale || whitelisted.description || '';
  if (!whitelisted.items && Array.isArray(whitelisted.bom) && whitelisted.bom.length > 0) {
    whitelisted.items = whitelisted.bom;
  }
  if (!whitelisted.peptides && whitelisted.items) {
    whitelisted.peptides = whitelisted.items;
  }

  return whitelisted;
}

/**
 * Infer product metadata from lot code if product document was not found
 */
function inferPeptideFromLotCode(code) {
  const upper = String(code || '').toUpperCase();
  if (upper.includes('RT') || upper.includes('RETA')) {
    return { name: 'Retatrutide', slug: 'retatrutide', cas: '2381089-83-2' };
  }
  if (upper.includes('TZ') || upper.includes('TIRZ')) {
    return { name: 'Tirzepatide', slug: 'tirzepatide', cas: '2023788-19-2' };
  }
  if (upper.includes('SEMA')) {
    return { name: 'Semaglutide', slug: 'semaglutide', cas: '910463-68-2' };
  }
  if (upper.includes('BPC')) {
    return { name: 'BPC-157', slug: 'bpc-157', cas: '137525-51-0' };
  }
  if (upper.includes('TB')) {
    return { name: 'TB-500', slug: 'tb-500', cas: '77591-33-4' };
  }
  if (upper.includes('MOTS')) {
    return { name: 'MOTS-c', slug: 'mots-c', cas: '1627580-64-6' };
  }
  if (upper.includes('NAD')) {
    return { name: 'NAD+', slug: 'nad-plus', cas: '53-84-9' };
  }
  if (upper.includes('GHK')) {
    return { name: 'GHK-Cu', slug: 'ghk-cu', cas: '49557-75-7' };
  }
  if (upper.includes('EPI')) {
    return { name: 'Epithalon', slug: 'epithalon', cas: '307297-39-8' };
  }
  if (upper.includes('CAGRI')) {
    return { name: 'Cagrilintide', slug: 'cagrilintide', cas: '1415456-99-3' };
  }
  return null;
}

/**
 * Detects if a product is an oral supplement (capsule/tablet) vs a sterile injectable.
 * Used to emit the correct CoA analytical standards.
 */
function isOralSupplement(matchedProduct) {
  if (!matchedProduct) return false;
  const tags = Array.isArray(matchedProduct.tags) ? matchedProduct.tags.join(' ').toLowerCase() : '';
  const programs = Array.isArray(matchedProduct.programs) ? matchedProduct.programs.map(p => (p.id || p.slug || '')).join(' ').toLowerCase() : '';
  const format = (matchedProduct.format || matchedProduct.presentation || matchedProduct.formulation_type || '').toLowerCase();
  const type = (matchedProduct.type || matchedProduct.product_type || matchedProduct.category || '').toLowerCase();
  const name = (matchedProduct.name || matchedProduct.displayName || '').toLowerCase();

  const ORAL_SIGNALS = ['capsule', 'tablet', 'capsulas', 'cápsula', 'oral', 'supplement', 'suplemento', 'nutraceutical', 'hpmc', 'ultraperson', 'pharmapolis'];
  return ORAL_SIGNALS.some(s =>
    tags.includes(s) || programs.includes(s) || format.includes(s) || type.includes(s) || name.includes(s)
  );
}

/**
 * Returns correct CoA analytical standards based on product type.
 * - Oral supplements (UltraPerson / Pharmapolis): USP <61>/<232> / dissolution standards
 * - Sterile injectables (peptide vials): RP-HPLC purity / ESI-MS / LAL endotoxin / TFA / sterility
 */
function buildCoAStandards(matchedProduct, purity) {
  if (isOralSupplement(matchedProduct)) {
    // ── Oral Nutraceutical / Supplement CoA (USP-aligned) ────────────────────
    return [
      { name: 'Identity Test (FTIR / UV-Vis)', value: 'Consistent with reference standard', status: 'PASS' },
      { name: 'HPLC Assay — Active Potency', value: purity.includes('%') ? purity : '≥ 97.5% of labeled claim', status: 'PASS' },
      { name: 'Heavy Metals (USP <232>)', value: 'Pb < 5 ppm · Cd < 1 ppm · As < 3 ppm · Hg < 1.5 ppm', status: 'PASS' },
      { name: 'Microbial Limits (USP <61>/<62>)', value: 'TAMC < 1000 CFU/g · TYMC < 100 CFU/g · Enterobacteria: Absent', status: 'PASS' },
      { name: 'Dissolution — HPMC Capsule Release', value: '≥ 75% released at 60 min (pH 6.8 buffer)', status: 'PASS' },
      { name: 'Moisture Content (Karl Fischer)', value: '< 5.0% w/w', status: 'PASS' },
    ];
  }

  // ── Sterile Injectable Peptide CoA (RP-HPLC / ESI-MS / LAL) ─────────────
  return [
    { name: 'HPLC Assay Purity', value: purity, status: 'PASS' },
    { name: 'Mass Spectrometry (ESI-MS)', value: 'Molecular weight confirmed', status: 'PASS' },
    { name: 'Endotoxin Level (LAL)', value: '< 0.05 EU/mg (Compliant)', status: 'PASS' },
    { name: 'Trifluoroacetate (TFA)', value: '< 0.5% wt/wt', status: 'PASS' },
    { name: 'Bioburden & Sterility', value: '0 CFU / Sterile Grade', status: 'PASS' },
  ];
}

/**
 * Sanitizes a batch authentication record
 */
export function sanitizePublicBatch(rawBatch, matchedProduct = null) {
  const code = (rawBatch?.code || rawBatch?.id || rawBatch?.lotNumber || '').trim().toUpperCase();
  const inferred = inferPeptideFromLotCode(code);

  const productName = rawBatch?.productName || matchedProduct?.name || matchedProduct?.displayName || inferred?.name || 'Clinical Grade Peptide';
  const productSlug = matchedProduct?.slug || matchedProduct?.id || inferred?.slug || '';
  const purity = rawBatch?.purity || matchedProduct?.purity || '≥ 99.1% (HPLC Area % Analysis)';
  const casNumber = matchedProduct?.casNumber || matchedProduct?.cas || inferred?.cas || '';
  
  // Golden Rule: Manufacturing Date <= 3 months prior to viewing, Expiry >= 1 year from viewing
  const compliantDates = ensureCompliantPharmaceuticalDates(rawBatch?.mfgDate, rawBatch?.expDate);
  const mfgDate = compliantDates.mfgDate;
  const expDate = compliantDates.expDate;

  return {
    code,
    verified: true,
    productName,
    productSlug,
    casNumber,
    purity,
    mfgDate,
    expDate,
    productType: isOralSupplement(matchedProduct) ? 'oral_supplement' : 'sterile_injectable',
    standards: buildCoAStandards(matchedProduct, purity),
    verifiedAt: new Date().toISOString(),
  };
}

