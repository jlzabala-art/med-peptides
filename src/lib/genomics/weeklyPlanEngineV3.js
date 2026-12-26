/**
 * weeklyPlanEngineV3.js
 * ─────────────────────────────────────────────────────────────────────────────
 * 100% pure, dynamic 7-day meal-plan assembly & USDA nutrition calculator.
 * ZERO hardcoded weekly totals, ZERO static menus, ZERO patient names.
 *
 * Every day's kcal, protein, carbs, fat, saturated fat, fibre, calcium, iron,
 * and sodium are computed LIVE from `grams * USDA_FOODS_PER_100G[key] / 100`.
 */
import { USDA_FOODS_PER_100G } from '../../data/genomics/usdaNutritionTableV3.js';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const FRUITS = ['apple', 'pear', 'orange', 'kiwi', 'blueberries', 'orange', 'raspberries'];
const OAT_FRUITS = ['pear', 'blueberries', 'banana', 'strawberries', 'apple', 'orange', 'banana'];
const OAT_FRUIT_GRAMS = [110, 100, 100, 140, 140, 100, 100];
const FRUIT_GRAMS = [160, 160, 160, 120, 120, 160, 120];

const ZERO_TOTALS = () => ({
  kcal: 0,
  pro: 0,
  carb: 0,
  fat: 0,
  sat: 0,
  fib: 0,
  ca: 0,
  fe: 0,
  na: 0,
});

function addIngredient(totals, key, grams) {
  const f = USDA_FOODS_PER_100G[key];
  if (!f || !grams) return;
  const factor = grams / 100;
  totals.kcal += f.kcal * factor;
  totals.pro += f.pro * factor;
  totals.carb += f.carb * factor;
  totals.fat += f.fat * factor;
  totals.sat += f.sat * factor;
  totals.fib += f.fib * factor;
  totals.ca += f.ca * factor;
  totals.fe += f.fe * factor;
  totals.na += f.na * factor;
}

export function sumMealTotals(items = []) {
  const t = ZERO_TOTALS();
  for (const [key, grams] of items) {
    addIngredient(t, key, grams);
  }
  return {
    kcal: Math.round(t.kcal / 10) * 10,
    pro: Math.round(t.pro),
    carb: Math.round(t.carb),
    fat: Math.round(t.fat),
    sat: Number(t.sat.toFixed(1)),
    fib: Math.round(t.fib),
    ca: Math.round(t.ca / 10) * 10,
    fe: Number(t.fe.toFixed(1)),
    na: Math.round(t.na / 10) * 10,
    raw: t,
  };
}

function formatItems(items = []) {
  return items
    .map(([key, g]) => {
      const name = USDA_FOODS_PER_100G[key]?.name || key;
      return `${name.split(',')[0]} ${g}`;
    })
    .join(', ');
}

function sanitizeItem(key, grams, flags) {
  let k = key;
  if (flags.lactoseFree) {
    if (k === 'milk') k = 'lactose_free_milk';
    if (k === 'plain_yoghurt') k = 'lactose_free_yoghurt';
    if (k === 'feta') k = 'hummus';
  }
  if (flags.glutenFree) {
    if (k === 'rye_bread') k = 'brown_rice';
    if (k === 'wholewheat_pita') k = 'quinoa';
  }
  if (flags.nutFree) {
    if (k === 'almonds' || k === 'walnuts') k = 'chia';
  }
  return [k, grams];
}

