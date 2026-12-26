import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDnaReportViewModel,
  normalizeToCategory5,
  FIVE_POINT_SCALE,
} from '../src/lib/genomics/buildDnaReportViewModel.js';

const HOSSAM_AUDIT_FIXTURE = {
  sampleId: 'G000943554',
  patientName: 'Mr. Hossam',
  doctor: 'Dr. Sajid Burud',
  clinic: 'Transcend Healthcare',
  nativeTraits: {
    diet_mediterranean: { category5: 3, writtenFinding: 'Average tendency to maintain weight on this diet.' },
    diet_high_protein: { category5: 3, writtenFinding: 'Average response to a protein-rich diet.' },
    diet_low_carb: { category5: 3, writtenFinding: 'No special tendency to lose weight on this diet.' },
    diet_low_fat: { category5: 3, writtenFinding: 'Average tendency to lose weight on this diet.' },
    folate: { category5: 5, writtenFinding: 'Based on your genotype, you are not predisposed to have a vitamin B9 deficiency.' },
    homocysteine: { category5: 1, writtenFinding: 'Based on your genotype, you are predisposed to have high levels of homocysteine.' },
    overweight: { category5: 1, writtenFinding: 'Higher tendency to overweight, including early onset.' },
    weight_loss: { category5: 3, writtenFinding: 'Average weight-loss tendency.' },
    lactose: { category5: 3, writtenFinding: 'Your genetic tendency to digest lactose is average.' },
    vitamin_e: { category5: 1, writtenFinding: 'You may be more prone to unusual vitamin E levels after taking supplements.' },
    caffeine_consumption: { category5: 5, writtenFinding: 'Your tendency to consume caffeine may be lower than average.' },
    caffeine_anxiety: { category5: 1, writtenFinding: 'You may be more likely than average to feel anxious after caffeine.' },
    low_iron: { category5: 5, writtenFinding: 'No increased tendency to low iron.' },
    iron_deficiency_anemia: { category5: 3, writtenFinding: 'Average tendency to iron deficiency anemia.' },
  },
};

test('FIVE_POINT_SCALE matches 24Genetics 1..5 categories and rejects percentages', () => {
  assert.equal(FIVE_POINT_SCALE.length, 5);
  assert.equal(normalizeToCategory5(1), 1);
  assert.equal(normalizeToCategory5(5), 5);
  assert.equal(normalizeToCategory5(90), null); // never convert % to points
  assert.equal(normalizeToCategory5(24), null);
  assert.equal(normalizeToCategory5('Not assessed'), null);
});

test('V2 patient ViewModel fixes all Yusuf Hamadeh audit discrepancies on G000943554', () => {
  const vm = buildDnaReportViewModel(HOSSAM_AUDIT_FIXTURE, { version: 'v2', audience: 'patient', lang: 'en' });
  assert.equal(vm.version, 'v2');
  assert.equal(vm.isScientificAuditV2, true);
  assert.equal(vm.nutritionistAudit, undefined);

  const byId = Object.fromEntries(vm.geneticFindings.map((c) => [c.id, c]));

  // Diets: 4 evaluated neutral, Low-calorie weight loss NOT assessed
  assert.equal(byId.diet_mediterranean.category5, 3);
  assert.equal(byId.diet_high_protein.category5, 3);
  assert.equal(byId.diet_low_carb.category5, 3);
  assert.equal(byId.diet_low_fat.category5, 3);
  assert.equal(byId.diet_low_calorie.assessed, false);
  assert.equal(byId.diet_low_calorie.category5, null);

  // MTHFR separated: Folate favorable vs Homocysteine unfavorable
  assert.equal(byId.vitamin_b9_folate.category5, 5);
  assert.equal(byId.homocysteine.category5, 1);

  // Unassessed outcomes stay blank
  assert.equal(byId.weight_regain.assessed, false);
  assert.equal(byId.exercise_response.assessed, false);

  // Caffeine split into 2 cards
  assert.equal(byId.caffeine_consumption.category5, 5);
  assert.equal(byId.caffeine_anxiety.category5, 1);

  // Lactose & Vitamin E exact categorical results
  assert.equal(byId.lactose_digestion.category5, 3);
  assert.equal(byId.vitamin_e.category5, 1);

  // Iron vs anemia separated
  assert.equal(byId.low_iron.category5, 5);
  assert.equal(byId.iron_deficiency_anemia.category5, 3);

  // Guidance is strictly separated
  assert.ok(Array.isArray(vm.generalNutritionGuidance) && vm.generalNutritionGuidance.length >= 3);
});

