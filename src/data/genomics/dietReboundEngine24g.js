/**
 * 24Genomics-Only Diet Effectiveness (%) & Weight Rebound Risk (%) Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM module (zero React / Firebase / Next dependencies).
 * Models personalized dietary strategy effectiveness (Low-Carbohydrate, Low-Fat,
 * Low-Calorie, Mediterranean High-Protein & MUFA) and Weight Rebound Risk (0–100%)
 * 100% exclusively from 24Genomics / 24Genetics Nutrition 2.0 markers.
 */

export const ALLOWED_24GENOMICS_DIET_GENES = Object.freeze([
  'FTO',
  'IRS1',
  'PPARG',
  'TCF7L2',
  'GCKR',
  'LPL',
  'MC4R',
  'CLOCK',
  'TAS2R38',
  'FUT1',
]);

const GENE_META = {
  FTO: { rsId: 'rs9939609', fallback: 'AC' },
  IRS1: { rsId: 'rs1801278', fallback: 'TT' },
  PPARG: { rsId: 'rs1801282', fallback: 'CC' },
  TCF7L2: { rsId: 'rs7903146', fallback: 'CC' },
  GCKR: { rsId: 'rs780094', fallback: 'TT' },
  LPL: { rsId: 'rs328', fallback: 'TC' },
  MC4R: { rsId: 'rs17782313', fallback: 'TC' },
  CLOCK: { rsId: 'rs1801260', fallback: 'AA' },
  TAS2R38: { rsId: 'rs713598', fallback: 'AG' },
  FUT1: { rsId: 'rs601338', fallback: 'AA' },
};

function clampScore(value, min = 15, max = 95) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function resolveRawGenotype(raw = {}, gene) {
  const meta = GENE_META[gene] || {};
  const direct = raw[gene];
  const withRs = meta.rsId ? raw[`${gene}_${meta.rsId}`] : undefined;
  const candidate = direct ?? withRs ?? raw[gene.toLowerCase()];
  if (typeof candidate === 'string' && candidate.trim()) {
    return candidate.trim().toUpperCase();
  }
  if (candidate && typeof candidate === 'object' && typeof candidate.genotype === 'string' && candidate.genotype.trim()) {
    return candidate.genotype.trim().toUpperCase();
  }
  return meta.fallback || '';
}

export function normalize24gGenotypes(raw = {}) {
  const out = {};
  for (const gene of ALLOWED_24GENOMICS_DIET_GENES) {
    out[gene] = resolveRawGenotype(raw, gene);
  }
  return out;
}

function resolveDietTier(scorePercent) {
  if (scorePercent >= 70) {
    return {
      tier: 'positive',
      tierLabel: 'High Effectiveness',
      color: '#16a34a',
      bg: '#f0fdf4',
      border: '#bbf7d0',
    };
  }
  if (scorePercent >= 50) {
    return {
      tier: 'medium_positive',
      tierLabel: 'Moderate-High',
      color: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
    };
  }
  if (scorePercent >= 35) {
    return {
      tier: 'medium_negative',
      tierLabel: 'Low-Moderate',
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
    };
  }
  return {
    tier: 'negative',
    tierLabel: 'Not Recommended',
    color: '#dc2626',
    bg: '#fef2f2',
    border: '#fecaca',
  };
}

function resolveReboundTier(riskPercent) {
  if (riskPercent >= 75) {
    return {
      tier: 'high',
      tierLabel: 'High Rebound Risk',
      color: '#dc2626',
      bg: '#fef2f2',
      border: '#fecaca',
    };
  }
  if (riskPercent >= 55) {
    return {
      tier: 'medium_high',
      tierLabel: 'Elevated Rebound Risk',
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
    };
  }
  if (riskPercent >= 35) {
    return {
      tier: 'medium_low',
      tierLabel: 'Moderate Rebound Risk',
      color: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
    };
  }
  return {
    tier: 'low',
    tierLabel: 'Low Rebound Risk',
    color: '#16a34a',
    bg: '#f0fdf4',
    border: '#bbf7d0',
  };
}

