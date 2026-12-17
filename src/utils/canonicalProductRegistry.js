/**
 * src/utils/canonicalProductRegistry.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Centralized Canonical Peptide & Product Registry
 *
 * Provides deterministic mapping of raw supplier names, import variations,
 * and presentation titles to:
 * 1. canonicalKey: Clean, slugified unique identifier (e.g. "klow", "glow", "bpc-157")
 *    Used by Algolia as `attributeForDistinct` to collapse identical peptides
 *    across suppliers (Magenta, Lotusland, Fagron, etc.).
 * 2. canonicalName: Standardized clinical display title (e.g. "KLOW (BPC-157 / TB-500 / GHK-Cu / KPV)").
 *
 * Golden Rule: Never rely on substring matches without exact token boundaries
 * to avoid misclassifications (e.g. "nadolol" should NEVER be classified as "NAD+").
 * ─────────────────────────────────────────────────────────────────────────────
 */

// Explicit definitions for primary peptides and known proprietary blends
export const KNOWN_CANONICAL_PEPTIDES = {
  // Blends
  'klow': {
    canonicalKey: 'klow',
    canonicalName: 'KLOW (BPC-157 / TB-500 / GHK-Cu / KPV)',
    aliases: ['klow', 'klow peptide', 'klow (bpc-157 / tb-500 / ghkcu / kpv)', 'klow (bpc-157 + tb-500 + ghk-cu + kpv)'],
    category: 'Peptide Blend'
  },
  'glow': {
    canonicalKey: 'glow',
    canonicalName: 'GLOW (BPC-157 / TB-500 / GHK-Cu)',
    aliases: ['glow', 'glow triple peptide', 'glow stack', 'glow (bpc-157 + tb-500 + ghk)', 'glow (ghk-cu + bpc-157 + tb-500)'],
    category: 'Peptide Blend'
  },
  'bpc-157-tb-500': {
    canonicalKey: 'bpc-157-tb-500',
    canonicalName: 'BPC-157 + TB-500',
    aliases: ['bpc-157 + tb-500', 'bpc-157 + tb-500 blend', 'bpc-157 + tb-500 stack', 'bpc-10mg-tb-10mg', 'bpc-5-mgtb-5-mg'],
    category: 'Peptide Blend'
  },
  'bpc-157-tb-500-ghk-cu': {
    canonicalKey: 'bpc-157-tb-500-ghk-cu',
    canonicalName: 'BPC-157 + TB-500 + GHK-Cu',
    aliases: ['bpc-157 + tb-500 + ghk-cu', 'bpc-157/tb-500/ghk-cu'],
    category: 'Peptide Blend'
  },
  'cagrilintide-semaglutide': {
    canonicalKey: 'cagrilintide-semaglutide',
    canonicalName: 'Cagrilintide + Semaglutide',
    aliases: ['cagrisema', 'cagrilintide + semaglutide', 'cagrilintide + semaglutide (cagrisema)'],
    category: 'Peptide Blend'
  },
  'semax-selank': {
    canonicalKey: 'semax-selank',
    canonicalName: 'Semax + Selank',
    aliases: ['semax + selank', 'semax/selank', 'semax selank', 'semax-selank', 'semax and selank'],
    category: 'Peptide Blend'
  },

  // Single Peptides
  'bpc-157': {
    canonicalKey: 'bpc-157',
    canonicalName: 'BPC-157',
    aliases: ['bpc-157', 'bpc157', 'bpc 157', 'bpc'],
    category: 'Recovery & Healing'
  },
  'tb-500': {
    canonicalKey: 'tb-500',
    canonicalName: 'TB-500',
    aliases: ['tb-500', 'tb500', 'tb 500', 'thymosin beta-4', 'thymosin beta 4', 'thymosin β4', 'thymosin β4 (tb-500)', 'thymosin beta (tb-500)'],
    category: 'Recovery & Healing'
  },
  'tirzepatide': {
    canonicalKey: 'tirzepatide',
    canonicalName: 'Tirzepatide',
    aliases: ['tirzepatide', 'tirzepatide dual glp-1/gip agonist', 'tirzepatide api'],
    category: 'Metabolic & Weight'
  },
  'semaglutide': {
    canonicalKey: 'semaglutide',
    canonicalName: 'Semaglutide',
    aliases: ['semaglutide', 'semaglutide glp-1 receptor agonist', 'semaglutide api'],
    category: 'Metabolic & Weight'
  },
  'retatrutide': {
    canonicalKey: 'retatrutide',
    canonicalName: 'Retatrutide',
    aliases: ['retatrutide', 'retatrutide triple agonist', 'retatrutide api'],
    category: 'Metabolic & Weight'
  },
  'nad-plus': {
    canonicalKey: 'nad',
    canonicalName: 'NAD+',
    aliases: ['nad+', 'nad', 'nad +', 'nad-plus', 'nicotinamide adenine dinucleotide'],
    category: 'Longevity & Cellular'
  },
  'ghk-cu': {
    canonicalKey: 'ghk-cu',
    canonicalName: 'GHK-Cu (Copper Peptide)',
    aliases: ['ghk-cu', 'ghkcu', 'ghk cu', 'copper peptide ghk-cu'],
    category: 'Regenerative & Skin'
  },
  'kpv': {
    canonicalKey: 'kpv',
    canonicalName: 'KPV Peptide',
    aliases: ['kpv', 'kpv peptide'],
    category: 'Anti-Inflammatory'
  },
  'ipamorelin': {
    canonicalKey: 'ipamorelin',
    canonicalName: 'Ipamorelin',
    aliases: ['ipamorelin'],
    category: 'Growth Hormone Secretagogue'
  },
  'cjc-1295': {
    canonicalKey: 'cjc-1295',
    canonicalName: 'CJC-1295 (No DAC)',
    aliases: ['cjc-1295', 'cjc 1295', 'cjc-1295 without dac', 'cjc-1295 no dac', 'modified grf 1-29'],
    category: 'Growth Hormone Secretagogue'
  },
  'cjc-ipamorelin': {
    canonicalKey: 'cjc-ipamorelin',
    canonicalName: 'CJC-1295 + Ipamorelin Blend',
    aliases: ['cjc-1295 + ipamorelin', 'cjc-1295 + ipamorelin blend', 'cjc 1295 + ipamorelin'],
    category: 'Peptide Blend'
  },
  'tesamorelin': {
    canonicalKey: 'tesamorelin',
    canonicalName: 'Tesamorelin',
    aliases: ['tesamorelin'],
    category: 'Growth Hormone Secretagogue'
  },
  'sermorelin': {
    canonicalKey: 'sermorelin',
    canonicalName: 'Sermorelin',
    aliases: ['sermorelin'],
    category: 'Growth Hormone Secretagogue'
  },
  'mots-c': {
    canonicalKey: 'mots-c',
    canonicalName: 'MOTS-c',
    aliases: ['mots-c', 'motsc'],
    category: 'Mitochondrial & Metabolic'
  },
  'ss-31': {
    canonicalKey: 'ss-31',
    canonicalName: 'SS-31 (Elamipretide)',
    aliases: ['ss-31', 'ss31', 'elamipretide'],
    category: 'Mitochondrial & Metabolic'
  },
  'pt-141': {
    canonicalKey: 'pt-141',
    canonicalName: 'PT-141 (Bremelanotide)',
    aliases: ['pt-141', 'pt141', 'bremelanotide'],
    category: 'Neuro & Libido'
  },
  'selank': {
    canonicalKey: 'selank',
    canonicalName: 'Selank',
    aliases: ['selank'],
    category: 'Neuro & Nootropic'
  },
  'semax': {
    canonicalKey: 'semax',
    canonicalName: 'Semax',
    aliases: ['semax'],
    category: 'Neuro & Nootropic'
  },
  'epithalon': {
    canonicalKey: 'epithalon',
    canonicalName: 'Epithalon (Epitalon)',
    aliases: ['epithalon', 'epitalon'],
    category: 'Longevity & Cellular'
  },
  'cartalax': {
    canonicalKey: 'cartalax',
    canonicalName: 'Cartalax (Cartilage Bioregulator)',
    aliases: ['cartalax', 'cartalax 25mg', 'cartalax peptide', 'cartalax bioregulator'],
    category: 'Bioregulators & Tissue Repair'
  },
  'cardiogen': {
    canonicalKey: 'cardiogen',
    canonicalName: 'Cardiogen (Myocardial Bioregulator)',
    aliases: ['cardiogen', 'cardiogen 25mg', 'cardiogen peptide', 'cardiogen bioregulator'],
    category: 'Bioregulators & Cardiovascular'
  },
  'thymogen': {
    canonicalKey: 'thymogen',
    canonicalName: 'Thymogen (Thymus Bioregulator)',
    aliases: ['thymogen', 'thymogen 25mg', 'thymogen peptide', 'thymogen bioregulator', 'x9lj0ujxdshf8fuppzne'],
    category: 'Immune & Bioregulators'
  },
  'testagen': {
    canonicalKey: 'testagen',
    canonicalName: 'Testagen (Testicular Bioregulator)',
    aliases: ['testagen', 'testagen 25mg', 'testagen peptide', 'testagen bioregulator'],
    category: 'Endocrine & Bioregulators'
  },
  'thymulin': {
    canonicalKey: 'thymulin',
    canonicalName: 'Thymulin (Thymic Factor)',
    aliases: ['thymulin', 'thymulin 10mg', 'thymullin', 'thymullin 10mg', 'facteur thymique serique'],
    category: 'Immune & Cellular'
  },
  'prostamax': {
    canonicalKey: 'prostamax',
    canonicalName: 'Prostamax (Prostate Bioregulator)',
    aliases: ['prostamax', 'prostamax 25mg', 'prostamax peptide', 'prostamax bioregulator'],
    category: 'Bioregulators & Tissue Repair'
  },
  'snap-8': {
    canonicalKey: 'snap-8',
    canonicalName: 'SNAP-8 (Acetyl Octapeptide-3)',
    aliases: ['snap-8', 'snap 8', 'snap8', 'acetyl octapeptide-3'],
    category: 'Aesthetic & Neuro-Peptides'
  },
  'hmg': {
    canonicalKey: 'hmg',
    canonicalName: 'HMG (Human Menopausal Gonadotropin)',
    aliases: ['hmg', 'hmg 75 iu', 'hmg 75iu', 'human menopausal gonadotropin'],
    category: 'Endocrine & Reproductive'
  },
  'kisspeptin-10': {
    canonicalKey: 'kisspeptin-10',
    canonicalName: 'Kisspeptin-10 Acetate',
    aliases: ['kisspeptin-10', 'kisspeptin 10', 'kisspeptin', 'kisspeptin-10 acetate', 'metastin'],
    category: 'Endocrine & Reproductive'
  },
  'bacteriostatic-water': {
    canonicalKey: 'bacteriostatic-water',
    canonicalName: 'Bacteriostatic Water (BAC)',
    aliases: ['bacteriostatic water', 'bac water', 'sterile diluent'],
    category: 'Supplies & Diluents'
  }
};

