/**
 * nutrigenOverviewEngine24g.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM 9-Domain Nutrigenomic Overview Engine (zero React / Firebase / Next deps).
 *
 * Computes a complete, structured 9-domain metabolic, lipid, glycemic, exercise,
 * cellular-defense, intolerance, and diet-efficacy overview exclusively from:
 *   1. Horizon 1 (Active Today): 24Genomics / 24Genetics Nutrition 2.0 PDF
 *      genotypes & native population-calibrated trait verdicts (44 traits, 155+ loci).
 *   2. Horizon 2 (Auto-Upgrade Ready): 24Genomics Illumina Infinium GSA-24 RAW data
 *      (`rawGsa24Snps`) — automatically unlocks enzymatic Phase I/II antioxidant genes
 *      (SOD2, GPX1, GSTP1, NQO1, COMT, CYP1A1, CYP1B1), HLA-DQ celiac haplotypes,
 *      ALDOB fructose, ALDH2 alcohol, CYP1A2 caffeine metabolism, PPARD endurance,
 *      and AMY1 starch markers the instant a patient's GSA-24 raw file is supplied.
 *
 * Scientific Rigor Rules:
 *   - ZERO hardcoded patient alleles outside registered sample registries.
 *   - NEVER fabricates or imputes markers absent from the patient's 24Genomics data.
 *   - Full trilingual output: English (en), Spanish (es), Arabic (ar).
 */

import { GSA24_TARGET_RSIDS, normalizeRawGsa24Snps } from '../../lib/genomics/rawGsa24Parser.js';

/**
 * Verified 44-trait native 24Genomics Nutrition 2.0 profile for Hossam Ahmed (G000943554).
 * Extracted directly from G000943554_Nutrition.pdf (55 pages).
 * `level` scale matches 24Genetics 5-tier scale:
 *   +2 = favorable | +1 = little favorable | 0 = average | -1 = little unfavorable | -2 = unfavorable
 */
export const HOSSAM_24G_NATIVE_TRAITS = Object.freeze({
  mediterranean_diet: { level: 0, verdict: 'Average predisposition to maintain weight with Mediterranean diet', markers: [{ gene: 'GCKR', gt: 'TT' }, { gene: 'FTO', gt: 'AT' }, { gene: 'LPL', gt: 'TC' }, { gene: 'TCF7L2', gt: 'CC' }] },
  low_carb_diet: { level: 0, verdict: 'No special genetic predisposition to lose weight with a low-carb diet alone', markers: [{ gene: 'FTO', gt: 'AT' }] },
  low_fat_diet: { level: 0, verdict: 'Average predisposition to weight loss with a low-fat diet', markers: [{ gene: 'IRS1', gt: 'TT' }] },
  high_protein_diet: { level: 0, verdict: 'Average predisposition to respond well to a high-protein diet', markers: [{ gene: 'FTO', gt: 'AT' }] },
  overweight: { level: -2, verdict: 'Predisposed to overweight / elevated BMI', markers: [{ gene: 'FTO', gt: 'AC' }, { gene: 'MC4R', gt: 'AG' }] },
  early_onset_overweight: { level: -2, verdict: 'Predisposed to early-onset overweight in adults', markers: [{ gene: 'FTO', gt: 'AT' }] },
  ease_of_weight_loss: { level: 0, verdict: 'Average ease of weight loss during interventions', markers: [{ gene: 'TCF7L2', gt: 'CC' }, { gene: 'PPARG', gt: 'CC' }, { gene: 'CLOCK', gt: 'AA' }] },
  emotional_eating: { level: -2, verdict: 'Predisposed to emotional eating', markers: [{ gene: 'TAS2R38', gt: 'AG' }, { gene: 'MC4R', gt: 'TC' }] },
  snacking: { level: -2, verdict: 'Predisposed to between-meal snacking', markers: [{ gene: 'MC4R', gt: 'TC' }] },
  consume_sweets: { level: -2, verdict: 'Predisposed to sweet cravings', markers: [{ gene: 'FUT1', gt: 'AA' }] },
  carb_intake: { level: 0, verdict: 'Average predisposition to carbohydrate intake', markers: [{ gene: 'FTO', gt: 'TC' }, { gene: 'IZUMO1', gt: 'AG' }, { gene: 'LOC105377795', gt: 'AG' }, { gene: 'LOC105370491', gt: 'AA' }] },
  fat_intake: { level: 1, verdict: 'Reduced tendency to consume excess dietary fats', markers: [{ gene: 'FUT1', gt: 'AA' }] },
  appetite_hypocaloric: { level: 0, verdict: 'Low-calorie diet has average influence on appetite', markers: [{ gene: 'FTO', gt: 'AT' }] },
  appetite_high_protein: { level: 0, verdict: 'High-protein diet has standard influence on appetite', markers: [{ gene: 'FTO', gt: 'AT' }] },
  lactose_intolerance: { level: 0, verdict: 'Average predisposition to metabolize lactose (heterozygous carrier)', markers: [{ gene: 'MCM6', gt: 'AG' }] },
  coeliac_disease: { level: 0, verdict: 'Average polygenic predisposition (31 non-HLA GWAS loci)', markers: [{ gene: 'PUS10', gt: 'AG' }, { gene: 'ICOS', gt: 'CC' }, { gene: 'TNFAIP3', gt: 'AA' }, { gene: 'PTPN2', gt: 'AG' }, { gene: 'RUNX3', gt: 'AG' }, { gene: 'BACH2', gt: 'CC' }, { gene: 'ZMIZ1', gt: 'AG' }, { gene: 'ETS1', gt: 'CC' }, { gene: 'LPP', gt: 'CC' }], lociCount: 31 },
  dao_deficiency: { level: 0, verdict: 'Average predisposition to reduced DAO histamine-clearing enzyme', markers: [{ gene: 'AOC1', gt: 'TG' }, { gene: 'AOC1', gt: 'CC' }] },
  type1_diabetes: { level: 0, verdict: 'Population-average autoimmune Type 1 diabetes propensity (11 loci)', markers: [{ gene: 'CTLA4', gt: 'AA' }, { gene: 'IL2RA', gt: 'TC' }, { gene: 'PTPN2', gt: 'GG' }, { gene: 'BACH2', gt: 'CC' }, { gene: 'CLEC16A', gt: 'AG' }], lociCount: 11 },
  type2_diabetes: { level: 0, verdict: 'Population-average Type 2 diabetes polygenic risk (32 GWAS loci)', markers: [{ gene: 'TCF7L2', gt: 'CC' }, { gene: 'CDKAL1', gt: 'AG' }, { gene: 'KCNQ1', gt: 'TG' }, { gene: 'KCNJ11', gt: 'TC' }, { gene: 'MTNR1B', gt: 'CG' }, { gene: 'HNF4A', gt: 'GG' }, { gene: 'HNF1B', gt: 'AG' }, { gene: 'IGF2BP2', gt: 'TG' }, { gene: 'GLIS3', gt: 'AA' }, { gene: 'FTO', gt: 'TC' }, { gene: 'PPARG', gt: 'CC' }, { gene: 'JAZF1', gt: 'AG' }], lociCount: 32 },
  hypothyroidism: { level: 0, verdict: 'Population-average thyroid metabolic predisposition (13 loci)', markers: [{ gene: 'INSR', gt: 'TT' }, { gene: 'PDE8B', gt: 'AG' }, { gene: 'VAV3', gt: 'TT' }, { gene: 'SH2B3', gt: 'TC' }, { gene: 'PTCSC2', gt: 'TC' }], lociCount: 13 },
  salt_hypertension: { level: 0, verdict: 'Average predisposition to salt-sensitive hypertension', markers: [{ gene: 'AGT', gt: 'AG' }, { gene: 'AGTR1', gt: 'AA' }, { gene: 'ADD1', gt: 'GG' }, { gene: 'SLC4A5', gt: 'AC' }] },
  iron_deficiency_anaemia: { level: 0, verdict: 'Average predisposition to iron deficiency anaemia', markers: [{ gene: 'TMPRSS6', gt: 'AG' }] },
  cavities: { level: 0, verdict: 'Average predisposition to sugar-related cavities', markers: [{ gene: 'TAS1R2', gt: 'TG' }] },
  vitamin_a_carotenoids: { level: 1, verdict: 'Above-average predisposition to normal carotenoid levels', markers: [{ gene: 'PKD1L2', gt: 'GG' }, { gene: 'PKD1L2', gt: 'TT' }] },
  vitamin_a_retinol: { level: 0, verdict: 'Average predisposition to normal retinol levels', markers: [{ gene: 'TTR', gt: 'AC' }, { gene: 'FFAR4', gt: 'TC' }] },
  vitamin_b6: { level: 1, verdict: 'Predisposed to adequate vitamin B6 levels', markers: [{ gene: 'NBPF3', gt: 'TT' }] },
  vitamin_b9: { level: 1, verdict: 'Not predisposed to low serum vitamin B9 alone', markers: [{ gene: 'MTHFR', gt: 'GG' }, { gene: 'MTHFR', gt: 'TT' }] },
  homocysteine: { level: -2, verdict: 'Predisposed to elevated plasma homocysteine levels', markers: [{ gene: 'MTHFR', gt: 'TT' }, { gene: 'MTHFR', gt: 'GG' }] },
  vitamin_d: { level: 1, verdict: 'Not predisposed to vitamin D deficiency (GC binding protein)', markers: [{ gene: 'GC', gt: 'TC' }, { gene: 'GC', gt: 'TT' }] },
  vitamin_e_supplementation: { level: -2, verdict: 'Above-average abnormal response to Vitamin E supplementation', markers: [{ gene: 'ZPR1', gt: 'CG' }, { gene: 'CYP4F2', gt: 'TC' }, { gene: 'NKAIN3', gt: 'TC' }] },
  vitamin_k: { level: 0, verdict: 'Average predisposition to normal vitamin K levels', markers: [{ gene: 'VKORC1', gt: 'TC' }] },
  calcium: { level: 0, verdict: 'Average predisposition to normal serum calcium', markers: [{ gene: 'CASR', gt: 'GG' }, { gene: 'DGKD', gt: 'GG' }, { gene: 'GCKR', gt: 'TT' }, { gene: 'CARS1', gt: 'AG' }, { gene: 'CYP24A1', gt: 'AA' }] },
  iron_levels: { level: 1, verdict: 'Not predisposed to low iron levels', markers: [{ gene: 'TF', gt: 'GG' }, { gene: 'TMPRSS6', gt: 'AG' }] },
  magnesium: { level: 0, verdict: 'Average predisposition to normal magnesium levels', markers: [{ gene: 'MUC1', gt: 'CC' }, { gene: 'SHROOM3', gt: 'GG' }, { gene: 'MECOM', gt: 'GG' }] },
  zinc: { level: 1, verdict: 'Above-average predisposition to normal zinc levels', markers: [{ gene: 'CA1', gt: 'GG' }, { gene: 'PPCDC', gt: 'TC' }, { gene: 'NBDY', gt: 'CC' }] },
  hdl_cholesterol: { level: 1, verdict: 'Predisposed to normal HDL cholesterol levels (17 loci)', markers: [{ gene: 'CETP', gt: 'CC' }, { gene: 'LIPC', gt: 'GG' }, { gene: 'LIPC', gt: 'CC' }, { gene: 'ABCA1', gt: 'TC' }, { gene: 'SCARB1', gt: 'GG' }, { gene: 'LPL', gt: 'AA' }, { gene: 'ZPR1', gt: 'CG' }, { gene: 'GALNT2', gt: 'AG' }, { gene: 'FADS2', gt: 'AG' }], lociCount: 17 },
  ldl_cholesterol: { level: 0, verdict: 'Average predisposition to LDL cholesterol levels (11 loci)', markers: [{ gene: 'LDLR', gt: 'GG' }, { gene: 'APOB', gt: 'CC' }, { gene: 'CELSR2', gt: 'GG' }, { gene: 'ABCG8', gt: 'TC' }, { gene: 'HMGCR', gt: 'CC' }, { gene: 'PCSK9', gt: 'TT' }, { gene: 'FADS1', gt: 'TC' }, { gene: 'APOC1', gt: 'AA' }, { gene: 'SUGP1', gt: 'TC' }], lociCount: 11 },
  triglycerides: { level: 0, verdict: 'Population-average predisposition to elevated triglycerides', markers: [{ gene: 'GCKR', gt: 'TT' }, { gene: 'SCARB1', gt: 'GG' }, { gene: 'APOC1', gt: 'AA' }, { gene: 'FADS1', gt: 'TC' }] },
  triglycerides_med_diet: { level: 1, verdict: 'Favorable triglyceride stability on a Mediterranean diet', markers: [{ gene: 'LPL', gt: 'TC' }] },
  omega6_levels: { level: 0, verdict: 'Average PUFA / Omega-6 desaturase pathway activity (11 loci)', markers: [{ gene: 'FADS1', gt: 'TC' }, { gene: 'FADS2', gt: 'CC' }, { gene: 'ELOVL2', gt: 'CC' }, { gene: 'PDXDC1', gt: 'CC' }, { gene: 'TMEM258', gt: 'TC' }], lociCount: 11 },
  longevity_med_diet: { level: 0, verdict: 'Standard telomere response to Mediterranean diet', markers: [{ gene: 'PPARG', gt: 'CC' }] },
  caffeine_addiction: { level: 1, verdict: 'Below-average tendency toward caffeine dependence (8 loci)', markers: [{ gene: 'GCKR', gt: 'TT' }, { gene: 'ABCG2', gt: 'AA' }, { gene: 'POR', gt: 'GG' }, { gene: 'MLXIPL', gt: 'TT' }, { gene: 'EFCAB5', gt: 'GG' }], lociCount: 8 },
  caffeine_anxiety: { level: -2, verdict: 'Above-average predisposition to caffeine-induced anxiety', markers: [{ gene: 'ADORA2A', gt: 'TC' }] },
});

/**
 * Neutral baseline for brand-new / unregistered 24Genomics samples (never leaks another patient's alleles).
 */
export const GENERIC_24G_NATIVE_TRAITS = Object.freeze({
  mediterranean_diet: { level: 0, verdict: 'Population-average Mediterranean diet predisposition', markers: [] },
  low_carb_diet: { level: 0, verdict: 'Population-average low-carb diet predisposition', markers: [] },
  low_fat_diet: { level: 0, verdict: 'Population-average low-fat diet predisposition', markers: [] },
  high_protein_diet: { level: 0, verdict: 'Population-average high-protein diet predisposition', markers: [] },
  overweight: { level: 0, verdict: 'Population-average overweight predisposition', markers: [] },
  early_onset_overweight: { level: 0, verdict: 'Population-average adult BMI trajectory', markers: [] },
  ease_of_weight_loss: { level: 0, verdict: 'Population-average ease of weight loss', markers: [] },
  emotional_eating: { level: 0, verdict: 'Population-average emotional eating tendency', markers: [] },
  snacking: { level: 0, verdict: 'Population-average snacking tendency', markers: [] },
  consume_sweets: { level: 0, verdict: 'Population-average sweet preference', markers: [] },
  carb_intake: { level: 0, verdict: 'Population-average carbohydrate intake tendency', markers: [] },
  fat_intake: { level: 0, verdict: 'Population-average fat intake tendency', markers: [] },
  lactose_intolerance: { level: 0, verdict: 'Population-average lactose digestion', markers: [] },
  coeliac_disease: { level: 0, verdict: 'Population-average polygenic coeliac predisposition (31 non-HLA loci)', markers: [], lociCount: 31 },
  dao_deficiency: { level: 0, verdict: 'Population-average DAO histamine clearance', markers: [] },
  type1_diabetes: { level: 0, verdict: 'Population-average Type 1 diabetes baseline', markers: [], lociCount: 11 },
  type2_diabetes: { level: 0, verdict: 'Population-average Type 2 diabetes polygenic risk', markers: [], lociCount: 32 },
  hypothyroidism: { level: 0, verdict: 'Population-average thyroid metabolic predisposition', markers: [], lociCount: 13 },
  salt_hypertension: { level: 0, verdict: 'Population-average salt-sensitive blood pressure', markers: [] },
  cavities: { level: 0, verdict: 'Population-average sugar sensitivity', markers: [] },
  vitamin_a_carotenoids: { level: 0, verdict: 'Population-average carotenoid status', markers: [] },
  vitamin_b6: { level: 0, verdict: 'Population-average vitamin B6 status', markers: [] },
  homocysteine: { level: 0, verdict: 'Population-average homocysteine recycling', markers: [] },
  vitamin_d: { level: 0, verdict: 'Population-average vitamin D binding carrier (GC)', markers: [] },
  vitamin_e_supplementation: { level: 0, verdict: 'Population-average vitamin E supplementation response', markers: [] },
  iron_levels: { level: 0, verdict: 'Population-average iron transport status', markers: [] },
  zinc: { level: 0, verdict: 'Population-average zinc status', markers: [] },
  hdl_cholesterol: { level: 0, verdict: 'Population-average HDL cholesterol predisposition', markers: [], lociCount: 17 },
  ldl_cholesterol: { level: 0, verdict: 'Population-average LDL cholesterol predisposition', markers: [], lociCount: 11 },
  triglycerides: { level: 0, verdict: 'Population-average triglyceride predisposition', markers: [] },
  triglycerides_med_diet: { level: 0, verdict: 'Population-average Mediterranean triglyceride response', markers: [] },
  omega6_levels: { level: 0, verdict: 'Population-average PUFA / Omega-6 pathway', markers: [], lociCount: 11 },
  caffeine_addiction: { level: 0, verdict: 'Population-average caffeine consumption tendency', markers: [], lociCount: 8 },
  caffeine_anxiety: { level: 0, verdict: 'Population-average caffeine-induced anxiety', markers: [] },
});

/**
 * Verified native 24Genomics Nutrition 2.0 trait overrides for registered patients.
 */
export const WAFA_24G_NATIVE_TRAITS = Object.freeze({
  ...GENERIC_24G_NATIVE_TRAITS,
  overweight: { level: -1, verdict: 'Moderately elevated overweight predisposition (FTO AC, MC4R TC)', markers: [{ gene: 'FTO', gt: 'AC' }, { gene: 'MC4R', gt: 'TC' }] },
  early_onset_overweight: { level: -1, verdict: 'Moderate adult BMI predisposition (FTO AC)', markers: [{ gene: 'FTO', gt: 'AC' }] },
  ease_of_weight_loss: { level: 0, verdict: 'Average weight-loss ease (TCF7L2 CC, PPARG CC, CLOCK AA)', markers: [{ gene: 'TCF7L2', gt: 'CC' }, { gene: 'PPARG', gt: 'CC' }, { gene: 'CLOCK', gt: 'AA' }] },
  emotional_eating: { level: 1, verdict: 'Not predisposed to emotional eating (TAS2R38 AA)', markers: [{ gene: 'TAS2R38', gt: 'AA' }, { gene: 'MC4R', gt: 'TC' }] },
  snacking: { level: -1, verdict: 'Elevated between-meal snacking cue (MC4R TC)', markers: [{ gene: 'MC4R', gt: 'TC' }] },
  consume_sweets: { level: 1, verdict: 'Normal sweet craving tendency (FUT1 GG)', markers: [{ gene: 'FUT1', gt: 'GG' }] },
  low_fat_diet: { level: 0, verdict: 'Moderate response to low-fat diet (IRS1 TC)', markers: [{ gene: 'IRS1', gt: 'TC' }] },
  lactose_intolerance: { level: -2, verdict: 'Predisposed to adult lactose intolerance (MCM6 GG)', markers: [{ gene: 'MCM6', gt: 'GG' }] },
  homocysteine: { level: 1, verdict: 'Normal methylation & homocysteine recycling (MTHFR GG)', markers: [{ gene: 'MTHFR', gt: 'GG' }] },
  vitamin_d: { level: 1, verdict: 'Not predisposed to vitamin D deficiency (GC TT)', markers: [{ gene: 'GC', gt: 'TT' }] },
  vitamin_e_supplementation: { level: 1, verdict: 'Normal response to Vitamin E metabolism (ZPR1 CC)', markers: [{ gene: 'ZPR1', gt: 'CC' }, { gene: 'CYP4F2', gt: 'TT' }] },
  caffeine_anxiety: { level: -2, verdict: 'High predisposition to caffeine-induced anxiety (ADORA2A TT)', markers: [{ gene: 'ADORA2A', gt: 'TT' }] },
  triglycerides: { level: 0, verdict: 'Average triglyceride predisposition (GCKR CT)', markers: [{ gene: 'GCKR', gt: 'CT' }] },
  hdl_cholesterol: { level: 0, verdict: 'Average HDL cholesterol predisposition', markers: [{ gene: 'LPL', gt: 'CC' }], lociCount: 17 },
  ldl_cholesterol: { level: 0, verdict: 'Average LDL cholesterol predisposition', markers: [], lociCount: 11 },
});

export const ARSHIYA_24G_NATIVE_TRAITS = Object.freeze({
  ...WAFA_24G_NATIVE_TRAITS,
  overweight: { level: -2, verdict: 'Predisposed to overweight (FTO AT, MC4R TC)', markers: [{ gene: 'FTO', gt: 'AT' }, { gene: 'MC4R', gt: 'TC' }] },
  early_onset_overweight: { level: -2, verdict: 'Predisposed to early-onset overweight in adults (FTO AT)', markers: [{ gene: 'FTO', gt: 'AT' }] },
  low_fat_diet: { level: 2, verdict: 'Favorable weight-loss response to a low-fat diet (IRS1 CC)', markers: [{ gene: 'IRS1', gt: 'CC' }] },
  emotional_eating: { level: -2, verdict: 'Predisposed to emotional eating (TAS2R38 AG)', markers: [{ gene: 'TAS2R38', gt: 'AG' }, { gene: 'MC4R', gt: 'TC' }] },
  ease_of_weight_loss: { level: 1, verdict: 'Favorable circadian weight regulation (CLOCK GG)', markers: [{ gene: 'TCF7L2', gt: 'CC' }, { gene: 'PPARG', gt: 'CC' }, { gene: 'CLOCK', gt: 'GG' }] },
  salt_hypertension: { level: -2, verdict: 'Elevated risk of salt-sensitive hypertension (AGT GG / AGTR1 AA)', markers: [{ gene: 'AGT', gt: 'GG' }, { gene: 'AGTR1', gt: 'AA' }] },
  cavities: { level: -1, verdict: 'Above-average predisposition to cavities (TAS1R2 GG)', markers: [{ gene: 'TAS1R2', gt: 'GG' }] },
  triglycerides: { level: 1, verdict: 'Favorable hepatic triglyceride response (GCKR CC)', markers: [{ gene: 'GCKR', gt: 'CC' }] },
  vitamin_e_supplementation: { level: 0, verdict: 'Normal vitamin E metabolism (ZPR1 CG, CYP4F2 TT)', markers: [{ gene: 'ZPR1', gt: 'CG' }, { gene: 'CYP4F2', gt: 'TT' }] },
});

const SAMPLE_NATIVE_TRAITS_MAP = {
  G000943554: HOSSAM_24G_NATIVE_TRAITS,
  '24G-QA-90421': HOSSAM_24G_NATIVE_TRAITS,
  G000943568: WAFA_24G_NATIVE_TRAITS,
  G001321423: ARSHIYA_24G_NATIVE_TRAITS,
};

function clampScore(value, min = 10, max = 96) {
  return Math.max(min, Math.min(max, Math.round(value)));
}

function levelToScore(level = 0) {
  if (level >= 2) return 88;
  if (level === 1) return 72;
  if (level === 0) return 56;
  if (level === -1) return 38;
  return 20;
}

export function resolveOverviewTier(scorePercent) {
  if (scorePercent >= 70) {
    return {
      tier: 'positive',
      tierLabel: 'Favorable',
      tierLabelEs: 'Favorable',
      tierLabelAr: 'مواتٍ وراثياً',
      color: '#1e8e3e',
      bg: '#e6f4ea',
      border: '#ceead6',
    };
  }
  if (scorePercent >= 50) {
    return {
      tier: 'medium_positive',
      tierLabel: 'Balanced / Moderate',
      tierLabelEs: 'Equilibrado',
      tierLabelAr: 'متوازن / متوسط',
      color: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
    };
  }
  if (scorePercent >= 35) {
    return {
      tier: 'medium_negative',
      tierLabel: 'Attention Needed',
      tierLabelEs: 'Requiere Atención',
      tierLabelAr: 'يحتاج عناية',
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
    };
  }
  return {
    tier: 'negative',
    tierLabel: 'High Priority',
    tierLabelEs: 'Prioridad Alta',
    tierLabelAr: 'أولوية عالية',
    color: '#d93025',
    bg: '#fce8e6',
    border: '#fad2cf',
  };
}

function resolveNotTestedBadge() {
  return {
    tier: 'not_tested',
    tierLabel: 'Pending GSA-24 RAW',
    tierLabelEs: 'Pendiente RAW GSA-24',
    tierLabelAr: 'يتطلب ملف RAW GSA-24',
    color: '#5f6368',
    bg: '#f1f3f4',
    border: '#dadce0',
  };
}

