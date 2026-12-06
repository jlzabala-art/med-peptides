/**
 * dietReboundEngine24g.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM module (zero React / Firebase / Next dependencies).
 * Models personalized dietary strategy effectiveness (Mediterranean, High-Protein,
 * Low-Carbohydrate, Low-Calorie, Low-Fat) and Weight Rebound Risk (0–100%)
 * 100% exclusively from 24Genomics / 24Genetics Nutrition 2.0 markers,
 * with automatic optional enhancement from Illumina GSA-24 RAW SNPs.
 *
 * Full trilingual support: English (en), Spanish (es), Arabic (ar).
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
  FTO: { rsId: 'rs9939609', fallback: 'AT' },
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
      tierLabelEs: 'Alta Eficacia',
      tierLabelAr: 'فعالية وراثية عالية',
      color: '#16a34a',
      bg: '#f0fdf4',
      border: '#bbf7d0',
    };
  }
  if (scorePercent >= 50) {
    return {
      tier: 'medium_positive',
      tierLabel: 'Moderate-High',
      tierLabelEs: 'Eficacia Media-Alta',
      tierLabelAr: 'فعالية متوسطة إلى عالية',
      color: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
    };
  }
  if (scorePercent >= 35) {
    return {
      tier: 'medium_negative',
      tierLabel: 'Low-Moderate',
      tierLabelEs: 'Eficacia Baja-Media',
      tierLabelAr: 'فعالية منخفضة إلى متوسطة',
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
    };
  }
  return {
    tier: 'negative',
    tierLabel: 'Not Recommended',
    tierLabelEs: 'No Recomendada',
    tierLabelAr: 'غير موصى بها وراثياً',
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
      tierLabelEs: 'Riesgo Alto de Rebote',
      tierLabelAr: 'خطر مرتفع لاستعادة الوزن',
      color: '#dc2626',
      bg: '#fef2f2',
      border: '#fecaca',
    };
  }
  if (riskPercent >= 55) {
    return {
      tier: 'medium_high',
      tierLabel: 'Elevated Rebound Risk',
      tierLabelEs: 'Riesgo Elevado de Rebote',
      tierLabelAr: 'خطر متزايد لاستعادة الوزن',
      color: '#d97706',
      bg: '#fffbeb',
      border: '#fde68a',
    };
  }
  if (riskPercent >= 35) {
    return {
      tier: 'medium_low',
      tierLabel: 'Moderate Rebound Risk',
      tierLabelEs: 'Riesgo Moderado de Rebote',
      tierLabelAr: 'خطر متوسط لاستعادة الوزن',
      color: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
    };
  }
  return {
    tier: 'low',
    tierLabel: 'Low Rebound Risk',
    tierLabelEs: 'Riesgo Bajo de Rebote',
    tierLabelAr: 'خطر منخفض لاستعادة الوزن',
    color: '#16a34a',
    bg: '#f0fdf4',
    border: '#bbf7d0',
  };
}

export function evaluate24gDietEffectiveness(rawGenotypes = {}, options = {}) {
  const g = normalize24gGenotypes(rawGenotypes);
  const rawSnps = options?.rawGsa24Snps || {};
  const hasRaw = Object.keys(rawSnps).length > 0;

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
    titleEs: 'Dieta Baja en Carbohidratos',
    titleAr: 'حمية منخفضة الكربوهيدرات',
    shortTitle: 'Low-Carb',
    shortTitleEs: 'Baja en Carbos',
    shortTitleAr: 'منخفضة الكربوهيدرات',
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
    patientSummaryEs: lowCarbScore >= 70
      ? 'Alto beneficio glucémico: reducir almidones refinados y azúcares rápidos mejora la sensibilidad a la insulina y la pérdida de grasa.'
      : lowCarbScore >= 50
      ? 'Buena respuesta metabólica al sustituir azúcares refinados por verduras ricas en fibra y porciones controladas de grano integral.'
      : 'Eliminar carbohidratos de forma estricta ofrece resultados modestos frente a moderar las grasas saturadas.',
    patientSummaryAr: lowCarbScore >= 70
      ? 'استجابة سكرية قوية: تقليل النشويات المكررة والسكريات السريعة يحسن حساسية الإنسولين وحرق الدهون.'
      : lowCarbScore >= 50
      ? 'استجابة أيضية جيدة عند استبدال السكريات المكررة بالخضروات الغنية بالألياف والحبوب الكاملة المعتدلة.'
      : 'التقليل الصارم للكربوهيدرات يعطي نتائج محدودة مقارنة بتنظيم الدهون المشبعة.',
    clinicalRationale: `Driven by IRS1 (${g.IRS1}), FTO (${g.FTO}), GCKR (${g.GCKR}), and TCF7L2 (${g.TCF7L2}): assesses postprandial insulin clearance and hepatic triglyceride suppression on reduced glycemic load.`,
    clinicalRationaleEs: `Basado en IRS1 (${g.IRS1}), FTO (${g.FTO}), GCKR (${g.GCKR}) y TCF7L2 (${g.TCF7L2}): evalúa la respuesta insulínica postprandial y la reducción de triglicéridos hepáticos con menor carga glucémica.`,
  };

  // 2. Low-Fat Diet
  const irs1Fat = g.IRS1 === 'CC' ? 42 : ((g.IRS1 === 'TC' || g.IRS1 === 'CT') ? 18 : 6);
  const ppargFat = (g.PPARG === 'CG' || g.PPARG === 'GC' || g.PPARG === 'GG') ? 22 : 14;
  const lplFat = (g.LPL === 'TC' || g.LPL === 'CG' || g.LPL === 'GC' || g.LPL === 'GG') ? 12 : 6;
  const fut1Fat = g.FUT1 === 'AA' ? -8 : 4;
  const apoa2Bonus = rawSnps.rs5082 ? (rawSnps.rs5082 === 'CC' ? 12 : rawSnps.rs5082 === 'TT' ? -6 : 0) : 0;
  const lowFatScore = clampScore(12 + irs1Fat + ppargFat + lplFat + fut1Fat + apoa2Bonus);

  const lowFat = {
    id: 'lowFat',
    title: 'Low-Fat Diet',
    titleEs: 'Dieta Baja en Grasas',
    titleAr: 'حمية منخفضة الدهون',
    shortTitle: 'Low-Fat',
    shortTitleEs: 'Baja en Grasas',
    shortTitleAr: 'منخفضة الدهون',
    scorePercent: lowFatScore,
    ...resolveDietTier(lowFatScore),
    markers: [
      { gene: 'IRS1', rsId: GENE_META.IRS1.rsId, genotype: g.IRS1, impact: irs1Fat >= 40 ? 'favorable' : 'limited' },
      { gene: 'PPARG', rsId: GENE_META.PPARG.rsId, genotype: g.PPARG, impact: g.PPARG === 'CC' ? 'mufa_preferred' : 'favorable' },
      { gene: 'LPL', rsId: GENE_META.LPL.rsId, genotype: g.LPL, impact: lplFat >= 12 ? 'favorable' : 'neutral' },
      { gene: 'FUT1', rsId: GENE_META.FUT1.rsId, genotype: g.FUT1, impact: fut1Fat < 0 ? 'unfavorable' : 'neutral' },
      ...(rawSnps.rs5082 ? [{ gene: 'APOA2', rsId: 'rs5082', genotype: rawSnps.rs5082, impact: rawSnps.rs5082 === 'CC' ? 'favorable' : 'neutral' }] : []),
    ],
    patientSummary: lowFatScore >= 70
      ? 'High response to lowering total & saturated fats while keeping clean protein and fibrous vegetables steady.'
      : lowFatScore >= 50
      ? 'Moderate benefit from limiting saturated animal fats while retaining healthy extra-virgin olive oil.'
      : 'Very low effectiveness: removing healthy fats reduces satiety without unlocking faster weight loss for your genotype.',
    patientSummaryEs: lowFatScore >= 70
      ? 'Alta respuesta al reducir grasas totales y saturadas manteniendo proteína limpia y verduras fibrosas.'
      : lowFatScore >= 50
      ? 'Beneficio moderado al limitar grasas saturadas animales manteniendo aceite de oliva virgen extra.'
      : 'Eficacia muy baja: eliminar grasas saludables reduce la saciedad sin acelerar la pérdida de peso en tu genotipo.',
    patientSummaryAr: lowFatScore >= 70
      ? 'استجابة ممتازة لتقليل الدهون الكلية والمشبعة مع الحفاظ على البروتين النقي والخضروات.'
      : lowFatScore >= 50
      ? 'فائدة متوسطة من تقليل الدهون الحيوانية المشبعة مع الإبقاء على زيت الزيتون البكر.'
      : 'فعالية منخفضة: استبعاد الدهون الصحية يقلل الشبع دون تسريع فقدان الوزن لنمطك الجيني.',
    clinicalRationale: `Evaluated via IRS1 (${g.IRS1}), PPARG (${g.PPARG}), LPL (${g.LPL}), and FUT1 (${g.FUT1}): distinguishes responders to total fat restriction from carriers needing MUFA-rich lipids.`,
    clinicalRationaleEs: `Evaluada mediante IRS1 (${g.IRS1}), PPARG (${g.PPARG}), LPL (${g.LPL}) y FUT1 (${g.FUT1}): distingue respondedores a restricción grasa frente a perfiles que requieren MUFAs.`,
  };

  // 3. Low-Calorie (Hypocaloric) Diet
  const ftoCal = (g.FTO === 'TT' || g.FTO === 'CC') ? 28 : ((g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA') ? 14 : 6);
  const mc4rCal = g.MC4R === 'TT' ? 22 : ((g.MC4R === 'TC' || g.MC4R === 'CT') ? 8 : 2);
  const clockCal = (g.CLOCK === 'GG' || g.CLOCK === 'TT') ? 14 : 6;
  const ppargCal = g.PPARG === 'CC' ? 12 : 6;
  const tcfCal = g.TCF7L2 === 'CC' ? 12 : 6;
  const acsl5Adj = rawSnps.rs2419621 ? (rawSnps.rs2419621 === 'TT' ? 10 : rawSnps.rs2419621 === 'CC' ? -8 : 0) : 0;
  const lowCalorieScore = clampScore(10 + ftoCal + mc4rCal + clockCal + ppargCal + tcfCal + acsl5Adj);

  const lowCalorie = {
    id: 'lowCalorie',
    title: 'Low-Calorie (Hypocaloric) Diet',
    titleEs: 'Dieta Hipocalórica (Control Calórico)',
    titleAr: 'تقييد السعرات الحرارية المتوازن',
    shortTitle: 'Low-Calorie',
    shortTitleEs: 'Hipocalórica',
    shortTitleAr: 'منخفضة السعرات',
    scorePercent: lowCalorieScore,
    ...resolveDietTier(lowCalorieScore),
    markers: [
      { gene: 'FTO', rsId: GENE_META.FTO.rsId, genotype: g.FTO, impact: ftoCal >= 20 ? 'favorable' : 'moderate' },
      { gene: 'MC4R', rsId: GENE_META.MC4R.rsId, genotype: g.MC4R, impact: mc4rCal >= 20 ? 'favorable' : 'caution' },
      { gene: 'CLOCK', rsId: GENE_META.CLOCK.rsId, genotype: g.CLOCK, impact: clockCal >= 14 ? 'favorable' : 'moderate' },
      { gene: 'TCF7L2', rsId: GENE_META.TCF7L2.rsId, genotype: g.TCF7L2, impact: 'moderate' },
      ...(rawSnps.rs2419621 ? [{ gene: 'ACSL5', rsId: 'rs2419621', genotype: rawSnps.rs2419621, impact: rawSnps.rs2419621 === 'TT' ? 'favorable' : 'caution' }] : []),
    ],
    patientSummary: lowCalorieScore >= 70
      ? 'Responds reliably to structured portion control with steady daily energy timing.'
      : lowCalorieScore >= 50
      ? 'Works moderately well if deficit is mild (300–400 kcal) and paired with 30–35g protein per meal so hunger signals stay calm.'
      : 'Aggressive calorie cutting backfires rapidly through heightened hunger drive; prioritize protein & fiber density instead.',
    patientSummaryEs: lowCalorieScore >= 70
      ? 'Responde bien al control estructurado de porciones con horarios de comida regulares.'
      : lowCalorieScore >= 50
      ? 'Funciona de forma moderada con un déficit suave (300–400 kcal) y 30–35 g de proteína por comida para calmar el hambre.'
      : 'Recortes calóricos agresivos disparan el hambre compensatoria; prioriza densidad proteica y fibra.',
    patientSummaryAr: lowCalorieScore >= 70
      ? 'استجابة موثوقة للتحكم المنظم بالحصص مع توقيت وجبات ثابت يومياً.'
      : lowCalorieScore >= 50
      ? 'تعمل بشكل متوسط عند عجز خفيف (300-400 سعرة) مع 30-35 غ بروتين في كل وجبة لتهدئة الجوع.'
      : 'تقليل السعرات القاسي يرفع إشارات الجوع بسرعة؛ ركّز على كثافة البروتين والألياف.',
    clinicalRationale: `Based on FTO (${g.FTO}), MC4R (${g.MC4R}), CLOCK (${g.CLOCK}), and PPARG (${g.PPARG}): severe hypocaloric deficits trigger compensatory appetite signaling when satiety variants are active.`,
    clinicalRationaleEs: `Basado en FTO (${g.FTO}), MC4R (${g.MC4R}), CLOCK (${g.CLOCK}) y PPARG (${g.PPARG}): déficits calóricos severos activan señales compensatorias de apetito en portadores de variantes de saciedad.`,
  };

  // 4. Mediterranean · Protein & MUFA Diet (24Genomics anchor track)
  const ppargMed = g.PPARG === 'CC' ? 24 : 12;
  const ftoMed = (g.FTO === 'AA' || g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA') ? 20 : 14;
  const gckrMed = g.GCKR === 'TT' ? 14 : ((g.GCKR === 'CT' || g.GCKR === 'TC') ? 10 : 8);
  const lplMed = (g.LPL === 'TC' || g.LPL === 'CG' || g.LPL === 'GC' || g.LPL === 'GG') ? 12 : 8;
  const tcfMed = (g.TCF7L2 === 'CT' || g.TCF7L2 === 'TC' || g.TCF7L2 === 'TT') ? 12 : 10;
  const mediterraneanScore = clampScore(10 + ppargMed + ftoMed + gckrMed + lplMed + tcfMed);

  const mediterranean = {
    id: 'mediterranean',
    title: 'Mediterranean · Protein & MUFA',
    titleEs: 'Mediterránea · Proteína y AOVE',
    titleAr: 'الحمية المتوسطية (بروتين وزيت زيتون)',
    shortTitle: 'Mediterranean',
    shortTitleEs: 'Mediterránea',
    shortTitleAr: 'المتوسطية',
    scorePercent: mediterraneanScore,
    ...resolveDietTier(mediterraneanScore),
    markers: [
      { gene: 'PPARG', rsId: GENE_META.PPARG.rsId, genotype: g.PPARG, impact: g.PPARG === 'CC' ? 'favorable' : 'moderate' },
      { gene: 'FTO', rsId: GENE_META.FTO.rsId, genotype: g.FTO, impact: 'favorable' },
      { gene: 'GCKR', rsId: GENE_META.GCKR.rsId, genotype: g.GCKR, impact: gckrMed >= 14 ? 'favorable' : 'moderate' },
      { gene: 'LPL', rsId: GENE_META.LPL.rsId, genotype: g.LPL, impact: lplMed >= 12 ? 'favorable' : 'moderate' },
    ],
    patientSummary: 'Your strongest sustainable blueprint: high-satiety wild protein + cold-pressed EVOO (MUFA) + leafy polyphenols.',
    patientSummaryEs: 'Tu patrón más sostenible: proteína de alta saciedad + aceite de oliva virgen extra (MUFA) + polifenoles de hoja verde.',
    patientSummaryAr: 'أقوى خطة مستدامة لجيناتك: بروتين عالي الإشباع + زيت زيتون بكر ممتاز + خضروات غنية بالبوليفينولات.',
    clinicalRationale: `Synthesizes PPARG (${g.PPARG}) MUFA sensitivity, FTO (${g.FTO}) protein leverage, GCKR (${g.GCKR}), and LPL (${g.LPL}) lipid-clearing efficiency.`,
    clinicalRationaleEs: `Integra sensibilidad MUFA de PPARG (${g.PPARG}), palanca proteica de FTO (${g.FTO}), GCKR (${g.GCKR}) y aclaramiento lipídico LPL (${g.LPL}).`,
  };

  // 5. High-Protein Diet (24Genomics Native Nutrition 2.0 Strategy)
  const ftoProt = g.FTO === 'AA' ? 28 : ((g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA') ? 22 : 12);
  const mc4rProt = (g.MC4R === 'CC' || g.MC4R === 'TC' || g.MC4R === 'CT') ? 20 : 10;
  const irs1Prot = (g.IRS1 === 'TT' || g.IRS1 === 'TC' || g.IRS1 === 'CT') ? 14 : 8;
  const fut1Prot = g.FUT1 === 'AA' ? 10 : 6;
  const highProteinScore = clampScore(12 + ftoProt + mc4rProt + irs1Prot + fut1Prot);

  const highProtein = {
    id: 'highProtein',
    title: 'High-Protein Satiety Diet',
    titleEs: 'Dieta Alta en Proteína y Saciedad',
    titleAr: 'حمية غنية بالبروتين لدعم الشبع',
    shortTitle: 'High-Protein',
    shortTitleEs: 'Alta Proteína',
    shortTitleAr: 'عالية البروتين',
    scorePercent: highProteinScore,
    ...resolveDietTier(highProteinScore),
    markers: [
      { gene: 'FTO', rsId: GENE_META.FTO.rsId, genotype: g.FTO, impact: ftoProt >= 20 ? 'favorable' : 'moderate' },
      { gene: 'MC4R', rsId: GENE_META.MC4R.rsId, genotype: g.MC4R, impact: mc4rProt >= 18 ? 'favorable' : 'moderate' },
      { gene: 'IRS1', rsId: GENE_META.IRS1.rsId, genotype: g.IRS1, impact: irs1Prot >= 14 ? 'favorable' : 'neutral' },
      { gene: 'FUT1', rsId: GENE_META.FUT1.rsId, genotype: g.FUT1, impact: fut1Prot >= 10 ? 'favorable' : 'neutral' },
    ],
    patientSummary: highProteinScore >= 70
      ? 'High satiety leverage: targeting 30–35g clean protein per meal calms appetite and protects lean muscle during fat loss.'
      : 'Solid lean-mass protection when combined with fiber-rich vegetables and Mediterranean fats.',
    patientSummaryEs: highProteinScore >= 70
      ? 'Alta palanca de saciedad: incluir 30–35 g de proteína limpia en cada comida calma el apetito y protege la masa muscular.'
      : 'Buena protección de masa magra al combinarla con verduras fibrosas y grasas mediterráneas.',
    patientSummaryAr: highProteinScore >= 70
      ? 'قدرة إشباع عالية: تناول 30-35 غ من البروتين النقي في كل وجبة يهدئ الشهية ويحمي الكتلة العضلية.'
      : 'حماية جيدة للكتلة العضلية عند دمجها مع الخضروات الغنية بالألياف والدهون المتوسطية.',
    clinicalRationale: `24Genomics native High-Protein response (FTO ${g.FTO}) reinforced by MC4R (${g.MC4R}) satiety leverage, IRS1 (${g.IRS1}), and FUT1 (${g.FUT1}) craving control.`,
    clinicalRationaleEs: `Respuesta nativa de 24Genomics a dieta alta en proteína (FTO ${g.FTO}), reforzada por saciedad MC4R (${g.MC4R}), IRS1 (${g.IRS1}) y control de antojos FUT1 (${g.FUT1}).`,
  };

  const diets = [mediterranean, highProtein, lowCarb, lowCalorie, lowFat];
  const sortedAll = [...diets].sort((a, b) => b.scorePercent - a.scorePercent);
  const restrictiveRanked = [lowCarb, lowFat, lowCalorie, highProtein].sort((a, b) => b.scorePercent - a.scorePercent);
  const primary = sortedAll[0];
  const bestRestrictive = restrictiveRanked.find((d) => d.id !== primary.id) || restrictiveRanked[0];
  const avoidedDiet = sortedAll[sortedAll.length - 1];

  const isLowFatLowMatch = avoidedDiet.scorePercent < 45;

  return {
    diets,
    byId: { mediterranean, highProtein, lowCarb, lowCalorie, lowFat },
    recommendedDiet: {
      id: primary.id,
      scorePercent: primary.scorePercent,
      primary,
      bestRestrictive,
      avoidedDiet,
      headline: `${primary.shortTitle} (${primary.scorePercent}%) + ${bestRestrictive.shortTitle} Focus (${bestRestrictive.scorePercent}%)`,
      headlineEs: `${primary.shortTitleEs} (${primary.scorePercent}%) + Enfoque ${bestRestrictive.shortTitleEs} (${bestRestrictive.scorePercent}%)`,
      headlineAr: `${primary.shortTitleAr} (${primary.scorePercent}%) + تركيز ${bestRestrictive.shortTitleAr} (${bestRestrictive.scorePercent}%)`,
      rationalePatient: isLowFatLowMatch
        ? `Your DNA responds best to a ${primary.shortTitle} pattern (${primary.scorePercent}%) with ${bestRestrictive.shortTitle.toLowerCase()} structure (${bestRestrictive.scorePercent}%). Avoid strict ${avoidedDiet.shortTitle.toLowerCase()} diets (${avoidedDiet.scorePercent}%), which leave you hungry without better fat loss.`
        : `Your DNA aligns closely with a ${primary.shortTitle} pattern (${primary.scorePercent}%) paired with ${bestRestrictive.shortTitle.toLowerCase()} structure (${bestRestrictive.scorePercent}%).`,
      rationalePatientEs: isLowFatLowMatch
        ? `Tu ADN responde mejor a un patrón ${primary.shortTitleEs} (${primary.scorePercent}%) combinado con enfoque ${bestRestrictive.shortTitleEs.toLowerCase()} (${bestRestrictive.scorePercent}%). Evita dietas estrictas tipo ${avoidedDiet.shortTitleEs.toLowerCase()} (${avoidedDiet.scorePercent}%), que aumentan el hambre sin mejorar la pérdida de grasa.`
        : `Tu ADN se alinea con un patrón ${primary.shortTitleEs} (${primary.scorePercent}%) acompañado de estructura ${bestRestrictive.shortTitleEs.toLowerCase()} (${bestRestrictive.scorePercent}%).`,
      rationalePatientAr: isLowFatLowMatch
        ? `يستجيب حمضك النووي بأفضل شكل للنمط ${primary.shortTitleAr} (${primary.scorePercent}%) مع تركيز ${bestRestrictive.shortTitleAr} (${bestRestrictive.scorePercent}%). تجنب الحميات الصارمة ${avoidedDiet.shortTitleAr} (${avoidedDiet.scorePercent}%) لأنها تزيد الجوع دون نتائج أفضل.`
        : `يتوافق حمضك النووي مع النمط ${primary.shortTitleAr} (${primary.scorePercent}%) مع دعم ${bestRestrictive.shortTitleAr} (${bestRestrictive.scorePercent}%).`,
      rationaleClinical: `Primary strategy: ${primary.title} (${primary.scorePercent}%); top macronutrient lever: ${bestRestrictive.title} (${bestRestrictive.scorePercent}%); lowest yield: ${avoidedDiet.title} (${avoidedDiet.scorePercent}%). Computed exclusively from 24Genomics Nutrition 2.0 markers${hasRaw ? ' + Illumina GSA-24 RAW' : ''}.`,
      rationaleClinicalEs: `Estrategia principal: ${primary.titleEs} (${primary.scorePercent}%); mejor palanca de macronutrientes: ${bestRestrictive.titleEs} (${bestRestrictive.scorePercent}%); menor rendimiento: ${avoidedDiet.titleEs} (${avoidedDiet.scorePercent}%). Calculado exclusivamente con marcadores 24Genomics Nutrition 2.0${hasRaw ? ' + RAW GSA-24' : ''}.`,
    },
    methodologyNote: hasRaw
      ? 'Derived exclusively from 24Genomics Nutrition 2.0 genotypes enhanced with Illumina GSA-24 RAW SNPs.'
      : 'Derived exclusively from 24Genomics Nutrition 2.0 genotypes (FTO, IRS1, PPARG, TCF7L2, GCKR, LPL, MC4R, CLOCK, FUT1).',
    methodologyNoteEs: hasRaw
      ? 'Calculado exclusivamente a partir de genotipos 24Genomics Nutrition 2.0 ampliados con SNPs RAW Illumina GSA-24.'
      : 'Calculado exclusivamente a partir de genotipos 24Genomics Nutrition 2.0 (FTO, IRS1, PPARG, TCF7L2, GCKR, LPL, MC4R, CLOCK, FUT1).',
    methodologyNoteAr: hasRaw
      ? 'مستخلص حصرياً من تحاليل 24Genomics Nutrition 2.0 المعززة بملف البيانات الخام GSA-24.'
      : 'مستخلص حصرياً من مؤشرات 24Genomics Nutrition 2.0 الجينية المعتمدة.',
  };
}

export function evaluate24gWeightReboundRisk(rawGenotypes = {}, options = {}) {
  const g = normalize24gGenotypes(rawGenotypes);
  const rawSnps = options?.rawGsa24Snps || {};

  const ftoPts = g.FTO === 'AA' ? 22 : ((g.FTO === 'AT' || g.FTO === 'AC' || g.FTO === 'TA' || g.FTO === 'CA') ? 14 : 3);
  const mc4rPts = g.MC4R === 'CC' ? 22 : ((g.MC4R === 'TC' || g.MC4R === 'CT') ? 16 : 3);
  const clockPts = g.CLOCK === 'AA' ? 14 : ((g.CLOCK === 'AG' || g.CLOCK === 'GA') ? 8 : 2);
  const tasPts = (g.TAS2R38 === 'AG' || g.TAS2R38 === 'GG') ? 12 : 2;
  const fut1Pts = g.FUT1 === 'AA' ? 12 : ((g.FUT1 === 'AG' || g.FUT1 === 'GA') ? 5 : 2);
  const irs1Pts = g.IRS1 === 'TT' ? 10 : ((g.IRS1 === 'TC' || g.IRS1 === 'CT') ? 6 : 2);
  const ppargPts = (g.PPARG === 'CG' || g.PPARG === 'GC' || g.PPARG === 'GG') ? 8 : 2;
  const adipoqRawPts = rawSnps.rs17300539 ? (rawSnps.rs17300539 === 'GG' ? 10 : rawSnps.rs17300539 === 'AA' ? -6 : 0) : 0;

  const riskPercent = clampScore(8 + ftoPts + mc4rPts + clockPts + tasPts + fut1Pts + irs1Pts + ppargPts + adipoqRawPts, 12, 95);
  const tierInfo = resolveReboundTier(riskPercent);

  const drivers = [
    {
      gene: 'FTO',
      rsId: GENE_META.FTO.rsId,
      genotype: g.FTO,
      contribution: ftoPts,
      impactLevel: ftoPts >= 14 ? 'elevated' : 'low',
      label: ftoPts >= 14 ? 'Early weight-regain tendency & appetite drive' : 'Standard FTO energy balance',
      labelEs: ftoPts >= 14 ? 'Tendencia a recuperación ponderal y mayor impulso de apetito' : 'Balance energético FTO estándar',
      labelAr: ftoPts >= 14 ? 'ميل أسرع لاستعادة الوزن وزيادة إشارات الشهية' : 'توازن طاقة طبيعي لجين FTO',
    },
    {
      gene: 'MC4R',
      rsId: GENE_META.MC4R.rsId,
      genotype: g.MC4R,
      contribution: mc4rPts,
      impactLevel: mc4rPts >= 16 ? 'elevated' : 'low',
      label: mc4rPts >= 16 ? 'Delayed satiety & between-meal snacking cue' : 'Prompt post-meal satiety signaling',
      labelEs: mc4rPts >= 16 ? 'Saciedad retardada y tendencia a picar entre horas' : 'Señal rápida de saciedad tras las comidas',
      labelAr: mc4rPts >= 16 ? 'تأخر إشارة الشبع والميل للوجبات الخفيفة بين الوجبات' : 'إشارات شبع طبيعية بعد الأكل',
    },
    {
      gene: 'CLOCK',
      rsId: GENE_META.CLOCK.rsId,
      genotype: g.CLOCK,
      contribution: clockPts,
      impactLevel: clockPts >= 14 ? 'elevated' : 'low',
      label: clockPts >= 14 ? 'Evening metabolic slowdown & late eating risk' : 'Normal circadian thermogenic rhythm',
      labelEs: clockPts >= 14 ? 'Enlentecimiento metabólico nocturno y riesgo por cenas tardías' : 'Ritmo circadiano metabólico equilibrado',
      labelAr: clockPts >= 14 ? 'تباطؤ أيضي مسائي وخطر الأكل المتأخر' : 'إيقاع يومي طبيعي للحرق الأيضي',
    },
    {
      gene: 'TAS2R38',
      rsId: GENE_META.TAS2R38.rsId,
      genotype: g.TAS2R38,
      contribution: tasPts,
      impactLevel: tasPts >= 12 ? 'elevated' : 'low',
      label: tasPts >= 12 ? 'Stress / emotional eating reward trigger' : 'Stable hedonic eating control',
      labelEs: tasPts >= 12 ? 'Mayor vulnerabilidad a ingesta emocional por estrés' : 'Control estable de la ingesta emocional',
      labelAr: tasPts >= 12 ? 'استجابة أعلى للأكل العاطفي عند التوتر' : 'تحكم مستقر في الأكل العاطفي',
    },
    {
      gene: 'FUT1',
      rsId: GENE_META.FUT1.rsId,
      genotype: g.FUT1,
      contribution: fut1Pts,
      impactLevel: fut1Pts >= 12 ? 'elevated' : 'low',
      label: fut1Pts >= 12 ? 'Sweet craving rebound vulnerability' : 'Low sweet-craving drive',
      labelEs: fut1Pts >= 12 ? 'Vulnerabilidad a antojos dulces tras dieta' : 'Bajo impulso por sabores dulces',
      labelAr: fut1Pts >= 12 ? 'قابلية أعلى للرغبة بالحلويات بعد الحمية' : 'رغبة منخفضة بالحلويات',
    },
  ].sort((a, b) => b.contribution - a.contribution);

  const antiReboundProtocol = [
    {
      title: 'Protein Anchor (30–35g / meal)',
      titleEs: 'Ancla Proteica (30–35 g / comida)',
      titleAr: 'ركيزة البروتين (30-35 غ / وجبة)',
      detail: 'Stabilizes peptide YY & satiety signaling to counter MC4R/FTO post-diet hunger surges.',
      detailEs: 'Estabiliza las señales de saciedad (PYY) para frenar el hambre de rebote ligada a MC4R y FTO.',
      detailAr: 'يثبّت هرمونات الشبع ويحد من نوبات الجوع بعد الحمية المرتبطة بجيني MC4R و FTO.',
    },
    {
      title: '19:30 Dinner Cutoff & 12h Fast',
      titleEs: 'Cena Temprana (<19:30) y Ayuno de 12 h',
      titleAr: 'عشاء مبكر (قبل 19:30) وصيام 12 ساعة',
      detail: clockPts >= 8
        ? 'Prevents CLOCK-driven evening insulin resistance and late-night calorie regain.'
        : 'Preserves overnight metabolic recovery and stable fasting glucose.',
      detailEs: clockPts >= 8
        ? 'Evita la resistencia insulínica vespertina asociada a CLOCK y el almacenamiento nocturno.'
        : 'Preserva la recuperación metabólica nocturna y la glucemia estable en ayunas.',
      detailAr: clockPts >= 8
        ? 'يمنع مقاومة الإنسولين المسائية المرتبطة بجين CLOCK واستعادة السعرات ليلاً.'
        : 'يحافظ على التعافي الأيضي الليلي واستقرار السكر الصائم.',
    },
    {
      title: 'Gradual Maintenance Step-Up (2 Weeks)',
      titleEs: 'Transición Gradual de Mantenimiento (2 Semanas)',
      titleAr: 'تدرج تدريجي لمرحلة التثبيت (أسبوعان)',
      detail: 'Increase calories gently (+100 kcal/week via EVOO, nuts & greens) instead of abrupt starch reintroduction.',
      detailEs: 'Aumenta calorías gradualmente (+100 kcal/semana con AOVE, frutos secos y verduras) en lugar de reintroducir almidones de golpe.',
      detailAr: 'ارفع السعرات تدريجياً (+100 سعرة أسبوعياً عبر زيت الزيتون والمكسرات والخضار) بدلاً من العودة المفاجئة للنشويات.',
    },
    {
      title: 'Pre-Planned Dopamine & Sweet Swaps',
      titleEs: 'Alternativas Planificadas contra Antojos',
      titleAr: 'بدائل ذكية جاهزة للرغبة بالحلويات',
      detail: 'Keep 85% dark cacao, berries with Ceylon cinnamon, and crunchy celery ready to absorb stress cravings.',
      detailEs: 'Ten a mano cacao puro >85%, frutos rojos con canela de Ceilán y apio crujiente para absorber antojos por estrés.',
      detailAr: 'احتفظ بشوكولاتة داكنة 85% وتوت مع قرفة سيلانية وكرفس مقرمش لامتصاص نوبات التوتر.',
    },
  ];

  const summaryPatient = riskPercent >= 75
    ? 'High genetic likelihood of regaining lost weight after rapid dieting. Avoid crash deficits and anchor every meal with protein plus an early dinner.'
    : riskPercent >= 55
    ? 'Elevated weight rebound tendency driven by appetite/snacking signals. Steady maintenance habits keep results locked in.'
    : 'Low-to-moderate genetic rebound risk. Standard balanced maintenance nutrition protects your results effectively.';

  const summaryPatientEs = riskPercent >= 75
    ? 'Alta probabilidad genética de recuperar peso tras dietas rápidas. Evita déficits extremos y ancla cada comida con proteína y cena temprana.'
    : riskPercent >= 55
    ? 'Tendencia elevada al efecto rebote impulsada por señales de apetito y picoteo. Hábitos constantes de mantenimiento consolidan los resultados.'
    : 'Riesgo bajo-moderado de rebote ponderal. Una alimentación de mantenimiento equilibrada protege eficazmente tus resultados.';

  const summaryPatientAr = riskPercent >= 75
    ? 'احتمال وراثي مرتفع لاستعادة الوزن بعد الحميات السريعة. تجنب الحرمان القاسي واعتمد البروتين في كل وجبة مع عشاء مبكر.'
    : riskPercent >= 55
    ? 'ميل متزايد لاستعادة الوزن بسبب إشارات الشهية والتنقير. العادات المنتظمة تحافظ على نتائجك بثبات.'
    : 'خطر منخفض إلى متوسط لاستعادة الوزن. التغذية المتوازنة تحمي نتائجك بفعالية.';

  const summaryClinical = `Composite 24Genomics rebound risk is ${riskPercent}% (${tierInfo.tierLabel}), weighted across appetite/satiety (FTO ${g.FTO}, MC4R ${g.MC4R}), circadian phase (CLOCK ${g.CLOCK}), behavioral triggers (TAS2R38 ${g.TAS2R38}, FUT1 ${g.FUT1}), and insulin signaling (IRS1 ${g.IRS1})${rawSnps.rs17300539 ? ` + ADIPOQ (${rawSnps.rs17300539})` : ''}.`;
  const summaryClinicalEs = `Riesgo compuesto 24Genomics de efecto rebote: ${riskPercent}% (${tierInfo.tierLabelEs}), ponderando apetito/saciedad (FTO ${g.FTO}, MC4R ${g.MC4R}), ritmo circadiano (CLOCK ${g.CLOCK}), conducta (TAS2R38 ${g.TAS2R38}, FUT1 ${g.FUT1}) y señalización insulínica (IRS1 ${g.IRS1})${rawSnps.rs17300539 ? ` + ADIPOQ (${rawSnps.rs17300539})` : ''}.`;

  return {
    riskPercent,
    ...tierInfo,
    drivers,
    antiReboundProtocol,
    summaryPatient,
    summaryPatientEs,
    summaryPatientAr,
    summaryClinical,
    summaryClinicalEs,
    methodologyNote: 'Computed exclusively from 24Genomics Nutrition 2.0 panel markers.',
    methodologyNoteEs: 'Calculado exclusivamente con marcadores del panel 24Genomics Nutrition 2.0.',
  };
}
