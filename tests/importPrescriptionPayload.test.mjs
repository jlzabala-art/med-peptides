import assert from 'node:assert/strict';
import fs from 'node:fs';
import process from 'node:process';
import test from 'node:test';
import path from 'node:path';
import { ESLint } from 'eslint';
import {
  buildImportedPrescriptionPayload,
  extractCourseDurationDays,
} from '../src/features/prescriptions/utils/buildImportedPrescriptionPayload.js';
import {
  validateClinicalDoseSanity,
  assessExtractionConfidence,
  computeExtractionDiffMetrics,
} from '../src/features/prescriptions/utils/prescriptionImportValidation.js';
import { resolveSafeContextTitle } from '../src/constants/atlasAiContextChips.js';
import {
  CANONICAL_STORAGE,
  getDefaultStorageForLabel,
  normalizeStorageCondition,
} from '../src/constants/labelStoragePresets.js';
import {
  addDaysToDate,
  validateLabelDates,
  enforceValidLabelDates,
  formatLabelDateDmy,
  getNextDayIso,
} from '../src/constants/labelDateRules.js';
import { formatCustomsDate } from '../src/utils/labels/customsNaming.js';
import { prescriptionSchema } from '../src/schemas/prescriptionSchema.js';

test('Nadeen multi-formula Rx (51524): builds payload cleanly without ReferenceError and merges patient + duration', () => {
  const reviewData = {
    isLabResult: false,
    patientName: 'Nadeen A A M Albahar',
    patientCode: '51524',
    patientDob: '1977-05-18',
    patientAge: 49,
    patientGender: 'Female',
    mfgDate: '2026-11-19',
    prescriptionDate: '2026-11-19',
    protocolNumber: '51524',
    extractedData: {
      documentType: 'CompoundingFormula',
      prescriptionNumber: '51524',
      fileNumber: '51524',
      prescriptionDate: '2026-11-19',
      patient: {
        name: 'Nadeen A A M Albahar',
        dob: '1977-05-18',
        gender: 'Female',
      },
      doctor: {
        name: 'Dr. Marina Cordeiro Fernandes',
        clinicName: 'Nova Plastic Surgery Clinic',
        licenseNumber: 'DHA 91105387',
      },
      formulationBlocks: [
        {
          phaseNumber: 1,
          treatmentType: 'Oral Capsules',
          dispensingForm: 'Oral Capsules',
          volume: '60 Capsules',
          duration: '60 days (2 months)',
          treatmentDays: 60,
          posology: 'Take 1 capsule (300 mg) orally once daily at bedtime.',
        },
        {
          phaseNumber: 2,
          treatmentType: 'Transdermal Cream',
          dispensingForm: 'Transdermal Cream',
          volume: '60 mL',
          duration: '60 days (2 months)',
          treatmentDays: 60,
          posology: 'Apply 1 mL topically once daily in the morning to clean, dry, hairless, and intact skin.',
          safetyWarnings: ['Wash hands thoroughly with soap and water immediately after application.'],
        },
      ],
    },
  };

  const parts = [
    {
      partIndex: 1,
      phaseNumber: 1,
      title: 'Oral Capsules',
      treatmentType: 'Oral Capsules',
      treatmentProgram: 'Compounding',
      volume: '60 Capsules',
      dispensingForm: 'Oral Capsules',
      duration: '60 days (2 months)',
      treatmentDays: 60,
      posology: 'Take 1 capsule (300 mg) orally once daily at bedtime.',
      items: [
        {
          id: 'item_1',
          productName: 'Micronized Progesterone',
          dose: '300 mg',
          isVehicleOrBase: false,
          _needsProductMapping: false,
        },
      ],
    },
    {
      partIndex: 2,
      phaseNumber: 2,
      title: 'Transdermal Cream',
      treatmentType: 'Transdermal Cream',
      treatmentProgram: 'Compounding',
      volume: '60 mL',
      dispensingForm: 'Transdermal Cream',
      duration: '60 days (2 months)',
      treatmentDays: 60,
      posology: 'Apply 1 mL topically once daily in the morning to clean, dry, hairless, and intact skin.',
      safetyWarnings: ['Wash hands thoroughly with soap and water immediately after application.'],
      items: [
        {
          id: 'item_2',
          productName: 'Testosterone (Micronized Base)',
          dose: '0.75 mg / mL',
          isVehicleOrBase: false,
          _needsProductMapping: false,
        },
        {
          id: 'item_3',
          productName: 'Pentravan Transdermal Base',
          dose: 'q.s. to 1 mL',
          isVehicleOrBase: true,
          _needsProductMapping: false,
        },
      ],
    },
  ];

  const allMappedItems = parts.flatMap((p) => p.items);

  const newRx = buildImportedPrescriptionPayload({
    prescriptionSchema,
    context: {},
    reviewData,
    cleanCode: '51524',
    cleanPatientName: 'Nadeen A A M Albahar',
    doctorInfo: {
      finalDoctorName: 'Dr. Marina Cordeiro Fernandes',
      finalDoctorId: 'dr-marina',
      finalDoctorSlug: 'dr-marina',
      finalDoctorLicense: 'DHA 91105387',
      finalClinicName: 'Nova Plastic Surgery Clinic',
      finalClinicId: 'nova-clinic',
    },
    parts,
    allMappedItems,
    resolvedKind: 'Compounded Rx',
    baseTreatmentLabel: '2-Part Multi-Formula Regimen (Oral Capsules, Transdermal Cream)',
    finalTreatmentTitle: '2-Part Multi-Formula Regimen (Oral Capsules, Transdermal Cream)',
    nowIso: '2026-11-30T09:00:00.000Z',
    createdAt: 'SERVER_TS',
    updatedAt: 'SERVER_TS',
  });

  assert.equal(newRx.code, '51524');
  assert.equal(newRx.patientName, 'Nadeen A A M Albahar');
  assert.equal(newRx.clinicName, 'The Nova Clinic');
  assert.equal(newRx.clinic, 'The Nova Clinic');
  assert.equal(newRx.clinicId, 'the-nova-clinic');
  assert.equal(newRx.doctor.clinicName, 'The Nova Clinic');
  assert.deepEqual(newRx.patient, {
    name: 'Nadeen A A M Albahar',
    code: '51524',
    dob: '1977-05-18',
    gender: 'Female',
    age: 49,
  });
  assert.equal(newRx.duration, '60 days (2 months)');
  assert.equal(newRx.courseDurationDays, 60);
  assert.equal(newRx.partsCount, 2);
  assert.equal(newRx.isMultiPart, true);
  assert.equal(newRx.parts.length, 2);
  assert.equal(newRx.items.length, 3);
  assert.deepEqual(newRx.applicationInstructions, [
    'Wash hands thoroughly with soap and water immediately after application.',
  ]);
  assert.equal(newRx.validationStatus, 'Ready');
  assert.equal(newRx.prescriptionDate, '2026-11-19');
});

