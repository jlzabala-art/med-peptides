/**
 * src/data/eternaRegistry.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Normalized Single Source of Truth (SSOT) for the ETERNA Diagnostics® catalog.
 * Verified directly against https://www.eternadx.com (Startquake, S.L., CIF
 * B16802118, Parque Tecnológico de Gijón, Asturias, Spain).
 *
 * Positioning: Informational wellness & preventive longevity support (18+ only;
 * not a medical diagnosis; smart ring is a wellness device, not a medical device).
 * Compliance: GDPR / LOPDGDD (pseudonymized sample processing).
 */

export const ETERNA_LEGAL_ENTITY = Object.freeze({
  brand: 'Eterna Diagnostics',
  legalName: 'Startquake, S.L.',
  taxId: 'B16802118',
  city: 'Gijón, Asturias, Spain',
  email: 'info@eternadx.com',
  website: 'https://www.eternadx.com',
  labPartners: ['Eurofins / IBIAN', 'Unilabs Barcelona', 'Laboratorio Dra. Teresa Marín (Valencia)'],
  certifications: ['GDPR / LOPDGDD Pseudonymized', 'ENISA Certified Startup', 'Misiones Científicas 2022'],
  disclaimerEn:
    'Informational and wellness results only (18+). Not a medical diagnosis and does not replace consultation with a licensed healthcare professional. The smart ring is a wellness product, not a medical device.',
  disclaimerEs:
    'Resultados informativos y de bienestar (18+). No constituyen un diagnóstico médico ni sustituyen la consulta con un profesional sanitario. El anillo es un producto de bienestar, no un producto sanitario.',
});

export const ETERNA_AGESCAN_BIOMARKERS = Object.freeze([
  { group: 'Hematology (15)', markers: ['Leukocytes', 'Lymphocytes', 'Monocytes', 'Neutrophils', 'Eosinophils', 'Basophils', 'Erythrocytes', 'Hemoglobin', 'Hematocrit', 'MCV', 'MCH', 'MCHC', 'RDW', 'Platelets', 'MPV'], advanced: false },
  { group: 'Lipid Profile (4 base + 2 Adv)', markers: ['Triglycerides', 'Total Cholesterol', 'HDL Cholesterol', 'LDL Cholesterol'], advancedMarkers: ['Apolipoprotein B (ApoB)', 'Lipoprotein(a) [Lp(a)]'] },
  { group: 'Metabolism (2 base + 3 Adv)', markers: ['Fasting Glucose', 'hs-CRP'], advancedMarkers: ['HbA1c', 'Insulin', 'Plasma Homocysteine'] },
  { group: 'Hepatic & Renal (6 base + 2 Adv)', markers: ['GGT', 'AST', 'ALT', 'Creatinine', 'Alkaline Phosphatase', 'Albumin'], advancedMarkers: ['Cystatin C', 'Creatine Kinase (CK)'] },
  { group: 'Minerals (4 base + 1 Adv)', markers: ['Sodium', 'Potassium', 'Calcium', 'Uric Acid'], advancedMarkers: ['Magnesium'] },
  { group: 'Vitamins & Iron (4 base + 1 Adv)', markers: ['Serum Iron', 'Transferrin Saturation', 'Ferritin', 'Transferrin'], advancedMarkers: ['25-OH Vitamin D'] },
  { group: 'Hormones (4 Adv)', markers: [], advancedMarkers: ['Total Testosterone', 'Free Testosterone', 'SHBG', '17-beta-Estradiol'] },
]);