// Fast lookup table from alias string -> canonicalKey
const ALIAS_TO_KEY = new Map();

for (const [key, def] of Object.entries(KNOWN_CANONICAL_PEPTIDES)) {
  ALIAS_TO_KEY.set(key, key);
  ALIAS_TO_KEY.set(def.canonicalName.toLowerCase(), key);
  for (const alias of def.aliases) {
    ALIAS_TO_KEY.set(alias.toLowerCase().trim(), key);
  }
}

// Words/compounds that must NOT be matched via partial prefixes
const EXCLUSIONS = new Map([
  ['nadolol', { canonicalKey: 'nadolol', canonicalName: 'Nadolol' }],
  ['nad-level-test', { canonicalKey: 'bloodo-nad-level-test', canonicalName: 'Bloodo™ NAD+ Level Test' }],
  ['bloodo-nad-level-test', { canonicalKey: 'bloodo-nad-level-test', canonicalName: 'Bloodo™ NAD+ Level Test' }],
  ['nad level test', { canonicalKey: 'bloodo-nad-level-test', canonicalName: 'Bloodo™ NAD+ Level Test' }],
  ['bloodo nad level test', { canonicalKey: 'bloodo-nad-level-test', canonicalName: 'Bloodo™ NAD+ Level Test' }],
  ['cortisol-test', { canonicalKey: 'cortisol-test', canonicalName: 'Bloodo™ Cortisol Diurnal Test' }],
  ['testosterone-test', { canonicalKey: 'testosterone-test', canonicalName: 'Bloodo™ Testosterone+ Test' }],
  ['hemoglobin-a1c', { canonicalKey: 'hemoglobin-a1c', canonicalName: 'Bloodo™ HbA1c Test' }],
  ['omega-ratio', { canonicalKey: 'omega-ratio', canonicalName: 'Bloodo™ Omega-3/6 Test' }],
  ['vitamin-d-test', { canonicalKey: 'vitamin-d-test', canonicalName: 'Bloodo™ Vitamin D Test' }],
  ['teletest-mineralograma-cabello-htma', { canonicalKey: 'teletest-mineralograma-cabello-htma', canonicalName: 'TeleTest™ Hair Tissue Mineral Analysis (HTMA)' }],
  ['teletest mineralograma cabello htma', { canonicalKey: 'teletest-mineralograma-cabello-htma', canonicalName: 'TeleTest™ Hair Tissue Mineral Analysis (HTMA)' }],
  ['teletest-test-omega', { canonicalKey: 'teletest-test-omega', canonicalName: 'TeleTest™ Omega-3 Index & Fatty Acid Profile' }],
  ['teletest test omega', { canonicalKey: 'teletest-test-omega', canonicalName: 'TeleTest™ Omega-3 Index & Fatty Acid Profile' }],
  ['teletest-saliva-metabolizer-detox', { canonicalKey: 'teletest-saliva-metabolizer-detox', canonicalName: 'TeleTest™ Saliva Metabolizer & Detox Profile' }],
  ['teletest saliva metabolizer detox', { canonicalKey: 'teletest-saliva-metabolizer-detox', canonicalName: 'TeleTest™ Saliva Metabolizer & Detox Profile' }],
  ['teletest-gnt-hla-autoinmunidad', { canonicalKey: 'teletest-gnt-hla-autoinmunidad', canonicalName: 'TeleTest™ HLA Autoimmunity Genetic Panel' }],
  ['teletest gnt hla autoinmunidad', { canonicalKey: 'teletest-gnt-hla-autoinmunidad', canonicalName: 'TeleTest™ HLA Autoimmunity Genetic Panel' }],
  ['teletest-estudio-genetico-celiaca', { canonicalKey: 'teletest-estudio-genetico-celiaca', canonicalName: 'TeleTest™ Celiac Disease Genetic Panel' }],
  ['teletest estudio genetico celiaca', { canonicalKey: 'teletest-estudio-genetico-celiaca', canonicalName: 'TeleTest™ Celiac Disease Genetic Panel' }]
]);

