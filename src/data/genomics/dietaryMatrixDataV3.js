/**
 * dietaryMatrixDataV3.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM canonical reference data for Atlas / 24Genetics V3
 * ("Weekly Meal Planning Index" — Yusuf Hamadeh, 26 Dec 2026).
 *
 * Strictly non-patient-specific: contains reusable nutrition framework data
 * (5 optional preference questions, 17 food families, 55 USDA SR Legacy FDC IDs,
 * 20 selected references, and worked Plan A / Plan B illustrative menus).
 */

export const ACTION_LABELS = Object.freeze({
  ASK: {
    key: 'ASK',
    title: 'Ask if it matters',
    description:
      'A tendency can guide a question. Confirm whether it fits the client’s experience before acting.',
    color: '#15803d',
    bg: '#f0fdf4',
    border: '#bbf7d0',
  },
  CONTEXT: {
    key: 'CONTEXT',
    title: 'Keep as background',
    description:
      'Use ordinary nutrition guidance or the agreed care plan. The finding alone adds no food priority.',
    color: '#334155',
    bg: '#f1f5f9',
    border: '#cbd5e1',
  },
  REVIEW: {
    key: 'REVIEW',
    title: 'Check before tailoring',
    description:
      'If symptoms, treatment or supplements matter, involve the care team. No automatic test or restriction.',
    color: '#b45309',
    bg: '#fffbeb',
    border: '#fde68a',
  },
});

export const FIVE_OPTIONAL_QUESTIONS = Object.freeze([
  {
    id: 'breakfast',
    decision: 'Breakfast',
    prompt: 'What kind of breakfast works on a weekday?',
    exampleAnswer: '“Overnight oats I can prepare ahead.”',
    planBEffect: 'Use five fruit and nut combinations with milk. Check dairy, nut and oat suitability.',
  },
  {
    id: 'lunch',
    decision: 'Lunch',
    prompt: 'Do you need portable lunches, and can you keep them cold?',
    exampleAnswer: '“Yes, Monday to Friday. I have a fridge at work.”',
    planBEffect: 'Pack salads or pita. Serve sea bass and salmon at dinner. Confirm safe chilling and transport.',
  },
  {
    id: 'weeklyPattern',
    decision: 'Weekly pattern',
    prompt: 'Any meals or days you would like to keep meat-free?',
    exampleAnswer: '“Two days without meat or fish. Eggs and dairy are fine.”',
    planBEffect: 'On Wednesday keep lentils and add feta and rye in place of beef. On Saturday use beans and feta instead of chicken.',
  },
  {
    id: 'snack',
    decision: 'Snack',
    prompt: 'Would a snack help? What would you enjoy and when?',
    exampleAnswer: '“Something sweet on weekday afternoons.”',
    planBEffect: 'Move the existing fruit and plain yoghurt from lunch (count once). At weekends keep them with lunch.',
  },
  {
    id: 'drinks',
    decision: 'Drinks',
    prompt: 'What do you usually drink, how does it feel and what would you prefer?',
    exampleAnswer: '“I’d like a warm drink without caffeine.”',
    planBEffect: 'Offer plain rooibos alongside water. Ask separately about actual symptoms.',
  },
]);

