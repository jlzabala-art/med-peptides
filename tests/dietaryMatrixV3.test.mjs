import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDietaryCompatibilityMatrixV3 } from '../src/lib/genomics/buildDietaryCompatibilityMatrixV3.js';

const SAMPLE_FIXTURE = {
  sampleId: 'G000943554',
  patientName: 'Mr. Hossam',
  nativeTraits: {
    diet_mediterranean: { category5: 3 },
    diet_high_protein: { category5: 3 },
    diet_low_carb: { category5: 3 },
    diet_low_fat: { category5: 3 },
    folate: { category5: 5 },
    homocysteine: { category5: 1 },
    overweight: { category5: 1 },
    emotional_eating: { category5: 1 },
    fat_intake: { category5: 5 },
    caffeine_consumption: { category5: 5 },
    caffeine_anxiety: { category5: 1 },
    lactose: { category5: 3 },
    vitamin_e: { category5: 1 },
    celiac: { category5: 3 },
    dao: { category5: 3 },
    type_2_diabetes: { category5: 3 },
    hypothyroidism: { category5: 3 },
    anemia: { category5: 3 },
  },
};

test('V3 matrix defaults to Plan A without questionnaire and switches to Plan B with answers', () => {
  const planA = buildDietaryCompatibilityMatrixV3(SAMPLE_FIXTURE, { audience: 'patient' });
  assert.equal(planA.version, 'v3');
  assert.equal(planA.meta.selectedPlan, 'A');
  assert.equal(planA.meta.hasPreferences, false);

  const planB = buildDietaryCompatibilityMatrixV3(SAMPLE_FIXTURE, {
    audience: 'nutritionist',
    preferences: { breakfast: 'Overnight oats', weeklyPattern: '2 meat-free days' },
  });
  assert.equal(planB.meta.selectedPlan, 'B');
  assert.equal(planB.meta.hasPreferences, true);
  assert.equal(planB.foodFamilies.length, 17);
  assert.equal(planB.optionalQuestions.length, 5);
  assert.ok(planB.usdaFdcIds.length >= 55);
  assert.equal(planB.evidenceReferences.length, 20);
});

test('V3 matrix computes Wednesday protein drop and live alternative from USDA per-100g math', () => {
  const m = buildDietaryCompatibilityMatrixV3(SAMPLE_FIXTURE, {
    audience: 'nutritionist',
    preferences: { breakfast: 'Overnight oats', weeklyPattern: '2 meat-free days' },
  });
  assert.equal(m.meta.isLiveComputed, true);
  const wedAlert = m.reviewAlerts.find((a) => a.day === 'Wed' && a.type === 'protein_drop');
  assert.ok(wedAlert);
  assert.ok(m.wednesdayAdjustment.alternative.proteinG > m.wednesdayAdjustment.asWritten.proteinG);
});

test('V3 dynamically swaps lactose/gluten/nut ingredients for different patients', () => {
  const lf = buildDietaryCompatibilityMatrixV3(
    {
      sampleId: 'LF-001',
      nativeTraits: { lactose: { category5: 1 } },
    },
    { audience: 'patient', allergies: { glutenFree: true, nutFree: true } }
  );
  assert.equal(lf.meta.appliedSafetyFlags.lactoseFree, true);
  assert.equal(lf.meta.appliedSafetyFlags.glutenFree, true);
  assert.equal(lf.meta.appliedSafetyFlags.nutFree, true);
  const monBreakfast = lf.planAWeek[0].breakfast;
  assert.ok(!/rye bread|almonds/i.test(monBreakfast));
  assert.ok(/Fortified almond\/oat drink/i.test(monBreakfast));
});

test('V3 action labels carry zero points and separate ASK / CONTEXT / REVIEW dynamically', () => {
  const m = buildDietaryCompatibilityMatrixV3(SAMPLE_FIXTURE, { audience: 'nutritionist' });
  const { ASK, CONTEXT, REVIEW } = m.meta.actionCounts;
  assert.ok(ASK > 0);
  assert.ok(CONTEXT > 0);
  assert.ok(REVIEW > 0);
  assert.equal(ASK + CONTEXT + REVIEW, m.matrixRows.length);

  // Neutral synthetic patient gets zero ASK tags on neutral traits
  const neutral = buildDietaryCompatibilityMatrixV3(
    {
      sampleId: 'NEUTRAL-001',
      nativeTraits: {
        overweight: { category5: 3 },
        fat_intake: { category5: 3 },
        caffeine_consumption: { category5: 3 },
        caffeine_anxiety: { category5: 3 },
      },
    },
    { audience: 'patient' }
  );
  assert.equal(neutral.meta.actionCounts.ASK, 0);
});
