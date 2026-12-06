import { MASTER_FOOD_CATALOG, FAGRON_17_SUBFAMILIES } from '@/data/genomics/masterFoodCatalog';
import { AR_17_FAMILIES, translateFoodNameAr } from '@/data/genomics/i18n/arClinicalCatalog';

/**
 * 17 official 24Genomics food families (localized EN / ES / AR)
 */
export const DNA_PREF_FOOD_FAMILIES = FAGRON_17_SUBFAMILIES.map((sub) => ({
  code: sub.code,
  group: sub.group,
  family: sub.family,
  labelEn: sub.labelEn.replace(/^\d+\.\d+\.\d+\s+/, ''),
  labelEs: sub.labelEs.replace(/^\d+\.\d+\.\d+\s+/, ''),
  labelAr: AR_17_FAMILIES[sub.code] || sub.family,
}));

/**
 * All 116 official foods from the 24Genomics Nutrition Report catalog (EN / ES / AR)
 */
export const DNA_REPORT_FOODS_CATALOG = MASTER_FOOD_CATALOG.map((item) => ({
  id: item.id,
  subfamilyCode: item.subfamilyCode,
  categoryGroup: item.categoryGroup,
  nameEn: item.nameEn,
  nameEs: item.nameEs || item.nameEn,
  nameAr: translateFoodNameAr(item.nameEn) || item.nameEn,
}));

const FOOD_BY_ID = new Map(DNA_REPORT_FOODS_CATALOG.map((f) => [f.id, f]));

/**
 * Tabbed routine, cultural, fasting, and goal options (multi-select).
 */
