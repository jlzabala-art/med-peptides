/**
 * peptideMonographAdapter.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical Peptide Clinical & Molecular Enrichment Adapter (SSOT).
 *
 * Unifies preloaded clinical/molecular repositories without duplicating data:
 *   - KNOWN_PEPTIDE_DATA       (CAS, MW, Formula, PubChem CID, MOA, Sequence, t½)
 *   - PEPTIDE_PK_DATA          (Half-life, steady-state, PK notes)
 *   - resolvePeptideStructure  (PDB IDs, PubChem 3D CIDs, SMILES, blend notes)
 *   - getPeptideClinicalSummary (Therapeutic target, indication, MOA EN/ES)
 *   - matchClinicalBenchmark   (Titration steps, cadence, weekly frequency)
 *   - VIAL_DOSE_SPECS          (Per-vial target doses for U-100 calculations)
 *   - calculateTotalMg         (Exact blend active mg sum across `+` stacks)
 *   - getFdaPeptideStatus      (Regulatory classification & reference brand)
 *
 * Safe for both Server Components / API routes (PDFs) and Client Components.
 * Enforces Rule #73: zero internal supplier names or cost fields are emitted.
 */

import { KNOWN_PEPTIDE_DATA } from '../../utils/knownPeptideData.js';
import { PEPTIDE_PK_DATA } from '../../data/peptidePharmacokinetics.js';
import { resolvePeptideStructure } from '../../constants/peptideStructureMap.js';
import { getPeptideClinicalSummary } from '../../constants/peptidePharmacology.js';
import { matchClinicalBenchmark } from '../../utils/clinicalDosingEngine.js';
import { VIAL_DOSE_SPECS } from '../../utils/vialReconstitutionMath.js';
import { calculateTotalMg } from '../../utils/calculateTotalMg.js';
import { parseMgFromPresentation } from '../../utils/reconstitutionBaseline.js';
import { getFdaPeptideStatus } from '../../data/fdaPeptidesRegistry.js';
import { scrubSupplierText } from '../supplierSanitizer.js';

function cleanCandidateKey(raw = '') {
  return String(raw || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|ug|iu|ml|g)\b/gi, ' ')
    .replace(/\b(?:vial|lyophilized|sterile|pen|cartridge|spray|nasal|capsule|tablets?|oral|sublingual|kit|lotusland)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function compactKey(raw = '') {
  return String(raw || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findDictionaryEntry(dict = {}, candidates = []) {
  if (!dict || typeof dict !== 'object') return { key: null, entry: null };

  const entries = Object.entries(dict);
  for (const raw of candidates) {
    if (!raw) continue;
    const lowered = String(raw).toLowerCase().trim();
    const cleaned = cleanCandidateKey(raw);
    const compacted = compactKey(cleaned || lowered);

    if (dict[lowered]) return { key: lowered, entry: dict[lowered] };
    if (dict[cleaned]) return { key: cleaned, entry: dict[cleaned] };

    for (const [k, v] of entries) {
      const kComp = compactKey(k);
      if (kComp && compacted && (compacted === kComp || compacted.startsWith(kComp) || kComp.startsWith(compacted))) {
        return { key: k, entry: v };
      }
    }
  }

  // Secondary word-boundary substring pass (avoids false hits on short keys)
  for (const raw of candidates) {
    const compacted = compactKey(cleanCandidateKey(raw));
    if (!compacted || compacted.length < 3) continue;
    for (const [k, v] of entries) {
      const kComp = compactKey(k);
      if (kComp.length >= 4 && compacted.includes(kComp)) {
        return { key: k, entry: v };
      }
    }
  }

  return { key: null, entry: null };
}

/**
 * Parses single or multi-component peptide vial strength into total active mg
 * and structured individual components (e.g. "10 mg + 10 mg + 75 mg" -> 95 mg).
 */
export function parsePresentationStrength(val, fallback = 10) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'number' && Number.isFinite(val)) return val > 0 ? val : fallback;

  const str = String(val).trim();
  const totalFromUtil = calculateTotalMg(str);
  if (totalFromUtil && Number.isFinite(totalFromUtil) && totalFromUtil > 0) {
    return Number(totalFromUtil.toFixed(4));
  }

  const baselineParsed = parseMgFromPresentation(str);
  if (baselineParsed && Number.isFinite(baselineParsed) && baselineParsed > 0) {
    return baselineParsed;
  }

  return fallback;
}

/**
 * Extracts individual blend components when a product contains multiple actives
 * (e.g., GLOW: BPC-157 10 mg + TB-500 10 mg + GHK-Cu 75 mg).
 */
export function extractBlendComponents(product = {}, strengthLabel = '') {
  const titleStr = String(product?.canonicalName || product?.name || '');
  const doseStr = String(strengthLabel || product?.strength || product?.variants?.[0]?.dosage || '');

  const parenMatch = titleStr.match(/\(([^)]+)\)/);
  const nameTokens = parenMatch
    ? parenMatch[1].split(/[+/]/).map((s) => s.trim()).filter(Boolean)
    : titleStr.split('+').map((s) => s.trim()).filter(Boolean);

  const doseParts = doseStr.split('+').map((s) => s.trim()).filter(Boolean);
  if (doseParts.length <= 1) return [];

  return doseParts.map((part, idx) => {
    const mg = parsePresentationStrength(part, 0);
    return {
      label: nameTokens[idx] || `Active ${idx + 1}`,
      rawDose: part,
      mg,
    };
  });
}

