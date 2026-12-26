/**
 * buildDietaryCompatibilityMatrixV3.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure ESM engine for Atlas / 24Genetics **V3 (Dietary Compatibility Matrix)**.
 * Zero React / Firebase / Next.js dependencies — shared identically by Online
 * portals and PDF generators.
 *
 * Reuses `buildDnaReportViewModel(..., { version: 'v2' })` as its scientific
 * foundation and adds:
 *   - Operational labels (`ASK` / `CONTEXT` / `REVIEW` — ZERO points or risk %)
 *   - Plan A (no questionnaire) vs. Plan B (5 optional preference answers)
 *   - Automatic daily nutrition alerts (protein drop >= 15 g, fibre >= 45 g)
 *   - 17 food families + kitchen checks, 55 USDA FDC IDs, 20 evidence refs
 */
import { buildDnaReportViewModel } from './buildDnaReportViewModel.js';
import { generateWeeklyPlansV3 } from './weeklyPlanEngineV3.js';
import {
  ACTION_LABELS,
  FIVE_OPTIONAL_QUESTIONS,
  SEVENTEEN_FOOD_FAMILIES,
  TWENTY_EVIDENCE_REFERENCES,
} from '../../data/genomics/dietaryMatrixDataV3.js';

const REVIEW_TRAIT_IDS = new Set([
  'celiac_disease',
  'dao_activity',
  'type_1_diabetes',
  'type_2_diabetes',
  'hypothyroidism',
  'iron_deficiency_anemia',
  'homocysteine',
  'vitamin_e',
]);

const ASK_DOMAIN_CANDIDATE_IDS = new Set([
  'overweight_tendency',
  'early_onset_overweight',
  'emotional_eating_snacking',
  'snacking',
  'sweet_foods',
  'fat_intake',
  'caffeine_consumption',
  'caffeine_anxiety',
]);

function classifyActionLabel(card) {
  if (REVIEW_TRAIT_IDS.has(card.id)) return 'REVIEW';
  // Only tag as ASK when the genetic result actually indicates a non-neutral / notable tendency
  if (ASK_DOMAIN_CANDIDATE_IDS.has(card.id) && card.assessed && card.category5 !== 3) {
    return 'ASK';
  }
  return 'CONTEXT';
}

function buildNutritionQuestion(card, action) {
  if (action === 'REVIEW') {
    return 'Confirm clinical status, lab results, medications or supplements with the care team.';
  }
  if (card.id === 'overweight_tendency') return 'Would portion choices or help planning meals be useful?';
  if (card.id === 'emotional_eating_snacking') return 'Does stress change when you eat, or would a planned snack help?';
  if (card.id === 'fat_intake') return 'What fats do you usually cook with or include in meals?';
  if (card.id === 'caffeine_consumption') return 'What caffeinated drinks do you actually have and how often?';
  if (card.id === 'caffeine_anxiety') return 'Does caffeine make you anxious? Would you prefer a caffeine-free option?';
  if (card.id === 'lactose_digestion') return 'Do milk or other dairy products cause symptoms?';
  if (card.domain === 'Diet Effectiveness') return 'Which foods and meal styles do you genuinely enjoy and sustain?';
  return 'Review only if relevant to the client’s goals and routine.';
}

function buildWeeklyDecision(card, action, hasPreferences) {
  if (action === 'REVIEW') {
    return 'Keep ordinary balanced meals in place; follow any confirmed medical/dietary instruction.';
  }
  if (card.id === 'caffeine_anxiety' && action === 'ASK') {
    return hasPreferences
      ? 'Offer plain rooibos alongside water as requested. Confirm the blend.'
      : 'Make water available. Ask about symptoms; do not prescribe a caffeine cutoff.';
  }
  if (card.id === 'emotional_eating_snacking' && action === 'ASK') {
    return hasPreferences
      ? 'Move existing fruit + 170 g yoghurt to weekday afternoons (count once).'
      : 'Include fruit + 170 g plain yoghurt with lunch as a flexible option.';
  }
  if (card.id === 'fat_intake' && action === 'ASK') {
    return 'Check actual intake. Include measured olive oil, avocado or nuts where suitable.';
  }
  return 'Use ordinary nutrition guidance and adjust portions to the assessment.';
}

function computeNutritionReviewAlerts(dailyRows = []) {
  const alerts = [];
  for (const row of dailyRows) {
    const proDrop = row.proA - row.proB;
    if (proDrop >= 15) {
      alerts.push({
        day: row.day,
        type: 'protein_drop',
        message: `${row.day}: protein changes from ${row.proA} g (Plan A) to ${row.proB} g (Plan B) while energy stays similar (${row.kcalA}/${row.kcalB} kcal). Verify against individual target.`,
      });
    }
    if (row.fibB >= 45) {
      alerts.push({
        day: row.day,
        type: 'high_fibre',
        message: `${row.day}: Plan B reaches ~${row.fibB} g fibre. Review tolerance, usual intake and fluids.`,
      });
    }
  }
  return alerts;
}

