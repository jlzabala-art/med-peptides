import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateSkinHair24g,
  PRACTICE_MODES,
  EVIDENCE_SOURCES,
  TRICHOTEST_PGX_GAPS_IN_24G_PDF,
} from '../src/data/genomics/skinHairEngine24g.js';
import { generateSkinHairReportPdf } from '../src/lib/pdf/generators/generateSkinHairReportPdf.js';

const RX_DRUG_PATTERNS = /\b(minoxidil|dutasteride|finasteride|spironolactone|espironolactona|17-α-estradiol|latanoprost|clobetasol|triamcinolone|tacrolimus|tretinoin|tretinoína)\b/i;

test('Olivia (356556) aesthetic_clinic mode: zero Rx drugs, prioritizes CAT/APOE/FBXO40/Iron & Koebner alert', () => {
  const report = evaluateSkinHair24g({
    sampleId: '356556',
    practiceMode: PRACTICE_MODES.AESTHETIC_CLINIC,
    lang: 'es',
  });

  assert.equal(report.patient.name, 'Olivia');
  assert.equal(report.patient.gender, 'Female');
  assert.equal(report.summaryStats.totalTraitsEvaluated, 32);
  // Female 24G PDF omits androgenetic_alopecia & freckles
  assert.ok(report.omittedTraits.some((t) => t.key === 'androgenetic_alopecia'));
  assert.ok(report.omittedTraits.some((t) => t.key === 'freckles'));

  // Zero Rx drugs in aesthetic_clinic mode
  for (const fm of report.formulas) {
    assert.equal(fm.requiresPrescription, false, `Formula ${fm.id} must not require Rx`);
    for (const ing of fm.ingredients) {
      assert.doesNotMatch(ing.name, RX_DRUG_PATTERNS, `Rx drug leaked into aesthetic formula: ${ing.name}`);
    }
  }
  for (const act of [...report.recommendations.hair, ...report.recommendations.skin]) {
    assert.doesNotMatch(act.name, RX_DRUG_PATTERNS, `Rx drug leaked into aesthetic active: ${act.name}`);
  }

  // Skin differentiators & Iron prioritized for Olivia
  const antiox = report.recommendations.skin.find((a) => a.id === 'antioxidant_catalase_shield');
  const iron = report.recommendations.nutricosmetics.find((a) => a.id === 'iron_bisglycinate');
  const koebner = report.cabinProcedures.find((p) => p.id === 'koebner_safety_alert');
  assert.ok(antiox && antiox.score >= 95);
  assert.equal(antiox.evidenceSource, EVIDENCE_SOURCES.GENOTYPE_DIRECT);
  assert.ok(iron && iron.score >= 90);
  assert.ok(koebner && koebner.status === 'caution');
});

test('Mike (356548) medical_rx & aesthetic_clinic modes: includes AR AGA loci, B6 NBPF3 & Omega-6 priorities', () => {
  const aes = evaluateSkinHair24g({
    sampleId: '356548',
    practiceMode: PRACTICE_MODES.AESTHETIC_CLINIC,
    anamnesis: { hairLossType: 'androgenetic' },
    lang: 'es',
  });

  assert.equal(aes.patient.name, 'Mike');
  assert.equal(aes.patient.gender, 'Male');
  assert.equal(aes.summaryStats.totalTraitsEvaluated, 28);
  assert.ok(aes.omittedTraits.some((t) => t.key === 'vitamin_b12'));
  assert.ok(aes.omittedTraits.some((t) => t.key === 'vitamin_c'));

  const b6 = aes.recommendations.nutricosmetics.find((a) => a.id === 'vitamin_b6_p5p');
  const omega6 = aes.recommendations.nutricosmetics.find((a) => a.id === 'omega6_gla_borage');
  const bright = aes.recommendations.skin.find((a) => a.id === 'brightening_melanin_control');
  assert.ok(b6 && b6.score >= 90);
  assert.ok(omega6 && omega6.score >= 90);
  assert.ok(bright && bright.score >= 90);

  const rx = evaluateSkinHair24g({
    sampleId: '356548',
    practiceMode: PRACTICE_MODES.MEDICAL_RX,
    anamnesis: { hairLossType: 'androgenetic' },
    lang: 'es',
  });
  assert.ok(rx.formulas.some((f) => f.requiresPrescription === true));
  assert.ok(rx.pgxGapDisclosure.length === TRICHOTEST_PGX_GAPS_IN_24G_PDF.length);
});