export const SEVENTEEN_FOOD_FAMILIES = Object.freeze([
  { num: '01', name: 'Vegetables & leafy greens', examples: 'Spinach, rocket, kale, broccoli', kitchenCheck: 'Record portion, preparation, added salt. Check vitamin K advice.' },
  { num: '02', name: 'Fruit', examples: 'Apple, pear, berries, kiwi, orange', kitchenCheck: 'Mark whole fruit, added sugar, sweetness and texture separately.' },
  { num: '03', name: 'Grains & bread', examples: 'Oats, brown rice, rye, pita, quinoa', kitchenCheck: 'Check grain type, portion, gluten ingredients and cross-contact.' },
  { num: '04', name: 'Pulses', examples: 'Lentils, chickpeas, beans, hummus', kitchenCheck: 'Record portion, sodium and sesame in tahini or hummus.' },
  { num: '05', name: 'Roots & tubers', examples: 'Sweet potato, potato', kitchenCheck: 'Record cooking method, cooked weight and added fat or salt.' },
  { num: '06', name: 'Dairy & alternatives', examples: 'Milk, plain yoghurt, feta, fortified alternatives', kitchenCheck: 'Check milk allergens, lactose status and calcium/protein fortification.' },
  { num: '07', name: 'Eggs', examples: 'Chicken eggs, egg whites', kitchenCheck: 'Check egg allergy, cooking method, portion and added fats.' },
  { num: '08', name: 'Meat & poultry', examples: 'Chicken, turkey, beef', kitchenCheck: 'Check cut, portion, added salt, sauces and preparation.' },
  { num: '09', name: 'Fish', examples: 'Sea bass, salmon, cod, trout', kitchenCheck: 'Check species, portion, preparation and fish allergy.' },
  { num: '10', name: 'Shellfish & molluscs', examples: 'Prawns, mussels, oysters', kitchenCheck: 'Check species, allergies and cross-contact separately from fish.' },
  { num: '11', name: 'Oils & culinary fats', examples: 'Olive oil, avocado', kitchenCheck: 'Identify oil type, measured quantity and cooking method.' },
  { num: '12', name: 'Sauces & seasonings', examples: 'Lemon juice, parsley, prepared sauces', kitchenCheck: 'Record sodium per serving, allergens and added sugars.' },
  { num: '13', name: 'Sugars & sweeteners', examples: 'Honey, syrup, sugar', kitchenCheck: 'Count honey and syrup when checking added sugars.' },
  { num: '14', name: 'Nuts & seeds', examples: 'Almonds, walnuts, chia, tahini', kitchenCheck: 'Check exact nuts/seeds, sweet coatings and cross-contact.' },
  { num: '15', name: 'Chocolate & snacks', examples: 'Dark chocolate, olives, popcorn', kitchenCheck: 'Record portion, sugar, salt, caffeine and allergens.' },
  { num: '16', name: 'Tea, coffee & drinks', examples: 'Water, pure rooibos, coffee', kitchenCheck: 'Check caffeine, added sugar; decaf may still contain caffeine.' },
  { num: '17', name: 'Alcoholic drinks', examples: 'Excluded from automated suggestions', kitchenCheck: 'Check for alcohol in sauces; never recommend starting to drink.' },
]);

export const PLAN_A_WEEK = Object.freeze([
  { day: 'Mon', breakfast: 'Egg 100, baby spinach 60, avocado 60, rye bread 80, olive oil 5, milk 250', lunch: 'Sea bass 140, brown rice 200, rocket 40, radish 60, cucumber 100, lemon 15, oil 15', dinner: 'Lentils 135, courgette 160, carrots 90, onion 50, oil 10, wholewheat pita 80', extra: 'Apple 160 + yoghurt 170 (with lunch)' },
  { day: 'Tue', breakfast: 'Oats 65, blueberries 100, chia 10, walnuts 20, milk 250', lunch: 'Salmon 130, sweet potato 230, broccoli 160, olive oil 10', dinner: 'Chicken 120, quinoa 200, courgette 120, red pepper 100, oil 15', extra: 'Pear 160 + yoghurt 170 (with lunch)' },
  { day: 'Wed', breakfast: 'Egg 100, tomato 140, red pepper 70, onion 35, oil 10, pita 80, milk 250', lunch: 'Lean beef 120, lentils 150, fennel 80, cucumber 100, lemon 15, oil 15', dinner: 'Aubergine 160, brown rice 220, hummus 90, tomato 100, oil 15', extra: 'Orange 160 + yoghurt 170 (with lunch)' },
  { day: 'Thu', breakfast: 'Oats 70, strawberries 140, almonds 30, milk 250', lunch: 'Turkey 130, quinoa 190, baby spinach 60, tomato 100, oil 15', dinner: 'Baked potato 230, white beans 120, kale 100, feta 40, oil 10', extra: 'Kiwi 120 + yoghurt 170 (with lunch)' },
  { day: 'Fri', breakfast: 'Egg 100, avocado 60, rye bread 80, tomato 100, milk 250', lunch: 'Quinoa 170, lentils 120, parsley 25, tomato 100, cucumber 100, lemon 20, oil 15', dinner: 'Cod 150, baked potato 250, spinach 120, carrots 100, oil 15', extra: 'Blueberries 120 + yoghurt 170 (with lunch)' },
  { day: 'Sat', breakfast: 'Egg 100, mushrooms 100, tomato 100, oil 10, rye bread 80, milk 250', lunch: 'Chicken 120, wholewheat pita 90, cucumber 100, tomato 100, tahini 25', dinner: 'Chickpeas 110, aubergine 150, tomato 120, onion 40, brown rice 175, oil 10', extra: 'Orange 160 + yoghurt 170 (with lunch)' },
  { day: 'Sun', breakfast: 'Oats 65, banana 100, walnuts 25, milk 250', lunch: 'Trout 140, quinoa 200, green beans 150, lemon 15, oil 15', dinner: 'Chicken 110, brown rice 200, bok choy 150, carrots 100, oil 10', extra: 'Raspberries 120 + yoghurt 170 (with lunch)' },
]);