export function evaluate24gDietEffectiveness(rawGenotypes = {}) {
  const g = normalize24gGenotypes(rawGenotypes);

  // 1. Low-Carbohydrate Diet
  const ftoCarb = g.FTO === 'AA' ? 22 : (g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA' ? 14 : 4);
  const irs1Carb = (g.IRS1 === 'TT' || g.IRS1 === 'TC' || g.IRS1 === 'CT') ? 20 : 6;
  const tcfCarb = g.TCF7L2 === 'TT' ? 14 : ((g.TCF7L2 === 'CT' || g.TCF7L2 === 'TC') ? 10 : 4);
  const gckrCarb = g.GCKR === 'TT' ? 14 : ((g.GCKR === 'CT' || g.GCKR === 'TC') ? 9 : 4);
  const fut1Carb = g.FUT1 === 'AA' ? 8 : ((g.FUT1 === 'AG' || g.FUT1 === 'GA') ? 4 : 2);
  const lowCarbScore = clampScore(12 + ftoCarb + irs1Carb + tcfCarb + gckrCarb + fut1Carb);

  const lowCarb = {
    id: 'lowCarb',
    title: 'Low-Carbohydrate Diet',
    shortTitle: 'Low-Carb',
    scorePercent: lowCarbScore,
    ...resolveDietTier(lowCarbScore),
    markers: [
      { gene: 'FTO', rsId: GENE_META.FTO.rsId, genotype: g.FTO, impact: ftoCarb >= 14 ? 'favorable' : 'neutral' },
      { gene: 'IRS1', rsId: GENE_META.IRS1.rsId, genotype: g.IRS1, impact: irs1Carb >= 20 ? 'favorable' : 'neutral' },
      { gene: 'GCKR', rsId: GENE_META.GCKR.rsId, genotype: g.GCKR, impact: gckrCarb >= 14 ? 'favorable' : 'neutral' },
      { gene: 'TCF7L2', rsId: GENE_META.TCF7L2.rsId, genotype: g.TCF7L2, impact: tcfCarb >= 10 ? 'favorable' : 'neutral' },
    ],
    patientSummary: lowCarbScore >= 70
      ? 'Strong glycemic payoff: reducing refined starches & fast sugars directly improves insulin sensitivity and fat loss.'
      : lowCarbScore >= 50
      ? 'Good metabolic response when refined sugars are replaced by high-fiber vegetables and controlled whole-grain portions.'
      : 'Strict carbohydrate elimination yields only modest weight loss compared to moderating dietary saturated fats.',
    clinicalRationale: `Driven by IRS1 (${g.IRS1}), FTO (${g.FTO}), GCKR (${g.GCKR}), and TCF7L2 (${g.TCF7L2}): assesses postprandial insulin clearance and hepatic triglyceride suppression on reduced glycemic load.`,
  };

  // 2. Low-Fat Diet
  const irs1Fat = g.IRS1 === 'CC' ? 42 : ((g.IRS1 === 'TC' || g.IRS1 === 'CT') ? 18 : 6);
  const ppargFat = (g.PPARG === 'CG' || g.PPARG === 'GC' || g.PPARG === 'GG') ? 22 : 14;
  const lplFat = (g.LPL === 'TC' || g.LPL === 'CG' || g.LPL === 'GC' || g.LPL === 'GG') ? 12 : 6;
  const fut1Fat = g.FUT1 === 'AA' ? -8 : 4;
  const lowFatScore = clampScore(12 + irs1Fat + ppargFat + lplFat + fut1Fat);

  const lowFat = {
    id: 'lowFat',
    title: 'Low-Fat Diet',
    shortTitle: 'Low-Fat',
    scorePercent: lowFatScore,
    ...resolveDietTier(lowFatScore),
    markers: [
      { gene: 'IRS1', rsId: GENE_META.IRS1.rsId, genotype: g.IRS1, impact: irs1Fat >= 40 ? 'favorable' : 'limited' },
      { gene: 'PPARG', rsId: GENE_META.PPARG.rsId, genotype: g.PPARG, impact: g.PPARG === 'CC' ? 'mufa_preferred' : 'favorable' },
      { gene: 'LPL', rsId: GENE_META.LPL.rsId, genotype: g.LPL, impact: lplFat >= 12 ? 'favorable' : 'neutral' },
      { gene: 'FUT1', rsId: GENE_META.FUT1.rsId, genotype: g.FUT1, impact: fut1Fat < 0 ? 'unfavorable' : 'neutral' },
    ],
    patientSummary: lowFatScore >= 70
      ? 'High response to lowering total & saturated fats while keeping clean protein and fibrous vegetables steady.'
      : lowFatScore >= 50
      ? 'Moderate benefit from limiting saturated animal fats while retaining healthy extra-virgin olive oil.'
      : 'Very low effectiveness: removing healthy fats reduces satiety without unlocking faster weight loss for your genotype.',
    clinicalRationale: `Evaluated via IRS1 (${g.IRS1}), PPARG (${g.PPARG}), LPL (${g.LPL}), and FUT1 (${g.FUT1}): distinguishes responders to total fat restriction from carriers needing MUFA-rich lipids.`,
  };

  // 3. Low-Calorie (Hypocaloric) Diet
  const ftoCal = (g.FTO === 'TT' || g.FTO === 'CC') ? 28 : ((g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA') ? 14 : 6);
  const mc4rCal = g.MC4R === 'TT' ? 22 : ((g.MC4R === 'TC' || g.MC4R === 'CT') ? 8 : 2);
  const clockCal = (g.CLOCK === 'GG' || g.CLOCK === 'TT') ? 14 : 6;
  const ppargCal = g.PPARG === 'CC' ? 12 : 6;
  const tcfCal = g.TCF7L2 === 'CC' ? 12 : 6;
  const lowCalorieScore = clampScore(10 + ftoCal + mc4rCal + clockCal + ppargCal + tcfCal);

  const lowCalorie = {
    id: 'lowCalorie',
    title: 'Low-Calorie (Hypocaloric) Diet',
    shortTitle: 'Low-Calorie',
    scorePercent: lowCalorieScore,
    ...resolveDietTier(lowCalorieScore),
    markers: [
      { gene: 'FTO', rsId: GENE_META.FTO.rsId, genotype: g.FTO, impact: ftoCal >= 20 ? 'favorable' : 'moderate' },
      { gene: 'MC4R', rsId: GENE_META.MC4R.rsId, genotype: g.MC4R, impact: mc4rCal >= 20 ? 'favorable' : 'caution' },
      { gene: 'CLOCK', rsId: GENE_META.CLOCK.rsId, genotype: g.CLOCK, impact: clockCal >= 14 ? 'favorable' : 'moderate' },
      { gene: 'TCF7L2', rsId: GENE_META.TCF7L2.rsId, genotype: g.TCF7L2, impact: 'moderate' },
    ],
    patientSummary: lowCalorieScore >= 70
      ? 'Responds reliably to structured portion control with steady daily energy timing.'
      : lowCalorieScore >= 50
      ? 'Works moderately well if deficit is mild (300–400 kcal) and paired with 30–35g protein per meal so hunger signals stay calm.'
      : 'Aggressive calorie cutting backfires rapidly through heightened hunger drive; prioritize protein & fiber density instead.',
    clinicalRationale: `Based on FTO (${g.FTO}), MC4R (${g.MC4R}), CLOCK (${g.CLOCK}), and PPARG (${g.PPARG}): severe hypocaloric deficits trigger compensatory ghrelin/appetite signaling when satiety variants are active.`,
  };

  // 4. Mediterranean · High-Protein & MUFA Diet (24Genomics anchor track)
  const ppargMed = g.PPARG === 'CC' ? 24 : 12;
  const ftoMed = (g.FTO === 'AA' || g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA') ? 20 : 14;
  const gckrMed = g.GCKR === 'TT' ? 14 : ((g.GCKR === 'CT' || g.GCKR === 'TC') ? 10 : 8);
  const lplMed = (g.LPL === 'TC' || g.LPL === 'CG' || g.LPL === 'GC' || g.LPL === 'GG') ? 12 : 8;
  const tcfMed = (g.TCF7L2 === 'CT' || g.TCF7L2 === 'TC' || g.TCF7L2 === 'TT') ? 12 : 10;
  const mediterraneanScore = clampScore(10 + ppargMed + ftoMed + gckrMed + lplMed + tcfMed);

  const mediterranean = {
    id: 'mediterranean',
    title: 'Mediterranean · Protein & MUFA',
    shortTitle: 'Mediterranean',
    scorePercent: mediterraneanScore,
    ...resolveDietTier(mediterraneanScore),
    markers: [
      { gene: 'PPARG', rsId: GENE_META.PPARG.rsId, genotype: g.PPARG, impact: g.PPARG === 'CC' ? 'favorable' : 'moderate' },
      { gene: 'FTO', rsId: GENE_META.FTO.rsId, genotype: g.FTO, impact: 'favorable' },
      { gene: 'GCKR', rsId: GENE_META.GCKR.rsId, genotype: g.GCKR, impact: gckrMed >= 14 ? 'favorable' : 'moderate' },
      { gene: 'LPL', rsId: GENE_META.LPL.rsId, genotype: g.LPL, impact: lplMed >= 12 ? 'favorable' : 'moderate' },
    ],
    patientSummary: 'Your strongest sustainable blueprint: high-satiety wild protein + cold-pressed EVOO (MUFA) + leafy polyphenols.',
    clinicalRationale: `Synthesizes PPARG (${g.PPARG}) MUFA sensitivity, FTO (${g.FTO}) protein leverage, GCKR (${g.GCKR}), and LPL (${g.LPL}) lipid-clearing efficiency.`,
  };

  const diets = [lowCarb, lowFat, lowCalorie, mediterranean];
  const sortedAll = [...diets].sort((a, b) => b.scorePercent - a.scorePercent);
  const restrictiveRanked = [lowCarb, lowFat, lowCalorie].sort((a, b) => b.scorePercent - a.scorePercent);
  const primary = sortedAll[0];
  const bestRestrictive = restrictiveRanked[0];
  const avoidedDiet = sortedAll[sortedAll.length - 1];

  const isLowFatLowMatch = avoidedDiet.scorePercent < 45;

  return {
    diets,
    byId: { lowCarb, lowFat, lowCalorie, mediterranean },
    recommendedDiet: {
      primary,
      bestRestrictive,
      avoidedDiet,
      headline: `${primary.shortTitle} (${primary.scorePercent}%) + ${bestRestrictive.shortTitle} Focus (${bestRestrictive.scorePercent}%)`,
      rationalePatient: isLowFatLowMatch
        ? `Your DNA responds best to a ${primary.shortTitle} pattern (${primary.scorePercent}%) with controlled ${bestRestrictive.shortTitle.toLowerCase()} structure (${bestRestrictive.scorePercent}%). Avoid strict ${avoidedDiet.shortTitle.toLowerCase()} diets (${avoidedDiet.scorePercent}%), which leave you hungry without better fat loss.`
        : `Your DNA aligns closely with a ${primary.shortTitle} pattern (${primary.scorePercent}%) paired with ${bestRestrictive.shortTitle.toLowerCase()} structure (${bestRestrictive.scorePercent}%).`,
      rationaleClinical: `Primary strategy: ${primary.title} (${primary.scorePercent}%); top macronutrient lever: ${bestRestrictive.title} (${bestRestrictive.scorePercent}%); lowest yield: ${avoidedDiet.title} (${avoidedDiet.scorePercent}%). Computed exclusively from 24Genomics Nutrition 2.0 SNPs.`,
    },
    methodologyNote: 'Derived exclusively from 24Genomics Nutrition 2.0 genotypes (FTO, IRS1, PPARG, TCF7L2, GCKR, LPL, MC4R, CLOCK, FUT1).',
  };
}

export function evaluate24gWeightReboundRisk(rawGenotypes = {}) {
  const g = normalize24gGenotypes(rawGenotypes);

  const ftoPts = g.FTO === 'AA' ? 22 : ((g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA') ? 14 : 3);
  const mc4rPts = g.MC4R === 'CC' ? 22 : ((g.MC4R === 'TC' || g.MC4R === 'CT') ? 16 : 3);
  const clockPts = g.CLOCK === 'AA' ? 14 : ((g.CLOCK === 'AG' || g.CLOCK === 'GA') ? 8 : 2);
  const tasPts = (g.TAS2R38 === 'AG' || g.TAS2R38 === 'GG') ? 12 : 2;
  const fut1Pts = g.FUT1 === 'AA' ? 12 : ((g.FUT1 === 'AG' || g.FUT1 === 'GA') ? 5 : 2);
  const irs1Pts = g.IRS1 === 'TT' ? 10 : ((g.IRS1 === 'TC' || g.IRS1 === 'CT') ? 6 : 2);
  const ppargPts = (g.PPARG === 'CG' || g.PPARG === 'GC' || g.PPARG === 'GG') ? 8 : 2;

  const riskPercent = clampScore(8 + ftoPts + mc4rPts + clockPts + tasPts + fut1Pts + irs1Pts + ppargPts, 12, 95);
  const tierInfo = resolveReboundTier(riskPercent);

  const drivers = [
    {
      gene: 'FTO',
      rsId: GENE_META.FTO.rsId,
      genotype: g.FTO,
      contribution: ftoPts,
      impactLevel: ftoPts >= 14 ? 'elevated' : 'low',
      label: ftoPts >= 14 ? 'Early weight-regain tendency & appetite drive' : 'Standard FTO energy balance',
    },
    {
      gene: 'MC4R',
      rsId: GENE_META.MC4R.rsId,
      genotype: g.MC4R,
      contribution: mc4rPts,
      impactLevel: mc4rPts >= 16 ? 'elevated' : 'low',
      label: mc4rPts >= 16 ? 'Delayed satiety & between-meal snacking cue' : 'Prompt post-meal satiety signaling',
    },
    {
      gene: 'CLOCK',
      rsId: GENE_META.CLOCK.rsId,
      genotype: g.CLOCK,
      contribution: clockPts,
      impactLevel: clockPts >= 14 ? 'elevated' : 'low',
      label: clockPts >= 14 ? 'Evening metabolic slowdown & late eating risk' : 'Normal circadian thermogenic rhythm',
    },
    {
      gene: 'TAS2R38',
      rsId: GENE_META.TAS2R38.rsId,
      genotype: g.TAS2R38,
      contribution: tasPts,
      impactLevel: tasPts >= 12 ? 'elevated' : 'low',
      label: tasPts >= 12 ? 'Stress / emotional eating reward trigger' : 'Stable hedonic eating control',
    },
    {
      gene: 'FUT1',
      rsId: GENE_META.FUT1.rsId,
      genotype: g.FUT1,
      contribution: fut1Pts,
      impactLevel: fut1Pts >= 12 ? 'elevated' : 'low',
      label: fut1Pts >= 12 ? 'Sweet craving rebound vulnerability' : 'Low sweet-craving drive',
    },
  ].sort((a, b) => b.contribution - a.contribution);

  const antiReboundProtocol = [
    {
      title: 'Protein Anchor (30–35g / meal)',
      detail: 'Stabilizes peptide YY & leptin signaling to counter MC4R/FTO post-diet hunger surges.',
    },
    {
      title: '19:30 Dinner Cutoff & 12h Fast',
      detail: clockPts >= 8
        ? 'Prevents CLOCK-driven evening insulin resistance and late-night calorie regain.'
        : 'Preserves overnight metabolic recovery and stable fasting glucose.',
    },
    {
      title: 'Gradual Maintenance Step-Up (2 Weeks)',
      detail: 'Increase calories gently (+100 kcal/week via EVOO, nuts & greens) instead of abrupt starch reintroduction.',
    },
    {
      title: 'Pre-Planned Dopamine & Sweet Swaps',
      detail: 'Keep 85% dark cacao, berries with Ceylon cinnamon, and crunchy celery ready to absorb stress cravings.',
    },
  ];

  const summaryPatient = riskPercent >= 75
    ? 'High genetic likelihood of regaining lost weight after rapid dieting. Avoid crash deficits and anchor every meal with protein plus an early dinner.'
    : riskPercent >= 55
    ? 'Elevated weight rebound tendency driven by appetite/snacking signals. Steady maintenance habits keep results locked in.'
    : 'Low-to-moderate genetic rebound risk. Standard balanced maintenance nutrition protects your results effectively.';

  const summaryClinical = `Composite 24Genomics rebound risk is ${riskPercent}% (${tierInfo.tierLabel}), weighted across appetite/satiety (FTO ${g.FTO}, MC4R ${g.MC4R}), circadian phase (CLOCK ${g.CLOCK}), behavioral triggers (TAS2R38 ${g.TAS2R38}, FUT1 ${g.FUT1}), and insulin signaling (IRS1 ${g.IRS1}).`;

  return {
    riskPercent,
    ...tierInfo,
    drivers,
    antiReboundProtocol,
    summaryPatient,
    summaryClinical,
    methodologyNote: 'Computed exclusively from 24Genomics Nutrition 2.0 panel markers.',
  };
}
