/**
 * Dynamic per-vial reconstitution & U-100 syringe math calculator.
 * Ensures a 2 mg vial never displays static 5 mg vial math (and vice versa).
 * Pure zero-dependency module safe for client, server, and Node unit tests.
 */

export const VIAL_DOSE_SPECS = {
  bpc157:      { targetMg: 0.25, doseText: '250 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  tb500:       { targetMg: 2.0,  doseText: '2.0 mg',  bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  tirzepatide: { targetMg: 2.5,  doseText: '2.5 mg',  bac: (mg) => (mg >= 30 ? 3.0 : mg >= 10 ? 2.0 : 1.0) },
  semaglutide: { targetMg: 0.25, doseText: '250 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  retatrutide: { targetMg: 1.0,  doseText: '1.0 mg',  bac: (mg) => (mg <= 5 ? 1.0 : 2.0) },
  cjc1295:     { targetMg: 0.1,  doseText: '100 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.5) },
  ipamorelin:  { targetMg: 0.1,  doseText: '100 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.5) },
  tesamorelin: { targetMg: 1.0,  doseText: '1.0 mg',  bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  sermorelin:  { targetMg: 0.2,  doseText: '200 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.5) },
  ss31:        { targetMg: 4.0,  doseText: '4.0 mg',  bac: (mg) => (mg >= 50 ? 2.5 : 2.0) },
  kpv:         { targetMg: 0.25, doseText: '250 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  epithalon:   { targetMg: 1.0,  doseText: '1.0 mg',  bac: (mg) => (mg >= 50 ? 5.0 : 2.0) },
  ghkcu:       { targetMg: 1.0,  doseText: '1.0 mg',  bac: (mg) => (mg >= 50 ? 3.0 : 2.0) },
  motsc:       { targetMg: 5.0,  doseText: '5.0 mg',  bac: (mg) => (mg >= 40 ? 4.0 : 2.0) },
  nad:         { targetMg: 25.0, doseText: '25 mg',   bac: (mg) => (mg >= 500 ? 5.0 : mg >= 100 ? 2.0 : 1.0) },
  selank:      { targetMg: 0.25, doseText: '250 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  semax:       { targetMg: 0.25, doseText: '250 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  aod9604:     { targetMg: 0.3,  doseText: '300 mcg', bac: (mg) => (mg <= 2 ? 1.0 : 2.0) },
  pt141:       { targetMg: 1.25, doseText: '1.25 mg', bac: (mg) => (mg <= 5 ? 1.0 : 2.0) },
};

function fmtNum(val, maxDec = 2) {
  return Number(val.toFixed(maxDec)).toString();
}

export function computeDynamicVialReconstitution(peptideKey, dosageStr = '', productName = '', isEs = false) {
  const combined = `${productName || ''} ${dosageStr || ''}`;
  const isBlend = /\+|\b(blend|stack|glow|klow|total)\b/i.test(combined);
  if (isBlend) {
    return {
      isBlend: true,
      computedForVialMg: null,
      recon: isEs
        ? '2.0 mL Agua BAC · Verificar proporción de cada péptido en Calculadora U-100'
        : '2.0 mL BAC Water · Verify per-peptide ratio in U-100 Calculator',
      syringeCalc: isEs
        ? 'Fórmula combinada: calcular UI exactas según el activo limitante'
        : 'Multi-peptide blend: calculate exact IU by limiting active',
      vialYield: null,
    };
  }

  const mgMatch = String(dosageStr || productName || '').match(/(\d+(?:\.\d+)?)\s*mg\b/i);
  const vialMg = mgMatch ? parseFloat(mgMatch[1]) : null;
  const spec = peptideKey ? VIAL_DOSE_SPECS[peptideKey] : null;
  if (!vialMg || !Number.isFinite(vialMg) || vialMg <= 0 || !spec) {
    return null;
  }

  const maxPhysicalBac = vialMg >= 100 ? 5.0 : 3.0;
  let bacMl = Math.min(maxPhysicalBac, spec.bac(vialMg));
  let concMgPerMl = vialMg / bacMl;
  let drawMl = spec.targetMg / concMgPerMl;
  let drawIu = drawMl * 100;

  // Keep U-100 syringe draw inside an ergonomic, accurate range (5–100 IU) without exceeding vial volume
  if (drawIu > 100 && bacMl > 1.0) {
    bacMl = Math.max(0.5, Number((bacMl / 2).toFixed(2)));
    concMgPerMl = vialMg / bacMl;
    drawMl = spec.targetMg / concMgPerMl;
    drawIu = drawMl * 100;
  } else if (drawIu < 5 && bacMl < maxPhysicalBac) {
    bacMl = Math.min(maxPhysicalBac, Number((bacMl * 2).toFixed(2)));
    concMgPerMl = vialMg / bacMl;
    drawMl = spec.targetMg / concMgPerMl;
    drawIu = drawMl * 100;
  }

  const dosesPerVial = vialMg / spec.targetMg;
  const dosesLabel = dosesPerVial >= 1
    ? (Number.isInteger(dosesPerVial) ? String(dosesPerVial) : fmtNum(dosesPerVial, 1))
    : fmtNum(dosesPerVial, 2);

  return {
    isBlend: false,
    computedForVialMg: vialMg,
    bacMl,
    concMgPerMl,
    drawIu,
    dosesPerVial,
    recon: isEs
      ? `${fmtNum(bacMl, 1)} mL Agua BAC → ${fmtNum(concMgPerMl, 2)} mg/mL (vial ${fmtNum(vialMg, 2)} mg)`
      : `${fmtNum(bacMl, 1)} mL BAC Water → ${fmtNum(concMgPerMl, 2)} mg/mL (${fmtNum(vialMg, 2)} mg vial)`,
    syringeCalc: isEs
      ? `${fmtNum(drawIu, 1)} UI (${fmtNum(drawMl, 3)} mL) = ${spec.doseText} en jeringa U-100`
      : `${fmtNum(drawIu, 1)} IU (${fmtNum(drawMl, 3)} mL) = ${spec.doseText} on U-100 syringe`,
    vialYield: isEs
      ? `${dosesLabel} dosis de ${spec.doseText} (vial de ${fmtNum(vialMg, 2)} mg)`
      : `${dosesLabel} doses @ ${spec.doseText} (${fmtNum(vialMg, 2)} mg vial)`,
  };
}
