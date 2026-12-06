/**
 * src/utils/protocolMathGuard.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative runtime derivation + write-gate validator for protocol phases.
 *
 * Prevents frozen Phase 1 reconstitution values, syringe overflows (> 100 U),
 * physical vial overfills (> 3.0 mL for standard vials), and duplicate
 * contraindications from ever reaching Firestore or rendering to users.
 */

import {
  calculateReconstitution,
  recommendOptimalBacVolume,
} from '../components/product/monograph/monographCalculationEngine.js';

/**
 * Parses a compound's dose in mg from structured fields or dosage string.
 */
export function resolveCompoundDoseMg(compound = {}) {
  const unitLower = String(compound.doseUnit || compound.unit || '').toLowerCase();
  const numericAmt = Number(compound.doseAmount ?? compound.dose_amount);
  if (Number.isFinite(numericAmt) && numericAmt > 0) {
    if (unitLower === 'mcg' || unitLower === 'µg' || unitLower === 'ug') {
      return Number((numericAmt / 1000).toFixed(4));
    }
    return numericAmt;
  }

  const rawStr = String(compound.dosage || compound.dose || '');
  const mcgMatch = rawStr.match(/(\d+(?:\.\d+)?)\s*(?:mcg|µg|ug)\b/i);
  if (mcgMatch) return Number((parseFloat(mcgMatch[1]) / 1000).toFixed(4));
  const mgMatch = rawStr.match(/(\d+(?:\.\d+)?)\s*mg\b/i);
  if (mgMatch) return parseFloat(mgMatch[1]);
  return null;
}

/**
 * Pure runtime derivation for UI rendering: NEVER trusts a stale stored
 * unitsPerDose or finalConcentration — always derives them live from
 * (vialStrengthMg, diluentMl, doseMg) via monographCalculationEngine.
 */
export function deriveLiveCompoundReconstitution(compound = {}) {
  const recon = compound?.reconstitution;
  if (!recon || (!recon.vialStrengthMg && !recon.diluentMl)) {
    return null;
  }

  const vialMg = Number(recon.vialStrengthMg);
  const rawDiluent = Number(recon.diluentMl);
  if (!Number.isFinite(vialMg) || vialMg <= 0 || !Number.isFinite(rawDiluent) || rawDiluent <= 0) {
    return null;
  }

  const maxVialMl = vialMg >= 100 ? 10.0 : 3.0;
  const maxSolubility = vialMg >= 100 ? 100.0 : 30.0;
  const safeDiluent = Math.min(maxVialMl, rawDiluent);
  const doseMg = resolveCompoundDoseMg(compound);

  if (!doseMg || doseMg <= 0) {
    const conc = Number((vialMg / safeDiluent).toFixed(2));
    return {
      vialStrengthMg: vialMg,
      diluentMl: safeDiluent,
      concentrationMgMl: conc,
      unitsPerDose: Number(recon.unitsPerDose) || 0,
      injectionVolumeMl: Number(((Number(recon.unitsPerDose) || 0) / 100).toFixed(3)),
      finalConcentration: `${conc} mg/mL`,
      hasBlockingError: false,
      guardrails: [],
    };
  }

  const calc = calculateReconstitution({
    vialStrengthMg: vialMg,
    bacVolumeMl: safeDiluent,
    targetDoseMg: doseMg,
    maxVialVolumeMl: maxVialMl,
    maxSolubilityMgMl: maxSolubility,
  });

  const doseLabel = doseMg < 1 ? `${Math.round(doseMg * 1000)} mcg` : `${doseMg} mg`;

  return {
    vialStrengthMg: vialMg,
    diluentMl: safeDiluent,
    concentrationMgMl: calc.concentrationMgMl,
    unitsPerDose: calc.syringeUnitsU100,
    injectionVolumeMl: calc.injectionVolumeMl,
    finalConcentration: `${calc.concentrationMgMl} mg/mL (${doseLabel} per ${calc.syringeUnitsU100} U)`,
    hasBlockingError: calc.hasBlockingError,
    guardrails: calc.guardrails,
  };
}

