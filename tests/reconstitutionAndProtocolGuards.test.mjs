import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  calculateReconstitution,
  recommendOptimalBacVolume,
  calculateProtocolProcurement,
  getMatrixReconstitutionDisplay,
} from '../src/components/product/monograph/monographCalculationEngine.js';
import {
  getReconstitutionBaseline,
  parseMgFromPresentation,
} from '../src/utils/reconstitutionBaseline.js';
import {
  deriveLiveCompoundReconstitution,
  normalizeAndValidateProtocolPayload,
} from '../src/utils/protocolMathGuard.js';
import { validateProtocolWrite } from '../src/repositories/protocolWriteGuard.js';
import { MONOGRAPH_I18N } from '../src/utils/monographTranslations.js';
import {
  resolvePeptideMonographProfile,
  parsePresentationStrength,
  extractBlendComponents,
} from '../src/lib/products/peptideMonographAdapter.js';
import { getProductClinicalRecommendations } from '../src/services/productClinicalRecommendationsEngine.js';

test('parseMgFromPresentation converts mcg/µg accurately to mg (prevents 1000x overdose bug)', () => {
  assert.equal(parseMgFromPresentation('2000 mcg'), 2);
  assert.equal(parseMgFromPresentation('2000 mcg/ml'), 2);
  assert.equal(parseMgFromPresentation('500 µg'), 0.5);
  assert.equal(parseMgFromPresentation('10 mg'), 10);
  assert.equal(parseMgFromPresentation('30mg vial'), 30);
});

test('getReconstitutionBaseline keeps all standard Tirzepatide vials within <= 3.0 mL and <= 30 mg/mL', () => {
  for (const mg of [5, 10, 15, 20, 30, 40, 60]) {
    const base = getReconstitutionBaseline(mg, false);
    assert.ok(base.baseBac <= 3.0, `Vial ${mg} mg diluent ${base.baseBac} mL exceeds 3.0 mL`);
    assert.ok(base.concMgMl <= 30.0, `Vial ${mg} mg concentration ${base.concMgMl} mg/mL exceeds 30 mg/mL`);
  }
});

test('calculateReconstitution enforces clinical, physical, syringe & USP <797> guardrails', () => {
  const overDose = calculateReconstitution({ vialStrengthMg: 5, bacVolumeMl: 1.0, targetDoseMg: 15 });
  assert.equal(overDose.hasBlockingError, true);
  assert.ok(overDose.guardrails.some(g => g.code === 'DOSE_EXCEEDS_VIAL'));
  assert.ok(overDose.guardrails.some(g => g.code === 'SYRINGE_OVERFLOW'));

  const overVial = calculateReconstitution({ vialStrengthMg: 20, bacVolumeMl: 4.0, targetDoseMg: 5 });
  assert.equal(overVial.hasBlockingError, true);
  assert.ok(overVial.guardrails.some(g => g.code === 'VIAL_CAPACITY_EXCEEDED'));

  const smallSyringe = calculateReconstitution({
    vialStrengthMg: 10,
    bacVolumeMl: 2.0,
    targetDoseMg: 2.5,
    syringeCapacityMl: 0.3,
  });
  assert.equal(smallSyringe.hasBlockingError, true);
  assert.ok(smallSyringe.guardrails.some(g => g.code === 'SYRINGE_OVERFLOW'));

  const uspExpiry = calculateReconstitution({
    vialStrengthMg: 60,
    bacVolumeMl: 2.0,
    targetDoseMg: 2.5,
    dosesPerWeek: 1,
    stabilityDays: 28,
  });
  assert.ok(uspExpiry.guardrails.some(g => g.code === 'USP_797_EXPIRY'));
  assert.equal(uspExpiry.usableDosesWithinStability, 4);
  assert.equal(uspExpiry.dosesPerVial, 24);
  assert.equal(uspExpiry.syringeUnitsDisplay, '8.3 U');
});

test('recommendOptimalBacVolume & calculateProtocolProcurement enforce ergonomic draws and 28-day sterility', () => {
  const opt = recommendOptimalBacVolume({ vialStrengthMg: 30, targetDoseMg: 7.5 });
  assert.equal(opt.bacVolumeMl, 2.0);
  assert.equal(opt.syringeUnitsU100, 50);

  const proc = calculateProtocolProcurement({
    durationWeeks: 8,
    administrationsPerWeek: 1,
    dosePerAdminMg: 2.5,
  });
  assert.equal(proc.totalVialCount, 2);
  assert.equal(proc.recommendedVials[0].strength, 10);
});

test('deriveLiveCompoundReconstitution ignores stale frozen unitsPerDose from Firestore', () => {
  const stalePhase2Compound = {
    name: 'BPC-157',
    doseAmount: 500,
    doseUnit: 'mcg',
    reconstitution: {
      vialStrengthMg: 5,
      diluentMl: 2.0,
      unitsPerDose: 10, // stale Phase 1 value (250 mcg)
      finalConcentration: '2.5 mg/mL (250 mcg / 10 UI)',
    },
  };
  const live = deriveLiveCompoundReconstitution(stalePhase2Compound);
  assert.equal(live.unitsPerDose, 20);
  assert.equal(live.injectionVolumeMl, 0.2);
});