export const LIFESTYLE_TAB_GROUPS = [
  {
    id: 'fasting_window',
    tabEn: 'Fasting & Window',
    tabEs: 'Ayuno y Horarios',
    tabAr: 'الصيام والمواعيد',
    options: [
      {
        id: 'fast_12h',
        labelEn: '12h Overnight Fast',
        labelEs: 'Ayuno nocturno 12h',
        labelAr: 'صيام ليلي 12 ساعة',
        directive: 'Follow a clean 12-hour overnight digestive rest between dinner and breakfast.',
      },
      {
        id: 'if_16_8',
        labelEn: '16:8 Fasting',
        labelEs: 'Ayuno 16:8',
        labelAr: 'صيام متقطع 16:8',
        directive: 'Patient practices 16:8 intermittent fasting (skip/delay breakfast or early dinner).',
      },
      {
        id: 'early_dinner',
        labelEn: 'Early Dinner (<20:00)',
        labelEs: 'Cena temprana (<20:00)',
        labelAr: 'عشاء مبكر (<20:00)',
        directive: 'Patient prefers finishing dinner before 20:00 with low-starch evening choices.',
      },
      {
        id: 'early_breakfast',
        labelEn: 'Early Breakfast (<08:00)',
        labelEs: 'Desayuno temprano (<08:00)',
        labelAr: 'إفطار مبكر (<08:00)',
        directive: 'Patient eats an early breakfast before 08:00 AM.',
      },
      {
        id: 'ramadan_window',
        labelEn: 'Ramadan (Suhoor / Iftar)',
        labelEs: 'Ramadán (Suhoor / Iftar)',
        labelAr: 'رمضان (السحور والإفطار)',
        directive: 'Align meals and supplement timing strictly to Suhoor (pre-dawn) and Iftar (sunset).',
      },
    ],
  },
  {
    id: 'activity_schedule',
    tabEn: 'Training & Activity',
    tabEs: 'Entreno y Actividad',
    tabAr: 'التمارين والنشاط',
    options: [
      {
        id: 'morning_fasted_gym',
        labelEn: 'Morning Fasted Training',
        labelEs: 'Entreno en ayunas (mañana)',
        labelAr: 'تمرين صباحي على معدة فارغة',
        directive: 'Patient trains early morning fasted; prioritize hydration, electrolytes, and post-workout protein.',
      },
      {
        id: 'strength_3x',
        labelEn: 'Strength Training (2-3x/wk)',
        labelEs: 'Fuerza (2-3 veces/sem)',
        labelAr: 'تمارين القوة (2-3 مرات أسبوعياً)',
        directive: 'Patient performs 2-3 strength sessions/week; emphasize 30g+ clean protein anchors.',
      },
      {
        id: 'evening_workout',
        labelEn: 'Afternoon / Evening Gym',
        labelEs: 'Entreno tarde / noche',
        labelAr: 'تمرين مسائي',
        directive: 'Patient exercises in afternoon/evening; keep post-workout dinner high-protein and light-starch.',
      },
      {
        id: 'post_meal_walks',
        labelEn: '15-min Post-Meal Walks',
        labelEs: 'Caminatas 15 min post-comida',
        labelAr: 'مشي 15 دقيقة بعد الوجبات',
        directive: 'Patient uses 10-15 min post-meal walks to blunt postprandial glucose peaks.',
      },
      {
        id: 'desk_sedentary',
        labelEn: 'Desk / Office Routine',
        labelEs: 'Trabajo de oficina / sentado',
        labelAr: 'عمل مكتبي قليل الحركة',
        directive: 'Mostly seated workday; avoid liquid calories and high-glycemic office snacks.',
      },
    ],
  },
  {
    id: 'diet_culture',
    tabEn: 'Culture & Lifestyle',
    tabEs: 'Cultura y Logística',
    tabAr: 'الثقافة ونمط الحياة',
    options: [
      {
        id: 'halal_strict',
        labelEn: 'Strict Halal',
        labelEs: 'Halal estricto',
        labelAr: 'حلال بالكامل',
        directive: 'Strictly Halal food choices only (zero pork, zero alcohol).',
      },
      {
        id: 'no_pork',
        labelEn: 'No Pork',
        labelEs: 'Sin cerdo',
        labelAr: 'بدون لحم خنزير',
        directive: 'Zero pork products or derivatives.',
      },
      {
        id: 'no_alcohol',
        labelEn: 'No Alcohol',
        labelEs: 'Sin alcohol',
        labelAr: 'بدون كحول',
        directive: 'Zero alcohol at any time.',
      },
      {
        id: 'pescetarian',
        labelEn: 'Pescetarian (Fish + Veg)',
        labelEs: 'Pescetariano (Pescado + Veg)',
        labelAr: 'نباتي يأكل السمك فقط',
        directive: 'Exclude meat and poultry; focus on wild fish, eggs, legumes, and green vegetables.',
      },
      {
        id: 'caffeine_cutoff_noon',
        labelEn: 'No Caffeine After 12:00',
        labelEs: 'Sin cafeína tras 12:00',
        labelAr: 'بدون كافيين بعد 12:00 ظهراً',
        directive: 'Enforce strict caffeine cutoff before 12:00 noon.',
      },
      {
        id: 'dining_out_often',
        labelEn: 'Frequent Restaurants',
        labelEs: 'Como fuera con frecuencia',
        labelAr: 'أتناول الطعام في المطاعم كثيراً',
        directive: 'Often eats at restaurants; include quick restaurant ordering swaps.',
      },
      {
        id: 'traveling_week',
        labelEn: 'Traveling This Week',
        labelEs: 'De viaje esta semana',
        labelAr: 'في سفر هذا الأسبوع',
        directive: 'Currently traveling; prioritize portable snacks, hotel/airport-friendly options, and hydration.',
      },
      {
        id: 'home_chef_prep',
        labelEn: 'Home Cooking / Chef',
        labelEs: 'Cocina en casa / Chef',
        labelAr: 'طبخ منزلي أو طاهٍ خاص',
        directive: 'Food is prepared at home or by a private chef; exact recipe/ingredient instructions are welcome.',
      },
    ],
  },
  {
    id: 'primary_goal',
    tabEn: 'Primary Goal',
    tabEs: 'Objetivo Principal',
    tabAr: 'الهدف الرئيسي',
    options: [
      {
        id: 'goal_fat_loss',
        labelEn: 'Fat Loss & Anti-Rebound',
        labelEs: 'Pérdida de grasa y anti-rebote',
        labelAr: 'خسارة الدهون ومنع استعادة الوزن',
        directive: 'Primary goal: sustainable fat loss and preventing weight rebound.',
      },
      {
        id: 'goal_glucose_energy',
        labelEn: 'Stable Glucose & Focus',
        labelEs: 'Glucosa estable y energía',
        labelAr: 'توازن السكر والتركيز الذهني',
        directive: 'Primary goal: steady daytime energy, zero post-meal crashes, optimal HbA1c.',
      },
      {
        id: 'goal_gut_comfort',
        labelEn: 'Gut Comfort & Debloat',
        labelEs: 'Confort digestivo y desinflamar',
        labelAr: 'راحة الهضم وتقليل الانتفاخ',
        directive: 'Primary goal: gut barrier protection, dairy comfort, and zero bloating.',
      },
      {
        id: 'goal_muscle_longevity',
        labelEn: 'Lean Muscle & Longevity',
        labelEs: 'Músculo magro y longevidad',
        labelAr: 'بناء العضل وطول العمر الصحي',
        directive: 'Primary goal: preserve/build lean muscle mass and cellular longevity.',
      },
    ],
  },
];

