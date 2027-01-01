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
    noteEn: 'Until 31 Jan 2027 · €0',
    noteEs: 'Hasta 31 ene 2027 · €0',
  },
  starter: {
    id: 'starter',
    label: 'Starter',
    eurMo: 39,
    noteEn: 'Standard post-beta',
    noteEs: 'Estándar post-beta',
  },
  growth: {
    id: 'growth',
    label: 'Growth',
    eurMo: 199,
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
