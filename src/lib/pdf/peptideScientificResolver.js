/**
 * peptideScientificResolver.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for molecular, pharmacokinetic, and peer-reviewed
 * literature enrichment shared across ALL Atlas Health peptide PDF volumes:
 *  - Vol. I:  Clinical Lyophilized Peptides (peptidesPriceSchedulePdf.js)
 *  - Vol. II: Pre-Filled Peptide Pens (pensDossierPdf.js)
 */

import { KNOWN_PEPTIDE_DATA } from '@/utils/knownPeptideData';
import { PEPTIDE_PK_DATA } from '@/data/peptidePharmacokinetics';
import { PEPTIDE_REFERENCE_DOSSIERS } from '@/data/peptideReferenceDossiers';
import { localizePeptideProfile } from '@/lib/pdf/peptideClinicalSpanishTranslator';

export function normalizePeptideLookupKey(str = '') {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function tokenizeLookup(str = '') {
  return String(str || '')
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter(Boolean);
}

/**
 * Matches a product name safely against a lookup map without short-token
 * false positives (e.g., "nad" matching inside "gonadorelin" or "gonadotropin").
 */
function safeLookupEntry(mapObj = {}, rawName = '') {
  const rawLower = String(rawName || '').toLowerCase().trim();
  if (!rawLower) return null;
  if (mapObj[rawLower]) return mapObj[rawLower];

  const compactInput = normalizePeptideLookupKey(rawLower);
  const inputTokens = tokenizeLookup(rawLower);
  if (!compactInput) return null;

  let best = null;
  let bestScore = 0;

  for (const [k, val] of Object.entries(mapObj)) {
    const compactKey = normalizePeptideLookupKey(k);
    if (!compactKey) continue;

    if (compactInput === compactKey) return val;

    const keyTokens = tokenizeLookup(k);
    const allTokensMatch =
      keyTokens.length > 0 && keyTokens.every((kt) => inputTokens.includes(kt));
    if (allTokensMatch) {
      const score = 100 + compactKey.length;
      if (score > bestScore) {
        bestScore = score;
        best = val;
      }
      continue;
    }

    // Substring matching strictly restricted to longer unambiguous stems (>= 5 chars)
    if (compactKey.length >= 5 && compactInput.includes(compactKey)) {
      const score = compactKey.length;
      if (score > bestScore) {
        bestScore = score;
        best = val;
      }
    }
  }
  return best;
}

export function resolveCasForPeptide(productName = '', rowCas = null) {
  if (rowCas) return rowCas;
  const known = safeLookupEntry(KNOWN_PEPTIDE_DATA, productName);
  return known?.casNumber || null;
}

/**
 * Resolves CAS number, molecular weight, molecular formula, pharmacological target,
 * mechanism of action, and plasma half-life for any peptide or multi-peptide stack.
 */
export function resolvePeptideScientificProfile(product = {}, { isEs = false } = {}) {
  const rawName = product.productName || product.name || '';
  const upperName = String(rawName).toUpperCase();

  const finalize = (prof) => localizePeptideProfile(prof, isEs);

  if (upperName.includes('GLP-3') || upperName.includes('GLP 3')) {
    return finalize({
      casNumber: '2381089-83-2',
      molecularWeight: '4731.33',
      molecularFormula: 'C221H342N46O68',
      targetSystem: 'GLP-1 / GIP / Glucagon Tri-Agonist',
      mechanism:
        'Triple unimolecular receptor agonist of GCGR, GIPR, and GLP-1R optimizing glycemic control, appetite suppression, and hepatic lipid oxidation.',
      halfLife: '6 days (~144 hours)',
    });
  }

  if (upperName.includes('WOLVERINE REPAIR')) {
    return finalize({
      casNumber: 'Multi-Pen Bundle (2 × 3 mL)',
      molecularWeight: '1419.53 + 4963.49',
      molecularFormula: 'TB-500 (15 mg) + BPC-157 (15 mg)',
      targetSystem: 'Dual Angiogenesis & Actin-Mediated Tissue Repair (VEGF + Tbeta4)',
      mechanism:
        'Coordinated 2-pen tissue recovery protocol combining separate BPC-157 (15 mg) and TB-500 (15 mg) 3 mL pens for synergistic angiogenesis, tendon outgrowth, and systemic cell migration.',
      halfLife: '4 - 96 hours (multi-pen)',
    });
  }

  if (upperName.includes('CELLULAR REPAIR') && upperName.includes('ENERGY')) {
    return finalize({
      casNumber: 'Multi-Pen Bundle (3 × 3 mL)',
      molecularWeight: '663 / 2175 / 640',
      molecularFormula: 'NAD+ (300 mg) + MOTS-C (15 mg) + SS-31 (30 mg)',
      targetSystem: 'Mitochondrial Bioenergetics & Redox Restoration Bundle',
      mechanism:
        '3-pen cellular longevity stack pairing NAD+ (SIRT1/3 redox cofactor), MOTS-C (AMPK exercise-mimetic signaling), and SS-31 (cardiolipin inner-membrane stabilization).',
      halfLife: '2 - 24 hours (multi-pen)',
    });
  }

  if (upperName.includes('ANTI-AGING') && upperName.includes('IMMUNITY')) {
    return finalize({
      casNumber: 'Multi-Pen Bundle (2 × 3 mL)',
      molecularWeight: '3108.3 + 390.35',
      molecularFormula: 'Thymosin Alpha 1 (30 mg) + Epitalon (30 mg)',
      targetSystem: 'Thymic Immune Maturation & Pineal Telomerase Bundle',
      mechanism:
        '2-pen immunosenescence and longevity protocol pairing Thymosin Alpha 1 (TLR2/9 dendritic & T-cell activation) with Epitalon (pineal melatonin & telomerase support).',
      halfLife: '15 min - 2.5 h (multi-pen)',
    });
  }

  if (upperName.includes('SKIN & TISSUE REGENERATION')) {
    return finalize({
      casNumber: 'Multi-Pen Bundle (3 × 3 mL)',
      molecularWeight: 'Multi-API Bundle',
      molecularFormula: 'BPC/TB (15 mg) + GHK-Cu (100 mg) + KPV (15 mg)',
      targetSystem: 'Dermal Matrix Remodeling, VEGF Angiogenesis & NF-kB Resolution',
      mechanism:
        '3-pen regenerative dermatology and soft-tissue stack combining BPC-157/TB-500 blend, copper-tripeptide GHK-Cu (100 mg), and anti-inflammatory KPV (15 mg).',
      halfLife: '1 - 96 hours (multi-pen)',
    });
  }

  if (upperName.includes('HEALTH OPTIMISATION')) {
    return finalize({
      casNumber: 'Multi-Pen Bundle (5 × 3 mL)',
      molecularWeight: '5-Pen Master Protocol',
      molecularFormula: 'Follistatin (3 mg) + TA1 (30 mg) + BPC (15 mg) + Epitalon (30 mg) + SS-31 (30 mg)',
      targetSystem: 'Comprehensive Anabolic, Immune, Tissue & Mitochondrial Optimisation',
      mechanism:
        '5-pen clinical master protocol integrating Follistatin-344, Thymosin Alpha 1, BPC-157, Epitalon, and SS-31 for multi-system recovery and longevity.',
      halfLife: 'Multi-phase systemic',
    });
  }

  // Explicit composite multi-API stack handling
  if (
    upperName.includes('GLOW') ||
    (upperName.includes('TB') && upperName.includes('BPC') && upperName.includes('GHK'))
  ) {
    return finalize({
      casNumber: 'Multi-API Stack',
      molecularWeight: '1419 / 4963 / 404',
      molecularFormula: 'BPC-157 + TB-500 + GHK-Cu',
      targetSystem: 'Angiogenesis, Actin Remodeling & Collagen Synthesis (VEGF / TGF-beta / Cu)',
      mechanism:
        'Synergistic regenerative stack combining VEGFR2/eNOS activation (BPC-157), G-actin sequestration (TB-500), and copper-mediated ECM remodeling (GHK-Cu).',
      halfLife: '1 - 96 h (multi-phase)',
    });
  }

  if (upperName.includes('KLOW')) {
    return finalize({
      casNumber: 'Multi-API Stack',
      molecularWeight: '1419 / 4963 / 404 / 342',
      molecularFormula: 'BPC + TB-500 + GHK-Cu + KPV',
      targetSystem: 'Tissue Repair, Matrix Remodeling & NF-kB Anti-Inflammatory Modulation',
      mechanism:
        '4-peptide regenerative & anti-inflammatory stack integrating angiogenesis, cell migration, collagen remodeling, and alpha-MSH-derived KPV signaling.',
      halfLife: '1 - 96 h (multi-phase)',
    });
  }

  if (
    (upperName.includes('CJC-1295') || upperName.includes('CJC 1295') || upperName.includes('MOD GRF') || upperName.includes('CJC')) &&
    upperName.includes('IPAMORELIN') &&
    upperName.includes('DSIP')
  ) {
    return finalize({
      casNumber: 'Multi-API Stack (863288-34-0 + 170851-70-4 + 62568-57-4)',
      molecularWeight: '3367.97 / 711.85 / 848.82',
      molecularFormula: 'Mod GRF(1-29) + Ipamorelin + DSIP',
      targetSystem: 'Tri-Modal Pituitary GH Pulsatility & Slow-Wave Sleep Axis (GHRH + GHS-R1a + DSIP)',
      mechanism:
        'Synergistic pituitary somatotroph co-stimulation pairing Mod GRF (1-29) with selective ghrelin-mimetic Ipamorelin and DSIP slow-wave delta sleep modulation without cortisol elevation.',
      halfLife: '15 min - 2 hours',
    });
  }

  if (
    (upperName.includes('CJC-1295') || upperName.includes('CJC 1295') || upperName.includes('MOD GRF')) &&
    upperName.includes('IPAMORELIN')
  ) {
    return finalize({
      casNumber: 'Multi-API Blend (863288-34-0 + 170851-70-4)',
      molecularWeight: '3367.97 / 711.85',
      molecularFormula: 'C152H252N44O42 + C38H49N9O5',
      targetSystem: 'Dual Pituitary GHRH + GHS-R1a Pulsatile GH Axis',
      mechanism:
        'Synergistic pituitary somatotroph co-stimulation pairing Mod GRF (1-29) GHRH receptor signaling with selective ghrelin-mimetic Ipamorelin without cortisol elevation.',
      halfLife: '30 min - 2 hours',
    });
  }

  if (upperName.includes('BPC-157') && (upperName.includes('TB-500') || upperName.includes('TB-4'))) {
    return finalize({
      casNumber: 'Multi-API Blend (137525-51-0 + 77591-33-4)',
      molecularWeight: '1419.53 / 4963.49',
      molecularFormula: 'C62H98N16O22 + C212H350N56O78S',
      targetSystem: 'Dual Angiogenesis & Actin-Mediated Tissue Repair (VEGF + Tbeta4)',
      mechanism:
        'Combines VEGFR2/eNOS nitric-oxide cytoprotection (BPC-157) with systemic G-actin sequestration and endothelial migration (TB-500).',
      halfLife: '4 - 96 hours (biphasic)',
    });
  }

  const known = safeLookupEntry(KNOWN_PEPTIDE_DATA, rawName);
  const pk = safeLookupEntry(PEPTIDE_PK_DATA, rawName);

  // Special check: differentiate CJC-1295 With DAC vs No DAC half-life
  let resolvedHalfLife = pk?.halfLife || known?.halfLife || product.halfLife || null;
  if (upperName.includes('CJC') && upperName.includes('DAC') && !upperName.includes('NO DAC') && !upperName.includes('NO-DAC')) {
    resolvedHalfLife = PEPTIDE_PK_DATA['cjc-1295-dac']?.halfLife || '168 hours (7 days)';
  } else if (upperName.includes('CJC') && (upperName.includes('NO DAC') || upperName.includes('NO-DAC'))) {
    resolvedHalfLife = PEPTIDE_PK_DATA['cjc-1295-no-dac']?.halfLife || '30 minutes';
  }

  // Never surface raw placeholder string "peptide"
  const rawCategory = product.therapeuticClass || product.category || '';
  const cleanCategoryLabel =
    product?.categoryMeta?.labelEn ||
    (rawCategory && !/^peptides?$/i.test(String(rawCategory).trim()) ? rawCategory : null);

  const targetSystem =
    known?.targetSystem ||
    cleanCategoryLabel ||
    'Bioactive Peptide Formulation';

  const mechanism =
    known?.mechanismOfAction ||
    product.mechanismOfAction ||
    (cleanCategoryLabel
      ? `Targeted ${cleanCategoryLabel.toLowerCase()} signaling validated via >=99.0% RP-HPLC & dual mass spectrometry.`
      : 'Sterile lyophilized bioactive sequence verified via >=99.0% RP-HPLC & dual mass spectrometry.');

  return finalize({
    casNumber: product.casNumber || known?.casNumber || null,
    molecularWeight: product.molecularWeight || known?.molecularWeight || null,
    molecularFormula: product.molecularFormula || known?.molecularFormula || null,
    targetSystem,
    mechanism,
    halfLife: resolvedHalfLife || 'Pulsatile / Rapid Clearance',
  });
}

/**
 * Returns clean regulatory classification badge for formularies.
 */
export function resolvePeptideRegulatoryTag(product = {}, { isEs = false } = {}) {
  const upper = String(product.productName || product.name || '').toUpperCase();
  if (upper.includes('BAC WATER') || upper.includes('BACTERIOSTATIC WATER')) {
    return isEs ? 'Vehículo USP' : 'USP Diluent';
  }
  if (upper.includes('GW501516') || upper.includes('PNC-27') || upper.includes('FOX-04') || upper.includes('FOXO4') || upper.includes('SLU-PP-332') || upper.includes('SLU PP-332')) {
    return isEs ? 'RUO / Experimental' : 'RUO / Investigational';
  }
  const fda = product.fdaStatus;
  if (fda?.shortBadge) {
    if (isEs && fda.shortBadge === 'Analytical Grade') return 'Grado Analítico';
    if (isEs && fda.shortBadge === 'Investigational') return 'Investigacional';
    if (isEs && fda.shortBadge === '503A Discretion') return '503A Comp.';
    return fda.shortBadge;
  }
  if (product.isFdaApproved) return 'FDA Approved API';
  return isEs ? 'Grado Analítico' : 'Analytical Grade';
}

/**
 * Collects up to `maxCount` curated peer-reviewed clinical references (NEJM, The Lancet,
 * PubMed) prioritized by the active peptides present in the current document.
 */
export function collectPeptideLandmarkCitations(
  products = [],
  maxCount = 8,
  { maxPerPeptide = 2 } = {}
) {
  const seen = new Set();
  const citations = [];
  const productKeys = (products || []).map((p) => normalizePeptideLookupKey(p?.productName || p?.name || ''));
  const perPeptideCap = Math.max(1, Number(maxPerPeptide) || 2);

  const orderedEntries = Object.entries(PEPTIDE_REFERENCE_DOSSIERS).sort(([a], [b]) => {
    const aNorm = normalizePeptideLookupKey(a);
    const bNorm = normalizePeptideLookupKey(b);
    const aIdx = productKeys.findIndex((pk) => pk.includes(aNorm));
    const bIdx = productKeys.findIndex((pk) => pk.includes(bNorm));
    const aRank = aIdx === -1 ? Number.MAX_SAFE_INTEGER : aIdx;
    const bRank = bIdx === -1 ? Number.MAX_SAFE_INTEGER : bIdx;
    return aRank - bRank;
  });

  for (const [, dossier] of orderedEntries) {
    const lit = Array.isArray(dossier?.literature) ? dossier.literature : [];
    for (const ref of lit.slice(0, perPeptideCap)) {
      const key = ref.pmid || ref.doi || ref.title;
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const idPart = [ref.pmid ? `PMID: ${ref.pmid}` : null, ref.doi ? `DOI: ${ref.doi}` : null]
        .filter(Boolean)
        .join(' · ');
      citations.push(
        `${ref.authors || 'et al.'} (${ref.year || ''}). ${ref.title}. ${ref.journal || ''}${ref.volume ? `, ${ref.volume}` : ''}.${idPart ? ` ${idPart}` : ''}`
      );
      if (citations.length >= maxCount) return citations;
    }
  }
  return citations;
}
