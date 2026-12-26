/**
 * usdaNutritionTableV3.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure scientific reference table (USDA FoodData Central SR Legacy, per 100 g edible).
 * Contains ZERO patient data and ZERO hardcoded weekly menus — used by
 * `buildDietaryCompatibilityMatrixV3.js` to assemble and calculate any patient's
 * 7-day Plan A / Plan B dynamically.
 */

// [kcal, proteinG, carbG, fatG, satFatG, fibreG, calciumMg, ironMg, sodiumMg, fdcId, tags[]]
export const USDA_FOODS_PER_100G = Object.freeze({
  oats_dry: { name: 'Oats, dry', kcal: 389, pro: 16.9, carb: 66.3, fat: 6.9, sat: 1.2, fib: 10.6, ca: 54, fe: 4.7, na: 2, fdcId: 173904, tags: ['grain'] },
  brown_rice: { name: 'Brown rice, cooked', kcal: 123, pro: 2.7, carb: 25.6, fat: 1.0, sat: 0.2, fib: 1.6, ca: 10, fe: 0.6, na: 4, fdcId: 169704, tags: ['grain', 'gf'] },
  quinoa: { name: 'Quinoa, cooked', kcal: 120, pro: 4.4, carb: 21.3, fat: 1.9, sat: 0.2, fib: 2.8, ca: 17, fe: 1.5, na: 7, fdcId: 168917, tags: ['grain', 'gf'] },
  rye_bread: { name: 'Rye bread', kcal: 259, pro: 8.5, carb: 48.3, fat: 3.3, sat: 0.6, fib: 5.8, ca: 73, fe: 2.8, na: 603, fdcId: 172684, tags: ['grain', 'gluten'] },
  wholewheat_pita: { name: 'Wholewheat pita', kcal: 266, pro: 9.8, carb: 55.0, fat: 1.7, sat: 0.3, fib: 7.4, ca: 15, fe: 2.6, na: 525, fdcId: 174916, tags: ['grain', 'gluten'] },
  baked_potato: { name: 'Baked potato', kcal: 93, pro: 2.5, carb: 21.2, fat: 0.1, sat: 0.0, fib: 2.2, ca: 15, fe: 1.1, na: 10, fdcId: 170093, tags: ['root', 'gf'] },
  sweet_potato: { name: 'Sweet potato', kcal: 90, pro: 2.0, carb: 20.7, fat: 0.2, sat: 0.0, fib: 3.3, ca: 38, fe: 0.7, na: 36, fdcId: 168483, tags: ['root', 'gf'] },

  egg: { name: 'Hard-boiled egg', kcal: 155, pro: 12.6, carb: 1.1, fat: 10.6, sat: 3.3, fib: 0.0, ca: 50, fe: 1.2, na: 124, fdcId: 173424, tags: ['egg', 'gf', 'vegetarian'] },
  chicken: { name: 'Chicken breast', kcal: 165, pro: 31.0, carb: 0.0, fat: 3.6, sat: 1.0, fib: 0.0, ca: 15, fe: 1.0, na: 74, fdcId: 171477, tags: ['meat', 'gf'] },
  turkey: { name: 'Turkey breast', kcal: 147, pro: 29.9, carb: 0.0, fat: 2.1, sat: 0.6, fib: 0.0, ca: 14, fe: 1.4, na: 64, fdcId: 174516, tags: ['meat', 'gf'] },
  lean_beef: { name: 'Lean beef', kcal: 183, pro: 27.6, carb: 0.0, fat: 7.3, sat: 2.8, fib: 0.0, ca: 18, fe: 2.5, na: 56, fdcId: 173050, tags: ['meat', 'gf'] },
  sea_bass: { name: 'Sea bass', kcal: 124, pro: 23.6, carb: 0.0, fat: 2.6, sat: 0.7, fib: 0.0, ca: 13, fe: 0.4, na: 87, fdcId: 173694, tags: ['fish', 'gf'] },
  salmon: { name: 'Atlantic salmon', kcal: 206, pro: 22.1, carb: 0.0, fat: 12.4, sat: 2.5, fib: 0.0, ca: 15, fe: 0.3, na: 61, fdcId: 175168, tags: ['fish', 'gf'] },
  cod: { name: 'Cod', kcal: 105, pro: 22.8, carb: 0.0, fat: 0.9, sat: 0.2, fib: 0.0, ca: 14, fe: 0.5, na: 78, fdcId: 171956, tags: ['fish', 'gf'] },
  trout: { name: 'Rainbow trout', kcal: 150, pro: 21.1, carb: 0.0, fat: 6.6, sat: 1.5, fib: 0.0, ca: 86, fe: 0.4, na: 42, fdcId: 173718, tags: ['fish', 'gf'] },

  lentils: { name: 'Lentils, cooked', kcal: 116, pro: 9.0, carb: 20.1, fat: 0.4, sat: 0.1, fib: 7.9, ca: 19, fe: 3.3, na: 2, fdcId: 172421, tags: ['pulse', 'gf', 'vegetarian'] },
  chickpeas: { name: 'Chickpeas, cooked', kcal: 164, pro: 8.9, carb: 27.4, fat: 2.6, sat: 0.3, fib: 7.6, ca: 49, fe: 2.9, na: 7, fdcId: 173757, tags: ['pulse', 'gf', 'vegetarian'] },
  white_beans: { name: 'Navy beans, cooked', kcal: 140, pro: 8.2, carb: 26.1, fat: 0.6, sat: 0.1, fib: 10.5, ca: 69, fe: 2.4, na: 0, fdcId: 173746, tags: ['pulse', 'gf', 'vegetarian'] },
  hummus: { name: 'Homemade hummus', kcal: 166, pro: 7.9, carb: 14.3, fat: 9.6, sat: 1.4, fib: 6.0, ca: 38, fe: 2.4, na: 379, fdcId: 172454, tags: ['pulse', 'gf', 'vegetarian'] },

  milk: { name: 'Fortified 1% milk', kcal: 42, pro: 3.4, carb: 5.0, fat: 1.0, sat: 0.6, fib: 0.0, ca: 125, fe: 0.0, na: 44, fdcId: 170872, tags: ['dairy', 'lactose', 'gf', 'vegetarian'] },
  lactose_free_milk: { name: 'Fortified almond/oat drink (LF)', kcal: 39, pro: 1.5, carb: 3.2, fat: 1.5, sat: 0.1, fib: 0.5, ca: 120, fe: 0.2, na: 50, fdcId: 174832, tags: ['dairy_alt', 'gf', 'vegetarian'] },
  plain_yoghurt: { name: 'Plain yoghurt', kcal: 63, pro: 5.3, carb: 7.0, fat: 1.6, sat: 1.0, fib: 0.0, ca: 183, fe: 0.1, na: 70, fdcId: 170886, tags: ['dairy', 'lactose', 'gf', 'vegetarian'] },
  lactose_free_yoghurt: { name: 'Unsweetened LF yoghurt', kcal: 60, pro: 4.5, carb: 5.5, fat: 2.0, sat: 0.3, fib: 0.8, ca: 150, fe: 0.2, na: 55, fdcId: 170886, tags: ['dairy_alt', 'gf', 'vegetarian'] },
  feta: { name: 'Feta cheese', kcal: 264, pro: 14.2, carb: 4.1, fat: 21.3, sat: 14.9, fib: 0.0, ca: 493, fe: 0.7, na: 1116, fdcId: 173420, tags: ['dairy', 'lactose', 'gf', 'vegetarian'] },

  olive_oil: { name: 'Olive oil', kcal: 884, pro: 0.0, carb: 0.0, fat: 100.0, sat: 13.8, fib: 0.0, ca: 1, fe: 0.6, na: 2, fdcId: 171413, tags: ['fat', 'gf', 'vegetarian'] },
  avocado: { name: 'Avocado', kcal: 160, pro: 2.0, carb: 8.5, fat: 14.7, sat: 2.1, fib: 6.7, ca: 12, fe: 0.6, na: 7, fdcId: 171705, tags: ['fat', 'gf', 'vegetarian'] },
  almonds: { name: 'Almonds', kcal: 579, pro: 21.2, carb: 21.6, fat: 49.9, sat: 3.8, fib: 12.5, ca: 269, fe: 3.7, na: 1, fdcId: 170567, tags: ['nut', 'gf', 'vegetarian'] },
  walnuts: { name: 'English walnuts', kcal: 654, pro: 15.2, carb: 13.7, fat: 65.2, sat: 6.1, fib: 6.7, ca: 98, fe: 2.9, na: 2, fdcId: 170187, tags: ['nut', 'gf', 'vegetarian'] },
  chia: { name: 'Chia seeds', kcal: 486, pro: 16.5, carb: 42.1, fat: 30.7, sat: 3.3, fib: 34.4, ca: 631, fe: 7.7, na: 16, fdcId: 170554, tags: ['seed', 'gf', 'vegetarian'] },
  tahini: { name: 'Tahini', kcal: 595, pro: 17.0, carb: 21.2, fat: 53.8, sat: 7.5, fib: 9.3, ca: 426, fe: 9.0, na: 115, fdcId: 170189, tags: ['seed', 'gf', 'vegetarian'] },

  spinach: { name: 'Spinach', kcal: 23, pro: 2.9, carb: 3.6, fat: 0.4, sat: 0.1, fib: 2.2, ca: 99, fe: 2.7, na: 79, fdcId: 168462, tags: ['veg', 'gf', 'vegetarian'] },
  rocket: { name: 'Rocket', kcal: 25, pro: 2.6, carb: 3.7, fat: 0.7, sat: 0.1, fib: 1.6, ca: 160, fe: 1.5, na: 27, fdcId: 169387, tags: ['veg', 'gf', 'vegetarian'] },
  kale: { name: 'Kale', kcal: 35, pro: 2.9, carb: 4.4, fat: 1.5, sat: 0.2, fib: 4.1, ca: 254, fe: 1.6, na: 53, fdcId: 169238, tags: ['veg', 'gf', 'vegetarian'] },
  broccoli: { name: 'Broccoli', kcal: 34, pro: 2.8, carb: 6.6, fat: 0.4, sat: 0.0, fib: 2.6, ca: 47, fe: 0.7, na: 33, fdcId: 169967, tags: ['veg', 'gf', 'vegetarian'] },
  courgette: { name: 'Courgette', kcal: 15, pro: 1.1, carb: 2.7, fat: 0.4, sat: 0.1, fib: 1.0, ca: 18, fe: 0.4, na: 3, fdcId: 169292, tags: ['veg', 'gf', 'vegetarian'] },
  carrots: { name: 'Carrots', kcal: 41, pro: 0.9, carb: 9.6, fat: 0.2, sat: 0.0, fib: 2.8, ca: 33, fe: 0.3, na: 69, fdcId: 170394, tags: ['veg', 'gf', 'vegetarian'] },
  tomato: { name: 'Tomato, raw', kcal: 18, pro: 0.9, carb: 3.9, fat: 0.2, sat: 0.0, fib: 1.2, ca: 10, fe: 0.3, na: 5, fdcId: 170457, tags: ['veg', 'gf', 'vegetarian'] },
  cucumber: { name: 'Cucumber', kcal: 15, pro: 0.7, carb: 3.6, fat: 0.1, sat: 0.0, fib: 0.5, ca: 16, fe: 0.3, na: 2, fdcId: 168409, tags: ['veg', 'gf', 'vegetarian'] },
  red_pepper: { name: 'Red pepper', kcal: 31, pro: 1.0, carb: 6.0, fat: 0.3, sat: 0.1, fib: 2.1, ca: 7, fe: 0.4, na: 4, fdcId: 170108, tags: ['veg', 'gf', 'vegetarian'] },
  aubergine: { name: 'Cooked aubergine', kcal: 35, pro: 0.8, carb: 8.7, fat: 0.2, sat: 0.0, fib: 2.5, ca: 6, fe: 0.3, na: 1, fdcId: 169229, tags: ['veg', 'gf', 'vegetarian'] },
  fennel: { name: 'Fennel', kcal: 31, pro: 1.2, carb: 7.3, fat: 0.2, sat: 0.1, fib: 3.1, ca: 49, fe: 0.7, na: 52, fdcId: 169385, tags: ['veg', 'gf', 'vegetarian'] },
  mushrooms: { name: 'Mushrooms', kcal: 22, pro: 3.1, carb: 3.3, fat: 0.3, sat: 0.0, fib: 1.0, ca: 3, fe: 0.5, na: 5, fdcId: 169252, tags: ['veg', 'gf', 'vegetarian'] },
  green_beans: { name: 'Green beans', kcal: 31, pro: 1.8, carb: 7.0, fat: 0.2, sat: 0.0, fib: 2.7, ca: 37, fe: 1.0, na: 6, fdcId: 169141, tags: ['veg', 'gf', 'vegetarian'] },
  bok_choy: { name: 'Bok choy', kcal: 13, pro: 1.5, carb: 2.2, fat: 0.2, sat: 0.0, fib: 1.0, ca: 105, fe: 0.8, na: 65, fdcId: 170391, tags: ['veg', 'gf', 'vegetarian'] },
  onion: { name: 'Onion, raw', kcal: 40, pro: 1.1, carb: 9.3, fat: 0.1, sat: 0.0, fib: 1.7, ca: 23, fe: 0.2, na: 4, fdcId: 170000, tags: ['veg', 'gf', 'vegetarian'] },
  radish: { name: 'Radish', kcal: 16, pro: 0.7, carb: 3.4, fat: 0.1, sat: 0.0, fib: 1.6, ca: 25, fe: 0.3, na: 39, fdcId: 169276, tags: ['veg', 'gf', 'vegetarian'] },
  parsley: { name: 'Parsley', kcal: 36, pro: 3.0, carb: 6.3, fat: 0.8, sat: 0.1, fib: 3.3, ca: 138, fe: 6.2, na: 56, fdcId: 170416, tags: ['veg', 'gf', 'vegetarian'] },
  lemon_juice: { name: 'Lemon juice', kcal: 22, pro: 0.4, carb: 6.9, fat: 0.2, sat: 0.0, fib: 0.3, ca: 6, fe: 0.1, na: 1, fdcId: 167747, tags: ['veg', 'gf', 'vegetarian'] },

  apple: { name: 'Apple', kcal: 52, pro: 0.3, carb: 13.8, fat: 0.2, sat: 0.0, fib: 2.4, ca: 6, fe: 0.1, na: 1, fdcId: 171688, tags: ['fruit', 'gf', 'vegetarian'] },
  pear: { name: 'Pear', kcal: 57, pro: 0.4, carb: 15.2, fat: 0.1, sat: 0.0, fib: 3.1, ca: 9, fe: 0.2, na: 1, fdcId: 169118, tags: ['fruit', 'gf', 'vegetarian'] },
  orange: { name: 'Orange', kcal: 47, pro: 0.9, carb: 11.8, fat: 0.1, sat: 0.0, fib: 2.4, ca: 40, fe: 0.1, na: 0, fdcId: 169097, tags: ['fruit', 'gf', 'vegetarian'] },
  kiwi: { name: 'Kiwi', kcal: 61, pro: 1.1, carb: 14.7, fat: 0.5, sat: 0.0, fib: 3.0, ca: 34, fe: 0.3, na: 3, fdcId: 168153, tags: ['fruit', 'gf', 'vegetarian'] },
  banana: { name: 'Banana', kcal: 89, pro: 1.1, carb: 22.8, fat: 0.3, sat: 0.1, fib: 2.6, ca: 5, fe: 0.3, na: 1, fdcId: 173944, tags: ['fruit', 'gf', 'vegetarian'] },
  blueberries: { name: 'Blueberries', kcal: 57, pro: 0.7, carb: 14.5, fat: 0.3, sat: 0.0, fib: 2.4, ca: 6, fe: 0.3, na: 1, fdcId: 171711, tags: ['fruit', 'gf', 'vegetarian'] },
  strawberries: { name: 'Strawberries', kcal: 32, pro: 0.7, carb: 7.7, fat: 0.3, sat: 0.0, fib: 2.0, ca: 16, fe: 0.4, na: 1, fdcId: 167762, tags: ['fruit', 'gf', 'vegetarian'] },
  raspberries: { name: 'Raspberries', kcal: 52, pro: 1.2, carb: 11.9, fat: 0.7, sat: 0.0, fib: 6.5, ca: 25, fe: 0.7, na: 1, fdcId: 167755, tags: ['fruit', 'gf', 'vegetarian'] },
});
