/**
 * monographCalculationEngine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative Single Source of Truth for Clinical Dosing, Diluent Calculation,
 * Syringe Volumetrics, and Multi-Week Procurement Forecasting.
 *
 * Adheres strictly to:
 * - Rule #15 / Section 15: No duplicate or scattered calculation logic.
 * - Single mathematical engine shared across Protocol Workspace, Reconstitution,
 *   Syringe Visualizer, Procurement Matrix, and Treatment Review.
 */

import {
  getReconstitutionBaseline,
  parseMgFromPresentation,
} from '../../../utils/reconstitutionBaseline.js';

export const STANDARD_PRESENTATIONS = Object.freeze([
  { strengthMg: 5, format: 'Lyophilized vial', recommendedBacMl: 1.0, concentrationMgMl: 5.0, maxVialVolumeMl: 3.0, route: 'Subcutaneous', diluentText: '1.0 mL BAC Water', concText: '5.0 mg/mL' },
  { strengthMg: 10, format: 'Lyophilized vial', recommendedBacMl: 2.0, concentrationMgMl: 5.0, maxVialVolumeMl: 3.0, route: 'Subcutaneous', diluentText: '2.0 mL BAC Water', concText: '5.0 mg/mL' },
  { strengthMg: 15, format: 'Lyophilized vial', recommendedBacMl: 3.0, concentrationMgMl: 5.0, maxVialVolumeMl: 3.0, route: 'Subcutaneous', diluentText: '3.0 mL BAC Water', concText: '5.0 mg/mL' },
  { strengthMg: 20, format: 'Lyophilized vial', recommendedBacMl: 2.0, concentrationMgMl: 10.0, maxVialVolumeMl: 3.0, route: 'Subcutaneous', diluentText: '2.0 mL BAC Water', concText: '10.0 mg/mL' },
  { strengthMg: 30, format: 'Lyophilized vial', recommendedBacMl: 2.0, concentrationMgMl: 15.0, maxVialVolumeMl: 3.0, route: 'Subcutaneous', diluentText: '2.0 mL BAC Water', concText: '15.0 mg/mL' },
  { strengthMg: 40, format: 'Lyophilized vial', recommendedBacMl: 2.0, concentrationMgMl: 20.0, maxVialVolumeMl: 3.0, route: 'Subcutaneous', diluentText: '2.0 mL BAC Water', concText: '20.0 mg/mL' },
  { strengthMg: 60, format: 'Lyophilized vial', recommendedBacMl: 2.0, concentrationMgMl: 30.0, maxVialVolumeMl: 3.0, route: 'Subcutaneous', diluentText: '2.0 mL BAC Water', concText: '30.0 mg/mL' },
]);

/**
 * Recommends an ergonomic BAC Water volume (in 0.5 mL increments) that respects
 * physical vial capacity, solubility ceiling, and syringe capacity while aiming
 * for clean U-100 syringe graduations (multiples of 5 U inside 15–50 U).
 */