function resolveBlendClinicalProfile(candidates = [], isEs = false) {
  const joined = candidates.map((c) => String(c || '').toLowerCase()).join(' ');
  const isKlow = /\bklow\b/.test(joined) || (joined.includes('bpc') && joined.includes('ghk') && joined.includes('kpv'));
  const isGlow = /\bglow\b/.test(joined) || (joined.includes('bpc') && joined.includes('tb') && joined.includes('ghk'));

  if (!isGlow && !isKlow) return null;

  return {
    key: isKlow ? 'klow' : 'glow',
    genericName: isKlow
      ? 'BPC-157 / TB-500 / GHK-Cu / KPV Quad Regenerative Stack'
      : 'BPC-157 / TB-500 / GHK-Cu Triple Regenerative Stack',
    halfLife: '1 – 96 h (multi-component kinetics: GHK-Cu ~1–2h · BPC-157 ~4–6h · TB-500 up to ~96h)',
    timesPerWeek: 7,
    cadence: isEs ? 'Diario o 5 días ON / 2 días OFF (ciclo de 4–8 semanas)' : 'Daily or 5 days ON / 2 days OFF (4–8 week cycle)',
    dosePresetsMg: isKlow ? [0.5, 1.0, 1.5, 2.0, 2.5] : [0.5, 1.0, 1.5, 2.0, 2.5],
    defaultDoseMg: 1.5,
    dosingWindow: isEs
      ? 'Administración subcutánea 1×/día (mañana o noche) por ciclos de 4–8 semanas; calcular volumen exacto U-100 según la concentración combinada total (95 mg / 3.0 mL)'
      : 'Once-daily subcutaneous administration (morning or evening) across 4–8 week regenerative cycles; calibrate exact U-100 draw against total combined blend strength (95 mg / 3.0 mL)',
  };
}

/**
 * Resolves unified clinical, chemical, PK, structural, and dosing metadata for
 * any Lotusland or catalog peptide / multi-peptide blend.
 */