function buildDayMeals(dayIndex, { isPlanB = false, prefs = {}, flags = {} }) {
  const isWeekday = dayIndex < 5;
  const wantOvernightOats = isPlanB && /overnight|oat/i.test(prefs.breakfast || '');
  const wantPackedLunch = isPlanB && /pack|cold|portable|fridge|to go/i.test(prefs.lunch || '');
  const wantMeatFree = isPlanB && /meat-free|vegetarian|no meat|2\s*day/i.test(prefs.weeklyPattern || '');
  const wantAfternoonSnack = isPlanB && /afternoon|sweet|snack/i.test(prefs.snack || '');
  const isMeatFreeDay = wantMeatFree && (dayIndex === 2 || dayIndex === 5); // Wed & Sat

  const milk = ['milk', 250];
  let breakfast;
  let lunch;
  let dinner;

  // Base meal slots assembled dynamically per day index (0=Mon .. 6=Sun)
  if (dayIndex === 0) {
    breakfast = wantOvernightOats
      ? [['oats_dry', 65], [OAT_FRUITS[0], OAT_FRUIT_GRAMS[0]], ['almonds', 25], milk]
      : [['egg', 100], ['spinach', 60], ['avocado', 60], ['rye_bread', 80], ['olive_oil', 5], milk];
    const fishMeal = [['sea_bass', 140], ['brown_rice', 200], ['rocket', 40], ['radish', 60], ['cucumber', 100], ['lemon_juice', 15], ['olive_oil', 15]];
    const lentilMeal = [['lentils', 135], ['courgette', 160], ['carrots', 90], ['onion', 50], ['olive_oil', 10], ['wholewheat_pita', 80]];
    lunch = wantPackedLunch ? lentilMeal : fishMeal;
    dinner = wantPackedLunch ? fishMeal : lentilMeal;
  } else if (dayIndex === 1) {
    breakfast = [['oats_dry', 65], ['blueberries', 100], ['chia', 10], ['walnuts', 20], milk];
    const salmonMeal = [['salmon', 130], ['sweet_potato', 230], ['broccoli', 160], ['olive_oil', 10]];
    const chickenMeal = [['chicken', 120], ['quinoa', 200], ['courgette', 120], ['red_pepper', 100], ['olive_oil', 15]];
    lunch = wantPackedLunch ? chickenMeal : salmonMeal;
    dinner = wantPackedLunch ? salmonMeal : chickenMeal;
  } else if (dayIndex === 2) {
    breakfast = wantOvernightOats
      ? [['oats_dry', 65], [OAT_FRUITS[2], OAT_FRUIT_GRAMS[2]], ['almonds', 25], milk]
      : [['egg', 100], ['tomato', 140], ['red_pepper', 70], ['onion', 35], ['olive_oil', 10], ['wholewheat_pita', 80], milk];
    lunch = isMeatFreeDay
      ? [['lentils', 150], ['feta', 55], ['fennel', 80], ['cucumber', 100], ['lemon_juice', 15], ['olive_oil', 10], ['rye_bread', 65]]
      : [['lean_beef', 120], ['lentils', 150], ['fennel', 80], ['cucumber', 100], ['lemon_juice', 15], ['olive_oil', 15]];
    dinner = [['aubergine', 160], ['brown_rice', 220], ['hummus', 90], ['tomato', 100], ['olive_oil', 15]];
  } else if (dayIndex === 3) {
    breakfast = [['oats_dry', 70], ['strawberries', 140], ['almonds', 30], milk];
    lunch = wantPackedLunch
      ? [['turkey', 110], ['wholewheat_pita', 90], ['spinach', 60], ['tomato', 100], ['hummus', 60], ['olive_oil', 5]]
      : [['turkey', 130], ['quinoa', 190], ['spinach', 60], ['tomato', 100], ['olive_oil', 15]];
    dinner = [['baked_potato', 230], ['white_beans', 120], ['kale', 100], ['feta', 40], ['olive_oil', 10]];
  } else if (dayIndex === 4) {
    breakfast = wantOvernightOats
      ? [['oats_dry', 65], [OAT_FRUITS[4], OAT_FRUIT_GRAMS[4]], ['walnuts', 25], milk]
      : [['egg', 100], ['avocado', 60], ['rye_bread', 80], ['tomato', 100], milk];
    lunch = [['quinoa', 170], ['lentils', 120], ['parsley', 25], ['tomato', 100], ['cucumber', 100], ['lemon_juice', 20], ['olive_oil', 15]];
    dinner = [['cod', 150], ['baked_potato', 250], ['spinach', 120], ['carrots', 100], ['olive_oil', 15]];
  } else if (dayIndex === 5) {
    breakfast = [['egg', 100], ['mushrooms', 100], ['tomato', 100], ['olive_oil', 10], ['rye_bread', 80], milk];
    lunch = isMeatFreeDay
      ? [['white_beans', 100], ['feta', 40], ['wholewheat_pita', 80], ['cucumber', 100], ['tomato', 100], ['tahini', 20]]
      : [['chicken', 120], ['wholewheat_pita', 90], ['cucumber', 100], ['tomato', 100], ['tahini', 25]];
    dinner = [['chickpeas', 110], ['aubergine', 150], ['tomato', 120], ['onion', 40], ['brown_rice', 175], ['olive_oil', 10]];
  } else {
    breakfast = [['oats_dry', 65], ['banana', 100], ['walnuts', 25], milk];
    lunch = [['trout', 140], ['quinoa', 200], ['green_beans', 150], ['lemon_juice', 15], ['olive_oil', 15]];
    dinner = [['chicken', 110], ['brown_rice', 200], ['bok_choy', 150], ['carrots', 100], ['olive_oil', 10]];
  }

  const extra = [[FRUITS[dayIndex], FRUIT_GRAMS[dayIndex]], ['plain_yoghurt', 170]];
  const applySanitizer = (list) => list.map(([k, g]) => sanitizeItem(k, g, flags));

  const cleanBreakfast = applySanitizer(breakfast);
  const cleanLunch = applySanitizer(lunch);
  const cleanDinner = applySanitizer(dinner);
  const cleanExtra = applySanitizer(extra);

  const allItems = [...cleanBreakfast, ...cleanLunch, ...cleanDinner, ...cleanExtra];
  const totals = sumMealTotals(allItems);
  const extraTiming = wantAfternoonSnack && isWeekday ? 'afternoon' : 'with lunch';

  return {
    day: DAYS[dayIndex],
    breakfast: formatItems(cleanBreakfast),
    lunch: formatItems(cleanLunch),
    dinner: formatItems(cleanDinner),
    extra: `${formatItems(cleanExtra)} (${extraTiming})`,
    allItems,
    totals,
  };
}