test('buildImportedPrescriptionPayload handles missing extractedData safely without throwing', () => {
  const newRx = buildImportedPrescriptionPayload({
    prescriptionSchema,
    reviewData: {},
    cleanCode: 'RX-9999',
    cleanPatientName: 'Jane Doe',
    parts: [{ treatmentProgram: 'Compounding', treatmentType: 'Cream', posology: 'Apply daily', items: [] }],
    allMappedItems: [],
    nowIso: '2026-11-30T09:00:00.000Z',
  });

  assert.equal(newRx.code, 'RX-9999');
  assert.deepEqual(newRx.patient, {
    name: 'Jane Doe',
    code: 'RX-9999',
    dob: null,
    gender: null,
    age: null,
  });
  assert.equal(newRx.duration, null);
  assert.equal(newRx.courseDurationDays, null);
  assert.deepEqual(newRx.applicationInstructions, []);
});

test('extractCourseDurationDays resolves months, days, and Fagron defaults', () => {
  assert.equal(extractCourseDurationDays({ extractedData: { duration: '3 months' } }), 90);
  assert.equal(extractCourseDurationDays({ parts: [{ duration: '2 months (60 days)' }] }), 60);
  assert.equal(extractCourseDurationDays({ parts: [{ posology: 'Use for 30 days' }] }), 30);
  assert.equal(
    extractCourseDurationDays({ baseTreatmentLabel: 'Fagron TrichoTest', cleanCode: 'BOX03048AATRI' }),
    90
  );
  assert.equal(extractCourseDurationDays({ baseTreatmentLabel: 'Custom Cream', cleanCode: '51524' }), null);
});