export const ETERNA_CATALOG = Object.freeze([
  {
    slug: 'eterna-gen-age-dna-test',
    canonicalName: 'ETERNA® GEN age — Saliva DNA Test',
    shortName: 'GEN age DNA',
    aliases: ['progen', 'eterna-progen', 'genetics-360', 'eterna-dna', 'test-genetico'],
    category: 'genomics',
    categoryLabelEn: 'Genomics (DNA)',
    categoryLabelEs: 'Genómica (ADN)',
    sampleTypeEn: 'At-home Saliva Tube (Non-invasive)',
    sampleTypeEs: 'Tubo de saliva en casa (no invasivo)',
    turnaroundEn: 'Up to 3 months from purchase (once in a lifetime)',
    turnaroundEs: 'Máx. 3 meses desde la compra (una vez en la vida)',
    markerCount: '~700,000 DNA variants + raw .TXT download',
    labPartner: 'Eurofins / IBIAN (Pseudonymized ID)',
    summaryEn:
      'One-time saliva genotyping test analyzing nearly 700,000 genetic variants across nutrition, sport, longevity, and social traits, with lifetime updating app insights and raw .TXT export.',
    summaryEs:
      'Test de genotipado en saliva (una sola vez en la vida) que analiza casi 700.000 variantes genéticas en nutrición, deporte, longevidad y perfil social, con informe vivo en la app y descarga .TXT.',
    featuredMarkers: [
      { name: 'CYP1A2 (rs762551)', domain: 'Nutrition', note: 'Caffeine metabolism' },
      { name: 'FADS1 (rs174546)', domain: 'Nutrition', note: 'Plant Omega-3 conversion' },
      { name: 'ACTN3 (R577X)', domain: 'Sport', note: 'Muscle fiber composition' },
      { name: 'COL5A1 (BstUI RFLP)', domain: 'Sport', note: 'Tendon elasticity' },
      { name: 'FOXO3 (rs2802292)', domain: 'Longevity', note: 'Healthy aging pathway' },
      { name: 'CETP (rs708272)', domain: 'Longevity', note: 'Lipid metabolism' },
      { name: 'COMT (Val158Met)', domain: 'Social', note: 'Stress resilience profile' },
      { name: 'OXTR (rs53576)', domain: 'Social', note: 'Social connection & empathy' },
    ],
    stepsEn: [
      'Receive saliva kit at home and collect sample (no food/drink 30 min prior).',
      'Return via prepaid courier with anonymous pseudonymized barcode.',
      'Access interactive results in ETERNA app and download your raw .TXT file.',
    ],
    stepsEs: [
      'Recibe el kit en casa y toma la muestra de saliva (30 min sin comer ni beber).',
      'Envío prepagado con código anónimo seudonimizado al laboratorio.',
      'Consulta tus resultados interactivos en la app y descarga tu archivo .TXT.',
    ],
  },
  {
    slug: 'eterna-proage-biological-age',
    canonicalName: 'ETERNA® Biological Age (Proteomics · ProAge™)',
    shortName: 'Biological Age (ProAge™)',
    aliases: ['proage', 'eterna-proage', 'eterna-epigenetic-age-test', 'edad-biologica'],
    category: 'proteomics',
    categoryLabelEn: 'Biological Age & Proteomics',
    categoryLabelEs: 'Edad Biológica y Proteómica',
    sampleTypeEn: 'Blood Sample (Partner Clinic / Lab)',
    sampleTypeEs: 'Muestra de sangre (clínica / laboratorio colaborador)',
    turnaroundEn: 'Repeat every 6–12 months to track intervention velocity',
    turnaroundEs: 'Repetir cada 6–12 meses para seguir la evolución',
    markerCount: '5 Organ Aging Systems (Proteomic Models)',
    labPartner: 'Eurofins / Partner Clinical Labs',
    summaryEn:
      'Dynamic blood proteomics assessment estimating biological aging rate across 5 physiological systems (cardiovascular, metabolic, inflammatory, immune, and molecular) to measure lifestyle and longevity protocol impact.',
    summaryEs:
      'Análisis dinámico de proteómica sanguínea que estima el ritmo de envejecimiento biológico en 5 sistemas (cardiovascular, metabólico, inflamatorio, inmunitario y molecular).',
    featuredMarkers: [
      { name: 'Cardiovascular Clock', domain: 'Proteomics', note: 'Vascular & cardiac aging rate' },
      { name: 'Metabolic Clock', domain: 'Proteomics', note: 'Glycemic & lipid aging dynamics' },
      { name: 'Inflammatory Clock', domain: 'Proteomics', note: 'Low-grade inflammaging load' },
      { name: 'Immune Clock', domain: 'Proteomics', note: 'Immunosenescence trajectory' },
      { name: 'Molecular Clock', domain: 'Proteomics', note: 'Cellular repair & stress signals' },
    ],
    stepsEn: [
      'Complete blood draw at an authorized partner clinic or laboratory.',
      'Proteomic signals are analyzed with ETERNA organ-aging models.',
      'Compare biological vs. chronological age every 6–12 months in the dashboard.',
    ],
    stepsEs: [
      'Realiza la extracción de sangre en una clínica o laboratorio autorizado.',
      'Las proteínas en sangre se leen con los modelos de edad biológica por órganos.',
      'Compara edad biológica vs. cronológica cada 6–12 meses en el panel.',
    ],
  },
  {
    slug: 'eterna-agescan-blood-panel',
    canonicalName: 'ETERNA® AgeScan — 35 Blood Biomarkers',
    shortName: 'AgeScan (35)',
    aliases: ['agescan', 'agescan-basic'],
    category: 'blood',
    categoryLabelEn: 'Blood Biomarkers',
    categoryLabelEs: 'Analíticas de Sangre',
    sampleTypeEn: 'In-Person Venous Blood Draw (Barcelona / Valencia)',
    sampleTypeEs: 'Extracción sanguínea presencial (Barcelona / Valencia)',
    turnaroundEn: 'Synced directly into ETERNA app upon lab release',
    turnaroundEs: 'Sincronizado en la app al emitirse el informe del laboratorio',
    markerCount: '35 Core Blood Biomarkers',
    labPartner: 'Unilabs Barcelona / Lab Dra. Teresa Marín (Valencia)',
    summaryEn:
      'Foundational preventive blood panel covering hematology (15), lipids (4), metabolism (2), hepatic/renal (6), minerals (4), and iron status (4), processed by certified partner clinical laboratories.',
    summaryEs:
      'Analítica sanguínea preventiva base con 35 biomarcadores (hematología, lípidos, metabolismo, hígado/riñón, minerales y hierro) en laboratorios colaboradores.',
    featuredMarkers: [
      { name: 'Hematology Panel', domain: '15 markers', note: 'CBC, RBC indices & platelets' },
      { name: 'Core Lipid Profile', domain: '4 markers', note: 'TC, HDL, LDL, Triglycerides' },
      { name: 'Hepatic & Renal', domain: '6 markers', note: 'AST, ALT, GGT, Creatinine, Albumin, ALP' },
      { name: 'Iron & Minerals', domain: '8 markers', note: 'Ferritin, Iron, Transferrin, Na/K/Ca/UA' },
    ],
    stepsEn: [
      'Book your fasting blood draw in Barcelona (Unilabs) or Valencia (Lab Dra. Marín).',
      'The partner clinic issues the certified laboratory report.',
      'Biomarkers sync automatically into the ETERNA app alongside wearables & DNA.',
    ],
    stepsEs: [
      'Agenda tu extracción en ayunas en Barcelona (Unilabs) o Valencia (Lab Dra. Marín).',
      'El laboratorio emite el informe oficial.',
      'Los valores se sincronizan en la app junto a tus wearables y genética.',
    ],
  },
  {
    slug: 'eterna-agescan-advanced-panel',
    canonicalName: 'ETERNA® AgeScan Advanced — 48 Blood Biomarkers',
    shortName: 'AgeScan Advanced (48)',
    aliases: ['agescan-advanced', 'agescan-48'],
    category: 'blood',
    categoryLabelEn: 'Blood Biomarkers',
    categoryLabelEs: 'Analíticas de Sangre',
    sampleTypeEn: 'In-Person Venous Blood Draw (Barcelona / Valencia)',
    sampleTypeEs: 'Extracción sanguínea presencial (Barcelona / Valencia)',
    turnaroundEn: 'Synced directly into ETERNA app upon lab release',
    turnaroundEs: 'Sincronizado en la app al emitirse el informe del laboratorio',
    markerCount: '48 Blood Biomarkers (35 base + 13 Advanced)',
    labPartner: 'Unilabs Barcelona / Lab Dra. Teresa Marín (Valencia)',
    summaryEn:
      'Expanded longevity blood panel adding ApoB, Lp(a), HbA1c, insulin, homocysteine, Cystatin C, CK, magnesium, 25-OH Vitamin D, total/free testosterone, SHBG, and 17-beta-estradiol.',
    summaryEs:
      'Analítica avanzada de longevidad que añade ApoB, Lp(a), HbA1c, insulina, homocisteína, cistatina C, CK, magnesio, vitamina D, testosterona total/libre, SHBG y estradiol.',
    featuredMarkers: [
      { name: 'ApoB & Lp(a)', domain: 'Lipids', note: 'Atherogenic particle burden' },
      { name: 'HbA1c, Insulin & Homocysteine', domain: 'Metabolism', note: 'Glycemic & methylation axis' },
      { name: 'Cystatin C & CK', domain: 'Renal / Muscle', note: 'Precision renal & recovery' },
      { name: 'Testosterone, SHBG & E2', domain: 'Hormones', note: 'Endocrine baseline' },
    ],
    stepsEn: [
      'Book your fasting blood draw at Unilabs Barcelona or Lab Dra. Teresa Marín.',
      'Full 48-biomarker report is issued directly by the partner laboratory.',
      'Track longitudinal trends inside the ETERNA app or clinic dashboard.',
    ],
    stepsEs: [
      'Agenda tu extracción en ayunas en Unilabs Barcelona o Lab Dra. Teresa Marín.',
      'El laboratorio emite el informe completo de 48 biomarcadores.',
      'Sigue la evolución histórica en la app o el panel clínico.',
    ],
  },
  {
    slug: 'eterna-gut-microbiota-test',
    canonicalName: 'ETERNA® Gut Microbiota Test (Species-Level)',
    shortName: 'Gut Microbiota',
    aliases: ['microbiota', 'eterna-microbiota', 'gut-microbiome'],
    category: 'microbiota',
    categoryLabelEn: 'Gut Microbiota',
    categoryLabelEs: 'Microbiota Intestinal',
    sampleTypeEn: 'At-home Stool Sample (Anonymous Code)',
    sampleTypeEs: 'Muestra de heces en casa (código anónimo)',
    turnaroundEn: '6–8 weeks after laboratory receipt',
    turnaroundEs: '6–8 semanas tras llegada al laboratorio',
    markerCount: 'Species-by-species bacterial DNA diversity',
    labPartner: 'Partner Sequencing Lab (Anonymous GDPR ID)',
    summaryEn:
      'Sequences gut bacterial DNA species by species to report microbial diversity and relative abundance of key taxa (e.g. Bacteroides, Faecalibacterium, Prevotella, Bifidobacterium, Akkermansia).',
    summaryEs:
      'Secuencia el ADN bacteriano intestinal especie a especie para informar diversidad microbiana y abundancia de bacterias clave (Bacteroides, Faecalibacterium, Prevotella, Bifidobacterium, Akkermansia).',
    featuredMarkers: [
      { name: 'Akkermansia & Bifidobacterium', domain: 'Barrier', note: 'Mucosal & metabolic support' },
      { name: 'Faecalibacterium', domain: 'SCFA', note: 'Butyrate-producing taxon' },
      { name: 'Bacteroides & Prevotella', domain: 'Enterotype', note: 'Dietary fiber fermentation' },
    ],
    stepsEn: [
      'Collect a small stool sample at home using the stabilized kit.',
      'Sample ships with an anonymous code (no personal identifiers sent to lab).',
      'Receive species-level diversity insights in the app within 6–8 weeks.',
    ],
    stepsEs: [
      'Toma la muestra en casa con el kit estabilizado.',
      'Viaja con código anónimo (sin nombre ni datos personales al laboratorio).',
      'Recibe el perfil especie a especie en la app en 6–8 semanas.',
    ],
  },
  {
    slug: 'eterna-whole-exome-b2b',
    canonicalName: 'ETERNA® Whole Exome Sequencing (B2B)',
    shortName: 'Whole Exome (B2B)',
    aliases: ['exoma', 'exoma-completo', 'whole-exome'],
    category: 'genomics',
    categoryLabelEn: 'Genomics (B2B)',
    categoryLabelEs: 'Genómica (B2B)',
    sampleTypeEn: 'Clinical Saliva / Blood (Practitioner-ordered)',
    sampleTypeEs: 'Saliva / sangre clínica (bajo prescripción)',
    turnaroundEn: 'Quoted per clinical program',
    turnaroundEs: 'Según programa clínico',
    markerCount: 'Protein-coding DNA regions (Exome)',
    labPartner: 'Eurofins / Partner Clinical Lab',
    summaryEn:
      'B2B whole exome sequencing covering protein-coding regions of DNA, designed for clinical consultation and specialist interpretation.',
    summaryEs:
      'Secuenciación de exoma completo (regiones codificantes del ADN) orientada a consulta profesional e interpretación especializada.',
    featuredMarkers: [{ name: 'Coding Exome Coverage', domain: 'NGS', note: 'For practitioner consultation' }],
    stepsEn: ['Requested via clinic/hospital partner onboarding.', 'Sequenced at certified partner lab.', 'Delivered inside professional review workflow.'],
    stepsEs: ['Solicitado vía alta de clínica u hospital.', 'Secuenciado en laboratorio colaborador.', 'Disponible en el flujo de revisión profesional.'],
  },
  {
    slug: 'eterna-ring-eternai',
    canonicalName: 'ETERNAi Smart Ring (with Microphone)',
    shortName: 'ETERNAi Ring (Mic)',
    aliases: ['anillo-eterna', 'eternai-ring', 'smart-ring-mic'],
    category: 'wearable',
    categoryLabelEn: 'Wearables & Hardware',
    categoryLabelEs: 'Wearables y Hardware',
    sampleTypeEn: 'Hardware · Sizing Kit Included (Silver/Black/Gold)',
    sampleTypeEs: 'Hardware · Kit de tallas incluido (Plata/Negro/Oro)',
    turnaroundEn: 'Pre-order (max 6 months delivery)',
    turnaroundEs: 'Preventa (entrega máx. 6 meses)',
    markerCount: 'Voice notes + Sleep, HR, SpO2, VO2max & Bio-Age',
    labPartner: 'Startquake, S.L. · 12m Eterna Pro Included',
    summaryEn:
      'Smart ring with integrated button and microphone for instant voice notes in the app, plus continuous sleep stages, resting HR, SpO2, estimated VO2max, and epigenetic-model biological age (IP68, 4+ days battery).',
    summaryEs:
      'Anillo inteligente con botón y micrófono para dictar notas de voz a la app, junto con sueño, pulso en reposo, SpO2, VO2máx estimado y edad biológica (IP68, 4+ días de batería).',
    featuredMarkers: [
      { name: 'Button + Microphone', domain: 'Voice', note: 'One-press audio notes to app' },
      { name: 'Sleep & Recovery', domain: 'Telemetry', note: 'Deep, light, REM, HR & SpO2' },
      { name: 'Activity & VO2max', domain: 'Fitness', note: 'Steps, distance & workout modes' },
    ],
    stepsEn: ['Receive sizing kit and confirm ring size & finish.', 'Pair ring with ETERNA app (iOS / Android).', 'Capture voice notes & 24/7 telemetry with 12m Eterna Pro included.'],
    stepsEs: ['Recibe el kit de tallas y confirma talla y acabado.', 'Empareja el anillo con la app ETERNA (iOS / Android).', 'Registra notas de voz y métricas 24/7 con 12 meses de Eterna Pro.'],
  },
  {
    slug: 'eterna-ring-health',
    canonicalName: 'ETERNA® Health Ring (No Microphone)',
    shortName: 'Health Ring',
    aliases: ['anillo-eterna-salud', 'health-ring'],
    category: 'wearable',
    categoryLabelEn: 'Wearables & Hardware',
    categoryLabelEs: 'Wearables y Hardware',
    sampleTypeEn: 'Hardware · 7 mm / ~5 g (Steel + Resin)',
    sampleTypeEs: 'Hardware · 7 mm / ~5 g (Acero + Resina)',
    turnaroundEn: 'In stock (ships after sizing confirmation)',
    turnaroundEs: 'Disponible ahora (envío tras confirmar talla)',
    markerCount: 'Sleep, Pulse, SpO2 & Steps (~4 days battery)',
    labPartner: 'Startquake, S.L. · 12m Eterna Pro Included',
    summaryEn:
      'Lightweight screen-free wellness ring (no button or microphone) tracking sleep stages, day/night pulse, blood oxygen saturation, and daily steps with ~4-day battery and 12 months Eterna Pro.',
    summaryEs:
      'Anillo de bienestar ligero (sin botón ni micrófono) que mide sueño, pulso día/noche, saturación de oxígeno y pasos diarios, con ~4 días de batería y 12 meses de Eterna Pro.',
    featuredMarkers: [
      { name: 'Sleep Stages', domain: 'Telemetry', note: 'Deep, light, REM & awakenings' },
      { name: 'Day/Night Pulse & SpO2', domain: 'Vitals', note: 'Continuous wellness trends' },
    ],
    stepsEn: ['Confirm ring size with the included sizing kit.', 'Fast dispatch once size is confirmed.', 'Sync daily trends automatically in the ETERNA app.'],
    stepsEs: ['Confirma tu talla con el kit incluido.', 'Envío rápido tras confirmar talla.', 'Sincronización automática diaria en la app ETERNA.'],
  },
  {
    slug: 'eterna-eternai-360-program',
    canonicalName: 'ETERNAi 360 — 1-Year Guided Program',
    shortName: 'ETERNAi 360',
    aliases: ['eternai-completo', 'eterna-360'],
    category: 'bundle',
    categoryLabelEn: 'Guided Programs',
    categoryLabelEs: 'Programas Guiados',
    sampleTypeEn: 'Ring + DNA + 2x Microbiota + 2x AgeScan Adv',
    sampleTypeEs: 'Anillo + ADN + 2x Microbiota + 2x AgeScan Adv',
    turnaroundEn: '12-month guided program (4 quarterly reviews)',
    turnaroundEs: 'Programa anual guiado (4 revisiones trimestrales)',
    markerCount: 'Full Multi-Omics + 4 Habit Reviews',
    labPartner: 'Eurofins / Unilabs / Eterna Team',
    summaryEn:
      'Comprehensive 1-year guided longevity bundle combining ETERNAi Ring, 12m Eterna Pro, GEN age DNA test, two Gut Microbiota tests (start + 1 yr), two AgeScan Advanced blood panels (start + 6m), and 4 quarterly reviews.',
    summaryEs:
      'Programa integral de 1 año que reúne Anillo ETERNAi, 12 meses de Eterna Pro, test genético, 2 tests de microbiota, 2 analíticas AgeScan Advanced y 4 revisiones trimestrales.',
    featuredMarkers: [{ name: 'Full 1-Year Stack', domain: 'Multi-Omics', note: 'DNA + Blood x2 + Microbiota x2 + Ring' }],
    stepsEn: ['Baseline DNA, blood & microbiota assessments.', 'Continuous ring telemetry & quarterly reviews.', 'Re-test blood at 6 months & microbiota at 12 months.'],
    stepsEs: ['Evaluación inicial de ADN, sangre y microbiota.', 'Seguimiento continuo con anillo y revisiones trimestrales.', 'Repetición de sangre a los 6 meses y microbiota al año.'],
  },
  {
    slug: 'eterna-b2b-platform',
    canonicalName: 'ETERNA® Pro & Clinic / Hospital B2B Platform',
    shortName: 'B2B Platform',
    aliases: ['profesionales', 'clinicas', 'hospitales', 'futbol', 'eterna-platform'],
    category: 'platform',
    categoryLabelEn: 'B2B Clinic Platform',
    categoryLabelEs: 'Plataforma Clínica B2B',
    sampleTypeEn: 'Cloud SaaS + White-label Patient App (iOS/Android)',
    sampleTypeEs: 'SaaS en nube + App marca blanca (iOS/Android)',
    turnaroundEn: 'Beta free access until 31 Jan 2027',
    turnaroundEs: 'Beta gratuita hasta el 31 ene 2027',
    markerCount: 'DNA + Blood + Microbiota + 8 Wearable Platforms',
    labPartner: 'Google Cloud · Rook · Anthropic Claude (Pseudonymized)',
    summaryEn:
      'Unified multi-omics dashboard for clinics, nutritionists, hospitals, and sports clubs combining genetics, blood labs, microbiota, and wearables (Garmin, Fitbit, Oura, Polar, Withings, Apple Health, Health Connect, Dexcom beta) with morning alerts and white-label branding.',
    summaryEs:
      'Panel multi-ómico para clínicas, nutricionistas, hospitales y clubes deportivos que cruza genética, analíticas, microbiota y wearables (Garmin, Fitbit, Oura, Polar, Withings, Apple Health, Health Connect, Dexcom beta) con alertas matinales y marca blanca.',
    featuredMarkers: [
      { name: 'Morning Alerts', domain: 'Monitoring', note: 'Out-of-range & missing data flags' },
      { name: 'White-Label App', domain: 'Branding', note: 'Clinic logo, colors & invite code' },
      { name: 'Eternity AI', domain: 'Assistant', note: 'Pseudonymized audio & habit insights' },
    ],
    stepsEn: ['Submit partner onboarding request.', 'Receive organization code & white-label setup.', 'Connect client kits and wearable streams in one dashboard.'],
    stepsEs: ['Envía solicitud de alta profesional.', 'Recibe código de organización y configuración de marca.', 'Conecta kits y wearables en un único panel.'],
  },
]);

