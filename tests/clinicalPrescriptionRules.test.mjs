import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyClinicalPrescriptionRules,
  buildCanonicalLabelData,
  detectDestinationCountry,
  resolveCanonicalProductTitle,
  resolveDeterministicVolume,
  shouldMaskHormoneIngredientsForDestination,
  TRICHOSOL_OFFICIAL_POSOLOGY,
} from '../src/lib/clinical/prescriptionRulesEngine.js';
import {
  generateWithResilientGemini,
  invalidateAiModelConfigCache,
  AI_TIER,
} from '../src/lib/ai/geminiModelRouter.js';

test('BHRT Hormonal Cream (Dalal, 2 months, morning): preserves 60 mL and full clinic instructions with morning timing', () => {
  const raw = {
    documentType: 'CompoundingFormula',
    clinicalCategory: 'hormone',
    patient: { name: 'Dalal Hamad Khalifah Alasousi' },
    doctor: { name: 'Dr. Marina Cordeiro Fernandes', clinicName: 'The Nova Clinic' },
    formulationBlocks: [
      {
        phaseNumber: 1,
        phaseName: 'Morning DHEA + Testosterone Formula',
        treatmentType: 'Morning D+T Cream',
        dispensingForm: 'Transdermal Cream',
        duration: '2 months',
        volume: '',
        posology: 'Apply 1 mL topically once daily in the morning.',
        items: [
          { name: 'DHEA (Micronized, Bioidentical)', dose: '10 mg', isVehicleOrBase: false },
          { name: 'Testosterone (Micronized, Bioidentical)', dose: '1 mg', isVehicleOrBase: false },
          { name: 'Pentravan Base', dose: 'q.s.ad 1 mL', isVehicleOrBase: true },
        ],
      },
    ],
  };

  const out = applyClinicalPrescriptionRules(raw);
  const block = out.formulationBlocks[0];
  assert.equal(block.volume, '60 mL');
  assert.equal(block.timeOfDay, 'morning');
  assert.ok(block.posology.startsWith('Apply 1 mL topically once daily in the morning.'));
  assert.ok(block.posology.includes('inner thighs, outer thighs, lower abdomen, or flanks'));
  assert.ok(block.posology.includes('at least 2 hours after administration'));
  assert.ok(block.posology.includes('children and pregnant women'));
  assert.ok(!block.posology.includes('Follow full application instructions'));
});

test('BHRT Hormonal Cream (evening): copies evening timing from prescription and preserves 60 mL', () => {
  const out = applyClinicalPrescriptionRules({
    formulationBlocks: [
      {
        treatmentType: 'Evening Estradiol Cream',
        dispensingForm: 'Transdermal Cream',
        volume: '60 mL',
        posology: 'Apply 1 mL topically once daily in the evening.',
        items: [
          { name: 'Estradiol', dose: '1 mg' },
          { name: 'Pentravan Base', dose: 'q.s. 1 mL', isVehicleOrBase: true },
        ],
      },
    ],
  });
  const block = out.formulationBlocks[0];
  assert.equal(block.volume, '60 mL');
  assert.equal(block.timeOfDay, 'evening');
  assert.ok(block.posology.startsWith('Apply 1 mL topically once daily in the evening.'));
});

test('TrichoSol (Matin #RX-BEDAYA-260915): replaces "Phase 1" with "TrichoSol" and enforces official Fagron posology', () => {
  const out = applyClinicalPrescriptionRules({
    documentType: 'FagronGenomics',
    clinicalCategory: 'trichotest',
    patient: { name: 'Matin Rahim Delavar Rafiei' },
    doctor: { name: 'Dr. Hanieh Erdmann', clinicName: '' },
    formulationBlocks: [
      {
        phaseNumber: 1,
        treatmentType: 'Phase 1',
        dispensingForm: 'Topical Scalp Solution',
        vehicleBase: { name: 'TrichoSol' },
        volume: '100 mL',
        posology: 'Topical Scalp: Apply 1-2 mL to dry scalp nightly.',
        items: [
          { name: 'Latanoprost Fagron', dose: '0.005%' },
          { name: '17-α-Estradiol', dose: '0.05%' },
          { name: 'IGrantine-F1™', dose: '0.5%' },
        ],
      },
    ],
  });
  const block = out.formulationBlocks[0];
  assert.equal(block.treatmentType, 'TrichoSol');
  assert.equal(block.posology, TRICHOSOL_OFFICIAL_POSOLOGY);
  assert.equal(resolveCanonicalProductTitle('Phase 1', 'TrichoSol'), 'TrichoSol');
  assert.equal(resolveDeterministicVolume({ volume: '60 mL' }), '60 mL');
});