export const PLAN_B_WEEK = Object.freeze([
  { day: 'Mon', breakfast: 'Overnight oats 65, pear 110, almonds 25, milk 250', lunch: 'Lentils 135, pita 80, rocket 40, radish 60, cucumber 100, lemon 15, oil 15 (chilled)', dinner: 'Sea bass 140, brown rice 200, carrots 90, courgette 160, oil 15', extra: 'Apple 160 + yoghurt 170 (afternoon)' },
  { day: 'Tue', breakfast: 'Overnight oats 65, blueberries 100, chia 10, walnuts 20, milk 250', lunch: 'Chicken 120, quinoa 200, courgette 120, red pepper 100, oil 15 (box)', dinner: 'Salmon 130, sweet potato 230, broccoli 160, oil 10', extra: 'Pear 160 + yoghurt 170 (afternoon)' },
  { day: 'Wed', breakfast: 'Overnight oats 65, banana 100, almonds 25, milk 250', lunch: 'Lentils 150, feta 55, fennel 80, cucumber 100, lemon 15, oil 10, rye bread 65', dinner: 'Aubergine 160, brown rice 220, hummus 90, tomato 100, oil 15', extra: 'Orange 160 + yoghurt 170 (afternoon)' },
  { day: 'Thu', breakfast: 'Overnight oats 70, strawberries 140, almonds 30, milk 250', lunch: 'Turkey 110, pita 90, baby spinach 60, tomato 100, hummus 60, oil 5', dinner: 'Baked potato 230, white beans 120, kale 100, feta 40, oil 10', extra: 'Kiwi 120 + yoghurt 170 (afternoon)' },
  { day: 'Fri', breakfast: 'Overnight oats 65, apple 140, walnuts 25, milk 250', lunch: 'Quinoa 170, lentils 120, parsley 25, tomato 100, cucumber 100, lemon 20, oil 15 (to go)', dinner: 'Cod 150, baked potato 250, spinach 120, carrots 100, oil 15', extra: 'Blueberries 120 + yoghurt 170 (afternoon)' },
  { day: 'Sat', breakfast: 'Egg 100, mushrooms 100, tomato 100, oil 10, rye bread 80, milk 250', lunch: 'White beans 100, feta 40, pita 80, cucumber 100, tomato 100, tahini 20', dinner: 'Chickpeas 110, aubergine 150, tomato 120, onion 40, brown rice 175, oil 10', extra: 'Orange 160 + yoghurt 170 (with lunch)' },
  { day: 'Sun', breakfast: 'Oats 65, banana 100, walnuts 25, milk 250', lunch: 'Trout 140, quinoa 200, green beans 150, lemon 15, oil 15', dinner: 'Chicken 110, brown rice 200, bok choy 150, carrots 100, oil 10', extra: 'Raspberries 120 + yoghurt 170 (with lunch)' },
]);