test('Rx import & labels pipeline has zero no-undef or no-dupe-keys ESLint errors', async () => {
  const filesToCheck = [
    'src/features/prescriptions/components/ImportPrescriptionModal.jsx',
    'src/features/prescriptions/components/OriginalRxSplitViewer.jsx',
    'src/features/prescriptions/components/BatchImportQueueBar.jsx',
    'src/features/prescriptions/utils/prescriptionImportValidation.js',
    'src/features/prescriptions/utils/buildImportedPrescriptionPayload.js',
    'src/app/api/prescriptions/import/route.js',
    'src/app/rx/intake/PublicPrescriptionIntakeClient.jsx',
    'src/app/rx/intake/components/IntakeDoctorSelector.jsx',
    'src/app/rx/[code]/labels/RxLabelsStandaloneClient.jsx',
    'src/hooks/usePrescriptionExtraction.js',
    'src/app/api/labels/import/route.js',
    'src/app/api/labels/save/route.js',
    'src/app/labels/LabelsPageClient.jsx',
    'src/app/labels/components/LabelsHomeView.jsx',
    'src/app/labels/components/LabelsPreflightBar.jsx',
    'src/app/labels/components/BatchLotBudPopover.jsx',
    'src/app/labels/hooks/useBatchExport.js',
    'src/components/prescription/PharmacyLabelsModal.jsx',
    'src/components/prescription/PharmapolisLabelSvg.jsx',
    'src/constants/labelDateRules.js',
    'src/constants/labelStoragePresets.js',
    'src/data/genomics/dietReboundEngine24g.js',
    'src/data/genomics/clinicalNutrigenomicEngine.js',
    'src/components/patient/dna/DnaPrioritiesSection.jsx',
    'src/lib/pdf/generators/generateMealplanPdf.js',
  ].map((rel) => path.resolve(process.cwd(), rel));

  const eslint = new ESLint({
    overrideConfig: [
      {
        rules: {
          'no-undef': 'error',
          'no-dupe-keys': 'error',
        },
      },
    ],
  });

  const results = await eslint.lintFiles(filesToCheck);
  const violations = [];

  for (const res of results) {
    for (const msg of res.messages) {
      if (msg.ruleId === 'no-undef' || msg.ruleId === 'no-dupe-keys') {
        violations.push(`${path.relative(process.cwd(), res.filePath)}:${msg.line}:${msg.column} [${msg.ruleId}] ${msg.message}`);
      }
    }
  }

  assert.deepEqual(violations, [], `Found no-undef / no-dupe-keys violations:\n${violations.join('\n')}`);
});

test('resolveSafeContextTitle prevents React error #31 when given pageContext objects', () => {
  const adminPageCtx = { activeTab: 'prescriptions', label: 'Prescripciones', group: 'Gestión Clínica' };
  const tabOnlyCtx = { activeTab: 'patients' };
  const nestedObjCtx = { label: { nested: true }, activeTab: 'overview' };

  assert.equal(resolveSafeContextTitle(adminPageCtx), 'Prescripciones');
  assert.equal(resolveSafeContextTitle(tabOnlyCtx), 'patients');
  assert.equal(resolveSafeContextTitle(nestedObjCtx), 'overview');
  assert.equal(resolveSafeContextTitle({}, 'Admin Portal'), 'Admin Portal');
  assert.equal(resolveSafeContextTitle(null, 'Admin Portal'), 'Admin Portal');
  assert.equal(resolveSafeContextTitle(undefined, 'Admin Portal'), 'Admin Portal');

  for (const input of [adminPageCtx, tabOnlyCtx, nestedObjCtx, {}, null, undefined, 42, 'Custom']) {
    assert.equal(typeof resolveSafeContextTitle(input, 'Fallback'), 'string');
  }
});

