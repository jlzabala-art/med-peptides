/**
 * eternaB2bDemoData.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Static demo fixtures for the interactive ETERNA® B2B clinic portal preview
 * (zero real patient PII; informational preventive wellness 18+ only).
 */

export const DEMO_PATIENTS = {
  laura: {
    id: 'LM',
    name: 'Laura Méndez',
    metaEn: '41 · Bio age 38',
    metaEs: '41 años · Edad bio 38',
    status: 'optimal',
    score: 84,
    bioAge: '38',
    bioDelta: '-3y',
    archetypeEn: '92% Longevity',
    archetypeEs: '92% Longevidad',
    alertsCount: 0,
    lensNotes: {
      physician: { en: 'Stable markers · Next preventive draw in 6 months.', es: 'Marcadores estables · Próxima analítica preventiva en 6 meses.' },
      coach: { en: 'High recovery (HRV +6 ms) · Ready for progressive strength load.', es: 'Alta recuperación (HRV +6 ms) · Lista para progresión de fuerza.' },
      nutrition: { en: 'Vitamin D +6 vs prior · Keep direct Omega-3 (FADS1/2).', es: 'Vitamina D +6 vs previo · Mantener Omega-3 directo (FADS1/2).' },
    },
    labs: [
      { nameEn: '25-hydroxy vitamin D', nameEs: '25-hidroxi vitamina D', value: '24 ng/mL', delta: '+6', status: 'attention', targetEn: 'Optimal 40–60', targetEs: 'Óptimo 40–60' },
      { nameEn: 'Serum iron', nameEs: 'Hierro sérico', value: '92 µg/dL', delta: '=', status: 'optimal', targetEn: 'Optimal 70–130', targetEs: 'Óptimo 70–130' },
      { nameEn: 'Glycated haemoglobin (HbA1c)', nameEs: 'Hemoglobina glicada (HbA1c)', value: '5.2 %', delta: '-0.1', status: 'optimal', targetEn: 'Optimal < 5.4%', targetEs: 'Óptimo < 5,4%' },
      { nameEn: 'LDL cholesterol', nameEs: 'Colesterol LDL', value: '128 mg/dL', delta: '-9', status: 'attention', targetEn: 'Optimal < 100', targetEs: 'Óptimo < 100' },
    ],
    sleep: { duration: '7h 30m', durDelta: '+22m', hrv: '68 ms', hrvDelta: '+6 ms', eff: '91%', effNoteEn: 'Optimal', effNoteEs: 'Óptimo' },
    activity: { steps: '9,420', z2: '185m', loadEn: 'Balanced', loadEs: 'Equilibrada', bars: [68, 45, 88, 54, 92, 76, 61] },
    glucose: { avg: '96 mg/dL', tir: '92%', cv: '14%', pts: '0,50 28,46 56,52 84,30 112,22 140,42 168,48 196,26 224,38 252,46 280,34 308,42 336,49 360,45' },
  },
  carlos: {
    id: 'CR',
    name: 'Carlos Ruiz',
    metaEn: '52 · Bio age 54',
    metaEs: '52 años · Edad bio 54',
    status: 'attention',
    score: 68,
    bioAge: '54',
    bioDelta: '+2y',
    archetypeEn: '78% Cardio-Metab.',
    archetypeEs: '78% Cardio-Metab.',
    alertsCount: 2,
    lensNotes: {
      physician: { en: 'ApoB & hs-CRP flagged · Review lipids & sleep stress plan.', es: 'ApoB y PCR-us en aviso · Revisar lípidos y plan de sueño/estrés.' },
      coach: { en: 'Low HRV trend (-9 ms) · Prioritize Zone 2 & evening wind-down.', es: 'HRV a la baja (-9 ms) · Priorizar Zona 2 y rutina nocturna.' },
      nutrition: { en: 'High post-dinner glucose spikes · Earlier dinner & fiber pairing.', es: 'Picos de glucosa tras la cena · Adelantar cena y sumar fibra.' },
    },
    labs: [
      { nameEn: 'Apolipoprotein B (ApoB)', nameEs: 'Apolipoproteína B (ApoB)', value: '118 mg/dL', delta: '+11', status: 'attention', targetEn: 'Optimal < 80', targetEs: 'Óptimo < 80' },
      { nameEn: 'High-sensitivity CRP', nameEs: 'PCR ultrasensible', value: '2.4 mg/L', delta: '+0.6', status: 'attention', targetEn: 'Optimal < 1.0', targetEs: 'Óptimo < 1,0' },
      { nameEn: 'Glycated haemoglobin (HbA1c)', nameEs: 'Hemoglobina glicada (HbA1c)', value: '5.7 %', delta: '+0.2', status: 'attention', targetEn: 'Optimal < 5.4%', targetEs: 'Óptimo < 5,4%' },
      { nameEn: '25-hydroxy vitamin D', nameEs: '25-hidroxi vitamina D', value: '42 ng/mL', delta: '+4', status: 'optimal', targetEn: 'Optimal 40–60', targetEs: 'Óptimo 40–60' },
    ],
    sleep: { duration: '6h 12m', durDelta: '-38m', hrv: '41 ms', hrvDelta: '-9 ms', eff: '79%', effNoteEn: 'Monitor', effNoteEs: 'Revisar' },
    activity: { steps: '5,810', z2: '75m', loadEn: 'Low', loadEs: 'Baja', bars: [42, 30, 58, 35, 62, 48, 38] },
    glucose: { avg: '108 mg/dL', tir: '79%', cv: '23%', pts: '0,44 28,40 56,48 84,18 112,12 140,36 168,46 196,14 224,28 252,40 280,16 308,32 336,44 360,39' },
  },
};

