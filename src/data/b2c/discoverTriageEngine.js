/**
 * discoverTriageEngine.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM B2C-to-B2B Discovery & Clinical Handoff Engine.
 * Converts consumer goals (Skin/Hair, Nutrition/Weight, Energy/Hormones) into
 * frictionless B2C entry points (24Genetics kits, interactive demos, AI Food
 * Scanner, Bloodo home tests) AND bridges qualified users to Atlas Certified
 * B2B Clinics & Physicians.
 */

export const B2C_GOALS = Object.freeze({
  SKIN_HAIR: 'skin_hair',
  NUTRITION_WEIGHT: 'nutrition_weight',
  ENERGY_HORMONES: 'energy_hormones',
});

export const B2C_TRIAGE_QUESTIONS = Object.freeze([
  {
    id: 'primaryGoal',
    questionEs: '1. ¿Qué quieres mejorar primero?',
    questionEn: '1. What is your #1 priority right now?',
    options: [
      { value: B2C_GOALS.SKIN_HAIR, labelEs: 'Piel, envejecimiento y caída del cabello', labelEn: 'Skin aging, spots & hair thinning' },
      { value: B2C_GOALS.NUTRITION_WEIGHT, labelEs: 'Nutrición, peso y digestión', labelEn: 'Nutrition, weight & digestion' },
      { value: B2C_GOALS.ENERGY_HORMONES, labelEs: 'Energía, hormonas y longevidad', labelEn: 'Energy, hormones & longevity' },
    ],
  },
  {
    id: 'preference',
    questionEs: '2. ¿Qué tipo de solución prefieres?',
    questionEn: '2. What kind of approach do you prefer?',
    options: [
      { value: 'cosmetic_home', labelEs: 'Rutina cosmética / natural en casa (sin fármacos)', labelEn: 'At-home cosmetic & natural routine (drug-free)' },
      { value: 'clinic_aesthetic', labelEs: 'Tratamientos en clínica estética (LED, péptidos, cabina)', labelEn: 'In-clinic aesthetic treatments (LED, peptides, facials)' },
      { value: 'medical_specialist', labelEs: 'Valoración médica y fórmulas personalizadas', labelEn: 'Physician evaluation & personalized formulas' },
    ],
  },
  {
    id: 'hasDna',
    questionEs: '3. ¿Ya te has hecho un test de ADN o analítica reciente?',
    questionEn: '3. Do you already have a DNA test or recent lab panel?',
    options: [
      { value: 'no_test', labelEs: 'Todavía no — quiero empezar desde cero', labelEn: 'Not yet — I want to start from scratch' },
      { value: 'has_24g', labelEs: 'Sí, tengo un PDF de 24Genetics', labelEn: 'Yes, I have a 24Genetics PDF report' },
    ],
  },
]);

/**
 * Fallback showcase clinics when Firestore doctor directory has no public entries.
 * Never exposes private emails, wholesale pricing, or internal IDs.
 */
export const PUBLIC_CERTIFIED_CLINICS = Object.freeze([
  {
    slug: 'transcend-healthcare',
    clinicName: 'Transcend Healthcare · Precision Longevity',
    doctorName: 'Dr. Sajid Burud',
    city: 'Dubai / International',
    country: 'UAE',
    specialties: ['nutrition_weight', 'energy_hormones', 'skin_hair'],
    badgeEs: 'Clínica Certificada · Genómica y Longevidad',
    badgeEn: 'Certified Clinic · Genomics & Longevity',
  },
  {
    slug: 'the-nova-clinic',
    clinicName: 'The Nova Clinic · Aesthetic & Regenerative',
    doctorName: 'Medical & Aesthetic Board',
    city: 'Dubai / GCC',
    country: 'UAE',
    specialties: ['skin_hair', 'energy_hormones'],
    badgeEs: 'Clínica Estética y Tricología',
    badgeEn: 'Aesthetic & Trichology Clinic',
  },
  {
    slug: 'atlas-europe-network',
    clinicName: 'Atlas Partner Network · Madrid & Europe',
    doctorName: 'Clinical Referral Desk',
    city: 'Madrid / Barcelona / EU',
    country: 'Spain',
    specialties: ['skin_hair', 'nutrition_weight', 'energy_hormones'],
    badgeEs: 'Red Médica y Estética Europa',
    badgeEn: 'European Medical & Aesthetic Network',
  },
]);

