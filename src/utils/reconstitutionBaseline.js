/**
 * reconstitutionBaseline.js
 * ─────────────────────────────────────────────────────────────────────────────
 * High-performance O(1) reconstitution baseline lookup and calculator.
 * Used identically across InteractiveReconstitutionGuide and MonographPreviewModal.
 */

// ⚡ O(1) Pre-computed Lookups for standard catalog vial strengths targeting ~50 UI (0.5 mL) sweet spot
export const RECONSTITUTION_LOOKUP = Object.freeze({
  1:  { bacMl: 1.0, concMgMl: 1.0,  concStr: '1.0 mg/mL',  diluentStr: '1.0 mL BAC Water' },
  2:  { bacMl: 1.0, concMgMl: 2.0,  concStr: '2.0 mg/mL',  diluentStr: '1.0 mL BAC Water' },
  5:  { bacMl: 1.0, concMgMl: 5.0,  concStr: '5.0 mg/mL',  diluentStr: '1.0 mL BAC Water' }, // 2.5 mg dose = 0.5 mL (50 UI)
  10: { bacMl: 2.0, concMgMl: 5.0,  concStr: '5.0 mg/mL',  diluentStr: '2.0 mL BAC Water' }, // 2.5 mg dose = 0.5 mL (50 UI), 4 doses
  15: { bacMl: 3.0, concMgMl: 5.0,  concStr: '5.0 mg/mL',  diluentStr: '3.0 mL BAC Water' }, // 2.5 mg dose = 0.5 mL (50 UI), 6 doses
  20: { bacMl: 2.0, concMgMl: 10.0, concStr: '10.0 mg/mL', diluentStr: '2.0 mL BAC Water' }, // 5.0 mg dose = 0.5 mL (50 UI), 4 doses
  30: { bacMl: 2.0, concMgMl: 15.0, concStr: '15.0 mg/mL', diluentStr: '2.0 mL BAC Water' }, // 7.5 mg dose = 0.5 mL (50 UI), 4 doses
  40: { bacMl: 2.0, concMgMl: 20.0, concStr: '20.0 mg/mL', diluentStr: '2.0 mL BAC Water' }, // 10.0 mg dose = 0.5 mL (50 UI), 4 doses
  50: { bacMl: 2.5, concMgMl: 20.0, concStr: '20.0 mg/mL', diluentStr: '2.5 mL BAC Water' }, // Fits standard 3.0 mL vial
  60: { bacMl: 2.0, concMgMl: 30.0, concStr: '30.0 mg/mL', diluentStr: '2.0 mL BAC Water' }, // 15.0 mg dose = 0.5 mL (50 UI), 4 doses (fits 3 mL vial)
  100:  { bacMl: 5.0,  concMgMl: 20.0,  concStr: '20.0 mg/mL',  diluentStr: '5.0 mL BAC Water' },
  200:  { bacMl: 5.0,  concMgMl: 40.0,  concStr: '40.0 mg/mL',  diluentStr: '5.0 mL BAC Water' },
  500:  { bacMl: 5.0,  concMgMl: 100.0, concStr: '100.0 mg/mL', diluentStr: '5.0 mL BAC Water' },
  750:  { bacMl: 7.5,  concMgMl: 100.0, concStr: '100.0 mg/mL', diluentStr: '7.5 mL BAC Water' },
  1000: { bacMl: 10.0, concMgMl: 100.0, concStr: '100.0 mg/mL', diluentStr: '10.0 mL BAC Water' }
});

const DYNAMIC_CACHE = new Map();

/**
 * Fast O(1) baseline solver with micro-caching for non-standard strengths and blends.
 */
export function getReconstitutionBaseline(mgVal, isBlend = false) {
  const numMg = Number(mgVal) || 10;
  const cacheKey = `${numMg}_${isBlend ? 'blend' : 'single'}`;

  // 1. Direct O(1) standard table lookup
  if (!isBlend && RECONSTITUTION_LOOKUP[numMg]) {
    const entry = RECONSTITUTION_LOOKUP[numMg];
    return {
      baseMg: numMg,
      baseBac: entry.bacMl,
      diluent: entry.diluentStr,
      conc: entry.concStr,
      concMgMl: entry.concMgMl
    };
  }

  // 2. Micro-cache check
  if (DYNAMIC_CACHE.has(cacheKey)) {
    return DYNAMIC_CACHE.get(cacheKey);
  }

  // 3. Mathematical calculation for non-standard or blended presentations
  let baseBac;
  if (isBlend) {
    const rawVol = numMg / 10.0;
    baseBac = Math.min(3.0, Math.max(1.0, Math.round(rawVol * 2) / 2));
  } else if (numMg <= 5) {
    baseBac = 1.0;
  } else if (numMg <= 10) {
    baseBac = 2.0;
  } else if (numMg <= 60) {
    // Standard 2R/3R lyophilized vials have a physical ceiling of 3.0 mL
    baseBac = numMg === 15 ? 3.0 : 2.0;
  } else if (numMg <= 99) {
    baseBac = 3.0;
  } else if (numMg <= 500) {
    baseBac = 5.0;
  } else if (numMg <= 750) {
    baseBac = 7.5;
  } else {
    baseBac = 10.0;
  }

  const concVal = baseBac > 0 ? numMg / baseBac : numMg;
  const result = {
    baseMg: numMg,
    baseBac,
    diluent: `${baseBac.toFixed(1)} mL BAC Water`,
    conc: `${concVal.toFixed(1)} mg/mL`,
    concMgMl: +concVal.toFixed(2)
  };

  DYNAMIC_CACHE.set(cacheKey, result);
  return result;
}

/**
 * Fast parser for presentation milligram quantities.
 */
export function parseMgFromPresentation(str) {
  const s = String(str || '');
  const mgMatches = [...s.matchAll(/(\d+(?:\.\d+)?)\s*mg\b/gi)];
  if (mgMatches.length > 0) {
    return mgMatches.reduce((acc, m) => acc + parseFloat(m[1]), 0);
  }
  const mcgMatches = [...s.matchAll(/(\d+(?:\.\d+)?)\s*(?:mcg|µg|ug)\b/gi)];
  if (mcgMatches.length > 0) {
    const totalMcg = mcgMatches.reduce((acc, m) => acc + parseFloat(m[1]), 0);
    return Number((totalMcg / 1000).toFixed(4));
  }
  if (s.includes('|') || s.includes('+') || s.includes('/')) {
    const parts = s.split(/[|+/]/);
    let total = 0;
    for (const part of parts) {
      const m = part.match(/(\d+(?:\.\d+)?)/);
      if (m) total += parseFloat(m[1]);
    }
    if (total > 0) return total;
  }
  const m = s.match(/(\d+(\.\d+)?)/);
  return m ? parseFloat(m[1]) : 10;
}
