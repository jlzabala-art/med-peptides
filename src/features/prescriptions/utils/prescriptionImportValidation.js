/**
 * prescriptionImportValidation.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure, Firebase-free clinical validation, field confidence semaphores,
 * AI-vs-human edit diff tracking, and browser SHA-256 helpers for the
 * Atlas Prescription Import pipeline.
 */

// Table-driven clinical compounding safety ceilings (uniform lookup, zero duplicate if/elif blocks)
export const CLINICAL_DOSE_CEILINGS = Object.freeze([
  { pattern: /\bminoxidil\b/i, route: 'oral', unit: 'mg', max: 10, label: 'Oral Minoxidil' },
  { pattern: /\bminoxidil\b/i, route: 'topical', unit: '%', max: 10, label: 'Topical Minoxidil' },
  { pattern: /\bdutasteride\b/i, route: 'oral', unit: 'mg', max: 2.5, label: 'Oral Dutasteride' },
  { pattern: /\bdutasteride\b/i, route: 'topical', unit: '%', max: 0.5, label: 'Topical Dutasteride' },
  { pattern: /\bfinasteride\b/i, route: 'oral', unit: 'mg', max: 5, label: 'Oral Finasteride' },
  { pattern: /\bfinasteride\b/i, route: 'topical', unit: '%', max: 0.25, label: 'Topical Finasteride' },
  { pattern: /\btretinoin\b|\bretinoic\s+acid\b/i, route: 'topical', unit: '%', max: 0.15, label: 'Topical Tretinoin' },
  { pattern: /\bspironolactone\b/i, route: 'oral', unit: 'mg', max: 200, label: 'Oral Spironolactone' },
  { pattern: /\bberberine\b/i, route: 'oral', unit: 'mg', max: 2000, label: 'Oral Berberine' },
  { pattern: /\bubiquinol\b|\bcoq10\b/i, route: 'oral', unit: 'mg', max: 600, label: 'Oral CoQ10 / Ubiquinol' },
  { pattern: /\bmicro(nized)?\s*progesterone\b|\bprogesterone\b/i, route: 'oral', unit: 'mg', max: 400, label: 'Oral Progesterone' },
  { pattern: /\btadalafil\b/i, route: 'oral', unit: 'mg', max: 20, label: 'Oral Tadalafil' },
]);

// Micro-dosed actives where extracting grams ("g") almost always indicates an OCR mg/mcg error
const MICRO_DOSED_ACTIVES_PATTERN = /\b(tretinoin|biotin|selenium|methylcobalamin|cyanocobalamin|b12|folate|methylfolate|melatonin|vitamin\s*d3|cholecalciferol|estradiol|liothyronine|t3|dutasteride|finasteride)\b/i;

const ORAL_ROUTE_PATTERN = /\b(caps?|capsules?|cápsulas?|tablet|oral|syrspend|lozenge)\b/i;
const TOPICAL_ROUTE_PATTERN = /\b(topical|solution|trichosol|trichooil|foam|espumil|cream|pentravan|gel|ointment|lotion|scalp|shampoo|spray)\b/i;

/**
 * Computes SHA-256 hex digest of a File/Blob in the browser (or returns null if unavailable).
 */
