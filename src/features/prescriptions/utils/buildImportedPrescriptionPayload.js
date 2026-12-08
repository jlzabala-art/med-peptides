/**
 * Pure helper functions for constructing imported prescription payloads.
 * Kept Firebase-free so they can be unit-tested directly in Node.
 */
import { normalizeClinicTuple } from '../../../utils/clinicNormalizer.js';
import { resolveDeterministicVolume, detectDestinationCountry } from '../../../lib/clinical/prescriptionRulesEngine.js';
import { validateClinicalDoseSanity } from './prescriptionImportValidation.js';

/**
 * Extract numeric course duration in days from formulation blocks, extracted metadata, or posology text.
 *
 * @param {Object} params
 * @param {Object} [params.extractedData]
 * @param {Array}  [params.parts]
 * @param {string} [params.baseTreatmentLabel]
 * @param {string} [params.cleanCode]
 * @returns {number|null}
 */
export function extractCourseDurationDays({
  extractedData = {},
  parts = [],
  baseTreatmentLabel = '',
  cleanCode = '',
} = {}) {
  const safeParts = Array.isArray(parts) ? parts : [];
  const rawBlocks = Array.isArray(extractedData?.formulationBlocks) ? extractedData.formulationBlocks : [];

  for (const b of [...safeParts, ...rawBlocks]) {
    const days = Number(b?.treatmentDays);
    if (Number.isFinite(days) && days > 0) {
      return Math.round(days);
    }
  }

  const candidates = [
    extractedData?.duration,
    ...safeParts.map((p) => p?.duration),
    ...rawBlocks.map((b) => b?.duration),
    ...safeParts.map((p) => p?.posology),
  ]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase());

  for (const durStr of candidates) {
    if (/\b3\s*months?\b|\b90\s*days?\b/.test(durStr)) return 90;
    if (/\b2\s*months?\b|\b60\s*days?\b/.test(durStr)) return 60;
    if (/\b1\s*month\b|\b30\s*days?\b/.test(durStr)) return 30;
    const genericDays = durStr.match(/\b(\d{1,3})\s*days?\b/);
    if (genericDays) {
      const parsed = Number(genericDays[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
    const genericMonths = durStr.match(/\b(\d{1,2})\s*months?\b/);
    if (genericMonths) {
      const parsed = Number(genericMonths[1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed * 30;
    }
  }

  return /fagron|tricho|telo|acne|nutri/i.test(`${baseTreatmentLabel} ${cleanCode}`) ? 90 : null;
}

/**
 * Resolve application instructions from extractedData or fallback to block safetyWarnings / posologySteps.
 */
function resolveApplicationInstructions(extractedData, parts) {
  if (Array.isArray(extractedData?.applicationInstructions) && extractedData.applicationInstructions.length > 0) {
    return extractedData.applicationInstructions;
  }

  const safeParts = Array.isArray(parts) ? parts : [];
  const rawBlocks = Array.isArray(extractedData?.formulationBlocks) ? extractedData.formulationBlocks : [];
  const collected = [];

  for (const blk of [...safeParts, ...rawBlocks]) {
    if (Array.isArray(blk?.safetyWarnings)) {
      for (const w of blk.safetyWarnings) {
        const text = String(w || '').trim();
        if (text && !collected.includes(text)) collected.push(text);
      }
    }
    if (Array.isArray(blk?.posologySteps)) {
      for (const s of blk.posologySteps) {
        const instruction = typeof s === 'string' ? s : s?.instruction || s?.title || '';
        const text = String(instruction || '').trim();
        if (text && !collected.includes(text)) collected.push(text);
      }
    }
  }

  return collected;
}

/**
 * Construct the canonical Firestore prescription payload for an imported document.
 *
 * @param {Object} params
 * @returns {Object}
 */
export function buildImportedPrescriptionPayload({
  prescriptionSchema = {},
  context = {},
  reviewData = {},
  cleanCode = '',
  cleanPatientName = 'Unknown Patient',
  doctorInfo = {},
  parts = [],
  allMappedItems = [],
  resolvedKind = 'Compounded Rx',
  baseTreatmentLabel = 'Compounding Formula',
  finalTreatmentTitle = 'Compounding Formula',
  nowIso = new Date().toISOString(),
  createdAt = null,
  updatedAt = null,
  sourceFileHash = null,
  cloudStoragePath = null,
  cloudStorageUri = null,
  importIdempotencyKey = null,
  aiAuditMetrics = null,
  humanVerifiedOverride = false,
  clinicalSanity = null,
} = {}) {
  const extractedData = reviewData?.extractedData || {};
  const safeParts = Array.isArray(parts) ? parts : [];
  const safeItems = Array.isArray(allMappedItems) ? allMappedItems : [];

  const {
    finalDoctorName = 'Unknown Doctor',
    finalDoctorId = null,
    finalDoctorSlug = 'dr-sobia',
    finalDoctorLicense = null,
    finalClinicName = null,
    finalClinicId = null,
  } = doctorInfo;

  const basePatient =
    extractedData?.patient && typeof extractedData.patient === 'object'
      ? extractedData.patient
      : {};

  const mergedPatient = {
    ...basePatient,
    name: cleanPatientName,
    code: cleanCode,
    dob: reviewData?.patientDob || basePatient.dob || extractedData?.dob || null,
    gender: reviewData?.patientGender || basePatient.gender || extractedData?.gender || null,
    age: reviewData?.patientAge || basePatient.age || extractedData?.age || null,
    ...(reviewData?.patientIdNumber || basePatient.idNumber
      ? { idNumber: reviewData?.patientIdNumber || basePatient.idNumber }
      : {}),
    ...(reviewData?.patientPhone || basePatient.phone
      ? { phone: reviewData?.patientPhone || basePatient.phone }
      : {}),
    ...(reviewData?.patientEmail || basePatient.email
      ? { email: reviewData?.patientEmail || basePatient.email }
      : {}),
  };

  const resolvedSanity = clinicalSanity || validateClinicalDoseSanity(safeParts, reviewData);
  const rawConfidence = extractedData?.confidenceScore != null ? Number(extractedData.confidenceScore) : null;
  const hasUnmappedItems = safeItems.some((i) => i?._needsProductMapping);
  const lowConfidence = rawConfidence !== null && Number.isFinite(rawConfidence) && rawConfidence < 80;
  const requiresHumanGate = Boolean(
    !humanVerifiedOverride &&
    (hasUnmappedItems || lowConfidence || resolvedSanity?.hasCritical)
  );
  const resolvedRxStatus = requiresHumanGate ? 'pending' : 'approved';

  const resolvedDuration =
    extractedData?.duration ||
    safeParts.find((p) => p?.duration)?.duration ||
    (Array.isArray(extractedData?.formulationBlocks)
      ? extractedData.formulationBlocks.find((b) => b?.duration)?.duration
      : null) ||
    null;

  const courseDurationDays = extractCourseDurationDays({
    extractedData,
    parts: safeParts,
    baseTreatmentLabel,
    cleanCode,
  });

  const applicationInstructions = resolveApplicationInstructions(extractedData, safeParts);
  const normClinic = normalizeClinicTuple({
    clinicId: finalClinicId,
    clinicName: finalClinicName,
  });
  const canonicalClinicName = normClinic.clinicName || finalClinicName;
  const canonicalClinicId = normClinic.clinicId || finalClinicId;

  return {
    ...prescriptionSchema,
    ...context,
    code: cleanCode,
    rxCode: cleanCode,
    prescriptionNumber: cleanCode,
    fileNumber: cleanCode,
    patientName: cleanPatientName,
    patient: mergedPatient,
    doctorName: finalDoctorName,
    doctorId: finalDoctorId,
    doctorSlug: finalDoctorSlug,
    doctorLicense: finalDoctorLicense,
    doctor: {
      id: finalDoctorId,
      name: finalDoctorName,
      displayName: finalDoctorName,
      license: finalDoctorLicense,
      clinic: canonicalClinicName,
      clinicName: canonicalClinicName,
    },
    clinicName: canonicalClinicName,
    clinic: canonicalClinicName,
    clinicId: canonicalClinicId,
    country: reviewData?.destinationCountry || detectDestinationCountry({ ...reviewData, ...extractedData, code: cleanCode }),
    destinationCountry: reviewData?.destinationCountry || detectDestinationCountry({ ...reviewData, ...extractedData, code: cleanCode }),
    sourceType: 'fagron_genomics',
    source: 'fagron',
    testType: String(resolvedKind || 'Compounded Rx').toLowerCase().replace(/\s+/g, '_'),
    testName: resolvedKind,
    status: resolvedRxStatus,
    state: resolvedRxStatus,
    clinicalStatus: resolvedRxStatus,
    isSigned: resolvedRxStatus === 'approved',
    signedAt: resolvedRxStatus === 'approved' ? nowIso : null,
    signedBy: resolvedRxStatus === 'approved' ? (finalDoctorName || 'Treating Physician (Clinical Lab Report)') : null,
    approvalStatus: resolvedRxStatus,
    doctorApproval: {
      approved: resolvedRxStatus === 'approved',
      approvedAt: resolvedRxStatus === 'approved' ? nowIso : null,
      approvedBy: resolvedRxStatus === 'approved' ? (finalDoctorName || 'Treating Physician') : null,
      source: requiresHumanGate ? 'pending_pharmacist_review' : 'imported_signed_clinical_report',
    },
    validationStatus: (hasUnmappedItems || resolvedSanity?.hasCritical || lowConfidence) ? 'Needs Review' : 'Ready',
    safetyWarnings: Array.from(new Set([
      ...((Array.isArray(resolvedSanity?.warnings) ? resolvedSanity.warnings : []).map((w) => w.message)),
    ])),
    ...(sourceFileHash ? { sourceFileHash } : {}),
    ...(cloudStoragePath ? { cloudStoragePath } : {}),
    ...(cloudStorageUri ? { cloudStorageUri } : {}),
    ...(importIdempotencyKey ? { importIdempotencyKey } : {}),
    ...(aiAuditMetrics ? { aiAuditMetrics } : {}),
    treatmentProgram: safeParts[0]?.treatmentProgram || 'Compounding',
    treatmentType: baseTreatmentLabel,
    treatmentTitle: finalTreatmentTitle,
    importSource: 'fagron_genomics',
    posology: safeParts[0]?.posology || '',
    volume: resolveDeterministicVolume(safeParts[0], reviewData),
    dispensingForm: safeParts[0]?.dispensingForm || 'Magistral Formulation',
    prescriptionDate: reviewData?.mfgDate || reviewData?.prescriptionDate || nowIso.split('T')[0],
    duration: resolvedDuration,
    courseDurationDays,
    applicationInstructions,
    parts: safeParts,
    formulationBlocks: safeParts,
    partsCount: safeParts.length,
    isMultiPart: safeParts.length > 1,
    items: safeItems,
    prescriptionLines: safeItems,
    importedAt: nowIso,
    createdAt,
    updatedAt,
  };
}
