/**
 * Concise navigation & flow labels for ETERNA® (EN/ES single source of truth).
 * Extracted out of EternaEcosystemHub.jsx for easy copy updates and maintainability.
 */
export const ETERNA_NEXT_STEP_BY_MODULE = {
  dna: {
    targetType: 'module',
    targetId: 'proage',
    en: 'Next: Bio Age (ProAge™)',
    es: 'Siguiente: Edad Biol. (ProAge™)',
  },
  proage: {
    targetType: 'module',
    targetId: 'agescan',
    en: 'Next: Blood Panel (AgeScan)',
    es: 'Siguiente: Analítica (AgeScan)',
  },
  agescan: {
    targetType: 'module',
    targetId: 'microbiota',
    en: 'Next: Gut (Microbiota)',
    es: 'Siguiente: Microbiota',
  },
  microbiota: {
    targetType: 'view',
    targetId: 'pricing',
    en: 'Next: Configure Plan & Pricing',
    es: 'Siguiente: Configurar Plan y Precios',
  },
  rings: {
    targetType: 'view',
    targetId: 'pricing',
    en: 'Next: Configure Plan & Pricing',
    es: 'Siguiente: Configurar Plan y Precios',
  },
  eternai360: {
    targetType: 'view',
    targetId: 'pricing',
    en: 'Next: View Pricing & Request',
    es: 'Siguiente: Ver Precios y Solicitar',
  },
};

export const ETERNA_SIDEBAR_GROUP_LABELS = {
  b2b: {
    primary: { en: 'Clinic Resources', es: 'Recursos B2B' },
    kits: { en: 'Tests You Prescribe (6)', es: 'Tests que prescriben (6)' },
    pricing: { en: 'Pricing', es: 'Precios' },
  },
  b2c: {
    primary: { en: 'Start', es: 'Inicio' },
    kits: { en: 'The 4 Layers + Add-ons', es: 'Las 4 Capas + Extras' },
    pricing: { en: 'Pricing', es: 'Precios' },
  },
  neutral: {
    primary: { en: 'Visual Overview', es: 'Resumen visual' },
    kits: { en: 'Tests & Kits (6)', es: 'Pruebas y Kits (6)' },
    pricing: { en: 'Pricing', es: 'Precios' },
  },
};