export const SAMPLE_CLIENTS = [
  { id: 'LM', key: 'laura', name: 'Laura Méndez', metaEn: '41 · Bio age 38', metaEs: '41 años · Edad bio 38', status: 'optimal', noteEn: 'Sleep +8% · Vitamin D ↑', noteEs: 'Sueño +8% · Vitamina D ↑' },
  { id: 'CR', key: 'carlos', name: 'Carlos Ruiz', metaEn: '52 · Bio age 54', metaEs: '52 años · Edad bio 54', status: 'attention', noteEn: 'ApoB flagged · Review labs', noteEs: 'ApoB en aviso · Revisar analítica' },
  { id: 'AG', key: null, name: 'Ana García', metaEn: '36 · Bio age 34', metaEs: '36 años · Edad bio 34', status: 'optimal', noteEn: 'CGM 94% time-in-range', noteEs: 'CGM 94% tiempo en rango' },
  { id: 'DT', key: null, name: 'David Torres', metaEn: '47 · Bio age 48', metaEs: '47 años · Edad bio 48', status: 'info', noteEn: 'New gut report ready', noteEs: 'Nuevo informe microbiota listo' },
];

export const SAMPLE_GENETICS = [
  { gene: 'FADS1/2', topicEn: 'Plant Omega-3 conversion', topicEs: 'Conversión Omega-3 vegetal', badgeEn: 'Low efficiency', badgeEs: 'Baja eficiencia', status: 'attention' },
  { gene: 'ACTN3', topicEn: 'Muscle fiber profile', topicEs: 'Perfil fibra muscular', badgeEn: 'Balanced power', badgeEs: 'Fuerza equilibrada', status: 'optimal' },
  { gene: 'CYP1A2', topicEn: 'Caffeine metabolism', topicEs: 'Metabolismo cafeína', badgeEn: 'Slow metabolizer', badgeEs: 'Metabolizador lento', status: 'attention' },
  { gene: 'APOE', topicEn: 'Lipid & wellness response', topicEs: 'Respuesta lipídica bienestar', badgeEn: 'Standard guidance', badgeEs: 'Pauta estándar', status: 'info' },
];

export const SAMPLE_PLANS = [
  { titleEn: 'Direct Omega-3 supplementation (FADS1/2 link)', titleEs: 'Suplementación Omega-3 directo (vínculo FADS1/2)', catEn: 'NUTRITION', catEs: 'NUTRICIÓN', done: true },
  { titleEn: 'Dinner before 21:00', titleEs: 'Cenar antes de las 21:00', catEn: 'NUTRITION', catEs: 'NUTRICIÓN', done: true },
  { titleEn: 'Morning daylight right after waking', titleEs: 'Luz natural nada más levantarte', catEn: 'SLEEP', catEs: 'SUEÑO', done: true },
  { titleEn: 'Strength training three days a week', titleEs: 'Fuerza tres días por semana', catEn: 'EXERCISE', catEs: 'EJERCICIO', done: false },
];

export const STEP_HINTS = {
  clients: {
    en: 'Click Laura or Carlos to see how the dashboard flags priority alerts automatically.',
    es: 'Pulsa en Laura o Carlos para ver cómo el panel prioriza alertas automáticamente.',
  },
  genetics: {
    en: 'One-time DNA baseline linked directly to personalized nutrition & supplement plans.',
    es: 'Base genética permanente vinculada directamente a pautas de nutrición y suplementación.',
  },
  labs: {
    en: 'Compares each marker against optimal wellness targets and the previous blood draw.',
    es: 'Compara cada valor frente al rango óptimo y su variación respecto al control previo.',
  },
  sleep: {
    en: 'Nightly stages and HRV synced automatically from Oura, Apple Health, Garmin or Ring.',
    es: 'Fases nocturnas y HRV sincronizados automáticamente desde Oura, Apple, Garmin o Anillo.',
  },
  activity: {
    en: 'Weekly movement consistency, Zone 2 minutes and training load at a glance.',
    es: 'Constancia semanal, minutos en Zona 2 y carga de entrenamiento de un vistazo.',
  },
  glucose: {
    en: 'Continuous glucose trends, time-in-range and post-meal peaks in one view.',
    es: 'Tendencias de glucosa continua, tiempo en rango y picos posprandiales en una vista.',
  },
  plans: {
    en: 'One click pushes these structured habits straight to the patient mobile app.',
    es: 'Un clic envía estas pautas estructuradas directamente a la app del paciente.',
  },
};

export const ROLE_LENSES = [
  { id: 'physician', en: 'Physician', es: 'Médico' },
  { id: 'coach', en: 'Coach', es: 'Coach' },
  { id: 'nutrition', en: 'Nutrition Coach', es: 'Coach Nutricional' },
];