export function resolveEternaProduct(slugOrAlias = '') {
  const key = String(slugOrAlias || '').trim().toLowerCase();
  if (!key) return null;
  const exactSlug = ETERNA_CATALOG.find((p) => p.slug === key);
  if (exactSlug) return exactSlug;
  const exactAlias = ETERNA_CATALOG.find((p) => p.aliases.some((a) => key === a));
  if (exactAlias) return exactAlias;
  // Prefer longest matching alias to avoid prefix shadowing (e.g. agescan vs agescan-advanced)
  let best = null;
  let bestLen = 0;
  for (const p of ETERNA_CATALOG) {
    for (const a of p.aliases) {
      if (key.includes(a) && a.length > bestLen) {
        best = p;
        bestLen = a.length;
      }
    }
  }
  return best;
}

export function listEternaCategories(lang = 'en') {
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  return [
    { id: 'all', label: isEs ? 'Todos los productos ETERNA' : 'All ETERNA Products' },
    { id: 'genomics', label: isEs ? 'Genómica (ADN & Exoma)' : 'Genomics (DNA & Exome)' },
    { id: 'proteomics', label: isEs ? 'Edad Biológica (Proteómica)' : 'Biological Age (Proteomics)' },
    { id: 'blood', label: isEs ? 'Analíticas AgeScan (35 / 48)' : 'Blood Panels (AgeScan 35 / 48)' },
    { id: 'microbiota', label: isEs ? 'Microbiota Intestinal' : 'Gut Microbiota' },
    { id: 'wearable', label: isEs ? 'Anillos Inteligentes' : 'Smart Rings' },
    { id: 'bundle', label: isEs ? 'Programas 360' : '360 Programs' },
    { id: 'platform', label: isEs ? 'Plataforma B2B' : 'B2B Platform' },
  ];
}