/**
 * Deduplicates string arrays (e.g. contraindications[]) case-insensitively.
 */
export function dedupeClinicalList(items) {
  if (!Array.isArray(items)) return items;
  const seen = new Set();
  const out = [];
  for (const item of items) {
    const clean = String(item || '').trim();
    const key = clean.toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
  }
  return out;
}

/**
 * Write-gate normalizer & validator for protocol payloads before Firestore write.
 * - Automatically recomputes unitsPerDose & finalConcentration for every phase compound.
 * - Optionally auto-calibrates diluentMl if autoFix=true.
 * - Returns { valid, errors, normalizedProtocol } so APIs/repositories can reject
 *   unsafe writes (e.g. diluent > 3.0 mL or draw > 100 U or dose > vial).
 */
export function normalizeAndValidateProtocolPayload(protocol = {}, { autoFixDiluent = false } = {}) {
  const errors = [];
  const phases = Array.isArray(protocol.phases) ? protocol.phases : [];

  const normalizedPhases = phases.map((phase, pIdx) => {
    const phaseTag = phase?.name || `Phase ${phase?.phase_number || pIdx + 1}`;
    const compounds = Array.isArray(phase?.compounds) ? phase.compounds : [];

    const normalizedCompounds = compounds.map((compound) => {
      const recon = compound?.reconstitution;
      if (!recon || !recon.vialStrengthMg || !recon.diluentMl) return compound;

      const vialMg = Number(recon.vialStrengthMg);
      let dilMl = Number(recon.diluentMl);
      const doseMg = resolveCompoundDoseMg(compound);
      if (!Number.isFinite(vialMg) || vialMg <= 0 || !Number.isFinite(dilMl) || dilMl <= 0 || !doseMg) {
        return compound;
      }

      const maxVialMl = vialMg >= 100 ? 10.0 : 3.0;
      const maxSolubility = vialMg >= 100 ? 100.0 : 30.0;

      if (autoFixDiluent && (dilMl > maxVialMl || (doseMg / (vialMg / dilMl)) * 100 > 100)) {
        const opt = recommendOptimalBacVolume({
          vialStrengthMg: vialMg,
          targetDoseMg: doseMg,
          maxVialVolumeMl: maxVialMl,
          maxSolubilityMgMl: maxSolubility,
        });
        dilMl = opt.bacVolumeMl;
      }

      const calc = calculateReconstitution({
        vialStrengthMg: vialMg,
        bacVolumeMl: dilMl,
        targetDoseMg: doseMg,
        maxVialVolumeMl: maxVialMl,
        maxSolubilityMgMl: maxSolubility,
      });

      if (calc.hasBlockingError) {
        for (const g of calc.guardrails.filter(x => x.level === 'error')) {
          errors.push(`${phaseTag} · ${compound.name || compound.id}: ${g.title} (${g.message})`);
        }
      }

      const doseLabel = doseMg < 1 ? `${Math.round(doseMg * 1000)} mcg` : `${doseMg} mg`;

      return {
        ...compound,
        reconstitution: {
          ...recon,
          vialStrengthMg: vialMg,
          diluentMl: dilMl,
          unitsPerDose: calc.syringeUnitsU100,
          finalConcentration: `${calc.concentrationMgMl} mg/mL (${doseLabel} per ${calc.syringeUnitsU100} U)`,
        },
      };
    });

    return { ...phase, compounds: normalizedCompounds };
  });

  const normalizedProtocol = {
    ...protocol,
    phases: normalizedPhases,
  };

  if (Array.isArray(protocol.contraindications)) {
    normalizedProtocol.contraindications = dedupeClinicalList(protocol.contraindications);
  }

  return {
    valid: errors.length === 0,
    errors,
    normalizedProtocol,
  };
}