test('Pregnancy safety lock blocks 5AR inhibitors, Minoxidil and Retinoids', () => {
  const rxPregnant = evaluateSkinHair24g({
    sampleId: '356556',
    practiceMode: PRACTICE_MODES.MEDICAL_RX,
    anamnesis: { hairLossType: 'androgenetic', pregnantOrBreastfeeding: true },
    lang: 'es',
  });
  const duta = rxPregnant.recommendations.hair.find((a) => a.id === 'dutasteride_rx');
  const minox = rxPregnant.recommendations.hair.find((a) => a.id === 'minoxidil_topical_oral');
  const ret = rxPregnant.recommendations.skin.find((a) => a.id === 'photoaging_retinoid_cosmetic');
  assert.equal(duta.blocked, true);
  assert.equal(minox.blocked, true);
  assert.equal(ret.blocked, true);
});

test('PDF generator produces valid multi-page PDF bytes for Olivia (Aesthetic) and Mike (Rx)', async () => {
  const { bytes: bytesEs } = await generateSkinHairReportPdf({
    sampleId: '356556',
    practiceMode: PRACTICE_MODES.AESTHETIC_CLINIC,
    lang: 'es',
  });
  assert.ok(bytesEs instanceof Uint8Array);
  assert.ok(bytesEs.length > 5000);
  const header = new TextDecoder().decode(bytesEs.slice(0, 5));
  assert.equal(header, '%PDF-');

  const { bytes: bytesEn } = await generateSkinHairReportPdf({
    sampleId: '356548',
    practiceMode: PRACTICE_MODES.MEDICAL_RX,
    anamnesis: { hairLossType: 'androgenetic' },
    lang: 'en',
  });
  assert.ok(bytesEn instanceof Uint8Array);
  assert.ok(bytesEn.length > 5000);
});

test('Bilingual EN/ES parity & 30-second quickActionPlan completeness', () => {
  for (const sampleId of ['356556', '356548']) {
    for (const practiceMode of [PRACTICE_MODES.AESTHETIC_CLINIC, PRACTICE_MODES.MEDICAL_RX]) {
      const rep = evaluateSkinHair24g({ sampleId, practiceMode, lang: 'en' });
      assert.equal(rep.quickActionPlan.length, 4);
      for (const step of rep.quickActionPlan) {
        assert.ok(step.titleEs && step.titleEn);
        assert.ok(step.summaryEs && step.summaryEn);
      }
      for (const fm of rep.formulas) {
        assert.ok(fm.vehicleEn, `Missing vehicleEn on ${fm.id}`);
        for (const ing of fm.ingredients) {
          assert.ok(ing.nameEn, `Missing nameEn on ${ing.name} in ${fm.id}`);
        }
      }
      assert.ok(rep.greenStrengths.length >= 3);
      assert.equal(rep.weeklyRoutine.length, 5);
      assert.ok(rep.baselineLabChecks.length >= 1);
    }
  }
});

test('Client PDF edition is shorter than Professional PDF edition', async () => {
  const { bytes: clientBytes } = await generateSkinHairReportPdf({
    sampleId: '356556',
    practiceMode: PRACTICE_MODES.AESTHETIC_CLINIC,
    audience: 'client',
    lang: 'es',
  });
  const { bytes: proBytes } = await generateSkinHairReportPdf({
    sampleId: '356556',
    practiceMode: PRACTICE_MODES.AESTHETIC_CLINIC,
    audience: 'professional',
    lang: 'es',
  });
  assert.ok(clientBytes.length > 4000);
  assert.ok(clientBytes.length < proBytes.length, 'Client edition should omit heavy technical tables');
});