export function evaluateB2cTriage({
  primaryGoal = B2C_GOALS.SKIN_HAIR,
  preference = 'clinic_aesthetic',
  hasDna = 'no_test',
  lang = 'es',
} = {}) {
  const isEs = lang === 'es';
  const isMedical = preference === 'medical_specialist';

  if (primaryGoal === B2C_GOALS.SKIN_HAIR) {
    return {
      goal: B2C_GOALS.SKIN_HAIR,
      specialtyTag: isMedical ? 'trichology_medical' : 'trichology_aesthetic',
      headlineEs: 'Tu Puerta de Entrada: Atlas DermaHair DNA™ (Piel y Cabello)',
      headlineEn: 'Your Entry Point: Atlas DermaHair DNA™ (Skin & Hair)',
      summaryEs: hasDna === 'has_24g'
        ? 'Sube tu PDF de 24Genetics Skin & Hair y obtén al instante tu Plan en 30 Segundos, rutina AM/PM y qué tratamientos de cabina evitar.'
        : 'Empieza con el kit de saliva 24Genetics Skin & Hair (en casa) o prueba ahora nuestra demo interactiva para ver tu rutina personalizada.',
      summaryEn: hasDna === 'has_24g'
        ? 'Upload your 24Genetics Skin & Hair PDF to get your instant 30-Second Action Plan, AM/PM routine & in-clinic safety flags.'
        : 'Start with the at-home 24Genetics Skin & Hair saliva kit or try our live interactive demo right now.',
      primaryAction: {
        labelEs: hasDna === 'has_24g' ? 'Subir mi PDF 24Genetics ahora' : 'Probar Demo DermaHair (Mujer)',
        labelEn: hasDna === 'has_24g' ? 'Upload my 24Genetics PDF now' : 'Try DermaHair Demo (Female)',
        href: `/skin-hair-report?sample=356556&mode=${isMedical ? 'medical_rx' : 'aesthetic_clinic'}&lang=${isEs ? 'es' : 'en'}`,
      },
      secondaryAction: {
        labelEs: hasDna === 'has_24g' ? 'Probar Demo Hombre' : 'Ver Kit Saliva 24Genetics',
        labelEn: hasDna === 'has_24g' ? 'Try Male Demo' : 'Explore 24Genetics Saliva Kit',
        href: hasDna === 'has_24g'
          ? `/skin-hair-report?sample=356548&mode=${isMedical ? 'medical_rx' : 'aesthetic_clinic'}&lang=${isEs ? 'es' : 'en'}`
          : '/pricing/24genetics',
      },
      b2bHandoffReasonEs: isMedical
        ? '¿Buscas valoración médica o fórmulas capilares con receta (TrichoSol™)? Te conectamos con un médico certificado.'
        : '¿Quieres potenciar tu rutina en una clínica estética (LED, péptidos, radiofrecuencia segura para tu ADN)? Elige centro abajo.',
      b2bHandoffReasonEn: isMedical
        ? 'Need a physician evaluation or prescription scalp formulas (TrichoSol™)? Connect with a certified doctor below.'
        : 'Want in-clinic treatments tailored to your DNA (LED, peptides, safe RF)? Pick a certified clinic below.',
    };
  }

  if (primaryGoal === B2C_GOALS.NUTRITION_WEIGHT) {
    return {
      goal: B2C_GOALS.NUTRITION_WEIGHT,
      specialtyTag: 'nutrigenomics_metabolic',
      headlineEs: 'Tu Puerta de Entrada: Nutrición Genética + Escáner IA',
      headlineEn: 'Your Entry Point: Genetic Nutrition + AI Food Scanner',
      summaryEs: hasDna === 'has_24g'
        ? 'Activa tu Portal DNA de 7 días y escanea etiquetas o platos del restaurante con nuestro Escáner IA adaptado a tus genes.'
        : 'Descubre qué dieta funciona mejor con tu ADN (Mediterránea, Low-Carb o Alta en Proteína) y prueba el Escáner IA gratuito.',
      summaryEn: hasDna === 'has_24g'
        ? 'Unlock your 7-day DNA meal plan and scan food labels or restaurant menus with our DNA-aware AI Food Scanner.'
        : 'Discover which diet matches your DNA (Mediterranean, Low-Carb, or High-Protein) and try the free AI Food Scanner.',
      primaryAction: {
        labelEs: 'Probar Escáner IA de Alimentos',
        labelEn: 'Try AI Food Scanner',
        href: '/dna-ai',
      },
      secondaryAction: {
        labelEs: 'Ver Portal DNA Nutrición',
        labelEn: 'Explore DNA Nutrition Portal',
        href: '/patient/dna-report',
      },
      b2bHandoffReasonEs: 'Si buscas protocolo metabólico supervisado, suplementación de 3 cápsulas o estudio clínico de peso, conecta con una clínica Atlas.',
      b2bHandoffReasonEn: 'Looking for supervised metabolic optimization or custom 3-capsule formulas? Connect with an Atlas clinic below.',
    };
  }

  // ENERGY_HORMONES
  return {
    goal: B2C_GOALS.ENERGY_HORMONES,
    specialtyTag: 'longevity_bhrt',
    headlineEs: 'Tu Puerta de Entrada: Biomarcadores Bloodo™ + Longevidad',
    headlineEn: 'Your Entry Point: Bloodo™ Home Biomarkers + Longevity',
    summaryEs: 'Mide en casa con una gota de sangre capilar tu NAD+, HbA1c, Vitamina D, Testosterona o Cortisol antes de acudir a consulta.',
    summaryEn: 'Measure NAD+, HbA1c, Vitamin D, Testosterone, or Cortisol at home via capillary dried blood spot before your clinic visit.',
    primaryAction: {
      labelEs: 'Ver Tests en Casa Bloodo™',
      labelEn: 'Explore Bloodo™ Home Tests',
      href: '/pricing/bloodo',
    },
    secondaryAction: {
      labelEs: 'Explorar Ecosistema Eterna',
      labelEn: 'Explore Eterna Longevity',
      href: '/eterna',
    },
    b2bHandoffReasonEs: 'Lleva tus resultados de Bloodo™ a un médico de longevidad certificado para optimizar energía, hormonas o protocolos avanzados.',
    b2bHandoffReasonEn: 'Bring your Bloodo™ results to a certified longevity physician for hormone & cellular optimization.',
  };
}

export function matchCertifiedClinics(clinics = [], goal = B2C_GOALS.SKIN_HAIR) {
  const pool = Array.isArray(clinics) && clinics.length > 0 ? clinics : PUBLIC_CERTIFIED_CLINICS;
  const matched = pool.filter((c) => !Array.isArray(c.specialties) || c.specialties.length === 0 || c.specialties.includes(goal));
  return matched.length > 0 ? matched : pool;
}
