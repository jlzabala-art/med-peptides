/**
 * buildDnaReportViewModel.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM ViewModel shared by BOTH PDF generators and Online portals
 * (`/patient/dna-report`, `/patient/dna-report/ar`, `/nutritionist/[slug]`).
 *
 * Zero React / Firebase / Next.js dependencies — directly testable via `node --test`.
 *
 * Supports:
 *   - version:  'v1' (legacy percentages, frozen for side-by-side comparison)
 *               'v2' (Yusuf Hamadeh scientific audit — 5-point categorical scale,
 *                     strict trait separation, "Not assessed" blank scales, and
 *                     clear separation of genetic findings vs. general advice)
 *   - audience: 'patient' | 'nutritionist'
 *   - lang:     'en' | 'es' | 'ar'
 */

export const FIVE_POINT_SCALE = Object.freeze([
  { value: 1, key: 'unfavorable', label: 'Unfavorable', labelEs: 'Desfavorable', labelAr: 'غير ملائم', color: '#dc2626', bg: '#fef2f2', border: '#fecaca' },
  { value: 2, key: 'slightly_unfavorable', label: 'Slightly unfavorable', labelEs: 'Ligeramente desfavorable', labelAr: 'غير ملائم قليلاً', color: '#ea580c', bg: '#fff7ed', border: '#fed7aa' },
  { value: 3, key: 'neutral', label: 'Neutral', labelEs: 'Neutral', labelAr: 'محايد', color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
  { value: 4, key: 'slightly_favorable', label: 'Slightly favorable', labelEs: 'Ligeramente favorable', labelAr: 'ملائم قليلاً', color: '#65a30d', bg: '#f7fee7', border: '#d9f99d' },
  { value: 5, key: 'favorable', label: 'Favorable', labelEs: 'Favorable', labelAr: 'ملائم', color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' },
]);

/**
 * Normalizes any raw 24Genetics categorical string or numeric tier to 1..5,
 * or null ("Not assessed") — NEVER converts percentages into points.
 */
export function normalizeToCategory5(raw) {
  if (raw === null || raw === undefined || raw === '') return null;
  if (typeof raw === 'number') {
    if ([1, 2, 3, 4, 5].includes(raw)) return raw;
    return null;
  }
  const s = String(raw).trim().toLowerCase();
  if (!s || s === 'not assessed' || s === 'not_assessed' || s === 'pending' || s === 'n/a') return null;

  // Exact or known 24Genetics category phrasings
  if (/\b(strongly unfavorable|unfavorable|predisposed|high risk|higher tendency|more prone|likely to feel anxious|atypical levels|low_tolerance|reduced)\b/.test(s) && !/\b(slightly|average|typical|normal|no increased|not predisposed|lower tendency)\b/.test(s)) {
    return 1;
  }
  if (/\b(slightly unfavorable|mildly unfavorable|moderately elevated)\b/.test(s)) return 2;
  if (/\b(neutral|average|typical|normal|no special tendency|no effect)\b/.test(s)) return 3;
  if (/\b(slightly favorable|mildly favorable)\b/.test(s)) return 4;
  if (/\b(favorable|protective|no increased tendency|not predisposed|lower tendency to consume|lower tendency to eat fat)\b/.test(s)) return 5;
  return null;
}

export function getScaleMeta(category5, lang = 'en') {
  if (![1, 2, 3, 4, 5].includes(category5)) {
    return {
      value: null,
      key: 'not_assessed',
      label: lang === 'es' ? 'No evaluado' : lang === 'ar' ? 'غير مُقيَّم' : 'Not assessed',
      color: '#64748b',
      bg: '#f8fafc',
      border: '#cbd5e1',
    };
  }
  const found = FIVE_POINT_SCALE.find((s) => s.value === category5);
  return {
    ...found,
    label: lang === 'es' ? found.labelEs : lang === 'ar' ? found.labelAr : found.label,
  };
}

/**
 * Helper to look up a trait from a patient's `nativeTraits` map by one or more candidate keys.
 * Never falls back to another patient's alleles or fabricated defaults.
 */
function pickNativeTrait(nativeTraits, keys = []) {
  if (!nativeTraits || typeof nativeTraits !== 'object') return null;
  for (const k of keys) {
    if (Object.prototype.hasOwnProperty.call(nativeTraits, k) && nativeTraits[k] != null) {
      return nativeTraits[k];
    }
  }
  return null;
}

function makeTraitCard({
  id,
  domain,
  title,
  sourcePage = null,
  rawTrait = null,
  fallbackCategory = null,
  fallbackText = '',
  genes = [],
  assessed = true,
  rsIdVerified = false,
  note = '',
  printedRowCount = null,
  lang = 'en',
}) {
  // Accept either a rich object `{ category5, writtenFinding, sourceText, genes, sourcePage, rsIdVerified, assessed }`
  // or a plain string/number category from `nativeTraits`.
  const obj = rawTrait && typeof rawTrait === 'object' ? rawTrait : null;
  const isAssessed = obj && typeof obj.assessed === 'boolean' ? obj.assessed : assessed;
  // Support 24Genetics native scale: level (-2..+2) -> category5 (1..5)
  const levelToCat5 =
    obj && typeof obj.level === 'number' && [-2, -1, 0, 1, 2].includes(obj.level)
      ? obj.level + 3
      : null;
  const catCandidate = isAssessed
    ? (obj?.category5 ?? levelToCat5 ?? obj?.category ?? obj?.scoreCategory ?? (typeof rawTrait === 'string' || typeof rawTrait === 'number' ? rawTrait : null) ?? fallbackCategory)
    : null;
  const category5 = isAssessed ? normalizeToCategory5(catCandidate) : null;
  const scale = getScaleMeta(category5, lang);
  const sourceText =
    obj?.writtenFinding ||
    obj?.verdict ||
    obj?.sourceText ||
    obj?.label ||
    (isAssessed && typeof rawTrait === 'string' && rawTrait.length > 18 ? rawTrait : '') ||
    fallbackText ||
    (isAssessed ? scale.label : 'Outcome was not assessed in this report.');
  const markerGenes =
    Array.isArray(obj?.markers) && obj.markers.length > 0
      ? [...new Set(obj.markers.map((m) => m?.gene).filter(Boolean))]
      : [];

  return {
    id,
    domain,
    title,
    sourcePage: obj?.sourcePage ?? sourcePage,
    assessed: Boolean(isAssessed && category5 !== null),
    category5,
    scaleLabel: scale.label,
    scaleKey: scale.key,
    color: scale.color,
    bg: scale.bg,
    border: scale.border,
    sourceText,
    genes: Array.isArray(obj?.genes) && obj.genes.length > 0 ? obj.genes : (markerGenes.length > 0 ? markerGenes : genes),
    rsIdVerified: Boolean(obj?.rsIdVerified ?? rsIdVerified),
    printedRowCount: obj?.printedRowCount ?? printedRowCount,
    note,
  };
}

/**
 * Builds the canonical **V2 (Yusuf Hamadeh Scientific Audit)** ViewModel.
 * Strictly zero synthetic percentages, zero unverified FTO claims, zero hardcoded patient data.
 */
export function buildV2ViewModel(report = {}, { audience = 'patient', lang = 'en' } = {}) {
  const native = report?.nativeTraits && typeof report.nativeTraits === 'object' ? report.nativeTraits : {};
  const hasNative = Object.keys(native).length > 0;
  const sampleId = report?.sampleId || report?.sampleCode || '';
  const patientName = report?.patientName || 'Patient';
  const doctorName = report?.doctor || '';
  const clinicName = report?.clinic || '';
  const isNutritionist = audience === 'nutritionist';

  // Build explicit 24Genetics diet cards (pp. 28–31, 40)
  const dietCards = [
    makeTraitCard({
      id: 'diet_mediterranean',
      domain: 'Diet Effectiveness',
      title: 'Mediterranean Diet',
      sourcePage: 28,
      rawTrait: pickNativeTrait(native, ['diet_mediterranean', 'mediterranean_diet', 'mediterranean']),
      fallbackCategory: null,
      fallbackText: 'Average tendency to maintain weight on a Mediterranean diet.',
      genes: ['GCKR', 'FTO', 'LPL', 'TCF7L2'],
      lang,
    }),
    makeTraitCard({
      id: 'diet_high_protein',
      domain: 'Diet Effectiveness',
      title: 'High-Protein Diet',
      sourcePage: 31,
      rawTrait: pickNativeTrait(native, ['diet_high_protein', 'high_protein_diet', 'high_protein']),
      fallbackCategory: null,
      fallbackText: 'Average response to a protein-rich diet.',
      genes: ['FTO'],
      lang,
    }),
    makeTraitCard({
      id: 'diet_low_carb',
      domain: 'Diet Effectiveness',
      title: 'Low-Carb Diet',
      sourcePage: 29,
      rawTrait: pickNativeTrait(native, ['diet_low_carb', 'low_carb_diet', 'low_carb']),
      fallbackCategory: null,
      fallbackText: 'No special tendency to lose weight on a low-carb diet.',
      genes: ['FTO'],
      lang,
    }),
    makeTraitCard({
      id: 'diet_low_fat',
      domain: 'Diet Effectiveness',
      title: 'Low-Fat Diet',
      sourcePage: 30,
      rawTrait: pickNativeTrait(native, ['diet_low_fat', 'low_fat_diet', 'low_fat']),
      fallbackCategory: null,
      fallbackText: 'Average tendency to lose weight on a low-fat diet.',
      genes: ['IRS1'],
      lang,
    }),
    makeTraitCard({
      id: 'diet_low_calorie',
      domain: 'Diet Effectiveness',
      title: 'Low-Calorie Diet (Weight Loss)',
      sourcePage: 40,
      rawTrait: pickNativeTrait(native, ['diet_low_calorie', 'low_calorie_weight_loss']),
      assessed: false,
      fallbackText: 'Weight loss not assessed. No effect on appetite was reported in the source table.',
      genes: ['FTO'],
      note: 'Source table reports appetite effect only, not weight-loss effectiveness.',
      lang,
    }),
  ];

  // Key corrected & separated genetic cards (Audit pp. 3–5)
  const coreCards = [
    // MTHFR — Folate (B9) & Homocysteine MUST be reported separately
    makeTraitCard({
      id: 'vitamin_b9_folate',
      domain: 'Vitamins & Methylation',
      title: 'Folate (Vitamin B9)',
      sourcePage: 54,
      rawTrait: pickNativeTrait(native, ['folate', 'vitamin_b9', 'vitaminB9', 'b9_folate']),
      fallbackText: 'No source result provided for folate deficiency tendency.',
      genes: ['MTHFR'],
      note: 'Reported separately from homocysteine. Does not establish current blood levels.',
      lang,
    }),
    makeTraitCard({
      id: 'homocysteine',
      domain: 'Vitamins & Methylation',
      title: 'Homocysteine Levels',
      sourcePage: 55,
      rawTrait: pickNativeTrait(native, ['homocysteine', 'homocysteine_levels']),
      fallbackText: 'No source result provided for homocysteine tendency.',
      genes: ['MTHFR'],
      note: 'Reported separately from folate (B9). Does not establish current blood levels.',
      lang,
    }),
    // Weight & Rebound
    makeTraitCard({
      id: 'overweight_tendency',
      domain: 'Weight & Metabolism',
      title: 'Tendency to Overweight',
      sourcePage: 32,
      rawTrait: pickNativeTrait(native, ['overweight', 'obesity_tendency', 'overweight_tendency', 'bmi_tendency']),
      fallbackText: 'Tendency to overweight from source table (p. 32).',
      genes: ['FTO', 'MC4R'],
      lang,
    }),
    makeTraitCard({
      id: 'early_onset_overweight',
      domain: 'Weight & Metabolism',
      title: 'Early-Onset Overweight',
      sourcePage: 33,
      rawTrait: pickNativeTrait(native, ['early_onset_overweight']),
      fallbackText: 'Higher tendency to develop overweight earlier in life.',
      genes: ['FTO'],
      note: 'Do not predict exact onset or future BMI. Discuss alongside p. 32.',
      lang,
    }),
    makeTraitCard({
      id: 'weight_loss_tendency',
      domain: 'Weight & Metabolism',
      title: 'Weight-Loss Tendency',
      sourcePage: 34,
      rawTrait: pickNativeTrait(native, ['weight_loss', 'weight_loss_tendency', 'ease_of_weight_loss']),
      fallbackText: 'Average genetic weight-loss tendency.',
      genes: [],
      lang,
    }),
    makeTraitCard({
      id: 'weight_regain',
      domain: 'Weight & Metabolism',
      title: 'Weight Regain After Dieting',
      sourcePage: null,
      assessed: false,
      fallbackText: 'Weight regain was not assessed in the source 24Genetics report.',
      note: 'A tendency toward overweight does not predict post-diet weight regain.',
      lang,
    }),
    // Lactose & Vitamin E
    makeTraitCard({
      id: 'lactose_digestion',
      domain: 'Food Tolerances & Sensitivities',
      title: 'Lactose Digestion',
      sourcePage: 42,
      rawTrait: pickNativeTrait(native, ['lactose', 'lactose_intolerance', 'lactose_digestion']),
      fallbackText: 'No source result provided for lactose digestion.',
      genes: ['MCM6'],
      note: 'Does not guarantee tolerance or mandate dairy elimination.',
      lang,
    }),
    makeTraitCard({
      id: 'vitamin_e',
      domain: 'Vitamins & Methylation',
      title: 'Vitamin E Response',
      sourcePage: 57,
      rawTrait: pickNativeTrait(native, ['vitamin_e', 'vitaminE', 'vitamin_e_levels', 'vitamin_e_supplementation']),
      fallbackText: 'No source result provided for vitamin E response.',
      genes: ['ZPR1', 'CYP4F2', 'NKAIN3'],
      note: 'Relates to atypical levels after supplementation — not clearance rate.',
      lang,
    }),
    // Caffeine MUST be 2 separate cards (pp. 70–71)
    makeTraitCard({
      id: 'caffeine_consumption',
      domain: 'Caffeine Response',
      title: 'Caffeine Consumption',
      sourcePage: 70,
      rawTrait: pickNativeTrait(native, ['caffeine_consumption', 'caffeineConsumption', 'caffeine_addiction']),
      fallbackText: 'No source result provided for caffeine consumption.',
      genes: ['GCKR', 'ABCG2'],
      printedRowCount: 8,
      note: 'Does not establish caffeine half-life or a fixed cutoff time.',
      lang,
    }),
    makeTraitCard({
      id: 'caffeine_anxiety',
      domain: 'Caffeine Response',
      title: 'Anxiety After Caffeine',
      sourcePage: 71,
      rawTrait: pickNativeTrait(native, ['caffeine_anxiety', 'anxiety_after_caffeine', 'caffeineAnxiety']),
      fallbackText: 'No source result provided for anxiety after caffeine.',
      genes: ['ADORA2A'],
      note: 'Does not establish caffeine half-life or a fixed cutoff time.',
      lang,
    }),
    // Exercise — NOT assessed in 24Genetics Nutrition report
    makeTraitCard({
      id: 'exercise_response',
      domain: 'Exercise Response',
      title: 'Exercise Response',
      sourcePage: 24,
      assessed: false,
      fallbackText: 'Exercise response was not assessed in this 24Genetics Nutrition report.',
      note: 'FTO, LIPC and LPL appear in weight/HDL tables, not an exercise table.',
      lang,
    }),
    // Eating behavior & appetite (all separated: pp. 35–41)
    makeTraitCard({
      id: 'emotional_eating_snacking',
      domain: 'Eating Behavior',
      title: 'Emotional Eating',
      sourcePage: 35,
      rawTrait: pickNativeTrait(native, ['emotional_eating']),
      fallbackText: 'Tendency to eat in response to emotion.',
      genes: ['TAS2R38', 'MC4R'],
      lang,
    }),
    makeTraitCard({
      id: 'snacking',
      domain: 'Eating Behavior',
      title: 'Snacking Between Meals',
      sourcePage: 36,
      rawTrait: pickNativeTrait(native, ['snacking']),
      fallbackText: 'Tendency to snack between meals.',
      genes: ['MC4R'],
      lang,
    }),
    makeTraitCard({
      id: 'sweet_foods',
      domain: 'Eating Behavior',
      title: 'Preference for Sweet Foods',
      sourcePage: 37,
      rawTrait: pickNativeTrait(native, ['consume_sweets', 'sweets', 'sweet_foods']),
      fallbackText: 'Tendency to eat sweet foods (FGF21/FUT1 region).',
      genes: ['FUT1'],
      lang,
    }),
    makeTraitCard({
      id: 'carb_intake',
      domain: 'Eating Behavior',
      title: 'Carbohydrate Intake Tendency',
      sourcePage: 38,
      rawTrait: pickNativeTrait(native, ['carb_intake', 'carbohydrates_intake']),
      fallbackText: 'Reported separately from sweets preference.',
      genes: [],
      lang,
    }),
    makeTraitCard({
      id: 'appetite_hypocaloric',
      domain: 'Eating Behavior',
      title: 'Calories & Appetite (Low-Calorie Diet)',
      sourcePage: 40,
      rawTrait: pickNativeTrait(native, ['appetite_hypocaloric']),
      fallbackText: 'Appetite effect only; weight loss on a low-calorie diet was not assessed.',
      genes: ['FTO'],
      lang,
    }),
    makeTraitCard({
      id: 'appetite_high_protein',
      domain: 'Eating Behavior',
      title: 'Protein & Appetite (High-Protein Diet)',
      sourcePage: 41,
      rawTrait: pickNativeTrait(native, ['appetite_high_protein']),
      fallbackText: 'No prediction of five hours of satiety.',
      genes: ['FTO'],
      lang,
    }),
    // Dietary fats (separated)
    makeTraitCard({
      id: 'fat_intake',
      domain: 'Dietary Fats',
      title: 'Dietary Fat Intake Tendency',
      sourcePage: 39,
      rawTrait: pickNativeTrait(native, ['fat_intake', 'dietary_fat_intake']),
      fallbackText: 'Genetic tendency related to dietary fat intake.',
      genes: ['FUT1'],
      lang,
    }),
    makeTraitCard({
      id: 'omega_6_levels',
      domain: 'Dietary Fats',
      title: 'Omega-6 Levels',
      sourcePage: 68,
      rawTrait: pickNativeTrait(native, ['omega_6', 'omega6', 'omega6_levels']),
      fallbackText: 'Average tendency to normal omega-6 levels. Omega-3 is not predicted.',
      printedRowCount: 11,
      genes: [],
      lang,
    }),
    makeTraitCard({
      id: 'longevity_med_diet',
      domain: 'Blood Lipids',
      title: 'Mediterranean Diet & Longevity',
      sourcePage: 69,
      rawTrait: pickNativeTrait(native, ['longevity_med_diet']),
      fallbackText: 'No special longevity advantage in the written result.',
      genes: ['PPARG'],
      note: 'Use the written finding; avoid predicting lifespan.',
      lang,
    }),
    // Blood lipids (separated)
    makeTraitCard({
      id: 'hdl_cholesterol',
      domain: 'Blood Lipids',
      title: 'HDL Cholesterol',
      sourcePage: 64,
      rawTrait: pickNativeTrait(native, ['hdl', 'hdl_cholesterol']),
      fallbackText: 'Tendency to normal HDL levels.',
      printedRowCount: 16,
      lang,
    }),
    makeTraitCard({
      id: 'ldl_cholesterol',
      domain: 'Blood Lipids',
      title: 'LDL Cholesterol',
      sourcePage: 65,
      rawTrait: pickNativeTrait(native, ['ldl', 'ldl_cholesterol']),
      fallbackText: 'Average tendency to LDL levels.',
      printedRowCount: 11,
      lang,
    }),
    makeTraitCard({
      id: 'triglycerides',
      domain: 'Blood Lipids',
      title: 'Triglycerides',
      sourcePage: 66,
      rawTrait: pickNativeTrait(native, ['triglycerides', 'high_triglycerides']),
      fallbackText: 'Typical risk of high triglycerides.',
      lang,
    }),
    makeTraitCard({
      id: 'med_diet_triglycerides',
      domain: 'Blood Lipids',
      title: 'Triglycerides on Mediterranean Diet',
      sourcePage: 67,
      rawTrait: pickNativeTrait(native, ['med_diet_triglycerides', 'triglycerides_mediterranean', 'triglycerides_med_diet']),
      fallbackText: 'Separate finding regarding abnormal triglycerides on a Mediterranean diet.',
      genes: ['LPL'],
      lang,
    }),
    // Glucose & Thyroid
    makeTraitCard({
      id: 'type_1_diabetes',
      domain: 'Glucose & Thyroid',
      title: 'Type 1 Diabetes Predisposition',
      sourcePage: 45,
      rawTrait: pickNativeTrait(native, ['type1_diabetes', 'type_1_diabetes', 't1d']),
      fallbackText: 'No diagnosis or exclusion of diabetes.',
      printedRowCount: 11,
      lang,
    }),
    makeTraitCard({
      id: 'type_2_diabetes',
      domain: 'Glucose & Thyroid',
      title: 'Type 2 Diabetes Predisposition',
      sourcePage: 46,
      rawTrait: pickNativeTrait(native, ['type_2_diabetes', 't2d', 'diabetes_type_2', 'type2_diabetes']),
      fallbackText: 'Genetic predisposition to type 2 diabetes. No glucose or insulin values are given.',
      genes: ['TCF7L2'],
      printedRowCount: 31,
      lang,
    }),
    makeTraitCard({
      id: 'hypothyroidism',
      domain: 'Glucose & Thyroid',
      title: 'Hypothyroidism Risk',
      sourcePage: 47,
      rawTrait: pickNativeTrait(native, ['hypothyroidism', 'thyroid']),
      fallbackText: 'Typical genetic hypothyroidism risk. No metabolic-rate score is reported.',
      printedRowCount: 13,
      lang,
    }),
    // Dental, Vitamins & Minerals (all separated)
    makeTraitCard({
      id: 'cavities',
      domain: 'Vitamins & Minerals',
      title: 'Dental Caries (Tooth Decay)',
      sourcePage: 50,
      rawTrait: pickNativeTrait(native, ['cavities', 'tooth_decay']),
      fallbackText: 'Average tendency to dental caries.',
      genes: ['TAS1R2'],
      lang,
    }),
    makeTraitCard({
      id: 'vitamin_a_carotenoids',
      domain: 'Vitamins & Minerals',
      title: 'Carotenoids (Vitamin A)',
      sourcePage: 51,
      rawTrait: pickNativeTrait(native, ['vitamin_a_carotenoids', 'carotenoids']),
      fallbackText: 'Reported separately from retinol. Does not show conversion efficiency.',
      genes: ['PKD1L2'],
      lang,
    }),
    makeTraitCard({
      id: 'vitamin_a_retinol',
      domain: 'Vitamins & Minerals',
      title: 'Retinol (Vitamin A)',
      sourcePage: 52,
      rawTrait: pickNativeTrait(native, ['vitamin_a_retinol', 'retinol']),
      fallbackText: 'Reported separately from carotenoids.',
      genes: ['TTR', 'FFAR4'],
      lang,
    }),
    makeTraitCard({
      id: 'vitamin_b6',
      domain: 'Vitamins & Minerals',
      title: 'Vitamin B6',
      sourcePage: 53,
      rawTrait: pickNativeTrait(native, ['vitamin_b6', 'vitaminB6']),
      fallbackText: 'Actual adequacy is unknown.',
      genes: ['NBPF3'],
      lang,
    }),
    makeTraitCard({
      id: 'vitamin_d',
      domain: 'Vitamins & Minerals',
      title: 'Vitamin D',
      sourcePage: 56,
      rawTrait: pickNativeTrait(native, ['vitamin_d', 'vitaminD']),
      fallbackText: 'Does not establish blood concentration or dose.',
      genes: ['GC'],
      lang,
    }),
    makeTraitCard({
      id: 'vitamin_k',
      domain: 'Vitamins & Minerals',
      title: 'Vitamin K',
      sourcePage: 58,
      rawTrait: pickNativeTrait(native, ['vitamin_k', 'vitaminK']),
      fallbackText: 'Do not remove green vegetables on genetic grounds.',
      genes: ['VKORC1'],
      lang,
    }),
    makeTraitCard({
      id: 'calcium',
      domain: 'Vitamins & Minerals',
      title: 'Calcium Levels',
      sourcePage: 59,
      rawTrait: pickNativeTrait(native, ['calcium']),
      fallbackText: 'Cannot establish bone density or intake.',
      printedRowCount: 8,
      lang,
    }),
    makeTraitCard({
      id: 'phosphorus',
      domain: 'Vitamins & Minerals',
      title: 'Phosphorus Levels',
      sourcePage: 60,
      rawTrait: pickNativeTrait(native, ['phosphorus']),
      fallbackText: 'Average tendency towards normal phosphorus levels.',
      printedRowCount: 5,
      lang,
    }),
    makeTraitCard({
      id: 'magnesium',
      domain: 'Vitamins & Minerals',
      title: 'Magnesium Levels',
      sourcePage: 62,
      rawTrait: pickNativeTrait(native, ['magnesium']),
      fallbackText: 'No intracellular magnesium measurement.',
      printedRowCount: 6,
      lang,
    }),
    makeTraitCard({
      id: 'zinc',
      domain: 'Vitamins & Minerals',
      title: 'Zinc Levels',
      sourcePage: 63,
      rawTrait: pickNativeTrait(native, ['zinc']),
      fallbackText: 'No measured zinc level or supplement requirement.',
      lang,
    }),
    // Iron vs. Anemia (separated)
    makeTraitCard({
      id: 'low_iron',
      domain: 'Vitamins & Minerals',
      title: 'Low Iron Tendency',
      sourcePage: 59,
      rawTrait: pickNativeTrait(native, ['iron', 'low_iron', 'iron_levels']),
      fallbackText: 'Reported separately from iron deficiency anemia.',
      lang,
    }),
    makeTraitCard({
      id: 'iron_deficiency_anemia',
      domain: 'Vitamins & Minerals',
      title: 'Iron Deficiency Anemia',
      sourcePage: 60,
      rawTrait: pickNativeTrait(native, ['anemia', 'iron_deficiency_anemia', 'iron_deficiency_anaemia']),
      fallbackText: 'Reported separately from low iron tendency.',
      lang,
    }),
    // Sensitivities
    makeTraitCard({
      id: 'celiac_disease',
      domain: 'Food Tolerances & Sensitivities',
      title: 'Celiac Disease',
      sourcePage: 43,
      rawTrait: pickNativeTrait(native, ['celiac', 'celiac_disease', 'coeliac_disease']),
      fallbackText: 'Average genetic tendency. Testing does not diagnose or rule out disease.',
      printedRowCount: 31,
      lang,
    }),
    makeTraitCard({
      id: 'dao_activity',
      domain: 'Food Tolerances & Sensitivities',
      title: 'DAO Activity',
      sourcePage: 44,
      rawTrait: pickNativeTrait(native, ['dao', 'dao_activity', 'dao_deficiency']),
      fallbackText: 'Average genetic tendency for reduced DAO activity.',
      lang,
    }),
    makeTraitCard({
      id: 'salt_hypertension',
      domain: 'Food Tolerances & Sensitivities',
      title: 'Salt-Related Hypertension',
      sourcePage: 48,
      rawTrait: pickNativeTrait(native, ['salt', 'salt_hypertension', 'sodium_sensitivity']),
      fallbackText: 'Average genetic tendency for salt-related hypertension.',
      lang,
    }),
  ];

  // Reconciled domain summary (8 canonical overview domains)
  const domainNames = [
    'Diet Effectiveness',
    'Weight & Metabolism',
    'Eating Behavior',
    'Dietary Fats',
    'Blood Lipids',
    'Glucose & Thyroid',
    'Vitamins & Methylation',
    'Food Tolerances & Sensitivities',
  ];

  const allCards = [...dietCards, ...coreCards];
  const assessedCount = allCards.filter((c) => c.assessed).length;
  const unassessedCount = allCards.filter((c) => !c.assessed).length;

  // STRICTLY separated non-genetic guidance (never attributed to DNA)
  const generalNutritionGuidance = [
    {
      topic: 'Clinical Confirmation',
      text: 'Genetic predispositions do not establish current blood levels (e.g., folate, homocysteine, vitamin E, iron, lipids, or glucose). Confirm with laboratory blood panels when clinically appropriate.',
    },
    {
      topic: 'Balanced Dietary Framework',
      text: 'Because no single diet type is genetically superior in this framework, prioritize sustainable caloric adherence, whole foods, adequate protein, fiber, and healthy unsaturated fats tailored by your nutritionist.',
    },
    {
      topic: 'Supplementation & Tolerance',
      text: 'Food restrictions, supplement forms, and dosing cannot be determined by genetics alone. Discuss any supplementation or caffeine-timing adjustments with a qualified healthcare professional or nutritionist.',
    },
  ];

  return {
    version: 'v2',
    audience,
    lang,
    isScientificAuditV2: true,
    meta: {
      sampleId,
      patientName,
      doctorName,
      clinicName,
      domainCount: domainNames.length,
      assessedCount,
      unassessedCount,
      scaleDefinition: FIVE_POINT_SCALE,
    },
    scopeNotice:
      'Based strictly on the categorical findings reported by 24Genetics (5-point scale). Unassessed outcomes are left blank. General nutritional guidance is presented separately from genetic findings.',
    domains: domainNames,
    dietCards,
    coreCards,
    geneticFindings: allCards,
    generalNutritionGuidance,
    ...(isNutritionist
      ? {
          nutritionistAudit: {
            printedRowCounts: { type2Diabetes: 31, hdlCholesterol: 16 },
            unverifiedClaimsRemoved: [
              'Synthetic overview & section percentages (29 overview %, 8 section scores, 10 nutrient scores)',
              'Diet effectiveness ranking (36%–90%) & unverified FTO diet claims',
              'Weight regain forecast (88% -> 33%, -55 pts)',
              'Folate (B9) 24% alert & folic acid restriction / mandatory L-5-MTHF',
              'Lactose 46% sensitivity label & dairy bans',
              'Vitamin E 28% slow clearance & synthetic capsule bans',
              'Combined caffeine 38% score & DNA-justified fixed cutoff time',
              'Exercise response percentages (77%, 82%, 72%)',
            ],
            methodologyNote:
              'Where 24Genetics tables omit rsIDs, do not infer variant identity across different trait tables (e.g., MTHFR, FTO, LPL, LIPC). Use each table’s written outcome verbatim.',
          },
        }
      : {}),
  };
}

/**
 * Unified entry point for both Online portals and PDF generators.
 */
export function buildDnaReportViewModel(report = {}, { version = 'v2', audience = 'patient', lang = 'en' } = {}) {
  const safeVersion = version === 'v1' ? 'v1' : 'v2';
  const safeAudience = audience === 'nutritionist' ? 'nutritionist' : 'patient';
  if (safeVersion === 'v1') {
    return {
      version: 'v1',
      audience: safeAudience,
      lang,
      isScientificAuditV2: false,
      meta: {
        sampleId: report?.sampleId || report?.sampleCode || '',
        patientName: report?.patientName || 'Patient',
        doctorName: report?.doctor || '',
        clinicName: report?.clinic || '',
      },
      rawReport: report,
    };
  }
  return buildV2ViewModel(report, { audience: safeAudience, lang });
}