function formatMarkerTags(markers = [], max = 5) {
  return (markers || [])
    .filter((m) => m && m.gene && m.gt)
    .slice(0, max)
    .map((m) => (m.rsId ? `${m.gene} (${m.rsId}: ${m.gt})` : `${m.gene} (${m.gt})`));
}

function findTraitMarkers(traits, traitKey, geneNames = []) {
  const markers = traits?.[traitKey]?.markers || [];
  const wanted = new Set(geneNames.map((g) => g.toUpperCase()));
  return markers.filter((m) => wanted.has(String(m.gene || '').toUpperCase()));
}

function tagIfPresent(gene, gtValue) {
  return gtValue ? [`${gene} (${gtValue})`] : [];
}

function dedupeTags(list = [], max = 5) {
  return Array.from(new Set(list.filter(Boolean))).slice(0, max);
}

function weightedAvg(items = []) {
  const scored = items.filter((it) => typeof it.scorePercent === 'number' && !it.notTested);
  if (!scored.length) return 56;
  const totalW = scored.reduce((acc, it) => acc + (it.weight || 1), 0);
  const sum = scored.reduce((acc, it) => acc + it.scorePercent * (it.weight || 1), 0);
  return clampScore(sum / (totalW || 1));
}

function getGenotypeFromMap(snps = {}, gene) {
  const raw = snps[gene] ?? snps[gene?.toUpperCase()];
  if (!raw) return '';
  if (typeof raw === 'string') return raw.trim().toUpperCase();
  if (typeof raw === 'object' && raw.genotype) return String(raw.genotype).trim().toUpperCase();
  return '';
}

/**
 * Evaluates user-entered real blood lab values against 24Genomics clinical targets.
 * Separates inherited predisposition from actual current biochemistry.
 */
export function evaluateBloodBiomarkers(bloodLabs = {}, recommendedTests = []) {
  const safeLabs = bloodLabs && typeof bloodLabs === 'object' ? bloodLabs : {};
  return (recommendedTests || []).map((test) => {
    const rawVal = safeLabs[test.id];
    const numVal = rawVal !== undefined && rawVal !== null && String(rawVal).trim() !== '' ? Number(rawVal) : null;
    if (numVal === null || Number.isNaN(numVal)) {
      return {
        ...test,
        measuredValue: null,
        labStatus: 'pending',
        labStatusLabel: 'Pending Lab Result',
        labStatusLabelEs: 'Pendiente Analítica',
        labStatusLabelAr: 'بانتظار نتيجة المختبر',
        labColor: '#5f6368',
        labBg: '#f1f3f4',
        labBorder: '#dadce0',
        calibrationNote: null,
        calibrationNoteEs: null,
        calibrationNoteAr: null,
      };
    }

    let status = 'optimal';
    if (test.evalRule === 'max') {
      if (numVal > test.alertThreshold) status = 'action_needed';
      else if (numVal > test.optimalMax) status = 'borderline';
    } else if (test.evalRule === 'range') {
      if (numVal < test.alertLow || (test.alertHigh && numVal > test.alertHigh)) status = 'action_needed';
      else if (numVal < test.optimalMin || (test.optimalMax && numVal > test.optimalMax)) status = 'borderline';
    }

    if (status === 'optimal') {
      return {
        ...test,
        measuredValue: numVal,
        labStatus: 'optimal',
        labStatusLabel: 'Controlled / Optimal',
        labStatusLabelEs: 'Controlado / Óptimo',
        labStatusLabelAr: 'مضبوط ومثالي',
        labColor: '#137333',
        labBg: '#e6f4ea',
        labBorder: '#ceead6',
        calibrationNote: test.optimalAdvice || 'Current blood value is well controlled despite genetic predisposition; maintain current habits.',
        calibrationNoteEs: test.optimalAdviceEs || 'Tu valor en sangre está bien controlado pese a la predisposición genética; mantén tu pauta actual.',
        calibrationNoteAr: test.optimalAdviceAr || 'القيمة الحالية في الدم مضبوطة جيداً رغم الاستعداد الوراثي؛ حافظ على عاداتك الحالية.',
      };
    }
    if (status === 'borderline') {
      return {
        ...test,
        measuredValue: numVal,
        labStatus: 'borderline',
        labStatusLabel: 'Borderline · Monitor',
        labStatusLabelEs: 'En Límite · Vigilar',
        labStatusLabelAr: 'على الحد · يُنصح بالمراقبة',
        labColor: '#b45309',
        labBg: '#fffbeb',
        labBorder: '#fde68a',
        calibrationNote: test.borderlineAdvice || 'Slightly outside optimal range; apply dietary protocol and re-check in 8–12 weeks.',
        calibrationNoteEs: test.borderlineAdviceEs || 'Ligeramente fuera del rango óptimo; aplica el protocolo dietético y repite control en 8–12 semanas.',
        calibrationNoteAr: test.borderlineAdviceAr || 'خارج النطاق المثالي قليلاً؛ طبّق البروتوكول الغذائي وأعد الفحص بعد 8-12 أسبوعاً.',
      };
    }
    return {
      ...test,
      measuredValue: numVal,
      labStatus: 'action_needed',
      labStatusLabel: 'Active · Clinical Action',
      labStatusLabelEs: 'Activo · Acción Clínica',
      labStatusLabelAr: 'نشط · يتطلب متابعة طبية',
      labColor: '#c5221f',
      labBg: '#fce8e6',
      labBorder: '#fad2cf',
      calibrationNote: test.actionAdvice || 'Genetic risk is actively expressed in blood; review targeted protocol & dosage with your physician.',
      calibrationNoteEs: test.actionAdviceEs || 'El riesgo genético está activo en sangre; ajusta pauta y dosis dirigidas con tu médico.',
      calibrationNoteAr: test.actionAdviceAr || 'الاستعداد الوراثي ظاهر حالياً في التحليل؛ راجع الخطة والجرعات المخصصة مع طبيبك.',
    };
  });
}

export function computeAnthropometricMetrics(anthro = {}, recommendedDietId = 'mediterranean') {
  const weightKg = Number(anthro?.weightKg);
  const heightCm = Number(anthro?.heightCm);
  const age = Number(anthro?.age);
  if (!weightKg || !heightCm || !age) return null;
  const isMale = String(anthro?.sex || anthro?.gender || 'male').toLowerCase().startsWith('m');
  const bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + (isMale ? 5 : -161));
  const bmi = Number((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1));
  const actKey = String(anthro?.activityLevel || 'light').toLowerCase();
  const actMap = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 };
  const mult = actMap[actKey] || 1.375;
  const dee = Math.round(bmr * mult);
  const goalWeightKg = Number(anthro?.goalWeightKg) || null;
  const goalBmi = goalWeightKg ? Number((goalWeightKg / Math.pow(heightCm / 100, 2)).toFixed(1)) : null;

  let bmiCategory = 'Normal weight';
  let bmiCategoryEs = 'Normopeso';
  let bmiCategoryAr = 'وزن طبيعي';
  let bmiColor = '#1e8e3e';
  if (bmi < 18.5) {
    bmiCategory = 'Underweight';
    bmiCategoryEs = 'Bajo peso';
    bmiCategoryAr = 'نقص في الوزن';
    bmiColor = '#1a73e8';
  } else if (bmi >= 30) {
    bmiCategory = 'Obesity';
    bmiCategoryEs = 'Obesidad';
    bmiCategoryAr = 'سمنة';
    bmiColor = '#ea4335';
  } else if (bmi >= 25) {
    bmiCategory = 'Overweight / Pre-obesity';
    bmiCategoryEs = 'Sobrepeso';
    bmiCategoryAr = 'زيادة في الوزن';
    bmiColor = '#d97706';
  }

  // Safe target daily kcal calibrated to goal weight vs current weight
  let deltaKcal = 0;
  if (goalWeightKg && goalWeightKg < weightKg - 0.5) deltaKcal = -350;
  else if (goalWeightKg && goalWeightKg > weightKg + 0.5) deltaKcal = 250;
  else if (bmi >= 25) deltaKcal = -300;
  const targetKcal = Math.max(isMale ? 1500 : 1250, Math.round(dee + deltaKcal));

  // Calibrate macro percentages to the winning 24Genomics diet strategy
  const macroProfiles = {
    mediterranean: { proteinPct: 28, carbsPct: 37, fatsPct: 35 },
    highProtein: { proteinPct: 34, carbsPct: 36, fatsPct: 30 },
    lowCarb: { proteinPct: 30, carbsPct: 25, fatsPct: 45 },
    lowFat: { proteinPct: 30, carbsPct: 48, fatsPct: 22 },
    lowCalorie: { proteinPct: 30, carbsPct: 40, fatsPct: 30 },
  };
  const mp = macroProfiles[recommendedDietId] || macroProfiles.mediterranean;
  const proteinG = Math.round((targetKcal * (mp.proteinPct / 100)) / 4);
  const carbsG = Math.round((targetKcal * (mp.carbsPct / 100)) / 4);
  const fatsG = Math.round((targetKcal * (mp.fatsPct / 100)) / 9);
  const fiberG = isMale ? 34 : 28;

  return {
    weightKg,
    heightCm,
    age,
    sex: isMale ? 'Male' : 'Female',
    sexEs: isMale ? 'Masculino' : 'Femenino',
    sexAr: isMale ? 'ذكر' : 'أنثى',
    activityLevel: actKey,
    bmi,
    bmiCategory,
    bmiCategoryEs,
    bmiCategoryAr,
    bmiColor,
    goalWeightKg,
    goalBmi,
    bmr,
    dee,
    targetKcal,
    deltaKcal,
    macros: {
      proteinPct: mp.proteinPct,
      carbsPct: mp.carbsPct,
      fatsPct: mp.fatsPct,
      proteinG,
      carbsG,
      fatsG,
      fiberG,
      dietId: recommendedDietId,
    },
  };
}

/**
 * Evaluates all 9 clinical overview domains strictly from 24Genomics Nutrition 2.0
 * data (PDF native traits + genotypes) with automatic GSA-24 RAW upgrades when present.
 */