export function resolvePeptideMonographProfile(product = {}, slug = '', lang = 'en') {
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  const resolvedSlug = String(slug || product?.slug || product?.id || '').trim();
  const displayName = String(product?.canonicalName || product?.name || resolvedSlug || 'Peptide').trim();

  const candidates = [
    resolvedSlug,
    product?.slug,
    product?.canonicalName,
    product?.name,
    product?.genericName,
    product?.scientificName,
    product?.id,
  ].filter(Boolean);

  const { key: knownKey, entry: known } = findDictionaryEntry(KNOWN_PEPTIDE_DATA, candidates);
  const { entry: pk } = findDictionaryEntry(PEPTIDE_PK_DATA, candidates);
  const structure = resolvePeptideStructure(product, resolvedSlug);
  const clinicalSummary = getPeptideClinicalSummary(displayName || resolvedSlug, product?.category || '', isEs ? 'es' : 'en');
  const blendProfile = resolveBlendClinicalProfile(candidates, isEs);
  const isBlend = Boolean(
    blendProfile ||
    product?.isBlend ||
    /\+|\b(blend|stack|glow|klow|wolverine|cagrisema)\b/i.test(`${displayName} ${product?.variants?.[0]?.dosage || ''}`)
  );

  const benchmark = matchClinicalBenchmark(knownKey || resolvedSlug || displayName);
  const { entry: vialSpec } = findDictionaryEntry(VIAL_DOSE_SPECS, [knownKey, resolvedSlug, displayName]);
  const fdaStatus = getFdaPeptideStatus(resolvedSlug || knownKey || displayName);

  // Convert clinical benchmark steps to mg for UI dose preset buttons
  let dosePresetsMg = null;
  if (blendProfile?.dosePresetsMg) {
    dosePresetsMg = blendProfile.dosePresetsMg;
  } else if (Array.isArray(benchmark?.steps) && benchmark.steps.length > 0) {
    const unit = String(benchmark.unit || 'mg').toLowerCase();
    const mapped = benchmark.steps
      .map((st) => Number((unit === 'mcg' ? st / 1000 : st).toFixed(4)))
      .filter((n) => Number.isFinite(n) && n > 0);
    if (mapped.length > 0) dosePresetsMg = mapped;
  } else if (vialSpec?.targetMg) {
    const t = vialSpec.targetMg;
    dosePresetsMg = [
      Number((t * 0.5).toFixed(3)),
      t,
      Number((t * 1.5).toFixed(3)),
      Number((t * 2).toFixed(3)),
    ];
  } else {
    dosePresetsMg = [0.25, 0.5, 1.0, 1.5, 2.0, 2.5];
  }

  const defaultDoseMg = blendProfile?.defaultDoseMg || dosePresetsMg[0] || 1.0;

  // Parenthetical generic fallback without duplicating primary title
  const parenMatch = displayName.match(/\(([^)]+)\)/);
  const parenGeneric = parenMatch ? parenMatch[1].trim() : '';

  const genericName =
    product?.scientificName ||
    product?.chemical_name ||
    product?.genericName ||
    blendProfile?.genericName ||
    (parenGeneric && parenGeneric.toLowerCase() !== displayName.toLowerCase() ? parenGeneric : '') ||
    (fdaStatus?.canonicalName || '') ||
    '';

  const targetSystem =
    (isEs && (product?.targetSystem_es || product?.mechanism_of_action_es)) ||
    product?.targetSystem ||
    product?.mechanism_of_action ||
    known?.targetSystem ||
    clinicalSummary?.target ||
    '';

  const pharmacologicalSummary =
    (isEs && (product?.clinical_overview_es || product?.description_es || product?.overview_summary_es)) ||
    product?.overview_summary ||
    product?.summary ||
    product?.clinical_overview ||
    product?.description ||
    product?.desc ||
    clinicalSummary?.indication ||
    known?.mechanismOfAction ||
    '';

  const mechanismOfAction =
    (isEs && product?.moa_es) ||
    product?.mechanismOfAction ||
    product?.moa ||
    clinicalSummary?.moa ||
    known?.mechanismOfAction ||
    '';

  const halfLife =
    product?.eliminationHalfLife ||
    product?.halfLife ||
    product?.pharmacokinetics?.half_life ||
    product?.molecular?.halfLife ||
    product?.scientificData?.halfLife ||
    blendProfile?.halfLife ||
    pk?.halfLife ||
    known?.halfLife ||
    clinicalSummary?.halfLife ||
    null;

  const clinicalDosingWindow =
    (isEs && (product?.clinicalDosingWindow_es || product?.missedDoseRule_es)) ||
    product?.clinicalDosingWindow ||
    product?.missedDoseRule ||
    blendProfile?.dosingWindow ||
    (benchmark ? `${benchmark.cadence}${benchmark.timing ? ` · ${benchmark.timing}` : ''}` : null);

  const coa = product?.coaData || {};
  const rawMw = coa.theoreticalMass || product?.molecularWeight || product?.molecular?.molecularWeight || structure?.molecularWeight || known?.molecularWeight || null;
  const molecularWeight = rawMw
    ? (/(?:da|g\/mol)/i.test(String(rawMw)) ? String(rawMw) : `${rawMw} g/mol`)
    : null;

  const molecularFormula =
    coa.molecularFormula ||
    product?.molecularFormula ||
    product?.formula ||
    product?.molecular?.molecularFormula ||
    structure?.molecularFormula ||
    known?.molecularFormula ||
    null;

  const casNumber =
    coa.casNumber ||
    product?.casNumber ||
    product?.cas ||
    product?.molecular?.casNumber ||
    known?.casNumber ||
    fdaStatus?.casNumber ||
    null;

  const sequence =
    product?.sequence ||
    product?.aminoAcidSequence ||
    known?.sequence ||
    structure?.sequenceNote ||
    null;

  const pubchemCid = product?.pubchemCid || known?.pubchemCid || structure?.pubchemCid || null;
  const pdbId = product?.pdbId || structure?.pdbId || null;

  // Rule #73: never leak raw internal supplier names in public analytical lab display
  const rawLabName = coa.labName || coa.testingLaboratory || product?.testingLaboratory || '';
  const sanitizedLabName = scrubSupplierText(rawLabName);
  const safeTestingLabName = sanitizedLabName && sanitizedLabName.length > 2
    ? sanitizedLabName
    : 'ISO/IEC 17025 Analytical Testing Laboratory';

  return {
    resolvedSlug,
    knownKey,
    isBlend,
    genericName,
    targetSystem,
    pharmacologicalSummary,
    mechanismOfAction,
    primaryIndication:
      (isEs && (product?.objective_es || product?.primaryIndication_es)) ||
      product?.primaryIndication ||
      product?.indication ||
      product?.objective ||
      clinicalSummary?.indication ||
      '',
    halfLife,
    steadyState: product?.pharmacokinetics?.steady_state || pk?.steadyState || null,
    pkNotes: product?.pharmacokineticsSummary || pk?.notes || null,
    clinicalDosingWindow,
    timesPerWeek: blendProfile?.timesPerWeek || benchmark?.timesPerWeek || 7,
    dosePresetsMg,
    defaultDoseMg,
    benchmark,
    vialSpec,
    fdaStatus,
    structure,
    molecularWeight,
    molecularFormula,
    casNumber,
    sequence,
    pubchemCid,
    pdbId,
    safeTestingLabName,
  };
}