test('GCC Hormone Masking Rule: UAE lists real hormones, Kuwait & KSA mask to general formula, TrichoSol unaffected', () => {
  const hormoneBase = {
    productTitle: 'Morning D+T Cream',
    dosageForm: 'Transdermal Cream',
    vehicle: 'Pentravan Base',
    apis: [
      { name: 'DHEA', dose: '10 mg' },
      { name: 'Testosterone', dose: '1 mg' },
    ],
  };

  assert.equal(shouldMaskHormoneIngredientsForDestination({ ...hormoneBase, country: 'UAE' }), false);
  assert.equal(shouldMaskHormoneIngredientsForDestination({ ...hormoneBase, clinicAddress: 'Dubai, UAE' }), false);
  assert.equal(shouldMaskHormoneIngredientsForDestination({ ...hormoneBase, country: 'Kuwait' }), true);
  assert.equal(shouldMaskHormoneIngredientsForDestination({ ...hormoneBase, country: 'KSA' }), true);
  assert.equal(shouldMaskHormoneIngredientsForDestination({ ...hormoneBase, country: 'Saudi Arabia' }), true);
  assert.equal(shouldMaskHormoneIngredientsForDestination({ ...hormoneBase, code: 'RX-KSA-INV112' }), true);
  assert.equal(
    shouldMaskHormoneIngredientsForDestination({
      productTitle: 'TrichoSol',
      vehicle: 'TrichoSol',
      apis: [{ name: '17-alpha-Estradiol', dose: '0.05%' }],
      country: 'Kuwait',
    }),
    false
  );
  assert.equal(detectDestinationCountry({ code: 'RX-KSA-INV112' }), 'KSA');
  assert.equal(detectDestinationCountry({ country: 'Kuwait' }), 'Kuwait');
});

test('buildCanonicalLabelData produces identical canonical contract for Import Preview and Labels Studio', () => {
  const label = buildCanonicalLabelData({
    reviewData: {
      patientName: 'Dalal Hamad Khalifah Alasousi',
      protocolNumber: '50849',
      doctorName: 'Dr. Marina Cordeiro Fernandes',
      clinicName: 'The Nova Clinic',
      destinationCountry: 'UAE',
      mfgDate: '2026-11-19',
    },
    block: {
      treatmentType: 'Morning D+T Cream',
      dispensingForm: 'Transdermal Cream',
      volume: '60 mL',
      posology: 'Apply 1 mL topically once daily in the morning.',
      items: [
        { name: 'DHEA', dose: '10 mg', isVehicleOrBase: false },
        { name: 'Testosterone', dose: '1 mg', isVehicleOrBase: false },
        { name: 'Pentravan Base', dose: 'q.s.ad 1 mL', isVehicleOrBase: true },
      ],
    },
  });

  assert.equal(label.doctorName, 'Dr. Marina Cordeiro Fernandes');
  assert.equal(label.clinicName, 'The Nova Clinic');
  assert.equal(label.showClinicOnLabel, true);
  assert.equal(label.volume, '60 mL');
  assert.equal(label.vehicle, 'Pentravan Base');
  assert.equal(label.apis.length, 2);
  assert.equal(label.batchCode, 'PHARM-2026-50849');
  assert.equal(label.destinationCountry, 'UAE');
});

test('GeminiModelRouter fails fast on timeout, quarantines 404, falls back on 503, and sticks to healthy model', async () => {
  invalidateAiModelConfigCache();
  let calls = [];
  const mockAi = {
    models: {
      async generateContent({ model }) {
        calls.push(model);
        if (calls.length === 1) return new Promise(() => {}); // hang
        if (calls.length === 2) {
          const err = new Error('404 NOT_FOUND: model retired');
          err.status = 404;
          throw err;
        }
        if (calls.length === 3) {
          const err = new Error('503 UNAVAILABLE: high demand');
          err.status = 503;
          throw err;
        }
        return { text: JSON.stringify({ ok: true, model }) };
      },
    },
  };

  const res = await generateWithResilientGemini({
    tier: AI_TIER.FAST,
    aiClient: mockAi,
    apiKey: '',
    contents: 'test',
    perAttemptTimeoutMs: 120,
    totalBudgetMs: 2000,
  });

  assert.equal(calls.length, 4);
  assert.equal(res.modelUsed, calls[3]);
  assert.ok(res.durationMs < 1000);

  calls = [];
  const res2 = await generateWithResilientGemini({
    tier: AI_TIER.FAST,
    aiClient: {
      models: {
        async generateContent({ model }) {
          calls.push(model);
          return { text: '{"cached":true}' };
        },
      },
    },
    apiKey: '',
    contents: 'test2',
    perAttemptTimeoutMs: 120,
    totalBudgetMs: 2000,
  });
  assert.equal(calls.length, 1);
  assert.equal(calls[0], res.modelUsed);
  assert.equal(res2.modelUsed, res.modelUsed);
});