export const LIFESTYLE_OPTION_BY_ID = new Map(
  LIFESTYLE_TAB_GROUPS.flatMap((g) => g.options.map((opt) => [opt.id, opt]))
);

export function getLocalizedCatalogFoodLabel(foodId, language = 'en') {
  const item = FOOD_BY_ID.get(foodId);
  if (!item) return null;
  if (language === 'ar') return item.nameAr || item.nameEn;
  if (language === 'es') return item.nameEs || item.nameEn;
  return item.nameEn;
}

export function getLocalizedLifestyleLabel(tagId, language = 'en') {
  const opt = LIFESTYLE_OPTION_BY_ID.get(tagId);
  if (!opt) return null;
  if (language === 'ar') return opt.labelAr || opt.labelEn;
  if (language === 'es') return opt.labelEs || opt.labelEn;
  return opt.labelEn;
}

/**
 * Formats patient preferences cleanly for both the UI summary and the LLM system prompt.
 */
export function buildPreferencesPromptBlock(prefs = {}) {
  const safe = prefs && typeof prefs === 'object' ? prefs : {};
  const excludedFoodIds = Array.isArray(safe.excludedFoodIds) ? safe.excludedFoodIds : [];
  const rawDislikes = Array.isArray(safe.dislikes) ? safe.dislikes : [];
  const lifestyleTags = Array.isArray(safe.lifestyleTags) ? safe.lifestyleTags : [];
  const lifestyleNote = String(safe.lifestyleNote || '').trim();

  const excludedNames = [
    ...excludedFoodIds.map((id) => {
      const f = FOOD_BY_ID.get(id);
      return f ? `${f.nameEn} (${f.nameEs})` : null;
    }),
    ...rawDislikes,
  ].filter(Boolean);

  const uniqueExcluded = Array.from(new Set(excludedNames));
  const tagDirectives = lifestyleTags
    .map((id) => LIFESTYLE_OPTION_BY_ID.get(id)?.directive || null)
    .filter(Boolean);

  if (uniqueExcluded.length === 0 && tagDirectives.length === 0 && !lifestyleNote) {
    return '';
  }

  return `PATIENT LIVING PREFERENCES (STRICTLY RESPECT THESE):
- Disliked / excluded foods: ${uniqueExcluded.join(', ') || 'None'}
- Structured lifestyle & routine profile: ${tagDirectives.join(' | ') || 'Standard'}
- Additional personal note: ${lifestyleNote || 'None'}`;
}