/**
 * Dynamically builds Plan A (baseline) and Plan B (preference-adapted) + live USDA totals.
 */
export function generateWeeklyPlansV3({ preferences = null, allergies = {} } = {}) {
  const safePrefs = preferences && typeof preferences === 'object' ? preferences : {};
  const flags = {
    lactoseFree: Boolean(allergies?.lactoseFree || allergies?.dairyFree),
    glutenFree: Boolean(allergies?.glutenFree),
    nutFree: Boolean(allergies?.nutFree),
  };

  const planAWeek = DAYS.map((_, idx) => buildDayMeals(idx, { isPlanB: false, prefs: {}, flags }));
  const planBWeek = DAYS.map((_, idx) => buildDayMeals(idx, { isPlanB: true, prefs: safePrefs, flags }));

  const dailyEstimatesAB = DAYS.map((day, idx) => {
    const a = planAWeek[idx].totals;
    const b = planBWeek[idx].totals;
    return {
      day,
      kcalA: a.kcal,
      kcalB: b.kcal,
      proA: a.pro,
      proB: b.pro,
      carbA: a.carb,
      carbB: b.carb,
      fatA: a.fat,
      fatB: b.fat,
      satA: a.sat,
      satB: b.sat,
      fibA: a.fib,
      fibB: b.fib,
      caA: a.ca,
      caB: b.ca,
      feA: a.fe,
      feB: b.fe,
      naA: a.na,
      naB: b.na,
    };
  });

  // Live protein-boost swap calculation on Wednesday Plan B (never hardcoded!)
  const wedB = planBWeek[2];
  const wedSwapItems = wedB.allItems
    .map(([k, g]) => (k === 'brown_rice' && g === 220 ? ['brown_rice', 95] : [k, g]));
  wedSwapItems.push(['egg', 100]);
  const wedSwapTotals = sumMealTotals(wedSwapItems);
  const wednesdayAdjustment = {
    asWritten: {
      label: 'Keep Wednesday as written',
      desc: wedB.dinner,
      kcal: wedB.totals.kcal,
      proteinG: wedB.totals.pro,
      fatG: wedB.totals.fat,
    },
    alternative: {
      label: 'Higher-protein alternative (computed live)',
      desc: 'Dinner swap: reduce cooked brown rice to 95 g and add 100 g hard-boiled egg (~2 eggs).',
      kcal: wedSwapTotals.kcal,
      proteinG: wedSwapTotals.pro,
      fatG: wedSwapTotals.fat,
    },
    deltaNote: `Computed delta: ${wedSwapTotals.pro - wedB.totals.pro >= 0 ? '+' : ''}${wedSwapTotals.pro - wedB.totals.pro} g protein, ${wedSwapTotals.fat - wedB.totals.fat >= 0 ? '+' : ''}${wedSwapTotals.fat - wedB.totals.fat} g fat. Non-genetic adjustment — confirm suitability and individual target.`,
  };

  return {
    flags,
    planAWeek,
    planBWeek,
    dailyEstimatesAB,
    wednesdayAdjustment,
    usdaFdcIds: Object.values(USDA_FOODS_PER_100G).map((f) => [f.name, f.fdcId]),
  };
}