test('PanelShell and AtlasAiFooterBar guard portalContextTitle with resolveSafeContextTitle', () => {
  const panelShellSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/shell/PanelShell.jsx'),
    'utf8'
  );
  const footerBarSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/shared/AtlasAiFooterBar.jsx'),
    'utf8'
  );

  assert.equal(
    panelShellSrc.includes('portalContextTitle={pageContext ||'),
    false,
    'PanelShell must not pass raw pageContext object to AtlasAiFooterBar portalContextTitle'
  );
  assert.ok(
    panelShellSrc.includes('resolveSafeContextTitle('),
    'PanelShell must sanitize portalContextTitle via resolveSafeContextTitle'
  );
  assert.ok(
    footerBarSrc.includes('resolveSafeContextTitle(portalContextTitle)'),
    'AtlasAiFooterBar must sanitize portalContextTitle via resolveSafeContextTitle'
  );
});

test('normalizeStorageCondition canonicalizes legacy strings and preserves custom pen instructions', () => {
  assert.equal(normalizeStorageCondition('Store at room temperature (15°C - 25°C)'), CANONICAL_STORAGE.AMBIENT);
  assert.equal(normalizeStorageCondition('Store at room temperature'), CANONICAL_STORAGE.AMBIENT);
  assert.equal(normalizeStorageCondition('Store at room temperature.'), CANONICAL_STORAGE.AMBIENT);
  assert.equal(normalizeStorageCondition('Store at room temperature away from direct light'), CANONICAL_STORAGE.PROTECT_LIGHT);
  assert.equal(
    normalizeStorageCondition('Store refrigerated at 2°C – 8°C (36°F – 46°F). Protect from light. Do not freeze.'),
    CANONICAL_STORAGE.REFRIGERATED
  );
  assert.equal(normalizeStorageCondition('Refrigerate at 2°C–8°C. Protect from light.'), CANONICAL_STORAGE.REFRIGERATED);

  const customPenNote = 'Refrigerate at 2°C–8°C. Protect from light. Open one pen at a time.';
  assert.equal(normalizeStorageCondition(customPenNote), customPenNote);
});

test('getDefaultStorageForLabel selects ambient for creams/capsules/solutions and cold-chain for pens/vials', () => {
  assert.equal(
    getDefaultStorageForLabel({ productTitle: 'Transdermal Cream', vehicle: 'Pentravan Transdermal Base' }),
    CANONICAL_STORAGE.AMBIENT
  );
  assert.equal(
    getDefaultStorageForLabel({ productTitle: 'Oral Capsules', dosageForm: 'Oral Route' }),
    CANONICAL_STORAGE.AMBIENT
  );
  assert.equal(
    getDefaultStorageForLabel({ productTitle: 'Topical Scalp Solution', vehicle: 'TrichoSol' }),
    CANONICAL_STORAGE.AMBIENT
  );
  assert.equal(
    getDefaultStorageForLabel({ productTitle: 'Retatrutide (GLP-3) 30 mg Pre-filled Pen' }),
    CANONICAL_STORAGE.REFRIGERATED
  );
});

test('PharmacyLabelsModal uses normalizeStorageCondition and never echoes curStorage in custom dropdown option', () => {
  const modalSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/prescription/PharmacyLabelsModal.jsx'),
    'utf8'
  );
  assert.ok(modalSrc.includes('normalizeStorageCondition('), 'PharmacyLabelsModal must normalize storage conditions');
  assert.equal(
    modalSrc.includes("`${curStorage || (isEs ? 'Personalizado' : 'Custom')}`"),
    false,
    'PharmacyLabelsModal must not echo curStorage in <option value="__custom__"> when text input is shown below'
  );
});

test('GMP Label Date Rules: rejects BUD <= Date of preparation across ISO, DMY, and month-year formats', () => {
  // Exact Aisha TrichoWash bottle incident bug: 07 July 2026 vs January 2026
  const bottleCheck = validateLabelDates({ prodDate: '07 July 2026', expDate: 'January 2026' });
  assert.equal(bottleCheck.valid, false);
  assert.equal(bottleCheck.code, 'BUD_BEFORE_OR_EQUAL_MFG');

  // Exact Firestore bug on RX-BOX02576AATRI: 19-11-2026 vs 30-07-2026
  const rxCheck = validateLabelDates({ prodDate: '19-11-2026', expDate: '30-07-2026' });
  assert.equal(rxCheck.valid, false);
  assert.equal(rxCheck.code, 'BUD_BEFORE_OR_EQUAL_MFG');

  // Equal dates also invalid
  const equalCheck = validateLabelDates({ prodDate: '2026-07-07', expDate: '2026-07-07' });
  assert.equal(equalCheck.valid, false);

  // Valid future BUD passes
  const validCheck = validateLabelDates({ prodDate: '07 July 2026', expDate: 'January 2027' });
  assert.equal(validCheck.valid, true);
  assert.equal(validCheck.code, 'OK');
});