export async function computeFileSha256Hex(file) {
  if (!file || typeof file.arrayBuffer !== 'function') return null;
  const subtle = globalThis?.crypto?.subtle;
  if (!subtle) return null;
  try {
    const buffer = await file.arrayBuffer();
    const digest = await subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

/**
 * Parses numeric dose + unit from strings like "5 mg", "0.5%", "500 mcg", "2.5 mg/mL".
 */
export function parseIngredientDose(doseStr) {
  const raw = String(doseStr || '').trim();
  if (!raw) return null;
  const match = raw.match(/(\d+(?:[.,]\d+)?)\s*(%|mcg|µg|ug|mg|g|iu|ui)\b/i);
  if (!match) return null;
  const numeric = Number(match[1].replace(',', '.'));
  if (!Number.isFinite(numeric)) return null;
  let unit = match[2].toLowerCase();
  if (unit === 'µg' || unit === 'ug') unit = 'mcg';
  if (unit === 'ui') unit = 'iu';
  return { value: numeric, unit, raw };
}

/**
 * Checks whether a patient name string looks like an anonymized barcode/sample code instead of a human name.
 */
export function looksLikeBarcodePatientName(name) {
  const clean = String(name || '').trim();
  if (!clean) return false;
  if (/^(patient\s*#?|id\s*#?)\s*[A-Z0-9-]{4,}$/i.test(clean)) return true;
  if (/^(BOX|DBU|AATRI|AATEL|AANUT|AAACN)[A-Z0-9-]+$/i.test(clean)) return true;
  if (!/\s/.test(clean) && /\d/.test(clean) && clean.length >= 6) return true;
  return false;
}

/**
 * Runs deterministic clinical dose, unit, duplication, and date sanity guardrails across blocks.
 *
 * @param {Array} blocks
 * @param {Object} reviewData
 * @returns {{ warnings: Array, hasCritical: boolean, hasWarnings: boolean }}
 */
export function validateClinicalDoseSanity(blocks = [], reviewData = {}) {
  const safeBlocks = Array.isArray(blocks) ? blocks : [];
  const warnings = [];
  const seenActivesByBlock = new Map();

  // 1. Patient name sanity check
  if (looksLikeBarcodePatientName(reviewData?.patientName)) {
    warnings.push({
      code: 'PATIENT_NAME_IS_CODE',
      severity: 'critical',
      field: 'patientName',
      message: `Patient name ("${reviewData.patientName}") resembles an anonymized code/barcode. Verify full patient name on original document.`,
    });
  }

  // 2. Date validity check (future > 2 days or older than 180 days)
  const rawDate = String(reviewData?.mfgDate || reviewData?.prescriptionDate || '').trim();
  if (rawDate) {
    const parsedDate = new Date(rawDate);
    if (!Number.isNaN(parsedDate.getTime())) {
      const diffDays = (Date.now() - parsedDate.getTime()) / (1000 * 60 * 60 * 24);
      if (diffDays < -2) {
        warnings.push({
          code: 'FUTURE_PRESCRIPTION_DATE',
          severity: 'warning',
          field: 'mfgDate',
          message: `Document date (${rawDate}) is in the future. Confirm issue date with the original PDF.`,
        });
      } else if (diffDays > 180 && !reviewData?.isLabResult) {
        warnings.push({
          code: 'EXPIRED_PRESCRIPTION_WINDOW',
          severity: 'warning',
          field: 'mfgDate',
          message: `Prescription date (${rawDate}) is more than 180 days old (${Math.round(diffDays)} days). Verify dispensing validity.`,
        });
      }
    }
  }

  // 3. Formula-level volume & active ingredient sanity checks
  safeBlocks.forEach((block, bIdx) => {
    const routeCorpus = `${block?.treatmentType || ''} ${block?.dispensingForm || ''} ${block?.posology || ''}`;
    const isOral = ORAL_ROUTE_PATTERN.test(routeCorpus);
    const isTopical = TOPICAL_ROUTE_PATTERN.test(routeCorpus) && !isOral;
    const blockRoute = isOral ? 'oral' : isTopical ? 'topical' : 'any';

    // Capsule / unit ceiling check
    const volMatch = String(block?.volume || '').match(/(\d+)\s*(caps?|capsules?|cápsulas?|units?)/i);
    if (volMatch) {
      const capCount = Number(volMatch[1]);
      if (Number.isFinite(capCount) && capCount > 360) {
        warnings.push({
          code: 'EXCESSIVE_CAPSULE_COUNT',
          severity: 'warning',
          field: `block-${bIdx}-volume`,
          message: `Formula ${bIdx + 1}: total unit count (${capCount} capsules) exceeds 360 units. Check daily doses × days arithmetic.`,
        });
      }
    }

    const items = Array.isArray(block?.items) ? block.items : [];
    items.forEach((item, itIdx) => {
      if (!item || item.isVehicleOrBase) return;
      const itemName = String(item.name || item.productName || item.activeIngredient || '').trim();
      if (!itemName) return;

      // Track across blocks for cross-phase duplication
      const normKey = itemName.toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
      if (normKey) {
        const prevBlockIdx = seenActivesByBlock.get(normKey);
        if (prevBlockIdx !== undefined && prevBlockIdx !== bIdx) {
          warnings.push({
            code: 'CROSS_PHASE_DUPLICATE_ACTIVE',
            severity: 'warning',
            field: `block-${bIdx}-item-${itIdx}`,
            message: `"${itemName}" appears in both Formula ${prevBlockIdx + 1} and Formula ${bIdx + 1}. Confirm intentional cumulative dosing.`,
          });
        } else if (prevBlockIdx === undefined) {
          seenActivesByBlock.set(normKey, bIdx);
        }
      }

      const parsedDose = parseIngredientDose(item.dose || item.strength || item.dosage);
      if (!parsedDose) return;

      // Micro-dosed active mistakenly extracted in grams ("g")
      if (parsedDose.unit === 'g' && MICRO_DOSED_ACTIVES_PATTERN.test(itemName)) {
        warnings.push({
          code: 'SUSPICIOUS_GRAM_UNIT',
          severity: 'critical',
          field: `block-${bIdx}-item-${itIdx}`,
          message: `Formula ${bIdx + 1}: "${itemName}" has unit "g" (${parsedDose.raw}). Likely OCR error for mg or mcg — verify against original Rx.`,
        });
      }

      // Check ceiling table uniformly
      for (const rule of CLINICAL_DOSE_CEILINGS) {
        if (!rule.pattern.test(itemName)) continue;
        if (rule.route !== blockRoute && blockRoute !== 'any') continue;
        if (rule.unit === 'mg' && parsedDose.unit === 'g') {
          const mgVal = parsedDose.value * 1000;
          if (mgVal > rule.max) {
            warnings.push({
              code: 'DOSE_CEILING_EXCEEDED',
              severity: 'critical',
              field: `block-${bIdx}-item-${itIdx}`,
              message: `Formula ${bIdx + 1}: ${rule.label} (${parsedDose.raw} = ${mgVal} mg) exceeds typical maximum (${rule.max} ${rule.unit}).`,
            });
          }
        } else if (rule.unit === parsedDose.unit && parsedDose.value > rule.max) {
          warnings.push({
            code: 'DOSE_CEILING_EXCEEDED',
            severity: 'critical',
            field: `block-${bIdx}-item-${itIdx}`,
            message: `Formula ${bIdx + 1}: ${rule.label} (${parsedDose.raw}) exceeds standard reference ceiling (${rule.max} ${rule.unit}).`,
          });
        }
      }
    });
  });

  const hasCritical = warnings.some((w) => w.severity === 'critical');
  return {
    warnings,
    hasCritical,
    hasWarnings: warnings.length > 0,
  };
}

/**
 * Assesses field-level OCR confidence and determines whether human pharmacy verification is required.
 */
export function assessExtractionConfidence(reviewData = {}) {
  const confidenceScore = Number(reviewData?.extractedData?.confidenceScore ?? 100);
  const blocks = Array.isArray(reviewData?.blocks) ? reviewData.blocks : [];
  const items = blocks.flatMap((b) => (Array.isArray(b?.items) ? b.items : []));
  const unmappedItems = items.filter((it) => it && !it.isVehicleOrBase && (!it.productId || it.isPlaceholder || it._needsProductMapping));
  const sanity = validateClinicalDoseSanity(blocks, reviewData);

  const patientNameStr = String(reviewData?.patientName || '').trim();
  const doctorNameStr = String(reviewData?.doctorName || '').trim();
  const doctorLicenseStr = String(reviewData?.doctorLicense || '').trim();
  const dateStr = String(reviewData?.mfgDate || reviewData?.prescriptionDate || '').trim();
  const codeStr = String(reviewData?.protocolNumber || reviewData?.boxId || reviewData?.fileNumber || '').trim();

  const fieldStatus = {
    patientName: !patientNameStr || looksLikeBarcodePatientName(patientNameStr) ? 'red' : confidenceScore < 80 ? 'amber' : 'green',
    doctorName: !doctorNameStr ? 'red' : confidenceScore < 80 ? 'amber' : 'green',
    doctorLicense: !doctorLicenseStr ? 'amber' : 'green',
    mfgDate: !dateStr ? 'red' : sanity.warnings.some((w) => w.field === 'mfgDate') ? 'amber' : 'green',
    protocolNumber: !codeStr ? 'amber' : 'green',
    ingredients: reviewData?.isLabResult
      ? 'green'
      : unmappedItems.length > 0 || sanity.hasCritical
        ? 'amber'
        : 'green',
  };

  const reviewReasons = [];
  if (unmappedItems.length > 0) {
    reviewReasons.push(`${unmappedItems.length} unmapped active ingredient(s)`);
  }
  if (Number.isFinite(confidenceScore) && confidenceScore < 80) {
    reviewReasons.push(`Low OCR confidence (${confidenceScore}%)`);
  }
  if (!doctorNameStr) reviewReasons.push('Missing prescribing physician');
  if (!dateStr) reviewReasons.push('Missing document date');
  if (sanity.hasCritical) reviewReasons.push('Clinical dose/patient guardrail alert');

  return {
    confidenceScore: Number.isFinite(confidenceScore) ? confidenceScore : 100,
    fieldStatus,
    unmappedCount: unmappedItems.length,
    clinicalSanity: sanity,
    needsPharmacyReview: reviewReasons.length > 0,
    reviewReasons,
  };
}

/**
 * Computes diff telemetry between Gemini raw extraction and final human-reviewed payload.
 * Used to measure OCR accuracy and track manual edits without altering Rx behavior.
 */
export function computeExtractionDiffMetrics(rawExtracted = {}, reviewData = {}) {
  if (!rawExtracted || typeof rawExtracted !== 'object' || !reviewData) {
    return { totalEdits: 0, editedFields: [] };
  }

  const norm = (v) => String(v ?? '').trim();
  const editedFields = [];

  const rawPatientName = typeof rawExtracted.patient === 'object' ? rawExtracted.patient?.name : rawExtracted.patient;
  if (norm(rawPatientName) && norm(rawPatientName) !== norm(reviewData.patientName)) {
    editedFields.push('patientName');
  }

  const rawDoctorName = typeof rawExtracted.doctor === 'object' ? rawExtracted.doctor?.name : rawExtracted.doctor;
  if (norm(rawDoctorName) && norm(rawDoctorName) !== norm(reviewData.doctorName)) {
    editedFields.push('doctorName');
  }

  const rawClinic = rawExtracted.doctor?.clinicName || rawExtracted.clinic || '';
  if (norm(rawClinic) && norm(rawClinic) !== norm(reviewData.clinicName)) {
    editedFields.push('clinicName');
  }

  const rawCode = rawExtracted.fileNumber || rawExtracted.prescriptionNumber || rawExtracted.labResult?.protocolNumber || '';
  if (norm(rawCode) && norm(rawCode) !== norm(reviewData.protocolNumber)) {
    editedFields.push('protocolNumber');
  }

  const rawDate = rawExtracted.prescriptionDate || rawExtracted.date || rawExtracted.labResult?.protocolDate || '';
  if (norm(rawDate) && norm(rawDate) !== norm(reviewData.mfgDate)) {
    editedFields.push('mfgDate');
  }

  const rawBlocks = Array.isArray(rawExtracted.formulationBlocks) ? rawExtracted.formulationBlocks : [];
  const curBlocks = Array.isArray(reviewData.blocks) ? reviewData.blocks : [];
  if (rawBlocks.length > 0 && rawBlocks.length !== curBlocks.length) {
    editedFields.push('blocksCount');
  }

  let editedItems = 0;
  curBlocks.forEach((b, idx) => {
    const rb = rawBlocks[idx];
    if (!rb) return;
    if (norm(rb.posology) && norm(rb.posology) !== norm(b.posology)) editedFields.push(`block_${idx}_posology`);
    if (norm(rb.volume) && norm(rb.volume) !== norm(b.volume)) editedFields.push(`block_${idx}_volume`);
    const rItems = Array.isArray(rb.items) ? rb.items : [];
    const cItems = Array.isArray(b.items) ? b.items : [];
    cItems.forEach((it, itIdx) => {
      const rit = rItems[itIdx];
      if (!rit || norm(rit.name) !== norm(it.name) || norm(rit.dose) !== norm(it.dose)) {
        editedItems += 1;
      }
    });
  });

  if (editedItems > 0) editedFields.push('ingredients');

  return {
    totalEdits: editedFields.length + editedItems,
    editedItems,
    editedFields: Array.from(new Set(editedFields)),
    confidenceScore: rawExtracted.confidenceScore ?? null,
    modelUsed: rawExtracted._aiMeta?.modelUsed || null,
    durationMs: rawExtracted._aiMeta?.durationMs || null,
  };
}
