import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  ALLOWED_24GENOMICS_DIET_GENES,
  normalize24gGenotypes,
  evaluate24gDietEffectiveness,
  evaluate24gWeightReboundRisk,
} from '../src/data/genomics/dietReboundEngine24g.js';
import {
  DEFAULT_HOSSAM_GENOTYPES,
  WAFA_BURUD_GENOTYPES,
  ARSHIYA_GENOTYPES,
  evaluateNutrigenomicProfile,
} from '../src/data/genomics/clinicalNutrigenomicEngine.js';

const FAGRON_EXCLUSIVE_GENES = [
  'ADIPOQ',
  'KCTD10',
  'MMAB',
  'APOA2',
  'LEPR',
  'ACSL5',
  'ADRB2',
  'GHSR',
  'SH2B1',
];

test('24Genomics engine strictly excludes all Fagron NutriGen-exclusive genes from source & outputs', () => {
  const engineSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/data/genomics/dietReboundEngine24g.js'),
    'utf8'
  );
  for (const gene of FAGRON_EXCLUSIVE_GENES) {
    assert.equal(
      new RegExp(`\\b${gene}\\b`).test(engineSrc),
      false,
      `dietReboundEngine24g.js must never reference Fagron-exclusive gene ${gene}`
    );
  }

  const normalized = normalize24gGenotypes({
    FTO_rs9939609: 'AC',
    IRS1_rs1801278: 'TT',
    PPARG_rs1801282: 'CC',
    ADIPOQ: 'GG',
    LEPR: 'AA',
  });
  assert.deepEqual(Object.keys(normalized).sort(), [...ALLOWED_24GENOMICS_DIET_GENES].sort());
  for (const gene of FAGRON_EXCLUSIVE_GENES) {
    assert.equal(gene in normalized, false);
  }
});

test('Hossam G000943554: produces expected Mediterranean > Low-Carb > Low-Calorie > Low-Fat ranking and High Rebound Risk', () => {
  const diet = evaluate24gDietEffectiveness(DEFAULT_HOSSAM_GENOTYPES);
  const rebound = evaluate24gWeightReboundRisk(DEFAULT_HOSSAM_GENOTYPES);

  assert.equal(diet.byId.mediterranean.scorePercent, 90);
  assert.equal(diet.byId.lowCarb.scorePercent, 72);
  assert.equal(diet.byId.lowCalorie.scorePercent, 62);
  assert.equal(diet.byId.lowFat.scorePercent, 36);
  assert.equal(diet.recommendedDiet.primary.id, 'mediterranean');
  assert.equal(diet.recommendedDiet.bestRestrictive.id, 'lowCarb');
  assert.equal(diet.recommendedDiet.avoidedDiet.id, 'lowFat');

  assert.equal(rebound.riskPercent, 88);
  assert.equal(rebound.tier, 'high');
});

test('Arshiya G001321423 & Wafa G000943568 & protective baseline remain deterministic within [12, 95]', () => {
  const arshiyaDiet = evaluate24gDietEffectiveness(ARSHIYA_GENOTYPES);
  const arshiyaRebound = evaluate24gWeightReboundRisk(ARSHIYA_GENOTYPES);
  assert.ok(arshiyaDiet.byId.lowFat.scorePercent >= 75, 'Arshiya IRS1 CC should show high Low-Fat efficacy');
  assert.ok(arshiyaDiet.byId.lowCarb.scorePercent < arshiyaDiet.byId.lowFat.scorePercent);
  assert.equal(arshiyaRebound.tier, 'medium_high');

  const wafaRebound = evaluate24gWeightReboundRisk(WAFA_BURUD_GENOTYPES);
  assert.ok(wafaRebound.riskPercent >= 55 && wafaRebound.riskPercent <= 74);
  assert.equal(wafaRebound.tier, 'medium_high');

  const lowRisk = evaluate24gWeightReboundRisk({
    FTO: 'TT',
    MC4R: 'TT',
    CLOCK: 'GG',
    TAS2R38: 'AA',
    FUT1: 'GG',
    IRS1: 'CC',
    PPARG: 'CC',
  });
  assert.ok(lowRisk.riskPercent < 35);
  assert.equal(lowRisk.tier, 'low');
});

test('evaluateNutrigenomicProfile integrates 24Genomics Diet Effectiveness & Weight Rebound Risk cleanly', () => {
  const plan = evaluateNutrigenomicProfile({ sampleCode: 'G000943554' });
  assert.ok(plan.dietEffectivenessProfile);
  assert.ok(plan.weightReboundProfile);
  assert.equal(plan.dietEffectivenessProfile.diets.length, 4);
  for (const d of plan.dietEffectivenessProfile.diets) {
    assert.ok(d.scorePercent >= 15 && d.scorePercent <= 95);
  }
  assert.ok(plan.weightReboundProfile.riskPercent >= 12 && plan.weightReboundProfile.riskPercent <= 95);
});