test('GMP Label Date Rules: offsets compute from Mfg Date and repair stale historical BUDs', () => {
  assert.equal(addDaysToDate('2026-07-07', 180), '2027-01-03');
  assert.equal(getNextDayIso('2026-11-30'), '2026-12-01');

  const repaired = enforceValidLabelDates({
    prodDate: '19-11-2026',
    expDate: '28-05-2025',
    defaultDays: 365,
  });
  assert.equal(repaired.autoCorrected, true);
  assert.equal(repaired.prodDate, '19-11-2026');
  assert.equal(repaired.expDate, '19-11-2027');

  const untouched = enforceValidLabelDates({
    prodDate: '19-11-2026',
    expDate: '19-11-2027',
    defaultDays: 365,
  });
  assert.equal(untouched.autoCorrected, false);
  assert.equal(untouched.expDate, '19-11-2027');
});

test('GMP Label Display Dates: never read backward (ISO YYYY-MM-DD converts to DD-MM-YYYY)', () => {
  assert.equal(formatLabelDateDmy('2026-11-23'), '23-11-2026');
  assert.equal(formatLabelDateDmy('2027-11-23'), '23-11-2027');
  assert.equal(formatLabelDateDmy('2026-04-14T09:00:00.000Z'), '14-04-2026');
  assert.equal(formatLabelDateDmy('23/11/2026'), '23-11-2026');
  assert.equal(formatLabelDateDmy({ _seconds: 1795392000 }), '23-11-2026');
  assert.equal(formatLabelDateDmy('November 2027'), 'November 2027');
  assert.equal(formatLabelDateDmy('', '2026-11-23'), '23-11-2026');

  assert.equal(formatCustomsDate('2026-11-23', 'full'), '23 November 2026');
  assert.equal(formatCustomsDate('2027-11-23', 'bud'), 'November 2027');
  assert.equal(formatCustomsDate({ _seconds: 1795392000 }, 'full'), '23 November 2026');

  const svgSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/prescription/PharmapolisLabelSvg.jsx'),
    'utf8'
  );
  assert.equal(svgSrc.includes('formatLabelDateDmy'), true);
  assert.equal(svgSrc.includes('str.length > 10'), false);
  assert.equal(svgSrc.includes('const formatLabelDate ='), false);
});

test('Clinical Dose Sanity Guardrails catch critical unit errors, ceilings, cross-phase duplicates, and barcode names', () => {
  const reviewData = {
    patientName: 'DBUQEWDT2449',
    doctorName: 'Dr. Marina',
    mfgDate: '2026-12-01',
    blocks: [
      {
        treatmentType: 'Oral Capsules',
        dispensingForm: 'Oral Capsules',
        volume: '400 Capsules',
        posology: 'Take 1 capsule daily',
        items: [
          { name: 'Minoxidil', dose: '25 mg', productId: 'p1', isVehicleOrBase: false },
          { name: 'Biotin', dose: '10 mg', productId: 'p2', isVehicleOrBase: false },
        ],
      },
      {
        treatmentType: 'Topical Scalp Cream',
        dispensingForm: 'Topical Cream',
        volume: '60 mL',
        posology: 'Apply nightly',
        items: [
          { name: 'Tretinoin', dose: '0.05 g', productId: 'p3', isVehicleOrBase: false },
          { name: 'Minoxidil', dose: '5%', productId: 'p4', isVehicleOrBase: false },
        ],
      },
    ],
  };

  const sanity = validateClinicalDoseSanity(reviewData.blocks, reviewData);
  assert.equal(sanity.hasCritical, true);
  assert.equal(sanity.warnings.some((w) => w.code === 'PATIENT_NAME_IS_CODE'), true);
  assert.equal(sanity.warnings.some((w) => w.code === 'DOSE_CEILING_EXCEEDED'), true);
  assert.equal(sanity.warnings.some((w) => w.code === 'SUSPICIOUS_GRAM_UNIT'), true);
  assert.equal(sanity.warnings.some((w) => w.code === 'CROSS_PHASE_DUPLICATE_ACTIVE'), true);
  assert.equal(sanity.warnings.some((w) => w.code === 'EXCESSIVE_CAPSULE_COUNT'), true);
});