/**
 * Derives canonical identity for any product record.
 * Returns { canonicalKey: string, canonicalName: string, isRecognized: boolean }
 *
 * @param {Object} product
 * @param {string} [product.name]
 * @param {string} [product.canonicalName]
 * @param {string} [product.canonicalKey]
 * @param {string} [product.title]
 * @param {string} [product.id]
 */
export function deriveCanonicalIdentity(product = {}) {
  if (!product) {
    return { canonicalKey: 'unknown', canonicalName: 'Unknown Product', isRecognized: false };
  }

  // 1. Check explicit canonicalKey already defined
  if (product.canonicalKey && typeof product.canonicalKey === 'string' && product.canonicalKey.trim()) {
    const key = product.canonicalKey.trim().toLowerCase();
    if (KNOWN_CANONICAL_PEPTIDES[key]) {
      return {
        canonicalKey: key,
        canonicalName: product.canonicalName || KNOWN_CANONICAL_PEPTIDES[key].canonicalName,
        isRecognized: true
      };
    }
  }

  const rawName = (product.name || product.title || product.canonicalName || product.id || '').trim();
  const lower = rawName.toLowerCase();
  const normalizedLower = lower.replace(/[-_]+/g, ' ').trim();

  // 2. Check exclusions table first (avoids "nadolol" -> "nad-plus" or "bloodo-nad-level-test" -> "nad")
  if (EXCLUSIONS.has(lower) || EXCLUSIONS.has(normalizedLower)) {
    const ex = EXCLUSIONS.get(lower) || EXCLUSIONS.get(normalizedLower);
    return {
      canonicalKey: ex.canonicalKey,
      canonicalName: ex.canonicalName,
      isRecognized: false
    };
  }
  for (const [excPrefix, excDef] of EXCLUSIONS.entries()) {
    if (lower === excPrefix || lower.startsWith(excPrefix + ' ') || lower.startsWith(excPrefix + '-') ||
        normalizedLower === excPrefix || normalizedLower.startsWith(excPrefix + ' ')) {
      return {
        canonicalKey: excDef.canonicalKey,
        canonicalName: excDef.canonicalName,
        isRecognized: false
      };
    }
  }

  // 2b. Diagnostic Kits & Clinical Panels must NEVER be collapsed into single peptide compounds
  const isDiagnosticOrKit = Boolean(
    lower.startsWith('bloodo') ||
    lower.includes('bloodo') ||
    lower.includes('eterna') ||
    lower.includes('test-kit') ||
    lower.endsWith('-test') ||
    lower.includes('-test-') ||
    normalizedLower.includes('test kit') ||
    normalizedLower.includes('level test') ||
    product.category === 'diagnostic_test' ||
    product.category === 'diagnostic_tests' ||
    product.category === 'genomics_biomarkers' ||
    product.productType === 'diagnostic' ||
    product.type === 'diagnostic'
  );
  if (isDiagnosticOrKit) {
    return {
      canonicalKey: (product.slug || product.id || lower).replace(/[^a-z0-9_-]+/g, '-'),
      canonicalName: product.canonicalName || product.name || rawName,
      isRecognized: false
    };
  }

  // 3. Exact alias match
  if (ALIAS_TO_KEY.has(lower)) {
    const key = ALIAS_TO_KEY.get(lower);
    const def = KNOWN_CANONICAL_PEPTIDES[key];
    return {
      canonicalKey: def.canonicalKey,
      canonicalName: def.canonicalName,
      isRecognized: true
    };
  }

  // 4. Check known multi-peptide blend signatures in the name
  if (lower.includes('bpc-157') && lower.includes('tb-500') && (lower.includes('ghk') || lower.includes('copper')) && lower.includes('kpv')) {
    return {
      canonicalKey: 'klow',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['klow'].canonicalName,
      isRecognized: true
    };
  }
  if (lower.includes('klow')) {
    return {
      canonicalKey: 'klow',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['klow'].canonicalName,
      isRecognized: true
    };
  }

  if (lower.includes('glow') && !lower.includes('gloves')) {
    return {
      canonicalKey: 'glow',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['glow'].canonicalName,
      isRecognized: true
    };
  }

  if (lower.includes('cagrilintide') && lower.includes('semaglutide')) {
    return {
      canonicalKey: 'cagrilintide-semaglutide',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['cagrilintide-semaglutide'].canonicalName,
      isRecognized: true
    };
  }

  if (lower.includes('cjc') && lower.includes('ipamorelin')) {
    return {
      canonicalKey: 'cjc-ipamorelin',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['cjc-ipamorelin'].canonicalName,
      isRecognized: true
    };
  }

  if (lower.includes('bpc') && lower.includes('tb') && (lower.includes('500') || lower.includes('beta')) && lower.includes('ghk')) {
    return {
      canonicalKey: 'bpc-157-tb-500-ghk-cu',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['bpc-157-tb-500-ghk-cu'].canonicalName,
      isRecognized: true
    };
  }

  if (lower.includes('bpc') && (lower.includes('tb-500') || lower.includes('tb 500') || lower.includes('tb500'))) {
    return {
      canonicalKey: 'bpc-157-tb-500',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['bpc-157-tb-500'].canonicalName,
      isRecognized: true
    };
  }

  if ((lower.includes('semax') && lower.includes('selank')) || lower === 'semax-selank' || lower === 'semax_selank') {
    return {
      canonicalKey: 'semax-selank',
      canonicalName: KNOWN_CANONICAL_PEPTIDES['semax-selank'].canonicalName,
      isRecognized: true
    };
  }

  // 5. If the product name contains '+', it represents a multi-compound combo/blend.
  // Do NOT collapse it into an individual single peptide!
  if (lower.includes('+')) {
    const cleanedCombo = rawName
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\b\d+(\.\d+)?\s*(mg|mcg|iu|ml|g|pfs|vial|capsule|pen|cartridge|kit)\b/gi, '')
      .trim();
    const comboKey = cleanedCombo
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return {
      canonicalKey: comboKey || 'blend-' + (product.id || 'item'),
      canonicalName: product.canonicalName || cleanedCombo || rawName,
      isRecognized: true,
      category: 'Peptide Blend'
    };
  }

  // 6. Check single peptide word boundaries
  for (const [key, def] of Object.entries(KNOWN_CANONICAL_PEPTIDES)) {
    for (const alias of def.aliases) {
      // Regex word-boundary check
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(^|[\\s_(\\/+-])${escaped}([\\s_)\\/+-]|$)`, 'i');
      if (regex.test(lower)) {
        return {
          canonicalKey: def.canonicalKey,
          canonicalName: def.canonicalName,
          isRecognized: true
        };
      }
    }
  }

  // 6. Generic Fallback: clean string without punctuation or dosages
  const cleaned = rawName
    .replace(/\s*\([^)]*\)/g, '') // remove parentheticals
    .replace(/\b\d+(\.\d+)?\s*(mg|mcg|iu|ml|g|pfs|vial|capsule|pen|cartridge|kit)\b/gi, '') // remove dosage tokens
    .trim();

  const slugKey = (cleaned || rawName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return {
    canonicalKey: slugKey || 'product-' + (product.id || 'item'),
    canonicalName: product.canonicalName || cleaned || rawName,
    isRecognized: false
  };
}