test('V2 nutritionist ViewModel exposes audit metadata, row counts, and removed claims', () => {
  const vm = buildDnaReportViewModel(HOSSAM_AUDIT_FIXTURE, { version: 'v2', audience: 'nutritionist', lang: 'en' });
  assert.equal(vm.audience, 'nutritionist');
  assert.ok(vm.nutritionistAudit);
  assert.equal(vm.nutritionistAudit.printedRowCounts.type2Diabetes, 31);
  assert.equal(vm.nutritionistAudit.printedRowCounts.hdlCholesterol, 16);
  assert.ok(vm.nutritionistAudit.unverifiedClaimsRemoved.length >= 6);
});

test('V2 ViewModel generalizes cleanly to synthetic opposite patient with zero Hossam leakage', () => {
  const synth = {
    sampleId: 'SYNTH-001',
    patientName: 'Synthetic Test',
    nativeTraits: {
      diet_mediterranean: { category5: 5, writtenFinding: 'Favorable response to Mediterranean diet.' },
      folate: { category5: 1, writtenFinding: 'Predisposed to low folate.' },
      homocysteine: { category5: 3, writtenFinding: 'Average homocysteine levels.' },
      lactose: { category5: 1, writtenFinding: 'Reduced lactose digestion tendency.' },
      caffeine_consumption: { category5: 2, writtenFinding: 'Slightly higher caffeine intake tendency.' },
      caffeine_anxiety: { category5: 5, writtenFinding: 'Low tendency for anxiety after caffeine.' },
    },
  };
  const vm = buildDnaReportViewModel(synth, { version: 'v2', audience: 'patient' });
  const byId = Object.fromEntries(vm.geneticFindings.map((c) => [c.id, c]));

  assert.equal(byId.diet_mediterranean.category5, 5);
  assert.equal(byId.vitamin_b9_folate.category5, 1);
  assert.equal(byId.homocysteine.category5, 3);
  assert.equal(byId.lactose_digestion.category5, 1);
  assert.equal(byId.caffeine_consumption.category5, 2);
  assert.equal(byId.caffeine_anxiety.category5, 5);
});

test('Empty patient report leaves missing outcomes unscored (Not assessed)', () => {
  const vm = buildDnaReportViewModel({ sampleId: 'EMPTY-001', patientName: 'Empty Case' }, { version: 'v2' });
  const byId = Object.fromEntries(vm.geneticFindings.map((c) => [c.id, c]));
  assert.equal(byId.vitamin_b9_folate.assessed, false);
  assert.equal(byId.vitamin_b9_folate.category5, null);
  assert.equal(byId.diet_mediterranean.assessed, false);
  assert.equal(byId.diet_mediterranean.category5, null);
  assert.equal(byId.weight_regain.assessed, false);
});

test('V1 ViewModel preserves legacy mode untouched for side-by-side comparison', () => {
  const vm = buildDnaReportViewModel(HOSSAM_AUDIT_FIXTURE, { version: 'v1', audience: 'patient' });
  assert.equal(vm.version, 'v1');
  assert.equal(vm.isScientificAuditV2, false);
  assert.equal(vm.rawReport.sampleId, 'G000943554');
});