/**
 * Unified Product Hub tabs (1 single URL: `/eterna?module=...&variant=...`).
 * Groups all 10 normalized catalog items into 7 intuitive, linked modalities.
 */
export const ETERNA_HUB_MODULES = Object.freeze([
  {
    id: 'dna',
    group: 'tests',
    labelEn: 'DNA (GEN age)',
    labelEs: 'ADN (GEN age)',
    defaultSlug: 'eterna-gen-age-dna-test',
    variants: [
      { id: 'gen-age', slug: 'eterna-gen-age-dna-test', labelEn: 'GEN age (~700k)', labelEs: 'GEN age (~700k)' },
      { id: 'exome', slug: 'eterna-whole-exome-b2b', labelEn: 'Whole Exome (B2B)', labelEs: 'Exoma (B2B)' },
    ],
  },
  {
    id: 'proage',
    group: 'tests',
    labelEn: 'Bio Age (ProAge™)',
    labelEs: 'Edad Biol. (ProAge™)',
    defaultSlug: 'eterna-proage-biological-age',
    variants: [],
  },
  {
    id: 'agescan',
    group: 'tests',
    labelEn: 'Blood (AgeScan)',
    labelEs: 'Sangre (AgeScan)',
    defaultSlug: 'eterna-agescan-advanced-panel',
    variants: [
      { id: '35', slug: 'eterna-agescan-blood-panel', labelEn: 'Standard (35)', labelEs: 'Estándar (35)' },
      { id: '48', slug: 'eterna-agescan-advanced-panel', labelEn: 'Advanced (48)', labelEs: 'Avanzado (48)' },
    ],
  },
  {
    id: 'microbiota',
    group: 'tests',
    labelEn: 'Microbiota',
    labelEs: 'Microbiota',
    defaultSlug: 'eterna-gut-microbiota-test',
    variants: [],
  },
  {
    id: 'rings',
    group: 'wearables',
    labelEn: 'Smart Rings',
    labelEs: 'Anillos',
    defaultSlug: 'eterna-ring-eternai',
    variants: [
      { id: 'mic', slug: 'eterna-ring-eternai', labelEn: 'ETERNAi (w/ Mic)', labelEs: 'ETERNAi (c/Mic)' },
      { id: 'health', slug: 'eterna-ring-health', labelEn: 'Health (No Mic)', labelEs: 'Salud (s/Mic)' },
    ],
  },
  {
    id: '360',
    group: 'program',
    labelEn: 'ETERNAi 360',
    labelEs: 'ETERNAi 360',
    defaultSlug: 'eterna-eternai-360-program',
    variants: [],
  },
  {
    id: 'b2b',
    group: 'b2b',
    labelEn: 'B2B Platform',
    labelEs: 'Plataforma B2B',
    defaultSlug: 'eterna-b2b-platform',
    variants: [],
  },
]);

/**
 * Maps any ETERNA product slug or legacy alias to its canonical unified Hub URL.
 */
export function resolveEternaHubTarget(slugOrAlias = '') {
  const entry = resolveEternaProduct(slugOrAlias);
  if (!entry) return null;
  for (const mod of ETERNA_HUB_MODULES) {
    if (Array.isArray(mod.variants) && mod.variants.length > 0) {
      const v = mod.variants.find((item) => item.slug === entry.slug);
      if (v) {
        return {
          module: mod.id,
          variant: v.id,
          slug: entry.slug,
          href: `/eterna?module=${mod.id}&variant=${v.id}`,
        };
      }
    }
    if (mod.defaultSlug === entry.slug) {
      return {
        module: mod.id,
        variant: null,
        slug: entry.slug,
        href: `/eterna?module=${mod.id}`,
      };
    }
  }
  return { module: 'dna', variant: 'gen-age', slug: entry.slug, href: '/eterna?module=dna' };
}