export const DAILY_NUTRITION_ESTIMATES_AB = Object.freeze([
  { day: 'Mon', kcalA: 1930, kcalB: 1890, proA: 104, proB: 95, carbA: 241, carbB: 256, fatA: 66, fatB: 61, satA: 14.5, satB: 11.1, fibA: 40, fibB: 42, caA: 1030, caB: 960, feA: 16.6, feB: 15.0, naA: 1450, naB: 800 },
  { day: 'Tue', kcalA: 2020, kcalB: 2020, proA: 117, proB: 117, carbA: 225, carbB: 225, fatA: 77, fatB: 77, satA: 14.3, satB: 14.3, fibA: 40, fibB: 40, caA: 1010, caB: 1010, feA: 13.2, feB: 13.2, naA: 580, naB: 580 },
  { day: 'Wed', kcalA: 1980, kcalB: 2020, proA: 106, proB: 75, carbA: 235, carbB: 282, fatA: 75, fatB: 73, satA: 16.1, satB: 18.2, fibA: 40, fibB: 47, caA: 940, caB: 1270, feA: 18.0, feB: 15.8, naA: 1050, naB: 1530 },
  { day: 'Thu', kcalA: 1950, kcalB: 1950, proA: 109, proB: 106, carbA: 240, carbB: 262, fatA: 68, fatB: 61, satA: 15.8, satB: 14.7, fibA: 47, fibB: 49, caA: 1390, caB: 1400, feA: 17.8, feB: 18.4, naA: 950, naB: 1440 },
  { day: 'Fri', kcalA: 1860, kcalB: 1870, proA: 105, proB: 96, carbA: 227, carbB: 245, fatA: 64, fatB: 63, satA: 13.5, satB: 10.7, fibA: 41, fibB: 43, caA: 1120, caB: 1060, feA: 21.5, feB: 21.1, naA: 1170, naB: 560 },
  { day: 'Sat', kcalA: 1970, kcalB: 1970, proA: 110, proB: 85, carbA: 252, carbB: 273, fatA: 64, fatB: 66, satA: 14.1, satB: 17.9, fibA: 38, fibB: 48, caA: 1070, caB: 1290, feA: 17.7, feB: 18.3, naA: 1370, naB: 1690 },
  { day: 'Sun', kcalA: 2010, kcalB: 2010, proA: 120, proB: 120, carbA: 227, carbB: 227, fatA: 73, fatB: 73, satA: 13.7, satB: 13.7, fibA: 37, fibB: 37, caA: 1050, caB: 1050, feA: 13.6, feB: 13.6, naA: 540, naB: 540 },
]);

export const WEDNESDAY_PROTEIN_ADJUSTMENT = Object.freeze({
  asWritten: { label: 'Keep Wednesday as written', desc: 'Dinner: 220 g cooked brown rice + aubergine, tomato, hummus & olive oil.', kcal: 2020, proteinG: 75, fatG: 73 },
  alternative: { label: 'Higher-protein alternative (optional)', desc: 'Dinner: 95 g cooked brown rice + 100 g hard-boiled egg (~2 eggs). Keep other ingredients.', kcal: 2020, proteinG: 84, fatG: 82 },
  deltaNote: 'Adds ~9 g protein and ~9 g fat while reducing carbohydrate by ~31 g. Non-genetic adjustment — confirm egg suitability and individual target.',
});

