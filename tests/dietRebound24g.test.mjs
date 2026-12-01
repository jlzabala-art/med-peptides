import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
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

test('DNA Patient Portal & Labels Rail GCP UX guards: zero colliding TopBar switchers, zero OS emoji nav icons, symmetric 4-col roadmap', () => {
  const dnaPortalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/PatientDnaPortalClient.jsx'),
    'utf8'
  );
  assert.equal(dnaPortalSrc.includes('<PortalContextSwitcher'), false);
  assert.equal(dnaPortalSrc.includes('<NominalWelcomeBanner'), false);
  const chaptersBlock = dnaPortalSrc.match(/const CHAPTERS = \[[\s\S]*?\];/)?.[0] || '';
  assert.ok(chaptersBlock.length > 0, 'CHAPTERS array must exist');
  for (const emoji of ['🧬', '🌍', '🥗', '📅', '🛒', '💊', '📥']) {
    assert.equal(chaptersBlock.includes(emoji), false, `CHAPTERS must not use OS emoji ${emoji}`);
  }

  const roadmapSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaReportRoadmap.jsx'),
    'utf8'
  );
  assert.equal(roadmapSrc.includes('dna-roadmap-grid'), true);
  assert.equal(roadmapSrc.includes("onSelectSection?.('priorities')"), true);
  for (const emoji of ['👤', '🛒', '👨‍🍳', '💊']) {
    assert.equal(roadmapSrc.includes(emoji), false, `Roadmap must not use OS emoji ${emoji}`);
  }

  const b2bMenuSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/shared/B2BUniversalMenu.jsx'),
    'utf8'
  );
  assert.equal(b2bMenuSrc.includes("!pathname.startsWith('/labels')"), true);

  const labelsClientSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/labels/LabelsPageClient.jsx'),
    'utf8'
  );
  assert.equal(labelsClientSrc.includes('pls-rail-facet-btn'), false);
  assert.equal(labelsClientSrc.includes('returnToWorklistIfOpen'), true);
});

test('DNA Patient Portal Mobile-First UX guards: 56px non-wrapping TopBar, iOS safe-area dock, cards mobileView, 16px mobile inputs', () => {
  const dnaPortalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/app/patient/dna-report/PatientDnaPortalClient.jsx'),
    'utf8'
  );
  assert.equal(dnaPortalSrc.includes('env(safe-area-inset-bottom'), true);
  assert.equal(dnaPortalSrc.includes('Patient PDF (11p)'), true);
  assert.equal(/\.dna-topbar-inner\s*\{[^}]*flex-wrap:\s*wrap/.test(dnaPortalSrc), false);
  assert.equal(dnaPortalSrc.includes('font-size: 16px !important'), true);

  const rxSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaCompoundingPrescription.jsx'),
    'utf8'
  );
  assert.equal(rxSrc.includes('mobileView="cards"'), true);
  assert.equal(rxSrc.includes('mobileView="scroll"'), false);
  assert.equal(rxSrc.includes("gridTemplateColumns: '1.2fr 1fr'"), false);

  const grocerySrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaGroceryChecklist.jsx'),
    'utf8'
  );
  assert.equal(grocerySrc.includes("minHeight: '44px'"), true);

  const foodMatrixSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/patient/dna/DnaFoodMatrixSection.jsx'),
    'utf8'
  );
  assert.equal(foodMatrixSrc.includes('Boolean(checkedGroceryItems[food.nameEn])'), true);
});
