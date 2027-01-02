/**
 * src/constants/eternaPlans.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single source of truth for official ETERNA® B2B platform tiers and key
 * B2C reference pricing (aligned with `EternaPricingSection.jsx`).
 */
export const ETERNA_B2B_TIERS = {
  free: {
    id: 'free',
    label: 'Free Beta',
    eurMo: 0,
    eurMoMonthly: 0,
    aedMo: 0,
    aedMoMonthly: 0,
    noteEn: 'Until 31 Jan 2027 · €0',
    noteEs: 'Hasta 31 ene 2027 · €0',
  },
  starter: {
    id: 'starter',
    label: 'Starter',
    eurMo: 39,
    eurMoMonthly: 49,
    aedMo: 250,
    aedMoMonthly: 320,
    noteEn: 'Standard post-beta',
    noteEs: 'Estándar post-beta',
  },
  growth: {
    id: 'growth',
    label: 'Growth',
    eurMo: 199,
    eurMoMonthly: 249,
    aedMo: 1300,
    aedMoMonthly: 1600,
    noteEn: 'High-volume + white-label',
    noteEs: 'Clínicas con volumen + marca blanca',
  },
};

export const ETERNA_B2B_TIER_LIST = [
  ETERNA_B2B_TIERS.free,
  ETERNA_B2B_TIERS.starter,
  ETERNA_B2B_TIERS.growth,
];

export const ETERNA_B2C_HIGHLIGHTS = {
  genAgeEur: 199,
  ageScanBasicEur: 54,
  ageScanAdvancedEur: 217,
};

/**
 * Shared 0–100 score band taxonomy used across ProAge™ and GEN age / ProGen.
 */
export const ETERNA_SCORE_BANDS = [
  { key: 'excellent', range: '≥ 70', en: 'Excellent', es: 'Excelente', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' },
  { key: 'adequate', range: '55–69', en: 'Adequate', es: 'Adecuado', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },
  { key: 'review', range: '40–54', en: 'Under review', es: 'En revisión', color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  { key: 'priority', range: '< 40', en: 'Priority', es: 'Prioritario', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' },
];