export function buildDietaryCompatibilityMatrixV3(
  report = {},
  { audience = 'patient', lang = 'en', preferences = null, allergies = null } = {}
) {
  const v2 = buildDnaReportViewModel(report, { version: 'v2', audience, lang });
  const hasPreferences = Boolean(preferences && Object.values(preferences).some(Boolean));
  const selectedPlan = hasPreferences ? 'B' : 'A';

  const matrixRows = v2.geneticFindings.map((card) => {
    const actionKey = classifyActionLabel(card);
    return {
      ...card,
      actionKey,
      actionMeta: ACTION_LABELS[actionKey],
      askIfRelevant: buildNutritionQuestion(card, actionKey),
      weeklyPlanDecision: buildWeeklyDecision(card, actionKey, hasPreferences),
      interpretationLimit: card.note || 'Source table omits rsID/effect allele; use written finding only.',
    };
  });

  // Dynamically derive dietary safety flags from explicit allergies / confirmed intolerances
  const lactoseCard = matrixRows.find((r) => r.id === 'lactose_digestion');
  const resolvedAllergies = {
    lactoseFree: Boolean(allergies?.lactoseFree || allergies?.dairyFree || (lactoseCard?.assessed && lactoseCard.category5 <= 2)),
    glutenFree: Boolean(allergies?.glutenFree),
    nutFree: Boolean(allergies?.nutFree),
  };

  const weekly = generateWeeklyPlansV3({
    preferences: hasPreferences ? preferences : null,
    allergies: resolvedAllergies,
  });

  const actionCounts = {
    ASK: matrixRows.filter((r) => r.actionKey === 'ASK').length,
    CONTEXT: matrixRows.filter((r) => r.actionKey === 'CONTEXT').length,
    REVIEW: matrixRows.filter((r) => r.actionKey === 'REVIEW').length,
  };

  // Compute weekly means live from calculated daily totals
  const avg = (key) =>
    Math.round(
      weekly.dailyEstimatesAB.reduce((acc, r) => acc + Number(r[key] || 0), 0) /
        weekly.dailyEstimatesAB.length
    );

  const weeklyMeans = {
    kcalA: avg('kcalA'),
    kcalB: avg('kcalB'),
    proA: avg('proA'),
    proB: avg('proB'),
    carbA: avg('carbA'),
    carbB: avg('carbB'),
    fatA: avg('fatA'),
    fatB: avg('fatB'),
    fibA: avg('fibA'),
    fibB: avg('fibB'),
    caA: avg('caA'),
    caB: avg('caB'),
    naA: avg('naA'),
    naB: avg('naB'),
  };

  return {
    version: 'v3',
    audience: v2.audience,
    lang: v2.lang,
    meta: {
      ...v2.meta,
      selectedPlan,
      hasPreferences,
      actionCounts,
      appliedSafetyFlags: resolvedAllergies,
      isLiveComputed: true,
    },
    actionLabels: ACTION_LABELS,
    scopeNotice:
      'Genetics alone cannot prescribe a meal plan. Labels (ASK / CONTEXT / REVIEW) carry no points and do not grade genetic risk. Every weekly menu and daily nutrition total is computed live from USDA per-100 g reference data.',
    matrixRows,
    optionalQuestions: FIVE_OPTIONAL_QUESTIONS,
    activePreferences: hasPreferences ? preferences : null,
    foodFamilies: SEVENTEEN_FOOD_FAMILIES,
    planAWeek: weekly.planAWeek,
    planBWeek: weekly.planBWeek,
    dailyEstimatesAB: weekly.dailyEstimatesAB,
    weeklyMeans,
    reviewAlerts: computeNutritionReviewAlerts(weekly.dailyEstimatesAB),
    wednesdayAdjustment: weekly.wednesdayAdjustment,
    usdaFdcIds: weekly.usdaFdcIds,
    evidenceReferences: TWENTY_EVIDENCE_REFERENCES,
    generalNutritionGuidance: v2.generalNutritionGuidance,
    preApprovalChecklist: [
      'Client & safety: confirm goals, medical advice, medicines, allergies, tolerances and cultural needs. Preferences never override restrictions.',
      'Kitchen: verify recipe version, cooked yield, allergens, cross-contact, substitutions and cold storage.',
      'Nutrient coverage: compare each day against assessed requirements (including vitamin D, B12, iodine and folate).',
      'Acceptability: confirm meal times, portions, cost, preparation and access. Review after Week 1.',
    ],
  };
}