export const USDA_FDC_IDS = Object.freeze([
  ['Almonds', 170567], ['Apple', 171688], ['Atlantic salmon', 175168], ['Avocado', 171705],
  ['Baked potato', 170093], ['Banana', 173944], ['Blueberries', 171711], ['Bok choy', 170391],
  ['Broccoli', 169967], ['Brown rice, cooked', 169704], ['Carrots', 170394], ['Chia', 170554],
  ['Chicken breast', 171477], ['Chickpeas', 173757], ['Cod', 171956], ['Cooked aubergine', 169229],
  ['Cooked spinach', 168463], ['Courgette', 169292], ['Cucumber', 168409], ['English walnuts', 170187],
  ['Fennel', 169385], ['Feta', 173420], ['Fortified 1% milk', 170872], ['Green beans', 169141],
  ['Hard-boiled egg', 173424], ['Homemade hummus', 172454], ['Kale', 169238], ['Kiwi', 168153],
  ['Lean sirloin', 173050], ['Lemon juice', 167747], ['Lentils', 172421], ['Low-fat plain yoghurt', 170886],
  ['Mushrooms', 169252], ['Navy beans', 173746], ['Oats, dry', 173904], ['Olive oil', 171413],
  ['Onion, raw', 170000], ['Orange', 169097], ['Parsley', 170416], ['Pear', 169118],
  ['Quinoa', 168917], ['Radish', 169276], ['Rainbow trout', 173718], ['Raspberries', 167755],
  ['Raw red pepper', 170108], ['Raw spinach', 168462], ['Rocket', 169387], ['Rye bread', 172684],
  ['Sea bass', 173694], ['Strawberries', 167762], ['Sweet potato', 168483], ['Tahini', 170189],
  ['Tomato, raw', 170457], ['Turkey breast', 174516], ['Wholewheat pita', 174916],
]);

export const TWENTY_EVIDENCE_REFERENCES = Object.freeze([
  { num: '01', source: 'WHO · Healthy diet', note: 'General food patterns, variety, sugars and salt.' },
  { num: '02', source: 'Gardner et al. · DIETFITS, JAMA', note: 'No significant genotype-diet interaction for 12-month weight change (P = 0.20).' },
  { num: '03', source: 'American Heart Association', note: 'General heart-healthy dietary patterns and fat choices.' },
  { num: '04', source: 'NIDDK · Lactose intolerance', note: 'Individual tolerance and dietary options.' },
  { num: '05', source: 'NIDDK · Coeliac disease', note: 'Gluten exposure during testing and dietary management after diagnosis.' },
  { num: '06', source: 'Reese et al. · Histamine guideline', note: 'Limits of DAO testing and risks of unnecessary exclusions.' },
  { num: '07', source: 'NIDDK · Living with diabetes', note: 'Individualised meal planning and care-team guidance.' },
  { num: '08', source: 'NIH · Office of Dietary Supplements', note: 'Nutrient fact sheets, food sources and interactions.' },
  { num: '09', source: 'CDC · MTHFR and folic acid', note: 'Common MTHFR variants do not justify avoiding folic acid.' },
  { num: '10', source: 'MedlinePlus · Homocysteine', note: 'Interpreting measured levels and causes of elevation.' },
  { num: '11', source: 'Nutrition Reviews · Caffeine genetics', note: 'Caffeine and anxiety associations vary; no personal threshold derived.' },
  { num: '12', source: 'Academy of Nutrition and Dietetics', note: 'Limited evidence for adding genetic testing to routine nutrition care.' },
  { num: '13', source: 'Stutzmann et al. · Snacking', note: 'European cohorts; questionnaire-based snacking near MC4R.' },
  { num: '14', source: 'Álvarez-Martín et al. · Appetite', note: 'Model-dependent appetite association; no clear energy intake link.' },
  { num: '15', source: 'Søberg et al. · Sweet foods', note: 'Inter99 cohort; FGF21 region associated with sweet intake.' },
  { num: '16', source: 'Rogers et al. · Caffeine', note: 'Controlled study of ADORA2A and caffeine-related anxiety.' },
  { num: '17', source: 'Major et al. · Vitamin E', note: '3 variants explained 3.4% residual variance in male smokers.' },
  { num: '18', source: 'Celis-Morales et al. · Food4Me', note: 'No extra overall benefit from adding genotype to personalised advice.' },
  { num: '19', source: 'FDA · Caffeine in drinks', note: 'Decaffeinated drinks may still contain some caffeine.' },
  { num: '20', source: 'FDA · Food allergies', note: 'Ingredient and allergen labels are essential to safe choices.' },
]);