test('validateProtocolWrite recomputes phase math, dedupes contraindications, and blocks unsafe writes', () => {
  // 1. Valid write with stale unitsPerDose -> auto-recomputed + deduped contraindications
  const cleaned = validateProtocolWrite({
    name: 'Test Tirzepatide Protocol',
    status: 'active',
    contraindications: ['MTC', 'mtc', 'MEN2'],
    phases: [
      {
        name: 'Phase 2',
        compounds: [
          {
            id: 'tirzepatide',
            name: 'Tirzepatide',
            doseAmount: 5,
            doseUnit: 'mg',
            reconstitution: { vialStrengthMg: 20, diluentMl: 2.0, unitsPerDose: 999 },
          },
        ],
      },
    ],
  });
  assert.equal(cleaned.phases[0].compounds[0].reconstitution.unitsPerDose, 50);
  assert.deepEqual(cleaned.contraindications, ['MTC', 'MEN2']);

  // 2. Unsafe write (syringe overflow: 7.5 mg in 10 mg / 2 mL = 150 U) -> blocked!
  const res = normalizeAndValidateProtocolPayload({
    phases: [
      {
        name: 'Phase 3',
        compounds: [
          {
            id: 'tirzepatide',
            name: 'Tirzepatide',
            doseAmount: 7.5,
            doseUnit: 'mg',
            reconstitution: { vialStrengthMg: 10, diluentMl: 2.0, unitsPerDose: 50 },
          },
        ],
      },
    ],
  });
  assert.equal(res.valid, false);
  assert.ok(res.errors.some(e => e.includes('Exceeds 1 mL (100 U) syringe capacity')));
});

test('MONOGRAPH_I18N keeps EN/ES key parity and PeptideMonographWorkspace passes lang to all monograph children', () => {
  const enKeys = Object.keys(MONOGRAPH_I18N.en).sort();
  const esKeys = Object.keys(MONOGRAPH_I18N.es).sort();
  assert.deepEqual(esKeys, enKeys);

  const wsPath = path.resolve(process.cwd(), 'src/components/product/monograph/PeptideMonographWorkspace.jsx');
  const wsSource = fs.readFileSync(wsPath, 'utf8');
  assert.ok(wsSource.includes('<AtlasLeftRailLayout'), 'PeptideMonographWorkspace must use AtlasLeftRailLayout');
  for (const child of ['<PeptideMonographHeader', '<OverviewTab', '<ProtocolWorkspaceTab', '<PreparationTab', '<QualityBatchTab', '<ReferencesTab', '<MonographTabsNavigatorDrawer']) {
    const idx = wsSource.indexOf(child);
    assert.ok(idx !== -1, `Missing ${child} in PeptideMonographWorkspace`);
    const tagBlock = wsSource.slice(idx, wsSource.indexOf('/>', idx));
    assert.ok(tagBlock.includes('lang={lang}') || tagBlock.includes('lang='), `${child} must receive lang prop`);
  }
});

test('getMatrixReconstitutionDisplay keeps GLOW blend strictly within 3.0 mL physical vial capacity', () => {
  const glowRecon = getMatrixReconstitutionDisplay('10 mg + 10 mg + 75 mg', 'GLOW');
  assert.ok(Number(glowRecon.volume) <= 3.0, `Expected <= 3.0 mL, got ${glowRecon.volume} mL`);
  assert.equal(glowRecon.volume, '3.0');
  assert.equal(glowRecon.diluentDisplay, '3.0 mL BAC Water');
});

test('peptideMonographAdapter enriches Lotusland peptides & blends without supplier leaks (Rule #73)', () => {
  assert.equal(parsePresentationStrength('10 mg + 10 mg + 75 mg'), 95);
  const glowParts = extractBlendComponents(
    { name: 'GLOW (BPC-157 / TB-500 / GHK-Cu)' },
    '10 mg + 10 mg + 75 mg'
  );
  assert.equal(glowParts.length, 3);
  assert.equal(glowParts[2].mg, 75);

  for (const slug of ['glow', 'klow', 'bpc-157', 'tb-500', 'ghk-cu', 'epithalon', 'mots-c', 'ss-31']) {
    const profile = resolvePeptideMonographProfile(
      { slug, supplierName: 'Lotusland Limited', coaData: { labName: 'Lotusland Lab' } },
      slug,
      'en'
    );
    assert.ok(profile.targetSystem, `${slug} must resolve targetSystem`);
    assert.ok(profile.halfLife, `${slug} must resolve halfLife`);
    assert.ok(profile.casNumber, `${slug} must resolve casNumber`);
    assert.ok(profile.molecularFormula, `${slug} must resolve molecularFormula`);
    assert.ok(Array.isArray(profile.dosePresetsMg) && profile.dosePresetsMg.length > 0, `${slug} must resolve dosePresetsMg`);
    assert.ok(!/lotusland/i.test(profile.safeTestingLabName), `${slug} must scrub internal supplier name`);
  }
});

test('GLOW recommendations never duplicate ingredients already in the vial', () => {
  const recs = getProductClinicalRecommendations(
    { id: 'glow', slug: 'glow', name: 'GLOW (BPC-157 / TB-500 / GHK-Cu)' },
    'glow',
    'en'
  );
  assert.ok(recs.length >= 2);
  const recSlugs = recs.map((r) => r.slug);
  assert.equal(recSlugs.includes('bpc-157'), false);
  assert.equal(recSlugs.includes('tb-500'), false);
  assert.equal(recSlugs.includes('bac-water-30ml'), true);
});