export function evaluate24gOverviewDomains({
  sampleCode = 'G000943554',
  genotypes = {},
  nativeTraits = null,
  rawGsa24Snps = null,
  anthropometrics = null,
  dietEffectivenessProfile = null,
  weightReboundProfile = null,
} = {}) {
  const baseNative = SAMPLE_NATIVE_TRAITS_MAP[sampleCode] || GENERIC_24G_NATIVE_TRAITS;
  const traits = { ...baseNative, ...(nativeTraits || {}) };
  const rawSnps = normalizeRawGsa24Snps(rawGsa24Snps);
  const hasRawData = Object.keys(rawSnps).length > 0;

  const gt = (gene) => getGenotypeFromMap(genotypes, gene);
  const t = (key) => traits[key] || { level: 0, verdict: 'Average population predisposition', markers: [] };

  const unlockedGsa24Capabilities = [];
  const pendingGsa24Capabilities = [];

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 1: WEIGHT CONTROL & MORPHOLOGY
  // ──────────────────────────────────────────────────────────────────────────
  const overweightScore = clampScore(levelToScore(t('overweight').level));
  const earlyBmiScore = clampScore(levelToScore(t('early_onset_overweight').level));
  const weightLossEaseScore = clampScore(levelToScore(t('ease_of_weight_loss').level));
  const reboundRiskPct = weightReboundProfile?.riskPercent ?? 58;
  const hasAdipoqRaw = Boolean(rawSnps.rs17300539);
  const adipoqAdjust = hasAdipoqRaw ? (rawSnps.rs17300539 === 'GG' ? -10 : rawSnps.rs17300539 === 'AA' ? 8 : 0) : 0;
  const reboundResilienceScore = clampScore(100 - reboundRiskPct + adipoqAdjust);

  const hasBmrRaw = Boolean(rawSnps.rs1799883 || rawSnps.rs2025804);
  const bmrScore = hasBmrRaw
    ? clampScore(
        60 +
          (rawSnps.rs1799883 === 'CC' ? 12 : rawSnps.rs1799883 === 'TT' ? -16 : -4) +
          (rawSnps.rs2025804 === 'AA' ? 10 : rawSnps.rs2025804 === 'GG' ? -12 : 0)
      )
    : clampScore(levelToScore(t('hypothyroidism').level) + (gt('CLOCK') === 'AA' ? -8 : 4));

  if (hasAdipoqRaw || hasBmrRaw) unlockedGsa24Capabilities.push('Weight Morphology (ADIPOQ/FABP2/LEPR)');
  else pendingGsa24Capabilities.push('Direct BMR & Rebound SNPs (ADIPOQ, FABP2, LEPR, ACSL5)');

  const d1SubTraits = [
    {
      id: 'overweight_risk',
      label: 'Genetic Risk of Overweight & Obesity',
      labelEs: 'Riesgo Genético de Sobrepeso y Obesidad',
      labelAr: 'الاستعداد الوراثي لزيادة الوزن والسمنة',
      scorePercent: overweightScore,
      ...resolveOverviewTier(overweightScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF',
      markers: dedupeTags([...formatMarkerTags(t('overweight').markers), ...tagIfPresent('FTO', gt('FTO')), ...tagIfPresent('MC4R', gt('MC4R'))], 4),
      patientNote: overweightScore < 40
        ? 'Higher inherited tendency to gain weight; structured meals with 30g+ protein keep weight stable.'
        : 'Standard genetic weight predisposition; balanced whole-food habits maintain a healthy BMI.',
      patientNoteEs: overweightScore < 40
        ? 'Mayor tendencia genética a ganar peso; comidas estructuradas con +30 g de proteína mantienen el peso estable.'
        : 'Predisposición ponderal estándar; hábitos equilibrados con comida real mantienen un IMC saludable.',
      patientNoteAr: overweightScore < 40
        ? 'ميل وراثي أعلى لزيادة الوزن؛ الوجبات المنظمة مع +30 غ بروتين تحافظ على ثبات وزنك.'
        : 'استعداد وراثي طبيعي للوزن؛ العادات الغذائية المتوازنة تحفظ مؤشر كتلة جسم صحي.',
      clinicalNote: t('overweight').verdict,
      clinicalNoteEs: overweightScore < 40
        ? 'Predisposición elevada a sobrepeso/IMC alto según marcadores FTO y MC4R de 24Genomics.'
        : 'Predisposición poblacional estándar a sobrepeso en panel 24Genomics.',
      weight: 1.3,
    },
    {
      id: 'bmi_early_onset',
      label: 'Adult BMI & Early-Onset Weight Trajectory',
      labelEs: 'Trayectoria de IMC y Sobrepeso Temprano Adulto',
      labelAr: 'مؤشر كتلة الجسم وزيادة الوزن المبكرة للبالغين',
      scorePercent: earlyBmiScore,
      ...resolveOverviewTier(earlyBmiScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF',
      markers: dedupeTags([...formatMarkerTags(t('early_onset_overweight').markers), ...tagIfPresent('FTO', gt('FTO'))], 3),
      patientNote: earlyBmiScore < 40
        ? 'Earlier adult tendency toward central weight gain; consistent meal timing prevents drift.'
        : 'Balanced adult BMI trajectory.',
      patientNoteEs: earlyBmiScore < 40
        ? 'Tendencia adulta temprana a ganar grasa central; horarios constantes previenen el aumento gradual.'
        : 'Trayectoria equilibrada de índice de masa corporal en edad adulta.',
      patientNoteAr: earlyBmiScore < 40
        ? 'ميل مبكر لتجمع الدهون الوسطية؛ الالتزام بمواعيد الوجبات يمنع زيادة الوزن.'
        : 'مسار متوازن لمؤشر كتلة الجسم لدى البالغين.',
      clinicalNote: t('early_onset_overweight').verdict,
      clinicalNoteEs: earlyBmiScore < 40
        ? 'Mayor susceptibilidad a incremento temprano del IMC adulto (FTO en 24Genomics).'
        : 'Trayectoria de IMC adulto dentro de la media poblacional.',
      weight: 1.0,
    },
    {
      id: 'rebound_weight',
      label: 'Post-Diet Weight Maintenance (Rebound Control)',
      labelEs: 'Control del Efecto Rebote tras Adelgazar',
      labelAr: 'الحفاظ على الوزن بعد الحمية (مقاومة الارتداد)',
      scorePercent: reboundResilienceScore,
      ...resolveOverviewTier(reboundResilienceScore),
      coverage: hasAdipoqRaw ? 'gsa24_raw' : 'proxy',
      sourceLabel: hasAdipoqRaw ? '24G PDF + GSA-24 RAW (ADIPOQ)' : '24G Polygenic Proxy',
      markers: dedupeTags([
        ...(hasAdipoqRaw ? [`ADIPOQ (rs17300539: ${rawSnps.rs17300539})`] : []),
        ...tagIfPresent('FTO', gt('FTO')),
        ...tagIfPresent('MC4R', gt('MC4R')),
        ...tagIfPresent('CLOCK', gt('CLOCK')),
        ...tagIfPresent('TAS2R38', gt('TAS2R38')),
      ], 5),
      patientNote: reboundResilienceScore < 45
        ? 'Avoid crash diets; anchor every meal with protein and use a gradual 2-week maintenance step-up.'
        : 'Steady post-diet weight retention when basic routine habits are preserved.',
      patientNoteEs: reboundResilienceScore < 45
        ? 'Evita dietas exprés; incluye proteína en cada comida y aplica una subida gradual de mantenimiento de 2 semanas.'
        : 'Buena estabilidad del peso tras adelgazar manteniendo horarios y hábitos regulares.',
      patientNoteAr: reboundResilienceScore < 45
        ? 'تجنب الحميات القاسية؛ اجعل البروتين أساس كل وجبة واتبع تثبيتاً تدريجياً لمدة أسبوعين.'
        : 'ثبات جيد للوزن بعد الحمية عند الاستمرار على العادات اليومية المتوازنة.',
      clinicalNote: `Rebound risk ${reboundRiskPct}% (${weightReboundProfile?.tierLabel || 'Moderate'}).`,
      clinicalNoteEs: `Riesgo compuesto de rebote ${reboundRiskPct}% (${weightReboundProfile?.tierLabelEs || 'Moderado'}) basado en saciedad, ritmo circadiano y conducta alimentaria 24Genomics.`,
      weight: 1.2,
    },
    {
      id: 'weight_loss_ease',
      label: 'Weight Loss Capability During Diet Interventions',
      labelEs: 'Facilidad de Pérdida de Peso en Intervenciones',
      labelAr: 'قابلية فقدان الوزن خلال الحميات',
      scorePercent: weightLossEaseScore,
      ...resolveOverviewTier(weightLossEaseScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF',
      markers: dedupeTags([...formatMarkerTags(t('ease_of_weight_loss').markers), ...tagIfPresent('TCF7L2', gt('TCF7L2')), ...tagIfPresent('PPARG', gt('PPARG')), ...tagIfPresent('CLOCK', gt('CLOCK'))], 4),
      patientNote: weightLossEaseScore >= 50
        ? 'Normal responsiveness to structured dietary interventions over 8–12 weeks.'
        : 'Slower diet-induced weight loss; prioritize patience, sleep hygiene, and resistance training.',
      patientNoteEs: weightLossEaseScore >= 50
        ? 'Respuesta normal a intervenciones dietéticas estructuradas durante 8–12 semanas.'
        : 'Pérdida ponderal más lenta; prioriza constancia, sueño profundo y entrenamiento de fuerza.',
      patientNoteAr: weightLossEaseScore >= 50
        ? 'استجابة طبيعية للخطط الغذائية المنظمة خلال 8 إلى 12 أسبوعاً.'
        : 'وتيرة أبطأ لفقدان الوزن؛ ركّز على الاستمرارية والنوم الجيد وتمارين المقاومة.',
      clinicalNote: t('ease_of_weight_loss').verdict,
      clinicalNoteEs: 'Evaluación directa del rasgo Ease of Weight Loss de 24Genomics (TCF7L2, PPARG, CLOCK).',
      weight: 1.0,
    },
    {
      id: 'thyroid_bmr_axis',
      label: hasBmrRaw ? 'Basal Metabolic Rate & Thyroid Axis' : 'Thyroid-Metabolic Rate Axis (24G Proxy)',
      labelEs: hasBmrRaw ? 'Tasa Metabólica Basal y Eje Tiroideo' : 'Eje Tiroideo y Ritmo Metabólico (Proxy 24G)',
      labelAr: 'المحور الدرقي ومعدل الأيض الأساسي',
      scorePercent: bmrScore,
      ...resolveOverviewTier(bmrScore),
      coverage: hasBmrRaw ? 'gsa24_raw' : 'proxy',
      sourceLabel: hasBmrRaw ? '24G GSA-24 RAW (FABP2/LEPR)' : '24G Thyroid (13 loci) + CLOCK',
      markers: dedupeTags(
        hasBmrRaw
          ? [
              ...(rawSnps.rs1799883 ? [`FABP2 (rs1799883: ${rawSnps.rs1799883})`] : []),
              ...(rawSnps.rs2025804 ? [`LEPR (rs2025804: ${rawSnps.rs2025804})`] : []),
            ]
          : [...formatMarkerTags(t('hypothyroidism').markers, 3), ...tagIfPresent('CLOCK', gt('CLOCK'))],
        4
      ),
      patientNote: 'Metabolic baseline shaped by thyroid genetics and circadian rhythm; early dinner supports overnight burn.',
      patientNoteEs: 'Ritmo basal modulado por genética tiroidea y reloj circadiano; cenar temprano favorece el gasto nocturno.',
      patientNoteAr: 'يتأثر الأيض الأساسي بالجينات الدرقية والإيقاع اليومي؛ العشاء المبكر يدعم الحرق الليلي.',
      clinicalNote: hasBmrRaw
        ? 'Direct FABP2/LEPR resting energy expenditure markers + 13-loci thyroid profile.'
        : `Proxy via 24G Hypothyroidism (${t('hypothyroidism').lociCount || 13} loci) + CLOCK circadian phase; direct FABP2/LEPR unlocks with GSA-24 RAW.`,
      clinicalNoteEs: hasBmrRaw
        ? 'Marcadores directos FABP2/LEPR de gasto basal + perfil tiroideo 13 loci.'
        : `Proxy mediante Hipotiroidismo 24G (${t('hypothyroidism').lociCount || 13} loci) + CLOCK; FABP2/LEPR se activan automáticamente con RAW GSA-24.`,
      weight: 0.8,
    },
  ];
  const d1Score = weightedAvg(d1SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 2: FAT & FATTY ACID METABOLISM
  // ──────────────────────────────────────────────────────────────────────────
  const ppargGt = gt('PPARG');
  const mufaScore = clampScore(
    (ppargGt === 'CC' ? 76 : 54) +
      (t('triglycerides_med_diet').level >= 1 ? 8 : 0) +
      (hasAdipoqRaw ? (rawSnps.rs17300539 === 'GG' ? -18 : 6) : 0)
  );
  const pufaScore = clampScore(levelToScore(t('omega6_levels').level) + (ppargGt === 'CC' ? 12 : 4));
  const fatHdlScore = clampScore(levelToScore(t('hdl_cholesterol').level));

  const d2SubTraits = [
    {
      id: 'mufa_response',
      label: 'Response to Monounsaturated Fats (MUFA / Olive Oil)',
      labelEs: 'Respuesta a Grasas Monoinsaturadas (AOVE / MUFA)',
      labelAr: 'الاستجابة للدهون الأحادية غير المشبعة (زيت الزيتون)',
      scorePercent: mufaScore,
      ...resolveOverviewTier(mufaScore),
      coverage: hasAdipoqRaw ? 'gsa24_raw' : 'direct',
      sourceLabel: hasAdipoqRaw ? '24G PDF + GSA-24 RAW' : '24G Nutrition PDF',
      markers: dedupeTags([
        ...tagIfPresent('PPARG', ppargGt),
        ...formatMarkerTags(t('triglycerides_med_diet').markers, 2),
        ...formatMarkerTags(t('fat_intake').markers, 1),
        ...(hasAdipoqRaw ? [`ADIPOQ (rs17300539: ${rawSnps.rs17300539})`] : []),
      ], 4),
      patientNote: mufaScore >= 65
        ? 'Strong response to cold-pressed extra-virgin olive oil, avocado, and raw almonds for satiety and lipids.'
        : 'Keep healthy MUFA portions measured (1–2 tbsp EVOO/day) while prioritizing lean proteins.',
      patientNoteEs: mufaScore >= 65
        ? 'Excelente respuesta al aceite de oliva virgen extra, aguacate y almendras crudas para saciedad y lípidos.'
        : 'Modera la porción de MUFAs (1–2 cucharadas de AOVE/día) priorizando proteínas limpias.',
      patientNoteAr: mufaScore >= 65
        ? 'استجابة ممتازة لزيت الزيتون البكر والأفوكادو واللوز النيء لدعم الشبع وصحة الدهون.'
        : 'اعتدل في حصص الدهون الأحادية (1-2 ملعقة زيت زيتون يومياً) مع التركيز على البروتين النقي.',
      clinicalNote: `PPARG${ppargGt ? ` (${ppargGt})` : ''} + LPL Mediterranean lipid interaction + FUT1 fat-intake tendency.`,
      clinicalNoteEs: `Interacción MUFA vía PPARG${ppargGt ? ` (${ppargGt})` : ''}, LPL en dieta mediterránea y tendencia de ingesta grasa FUT1.`,
      weight: 1.1,
    },
    {
      id: 'pufa_omega_pathway',
      label: 'Polyunsaturated Fats (PUFA · Omega-3 / Omega-6 Pathway)',
      labelEs: 'Grasas Poliinsaturadas (PUFA · Vía Omega-3 / Omega-6)',
      labelAr: 'استقلاب الدهون المتعددة غير المشبعة (أوميغا 3 و 6)',
      scorePercent: pufaScore,
      ...resolveOverviewTier(pufaScore),
      coverage: 'direct',
      sourceLabel: `24G Nutrition PDF (${t('omega6_levels').lociCount || 11} loci + PPARG)`,
      markers: dedupeTags([...tagIfPresent('PPARG', ppargGt), ...formatMarkerTags(t('omega6_levels').markers, 4)], 5),
      patientNote: 'Include wild fatty fish (salmon, sardines) 2–3x/week and avoid industrial seed oils to optimize omega-3/6 balance.',
      patientNoteEs: 'Incluye pescado azul salvaje (salmón, sardinas) 2–3 veces/semana y evita aceites de semillas refinados.',
      patientNoteAr: 'أدرج الأسماك الدهنية البرية (السلمون، السردين) 2-3 مرات أسبوعياً وتجنب زيوت البذور المكررة.',
      clinicalNote: `Evaluated across PPARG${ppargGt ? ` (${ppargGt})` : ''} + FADS1/FADS2/ELOVL2/PDXDC1 PUFA desaturase-elongase cluster.`,
      clinicalNoteEs: `Evaluado mediante PPARG${ppargGt ? ` (${ppargGt})` : ''} y el clúster de desaturasas/elongasas FADS1, FADS2, ELOVL2 y PDXDC1 de 24Genomics.`,
      weight: 1.1,
    },
    {
      id: 'fat_intake_hdl',
      label: 'Dietary Fat Response for HDL Improvement',
      labelEs: 'Respuesta de HDL a la Calidad de Grasa Dietética',
      labelAr: 'تأثير الدهون الغذائية في تحسين الكوليسترول النافع HDL',
      scorePercent: fatHdlScore,
      ...resolveOverviewTier(fatHdlScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (LIPC + CETP + ABCA1 + LPL)',
      markers: dedupeTags([
        ...formatMarkerTags(findTraitMarkers(traits, 'hdl_cholesterol', ['LIPC', 'CETP', 'ABCA1', 'LPL']), 4),
        ...tagIfPresent('LPL', gt('LPL')),
      ], 4),
      patientNote: 'Replacing refined starches and saturated fats with olive oil & fish supports protective HDL levels.',
      patientNoteEs: 'Sustituir almidones refinados y grasas saturadas por AOVE y pescado azul protege y eleva tu HDL.',
      patientNoteAr: 'استبدال النشويات المكررة والدهون المشبعة بزيت الزيتون والسمك يدعم ارتفاع الكوليسترول النافع HDL.',
      clinicalNote: 'Driven by hepatic lipase (LIPC), CETP, ABCA1, and LPL markers from 24G HDL panel.',
      clinicalNoteEs: 'Evaluado con lipasa hepática (LIPC), CETP, ABCA1 y LPL del panel HDL de 24Genomics.',
      weight: 1.0,
    },
  ];
  const d2Score = weightedAvg(d2SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 3: LIPID & CARDIOVASCULAR METABOLISM
  // ──────────────────────────────────────────────────────────────────────────
  const hdlScore = clampScore(levelToScore(t('hdl_cholesterol').level));
  const ldlScore = clampScore(levelToScore(t('ldl_cholesterol').level));
  const tgScore = clampScore(levelToScore(t('triglycerides').level) * 0.65 + levelToScore(t('triglycerides_med_diet').level) * 0.35);
  const tgHdlScore = clampScore((hdlScore + tgScore) / 2);
  const hasApobOxRaw = Boolean(rawSnps.rs676210);
  const ldlOxProtectionScore = hasApobOxRaw
    ? (rawSnps.rs676210 === 'GG' ? 28 : rawSnps.rs676210 === 'AG' ? 54 : 80)
    : clampScore(ldlScore * 0.55 + levelToScore(t('vitamin_e_supplementation').level) * 0.45);

  const tgHdlDynamicMarkers = dedupeTags([
    ...formatMarkerTags(findTraitMarkers(traits, 'ldl_cholesterol', ['HMGCR']), 1),
    ...tagIfPresent('GCKR', gt('GCKR')),
    ...tagIfPresent('LPL', gt('LPL')),
    ...formatMarkerTags(findTraitMarkers(traits, 'hdl_cholesterol', ['CETP', 'ABCA1']), 2),
  ], 4);

  const apobDynamicMarkers = dedupeTags([
    ...formatMarkerTags(findTraitMarkers(traits, 'ldl_cholesterol', ['APOB']), 1),
    ...formatMarkerTags(t('vitamin_e_supplementation').markers, 2),
    ...tagIfPresent('ZPR1', gt('ZPR1')),
  ], 3);

  const d3SubTraits = [
    {
      id: 'hdl_levels',
      label: 'HDL ("Good") Cholesterol Profile',
      labelEs: 'Perfil de Colesterol HDL ("Bueno")',
      labelAr: 'مستويات الكوليسترول النافع HDL',
      scorePercent: hdlScore,
      ...resolveOverviewTier(hdlScore),
      coverage: 'direct',
      sourceLabel: `24G Nutrition PDF (${t('hdl_cholesterol').lociCount || 17} loci)`,
      markers: formatMarkerTags(t('hdl_cholesterol').markers, 5),
      patientNote: hdlScore >= 65
        ? 'Favorable genetic baseline for protective HDL cholesterol.'
        : 'Prioritize aerobic movement, olive oil polyphenols, and omega-3 fish to lift HDL.',
      patientNoteEs: hdlScore >= 65
        ? 'Base genética favorable para mantener niveles protectores de colesterol HDL.'
        : 'Prioriza ejercicio aeróbico, polifenoles de AOVE y omega-3 marino para elevar tu HDL.',
      patientNoteAr: hdlScore >= 65
        ? 'أساس وراثي جيد للحفاظ على مستويات وقائية من الكوليسترول النافع HDL.'
        : 'اهتم بالمشي الهوائي وزيت الزيتون والأسماك الدهنية لرفع مستوى HDL.',
      clinicalNote: t('hdl_cholesterol').verdict,
      clinicalNoteEs: `Perfil poligénico HDL de 24Genomics (${t('hdl_cholesterol').lociCount || 17} loci).`,
      weight: 1.2,
    },
    {
      id: 'ldl_levels',
      label: 'LDL Cholesterol Regulation',
      labelEs: 'Regulación del Colesterol LDL',
      labelAr: 'تنظيم الكوليسترول الضار LDL',
      scorePercent: ldlScore,
      ...resolveOverviewTier(ldlScore),
      coverage: 'direct',
      sourceLabel: `24G Nutrition PDF (${t('ldl_cholesterol').lociCount || 11} loci)`,
      markers: formatMarkerTags(t('ldl_cholesterol').markers, 5),
      patientNote: ldlScore >= 50
        ? 'Population-average LDL clearance; soluble fiber (oats, legumes, greens) keeps ApoB particles low.'
        : 'Elevated genetic LDL tendency; strictly limit fatty red meats, butter, and deep-fried foods.',
      patientNoteEs: ldlScore >= 50
        ? 'Aclaramiento de LDL en la media; la fibra soluble (legumbres, avena, verduras) mantiene bajas las partículas ApoB.'
        : 'Mayor tendencia genética a LDL elevado; limita carnes grasas, mantequilla y frituras.',
      patientNoteAr: ldlScore >= 50
        ? 'تنظيم LDL ضمن المعدل الطبيعي؛ الألياف القابلة للذوبان تحافظ على انخفاض الجسيمات الضارة.'
        : 'ميل وراثي لارتفاع LDL؛ قلل اللحوم الدسمة والزبدة والمقليات.',
      clinicalNote: t('ldl_cholesterol').verdict,
      clinicalNoteEs: `Perfil poligénico LDL de 24Genomics (${t('ldl_cholesterol').lociCount || 11} loci: LDLR, APOB, CELSR2, ABCG8, PCSK9).`,
      weight: 1.2,
    },
    {
      id: 'triglyceride_levels',
      label: 'Triglyceride Clearance & Mediterranean Lipid Fit',
      labelEs: 'Triglicéridos y Respuesta a Dieta Mediterránea',
      labelAr: 'الدهون الثلاثية والاستجابة للحمية المتوسطية',
      scorePercent: tgScore,
      ...resolveOverviewTier(tgScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (TG + Med-Diet)',
      markers: dedupeTags([...formatMarkerTags(t('triglycerides').markers, 3), ...formatMarkerTags(t('triglycerides_med_diet').markers, 1), ...tagIfPresent('GCKR', gt('GCKR'))], 4),
      patientNote: tgScore >= 60
        ? 'Good triglyceride response on a Mediterranean pattern; avoid liquid sugars and excess evening starches.'
        : 'Higher triglyceride sensitivity to sugars and alcohol; prioritize marine omega-3 and low-GI meals.',
      patientNoteEs: tgScore >= 60
        ? 'Buena respuesta de triglicéridos en dieta mediterránea; evita azúcares líquidos y exceso de harinas por la noche.'
        : 'Mayor sensibilidad de triglicéridos a azúcares; prioriza omega-3 marino y comidas de bajo índice glucémico.',
      patientNoteAr: tgScore >= 60
        ? 'استجابة جيدة للدهون الثلاثية مع النمط المتوسطي؛ تجنب السكريات السائلة والنشويات المتأخرة.'
        : 'حساسية أعلى للدهون الثلاثية تجاه السكريات؛ ركز على أوميغا 3 والوجبات منخفضة المؤشر الجلايسيمي.',
      clinicalNote: `${t('triglycerides').verdict}. ${t('triglycerides_med_diet').verdict}.`,
      clinicalNoteEs: 'Integra predisposición basal a triglicéridos (GCKR/FADS1) y respuesta protectora a dieta mediterránea (LPL).',
      weight: 1.1,
    },
    {
      id: 'tg_hdl_ratio',
      label: 'Triglyceride / HDL Ratio Balance',
      labelEs: 'Equilibrio del Ratio Triglicéridos / HDL',
      labelAr: 'توازن نسبة الدهون الثلاثية إلى HDL',
      scorePercent: tgHdlScore,
      ...resolveOverviewTier(tgHdlScore),
      coverage: 'proxy',
      sourceLabel: '24G Composite (HMGCR + GCKR + LPL + CETP)',
      markers: tgHdlDynamicMarkers,
      patientNote: 'Balanced cardiometabolic lipid ratio supported by low-glycemic eating and regular walking.',
      patientNoteEs: 'Equilibrio lipídico cardiometabólico favorecido por comidas de bajo índice glucémico y caminar a diario.',
      patientNoteAr: 'توازن دهني قلبي جيد يدعمه الأكل منخفض السكر والمشي المنتظم.',
      clinicalNote: 'Composite TG/HDL balance across patient 24G HMGCR, GCKR, LPL, CETP, and ABCA1 markers.',
      clinicalNoteEs: 'Índice compuesto TG/HDL derivado dinámicamente de los marcadores lipídicos 24Genomics del paciente.',
      weight: 0.9,
    },
    {
      id: 'ldl_lipid_protection',
      label: hasApobOxRaw ? 'LDL Oxidation Susceptibility (APOB)' : 'LDL Particle Load & Lipid-Antioxidant Defense',
      labelEs: hasApobOxRaw ? 'Susceptibilidad a Oxidación de LDL (APOB)' : 'Protección Antioxidante de Partículas LDL',
      labelAr: 'حماية جزيئات LDL من الأكسدة الدهنية',
      scorePercent: ldlOxProtectionScore,
      ...resolveOverviewTier(ldlOxProtectionScore),
      coverage: hasApobOxRaw ? 'gsa24_raw' : 'proxy',
      sourceLabel: hasApobOxRaw ? '24G GSA-24 RAW (APOB rs676210)' : '24G Proxy (APOB + ZPR1/CYP4F2)',
      markers: hasApobOxRaw ? [`APOB (rs676210: ${rawSnps.rs676210})`] : apobDynamicMarkers,
      patientNote: ldlOxProtectionScore < 45
        ? 'Protect blood vessels with food-based antioxidants (EVOO polyphenols, berries, raw almonds) — avoid high-dose synthetic Vit E pills.'
        : 'Standard lipid oxidative protection with whole-food Mediterranean fats.',
      patientNoteEs: ldlOxProtectionScore < 45
        ? 'Protege tus vasos con antioxidantes de alimentos reales (polifenoles de AOVE, frutos rojos, almendras) y evita pastillas de Vitamina E sintética.'
        : 'Protección oxidativa lipídica estándar respaldada por grasas mediterráneas naturales.',
      patientNoteAr: ldlOxProtectionScore < 45
        ? 'احمِ الأوعية الدموية بمضادات الأكسدة الطبيعية (زيت الزيتون والتوت واللوز) وتجنب كبسولات فيتامين E الصناعي.'
        : 'حماية طبيعية ضد أكسدة الدهون عند الالتزام بالدهون المتوسطية الصحية.',
      clinicalNote: hasApobOxRaw
        ? 'Direct APOB rs676210 LDL oxidation variant evaluated from GSA-24 RAW.'
        : 'Evaluated via 24G APOB + ZPR1/CYP4F2 tocopherol handling; direct APOB rs676210 unlocks with GSA-24 RAW.',
      clinicalNoteEs: hasApobOxRaw
        ? 'Variante directa APOB rs676210 evaluada desde RAW GSA-24.'
        : 'Proxy con APOB + metabolismo de tocoferoles ZPR1/CYP4F2 de 24G; APOB rs676210 se activa con RAW GSA-24.',
      weight: 0.9,
    },
  ];
  const d3Score = weightedAvg(d3SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 4: CARBOHYDRATE METABOLISM
  // ──────────────────────────────────────────────────────────────────────────
  const gckrGt = gt('GCKR');
  const irs1Gt = gt('IRS1');
  const ftoGt = gt('FTO');
  const mlxiplMarkers = findTraitMarkers(traits, 'caffeine_addiction', ['MLXIPL']);
  const cetpMarkers = findTraitMarkers(traits, 'hdl_cholesterol', ['CETP']);

  const carbDriveScore = clampScore(levelToScore(t('carb_intake').level) * 0.5 + levelToScore(t('consume_sweets').level) * 0.5);
  const refinedCarbSensScore = clampScore(
    58 +
      (gckrGt === 'TT' ? -18 : gckrGt === 'CT' || gckrGt === 'TC' ? -8 : 10) +
      (irs1Gt === 'TT' ? -14 : irs1Gt === 'TC' || irs1Gt === 'CT' ? -6 : 10) +
      (rawSnps.rs1799883 === 'CC' ? -8 : 0)
  );
  const carbLipidScore = clampScore(
    60 +
      (gckrGt === 'TT' ? -16 : gckrGt === 'CT' || gckrGt === 'TC' ? -6 : 10) +
      (t('triglycerides_med_diet').level >= 1 ? 8 : -4)
  );
  const hasAmy1Raw = Boolean(rawSnps.rs11577390 || rawSnps.rs4244372);
  if (hasAmy1Raw) unlockedGsa24Capabilities.push('Starch Amylase (AMY1/AMY2)');
  else pendingGsa24Capabilities.push('Salivary Amylase Starch Digestion (AMY1/AMY2)');

  const d4SubTraits = [
    {
      id: 'carb_intake_drive',
      label: 'Carbohydrate & Sweet Intake Tendency',
      labelEs: 'Tendencia de Ingesta de Carbohidratos y Dulces',
      labelAr: 'الميل الوراثي للكربوهيدرات والحلويات',
      scorePercent: carbDriveScore,
      ...resolveOverviewTier(carbDriveScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF',
      markers: dedupeTags([...formatMarkerTags(t('carb_intake').markers, 2), ...formatMarkerTags(t('consume_sweets').markers, 1), ...formatMarkerTags(t('cavities').markers, 1), ...tagIfPresent('FUT1', gt('FUT1'))], 4),
      patientNote: carbDriveScore < 45
        ? 'Stronger pull toward sweet or quick-carb foods; pair berries with cinnamon and keep snacks savory.'
        : 'Balanced carbohydrate appetite; focus on whole, high-fiber complex carbs.',
      patientNoteEs: carbDriveScore < 45
        ? 'Mayor impulso hacia dulces y harinas rápidas; usa frutos rojos con canela y snacks salados/crujientes.'
        : 'Apetito equilibrado por carbohidratos; prioriza fuentes integrales ricas en fibra.',
      patientNoteAr: carbDriveScore < 45
        ? 'رغبة أعلى بالحلويات والنشويات السريعة؛ استخدم التوت مع القرفة ووجبات خفيفة مالحة.'
        : 'شهية متوازنة للكربوهيدرات؛ ركّز على الحبوب الكاملة والألياف.',
      clinicalNote: `${t('carb_intake').verdict}. ${t('consume_sweets').verdict}.`,
      clinicalNoteEs: 'Integra predisposición a ingesta de carbohidratos, apetencia dulce (FUT1) y receptor TAS1R2 de 24Genomics.',
      weight: 1.1,
    },
    {
      id: 'refined_carb_sensitivity',
      label: 'Refined Carbohydrate & Hepatic Lipogenesis Sensitivity',
      labelEs: 'Sensibilidad a Carbohidratos Refinados y Lipogénesis Hepática',
      labelAr: 'الحساسية للكربوهيدرات المكررة وتحويلها لدهون كبدية',
      scorePercent: refinedCarbSensScore,
      ...resolveOverviewTier(refinedCarbSensScore),
      coverage: rawSnps.rs1799883 ? 'gsa24_raw' : 'proxy',
      sourceLabel: rawSnps.rs1799883 ? '24G PDF + GSA-24 RAW (FABP2)' : '24G Hepatic Axis (GCKR + MLXIPL + IRS1)',
      markers: dedupeTags([...tagIfPresent('GCKR', gckrGt), ...formatMarkerTags(mlxiplMarkers, 1), ...tagIfPresent('IRS1', irs1Gt), ...tagIfPresent('FTO', ftoGt)], 4),
      patientNote: refinedCarbSensScore < 45
        ? 'Refined starches (white rice, white bread, pastries) spike insulin and store fat quickly. Follow the 1-2-3 Plate Rule and cool starches 24h.'
        : 'Moderate glycemic handling; still favor slow-release legumes, quinoa, and fibrous greens.',
      patientNoteEs: refinedCarbSensScore < 45
        ? 'Harinas blancas, arroz caliente y bollería elevan insulina y grasa rápido. Aplica la Regla del Plato 1-2-3 y enfría almidones 24 h.'
        : 'Manejo glucémico moderado; prioriza legumbres, quinoa y verduras fibrosas de absorción lenta.',
      patientNoteAr: refinedCarbSensScore < 45
        ? 'النشويات المكررة ترفع الإنسولين وتخزن الدهون سريعاً. التزم بقاعدة الطبق 1-2-3 وبرد الأرز 24 ساعة.'
        : 'تعامل سكري متوسط؛ فضّل البقوليات والكينوا والخضروات الغنية بالألياف.',
      clinicalNote: `GCKR${gckrGt ? ` (${gckrGt})` : ''} glucokinase & MLXIPL (ChREBP) hepatic lipogenesis + IRS1${irs1Gt ? ` (${irs1Gt})` : ''} insulin signaling.`,
      clinicalNoteEs: `Eje hepático glucoquinasa GCKR${gckrGt ? ` (${gckrGt})` : ''} + MLXIPL (ChREBP) + señalización IRS1${irs1Gt ? ` (${irs1Gt})` : ''}.`,
      weight: 1.3,
    },
    {
      id: 'carbs_lipid_impact',
      label: 'Carbohydrate Impact on Triglycerides & HDL',
      labelEs: 'Impacto de Carbohidratos sobre Triglicéridos y HDL',
      labelAr: 'تأثير الكربوهيدرات على الدهون الثلاثية و HDL',
      scorePercent: carbLipidScore,
      ...resolveOverviewTier(carbLipidScore),
      coverage: 'proxy',
      sourceLabel: '24G Composite (GCKR + MLXIPL + LPL)',
      markers: dedupeTags([...tagIfPresent('GCKR', gckrGt), ...formatMarkerTags(mlxiplMarkers, 1), ...tagIfPresent('LPL', gt('LPL')), ...formatMarkerTags(cetpMarkers, 1)], 4),
      patientNote: 'Keeping net carbs under 35–40g per meal protects both your blood sugar and your triglyceride/HDL balance.',
      patientNoteEs: 'Mantener <35–40 g de carbohidratos netos por comida protege tanto tu glucemia como tu equilibrio TG/HDL.',
      patientNoteAr: 'إبقاء الكربوهيدرات الصافية تحت 35-40 غ للوجبة يحمي سكر الدم وتوازن الدهون الثلاثية و HDL.',
      clinicalNote: 'Models carbohydrate-induced hypertriglyceridemia & secondary HDL drop via patient 24G GCKR, MLXIPL, LPL, and CETP markers.',
      clinicalNoteEs: 'Modela hipertrigliceridemia inducida por carbohidratos y descenso de HDL vía GCKR, MLXIPL, LPL y CETP de 24Genomics.',
      weight: 1.0,
    },
    hasAmy1Raw
      ? {
          id: 'starch_amylase',
          label: 'Starch Digestion Capability (AMY1/AMY2)',
          labelEs: 'Capacidad de Digestión de Almidón (AMY1/AMY2)',
          labelAr: 'القدرة على هضم النشويات (أميليز اللعاب)',
          scorePercent: rawSnps.rs11577390 === 'CC' ? 40 : 72,
          ...resolveOverviewTier(rawSnps.rs11577390 === 'CC' ? 40 : 72),
          coverage: 'gsa24_raw',
          sourceLabel: '24G GSA-24 RAW (AMY1)',
          markers: [
            ...(rawSnps.rs11577390 ? [`AMY1-2 (rs11577390: ${rawSnps.rs11577390})`] : []),
            ...(rawSnps.rs4244372 ? [`AMY1 (rs4244372: ${rawSnps.rs4244372})`] : []),
          ],
          patientNote: 'Evaluated from GSA-24 amylase markers; moderate starchy servings and chew thoroughly.',
          patientNoteEs: 'Evaluado desde marcadores AMY1 del archivo RAW GSA-24; modera raciones de almidón y mastica despacio.',
          patientNoteAr: 'تم التقييم عبر مؤشرات AMY1 من ملف RAW GSA-24؛ اعتدل في حصص النشويات وامضغ جيداً.',
          clinicalNote: 'Direct AMY1/AMY2 SNP tags extracted from 24Genomics Illumina GSA-24 RAW data.',
          clinicalNoteEs: 'SNPs directos AMY1/AMY2 extraídos del fichero RAW Illumina GSA-24 de 24Genomics.',
          weight: 0.9,
        }
      : {
          id: 'starch_amylase',
          label: 'Salivary Amylase Starch Digestion (AMY1)',
          labelEs: 'Digestión Salival de Almidón (AMY1)',
          labelAr: 'هضم النشويات اللعابي (AMY1)',
          scorePercent: null,
          notTested: true,
          ...resolveNotTestedBadge(),
          coverage: 'not_in_pdf',
          sourceLabel: 'Not in 24G PDF · Ready for GSA-24 RAW',
          markers: [],
          patientNote: null,
          patientNoteEs: null,
          patientNoteAr: null,
          clinicalNote: 'AMY1/AMY2 markers are not printed in 24Genetics Nutrition 2.0 PDF; auto-enabled when 24G GSA-24 RAW file is uploaded.',
          clinicalNoteEs: 'Los marcadores AMY1/AMY2 no figuran en el PDF 24Genetics Nutrition 2.0; se activan automáticamente al adjuntar el RAW GSA-24.',
          weight: 0,
        },
  ];
  const d4Score = weightedAvg(d4SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 5: GLUCOSE & INSULIN METABOLISM
  // ──────────────────────────────────────────────────────────────────────────
  const t2dMarkers = t('type2_diabetes').markers || [];
  const mtnr1bMarker = t2dMarkers.find((m) => m.gene === 'MTNR1B');
  const fastingDynamicMarkers = dedupeTags([
    ...tagIfPresent('GCKR', gckrGt),
    ...formatMarkerTags(findTraitMarkers(traits, 'type2_diabetes', ['MTNR1B', 'GLIS3', 'KCNJ11']), 3),
  ], 4);
  const insrDynamicMarkers = findTraitMarkers(traits, 'hypothyroidism', ['INSR']);

  const fastingGlucoseScore = clampScore(
    62 +
      (gckrGt === 'TT' ? -14 : gckrGt === 'CT' || gckrGt === 'TC' ? -6 : 8) +
      (mtnr1bMarker?.gt === 'GG' ? -16 : mtnr1bMarker?.gt === 'CG' || mtnr1bMarker?.gt === 'GC' ? -8 : 4)
  );
  const insulinResScore = clampScore(
    62 +
      (irs1Gt === 'TT' ? -20 : irs1Gt === 'TC' || irs1Gt === 'CT' ? -10 : 12) +
      (gt('TCF7L2') === 'TT' ? -18 : gt('TCF7L2') === 'CT' || gt('TCF7L2') === 'TC' ? -8 : 6) +
      (ppargGt === 'CC' ? 4 : -4)
  );
  const t2dScore = clampScore(levelToScore(t('type2_diabetes').level));

  const d5SubTraits = [
    {
      id: 'fasting_glucose',
      label: 'Fasting & Nocturnal Plasma Glucose Regulation',
      labelEs: 'Regulación de Glucosa en Ayunas y Nocturna',
      labelAr: 'تنظيم سكر الدم الصائم والليلي',
      scorePercent: fastingGlucoseScore,
      ...resolveOverviewTier(fastingGlucoseScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (GCKR + MTNR1B + GLIS3)',
      markers: fastingDynamicMarkers,
      patientNote: fastingGlucoseScore < 50
        ? 'Finish dinner before 19:30–20:00 and keep evening meals low-starch; late eating raises overnight blood sugar.'
        : 'Stable fasting glucose regulation with a standard 12-hour overnight fasting window.',
      patientNoteEs: fastingGlucoseScore < 50
        ? 'Termina la cena antes de las 19:30–20:00 con pocos almidones; cenar tarde eleva tu glucemia nocturna.'
        : 'Regulación estable de glucosa en ayunas respetando un descanso digestivo nocturno de 12 horas.',
      patientNoteAr: fastingGlucoseScore < 50
        ? 'أنهِ العشاء قبل 19:30-20:00 مع تقليل النشويات؛ الأكل المتأخر يرفع سكر الدم الليلي.'
        : 'تنظيم مستقر للسكر الصائم مع صيام ليلي طبيعي لمدة 12 ساعة.',
      clinicalNote: 'Evaluated via GCKR hepatic glucokinase + MTNR1B melatonin-beta-cell axis + GLIS3/KCNJ11 from 24G T2D/TG panels.',
      clinicalNoteEs: 'Evaluado con glucoquinasa hepática GCKR + eje melatonina-célula beta MTNR1B + GLIS3/KCNJ11 del panel 24Genomics.',
      weight: 1.2,
    },
    {
      id: 'insulin_resistance',
      label: 'Insulin Sensitivity & Post-Meal Clearance',
      labelEs: 'Sensibilidad a la Insulina y Respuesta Postprandial',
      labelAr: 'حساسية الإنسولين والاستجابة بعد الوجبات',
      scorePercent: insulinResScore,
      ...resolveOverviewTier(insulinResScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (IRS1 + TCF7L2 + PPARG + INSR)',
      markers: dedupeTags([...tagIfPresent('IRS1', irs1Gt), ...tagIfPresent('TCF7L2', gt('TCF7L2')), ...tagIfPresent('PPARG', ppargGt), ...formatMarkerTags(insrDynamicMarkers, 1)], 4),
      patientNote: insulinResScore < 50
        ? 'Cells respond better when meals start with leafy fiber and protein before carbs; walk 10–15 min after lunch.'
        : 'Healthy baseline insulin sensitivity; maintain regular strength training and fiber intake.',
      patientNoteEs: insulinResScore < 50
        ? 'Tus células responden mejor al empezar cada comida por verdura y proteína antes de carbohidratos; camina 10–15 min tras comer.'
        : 'Sensibilidad basal saludable a la insulina; mantén fuerza muscular y consumo diario de fibra.',
      patientNoteAr: insulinResScore < 50
        ? 'تستجيب خلاياك أفضل عند بدء الوجبة بالألياف والبروتين قبل الكربوهيدرات؛ امشِ 10-15 دقيقة بعد الغداء.'
        : 'حساسية طبيعية للإنسولين؛ حافظ على تمارين القوة وتناول الألياف يومياً.',
      clinicalNote: `Direct IRS1${irs1Gt ? ` (${irs1Gt})` : ''} receptor signaling combined with TCF7L2, PPARG, FTO, and INSR loci.`,
      clinicalNoteEs: `Señalización directa del receptor de insulina IRS1${irs1Gt ? ` (${irs1Gt})` : ''} combinada con TCF7L2, PPARG, FTO e INSR.`,
      weight: 1.3,
    },
    {
      id: 't2d_polygenic',
      label: 'Type 2 Diabetes Polygenic Risk',
      labelEs: 'Riesgo Poligénico de Diabetes Tipo 2',
      labelAr: 'الخطر الوراثي المتعدد للسكري من النوع الثاني',
      scorePercent: t2dScore,
      ...resolveOverviewTier(t2dScore),
      coverage: 'direct',
      sourceLabel: `24G Nutrition PDF (${t('type2_diabetes').lociCount || 32} GWAS loci)`,
      markers: formatMarkerTags(t2dMarkers, 6),
      patientNote: t2dScore >= 50
        ? 'Population-average inherited Type 2 diabetes risk; steady lifestyle habits keep HbA1c in the optimal zone.'
        : 'Elevated inherited Type 2 diabetes risk; monitor fasting glucose and HbA1c regularly with your doctor.',
      patientNoteEs: t2dScore >= 50
        ? 'Riesgo hereditario de diabetes tipo 2 en la media poblacional; hábitos estables mantienen la HbA1c óptima.'
        : 'Riesgo heredado elevado de diabetes tipo 2; revisa glucemia en ayunas y HbA1c periódicamente con tu médico.',
      patientNoteAr: t2dScore >= 50
        ? 'خطر وراثي متوسط للسكري من النوع الثاني؛ العادات الصحية تحافظ على HbA1c في النطاق المثالي.'
        : 'خطر وراثي مرتفع للسكري؛ راقب السكر الصائم والسكري التراكمي HbA1c بانتظام مع طبيبك.',
      clinicalNote: `${t('type2_diabetes').verdict}. Type 1 Diabetes baseline (${t('type1_diabetes').lociCount || 11} loci): ${t('type1_diabetes').verdict}.`,
      clinicalNoteEs: `Score GWAS de Diabetes Tipo 2 (${t('type2_diabetes').lociCount || 32} loci) + base autoinmune Diabetes Tipo 1 (${t('type1_diabetes').lociCount || 11} loci).`,
      weight: 1.2,
    },
  ];
  const d5Score = weightedAvg(d5SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 6: METABOLIC EFFICACY OF EXERCISE
  // ──────────────────────────────────────────────────────────────────────────
  const hasPpardRaw = Boolean(rawSnps.rs2016520);
  const lipcDynamicMarkers = formatMarkerTags(findTraitMarkers(traits, 'hdl_cholesterol', ['LIPC']), 2);
  const exerciseFatLossScore = clampScore(
    64 +
      (ftoGt === 'AA' ? 14 : ftoGt === 'AT' || ftoGt === 'AC' ? 10 : 4) +
      (ppargGt === 'CC' ? 8 : 0)
  );
  const cardioLipidScore = clampScore(hdlScore * 0.55 + levelToScore(t('triglycerides_med_diet').level) * 0.45);
  if (hasPpardRaw) unlockedGsa24Capabilities.push('Endurance HDL Exercise (PPARD rs2016520)');
  else pendingGsa24Capabilities.push('Endurance HDL Marker (PPARD rs2016520) & Sports Panel');

  const d6SubTraits = [
    {
      id: 'exercise_fat_loss',
      label: 'Exercise Efficiency for Body Fat Reduction',
      labelEs: 'Eficacia del Ejercicio para Reducir Grasa Corporal',
      labelAr: 'فعالية التمارين الرياضية في حرق الدهون',
      scorePercent: exerciseFatLossScore,
      ...resolveOverviewTier(exerciseFatLossScore),
      coverage: 'proxy',
      sourceLabel: '24G Nutrition PDF (FTO + PPARG + MC4R)',
      markers: dedupeTags([...tagIfPresent('FTO', ftoGt), ...tagIfPresent('PPARG', ppargGt), ...tagIfPresent('MC4R', gt('MC4R'))], 3),
      patientNote: 'Regular movement (brisk walking + 2–3 resistance sessions/week) actively offsets FTO weight risk by ~30%.',
      patientNoteEs: 'El movimiento regular (caminar a paso vivo + 2–3 sesiones de fuerza/semana) compensa hasta un ~30% el riesgo ponderal de FTO.',
      patientNoteAr: 'النشاط المنتظم (المشي السريع + 2-3 حصص مقاومة أسبوعياً) يقلل أثر جين FTO على زيادة الوزن بنحو 30%.',
      clinicalNote: 'FTO risk-allele carriers show amplified fat-loss attenuation from structured physical activity; PPARG enhances skeletal muscle insulin uptake.',
      clinicalNoteEs: 'Portadores de variantes FTO obtienen atenuación significativa del riesgo de obesidad con ejercicio estructurado; PPARG potencia captación muscular.',
      weight: 1.2,
    },
    {
      id: 'exercise_cardio_lipids',
      label: 'Cardio-Metabolic Benefit for HDL & Triglycerides',
      labelEs: 'Beneficio Aeróbico para Mejorar HDL y Triglicéridos',
      labelAr: 'فائدة التمارين الهوائية لتحسين HDL والدهون الثلاثية',
      scorePercent: cardioLipidScore,
      ...resolveOverviewTier(cardioLipidScore),
      coverage: 'proxy',
      sourceLabel: '24G Nutrition PDF (LIPC + LPL + TCF7L2)',
      markers: dedupeTags([...lipcDynamicMarkers, ...tagIfPresent('LPL', gt('LPL')), ...tagIfPresent('TCF7L2', gt('TCF7L2'))], 4),
      patientNote: 'Post-meal walks and moderate zone-2 cardio activate LPL to clear triglycerides and sustain protective HDL.',
      patientNoteEs: 'Caminatas post-comida y cardio moderado en zona 2 activan LPL para aclarar triglicéridos y sostener el HDL.',
      patientNoteAr: 'المشي بعد الوجبات والتمارين الهوائية المعتدلة تنشط إنزيم LPL لخفض الدهون الثلاثية ورفع HDL.',
      clinicalNote: 'Models lipid-clearing exercise responsiveness via patient 24G hepatic lipase (LIPC) and lipoprotein lipase (LPL).',
      clinicalNoteEs: 'Modela respuesta lipídica al ejercicio mediante lipasa hepática (LIPC) y lipoproteína lipasa muscular (LPL) de 24Genomics.',
      weight: 1.0,
    },
    hasPpardRaw
      ? {
          id: 'endurance_ppard',
          label: 'Endurance Exercise HDL Benefit (PPARD)',
          labelEs: 'Beneficio de Resistencia Aeróbica en HDL (PPARD)',
          labelAr: 'فائدة تمارين التحمل لرفع HDL (PPARD)',
          scorePercent: rawSnps.rs2016520 === 'TT' ? 32 : rawSnps.rs2016520 === 'CT' ? 58 : 82,
          ...resolveOverviewTier(rawSnps.rs2016520 === 'TT' ? 32 : rawSnps.rs2016520 === 'CT' ? 58 : 82),
          coverage: 'gsa24_raw',
          sourceLabel: '24G GSA-24 RAW (PPARD rs2016520)',
          markers: [`PPARD (rs2016520: ${rawSnps.rs2016520})`],
          patientNote: 'Endurance-specific HDL responsiveness evaluated directly from PPARD.',
          patientNoteEs: 'Respuesta específica de HDL al ejercicio de resistencia evaluada directamente desde PPARD.',
          patientNoteAr: 'تم تقييم استجابة HDL لتمارين التحمل مباشرة عبر جين PPARD.',
          clinicalNote: 'Direct PPARD rs2016520 marker decoded from 24Genomics Illumina GSA-24 RAW.',
          clinicalNoteEs: 'Marcador directo PPARD rs2016520 extraído del archivo RAW Illumina GSA-24.',
          weight: 1.0,
        }
      : {
          id: 'endurance_ppard',
          label: 'Endurance HDL Marker (PPARD) & Muscle Fiber Type',
          labelEs: 'Marcador de Resistencia HDL (PPARD) y Fibra Muscular',
          labelAr: 'مؤشر التحمل (PPARD) ونوع الألياف العضلية',
          scorePercent: null,
          notTested: true,
          ...resolveNotTestedBadge(),
          coverage: 'not_in_pdf',
          sourceLabel: 'Not in 24G Nutrition PDF · GSA-24 RAW / 24G Sport',
          markers: [],
          patientNote: null,
          patientNoteEs: null,
          patientNoteAr: null,
          clinicalNote: 'PPARD rs2016520 and athletic fiber/injury genes require 24Genomics GSA-24 RAW data or the 24Genetics Sport panel.',
          clinicalNoteEs: 'PPARD rs2016520 y genes de fibra/lesión deportiva requieren archivo RAW GSA-24 o el panel 24Genetics Sport.',
          weight: 0,
        },
  ];
  const d6Score = weightedAvg(d6SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 7: CELLULAR METHYLATION & ANTIOXIDANT DEFENSE (HONEST 24G SCOPE)
  // ──────────────────────────────────────────────────────────────────────────
  const methylationScore = clampScore(levelToScore(t('homocysteine').level));
  const lipidAntioxScore = clampScore(levelToScore(t('vitamin_e_supplementation').level) * 0.55 + levelToScore(t('vitamin_a_carotenoids').level) * 0.45);
  const redoxCofactorScore = clampScore(levelToScore(t('zinc').level) * 0.4 + levelToScore(t('iron_levels').level) * 0.3 + levelToScore(t('vitamin_b6').level) * 0.3);

  const detoxRawKeys = ['rs4880', 'rs1050450', 'rs1695', 'rs1800566', 'rs4680', 'rs1056836', 'rs1048943'];
  const presentDetoxRaw = detoxRawKeys.filter((rs) => Boolean(rawSnps[rs]));
  const hasDetoxRaw = presentDetoxRaw.length >= 2;
  let phase12Score = null;
  if (hasDetoxRaw) {
    let pts = 72;
    if (rawSnps.rs4880 === 'TT' || rawSnps.rs4880 === 'GG') pts -= 14;
    if (rawSnps.rs1050450 === 'AA' || rawSnps.rs1050450 === 'TT') pts -= 12;
    if (rawSnps.rs1695 === 'GG') pts -= 12;
    if (rawSnps.rs1800566 === 'AA' || rawSnps.rs1800566 === 'TT') pts -= 10;
    if (rawSnps.rs4680 === 'AA') pts -= 8;
    if (rawSnps.rs1056836 === 'GG') pts -= 10;
    phase12Score = clampScore(pts);
    unlockedGsa24Capabilities.push(`Phase I/II Antioxidant Enzymes (${presentDetoxRaw.length}/7 SNPs)`);
  } else {
    pendingGsa24Capabilities.push('Phase I/II Antioxidant Enzymes (SOD2, GPX1, GSTP1, NQO1, COMT, CYP1A1/1B1)');
  }

  const d7SubTraits = [
    {
      id: 'methylation_homocysteine',
      label: 'Cellular Methylation & Homocysteine Clearance',
      labelEs: 'Metilación Celular y Reciclaje de Homocisteína',
      labelAr: 'المثيلة الخلوية والتخلص من الهوموسيستئين',
      scorePercent: methylationScore,
      ...resolveOverviewTier(methylationScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (MTHFR + NBPF3)',
      markers: dedupeTags([...formatMarkerTags(t('homocysteine').markers, 2), ...formatMarkerTags(t('vitamin_b6').markers, 1), ...tagIfPresent('MTHFR', gt('MTHFR'))], 4),
      patientNote: methylationScore < 40
        ? 'Your methylation cycle needs active folate (L-5-MTHF) and daily leafy greens — avoid cheap synthetic folic acid.'
        : 'Normal genetic homocysteine recycling; maintain leafy greens and B-vitamin whole foods.',
      patientNoteEs: methylationScore < 40
        ? 'Tu ciclo de metilación requiere folato activo (L-5-MTHF) y hojas verdes a diario; evita el ácido fólico sintético.'
        : 'Reciclaje genético normal de homocisteína; mantén verduras de hoja verde y vitaminas B naturales.',
      patientNoteAr: methylationScore < 40
        ? 'دورة المثيلة تحتاج فولات نشط (L-5-MTHF) وأوراق خضراء يومياً؛ تجنب حمض الفوليك الصناعي.'
        : 'تدوير طبيعي للهوموسيستئين؛ استمر في تناول الخضروات الورقية وفيتامينات ب الطبيعية.',
      clinicalNote: `${t('homocysteine').verdict}. Supports Phase II transmethylation & glutathione synthesis precursor flow.`,
      clinicalNoteEs: 'Evaluación directa MTHFR/homocisteína + B6 (NBPF3) en 24Genomics; soporta transmetilación y síntesis de glutatión.',
      weight: 1.3,
    },
    {
      id: 'lipid_antioxidants',
      label: 'Lipid-Soluble Antioxidant Defense (Vit E & Carotenoids)',
      labelEs: 'Defensa Antioxidante Liposoluble (Vit E y Carotenoides)',
      labelAr: 'الدفاع المضاد للأكسدة الذائب في الدهون (فيتامين E والكاروتينات)',
      scorePercent: lipidAntioxScore,
      ...resolveOverviewTier(lipidAntioxScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (ZPR1 + CYP4F2 + PKD1L2)',
      markers: dedupeTags([...formatMarkerTags(t('vitamin_e_supplementation').markers, 2), ...formatMarkerTags(t('vitamin_a_carotenoids').markers, 2), ...tagIfPresent('ZPR1', gt('ZPR1'))], 4),
      patientNote: levelToScore(t('vitamin_e_supplementation').level) < 40
        ? 'Get antioxidant Vitamin E strictly from whole foods (EVOO, almonds, avocado) — do NOT take synthetic Vitamin E pills.'
        : 'Healthy fat-soluble antioxidant defense supported by colorful vegetables and cold-pressed olive oil.',
      patientNoteEs: levelToScore(t('vitamin_e_supplementation').level) < 40
        ? 'Obtén Vitamina E solo de alimentos naturales (AOVE, almendras, aguacate); NO tomes cápsulas de Vitamina E sintética.'
        : 'Defensa antioxidante liposoluble normal respaldada por vegetales coloridos y aceite de oliva virgen extra.',
      patientNoteAr: levelToScore(t('vitamin_e_supplementation').level) < 40
        ? 'احصل على فيتامين E من الغذاء الطبيعي فقط (زيت الزيتون واللوز والأفوكادو) وتجنب مكملاته الصناعية.'
        : 'دفاع مضاد للأكسدة جيد عبر الخضروات الملونة وزيت الزيتون البكر.',
      clinicalNote: `${t('vitamin_e_supplementation').verdict}. Carotenoids: ${t('vitamin_a_carotenoids').verdict}.`,
      clinicalNoteEs: 'Evalúa manejo de tocoferoles (ZPR1/CYP4F2) y carotenoides (PKD1L2) en 24Genomics Nutrition 2.0.',
      weight: 1.1,
    },
    {
      id: 'redox_cofactors',
      label: 'Redox Mineral Cofactors (Zinc, Iron & B6)',
      labelEs: 'Cofactores Minerales Antioxidantes (Zinc, Hierro y B6)',
      labelAr: 'المعادن المساعدة لمضادات الأكسدة (الزنك والحديد و B6)',
      scorePercent: redoxCofactorScore,
      ...resolveOverviewTier(redoxCofactorScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (Zinc + Iron + B6)',
      markers: dedupeTags([...formatMarkerTags(t('zinc').markers, 2), ...formatMarkerTags(t('iron_levels').markers, 2)], 4),
      patientNote: 'Adequate genetic baseline for zinc, iron, and B6 cofactors that power your natural cellular defense.',
      patientNoteEs: 'Base genética adecuada de zinc, hierro y B6, cofactores esenciales para la defensa celular natural.',
      patientNoteAr: 'مستوى وراثي مناسب للزنك والحديد وفيتامين B6 الداعمة للدفاع الخلوي الطبيعي.',
      clinicalNote: 'Covers Cu/Zn-SOD zinc availability (CA1/PPCDC), iron/Fenton balance (TF/TMPRSS6), and transsulfuration B6 cofactor (NBPF3).',
      clinicalNoteEs: 'Cubre biodisponibilidad de Zinc (CA1/PPCDC), equilibrio de Hierro (TF/TMPRSS6) y vitamina B6 (NBPF3) en 24Genomics.',
      weight: 0.9,
    },
    hasDetoxRaw
      ? {
          id: 'phase12_antioxidant_enzymes',
          label: 'Phase I/II Enzymatic Antioxidant Capability',
          labelEs: 'Capacidad Enzimática Antioxidante Fase I/II',
          labelAr: 'القدرة الإنزيمية لمضادات الأكسدة (المرحلة 1 و 2)',
          scorePercent: phase12Score,
          ...resolveOverviewTier(phase12Score),
          coverage: 'gsa24_raw',
          sourceLabel: `24G GSA-24 RAW (${presentDetoxRaw.length}/7 enzymes)`,
          markers: presentDetoxRaw.map((rs) => `${GSA24_TARGET_RSIDS[rs].gene} (${rs}: ${rawSnps[rs]})`),
          patientNote: 'Direct cellular free-radical enzyme profile evaluated from your 24Genomics GSA-24 raw dataset.',
          patientNoteEs: 'Perfil directo de enzimas antioxidantes celulares evaluado desde tu archivo RAW GSA-24 de 24Genomics.',
          patientNoteAr: 'تم تقييم الإنزيمات المضادة للأكسدة مباشرة من ملف البيانات الخام GSA-24.',
          clinicalNote: 'Direct SOD2, GPX1, GSTP1, NQO1, COMT, CYP1A1, and CYP1B1 genotypes decoded from 24G GSA-24 RAW.',
          clinicalNoteEs: 'Genotipos directos SOD2, GPX1, GSTP1, NQO1, COMT, CYP1A1 y CYP1B1 decodificados desde RAW GSA-24.',
          weight: 1.3,
        }
      : {
          id: 'phase12_antioxidant_enzymes',
          label: 'Classic Phase I/II ROS Enzymes (SOD2, GPX1, GSTP1, COMT)',
          labelEs: 'Enzimas Antioxidantes Fase I/II (SOD2, GPX1, GSTP1, COMT)',
          labelAr: 'إنزيمات إزالة السموم الكلاسيكية (SOD2/GPX1/GSTP1)',
          scorePercent: null,
          notTested: true,
          ...resolveNotTestedBadge(),
          coverage: 'not_in_pdf',
          sourceLabel: 'Not in 24G PDF · Ready for GSA-24 RAW',
          markers: [],
          patientNote: null,
          patientNoteEs: null,
          patientNoteAr: null,
          clinicalNote: 'Classic ROS/detox enzyme SNPs (SOD2, GPX1, GSTP1, NQO1, COMT, CYP1A1/1B1) are not reported in 24G Nutrition 2.0 PDF. Auto-evaluated once GSA-24 RAW is attached, or cross-check with blood GGT/Homocysteine/hs-CRP.',
          clinicalNoteEs: 'Los SNPs clásicos Fase I/II (SOD2, GPX1, GSTP1, NQO1, COMT, CYP1A1/1B1) no figuran en el PDF 24G Nutrition 2.0; se activan al adjuntar RAW GSA-24.',
          weight: 0,
        },
  ];
  const d7Score = weightedAvg(d7SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 8: FOOD INTOLERANCES & SENSITIVITIES (+ 24G EXCLUSIVE DAO & SALT)
  // ──────────────────────────────────────────────────────────────────────────
  const lactoseScore = clampScore(
    gt('MCM6') === 'GG' ? 20 : gt('MCM6') === 'AG' ? 46 : levelToScore(t('lactose_intolerance').level)
  );
  const hasHlaRaw = Boolean(rawSnps.rs2187668 || rawSnps.rs7454108);
  const celiacHlaRisk = hasHlaRaw
    ? rawSnps.rs2187668 === 'TT'
      ? 18
      : rawSnps.rs2187668 === 'CT' || rawSnps.rs2187668 === 'TC'
      ? 38
      : rawSnps.rs7454108 === 'CC' || rawSnps.rs7454108 === 'CT'
      ? 42
      : 82
    : null;
  const celiacScore = hasHlaRaw ? celiacHlaRisk : clampScore(levelToScore(t('coeliac_disease').level));

  const hasCyp1a2Raw = Boolean(rawSnps.rs762551);
  const caffeineScore = clampScore(
    levelToScore(t('caffeine_anxiety').level) * 0.65 +
      levelToScore(t('caffeine_addiction').level) * 0.35 +
      (hasCyp1a2Raw ? (rawSnps.rs762551 === 'CC' ? -14 : rawSnps.rs762551 === 'AC' || rawSnps.rs762551 === 'CA' ? -6 : 10) : 0)
  );
  const daoScore = clampScore(levelToScore(t('dao_deficiency').level));
  const saltScore = clampScore(levelToScore(t('salt_hypertension').level));

  const hasAldobRaw = Boolean(rawSnps.rs1800546 || rawSnps.rs76917243);
  const hasAldh2Raw = Boolean(rawSnps.rs671);

  if (hasHlaRaw) unlockedGsa24Capabilities.push('Celiac HLA-DQ2.5 / DQ8 Haplotypes');
  else pendingGsa24Capabilities.push('Celiac HLA-DQ2.5 / DQ8 Haplotypes (PDF uses 31 non-HLA loci)');
  if (hasCyp1a2Raw) unlockedGsa24Capabilities.push('Hepatic Caffeine Clearance (CYP1A2 rs762551)');
  else pendingGsa24Capabilities.push('Hepatic Caffeine Metabolism (CYP1A2 rs762551)');
  if (hasAldobRaw) unlockedGsa24Capabilities.push('Hereditary Fructose Intolerance (ALDOB)');
  else pendingGsa24Capabilities.push('Hereditary Fructose Intolerance (ALDOB)');
  if (hasAldh2Raw) unlockedGsa24Capabilities.push('Alcohol Metabolism (ALDH2 rs671)');
  else pendingGsa24Capabilities.push('Alcohol Acetaldehyde Metabolism (ALDH2 rs671)');

  const d8SubTraits = [
    {
      id: 'lactose_intolerance',
      label: 'Lactose Digestion Tolerance',
      labelEs: 'Tolerancia a la Digestión de Lactosa',
      labelAr: 'تحمل اللاكتوز وهضم الألبان',
      scorePercent: lactoseScore,
      ...resolveOverviewTier(lactoseScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (MCM6)',
      markers: dedupeTags([...formatMarkerTags(t('lactose_intolerance').markers), ...tagIfPresent('MCM6', gt('MCM6'))], 2),
      patientNote: lactoseScore < 50
        ? 'Reduced adult lactase persistence; swap cow milk and soft cheeses for A2 goat/sheep kefir or plant milks.'
        : 'Normal adult lactase persistence.',
      patientNoteEs: lactoseScore < 50
        ? 'Menor persistencia de lactasa adulta; cambia leche de vaca y quesos frescos por kéfir A2 de cabra/oveja o bebidas vegetales.'
        : 'Persistencia normal de la enzima lactasa en edad adulta.',
      patientNoteAr: lactoseScore < 50
        ? 'انخفاض تحمل اللاكتوز؛ استبدل حليب البقر والأجبان الطرية بكفير الماعز A2 أو الحليب النباتي.'
        : 'هضم طبيعي للاكتوز في مرحلة البلوغ.',
      clinicalNote: t('lactose_intolerance').verdict,
      clinicalNoteEs: 'Evaluación directa de hipolactasia adulta MCM6 en 24Genomics Nutrition 2.0.',
      weight: 1.2,
    },
    {
      id: 'coeliac_risk',
      label: hasHlaRaw ? 'Coeliac Disease (HLA-DQ + 31 GWAS Loci)' : 'Coeliac Predisposition (Non-HLA Polygenic)',
      labelEs: hasHlaRaw ? 'Enfermedad Celíaca (HLA-DQ + 31 Loci GWAS)' : 'Predisposición Celíaca (Poligénica No-HLA)',
      labelAr: 'الاستعداد الوراثي للسيلياك (الغلوتين)',
      scorePercent: celiacScore,
      ...resolveOverviewTier(celiacScore),
      coverage: hasHlaRaw ? 'gsa24_raw' : 'direct',
      sourceLabel: hasHlaRaw ? '24G PDF + GSA-24 RAW (HLA-DQ)' : `24G Nutrition PDF (${t('coeliac_disease').lociCount || 31} non-HLA loci)`,
      markers: hasHlaRaw
        ? [
            ...(rawSnps.rs2187668 ? [`HLA-DQ2.5 (rs2187668: ${rawSnps.rs2187668})`] : []),
            ...(rawSnps.rs7454108 ? [`HLA-DQ8 (rs7454108: ${rawSnps.rs7454108})`] : []),
          ]
        : formatMarkerTags(t('coeliac_disease').markers, 5),
      patientNote: 'Population-average polygenic score; consult your physician before eliminating gluten if GI symptoms occur.',
      patientNoteEs: 'Puntuación poligénica en la media; consulta con tu médico antes de retirar el gluten si presentas síntomas digestivos.',
      patientNoteAr: 'تقييم وراثي متوسط؛ استشر طبيبك دائماً قبل إزالة الغلوتين عند وجود أعراض هضمية.',
      clinicalNote: hasHlaRaw
        ? 'Combined HLA-DQ haplotype + 31 non-HLA GWAS loci evaluated.'
        : 'IMPORTANT: 24Genetics Nutrition 2.0 evaluates 31 non-HLA GWAS loci (Dubois 2010). Does NOT replace HLA-DQ2.5/DQ8 typing or anti-tTG serology to rule out coeliac disease.',
      clinicalNoteEs: hasHlaRaw
        ? 'Haplotipos HLA-DQ + 31 loci GWAS no-HLA evaluados conjuntamente.'
        : 'IMPORTANTE: 24Genetics Nutrition 2.0 evalúa 31 loci GWAS no-HLA. No sustituye el tipado HLA-DQ2.5/DQ8 ni la serología anti-tTG.',
      clinicalDisclaimer: hasHlaRaw
        ? null
        : 'Non-HLA polygenic score (31 loci); does not exclude HLA-DQ2/DQ8. Confirm clinically with anti-tTG serology if symptomatic.',
      clinicalDisclaimerEs: hasHlaRaw
        ? null
        : 'Score poligénico no-HLA (31 loci); no descarta HLA-DQ2/DQ8. Confirmar con serología anti-tTG si existen síntomas.',
      clinicalDisclaimerAr: hasHlaRaw
        ? null
        : 'تقييم متعدد الجينات غير HLA (31 موقعاً)؛ لا يغني عن فحص HLA-DQ2/DQ8 أو تحاليل الأجسام المضادة عند وجود أعراض.',
      weight: 1.0,
    },
    {
      id: 'caffeine_response',
      label: hasCyp1a2Raw ? 'Caffeine Metabolism & Neuro-Sensitivity' : 'Caffeine Neuro-Anxiety & Consumption Drive',
      labelEs: hasCyp1a2Raw ? 'Metabolismo y Neuro-Sensibilidad a la Cafeína' : 'Neuro-Ansiedad y Tendencia de Consumo de Cafeína',
      labelAr: 'حساسية الكافيين والقلق وجودة النوم',
      scorePercent: caffeineScore,
      ...resolveOverviewTier(caffeineScore),
      coverage: hasCyp1a2Raw ? 'gsa24_raw' : 'direct',
      sourceLabel: hasCyp1a2Raw ? '24G PDF + GSA-24 RAW (CYP1A2)' : '24G Nutrition PDF (ADORA2A + POR + ABCG2)',
      markers: dedupeTags([
        ...formatMarkerTags(t('caffeine_anxiety').markers, 1),
        ...tagIfPresent('ADORA2A', gt('ADORA2A')),
        ...formatMarkerTags(t('caffeine_addiction').markers, 3),
        ...(hasCyp1a2Raw ? [`CYP1A2 (rs762551: ${rawSnps.rs762551})`] : []),
      ], 5),
      patientNote: caffeineScore < 45
        ? 'Higher nervous-system sensitivity to caffeine (ADORA2A): keep coffee strictly before 11:00–12:00 PM to protect deep sleep.'
        : 'Balanced caffeine tolerance; still avoid caffeine within 6 hours of bedtime.',
      patientNoteEs: caffeineScore < 45
        ? 'Mayor sensibilidad nerviosa a la cafeína (ADORA2A): toma café solo antes de las 11:00–12:00 para proteger el sueño profundo.'
        : 'Tolerancia equilibrada a la cafeína; evita estimulantes en las 6 horas previas a dormir.',
      patientNoteAr: caffeineScore < 45
        ? 'حساسية عصبية أعلى للكافيين (ADORA2A): اجعل القهوة قبل الساعة 11:00-12:00 ظهراً لحماية النوم العميق.'
        : 'تحمل متوازن للكافيين؛ تجنب المنبهات قبل النوم بـ 6 ساعات.',
      clinicalNote: hasCyp1a2Raw
        ? `ADORA2A anxiety receptor + CYP1A2 (${rawSnps.rs762551}) hepatic clearance + 8 consumption loci.`
        : 'Evaluated via ADORA2A anxiety receptor + POR/ABCG2/GCKR consumption cluster (CYP1A2 not printed in 24G Nutrition PDF; auto-enabled with GSA-24 RAW).',
      clinicalNoteEs: hasCyp1a2Raw
        ? `Receptor ADORA2A + aclaramiento hepático CYP1A2 (${rawSnps.rs762551}) + 8 loci de consumo.`
        : 'Evaluado mediante ADORA2A + clúster de consumo POR/ABCG2/GCKR (CYP1A2 no figura en el PDF 24G; se activa con RAW GSA-24).',
      weight: 1.2,
    },
    {
      id: 'histamine_dao',
      label: 'Histamine / DAO Enzyme Tolerance (24G Native)',
      labelEs: 'Tolerancia a Histamina / Enzima DAO (Nativo 24G)',
      labelAr: 'تحمل الهيستامين وإنزيم DAO (حصري 24Genomics)',
      scorePercent: daoScore,
      ...resolveOverviewTier(daoScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (AOC1 ×2)',
      markers: formatMarkerTags(t('dao_deficiency').markers, 2),
      patientNote: daoScore < 45
        ? 'Reduced histamine breakdown (DAO); favor freshly cooked meats/fish over aged cheeses, canned fish, or fermented sauces.'
        : 'Normal genetic DAO enzyme baseline for clearing dietary histamine.',
      patientNoteEs: daoScore < 45
        ? 'Menor degradación de histamina (DAO); prioriza carnes/pescados recién cocinados frente a curados, conservas o salsas fermentadas.'
        : 'Actividad genética normal de la enzima DAO para degradar histamina dietética.',
      patientNoteAr: daoScore < 45
        ? 'انخفاض تفكيك الهيستامين (DAO)؛ فضّل الأطعمة الطازجة المطبوخة حديثاً على الأجبان المعتقة والمعلبات.'
        : 'نشاط وراثي طبيعي لإنزيم DAO لتفكيك الهيستامين الغذائي.',
      clinicalNote: t('dao_deficiency').verdict,
      clinicalNoteEs: 'Evaluación directa de actividad enzimática DAO (AOC1 ×2) nativa en 24Genomics Nutrition 2.0.',
      is24gBonus: true,
      weight: 1.0,
    },
    {
      id: 'salt_sensitivity',
      label: 'Sodium / Salt-Sensitive Blood Pressure (24G 4-Gene)',
      labelEs: 'Presión Arterial Sensible al Sodio / Sal (4 Genes 24G)',
      labelAr: 'حساسية ضغط الدم للصوديوم والملح (4 جينات 24G)',
      scorePercent: saltScore,
      ...resolveOverviewTier(saltScore),
      coverage: 'direct',
      sourceLabel: '24G Nutrition PDF (AGT/AGTR1/ADD1/SLC4A5)',
      markers: dedupeTags([...formatMarkerTags(t('salt_hypertension').markers, 4), ...tagIfPresent('AGT', gt('AGT'))], 4),
      patientNote: saltScore < 45
        ? 'Higher blood-pressure reactivity to sodium; season with herbs, sumac, lemon, and keep daily salt <5g.'
        : 'Average blood-pressure response to dietary sodium; still avoid ultra-processed high-salt foods.',
      patientNoteEs: saltScore < 45
        ? 'Mayor sensibilidad de la tensión arterial al sodio; sazona con hierbas, limón y especias manteniendo <5 g de sal/día.'
        : 'Respuesta tensional media al sodio dietético; evita igualmente ultraprocesados ricos en sal.',
      patientNoteAr: saltScore < 45
        ? 'استجابة أعلى لضغط الدم تجاه الصوديوم؛ استخدم الأعشاب والليمون والتوابل وأبقِ الملح أقل من 5 غ يومياً.'
        : 'استجابة طبيعية لضغط الدم تجاه الملح؛ تجنب الأطعمة فائقة المعالجة عالية الصوديوم.',
      clinicalNote: t('salt_hypertension').verdict,
      clinicalNoteEs: 'Evaluación multigénica de sensibilidad tensional al sodio (AGT, AGTR1, ADD1, SLC4A5) en 24Genomics.',
      is24gBonus: true,
      weight: 1.0,
    },
    hasAldobRaw
      ? {
          id: 'fructose_intolerance',
          label: 'Hereditary Fructose Intolerance (ALDOB)',
          labelEs: 'Intolerancia Hereditaria a la Fructosa (ALDOB)',
          labelAr: 'عدم تحمل الفركتوز الوراثي (ALDOB)',
          scorePercent: rawSnps.rs1800546 === 'CC' ? 86 : 30,
          ...resolveOverviewTier(rawSnps.rs1800546 === 'CC' ? 86 : 30),
          coverage: 'gsa24_raw',
          sourceLabel: '24G GSA-24 RAW (ALDOB)',
          markers: [
            ...(rawSnps.rs1800546 ? [`ALDOB (rs1800546: ${rawSnps.rs1800546})`] : []),
            ...(rawSnps.rs76917243 ? [`ALDOB (rs76917243: ${rawSnps.rs76917243})`] : []),
          ],
          patientNote: rawSnps.rs1800546 === 'CC' ? 'Low genetic risk for hereditary fructose intolerance.' : 'Variant detected in ALDOB — consult specialist.',
          patientNoteEs: rawSnps.rs1800546 === 'CC' ? 'Bajo riesgo genético de intolerancia hereditaria a fructosa.' : 'Variante detectada en ALDOB — consultar con especialista.',
          patientNoteAr: rawSnps.rs1800546 === 'CC' ? 'خطر وراثي منخفض لعدم تحمل الفركتوز.' : 'تم رصد متغير في ALDOB — يُنصح بمراجعة الطبيب.',
          clinicalNote: 'Direct ALDOB genotypes decoded from 24Genomics GSA-24 RAW.',
          clinicalNoteEs: 'Genotipos directos ALDOB decodificados desde archivo RAW GSA-24.',
          weight: 0.8,
        }
      : {
          id: 'fructose_intolerance',
          label: 'Hereditary Fructose Intolerance (ALDOB)',
          labelEs: 'Intolerancia Hereditaria a la Fructosa (ALDOB)',
          labelAr: 'عدم تحمل الفركتوز الوراثي (ALDOB)',
          scorePercent: null,
          notTested: true,
          ...resolveNotTestedBadge(),
          coverage: 'not_in_pdf',
          sourceLabel: 'Not in 24G PDF · Ready for GSA-24 RAW',
          markers: [],
          patientNote: null,
          patientNoteEs: null,
          patientNoteAr: null,
          clinicalNote: 'ALDOB hereditary fructose intolerance variants are not included in 24G Nutrition 2.0 PDF; auto-enabled with GSA-24 RAW.',
          clinicalNoteEs: 'Las variantes ALDOB no se incluyen en el PDF 24G Nutrition 2.0; se activan automáticamente con RAW GSA-24.',
          weight: 0,
        },
    hasAldh2Raw
      ? {
          id: 'alcohol_metabolism',
          label: 'Alcohol Acetaldehyde Metabolism (ALDH2)',
          labelEs: 'Metabolismo del Alcohol / Acetaldehído (ALDH2)',
          labelAr: 'استقلاب الكحول (ALDH2)',
          scorePercent: rawSnps.rs671 === 'GG' ? 84 : rawSnps.rs671 === 'AG' || rawSnps.rs671 === 'GA' ? 38 : 18,
          ...resolveOverviewTier(rawSnps.rs671 === 'GG' ? 84 : rawSnps.rs671 === 'AG' || rawSnps.rs671 === 'GA' ? 38 : 18),
          coverage: 'gsa24_raw',
          sourceLabel: '24G GSA-24 RAW (ALDH2 rs671)',
          markers: [`ALDH2 (rs671: ${rawSnps.rs671})`],
          patientNote: rawSnps.rs671 === 'GG' ? 'Standard ALDH2 acetaldehyde clearance.' : 'Slow ALDH2 clearance; avoid alcohol due to flushing/toxicity risk.',
          patientNoteEs: rawSnps.rs671 === 'GG' ? 'Aclaramiento normal de acetaldehído (ALDH2).' : 'Metabolismo lento ALDH2; evitar alcohol por riesgo de toxicidad.',
          patientNoteAr: rawSnps.rs671 === 'GG' ? 'تصفية طبيعية للأسيتالديهيد (ALDH2).' : 'استقلاب بطيء للكحول؛ يُنصح بتجنبه تماماً.',
          clinicalNote: 'Direct ALDH2 rs671 genotype decoded from 24Genomics GSA-24 RAW.',
          clinicalNoteEs: 'Genotipo directo ALDH2 rs671 decodificado desde RAW GSA-24.',
          weight: 0.8,
        }
      : {
          id: 'alcohol_metabolism',
          label: 'Alcohol Metabolism (ALDH2)',
          labelEs: 'Metabolismo del Alcohol (ALDH2)',
          labelAr: 'استقلاب الكحول (ALDH2)',
          scorePercent: null,
          notTested: true,
          ...resolveNotTestedBadge(),
          coverage: 'not_in_pdf',
          sourceLabel: 'Not in 24G PDF · Ready for GSA-24 RAW',
          markers: [],
          patientNote: null,
          patientNoteEs: null,
          patientNoteAr: null,
          clinicalNote: 'ALDH2 rs671 is not included in 24G Nutrition 2.0 PDF; auto-enabled with GSA-24 RAW or 24G Health panel.',
          clinicalNoteEs: 'ALDH2 rs671 no figura en el PDF 24G Nutrition 2.0; se activa automáticamente con RAW GSA-24.',
          weight: 0,
        },
  ];
  const d8Score = weightedAvg(d8SubTraits);

  // ──────────────────────────────────────────────────────────────────────────
  // DOMAIN 9: EFFECTIVENESS OF DIETS (LINKED TO 5-STRATEGY DIET ENGINE)
  // ──────────────────────────────────────────────────────────────────────────
  const topDiet = dietEffectivenessProfile?.recommendedDiet?.primary;
  const d9Score = topDiet?.scorePercent ?? 76;

  const domains = [
    {
      id: 'weight_morphology',
      number: 1,
      title: 'Weight Control & Morphology',
      titleEs: 'Control de Peso y Morfología Metabólica',
      titleAr: 'التحكم بالوزن والبنية الأيضية',
      scorePercent: d1Score,
      ...resolveOverviewTier(d1Score),
      summaryPatient: d1Score < 45
        ? 'Your DNA carries stronger weight-gain & rebound signals; protein-first meals and steady timing keep results locked in.'
        : 'Balanced weight-control genetics with reliable response to structured Mediterranean nutrition.',
      summaryPatientEs: d1Score < 45
        ? 'Tu ADN muestra mayor predisposición al aumento de peso y rebote; comidas centradas en proteína y horarios regulares consolidan resultados.'
        : 'Genética de control ponderal equilibrada con buena respuesta a una pauta mediterránea estructurada.',
      summaryPatientAr: d1Score < 45
        ? 'يحمل حمضك النووي إشارات أقوى لزيادة الوزن والارتداد؛ الوجبات الغنية بالبروتين وتثبيت المواعيد تحمي نتائجك.'
        : 'استعداد وراثي متوازن للتحكم بالوزن مع استجابة جيدة للنظام المتوسطي المنظم.',
      summaryClinical: 'Synthesizes 24G Overweight (FTO/MC4R), Early-Onset BMI, Weight-Loss Ease (TCF7L2/PPARG/CLOCK), Rebound Proxy, and Thyroid-Metabolic Axis.',
      summaryClinicalEs: 'Integra Sobrepeso (FTO/MC4R), IMC temprano, Facilidad de pérdida (TCF7L2/PPARG/CLOCK), Proxy de rebote y Eje Tiroideo de 24Genomics.',
      subTraits: d1SubTraits,
    },
    {
      id: 'fat_metabolism',
      number: 2,
      title: 'Fat & Fatty Acid Metabolism',
      titleEs: 'Metabolismo de Grasas y Ácidos Grasos',
      titleAr: 'استقلاب الدهون والأحماض الدهنية',
      scorePercent: d2Score,
      ...resolveOverviewTier(d2Score),
      summaryPatient: 'Good responsiveness to Mediterranean MUFAs (olive oil) and marine omega-3s; keep saturated animal fats moderated.',
      summaryPatientEs: 'Buena respuesta a MUFAs mediterráneos (AOVE) y omega-3 marino; mantén moderadas las grasas saturadas animales.',
      summaryPatientAr: 'استجابة جيدة لزيت الزيتون البكر وأوميغا 3 البحري مع ضرورة الاعتدال في الدهون المشبعة.',
      summaryClinical: 'Integrates PPARG MUFA sensitivity, 11-loci FADS1/FADS2/ELOVL2 PUFA cluster, and LIPC / LPL dietary fat-to-HDL response.',
      summaryClinicalEs: 'Integra sensibilidad MUFA (PPARG), clúster PUFA de 11 loci (FADS1/FADS2/ELOVL2) y respuesta grasa→HDL (LIPC/LPL).',
      subTraits: d2SubTraits,
    },
    {
      id: 'lipid_metabolism',
      number: 3,
      title: 'Lipid & Cardiovascular Metabolism',
      titleEs: 'Metabolismo Lipídico y Cardiovascular',
      titleAr: 'استقلاب الدهون والكوليسترول وصحة القلب',
      scorePercent: d3Score,
      ...resolveOverviewTier(d3Score),
      summaryPatient: 'Multi-gene lipid profile across HDL, LDL, and triglycerides; whole-food antioxidants protect LDL particles.',
      summaryPatientEs: 'Perfil lipídico multigénico en HDL, LDL y triglicéridos; los antioxidantes de comida real protegen tus partículas LDL.',
      summaryPatientAr: 'ملف دهني متعدد الجينات للكوليسترول والدهون الثلاثية؛ مضادات الأكسدة الطبيعية تحمي جزيئات LDL.',
      summaryClinical: '33+ lipid GWAS markers from 24G Nutrition (17 HDL + 11 LDL + 5 TG/Med-Diet) plus ZPR1/CYP4F2 lipid-antioxidant axis.',
      summaryClinicalEs: 'Más de 33 marcadores lipídicos GWAS de 24Genomics (17 HDL + 11 LDL + 5 TG/Dieta Med) más eje antioxidante ZPR1/CYP4F2.',
      subTraits: d3SubTraits,
    },
    {
      id: 'carbohydrate_metabolism',
      number: 4,
      title: 'Carbohydrate Metabolism',
      titleEs: 'Metabolismo de Carbohidratos y Azúcares',
      titleAr: 'استقلاب الكربوهيدرات والسكريات',
      scorePercent: d4Score,
      ...resolveOverviewTier(d4Score),
      summaryPatient: d4Score < 50
        ? 'Refined carbs and sweets drive faster insulin/triglyceride shifts; eat greens first and cap starches to 1 small fist.'
        : 'Moderate carbohydrate handling; choose cooled whole starches, legumes, and high-fiber vegetables.',
      summaryPatientEs: d4Score < 50
        ? 'Carbohidratos refinados y dulces elevan más rápido insulina y triglicéridos; come verdura primero y limita almidón a 1 puño.'
        : 'Manejo moderado de carbohidratos; elige legumbres, almidones enfriados y verduras ricas en fibra.',
      summaryPatientAr: d4Score < 50
        ? 'الكربوهيدرات المكررة والسكريات ترفع الإنسولين والدهون الثلاثية أسرع؛ ابدأ بالخضار وقلل حصة النشويات.'
        : 'تعامل متوسط مع الكربوهيدرات؛ اختر البقوليات والنشويات المبردة والخضروات الغنية بالألياف.',
      summaryClinical: 'Combines 24G Carb Intake (FTO/IZUMO1), Sweet Drive (FUT1), and hepatic lipogenesis (GCKR/MLXIPL/IRS1). AMY1 auto-enables with GSA-24 RAW.',
      summaryClinicalEs: 'Combina ingesta de carbohidratos (FTO/IZUMO1), apetencia dulce (FUT1) y lipogénesis hepática (GCKR/MLXIPL/IRS1). AMY1 listo para RAW GSA-24.',
      subTraits: d4SubTraits,
    },
    {
      id: 'glucose_metabolism',
      number: 5,
      title: 'Glucose & Insulin Metabolism',
      titleEs: 'Metabolismo de la Glucosa e Insulina',
      titleAr: 'استقلاب الجلوكوز وحساسية الإنسولين',
      scorePercent: d5Score,
      ...resolveOverviewTier(d5Score),
      summaryPatient: d5Score < 50
        ? 'Protect insulin sensitivity with the 1-2-3 Plate Rule, an early dinner (<20:00), and short post-meal walks.'
        : 'Population-average diabetes risk with actionable levers on insulin signaling and evening meal timing.',
      summaryPatientEs: d5Score < 50
        ? 'Protege tu sensibilidad a la insulina con la Regla del Plato 1-2-3, cena temprana (<20:00) y paseos cortos tras comer.'
        : 'Riesgo poblacional medio de diabetes con palancas claras en señalización insulínica y horario de cenas.',
      summaryPatientAr: d5Score < 50
        ? 'احمِ حساسية الإنسولين عبر قاعدة الطبق 1-2-3 والعشاء المبكر قبل 20:00 والمشي القصير بعد الوجبات.'
        : 'خطر متوسط للسكري مع إمكانية تحسين استقرار السكر بتنظيم توقيت العشاء والألياف.',
      summaryClinical: '32-loci T2D GWAS (Mahajan 2014) + fasting glucose (GCKR/MTNR1B/GLIS3) + insulin signaling (IRS1/PPARG/TCF7L2/INSR).',
      summaryClinicalEs: 'GWAS Diabetes Tipo 2 (32 loci) + glucosa basal (GCKR/MTNR1B/GLIS3) + sensibilidad insulínica (IRS1/PPARG/TCF7L2/INSR).',
      subTraits: d5SubTraits,
    },
    {
      id: 'exercise_efficacy',
      number: 6,
      title: 'Metabolic Efficacy of Exercise',
      titleEs: 'Eficacia Metabólica del Ejercicio',
      titleAr: 'الفعالية الأيضية للتمارين الرياضية',
      scorePercent: d6Score,
      ...resolveOverviewTier(d6Score),
      summaryPatient: 'Physical activity strongly helps offset weight-gain genetics and supports healthy triglycerides & HDL.',
      summaryPatientEs: 'La actividad física compensa eficazmente tu riesgo genético de peso y mejora triglicéridos y HDL.',
      summaryPatientAr: 'يساعد النشاط البدني المنتظم بفعالية في تقليل أثر جينات زيادة الوزن وتحسين الدهون الثلاثية و HDL.',
      summaryClinical: 'Covers metabolic fat-loss & lipid exercise responsiveness (FTO/PPARG/LIPC/LPL). Athletic fiber/PPARD markers unlock via GSA-24 RAW or 24G Sport.',
      summaryClinicalEs: 'Cubre eficacia metabólica del ejercicio en grasa y lípidos (FTO/PPARG/LIPC/LPL). PPARD y fibra deportiva se activan con RAW GSA-24 o 24G Sport.',
      subTraits: d6SubTraits,
    },
    {
      id: 'cellular_defense',
      number: 7,
      title: hasDetoxRaw ? 'Cellular Detoxification & Antioxidant Defense' : 'Cellular Methylation & Antioxidant Defense',
      titleEs: hasDetoxRaw ? 'Detoxificación Celular y Defensa Antioxidante' : 'Metilación Celular y Defensa Antioxidante',
      titleAr: 'المثيلة الخلوية والدفاع المضاد للأكسدة',
      scorePercent: d7Score,
      ...resolveOverviewTier(d7Score),
      summaryPatient: methylationScore < 40 || levelToScore(t('vitamin_e_supplementation').level) < 40
        ? 'Prioritize active folate (L-5-MTHF) and whole-food antioxidants (olive oil, greens, berries) rather than synthetic folic acid or Vitamin E pills.'
        : 'Healthy cellular methylation and nutritional antioxidant defense supported by colorful whole foods.',
      summaryPatientEs: methylationScore < 40 || levelToScore(t('vitamin_e_supplementation').level) < 40
        ? 'Prioriza folato activo (L-5-MTHF) y antioxidantes naturales (AOVE, hojas verdes, frutos rojos) evitando ácido fólico y Vitamina E sintética.'
        : 'Metilación celular y defensa antioxidante nutricional saludables con una dieta rica en vegetales coloridos.',
      summaryPatientAr: methylationScore < 40 || levelToScore(t('vitamin_e_supplementation').level) < 40
        ? 'اختر الفولات النشط (L-5-MTHF) ومضادات الأكسدة الطبيعية وتجنب حمض الفوليك الصناعي وحبوب فيتامين E.'
        : 'مثيلة خلوية ودفاع مضاد للأكسدة جيد بدعم الخضروات الملونة وزيت الزيتون.',
      summaryClinical: hasDetoxRaw
        ? 'Full methylation (MTHFR), lipid antioxidant (ZPR1/CYP4F2), mineral cofactors, and GSA-24 RAW Phase I/II ROS enzymes.'
        : 'Scope: Methylation (MTHFR), lipid-soluble antioxidants (ZPR1/CYP4F2/PKD1L2), and redox minerals. Classic Phase I/II enzymes (SOD2/GPX1/GSTP1/COMT) auto-unlock with GSA-24 RAW.',
      summaryClinicalEs: hasDetoxRaw
        ? 'Metilación (MTHFR), antioxidantes liposolubles (ZPR1/CYP4F2), cofactores minerales y enzimas Fase I/II desde RAW GSA-24.'
        : 'Alcance: Metilación (MTHFR), antioxidantes liposolubles (ZPR1/CYP4F2/PKD1L2) y minerales redox. Enzimas Fase I/II (SOD2/GPX1/GSTP1/COMT) listas para RAW GSA-24.',
      subTraits: d7SubTraits,
    },
    {
      id: 'intolerances',
      number: 8,
      title: 'Food Intolerances & Sensitivities',
      titleEs: 'Intolerancias y Sensibilidades Alimentarias',
      titleAr: 'عدم التحمل الغذائي والحساسيات',
      scorePercent: d8Score,
      ...resolveOverviewTier(d8Score),
      summaryPatient: 'Tailors dairy (lactose), caffeine cutoff timing, gluten monitoring, plus 24Genomics histamine (DAO) & sodium guidance.',
      summaryPatientEs: 'Ajusta lácteos (lactosa), hora límite de cafeína, seguimiento de gluten, más pautas exclusivas 24Genomics de histamina (DAO) y sodio.',
      summaryPatientAr: 'يخصص إرشادات الألبان واللاكتوز وتوقيت الكافيين والغلوتين بالإضافة إلى إنزيم الهيستامين DAO وحساسية الصوديوم.',
      summaryClinical: 'Direct MCM6 lactose, 31-loci non-HLA Coeliac (disclaimer attached), ADORA2A/POR caffeine, plus 24G-native AOC1 DAO & 4-gene Salt BP. HLA-DQ, CYP1A2, ALDOB & ALDH2 auto-unlock with GSA-24 RAW.',
      summaryClinicalEs: 'Lactosa MCM6, Celiaquía no-HLA 31 loci (con aviso clínico), cafeína ADORA2A/POR, más DAO (AOC1) y Sodio (4 genes) nativos 24G. HLA-DQ, CYP1A2, ALDOB y ALDH2 listos para RAW GSA-24.',
      subTraits: d8SubTraits,
    },
    {
      id: 'diet_effectiveness',
      number: 9,
      title: 'Effectiveness of Diets (5 Strategies)',
      titleEs: 'Eficacia de Dietas (5 Estrategias)',
      titleAr: 'فعالية الأنظمة الغذائية (5 استراتيجيات)',
      scorePercent: d9Score,
      ...resolveOverviewTier(d9Score),
      summaryPatient: dietEffectivenessProfile?.recommendedDiet?.rationalePatient || 'Personalized ranking across Mediterranean, High-Protein, Low-Carb, Low-Calorie, and Low-Fat strategies.',
      summaryPatientEs: dietEffectivenessProfile?.recommendedDiet?.rationalePatientEs || 'Ranking personalizado entre Mediterránea, Alta Proteína, Baja en Carbos, Hipocalórica y Baja en Grasas.',
      summaryPatientAr: dietEffectivenessProfile?.recommendedDiet?.rationalePatientAr || 'تصنيف مخصص بين الحمية المتوسطية وعالية البروتين ومنخفضة الكربوهيدرات والسعرات والدهون.',
      summaryClinical: dietEffectivenessProfile?.recommendedDiet?.rationaleClinical || '5-strategy genetic efficacy comparison calibrated exclusively from 24Genomics Nutrition 2.0.',
      summaryClinicalEs: dietEffectivenessProfile?.recommendedDiet?.rationaleClinicalEs || 'Comparativa genética de 5 estrategias calibrada exclusivamente con 24Genomics Nutrition 2.0.',
      subTraits: (dietEffectivenessProfile?.diets || []).map((d) => ({
        id: d.id,
        label: d.title,
        labelEs: d.titleEs || d.title,
        labelAr: d.titleAr || d.title,
        scorePercent: d.scorePercent,
        ...resolveOverviewTier(d.scorePercent),
        coverage: 'direct',
        sourceLabel: '24G Nutrition PDF',
        markers: (d.markers || []).map((m) => `${m.gene} (${m.genotype})`),
        patientNote: d.patientSummary,
        patientNoteEs: d.patientSummaryEs || d.patientSummary,
        patientNoteAr: d.patientSummaryAr || d.patientSummary,
        clinicalNote: d.clinicalRationale,
        clinicalNoteEs: d.clinicalRationaleEs || d.clinicalRationale,
      })),
    },
  ];

  const derivedRiskFlags = {
    highLdlRisk: ldlScore < 45,
    highTgRisk: tgScore < 45,
    lowHdlRisk: hdlScore < 45,
    daoHistamineRisk: daoScore < 45,
    saltHypertensionRisk: saltScore < 45,
    t2dElevatedRisk: t2dScore < 45 || insulinResScore < 45,
    celiacPolygenicAlert: celiacScore < 45,
    highHomocysteineRisk: methylationScore < 45,
    vitESupplementAlert: levelToScore(t('vitamin_e_supplementation').level) < 45,
  };

  // ──────────────────────────────────────────────────────────────────────────
  // VISUAL MODULE #2: 10-MICRONUTRIENT 24GENOMICS BOARD (100% NATIVE 24G PDF)
  // ──────────────────────────────────────────────────────────────────────────
  const vitAScore = clampScore(levelToScore(t('vitamin_a_carotenoids').level) * 0.55 + levelToScore(t('vitamin_a_retinol').level) * 0.45);
  const vitB6Score = clampScore(levelToScore(t('vitamin_b6').level));
  const vitB9Score = clampScore(
    gt('MTHFR') === 'TT' ? 24 : gt('MTHFR') === 'CT' ? 44 : levelToScore(t('homocysteine').level)
  );
  const vitDScore = clampScore(levelToScore(t('vitamin_d').level));
  const vitEScore = clampScore(
    gt('ZPR1') === 'CG' || gt('ZPR1') === 'GG' || gt('CYP4F2') === 'TC' || gt('CYP4F2') === 'CC'
      ? 28
      : levelToScore(t('vitamin_e_supplementation').level)
  );
  const vitKScore = clampScore(levelToScore(t('vitamin_k').level));
  const calciumScore = clampScore(levelToScore(t('calcium').level));
  const ironScore = clampScore(levelToScore(t('iron_levels').level) * 0.6 + levelToScore(t('iron_deficiency_anaemia').level) * 0.4);
  const magnesiumScore = clampScore(levelToScore(t('magnesium').level));
  const zincScore = clampScore(levelToScore(t('zinc').level));

  const micronutrientBoard24g = [
    {
      id: 'vit_a',
      symbol: 'A',
      category: 'vitamin',
      name: 'Vitamin A',
      nameEs: 'Vitamina A',
      nameAr: 'فيتامين أ',
      scorePercent: vitAScore,
      ...resolveOverviewTier(vitAScore),
      markers: dedupeTags([...formatMarkerTags(t('vitamin_a_carotenoids').markers, 2), ...formatMarkerTags(t('vitamin_a_retinol').markers, 2)], 3),
      foodSources: 'Eggs, carrots, sweet potato, spinach',
      foodSourcesEs: 'Huevos, zanahoria, boniato, espinacas',
      foodSourcesAr: 'البيض، الجزر، البطاطا الحلوة، السبانخ',
      actionNote: vitAScore >= 55 ? 'Good carotenoid & retinol conversion; maintain colorful vegetables daily.' : 'Prioritize preformed Vitamin A (egg yolks, wild fish) plus orange/green vegetables.',
      actionNoteEs: vitAScore >= 55 ? 'Buena conversión de carotenoides y retinol; mantén vegetales coloridos a diario.' : 'Prioriza vitamina A preformada (yema de huevo, pescado) junto a vegetales naranjas y verdes.',
      actionNoteAr: vitAScore >= 55 ? 'تحويل جيد للكاروتينات والريتينول؛ حافظ على الخضروات الملونة يومياً.' : 'ركّز على فيتامين أ الجاهز (صفار البيض، الأسماك) مع الخضروات الورقية.',
    },
    {
      id: 'vit_b6',
      symbol: 'B6',
      category: 'vitamin',
      name: 'Vitamin B6',
      nameEs: 'Vitamina B6',
      nameAr: 'فيتامين ب6',
      scorePercent: vitB6Score,
      ...resolveOverviewTier(vitB6Score),
      markers: formatMarkerTags(t('vitamin_b6').markers, 2),
      foodSources: 'Wild salmon, poultry, pistachios, chickpeas',
      foodSourcesEs: 'Salmón salvaje, ave, pistachos, garbanzos',
      foodSourcesAr: 'السلمون البري، الدواجن، الفستق، الحمص',
      actionNote: vitB6Score >= 55 ? 'Healthy NBPF3 Vitamin B6 pathway; food intake + P-5-P cofactors cover daily needs.' : 'Support active B6 (P-5-P) for homocysteine clearance and neurotransmitter balance.',
      actionNoteEs: vitB6Score >= 55 ? 'Vía NBPF3 de vitamina B6 adecuada; la dieta y P-5-P cubren tus necesidades.' : 'Refuerza vitamina B6 activa (P-5-P) para homocisteína y neurotransmisores.',
      actionNoteAr: vitB6Score >= 55 ? 'مسار NBPF3 لفيتامين ب6 طبيعي؛ الغذاء يكفي احتياجاتك اليومية.' : 'ادعم فيتامين ب6 النشط (P-5-P) لتوازن الهوموسيستين والأعصاب.',
    },
    {
      id: 'vit_b9',
      symbol: 'B9',
      category: 'vitamin',
      name: 'Folate (B9)',
      nameEs: 'Folato (B9)',
      nameAr: 'الفولات (ب9)',
      scorePercent: vitB9Score,
      isAlert: vitB9Score < 45,
      ...resolveOverviewTier(vitB9Score),
      markers: dedupeTags([...tagIfPresent('MTHFR', gt('MTHFR')), ...formatMarkerTags(t('homocysteine').markers, 2)], 2),
      foodSources: 'Baby spinach, arugula, asparagus, lentils',
      foodSourcesEs: 'Espinaca baby, rúcula, espárragos, lentejas',
      foodSourcesAr: 'السبانخ، الجرجير، الهليون، العدس',
      actionNote: vitB9Score < 45
        ? 'PRIORITY: Avoid synthetic folic acid; use active L-5-MTHF + daily leafy greens.'
        : 'Normal MTHFR methylation; daily dark leafy greens maintain optimal folate.',
      actionNoteEs: vitB9Score < 45
        ? 'PRIORIDAD: Evita ácido fólico sintético; usa folato activo L-5-MTHF + hojas verdes diarias.'
        : 'Metilación MTHFR normal; las hojas verdes diarias mantienen niveles óptimos.',
      actionNoteAr: vitB9Score < 45
        ? 'أولوية: تجنب حمض الفوليك الصناعي واختر الفولات النشط L-5-MTHF مع الورقيات يومياً.'
        : 'مثيلة MTHFR طبيعية؛ الورقيات الخضراء اليومية تحافظ على مستويات مثالية.',
    },
    {
      id: 'vit_d',
      symbol: 'D',
      category: 'vitamin',
      name: 'Vitamin D (GC)',
      nameEs: 'Vitamina D (GC)',
      nameAr: 'فيتامين د (GC)',
      scorePercent: vitDScore,
      ...resolveOverviewTier(vitDScore),
      markers: dedupeTags([...tagIfPresent('GC', gt('GC')), ...formatMarkerTags(t('vitamin_d').markers, 2)], 2),
      foodSources: 'Wild salmon, sardines, egg yolks, morning sun',
      foodSourcesEs: 'Salmón salvaje, sardinas, yema de huevo, sol',
      foodSourcesAr: 'السلمون البري، السردين، صفار البيض، شمس الصباح',
      actionNote: vitDScore >= 55
        ? 'Favorable GC carrier; confirm 25(OH)D in blood and pair D3 + K2 with olive-oil breakfast.'
        : 'Elevated Vitamin D need (GC); take D3 + K2 (MK-7) with morning fats and monitor 25(OH)D.',
      actionNoteEs: vitDScore >= 55
        ? 'Transportador GC favorable; confirma 25(OH)D en analítica y toma D3+K2 con grasas buenas.'
        : 'Mayor necesidad de vitamina D (GC); combina D3 + K2 (MK-7) en desayuno y vigila 25(OH)D.',
      actionNoteAr: vitDScore >= 55
        ? 'بروتين نقل فيتامين د (GC) جيد؛ تحقق من 25(OH)D وتناول D3+K2 مع دهون صحية.'
        : 'حاجة أعلى لفيتامين د (GC)؛ تناول D3+K2 مع الإفطار وراقب مستوى 25(OH)D.',
    },
    {
      id: 'vit_e',
      symbol: 'E',
      category: 'vitamin',
      name: 'Vitamin E',
      nameEs: 'Vitamina E',
      nameAr: 'فيتامين هـ (E)',
      scorePercent: vitEScore,
      isAlert: vitEScore < 45,
      ...resolveOverviewTier(vitEScore),
      markers: dedupeTags([...tagIfPresent('ZPR1', gt('ZPR1')), ...tagIfPresent('CYP4F2', gt('CYP4F2'))], 2),
      foodSources: 'Extra virgin olive oil, raw almonds, avocado',
      foodSourcesEs: 'Aceite de oliva virgen extra, almendras, aguacate',
      foodSourcesAr: 'زيت الزيتون البكر، اللوز النيء، الأفوكادو',
      actionNote: vitEScore < 45
        ? 'SAFETY ALERT: Avoid synthetic Vitamin E capsules; get mixed tocopherols from EVOO & nuts.'
        : 'Normal tocopherol clearance; whole-food EVOO and almonds supply daily Vitamin E.',
      actionNoteEs: vitEScore < 45
        ? 'ALERTA SEGURIDAD: No tomes cápsulas de Vitamina E sintética; obtenla de AOVE y almendras.'
        : 'Metabolismo normal de tocoferoles; AOVE y almendras cubren tu aporte diario.',
      actionNoteAr: vitEScore < 45
        ? 'تنبيه أمان: تجنب كبسولات فيتامين E الصناعية واحصل عليه من زيت الزيتون واللوز.'
        : 'استقلاب طبيعي لفيتامين E؛ زيت الزيتون واللوز يغطيان احتياجك اليومي.',
    },
    {
      id: 'vit_k',
      symbol: 'K',
      category: 'vitamin',
      name: 'Vitamin K',
      nameEs: 'Vitamina K',
      nameAr: 'فيتامين ك',
      scorePercent: vitKScore,
      ...resolveOverviewTier(vitKScore),
      markers: formatMarkerTags(t('vitamin_k').markers, 2),
      foodSources: 'Kale, arugula, fermented foods, aged cheese',
      foodSourcesEs: 'Kale, rúcula, fermentados, queso curado A2',
      foodSourcesAr: 'الكرنب، الجرجير، المخمرات، الجبن المعتق A2',
      actionNote: 'Standard VKORC1 recycling; leafy greens + K2 (MK-7) support bone & vascular calcium direction.',
      actionNoteEs: 'Reciclaje VKORC1 estándar; hojas verdes y K2 (MK-7) dirigen el calcio al hueso.',
      actionNoteAr: 'تدوير VKORC1 طبيعي؛ الورقيات الخضراء و K2 يوجهان الكالسيوم للعظام.',
    },
    {
      id: 'calcium',
      symbol: 'Ca',
      category: 'mineral',
      name: 'Calcium',
      nameEs: 'Calcio',
      nameAr: 'الكالسيوم',
      scorePercent: calciumScore,
      ...resolveOverviewTier(calciumScore),
      markers: formatMarkerTags(t('calcium').markers, 3),
      foodSources: 'Sardines with bones, tahini, A2 kefir, broccoli',
      foodSourcesEs: 'Sardinas, tahini de sésamo, kéfir A2, brócoli',
      foodSourcesAr: 'السردين، الطحينة، الكفير A2، البروكلي',
      actionNote: 'Normal CASR/CYP24A1 calcium handling; favor lactose-safe sources (tahini, sardines, A2 kefir).',
      actionNoteEs: 'Manejo normal del calcio (CASR); prioriza fuentes seguras sin lactosa (tahini, sardinas, kéfir A2).',
      actionNoteAr: 'تنظيم طبيعي للكالسيوم؛ اختر مصادر آمنة للاكتوز مثل الطحينة والسردين والكفير A2.',
    },
    {
      id: 'iron',
      symbol: 'Fe',
      category: 'mineral',
      name: 'Iron',
      nameEs: 'Hierro',
      nameAr: 'الحديد',
      scorePercent: ironScore,
      ...resolveOverviewTier(ironScore),
      markers: dedupeTags([...formatMarkerTags(t('iron_levels').markers, 2), ...formatMarkerTags(t('iron_deficiency_anaemia').markers, 1)], 2),
      foodSources: 'Lean red meat, shellfish, lentils + lemon',
      foodSourcesEs: 'Carne magra, marisco, lentejas con limón',
      foodSourcesAr: 'اللحم الصافي، المحار، العدس مع الليمون',
      actionNote: ironScore >= 55 ? 'Balanced TF/TMPRSS6 iron transport; only supplement iron if ferritin lab is low.' : 'Monitor ferritin regularly and pair iron-rich foods with lemon/vitamin C.',
      actionNoteEs: ironScore >= 55 ? 'Transporte equilibrado de hierro (TF/TMPRSS6); suplementar solo si ferritina baja.' : 'Vigila ferritina en analítica y acompaña fuentes de hierro con limón.',
      actionNoteAr: ironScore >= 55 ? 'نقل متوازن للحديد؛ لا تتناول مكمل الحديد إلا عند انخفاض الفيريتين مخبرياً.' : 'راقب الفيريتين وتناول مصادر الحديد مع الليمون لتعزيز الامتصاص.',
    },
    {
      id: 'magnesium',
      symbol: 'Mg',
      category: 'mineral',
      name: 'Magnesium',
      nameEs: 'Magnesio',
      nameAr: 'المغنيسيوم',
      scorePercent: magnesiumScore,
      ...resolveOverviewTier(magnesiumScore),
      markers: formatMarkerTags(t('magnesium').markers, 3),
      foodSources: 'Pumpkin seeds, raw almonds, 85% cacao, spinach',
      foodSourcesEs: 'Pipas de calabaza, almendras, cacao 85%, espinaca',
      foodSourcesAr: 'بذور اليقطين، اللوز، الكاكاو 85%، السبانخ',
      actionNote: 'MUC1/SHROOM3 magnesium axis; evening magnesium bisglycinate supports sleep & glucose sensitivity.',
      actionNoteEs: 'Eje MUC1/SHROOM3; bisglicinato de magnesio nocturno favorece sueño profundo y glucemia.',
      actionNoteAr: 'مسار MUC1/SHROOM3؛ بيسغليسينات المغنيسيوم مساءً يدعم النوم العميق واستقرار السكر.',
    },
    {
      id: 'zinc',
      symbol: 'Zn',
      category: 'mineral',
      name: 'Zinc',
      nameEs: 'Zinc',
      nameAr: 'الزنك',
      scorePercent: zincScore,
      ...resolveOverviewTier(zincScore),
      markers: formatMarkerTags(t('zinc').markers, 3),
      foodSources: 'Oysters, shellfish, pumpkin seeds, poultry',
      foodSourcesEs: 'Ostras, marisco, pipas de calabaza, ave',
      foodSourcesAr: 'المحار، المأكولات البحرية، بذور اليقطين، الدواجن',
      actionNote: zincScore >= 55 ? 'Favorable CA1/PPCDC zinc status; whole-food seeds and seafood cover immunity & redox needs.' : 'Increase dietary zinc (shellfish, pumpkin seeds) to support immune & antioxidant defense.',
      actionNoteEs: zincScore >= 55 ? 'Buen estado genético de zinc (CA1/PPCDC); semillas y marisco cubren inmunidad y defensa.' : 'Aumenta zinc dietético (marisco, pipas de calabaza) para inmunidad y defensa.',
      actionNoteAr: zincScore >= 55 ? 'مستوى جيني جيد للزنك؛ البذور والمأكولات البحرية تغطي المناعة ومضادات الأكسدة.' : 'زد مصادر الزنك الغذائية (المحار وبذور اليقطين) لدعم المناعة.',
    },
  ];

  // ──────────────────────────────────────────────────────────────────────────
  // VISUAL MODULE #4: EXECUTIVE 10-SECOND TOP 3 STRENGTHS vs TOP 3 PRIORITIES
  // ──────────────────────────────────────────────────────────────────────────
  const sortedHigh = [...domains].sort((a, b) => b.scorePercent - a.scorePercent);
  const sortedLow = [...domains].sort((a, b) => a.scorePercent - b.scorePercent);
  const topStrengths = sortedHigh.slice(0, 3).map((d) => ({
    id: d.id,
    title: d.title,
    titleEs: d.titleEs,
    titleAr: d.titleAr,
    scorePercent: d.scorePercent,
    color: d.color,
    action: d.summaryPatient,
    actionEs: d.summaryPatientEs,
    actionAr: d.summaryPatientAr,
  }));
  const topPriorities = sortedLow.slice(0, 3).map((d) => ({
    id: d.id,
    title: d.title,
    titleEs: d.titleEs,
    titleAr: d.titleAr,
    scorePercent: d.scorePercent,
    color: d.color,
    action: d.summaryPatient,
    actionEs: d.summaryPatientEs,
    actionAr: d.summaryPatientAr,
  }));
  const executiveHighlights24g = { topStrengths, topPriorities };

  // ──────────────────────────────────────────────────────────────────────────
  // VISUAL MODULE #5: 3-PHASE DYNAMIC SUPPLEMENT ROADMAP (REQUIRED / OPTIONAL / NOT NEEDED)
  // ──────────────────────────────────────────────────────────────────────────
  const mthfrRisk = gt('MTHFR') === 'TT' || gt('MTHFR') === 'CT';
  const vitDRisk = vitDScore < 55;
  const sleepNeuroRisk = gt('ADORA2A') === 'TC' || gt('ADORA2A') === 'TT' || gt('ADORA2A') === 'CC' || magnesiumScore < 55;
  const gutLactoseRisk = gt('MCM6') === 'AG' || gt('MCM6') === 'GG' || daoScore < 45;

  const statusMeta = (status) => {
    if (status === 'required') {
      return {
        status: 'required',
        badge: 'RECOMMENDED BY DNA',
        badgeEs: 'RECOMENDADA POR TU ADN',
        badgeAr: 'موصى بها حسب جيناتك',
        color: '#137333',
        bg: '#e6f4ea',
        border: '#ceead6',
      };
    }
    if (status === 'optional') {
      return {
        status: 'optional',
        badge: 'OPTIONAL SUPPORT',
        badgeEs: 'SOPORTE OPCIONAL',
        badgeAr: 'دعم اختياري',
        color: '#1a73e8',
        bg: '#e8f0fe',
        border: '#d2e3fc',
      };
    }
    return {
      status: 'not_needed',
      badge: 'NOT REQUIRED BY DNA',
      badgeEs: 'NO REQUERIDA POR TU ADN',
      badgeAr: 'غير مطلوبة لجيناتك',
      color: '#5f6368',
      bg: '#f1f3f4',
      border: '#dadce0',
    };
  };

  const p1Status = mthfrRisk || vitDRisk ? 'required' : 'optional';
  const p2Status = sleepNeuroRisk || mthfrRisk ? 'required' : 'optional';
  const p3Status = gutLactoseRisk ? 'required' : 'not_needed';

  const supplementPhases24g = [
    {
      phase: 1,
      duration: 'Days 1–60',
      durationEs: 'Días 1–60',
      durationAr: 'الأيام 1–60',
      title: 'Phase 1 · Cellular Methylation & Vitamin D Core',
      titleEs: 'Fase 1 · Base Celular y Vitamina D',
      titleAr: 'المرحلة 1 · الأساس الخلوي وفيتامين د',
      ...statusMeta(p1Status),
      genes: dedupeTags([...tagIfPresent('MTHFR', gt('MTHFR')), ...tagIfPresent('GC', gt('GC'))], 2),
      nutrients: mthfrRisk
        ? 'Active Folate (L-5-MTHF) + Vitamin D3/K2 (MK-7)'
        : 'Vitamin D3/K2 (MK-7) · Dietary leafy-green folate',
      nutrientsEs: mthfrRisk
        ? 'Folato Activo (L-5-MTHF) + Vitamina D3/K2 (MK-7)'
        : 'Vitamina D3/K2 (MK-7) · Folato de hojas verdes',
      nutrientsAr: mthfrRisk
        ? 'الفولات النشط (L-5-MTHF) + فيتامين D3/K2'
        : 'فيتامين D3/K2 · فولات طبيعي من الورقيات',
      rationale: mthfrRisk
        ? 'Essential to bypass reduced MTHFR conversion and keep homocysteine and immunity calibrated.'
        : 'Your MTHFR pathway is normal; focus on Vitamin D3/K2 guided by serum 25(OH)D.',
      rationaleEs: mthfrRisk
        ? 'Esencial para compensar la conversión MTHFR reducida y mantener homocisteína e inmunidad óptimas.'
        : 'Tu gen MTHFR es normal; céntrate en Vitamina D3/K2 guiada por tu analítica 25(OH)D.',
      rationaleAr: mthfrRisk
        ? 'أساسية لتعويض انخفاض نشاط MTHFR وضبط الهوموسيستين والمناعة.'
        : 'جين MTHFR لديك طبيعي؛ ركّز على فيتامين D3/K2 حسب فحص الدم.',
    },
    {
      phase: 2,
      duration: 'Days 1–60',
      durationEs: 'Días 1–60',
      durationAr: 'الأيام 1–60',
      title: 'Phase 2 · Deep Sleep, Calm & B-Complex',
      titleEs: 'Fase 2 · Sueño Profundo, Calma y Complejo B',
      titleAr: 'المرحلة 2 · النوم العميق والهدوء العصبي',
      ...statusMeta(p2Status),
      genes: dedupeTags([...tagIfPresent('ADORA2A', gt('ADORA2A')), ...formatMarkerTags(t('magnesium').markers, 1), ...formatMarkerTags(t('vitamin_b6').markers, 1)], 3),
      nutrients: 'Magnesium Bisglycinate + L-Theanine + Active B12/B6',
      nutrientsEs: 'Bisglicinato de Magnesio + L-Teanina + B12/B6 Activo',
      nutrientsAr: 'بيسغليسينات المغنيسيوم + إل-ثيانين + B12/B6 النشط',
      rationale: sleepNeuroRisk
        ? 'Counteracts ADORA2A evening arousal and supports restorative REM sleep & glucose sensitivity.'
        : 'Optional recovery layer for high-stress or intense training weeks.',
      rationaleEs: sleepNeuroRisk
        ? 'Contrarresta la activación vespertina ligada a ADORA2A y favorece sueño profundo y glucemia.'
        : 'Capa opcional de recuperación en semanas de alto estrés o entrenamiento intenso.',
      rationaleAr: sleepNeuroRisk
        ? 'يهدئ التحفيز المسائي المرتبط بجين ADORA2A ويدعم النوم العميق وحساسية السكر.'
        : 'دعم اختياري لأسابيع الضغط المرتفع أو التمارين المكثفة.',
    },
    {
      phase: 3,
      duration: 'Days 1–60',
      durationEs: 'Días 1–60',
      durationAr: 'الأيام 1–60',
      title: 'Phase 3 · Gut Barrier & Dairy Shield',
      titleEs: 'Fase 3 · Barrera Intestinal y Escudo Lácteo',
      titleAr: 'المرحلة 3 · حماية الأمعاء واللاكتوز',
      ...statusMeta(p3Status),
      genes: dedupeTags([...tagIfPresent('MCM6', gt('MCM6')), ...formatMarkerTags(t('dao_deficiency').markers, 1)], 2),
      nutrients: 'Targeted Probiotics (LGG + BB-12) in Acid-Resistant Veg Capsule',
      nutrientsEs: 'Probióticos Dirigidos (LGG + BB-12) en Cápsula Vegetal Gastrorresistente',
      nutrientsAr: 'بروبيوتيك موجه (LGG + BB-12) في كبسولة نباتية مقاومة للحمض',
      rationale: gutLactoseRisk
        ? 'Recommended for your MCM6/DAO gut profile to reduce bloating and support dairy tolerance.'
        : 'Your MCM6 lactase & DAO markers are favorable — no mandatory probiotic capsule needed unless symptomatic.',
      rationaleEs: gutLactoseRisk
        ? 'Recomendada por tu perfil MCM6/DAO para reducir hinchazón y reforzar el confort digestivo.'
        : 'Tus marcadores MCM6 y DAO son favorables — no necesitas comprar esta fase salvo molestias digestivas.',
      rationaleAr: gutLactoseRisk
        ? 'موصى بها لملفك الجيني MCM6/DAO لتقليل الانتفاخ وتحسين راحة الهضم.'
        : 'مؤشرات MCM6 و DAO لديك طبيعية — لا حاجة لشراء هذه المرحلة إلا عند وجود أعراض.',
    },
  ];

  // ──────────────────────────────────────────────────────────────────────────
  // VISUAL MODULE #6: WEEKLY DNA EXERCISE PRESCRIPTION (100% 24GENOMICS)
  // ──────────────────────────────────────────────────────────────────────────
  const highRebound = reboundRiskPct >= 65;
  const highGlycemicNeed = d5Score < 55 || insulinResScore < 55;
  const strengthDays = highRebound ? 3 : 2;
  const cardioDays = d3Score < 65 ? 3 : 2;

  const exerciseBlueprint24g = {
    efficacyScore: d6Score,
    ...resolveOverviewTier(d6Score),
    headline: highRebound
      ? 'Metabolic Strength + Post-Meal Glucose Walks (Anti-Rebound Focus)'
      : 'Balanced Strength + Zone-2 Cardio for Lipid & Insulin Health',
    headlineEs: highRebound
      ? 'Fuerza Metabólica + Caminatas Post-Comida (Enfoque Anti-Rebote)'
      : 'Fuerza Equilibrada + Cardio Zona 2 para Lípidos e Insulina',
    headlineAr: highRebound
      ? 'تمارين القوة الأيضية + المشي بعد الوجبات (لمنع استعادة الوزن)'
      : 'توازن القوة والكارديو المعتدل لصحة الدهون والإنسولين',
    pillars: [
      {
        id: 'strength',
        title: `Metabolic Resistance (${strengthDays}×/week · 40 min)`,
        titleEs: `Fuerza Metabólica (${strengthDays}×/sem · 40 min)`,
        titleAr: `تمارين المقاومة والقوة (${strengthDays} مرات/أسبوع · 40 د)`,
        detail: 'Preserves lean muscle mass and resting metabolism to prevent post-diet weight regain (FTO/MC4R).',
        detailEs: 'Protege la masa muscular y el gasto basal para frenar el efecto rebote tras perder peso (FTO/MC4R).',
        detailAr: 'تحمي الكتلة العضلية ومعدل الحرق الأساسي لمنع استعادة الوزن بعد الحمية.',
      },
      {
        id: 'zone2',
        title: `Zone-2 Aerobic Cardio (${cardioDays}×/week · 35 min)`,
        titleEs: `Cardio Zona 2 (${cardioDays}×/sem · 35 min)`,
        titleAr: `كارديو المنطقة الثانية (${cardioDays} مرات/أسبوع · 35 د)`,
        detail: 'Activates muscle LPL & hepatic LIPC to clear triglycerides and sustain protective HDL.',
        detailEs: 'Activa la lipasa muscular LPL y hepática LIPC para bajar triglicéridos y elevar el HDL.',
        detailAr: 'ينشّط إنزيم LPL و LIPC لحرق الدهون الثلاثية ورفع الكوليسترول النافع HDL.',
      },
      {
        id: 'postmeal',
        title: highGlycemicNeed ? 'Post-Meal Walk (Daily · 15 min after lunch/dinner)' : 'Daily Mobility & Steps (8,000–10,000 steps)',
        titleEs: highGlycemicNeed ? 'Caminata Post-Comida (Diaria · 15 min tras comida/cena)' : 'Pasos Diarios y Movilidad (8.000–10.000 pasos)',
        titleAr: highGlycemicNeed ? 'المشي بعد الوجبات (يومياً · 15 دقيقة بعد الغداء والعشاء)' : 'الحركة اليومية (8,000–10,000 خطوة)',
        detail: 'Triggers non-insulin GLUT4 muscle glucose uptake, flattening post-meal sugar spikes (IRS1/TCF7L2).',
        detailEs: 'Activa la captación muscular de glucosa sin insulina (GLUT4), aplanando picos glucémicos (IRS1/TCF7L2).',
        detailAr: 'يحفّز امتصاص العضلات للجلوكوز مباشرة ويخفض ارتفاع السكر بعد الأكل.',
      },
    ],
    weeklySchedule: [
      { day: 'Mon', dayEs: 'Lun', dayAr: 'الإثنين', focus: 'Strength', focusEs: 'Fuerza', focusAr: 'قوة', color: '#1a73e8' },
      { day: 'Tue', dayEs: 'Mar', dayAr: 'الثلاثاء', focus: 'Zone 2', focusEs: 'Zona 2', focusAr: 'كارديو', color: '#0d9488' },
      { day: 'Wed', dayEs: 'Mié', dayAr: 'الأربعاء', focus: 'Strength', focusEs: 'Fuerza', focusAr: 'قوة', color: '#1a73e8' },
      { day: 'Thu', dayEs: 'Jue', dayAr: 'الخميس', focus: 'Walk 15m', focusEs: 'Paseo 15m', focusAr: 'مشي 15د', color: '#1e8e3e' },
      { day: 'Fri', dayEs: 'Vie', dayAr: 'الجمعة', focus: highRebound ? 'Strength' : 'Zone 2', focusEs: highRebound ? 'Fuerza' : 'Zona 2', focusAr: highRebound ? 'قوة' : 'كارديو', color: highRebound ? '#1a73e8' : '#0d9488' },
      { day: 'Sat', dayEs: 'Sáb', dayAr: 'السبت', focus: 'Zone 2', focusEs: 'Zona 2', focusAr: 'كارديو', color: '#0d9488' },
      { day: 'Sun', dayEs: 'Dom', dayAr: 'الأحد', focus: 'Recovery', focusEs: 'Descanso', focusAr: 'استشفاء', color: '#5f6368' },
    ],
  };

  const winningDietId = dietEffectivenessProfile?.recommendedDiet?.id || 'mediterranean';

  // ──────────────────────────────────────────────────────────────────────────
  // PRECISION MODULE #2: SCIENTIFIC EVIDENCE LEVEL & GENETICS-VS-LIFESTYLE SPLIT
  // ──────────────────────────────────────────────────────────────────────────
  const evidenceConfig = {
    weight_morphology: { tier: 'high', en: 'High Evidence · Multilocus 24G', es: 'Evidencia Alta · Multilocus 24G', ar: 'دليل علمي عالٍ · متعدد الجينات', genPct: 35, lifePct: 65 },
    fat_metabolism: { tier: 'high', en: 'High Evidence · 11+ PUFA/MUFA Loci', es: 'Evidencia Alta · 11+ Loci PUFA/MUFA', ar: 'دليل علمي عالٍ · +11 موقعاً جينياً', genPct: 30, lifePct: 70 },
    lipid_metabolism: { tier: 'high', en: 'High Evidence · 33+ GWAS Loci', es: 'Evidencia Alta · 33+ Loci GWAS', ar: 'دليل علمي عالٍ · +33 موقعاً GWAS', genPct: 40, lifePct: 60 },
    carbohydrate_metabolism: { tier: hasAmy1Raw ? 'high' : 'moderate', en: hasAmy1Raw ? 'High · 24G + GSA-24 RAW (AMY1)' : 'Moderate · 24G Hepatic Axis (RAW Ready)', es: hasAmy1Raw ? 'Alta · 24G + RAW GSA-24 (AMY1)' : 'Moderada · Eje Hepático 24G (RAW listo)', ar: hasAmy1Raw ? 'دليل عالٍ · RAW GSA-24' : 'دليل متوسط · قابل للتوسيع بـ RAW', genPct: 25, lifePct: 75 },
    glucose_metabolism: { tier: 'high', en: 'High Evidence · 32+ T2D GWAS Loci', es: 'Evidencia Alta · 32+ Loci Diabetes T2', ar: 'دليل علمي عالٍ · 32 موقعاً للسكري', genPct: 35, lifePct: 65 },
    exercise_efficacy: { tier: hasPpardRaw ? 'high' : 'moderate', en: hasPpardRaw ? 'High · 24G + GSA-24 RAW (PPARD)' : 'Moderate · 24G Metabolic Proxy (RAW Ready)', es: hasPpardRaw ? 'Alta · 24G + RAW GSA-24 (PPARD)' : 'Moderada · Proxy Metabólico 24G (RAW listo)', ar: hasPpardRaw ? 'دليل عالٍ · RAW GSA-24' : 'دليل متوسط · قابل للتوسيع بـ RAW', genPct: 25, lifePct: 75 },
    cellular_defense: { tier: hasDetoxRaw ? 'high' : 'moderate', en: hasDetoxRaw ? 'High · Direct MTHFR + GSA-24 Phase I/II' : 'High (MTHFR/Vit E) · Phase I/II RAW Ready', es: hasDetoxRaw ? 'Alta · MTHFR + Fase I/II RAW' : 'Alta (MTHFR/Vit E) · Fase I/II RAW listo', ar: hasDetoxRaw ? 'دليل عالٍ · RAW GSA-24' : 'عالٍ (MTHFR/Vit E) · قابل للتوسيع بـ RAW', genPct: 35, lifePct: 65 },
    intolerances: { tier: 'high', en: 'High Evidence · Direct MCM6/AOC1/AGT', es: 'Evidencia Alta · MCM6/AOC1/AGT Directo', ar: 'دليل علمي عالٍ · مؤشرات مباشرة', genPct: 50, lifePct: 50 },
    diet_effectiveness: { tier: 'high', en: 'High Evidence · 24G 5-Strategy Model', es: 'Evidencia Alta · Modelo 5 Dietas 24G', ar: 'دليل علمي عالٍ · نموذج 5 حميات', genPct: 30, lifePct: 70 },
  };
  const enrichedDomains = domains.map((d) => {
    const ev = evidenceConfig[d.id] || { tier: 'moderate', en: 'Moderate · 24G', es: 'Moderada · 24G', ar: 'دليل متوسط', genPct: 30, lifePct: 70 };
    return {
      ...d,
      evidenceTier: ev.tier,
      evidenceLabel: ev.en,
      evidenceLabelEs: ev.es,
      evidenceLabelAr: ev.ar,
      geneticsWeightPct: ev.genPct,
      lifestyleWeightPct: ev.lifePct,
    };
  });

  // ──────────────────────────────────────────────────────────────────────────
  // PRECISION MODULE #1: DNA × RECOMMENDED BLOOD BIOMARKER CROSS-CHECK
  // ──────────────────────────────────────────────────────────────────────────
  const recommendedBloodTests24g = [
    {
      id: 'homocysteine',
      name: 'Plasma Homocysteine',
      nameEs: 'Homocisteína Plasmática',
      nameAr: 'الهوموسيستين في البلازما',
      unit: 'µmol/L',
      optimalRange: '< 9.0 µmol/L',
      evalRule: 'max',
      optimalMax: 9.0,
      alertThreshold: 12.0,
      priority: mthfrRisk ? 'high' : 'standard',
      geneTrigger: `MTHFR (${gt('MTHFR') || 'checked'})`,
      why: mthfrRisk
        ? 'Confirms whether your MTHFR variant is actively elevating homocysteine; guides active L-5-MTHF dosage.'
        : 'Baseline methylation check; confirms dietary leafy-green folate is keeping homocysteine optimal.',
      whyEs: mthfrRisk
        ? 'Confirma si tu variante MTHFR está elevando realmente la homocisteína y calibra la dosis de L-5-MTHF.'
        : 'Control basal de metilación; confirma que el folato dietético mantiene la homocisteína óptima.',
      whyAr: mthfrRisk
        ? 'يؤكد ما إذا كان متغير MTHFR يرفع الهوموسيستين فعلياً ويضبط جرعة الفولات النشط L-5-MTHF.'
        : 'فحص أساسي للمثيلة للتأكد من كفاية الفولات الغذائي.',
      optimalAdvice: 'Homocysteine is optimal (<9 µmol/L): your methylation is well controlled.',
      optimalAdviceEs: 'Homocisteína óptima (<9 µmol/L): tu metilación está bien controlada.',
      optimalAdviceAr: 'الهوموسيستين مثالي (<9): عملية المثيلة لديك مضبوطة جيداً.',
      actionAdvice: 'Homocysteine >12 µmol/L: prioritize active L-5-MTHF + Methyl-B12 + B6 (P-5-P) and re-test in 8 weeks.',
      actionAdviceEs: 'Homocisteína >12 µmol/L: prioriza folato activo L-5-MTHF + Metil-B12 + B6 (P-5-P) y re-evalúa en 8 semanas.',
      actionAdviceAr: 'الهوموسيستين مرتفع (>12): أعطِ الأولوية للفولات النشط L-5-MTHF مع B12 و B6 وأعد الفحص بعد 8 أسابيع.',
    },
    {
      id: 'vitamin_d_25oh',
      name: 'Serum Vitamin D · 25(OH)D',
      nameEs: 'Vitamina D Sérica · 25(OH)D',
      nameAr: 'فيتامين د في الدم 25(OH)D',
      unit: 'ng/mL',
      optimalRange: '40 – 60 ng/mL',
      evalRule: 'range',
      optimalMin: 40,
      optimalMax: 65,
      alertLow: 25,
      alertHigh: 90,
      priority: vitDRisk ? 'high' : 'recommended',
      geneTrigger: `GC (${gt('GC') || 'checked'})`,
      why: 'Separates maintenance dosing (2,000 IU) from deficiency correction (4,000 IU + K2 MK-7).',
      whyEs: 'Define si necesitas dosis de mantenimiento (2.000 UI) o corrección (4.000 UI + K2 MK-7).',
      whyAr: 'يحدد بدقة حاجتك لجرعة الوقاية (2,000 وحدة) أو جرعة التصحيح (4,000 وحدة + K2).',
      optimalAdvice: '25(OH)D is in the optimal 40–65 ng/mL zone: maintain 2,000 IU D3 + K2 with breakfast fats.',
      optimalAdviceEs: '25(OH)D en rango óptimo (40–65 ng/mL): mantén 2.000 UI D3 + K2 con grasas del desayuno.',
      optimalAdviceAr: 'فيتامين د في النطاق المثالي (40-65): حافظ على 2,000 وحدة مع دهون الإفطار.',
      actionAdvice: '25(OH)D <25 ng/mL (or >90): discuss corrective 4,000 IU D3 + K2 (or pausing if high) with your physician.',
      actionAdviceEs: '25(OH)D <25 ng/mL (o >90): valora con tu médico corrección 4.000 UI D3 + K2 (o pausa si está alto).',
      actionAdviceAr: 'فيتامين د منخفض (<25): ناقش مع طبيبك جرعة تصحيحية 4,000 وحدة D3 + K2 لمدة 8-12 أسبوعاً.',
    },
    {
      id: 'hba1c',
      name: 'Glycated Hemoglobin (HbA1c)',
      nameEs: 'Hemoglobina Glicosilada (HbA1c)',
      nameAr: 'السكر التراكمي (HbA1c)',
      unit: '%',
      optimalRange: '< 5.4 %',
      evalRule: 'max',
      optimalMax: 5.4,
      alertThreshold: 5.7,
      priority: highGlycemicNeed ? 'high' : 'recommended',
      geneTrigger: `IRS1 (${gt('IRS1') || 'checked'}) · 32-loci T2D`,
      why: 'Measures 90-day average blood sugar to verify how well the 1-2-3 Plate Rule is controlling glycemic response.',
      whyEs: 'Mide tu glucemia media de 90 días para validar si la Regla del Plato 1-2-3 controla tus picos.',
      whyAr: 'يقيس متوسط السكر لـ 90 يوماً للتحقق من فعالية قاعدة الطبق 1-2-3 في ضبط الإنسولين.',
      optimalAdvice: 'HbA1c <5.4%: excellent glycemic control.',
      optimalAdviceEs: 'HbA1c <5,4%: control glucémico excelente.',
      optimalAdviceAr: 'السكر التراكمي <5.4%: تحكم ممتاز بسكر الدم.',
      actionAdvice: 'HbA1c >=5.7%: enforce strict 1-2-3 plate order, 15-min post-meal walks, and review HOMA-IR with your doctor.',
      actionAdviceEs: 'HbA1c >=5,7%: aplica estrictamente plato 1-2-3, caminata de 15 min post-comida y revisa HOMA-IR con tu médico.',
      actionAdviceAr: 'السكر التراكمي >=5.7%: التزم بترتيب الطبق 1-2-3 والمشي 15 دقيقة بعد الوجبات وراجع طبيبك.',
    },
    {
      id: 'apob',
      name: 'ApoB (or LDL-Cholesterol)',
      nameEs: 'ApoB (o Colesterol LDL)',
      nameAr: 'بروتين ApoB (أو الكوليسترول الضار LDL)',
      unit: 'mg/dL',
      optimalRange: '< 80 mg/dL',
      evalRule: 'max',
      optimalMax: 85,
      alertThreshold: 110,
      priority: d3Score < 55 ? 'high' : 'recommended',
      geneTrigger: '11-loci LDL · 17-loci HDL · TG',
      why: 'Gold-standard particle count for cardiovascular precision alongside your 33+ 24Genomics lipid markers.',
      whyEs: 'Marcador de referencia de partículas aterogénicas junto a tus +33 loci lipídicos de 24Genomics.',
      whyAr: 'المعيار الأدق لصحة الشرايين بجانب أكثر من 33 مؤشراً جينياً للدهون في 24Genomics.',
      optimalAdvice: 'ApoB is optimal (<85 mg/dL): Mediterranean MUFA & fiber plan is protecting your arteries.',
      optimalAdviceEs: 'ApoB óptimo (<85 mg/dL): tu pauta mediterránea con AOVE y fibra protege tus arterias.',
      optimalAdviceAr: 'ApoB في المستوى المثالي (<85): نظام زيت الزيتون والألياف يحمي شرايينك.',
      actionAdvice: 'ApoB >110 mg/dL: increase soluble fiber (psyllium, lentils), swap saturated fats for EVOO, and consult your physician.',
      actionAdviceEs: 'ApoB >110 mg/dL: sube fibra soluble (lentejas, semillas), sustituye grasas saturadas por AOVE y consulta a tu médico.',
      actionAdviceAr: 'ApoB مرتفع (>110): زد الألياف الذائبة واستبدل الدهون المشبعة بزيت الزيتون واستشر طبيبك.',
    },
    {
      id: 'ferritin',
      name: 'Serum Ferritin (Iron Stores)',
      nameEs: 'Ferritina Sérica (Reservas de Hierro)',
      nameAr: 'الفيريتين في الدم (مخزون الحديد)',
      unit: 'ng/mL',
      optimalRange: '50 – 150 ng/mL',
      evalRule: 'range',
      optimalMin: 45,
      optimalMax: 160,
      alertLow: 25,
      alertHigh: 300,
      priority: ironScore < 50 ? 'high' : 'standard',
      geneTrigger: 'TF · TMPRSS6',
      why: 'Prevents blind iron supplementation (excess iron drives oxidative stress; low ferritin causes fatigue).',
      whyEs: 'Evita suplementar hierro a ciegas (el exceso oxida; el déficit causa fatiga).',
      whyAr: 'يمنع تناول الحديد عشوائياً (الزيادة تسبب الأكسدة والنقص يسبب الإرهاق).',
      optimalAdvice: 'Ferritin is in the healthy 45–160 ng/mL range: no iron supplement needed.',
      optimalAdviceEs: 'Ferritina en rango saludable (45–160 ng/mL): no necesitas suplemento de hierro.',
      optimalAdviceAr: 'الفيريتين في النطاق الصحي (45-160): لا حاجة لمكملات الحديد.',
      actionAdvice: 'Ferritin outside safe range (<25 or >300): evaluate with your physician before taking or avoiding iron.',
      actionAdviceEs: 'Ferritina fuera de rango (<25 o >300): evalúa con tu médico antes de suplementar o restringir hierro.',
      actionAdviceAr: 'الفيريتين خارج النطاق الآمن (<25 أو >300): استشر طبيبك قبل أخذ أي مكمل للحديد.',
    },
  ];

  // ──────────────────────────────────────────────────────────────────────────
  // PRECISION MODULE #3: "ONE REAL DAY IN YOUR LIFE" — INTEGRATED 24H TIMELINE
  // ──────────────────────────────────────────────────────────────────────────
  const dailyMasterTimeline24g = [
    {
      hourStart: 6,
      hourEnd: 8,
      timeLabel: '07:30',
      category: 'supplement',
      geneTag: gutLactoseRisk ? `MCM6 (${gt('MCM6')})` : 'Hydration',
      title: gutLactoseRisk ? 'Wake-Up Hydration + Probiotic Shield' : 'Wake-Up Mineral Hydration',
      titleEs: gutLactoseRisk ? 'Hidratación al Despertar + Probiótico' : 'Hidratación Mineral al Despertar',
      titleAr: gutLactoseRisk ? 'ترطيب الصباح + البروبيوتيك الواقي' : 'ترطيب الصباح بالماء والمعادن',
      detail: gutLactoseRisk
        ? '1 large glass of water + Probiotic [5] on empty stomach (15–30 min before breakfast).'
        : '1 large glass of filtered water with a pinch of sea salt before breakfast.',
      detailEs: gutLactoseRisk
        ? '1 vaso grande de agua + Probiótico [5] en ayunas (15–30 min antes del desayuno).'
        : '1 vaso grande de agua filtrada con pizca de sal marina antes del desayuno.',
      detailAr: gutLactoseRisk
        ? 'كوب ماء كبير + كبسولة البروبيوتيك [5] على معدة فارغة قبل الإفطار بـ 15-30 دقيقة.'
        : 'كوب ماء كبير مع رشة ملح بحري قبل وجبة الإفطار.',
    },
    {
      hourStart: 8,
      hourEnd: 11,
      timeLabel: '08:30',
      category: 'meal',
      geneTag: `MC4R · MTHFR · GC`,
      title: 'Savory Protein Breakfast (30g+) + Morning Actives',
      titleEs: 'Desayuno Salado Proteico (+30g) + Vitaminas Mañana',
      titleAr: 'إفطار غني بالبروتين (+30غ) + فيتامينات الصباح',
      detail: mthfrRisk
        ? 'Eggs/salmon + leafy greens + EVOO/avocado, together with Vit D3/K2 [1] + Active Folate [2] (+ B-Complex [4]).'
        : 'Eggs/salmon + greens + EVOO/avocado, paired with Vit D3/K2 [1] for optimal fat-soluble absorption.',
      detailEs: mthfrRisk
        ? 'Huevos/salmón + espinacas + AOVE/aguacate junto a Vit D3/K2 [1] + Folato Activo [2] (+ Complejo B [4]).'
        : 'Huevos/salmón + hojas verdes + AOVE/aguacate junto a Vit D3/K2 [1] para absorción óptima.',
      detailAr: mthfrRisk
        ? 'بيض أو سلمون + سبانخ + زيت زيتون مع فيتامين D3/K2 [1] والفولات النشط [2] ومركب B [4].'
        : 'بيض أو سلمون + خضار ورقية + زيت زيتون مع فيتامين D3/K2 [1] لتعزيز الامتصاص.',
    },
    {
      hourStart: 11,
      hourEnd: 13,
      timeLabel: '11:30',
      category: 'caffeine',
      geneTag: `ADORA2A (${gt('ADORA2A') || '24G'})`,
      title: 'Strict Caffeine Cutoff Window',
      titleEs: 'Hora Límite Estricta de Cafeína',
      titleAr: 'الحد الأقصى لتناول الكافيين',
      detail: 'Finish your last coffee or green tea before noon; switch to sparkling water or herbal infusions to protect deep sleep.',
      detailEs: 'Termina tu último café o té verde antes de mediodía; cambia a agua con gas o infusiones para proteger el sueño profundo.',
      detailAr: 'أنهِ آخر فنجان قهوة أو شاي أخضر قبل الظهر وانتقل للماء والأعشاب لحماية نومك العميق.',
    },
    {
      hourStart: 13,
      hourEnd: 15,
      timeLabel: '13:30',
      category: 'meal',
      geneTag: `IRS1 · FTO · PPARG`,
      title: 'Main Meal · Strict 1-2-3 Plate Order',
      titleEs: 'Almuerzo Principal · Orden Estricto del Plato 1-2-3',
      titleAr: 'الغداء الرئيسي · قاعدة الطبق 1-2-3',
      detail: '1) Leafy fiber first -> 2) 30–35g clean protein + EVOO -> 3) Max 1 small fist of cooled complex carbs last.',
      detailEs: '1) Verdura/ensalada primero -> 2) 30–35g proteína + AOVE -> 3) Máx 1 puño pequeño de carbohidrato enfriado al final.',
      detailAr: '1) الألياف والسلطة أولاً -> 2) 30-35غ بروتين + زيت زيتون -> 3) حصة صغيرة من النشويات المعقدة أخيراً.',
    },
    {
      hourStart: 15,
      hourEnd: 18,
      timeLabel: '14:15',
      category: 'exercise',
      geneTag: `TCF7L2 · LPL · FTO`,
      title: '15-Min Post-Meal Walk (or Afternoon Strength)',
      titleEs: 'Caminata de 15 min Post-Comida (o Fuerza de Tarde)',
      titleAr: 'مشي 15 دقيقة بعد الغداء (أو تمرين المقاومة)',
      detail: 'Flattens post-lunch glucose peak by activating muscle GLUT4; schedule 40-min strength training 2–3×/week.',
      detailEs: 'Aplana el pico de glucosa tras comer activando GLUT4 muscular; incluye 40 min de fuerza 2–3 veces/semana.',
      detailAr: 'يخفض ذروة السكر بعد الغداء عبر تنشيط العضلات؛ أضف تمارين القوة 2-3 مرات أسبوعياً.',
    },
    {
      hourStart: 18,
      hourEnd: 21,
      timeLabel: '19:30',
      category: 'meal',
      geneTag: `CLOCK (${gt('CLOCK') || '24G'}) · MTNR1B`,
      title: 'Early Light Protein + Veggie Dinner',
      titleEs: 'Cena Temprana Ligera (Proteína + Verduras)',
      titleAr: 'عشاء مبكر خفيف (بروتين + خضار)',
      detail: 'Fish/poultry + cooked greens with EVOO; minimize evening starches and close the kitchen for a 12-hour overnight reset.',
      detailEs: 'Pescado/ave + verduras cocinadas con AOVE; minimiza almidones nocturnos y cierra cocina para 12h de ayuno.',
      detailAr: 'سمك أو دواجن مع خضار مطهوة بزيت الزيتون وتقليل النشويات لبدء صيام ليلي مريح 12 ساعة.',
    },
    {
      hourStart: 21,
      hourEnd: 24,
      timeLabel: '22:00',
      category: 'fasting',
      geneTag: `SHROOM3 · ADORA2A`,
      title: 'Evening Magnesium + 12h Overnight Fast',
      titleEs: 'Magnesio Nocturno + Ayuno Reparador de 12h',
      titleAr: 'المغنيسيوم المسائي + الصيام الليلي 12 ساعة',
      detail: 'Take Magnesium Bisglycinate + L-Theanine [3] with warm chamomile tea 45 min before sleep.',
      detailEs: 'Toma Bisglicinato de Magnesio + L-Teanina [3] con manzanilla tibia 45 min antes de dormir.',
      detailAr: 'تناول بيسغليسينات المغنيسيوم + إل-ثيانين [3] مع شاي البابونج قبل النوم بـ 45 دقيقة.',
    },
  ];

  // ──────────────────────────────────────────────────────────────────────────
  // PRECISION MODULE #4: HABIT IMPACT SIMULATOR (GENETIC BASELINE vs ACTIVE PROTOCOL)
  // ──────────────────────────────────────────────────────────────────────────
  const habitLevers = [
    {
      id: 'plate_123',
      reductionPct: 16,
      label: '1-2-3 Plate Sequencing at main meals',
      labelEs: 'Orden del Plato 1-2-3 en comidas principales',
      labelAr: 'تطبيق قاعدة الطبق 1-2-3 في الوجبات الرئيسية',
    },
    {
      id: 'protein_30g',
      reductionPct: 18,
      label: '30g+ clean protein anchor every meal',
      labelEs: '+30g de proteína limpia en cada comida',
      labelAr: '+30غ بروتين نقي في كل وجبة للشبع',
    },
    {
      id: 'strength_walk',
      reductionPct: 15,
      label: 'Strength (2–3×/wk) + 15-min post-meal walk',
      labelEs: 'Fuerza (2–3×/sem) + paseo 15 min post-comida',
      labelAr: 'تمارين القوة (2-3 مرات) + مشي 15 دقيقة بعد الأكل',
    },
    {
      id: 'early_dinner',
      reductionPct: 11,
      label: 'Early dinner (<20:00) + caffeine before noon',
      labelEs: 'Cena temprana (<20:00) + café antes de las 12:00',
      labelAr: 'عشاء مبكر قبل 20:00 + إيقاف الكافيين قبل الظهر',
    },
  ];
  const fullProtocolRiskPct = Math.max(14, Math.round(reboundRiskPct * 0.38));
  const habitRiskReductionModel24g = {
    geneticBaselineRiskPct: reboundRiskPct,
    fullProtocolEffectiveRiskPct: fullProtocolRiskPct,
    maxReduciblePoints: Math.max(8, reboundRiskPct - fullProtocolRiskPct),
    levers: habitLevers,
  };

  // ──────────────────────────────────────────────────────────────────────────
  // PRECISION MODULE #5: PERSONALIZED RESTAURANT & TRAVEL GUIDE (100% 24G)
  // ──────────────────────────────────────────────────────────────────────────
  const waiterRules = [
    {
      tag: 'IRS1 · FTO',
      rule: 'Ask for green salad or grilled vegetables BEFORE bread arrives; skip the bread basket.',
      ruleEs: 'Pide ensalada verde o verduras a la plancha ANTES del pan; retira la cesta de pan de la mesa.',
      ruleAr: 'اطلب السلطة الخضراء أو الخضار المشوية قبل الخبز وتجنب سلة الخبز المكرر.',
    },
    {
      tag: derivedRiskFlags.vitESupplementAlert || d3Score < 60 ? 'ZPR1 · Lipids' : 'PPARG · MUFA',
      rule: 'Request grilled/baked fish or meat cooked in Extra Virgin Olive Oil (never fried in seed oils).',
      ruleEs: 'Pide pescado o carne a la plancha con Aceite de Oliva Virgen Extra (nunca fritos en aceites de semillas).',
      ruleAr: 'اطلب السمك أو اللحم المشوي بزيت الزيتون البكر وتجنب المقليات بزيوت البذور.',
    },
    gutLactoseRisk
      ? {
          tag: `MCM6 (${gt('MCM6')})`,
          rule: 'Request NO cow-milk cream, butter sauces, or soft fresh cheese; goat/sheep feta or olive oil is safe.',
          ruleEs: 'Pide SIN nata, salsas con leche de vaca ni queso fresco; feta de cabra/oveja o AOVE son seguros.',
          ruleAr: 'اطلب الطعام بدون كريمة أو حليب بقري؛ جبن الماعز/الأغنام وزيت الزيتون خيارات آمنة.',
        }
      : {
          tag: 'MC4R · Satiety',
          rule: 'Double the grilled vegetables instead of fries or white rice to stay satisfied without glucose spikes.',
          ruleEs: 'Pide doble guarnición de verduras a la plancha en lugar de patatas fritas o arroz blanco.',
          ruleAr: 'استبدل البطاطس المقلية والأرز الأبيض بحصة مضاعفة من الخضار المشوية.',
        },
    derivedRiskFlags.saltHypertensionRisk
      ? {
          tag: 'AGT · AGTR1 (Salt)',
          rule: 'Ask for sauces and dressings on the side and light salt (salt-sensitive blood pressure profile).',
          ruleEs: 'Pide salsas aparte y poca sal añadida (tu ADN muestra sensibilidad de tensión al sodio).',
          ruleAr: 'اطلب الصلصات جانبياً وبملح خفيف لحماية ضغط الدم حسب جينات الصوديوم.',
        }
      : derivedRiskFlags.daoHistamineRisk
      ? {
          tag: 'AOC1 (DAO)',
          rule: 'Favor freshly cooked fish/meat over long-aged cheeses, cured meats, or vinegar-heavy sauces.',
          ruleEs: 'Prioriza pescado/carne recién cocinados frente a quesos muy curados, embutidos o vinagres.',
          ruleAr: 'فضّل اللحوم والأسماك الطازجة على الأجبان المعتقة والصلصات المخمرة (إنزيم DAO).',
        }
      : {
          tag: `ADORA2A (${gt('ADORA2A') || '24G'})`,
          rule: 'Skip espresso/tea after lunch; choose sparkling water with lemon or chamomile/mint infusion.',
          ruleEs: 'Evita café/té en sobremesa de tarde; elige agua con gas y limón o infusión de menta/manzanilla.',
          ruleAr: 'تجنب القهوة والشاي بعد الغداء واختر الماء الفوار بالليمون أو شاي النعناع والبابونج.',
        },
  ];
  const diningOutGuide24g = {
    waiterRules,
    safeOrderFormula: {
      starter: 'Bitter green salad (arugula/cucumber) with lemon & EVOO',
      starterEs: 'Ensalada de hojas verdes (rúcula/pepino) con limón y AOVE',
      starterAr: 'سلطة خضراء (جرجير وخيار) بالليمون وزيت الزيتون البكر',
      main: 'Grilled wild fish, seafood, or lean chicken/lamb + roasted veggies',
      mainEs: 'Pescado salvaje, marisco o pollo/cordero a la brasa + verduras',
      mainAr: 'سمك بري أو مأكولات بحرية أو دجاج مشوي مع خضار مشوية',
      drink: 'Sparkling water + lemon, mint infusion, or decaf after 12:00 PM',
      drinkEs: 'Agua con gas + limón, infusión de menta o descafeinado tras las 12:00',
      drinkAr: 'ماء فوار بالليمون أو نعناع طازج أو قهوة منزوعة الكافيين بعد الظهر',
    },
  };

  // ──────────────────────────────────────────────────────────────────────────
  // PRECISION MODULE #6: CLINICAL SAFETY RED LINES (WHAT NEVER TO DO)
  // ──────────────────────────────────────────────────────────────────────────
  const clinicalSafetyRedLines24g = [
    mthfrRisk
      ? {
          id: 'no_folic_acid',
          gene: `MTHFR (${gt('MTHFR')})`,
          title: 'Never take generic synthetic "Folic Acid"',
          titleEs: 'Nunca tomes "Ácido Fólico" sintético genérico',
          titleAr: 'لا تتناول أبداً "حمض الفوليك" الصناعي العادي',
          detail: 'Avoid cheap multivitamins and white fortified flour; use only methylated L-5-MTHF + leafy greens.',
          detailEs: 'Evita multivitamínicos baratos y harinas blancas enriquecidas; usa solo folato activo L-5-MTHF + hojas verdes.',
          detailAr: 'تجنب الفيتامينات التجارية الرخيصة والدقيق الأبيض المدعم؛ استخدم فقط الفولات النشط L-5-MTHF.',
        }
      : {
          id: 'no_double_supps',
          gene: 'Safety Protocol',
          title: 'Never combine Option A (OTC) and Option B (Compounded)',
          titleEs: 'Nunca combines Opción A (Farmacia) y Opción B (Magistral)',
          titleAr: 'لا تجمع أبداً بين الخيار أ (التجاري) والخيار ب (المركب)',
          detail: 'Both options cover the same targets; doubling them risks excess Vitamin D or mineral overload.',
          detailEs: 'Ambas opciones cubren los mismos nutrientes; tomarlas a la vez duplica dosis de Vitamina D y minerales.',
          detailAr: 'كلا الخيارين يغطيان نفس الأهداف؛ الجمع بينهما يسبب جرعة مضاعفة غير آمنة.',
        },
    derivedRiskFlags.vitESupplementAlert
      ? {
          id: 'no_synth_vit_e',
          gene: `ZPR1 (${gt('ZPR1')}) · CYP4F2`,
          title: 'Never take synthetic Vitamin E capsules',
          titleEs: 'Nunca tomes cápsulas con Vitamina E sintética',
          titleAr: 'لا تتناول كبسولات فيتامين E الصناعي',
          detail: 'Your tocopherol clearance is altered; obtain Vitamin E strictly from EVOO, almonds, and avocado.',
          detailEs: 'Tu aclaramiento de tocoferoles está alterado; obtén Vitamina E solo de AOVE, almendras y aguacate.',
          detailAr: 'تصفية التوكوفيرول لديك أبطأ؛ احصل على فيتامين E حصراً من زيت الزيتون واللوز والأفوكادو.',
        }
      : {
          id: 'no_blind_iron',
          gene: 'TF · TMPRSS6',
          title: 'Never supplement Iron without a low Ferritin blood test',
          titleEs: 'Nunca tomes Hierro sin confirmar Ferritina baja en sangre',
          titleAr: 'لا تتناول مكملات الحديد بدون تحليل فيريتين منخفض',
          detail: 'Unneeded iron increases oxidative stress; always verify serum ferritin first.',
          detailEs: 'El hierro innecesario aumenta el estrés oxidativo; confirma siempre la ferritina antes.',
          detailAr: 'الحديد الزائد يرفع الإجهاد التأكسدي؛ تأكد من الفيريتين مخبرياً أولاً.',
        },
    {
      id: 'celiac_serology_first',
      gene: 'Coeliac (31 non-HLA loci)',
      title: 'Never eliminate gluten before medical Anti-tTG serology',
      titleEs: 'Nunca retires el gluten antes de una serología médica anti-tTG',
      titleAr: 'لا تقطع الغلوتين قبل إجراء فحص الأجسام المضادة anti-tTG',
      detail: '24Genomics coeliac risk is polygenic (non-HLA). Going gluten-free early causes false-negative diagnostic tests.',
      detailEs: 'El riesgo celíaco en 24Genomics es poligénico (no-HLA). Retirar el gluten antes falsea la prueba diagnóstica.',
      detailAr: 'تقييم السيلياك هنا متعدد الجينات (غير HLA)؛ قطع الغلوتين مسبقاً يعطي نتائج مخبرية سلبية خاطئة.',
    },
    {
      id: 'vkorc1_meds_check',
      gene: 'VKORC1 · K2 / Medication',
      title: 'Check Vitamin K2 & Magnesium if taking anticoagulants or renal meds',
      titleEs: 'Consulta al médico por Vitamina K2 y Magnesio si tomas anticoagulantes',
      titleAr: 'استشر طبيبك حول فيتامين K2 والمغنيسيوم مع مميعات الدم',
      detail: 'Vitamin K2 interacts with warfarin/acenocoumarol (VKORC1); adjust magnesium if eGFR <60.',
      detailEs: 'La Vitamina K2 interacciona con warfarina/Sintrom (VKORC1); ajustar magnesio si filtrado renal <60.',
      detailAr: 'يتداخل فيتامين K2 مع الوارفارين (VKORC1)، وتُضبط جرعة المغنيسيوم في حالات قصور الكلى.',
    },
  ];

  return {
    dataSourceMode: hasRawData ? '24g_gsa24_raw_enhanced' : '24g_nutrition_pdf',
    dataSourceLabel: hasRawData
      ? '24Genomics Nutrition 2.0 + Illumina GSA-24 RAW Data'
      : '24Genomics Nutrition 2.0 (PDF Report · GSA-24 RAW Ready)',
    dataSourceLabelEs: hasRawData
      ? '24Genomics Nutrition 2.0 + Datos RAW Illumina GSA-24'
      : '24Genomics Nutrition 2.0 (Informe PDF · Listo para RAW GSA-24)',
    dataSourceLabelAr: hasRawData
      ? '24Genomics Nutrition 2.0 + ملف البيانات الخام GSA-24'
      : '24Genomics Nutrition 2.0 (تقرير PDF · جاهز لملف RAW GSA-24)',
    domains: enrichedDomains,
    overviewDomains: enrichedDomains.slice(0, 8),
    anthropometrics: computeAnthropometricMetrics(anthropometrics, winningDietId),
    micronutrientBoard24g,
    executiveHighlights24g,
    supplementPhases24g,
    exerciseBlueprint24g,
    recommendedBloodTests24g,
    dailyMasterTimeline24g,
    habitRiskReductionModel24g,
    diningOutGuide24g,
    clinicalSafetyRedLines24g,
    derivedRiskFlags,
    nativeTraitsEvaluated: traits,
    gsa24Readiness: {
      hasRawData,
      detectedRsIdCount: Object.keys(rawSnps).length,
      totalTargetRsIds: Object.keys(GSA24_TARGET_RSIDS).length,
      unlockedCapabilities: unlockedGsa24Capabilities,
      pendingCapabilities: pendingGsa24Capabilities,
    },
    methodologyNote: hasRawData
      ? 'Computed exclusively from 24Genomics Nutrition 2.0 genotypes enhanced with patient Illumina GSA-24 RAW rsIDs.'
      : 'Computed exclusively from 24Genomics Nutrition 2.0 genotypes (44 traits · 155+ markers). Architecture ready for instant GSA-24 RAW upgrade.',
    methodologyNoteEs: hasRawData
      ? 'Calculado exclusivamente con genotipos 24Genomics Nutrition 2.0 ampliados con rsIDs RAW Illumina GSA-24 del paciente.'
      : 'Calculado exclusivamente con genotipos 24Genomics Nutrition 2.0 (44 rasgos · 155+ marcadores). Arquitectura lista para RAW GSA-24.',
  };
}