test('Human-in-the-loop state gating: routes unmapped or low-confidence Rx to pending unless verified override is set', () => {
  const unmappedParts = [
    {
      treatmentProgram: 'Compounding',
      treatmentType: 'Custom Cream',
      posology: 'Apply once daily',
      items: [{ id: 'i1', productName: 'Rare Compound', dose: '1%', isVehicleOrBase: false, _needsProductMapping: true }],
    },
  ];
  const unmappedRx = buildImportedPrescriptionPayload({
    prescriptionSchema,
    reviewData: { extractedData: { confidenceScore: 72 }, mfgDate: '2026-12-01' },
    cleanCode: 'RX-UNMAP-1',
    cleanPatientName: 'Alice Patient',
    parts: unmappedParts,
    allMappedItems: unmappedParts[0].items,
    nowIso: '2026-12-06T12:00:00.000Z',
  });
  assert.equal(unmappedRx.status, 'pending');
  assert.equal(unmappedRx.validationStatus, 'Needs Review');
  assert.equal(unmappedRx.isSigned, false);

  const overriddenRx = buildImportedPrescriptionPayload({
    prescriptionSchema,
    reviewData: { extractedData: { confidenceScore: 72 }, mfgDate: '2026-12-01' },
    cleanCode: 'RX-UNMAP-1',
    cleanPatientName: 'Alice Patient',
    parts: unmappedParts,
    allMappedItems: unmappedParts[0].items,
    humanVerifiedOverride: true,
    sourceFileHash: 'a'.repeat(64),
    importIdempotencyKey: 'imp_test_1',
    nowIso: '2026-12-06T12:00:00.000Z',
  });
  assert.equal(overriddenRx.status, 'approved');
  assert.equal(overriddenRx.isSigned, true);
  assert.equal(overriddenRx.sourceFileHash, 'a'.repeat(64));
  assert.equal(overriddenRx.importIdempotencyKey, 'imp_test_1');

  const conf = assessExtractionConfidence({
    patientName: 'Alice Patient',
    doctorName: '',
    mfgDate: '2026-12-01',
    extractedData: { confidenceScore: 74 },
    blocks: unmappedParts,
  });
  assert.equal(conf.needsPharmacyReview, true);
  assert.equal(conf.fieldStatus.doctorName, 'red');
});

test('computeExtractionDiffMetrics tracks operator edits against raw Gemini output', () => {
  const raw = {
    confidenceScore: 88,
    patient: { name: 'Raw OCR Name' },
    doctor: { name: 'Dr. Raw', clinicName: 'Raw Clinic' },
    prescriptionDate: '2026-11-01',
    formulationBlocks: [
      { posology: 'Apply 1 ml', volume: '60 ml', items: [{ name: 'Minoxidil', dose: '5%' }] },
    ],
    _aiMeta: { modelUsed: 'gemini-2.5-flash', durationMs: 4200 },
  };
  const edited = {
    patientName: 'Corrected Patient Name',
    doctorName: 'Dr. Raw',
    clinicName: 'The Nova Clinic',
    mfgDate: '2026-11-01',
    blocks: [
      { posology: 'Apply 1 ml', volume: '60 mL', items: [{ name: 'Minoxidil', dose: '5%' }] },
    ],
  };
  const diff = computeExtractionDiffMetrics(raw, edited);
  assert.equal(diff.editedFields.includes('patientName'), true);
  assert.equal(diff.editedFields.includes('clinicName'), true);
  assert.equal(diff.editedFields.includes('block_0_volume'), true);
  assert.equal(diff.modelUsed, 'gemini-2.5-flash');
  assert.equal(diff.totalEdits >= 3, true);
});