export function recommendOptimalBacVolume({
  vialStrengthMg = 10,
  targetDoseMg = 2.5,
  maxVialVolumeMl = 3.0,
  maxSolubilityMgMl = 30.0,
  syringeCapacityMl = 1.0,
} = {}) {
  const vMg = Math.max(0.1, Number(vialStrengthMg) || 10);
  const dMg = Math.max(0.01, Number(targetDoseMg) || 1.0);
  const effectiveMaxVialMl = vMg >= 100 ? Math.max(5.0, maxVialVolumeMl) : maxVialVolumeMl;

  const candidates = [];
  for (let vol = 0.5; vol <= effectiveMaxVialMl + 1e-9; vol = Number((vol + 0.5).toFixed(1))) {
    const conc = vMg / vol;
    const drawMl = dMg / conc;
    const units = drawMl * 100;
    const withinSyringe = drawMl <= syringeCapacityMl + 1e-9;
    const withinSolubility = conc <= maxSolubilityMgMl + 1e-9;
    const isCleanMultipleOf5 = Math.abs(units - Math.round(units / 5) * 5) < 0.05;
    const isInteger = Math.abs(units - Math.round(units)) < 0.05;

    let score = 0;
    if (withinSyringe) score += 100;
    if (withinSolubility) score += 80;
    if (conc <= maxSolubilityMgMl * 0.75) score += 12; // Prefer comfortable solubility margin over ceiling
    if (units >= 25 && units <= 50) score += 65; // Sweet spot: high resolution without excessive volume
    else if (units >= 15 && units <= 50) score += 55;
    else if (units >= 10 && units <= 80) score += 35;
    else if (units >= 5 && units <= 100) score += 15;
    if (isCleanMultipleOf5) score += 25;
    else if (isInteger) score += 10;
    // Prefer moderate volumes (1.5–2.5 mL) to minimize overpressure in 3 mL vials
    if (vol >= 1.5 && vol <= 2.5) score += 10;
    else if (vol >= 1.0 && vol <= 3.0) score += 5;

    candidates.push({
      bacVolumeMl: vol,
      concentrationMgMl: Number(conc.toFixed(2)),
      syringeUnitsU100: Number(units.toFixed(1)),
      score,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  return candidates[0] || { bacVolumeMl: Math.min(2.0, effectiveMaxVialMl), concentrationMgMl: Number((vMg / Math.min(2.0, effectiveMaxVialMl)).toFixed(2)), syringeUnitsU100: 0, score: 0 };
}

/**
 * Calculates accurate clinical reconstitution parameters + physical & USP <797> guardrails.
 * @param {number} vialStrengthMg - Total API in the vial (e.g. 5, 10, 15, 20, 30, 40, 60)
 * @param {number} bacVolumeMl - Diluent volume added (e.g. 1.0, 2.0, 3.0)
 * @param {number} targetDoseMg - Clinical target dose per administration (e.g. 2.5)
 * @param {number} [maxVialVolumeMl=3.0] - Physical vial capacity (3.0 mL for standard 2R/3R vials)
 * @param {number} [maxSolubilityMgMl=30.0] - Recommended upper concentration ceiling (mg/mL)
 * @param {number} [syringeCapacityMl=1.0] - Selected U-100 syringe capacity (0.3, 0.5, or 1.0 mL)
 * @param {number} [dosesPerWeek=1] - Administration frequency per week (for USP <797> 28-day check)
 * @param {number} [stabilityDays=28] - Beyond-use sterility window in days after first puncture
 */
export function calculateReconstitution({
  vialStrengthMg = 10,
  bacVolumeMl = 2.0,
  targetDoseMg = 1.25,
  maxVialVolumeMl = 3.0,
  maxSolubilityMgMl = 30.0,
  syringeCapacityMl = 1.0,
  dosesPerWeek = 1,
  stabilityDays = 28,
}) {
  const safeStrength = Math.max(0.1, Number(vialStrengthMg) || 10);
  const safeBac = Math.max(0.1, Number(bacVolumeMl) || 2.0);
  const safeDose = Math.max(0.01, Number(targetDoseMg) || 1.25);
  const effectiveMaxVialMl = safeStrength >= 100 ? Math.max(5.0, Number(maxVialVolumeMl) || 5.0) : (Number(maxVialVolumeMl) || 3.0);
  const safeSyringeMl = Math.max(0.3, Number(syringeCapacityMl) || 1.0);
  const maxSyringeUnits = Math.round(safeSyringeMl * 100);

  // Authoritative math
  const concentrationMgMl = safeStrength / safeBac;
  const injectionVolumeMl = safeDose / concentrationMgMl;
  const syringeUnitsExact = Number((injectionVolumeMl * 100).toFixed(1));
  const syringeUnitsRounded = Math.round(syringeUnitsExact);
  const showDecimalUnits = syringeUnitsExact < 20 && Math.abs(syringeUnitsExact - syringeUnitsRounded) >= 0.1;
  const displayUnitsValue = showDecimalUnits ? syringeUnitsExact : syringeUnitsRounded;

  const dosesPerVial = Math.floor(safeStrength / safeDose);
  const unusedVialMg = Number((safeStrength - (dosesPerVial * safeDose)).toFixed(2));

  // Clinical & Physical Guardrails
  const guardrails = [];

  if (safeDose > safeStrength) {
    guardrails.push({
      level: 'error',
      code: 'DOSE_EXCEEDS_VIAL',
      title: 'Dose exceeds vial content',
      message: `Target dose (${safeDose} mg) exceeds total peptide in this vial (${safeStrength} mg). Select a higher-strength vial to avoid pooling multiple vials.`
    });
  }

  if (safeBac > effectiveMaxVialMl + 1e-9) {
    guardrails.push({
      level: 'error',
      code: 'VIAL_CAPACITY_EXCEEDED',
      title: 'Exceeds standard vial volume',
      message: `${safeBac.toFixed(1)} mL exceeds the physical capacity of a standard ${effectiveMaxVialMl.toFixed(1)} mL lyophilized vial. Reduce diluent volume to ≤ ${effectiveMaxVialMl.toFixed(1)} mL.`
    });
  }

  if (injectionVolumeMl > safeSyringeMl + 1e-9) {
    guardrails.push({
      level: 'error',
      code: 'SYRINGE_OVERFLOW',
      title: `Exceeds ${safeSyringeMl} mL (${maxSyringeUnits} U) syringe capacity`,
      message: `Calculated draw (${displayUnitsValue} U / ${injectionVolumeMl.toFixed(2)} mL) exceeds a ${safeSyringeMl} mL U-100 syringe. Use less BAC water, a larger syringe, or a higher-strength vial.`
    });
  }

  if (syringeUnitsExact > 0 && syringeUnitsExact < 5) {
    guardrails.push({
      level: 'warning',
      code: 'LOW_PRECISION_DRAW',
      title: 'Very small draw volume (< 5 U)',
      message: `Drawing ${syringeUnitsExact} U increases dosing error due to syringe dead space. Add more BAC water or use a 0.3 mL U-100 syringe (or lower-strength vial).`
    });
  } else if (showDecimalUnits) {
    guardrails.push({
      level: 'info',
      code: 'NON_INTEGER_UNITS',
      title: 'Fractional syringe graduation',
      message: `Exact draw is ${syringeUnitsExact} U. Use Auto-Calibrate BAC Water to target a clean multiple of 5 U for easier visual measurement.`
    });
  }

  if (safeStrength < 100 && concentrationMgMl > maxSolubilityMgMl + 1e-9) {
    guardrails.push({
      level: 'warning',
      code: 'HIGH_CONCENTRATION',
      title: 'High concentration / solubility risk',
      message: `${concentrationMgMl.toFixed(1)} mg/mL exceeds the recommended ${maxSolubilityMgMl} mg/mL ceiling. Increase BAC water to reduce viscosity, foaming, or injection-site irritation.`
    });
  }

  const maxWeeksSterile = Math.max(1, stabilityDays / 7);
  const weeksToConsume = dosesPerWeek > 0 ? (dosesPerVial / dosesPerWeek) : 0;
  const maxUsableDosesWithinStability = Math.floor(maxWeeksSterile * dosesPerWeek);
  const discardedMgAfterStability = dosesPerVial > maxUsableDosesWithinStability
    ? Number((safeStrength - (maxUsableDosesWithinStability * safeDose)).toFixed(2))
    : 0;

  if (dosesPerVial > maxUsableDosesWithinStability && dosesPerVial > 0) {
    guardrails.push({
      level: 'warning',
      code: 'USP_797_EXPIRY',
      title: `USP <797> ${stabilityDays}-day beyond-use limit`,
      message: `At ${dosesPerWeek}×/week, this ${safeStrength} mg vial spans ~${weeksToConsume.toFixed(1)} weeks. Multi-dose vials must be discarded after ${stabilityDays} days (~${discardedMgAfterStability} mg unused). Consider a smaller vial strength.`
    });
  }

  const hasBlockingError = guardrails.some(g => g.level === 'error');
  const optimalRecommendation = recommendOptimalBacVolume({
    vialStrengthMg: safeStrength,
    targetDoseMg: safeDose,
    maxVialVolumeMl: effectiveMaxVialMl,
    maxSolubilityMgMl,
    syringeCapacityMl: safeSyringeMl,
  });

  return {
    vialStrengthMg: safeStrength,
    bacVolumeMl: safeBac,
    targetDoseMg: safeDose,
    concentrationMgMl: Number(concentrationMgMl.toFixed(2)),
    concentrationDisplay: `${Number(concentrationMgMl.toFixed(2))} mg/mL`,
    injectionVolumeMl: Number(injectionVolumeMl.toFixed(3)),
    injectionVolumeDisplay: `${Number(injectionVolumeMl.toFixed(2))} mL`,
    syringeUnitsU100: displayUnitsValue,
    syringeUnitsExact,
    syringeUnitsDisplay: `${displayUnitsValue} U`,
    dosesPerVial,
    usableDosesWithinStability: Math.min(dosesPerVial, maxUsableDosesWithinStability),
    unusedVialMg,
    efficiencyPercent: Math.min(100, Math.round(((dosesPerVial * safeDose) / safeStrength) * 100)),
    maxVialVolumeMl: effectiveMaxVialMl,
    syringeCapacityMl: safeSyringeMl,
    maxSyringeUnits,
    weeksToConsume: Number(weeksToConsume.toFixed(1)),
    discardedMgAfterStability,
    guardrails,
    hasBlockingError,
    optimalRecommendation,
  };
}

/**
 * Translates clinical protocol parameters into exact procurement and container counts
 * @param {number} durationWeeks - Total weeks (e.g. 4, 12)
 * @param {number} administrationsPerWeek - Times per week (e.g. 2, 7)
 * @param {number} dosePerAdminMg - Target dose per administration (e.g. 1.25, 0.25)
 * @param {number} preferredVialStrength - Preferred vial strength (default: 10 mg)
 * @param {string} presentation - Delivery presentation ('nasal_spray' | 'prefilled_pen' | 'vial')
 * @param {string|number} selectedStrength - Active selected strength (e.g. '30 mg', '6 mg', 5)
 */
export function calculateProtocolProcurement({
  durationWeeks = 4,
  administrationsPerWeek = 2,
  dosePerAdminMg = 1.25,
  preferredVialStrength = 10,
  presentation = 'vial',
  selectedStrength = null,
  availableVialSizes = null,
  stabilityWeeks = 4,
}) {
  const weeks = Math.max(1, Number(durationWeeks) || 4);
  const freq = Math.max(0.5, Number(administrationsPerWeek) || 2);
  const dose = Math.max(0.01, Number(dosePerAdminMg) || 1.25);

  const totalAdministrations = Math.round(weeks * freq);
  const totalApiRequiredMg = Number((totalAdministrations * dose).toFixed(2));

  const presNorm = String(presentation || '').toLowerCase();
  const isNasal = presNorm.includes('nasal') || presNorm.includes('spray');
  const isPen = presNorm.includes('pen') || presNorm.includes('cartridge');

  // ── NASAL SPRAY PROCUREMENT CALCULATION ──
  if (isNasal) {
    let bottleMg = 30;
    const strMatch = String(selectedStrength?.name || selectedStrength?.dosage || selectedStrength || '').match(/(\d+)/);
    if (strMatch) {
      const parsed = parseInt(strMatch[1], 10);
      if (parsed > 0) bottleMg = parsed;
    }

    // Determine actual container fill volume (e.g. 4 mL for 30 mg vs 10 mL for 75 mg)
    let containerVolumeMl = 10;
    const volMatch = String(
      selectedStrength?.fill_volume || 
      selectedStrength?.pack_size || 
      selectedStrength?.volume || 
      selectedStrength?.name || 
      selectedStrength?.id || 
      ''
    ).match(/(\d+(?:\.\d+)?)\s*m[lL]/i);

    if (volMatch) {
      containerVolumeMl = parseFloat(volMatch[1]);
    } else if (bottleMg === 30) {
      containerVolumeMl = 4; // Clinical standard for Magenta 30 mg nasal spray
    } else if (bottleMg === 75) {
      containerVolumeMl = 10;
    }

    const actuationVolumeMl = 0.10;
    const totalSpraysPerBottle = Math.max(10, Math.round(containerVolumeMl / actuationVolumeMl));
    const concentrationMgPerMl = Number((bottleMg / containerVolumeMl).toFixed(2));
    const dosePerSprayMg = Number((concentrationMgPerMl * actuationVolumeMl).toFixed(3));
    const dosePerSprayDisplay = dosePerSprayMg < 1 ? `${Math.round(dosePerSprayMg * 1000)} mcg` : `${dosePerSprayMg.toFixed(2)} mg`;

    // Sprays per dose based on target clinical dose vs potency per actuation
    const spraysPerDose = Math.max(1, Math.round(dose / Math.max(0.01, dosePerSprayMg)));
    const totalSpraysRequired = totalAdministrations * spraysPerDose;

    // Must satisfy both API requirements and total physical actuation count
    const bottlesByApi = Math.ceil(totalApiRequiredMg / bottleMg);
    const bottlesBySprays = Math.ceil(totalSpraysRequired / totalSpraysPerBottle);
    const bottleCount = Math.max(1, Math.max(bottlesByApi, bottlesBySprays));

    const totalProvidedApiMg = bottleCount * bottleMg;
    const expectedUnusedMg = Number((totalProvidedApiMg - totalApiRequiredMg).toFixed(2));
    const procurementSummary = `${bottleCount} × ${bottleMg} mg Nasal Spray Bottle${bottleCount > 1 ? 's' : ''} (${containerVolumeMl} mL)`;

    return {
      durationWeeks: weeks,
      administrationsPerWeek: freq,
      dosePerAdminMg: dose,
      totalAdministrations,
      totalSpraysRequired,
      spraysPerDose,
      totalApiRequiredMg,
      formatType: 'nasal_spray',
      unitStrengthMg: bottleMg,
      containerVolumeMl,
      totalSpraysPerBottle,
      concentrationMgPerMl,
      dosePerSprayMg,
      dosePerSprayDisplay,
      totalUnitsCount: bottleCount,
      totalProvidedApiMg,
      expectedUnusedMg,
      procurementSummary,
      recommendedUnits: [{ type: 'nasal_spray', strength: bottleMg, count: bottleCount, volumeMl: containerVolumeMl }],
      recommendedVials: [{ strength: bottleMg, count: bottleCount }], // Backward compatibility
      totalVialCount: bottleCount,
      reasoningText: `${weeks}-week intranasal protocol at ${freq} doses/week (${totalAdministrations} administrations, ~${totalSpraysRequired} metered puffs × ${dosePerSprayDisplay}) requires ${totalApiRequiredMg} mg total API. Fulfilled by ${procurementSummary} (${totalProvidedApiMg} mg total supply${expectedUnusedMg > 0 ? `, ${expectedUnusedMg} mg buffer` : ', exact requirement'}). Zero reconstitution required.`
    };
  }

  // ── PRE-FILLED MULTI-DOSE PEN PROCUREMENT CALCULATION ──
  if (isPen) {
    let penMg = 6;
    const strMatch = String(selectedStrength || '').match(/(\d+)/);
    if (strMatch) {
      const parsed = parseInt(strMatch[1], 10);
      if (parsed > 0) penMg = parsed;
    }

    const penCount = Math.max(1, Math.ceil(totalApiRequiredMg / penMg));
    const totalProvidedApiMg = penCount * penMg;
    const expectedUnusedMg = Number((totalProvidedApiMg - totalApiRequiredMg).toFixed(2));
    const procurementSummary = `${penCount} × ${penMg} mg Multi-Dose Pen${penCount > 1 ? 's' : ''} (3 mL)`;

    return {
      durationWeeks: weeks,
      administrationsPerWeek: freq,
      dosePerAdminMg: dose,
      totalAdministrations,
      totalApiRequiredMg,
      formatType: 'prefilled_pen',
      unitStrengthMg: penMg,
      containerVolumeMl: 3,
      totalUnitsCount: penCount,
      totalProvidedApiMg,
      expectedUnusedMg,
      procurementSummary,
      recommendedUnits: [{ type: 'prefilled_pen', strength: penMg, count: penCount, volumeMl: 3 }],
      recommendedVials: [{ strength: penMg, count: penCount }], // Backward compatibility
      totalVialCount: penCount,
      reasoningText: `${weeks}-week subcutaneous protocol at ${freq} doses/week (${totalAdministrations} total injections × ${dose >= 1 ? `${dose} mg` : `${Math.round(dose * 1000)} mcg`}) requires ${totalApiRequiredMg} mg total API. Fulfilled by ${procurementSummary} (${totalProvidedApiMg} mg total supply${expectedUnusedMg > 0 ? `, ${expectedUnusedMg} mg buffer` : ', exact requirement'}). Accompanied by sterile 31G/32G nano-needles.`
    };
  }

  // ── STANDARD LYOPHILIZED VIAL PROCUREMENT CALCULATION (USP <797> 28-Day Compliant) ──
  const sortedCatalogSizes = Array.isArray(availableVialSizes) && availableVialSizes.length > 0
    ? [...new Set(availableVialSizes.map(Number).filter(n => Number.isFinite(n) && n > 0))].sort((a, b) => a - b)
    : [5, 10, 15, 20, 30, 40, 60];

  const maxWeeksPerVial = Math.max(1, Number(stabilityWeeks) || 4);
  const sterilityVialFloor = Math.ceil(weeks / maxWeeksPerVial);
  const apiPerSterileWindowMg = Number((Math.min(weeks, maxWeeksPerVial) * freq * dose).toFixed(2));

  // Pick the smallest catalog vial that covers one 4-week sterility window (or preferred strength if valid)
  const chosenVialMg = sortedCatalogSizes.find(s => s >= apiPerSterileWindowMg)
    || sortedCatalogSizes.find(s => s === Number(preferredVialStrength))
    || sortedCatalogSizes[sortedCatalogSizes.length - 1]
    || 10;

  const vialsByApi = Math.ceil(totalApiRequiredMg / chosenVialMg);
  const totalCount = Math.max(sterilityVialFloor, vialsByApi);
  const recommendedVials = [{ strength: chosenVialMg, count: totalCount }];

  const totalProvidedApiMg = recommendedVials.reduce((acc, item) => acc + (item.strength * item.count), 0);
  const expectedUnusedMg = Number((totalProvidedApiMg - totalApiRequiredMg).toFixed(2));
  const totalVialCount = recommendedVials.reduce((acc, item) => acc + item.count, 0);

  const procurementSummary = recommendedVials
    .map(v => `${v.count} × ${v.strength} mg vial${v.count > 1 ? 's' : ''}`)
    .join(' + ');

  return {
    durationWeeks: weeks,
    administrationsPerWeek: freq,
    dosePerAdminMg: dose,
    totalAdministrations,
    totalApiRequiredMg,
    formatType: 'vial',
    recommendedVials,
    totalVialCount,
    totalUnitsCount: totalVialCount,
    totalProvidedApiMg,
    expectedUnusedMg,
    procurementSummary,
    reasoningText: `${weeks}-week protocol at ${freq} doses/week (${totalAdministrations} total administrations × ${dose} mg) requires ${totalApiRequiredMg} mg of API. Dispensed as ${procurementSummary} (${totalProvidedApiMg} mg total supply${expectedUnusedMg > 0 ? `, ${expectedUnusedMg} mg buffer` : ', zero wastage'}) respecting USP <797> 28-day multi-dose sterility.`
  };
}

/**
 * Authoritative vial reconstitution matrix display helper for product overview tables.
 * Respects physical 3.0 mL vial capacity for standard vials (< 100 mg) and multi-peptide blends.
 */
export function getMatrixReconstitutionDisplay(strengthName, productName = '') {
  const mg = parseMgFromPresentation(strengthName);
  if (!mg || !Number.isFinite(mg) || mg <= 0) {
    return { volume: '2.0', concentration: '5.0', concDisplay: '5.0 mg/mL', diluentDisplay: '2.0 mL BAC Water' };
  }
  const strLower = String(strengthName || '').toLowerCase();
  const prodLower = String(productName || '').toLowerCase();
  const isBlend =
    strLower.includes('+') ||
    strLower.includes('|') ||
    strLower.includes('/') ||
    prodLower.includes('glow') ||
    prodLower.includes('klow');
  const base = getReconstitutionBaseline(mg, isBlend);
  return {
    volume: base.baseBac.toFixed(1),
    concentration: base.concMgMl.toFixed(1),
    concDisplay: base.conc,
    diluentDisplay: base.diluent,
  };
}
