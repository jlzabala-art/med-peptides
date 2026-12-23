'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import {
  Upload, X, CheckCircle2, Activity, AlertCircle, ArrowLeft, Check,
  Stethoscope, Building2, Calendar, User, Pill, FlaskConical, Dna, FileText,
  Trash2, Plus, Eye, Edit3, ChevronDown, ChevronUp, Layers, Sparkles, Search, RefreshCw,
  ShieldAlert, ShieldCheck
} from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { collection, doc, setDoc, addDoc, serverTimestamp } from '@/repositories/uiDataRepository';
// eslint-disable-next-line no-restricted-imports -- fallback write when server session is unavailable + lab_results collection
import { db, auth } from '../../../firebase';
import { prescriptionSchema } from '../../../schemas/prescriptionSchema';
import { resolveIngredients } from '../../../services/apiIngredientMatcher';
import { syncPrescriptionToAlgolia, syncPatientToAlgolia } from '../../../services/algoliaSyncService';
import { searchAlgoliaFederated } from '../../../services/algoliaSearch';
import AIContextBadge from '../../../components/ui/AIContextBadge';
import { processPrescriptionZohoOnImport } from '../../../actions/zohoAutoIngestMatcher';
import ClinicPicker from '../../../components/admin/patients/ClinicPicker';
import PhysicianPicker from '../../../components/admin/patients/PhysicianPicker';
import RxLabelPreviewStep from './RxLabelPreviewStep';
import AlgoliaIngredientSearchInput from './AlgoliaIngredientSearchInput';
import OriginalRxSplitViewer from './OriginalRxSplitViewer';
import BatchImportQueueBar from './BatchImportQueueBar';
import { usePrescriptionExtraction } from '../../../hooks/usePrescriptionExtraction';
import { buildImportedPrescriptionPayload } from '../utils/buildImportedPrescriptionPayload';
import {
  computeFileSha256Hex,
  assessExtractionConfidence,
  computeExtractionDiffMetrics,
} from '../utils/prescriptionImportValidation';
import { resolveDoctorProfile } from '../../../services/doctorDirectoryService';
import { isGalenicVehicleOrBase } from '../../../services/prescriptionAiService';
import {
  resolveDeterministicVolume,
  resolveCanonicalProductTitle,
  isTrichoSolFormulation,
  isHormonalTransdermalCream,
  TRICHOSOL_OFFICIAL_POSOLOGY,
  buildHormonalCreamDirections,
  detectDestinationCountry,
  DESTINATION_COUNTRY_OPTIONS,
  shouldMaskHormoneIngredientsForDestination,
} from '../../../lib/clinical/prescriptionRulesEngine';

function extractIngredientTokens(obj = {}) {
  const names = [];
  const pushName = (val) => {
    if (!val) return;
    const clean = String(val)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
    if (clean && !names.includes(clean)) names.push(clean);
  };

  if (Array.isArray(obj?.searchableItems)) {
    obj.searchableItems.forEach(pushName);
  }
  if (Array.isArray(obj?.items)) {
    obj.items.forEach((it) => pushName(it?.name || it?.productName || it?.activeIngredient));
  }
  const blockList = obj?.blocks || obj?.parts || obj?.formulationBlocks || [];
  if (Array.isArray(blockList)) {
    blockList.forEach((b) => {
      pushName(b?.dispensingForm || b?.treatmentType || b?.title);
      const bItems = b?.items || b?.ingredients || [];
      if (Array.isArray(bItems)) {
        bItems.forEach((it) => pushName(it?.name || it?.productName || it?.activeIngredient));
      }
    });
  }
  return names;
}

function extractFormulaFingerprint(obj = {}) {
  const blockList = obj?.blocks || obj?.parts || obj?.formulationBlocks || [];
  const partsCount =
    (Array.isArray(blockList) && blockList.length > 0 && blockList.length) ||
    Number(obj?.partsCount || obj?.totalParts || 1);
  const tokens = extractIngredientTokens(obj).slice(0, 8).sort();
  if (tokens.length === 0) return '';
  return `${partsCount}::${tokens.join('|')}`;
}

function detectTestKind(obj = {}, fallbackTestType = '') {
  const ingJoined = extractIngredientTokens(obj).join(' ').toUpperCase();
  const corpus = [
    obj?.protocolNumber,
    obj?.boxId,
    obj?.code,
    obj?.rxCode,
    obj?.prescriptionNumber,
    obj?.fileNumber,
    obj?.testType,
    obj?.testName,
    obj?.extractedData?.fagronDetails?.testName,
    obj?.extractedData?.fagronDetails?.boxId,
    obj?.sourceContext,
    obj?.treatmentType,
    obj?.treatmentTitle,
    obj?.title,
    fallbackTestType,
  ]
    .filter(Boolean)
    .join(' ')
    .toUpperCase();

  if (/AATRI|TRICHO/.test(corpus)) return 'TrichoTest';
  if (/AATEL|TELO/.test(corpus)) return 'TeloTest';
  if (/AAACN|ACNE/.test(corpus)) return 'AcneTest';
  if (/AANUT|24GEN|NUTRIGEN/.test(corpus)) return 'NutriGenomics';
  if (/BLOODO|NAD/.test(corpus)) return 'Biomarker Lab';

  // Ingredient-level signature detection when PDF filename or extracted title is generic
  if (/TRICHOSOL|TRICHOOIL|TRICHOWASH|LATANOPROST|DUTASTERIDE/.test(ingJoined)) return 'TrichoTest';
  if (/GREENSELECT|TELOMER/.test(ingJoined) || (/GINKGO/.test(ingJoined) && /ASTAXANTHIN/.test(ingJoined))) return 'TeloTest';
  if (/ESPUMIL|NOURIVAN|CLINDAMYCIN|AZELAIC/.test(ingJoined)) return 'AcneTest';

  return 'Compounded Rx';
}

function makeImportRequestId() {
  if (typeof globalThis?.crypto?.randomUUID === 'function') {
    return `imp_${globalThis.crypto.randomUUID()}`;
  }
  return `imp_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function getBearerAuthHeaders() {
  try {
    const token = await auth?.currentUser?.getIdToken?.();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

const SEMAPHORE_STYLES = {
  green: { dot: '#16a34a', border: '#cbd5e1', bg: '#ffffff', label: 'Verified' },
  amber: { dot: '#d97706', border: '#fcd34d', bg: '#fffbeb', label: 'Verify' },
  red: { dot: '#dc2626', border: '#fca5a5', bg: '#fef2f2', label: 'Required' },
};

function normalizeExtractedToReviewData(extractedData, context = {}) {
  const isLab = extractedData.documentType === 'LabResult' || !!extractedData.labResult;
  const lr = extractedData.labResult || {};
  const pCode = lr.patientCode || extractedData.patient?.code || extractedData.fileNumber || extractedData.prescriptionNumber || '';

  const geneticReportDate =
    lr.protocolDate ||
    lr.analysisDate ||
    extractedData.fagronDetails?.reportDate ||
    extractedData.fagron?.reportDate ||
    extractedData.geneticResultDate ||
    extractedData.reportDate ||
    extractedData.prescriptionDate ||
    extractedData.date ||
    '';

  const patientName = isLab
    ? (pCode ? `Patient #${pCode}` : (extractedData.patient?.name || 'Verified Patient'))
    : ((typeof extractedData.patient === 'object' ? extractedData.patient?.name : extractedData.patient) || context.patientName || '');

  let clinicName = extractedData.doctor?.clinicName || extractedData.clinic || (isLab ? 'Shamma Clinic by Novomed LLC' : '');
  let doctorName = (typeof extractedData.doctor === 'object' ? extractedData.doctor?.name : extractedData.doctor) || context.doctorName || (isLab ? 'Dr. Çağatay Sezgin, MD, FISHRS' : '');
  let doctorLicense = extractedData.doctor?.licenseNumber || extractedData.doctorLicense || '';
  let doctorId = extractedData.matchedDoctor?.id || (isLab ? 'z3aUIMaYsPViG1JgM95r' : '');
  let clinicId = extractedData.matchedClinic?.id || '';
  let matchedByDirectory = false;

  const dirDoctor = resolveDoctorProfile(doctorLicense || doctorName || clinicName);
  if (dirDoctor) {
    doctorId = doctorId || dirDoctor.id || '';
    doctorName = dirDoctor.name || doctorName;
    doctorLicense = doctorLicense || dirDoctor.license || dirDoctor.licenseNumber || '';
    clinicName = clinicName || dirDoctor.clinicName || dirDoctor.clinic || '';
    clinicId = clinicId || dirDoctor.clinicId || '';
    matchedByDirectory = true;
  }

  const resolveBlockPosology = (b) => {
    const direct = b?.posology || b?.directions || b?.instructions || b?.usage || '';
    if (String(direct).trim()) return String(direct).trim();
    if (Array.isArray(b?.posologySteps) && b.posologySteps.length > 0) {
      return b.posologySteps.map((s) => String(s || '').trim()).filter(Boolean).join(' ');
    }
    return String(extractedData.posology || extractedData.directions || '').trim();
  };

  const rawBlocks = (extractedData.formulationBlocks && extractedData.formulationBlocks.length > 0)
    ? extractedData.formulationBlocks
    : [{
        treatmentType: extractedData.treatmentTitle || 'Compounded Pharmaceutical Formula',
        treatmentProgram: extractedData.clinicalCategory || 'Compounding',
        dispensingForm: extractedData.dispensingForm || 'Magistral Solution',
        volume: resolveDeterministicVolume(extractedData, extractedData),
        posology: extractedData.posology || extractedData.directions || '',
        items: Array.isArray(extractedData.ingredients) ? extractedData.ingredients : []
      }];

  const normalizedBlocks = rawBlocks.map((b, bIdx) => {
    const rawItems = Array.isArray(b.items) ? b.items : (Array.isArray(b.ingredients) ? b.ingredients : []);
    const parsedDays = Number(b.treatmentDays);
    const vehicleCorpus = [
      typeof b.vehicleBase === 'object' ? b.vehicleBase?.name : b.vehicleBase,
      b.dispensingForm,
      b.treatmentType,
      b.phaseName,
      ...rawItems.map((it) => it.name || it.activeIngredient || ''),
    ].filter(Boolean).join(' ');

    const resolvedVolume = resolveDeterministicVolume(b, extractedData);
    let resolvedPosology = resolveBlockPosology(b);
    let resolvedTreatmentType = resolveCanonicalProductTitle(
      b.treatmentType || b.phaseName || b.treatmentProgram || `Formula ${bIdx + 1}`,
      vehicleCorpus
    );

    if (isTrichoSolFormulation(b, vehicleCorpus)) {
      resolvedTreatmentType = resolveCanonicalProductTitle(resolvedTreatmentType, `${vehicleCorpus} TrichoSol`);
      resolvedPosology = TRICHOSOL_OFFICIAL_POSOLOGY;
    } else if (isHormonalTransdermalCream(b, vehicleCorpus)) {
      resolvedPosology = buildHormonalCreamDirections(
        { ...b, posology: resolvedPosology },
        { usePumpUnit: false, fallbackCorpus: `${extractedData.diagnosis || ''} ${extractedData.clinicalNotes || ''}` }
      );
    }

    return {
      treatmentType: resolvedTreatmentType,
      treatmentProgram: b.treatmentProgram || 'Compounding',
      dispensingForm: b.dispensingForm || 'Magistral Solution',
      volume: resolvedVolume,
      duration: b.duration || '',
      treatmentDays: Number.isFinite(parsedDays) && parsedDays > 0 ? parsedDays : null,
      timeOfDay: b.timeOfDay || '',
      posology: resolvedPosology,
      posologySteps: Array.isArray(b.posologySteps) ? b.posologySteps : [],
      safetyWarnings: Array.isArray(b.safetyWarnings) ? b.safetyWarnings : [],
      items: rawItems.map((it, itIdx) => ({
        id: `item_${bIdx}_${itIdx}_${Date.now()}`,
        name: it.name || it.activeIngredient || '',
        dose: it.dose || it.strength || it.dosage || '',
        isVehicleOrBase: Boolean(it.isVehicleOrBase || isGalenicVehicleOrBase(it.name || it.activeIngredient || '')),
        productId: it.productId || null,
        sku: it.sku || '',
        isPlaceholder: !!it._isPlaceholder,
      })),
    };
  });

  return {
    isLabResult: isLab,
    extractedData,
    matchedByDirectory,
    labTestName: lr.testName || 'Nicotinamide Adenine Dinucleotide (NAD+) Quantitative Test',
    labBiomarker: lr.biomarker || 'NAD+ (Total Intracellular)',
    labValue: lr.value != null ? lr.value : (extractedData.value || ''),
    labUnit: lr.unit || 'µmol/L',
    labZone: lr.zone || 'yellow',
    labZoneLabel: lr.zoneLabel || 'Insufficient / Suboptimal',
    protocolNumber: pCode || lr.protocolNumber || extractedData.prescriptionNumber || '',
    sampleType: lr.sampleType || 'Dried Blood Spot (DBS)',
    collectionDate: lr.collectionDate || '',
    receiptDate: lr.receiptDate || '',
    analysisDate: lr.analysisDate || '',
    laboratory: lr.laboratory || 'LifeLab1 / Bloodo',
    interpretation: lr.interpretation || '',
    patientName,
    patientCode: pCode,
    patientDob: extractedData.patient?.dob || extractedData.dob || '',
    patientAge: lr.patientAge || extractedData.patient?.age || '',
    patientGender: lr.patientGender || extractedData.patient?.gender || (isLab ? 'Male' : ''),
    patientIdNumber: extractedData.patient?.idNumber || '',
    patientPhone: extractedData.patient?.phone || '',
    patientEmail: extractedData.patient?.email || '',
    clinicName,
    clinicId,
    destinationCountry: detectDestinationCountry({
      ...extractedData,
      code: pCode || lr.protocolNumber || extractedData.prescriptionNumber || '',
    }),
    doctorName,
    doctorId,
    doctorLicense,
    mfgDate: geneticReportDate || new Date().toISOString().split('T')[0],
    prescriptionDate: extractedData.prescriptionDate || geneticReportDate || '',
    testName: isLab ? (lr.testName || 'Bloodo NAD+ Test') : (extractedData.fagronDetails?.testName || extractedData.documentType || 'TrichoTest'),
    boxId: extractedData.fagronDetails?.boxId || (isLab ? lr.protocolNumber : ''),
    blocks: normalizedBlocks,
  };
}

function estimatePass1Preflight(file) {
  const name = String(file?.name || '').toLowerCase();
  const sizeKb = Math.max(1, Math.round((file?.size || 0) / 1024));
  let testType = 'Compounded Prescription';
  let estimatedSeconds = 8;

  if (/tricho|aatri/.test(name)) {
    testType = 'Fagron TrichoTest';
    estimatedSeconds = 14;
  } else if (/telo|aatel/.test(name)) {
    testType = 'Fagron TeloTest';
    estimatedSeconds = 14;
  } else if (/acne|aaacn/.test(name)) {
    testType = 'Fagron AcneTest';
    estimatedSeconds = 14;
  } else if (/24gen|dna|nutri/.test(name)) {
    testType = '24Genomics Report';
    estimatedSeconds = 18;
  } else if (sizeKb > 1500) {
    testType = 'Multi-Page Clinical Dossier';
    estimatedSeconds = 15;
  }

  return { testType, estimatedSeconds, sizeKb };
}

function formatShortDate(raw) {
  if (!raw) return '—';
  if (typeof raw === 'object') {
    const sec = raw.seconds ?? raw._seconds;
    if (typeof sec === 'number') {
      return new Date(sec * 1000).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  }
  if (typeof raw === 'number') {
    const ms = raw < 1e12 ? raw * 1000 : raw;
    return new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function classifyDuplicateMatch(existingRx, currentData, fallbackTestType = '') {
  if (!existingRx || !currentData) return 'none';
  const existingCode = String(existingRx.code || existingRx.rxCode || existingRx.protocolNumber || existingRx.fileNumber || existingRx.id || '').trim().toUpperCase();
  const currentCode = String(currentData.protocolNumber || currentData.boxId || currentData.fileNumber || '').trim().toUpperCase();
  const existingKind = detectTestKind(existingRx);
  const currentKind = detectTestKind(currentData, fallbackTestType);

  const sameCode = Boolean(existingCode && currentCode && existingCode === currentCode);
  const sameKind = existingKind === currentKind;
  const existingFp = extractFormulaFingerprint(existingRx);
  const currentFp = extractFormulaFingerprint(currentData);
  const differentFormula = Boolean(existingFp && currentFp && existingFp !== currentFp);

  const existingDateRaw = existingRx.mfgDate || existingRx.manufacturingDate || existingRx.reportDate || existingRx.prescriptionDate || existingRx.date || existingRx.createdAt;
  const currentDateRaw = currentData.mfgDate || currentData.manufacturingDate || currentData.reportDate || currentData.prescriptionDate || currentData.date;
  const t1 = existingDateRaw ? new Date(existingDateRaw).getTime() : NaN;
  const t2 = currentDateRaw ? new Date(currentDateRaw).getTime() : NaN;
  const daysApart = !Number.isNaN(t1) && !Number.isNaN(t2) ? Math.abs(t2 - t1) / (1000 * 60 * 60 * 24) : null;

  // 1. Different test kind (e.g. TeloTest vs TrichoTest vs AcneTest vs NutriGen) -> ALWAYS a separate test, even on the same day
  if (!sameKind) {
    return 'different_test';
  }
  // 2. Exact same code & same test kind
  if (sameCode && sameKind) {
    if (daysApart === null || daysApart <= 7) return 'exact_duplicate';
    return 'refill_candidate';
  }
  // 3. Different codes on the same day or with different formula composition -> separate prescription/test
  if (existingCode && currentCode && existingCode !== currentCode) {
    if (differentFormula || (daysApart !== null && daysApart <= 7)) {
      return 'different_test';
    }
    return 'refill_candidate';
  }
  // 4. Same test kind without distinct codes: check formula fingerprint
  if (differentFormula) {
    return 'different_test';
  }
  if (sameKind) {
    if (!currentCode && daysApart !== null && daysApart <= 7) return 'exact_duplicate';
    return 'refill_candidate';
  }
  return 'different_test';
}

function validateCompoundingReadiness(data) {
  if (!data) return { isComplete: true, missingItems: [] };
  const missing = [];
  if (!String(data.patientName || '').trim()) {
    missing.push({ key: 'patient', label: 'Patient Name' });
  }
  if (!String(data.doctorName || '').trim()) {
    missing.push({ key: 'doctor', label: 'Prescribing Physician' });
  }
  if (!String(data.mfgDate || data.date || '').trim()) {
    missing.push({ key: 'date', label: 'Issue / Report Date' });
  }
  const blocks = Array.isArray(data.blocks) ? data.blocks : [];
  if (blocks.length === 0) {
    missing.push({ key: 'formulas', label: 'At least 1 Formula' });
  } else {
    blocks.forEach((blk, idx) => {
      const fNum = idx + 1;
      if (!String(blk?.dispensingForm || blk?.treatmentType || blk?.dosageForm || '').trim()) {
        missing.push({ key: `form-${idx}`, label: `Formula ${fNum}: Dosage Form` });
      }
      if (!String(blk?.volume || '').trim()) {
        missing.push({ key: `vol-${idx}`, label: `Formula ${fNum}: Total Volume / Qty` });
      }
      if (!String(blk?.posology || blk?.directions || '').trim()) {
        missing.push({ key: `dir-${idx}`, label: `Formula ${fNum}: Posology / Directions` });
      }
      const apis = Array.isArray(blk?.items) ? blk.items : (Array.isArray(blk?.apis) ? blk.apis : []);
      if (apis.length === 0) {
        missing.push({ key: `apis-${idx}`, label: `Formula ${fNum}: Active Ingredients` });
      } else {
        const missingConc = apis.some((a) => !String(a?.name || a?.ingredient || '').trim() || !String(a?.dose || a?.strength || a?.concentration || a?.quantity || '').trim());
        if (missingConc) {
          missing.push({ key: `conc-${idx}`, label: `Formula ${fNum}: API Name & Concentration` });
        }
      }
    });
  }
  return { isComplete: missing.length === 0, missingItems: missing };
}

/**
 * ImportPrescriptionModal
 * ─────────────────────────────────────────────────────────────────────────────
 * Central Unified Prescription & Laboratory Protocol Import Engine.
 *
 * Capabilities:
 *  - Multimodal AI Extraction with Silent Real-Time Failover Router
 *  - Dual Document Support: Compounded Medical Prescriptions & Lab Biomarkers (Bloodo NAD+)
 *  - Interactive Master-Detail Review & Edit Station:
 *      * Direct Algolia Catalog Search for Active Ingredients
 *      * Exceptional Fallback for Unmapped Custom APIs (Placeholders)
 *      * Full Posology & Dispensing Format Editing
 *      * Real-Time Vector SVG Label Preview before confirming import
 *  - Dual Persistence Pathways:
 *      * Authenticated Admin / Physician Direct Firestore SDK
 *      * Public / Account Manager Safe Server Route (/api/labels/import)
 *  - Mobile & Laptop Responsive (Google Cloud Console UX Standard)
 */
export default function ImportPrescriptionModal({ 
  isOpen, 
  onClose, 
  context = {}, 
  title = "Import Prescription",
  onExtractionComplete,
  persistEndpoint = null,
  onImported = null,
  note = null,
  embeddedPage = false
}) {
  const { extractRawDocument } = usePrescriptionExtraction({
    doctorContext: context,
    persistEndpoint,
    mode: 'label_studio',
  });
  const [uploading, setUploading] = useState(false);
  const [loadingPhase, setLoadingPhase] = useState(0);
  const [preflightEstimate, setPreflightEstimate] = useState({ testType: 'Clinical Document', estimatedSeconds: 12, sizeKb: 0 });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [reviewData, setReviewData] = useState(null);
  const [activeTab, setActiveTab] = useState('editor'); // 'editor' | 'preview'
  const [previewBlockIdx, setPreviewBlockIdx] = useState(0);
  const [expandedBlocks, setExpandedBlocks] = useState({ 0: true });
  const [algoliaMatches, setAlgoliaMatches] = useState({ prescriptions: [], patients: [], checked: false, classification: 'none' });
  const [importMode, setImportMode] = useState('new'); // 'new' | 'refill'
  const [refillTargetRx, setRefillTargetRx] = useState(null);
  const [linkedPatientId, setLinkedPatientId] = useState(null);
  const [originalFileUrl, setOriginalFileUrl] = useState(null);
  const [originalFileType, setOriginalFileType] = useState('');
  const [currentSourceFile, setCurrentSourceFile] = useState(null);
  const [currentFileSha256, setCurrentFileSha256] = useState(null);
  const [shaDuplicateMatch, setShaDuplicateMatch] = useState(null);
  const [humanVerifiedOverride, setHumanVerifiedOverride] = useState(false);
  const [pendingImportRequestId, setPendingImportRequestId] = useState(() => makeImportRequestId());
  const [batchQueue, setBatchQueue] = useState([]);
  const [activeQueueIdx, setActiveQueueIdx] = useState(0);
  const [showOriginalSplit, setShowOriginalSplit] = useState(() => (typeof window !== 'undefined' ? window.innerWidth >= 1024 : true));
  const objectUrlsRef = useRef([]);

  useEffect(() => {
    if (!uploading) {
      setLoadingPhase(0);
      setElapsedSeconds(0);
      return undefined;
    }
    const startMs = Date.now();
    const timer = setInterval(() => {
      const sec = Math.floor((Date.now() - startMs) / 1000);
      setElapsedSeconds(sec);
      if (sec < 2) setLoadingPhase(0);
      else if (sec < Math.max(6, Math.round(preflightEstimate.estimatedSeconds * 0.6))) setLoadingPhase(1);
      else if (sec < Math.max(9, Math.round(preflightEstimate.estimatedSeconds * 0.85))) setLoadingPhase(2);
      else setLoadingPhase(3);
    }, 500);
    return () => clearInterval(timer);
  }, [uploading, preflightEstimate.estimatedSeconds]);

  // Pre-check Algolia + Firestore (read-only) when reviewData is loaded to prevent duplicate patients & detect refills
  useEffect(() => {
    const currentCodeRaw = String(reviewData?.protocolNumber || reviewData?.boxId || reviewData?.fileNumber || '').trim();
    const queryStr = [reviewData?.patientName, currentCodeRaw].filter(Boolean).join(' ').trim();
    if (!reviewData || queryStr.length < 2) {
      setAlgoliaMatches({ prescriptions: [], patients: [], checked: false, classification: 'none' });
      return undefined;
    }
    let active = true;
    Promise.all([
      searchAlgoliaFederated(queryStr, ['prescriptions', 'atlas_patients'], 8).catch(() => null),
      currentCodeRaw
        ? fetch(`/api/labels/load?code=${encodeURIComponent(currentCodeRaw)}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
        : Promise.resolve(null),
    ])
      .then(([res, exactLoadRes]) => {
        if (!active) return;
        const rxs = (res?.prescriptions || []).slice().sort((a, b) => {
          const da = String(a.mfgDate || a.manufacturingDate || a.reportDate || a.date || a.createdAt || '9999');
          const dbDate = String(b.mfgDate || b.manufacturingDate || b.reportDate || b.date || b.createdAt || '9999');
          return da.localeCompare(dbDate);
        });
        const patients = res?.patients || [];
        const currentKind = detectTestKind(reviewData, preflightEstimate.testType);
        const currentCode = currentCodeRaw.toUpperCase();

        // Merge exact Firestore read-only record if /api/labels/load found it
        const firestoreRx = exactLoadRes?.rx || exactLoadRes?.prescription || null;
        let preferredTarget =
          firestoreRx ||
          rxs.find((r) => String(r.code || r.protocolNumber || r.id || '').trim().toUpperCase() === currentCode) ||
          rxs.find((r) => detectTestKind(r) === currentKind) ||
          rxs[0] ||
          null;

        if (firestoreRx && rxs.length > 0) {
          const algoliaMatch = rxs.find((r) => String(r.code || r.id || '').trim().toUpperCase() === currentCode) || {};
          preferredTarget = { ...algoliaMatch, ...firestoreRx };
        }

        const classification = preferredTarget
          ? classifyDuplicateMatch(preferredTarget, reviewData, preflightEstimate.testType)
          : 'none';
        setAlgoliaMatches({ prescriptions: firestoreRx ? [preferredTarget, ...rxs] : rxs, patients, checked: true, classification });
        if (patients[0]?.objectID || patients[0]?.id) {
          setLinkedPatientId(patients[0].objectID || patients[0].id);
        }
        if (preferredTarget) {
          setRefillTargetRx(preferredTarget);
          if (classification === 'exact_duplicate') {
            setImportMode('existing');
          } else if (classification === 'refill_candidate') {
            setImportMode('refill');
          } else {
            setImportMode('new');
          }
        } else {
          setRefillTargetRx(null);
          setImportMode('new');
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [reviewData, preflightEstimate.testType]);

  const confidenceAudit = useMemo(() => (reviewData ? assessExtractionConfidence(reviewData) : null), [reviewData]);

  const resetState = () => {
    setUploading(false);
    setLoadingPhase(0);
    setIsSaving(false);
    setReviewData(null);
    setActiveTab('editor');
    setPreviewBlockIdx(0);
    setExpandedBlocks({ 0: true });
    setAlgoliaMatches({ prescriptions: [], patients: [], checked: false, classification: 'none' });
    setImportMode('new');
    setRefillTargetRx(null);
    setLinkedPatientId(null);
    objectUrlsRef.current.forEach((u) => {
      try { URL.revokeObjectURL(u); } catch { /* noop */ }
    });
    objectUrlsRef.current = [];
    if (originalFileUrl) {
      try { URL.revokeObjectURL(originalFileUrl); } catch { /* noop */ }
    }
    setOriginalFileUrl(null);
    setOriginalFileType('');
    setCurrentSourceFile(null);
    setCurrentFileSha256(null);
    setShaDuplicateMatch(null);
    setHumanVerifiedOverride(false);
    setPendingImportRequestId(makeImportRequestId());
    setBatchQueue([]);
    setActiveQueueIdx(0);
    setShowOriginalSplit(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true);
  };

  const handleRemoveBlock = (blockIdx) => {
    setReviewData((prev) => {
      if (!prev || !Array.isArray(prev.blocks) || prev.blocks.length <= 1) return prev;
      const nextBlocks = prev.blocks.filter((_, idx) => idx !== blockIdx);
      return { ...prev, blocks: nextBlocks };
    });
    setPreviewBlockIdx((prevIdx) => Math.max(0, prevIdx > blockIdx ? prevIdx - 1 : prevIdx));
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const toggleBlockExpanded = (idx) => {
    setExpandedBlocks(prev => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const checkSha256DuplicateOnServer = useCallback(async (sha256) => {
    if (!sha256) return null;
    try {
      const headers = await getBearerAuthHeaders();
      const res = await fetch(`/api/prescriptions/import?sha256=${encodeURIComponent(sha256)}`, {
        headers,
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.found ? json.existingPrescription : null;
    } catch {
      return null;
    }
  }, []);

  const activateQueueEntry = useCallback((entry, idx = 0) => {
    if (!entry) return;
    setActiveQueueIdx(idx);
    setCurrentSourceFile(entry.file || null);
    setOriginalFileUrl(entry.fileUrl || null);
    setOriginalFileType(entry.fileType || '');
    setCurrentFileSha256(entry.sha256 || null);
    setShaDuplicateMatch(entry.duplicateMatch || null);
    setHumanVerifiedOverride(false);
    setPendingImportRequestId(entry.requestId || makeImportRequestId());
    setActiveTab('editor');
    setPreviewBlockIdx(0);
    if (entry.reviewData) {
      setReviewData(entry.reviewData);
      const initialExpanded = {};
      (entry.reviewData.blocks || []).forEach((_, bIdx) => { initialExpanded[bIdx] = true; });
      setExpandedBlocks(initialExpanded);
    } else {
      setReviewData(null);
    }
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setShowOriginalSplit(true);
    }
  }, []);

  const handleSelectQueueItem = useCallback((targetIdx) => {
    setBatchQueue((prev) => {
      if (!prev[activeQueueIdx] || !reviewData) return prev;
      const next = [...prev];
      next[activeQueueIdx] = { ...next[activeQueueIdx], reviewData };
      return next;
    });
    const target = batchQueue[targetIdx];
    if (target) activateQueueEntry(target, targetIdx);
  }, [activeQueueIdx, batchQueue, reviewData, activateQueueEntry]);

  const processSingleFileForReview = useCallback(async (file, { skipShaCheck = false } = {}) => {
    const sha256 = await computeFileSha256Hex(file);
    if (!skipShaCheck && !onExtractionComplete && sha256) {
      const existing = await checkSha256DuplicateOnServer(sha256);
      if (existing) {
        return { status: 'duplicate', sha256, duplicateMatch: existing, reviewData: null };
      }
    }
    const extractedData = await extractRawDocument(file);
    if (onExtractionComplete) {
      return { status: 'callback', sha256, extractedData };
    }
    const normalized = normalizeExtractedToReviewData(extractedData, context);
    return { status: 'ready', sha256, duplicateMatch: null, reviewData: normalized };
  }, [checkSha256DuplicateOnServer, context, extractRawDocument, onExtractionComplete]);

  const handleReextractDuplicateSha = useCallback(async () => {
    if (!currentSourceFile) return;
    try {
      setUploading(true);
      setPreflightEstimate(estimatePass1Preflight(currentSourceFile));
      const res = await processSingleFileForReview(currentSourceFile, { skipShaCheck: true });
      if (res.status === 'ready' && res.reviewData) {
        setShaDuplicateMatch(null);
        setReviewData(res.reviewData);
        setBatchQueue((prev) => prev.map((item, idx) => (
          idx === activeQueueIdx
            ? { ...item, status: 'ready', duplicateMatch: null, reviewData: res.reviewData }
            : item
        )));
        toast.success('AI extraction complete. Duplicate file notice remains active.', { id: 'upload-toast' });
      }
    } catch (err) {
      toast.error(err?.message || 'Failed to extract document', { id: 'upload-toast' });
    } finally {
      setUploading(false);
    }
  }, [activeQueueIdx, currentSourceFile, processSingleFileForReview]);

  const onDrop = useCallback(async (acceptedFiles) => {
    if (acceptedFiles.length === 0) return;
    const files = acceptedFiles.slice(0, 20);

    try {
      // Single-file immediate flow (fast path + SHA-256 preflight + Split-Screen)
      if (files.length === 1) {
        const file = files[0];
        if (originalFileUrl) {
          try { URL.revokeObjectURL(originalFileUrl); } catch { /* noop */ }
        }
        const objUrl = URL.createObjectURL(file);
        objectUrlsRef.current.push(objUrl);

        setCurrentSourceFile(file);
        setOriginalFileUrl(objUrl);
        setOriginalFileType(file.type || '');
        setShaDuplicateMatch(null);
        setHumanVerifiedOverride(false);
        setPendingImportRequestId(makeImportRequestId());
        if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
          setShowOriginalSplit(true);
        }
        setPreflightEstimate(estimatePass1Preflight(file));
        setUploading(true);

        const result = await processSingleFileForReview(file);
        if (result.status === 'callback') {
          onExtractionComplete(result.extractedData);
          toast.success('Extraction complete!', { id: 'upload-toast' });
          handleClose();
          return;
        }

        setCurrentFileSha256(result.sha256);
        setBatchQueue([]);
        setActiveQueueIdx(0);

        if (result.status === 'duplicate' && result.duplicateMatch) {
          setShaDuplicateMatch(result.duplicateMatch);
          setReviewData(null);
          toast('Exact PDF/image already imported (SHA-256 match)', { icon: '⚠️', id: 'upload-toast' });
          return;
        }

        const nextReview = result.reviewData;
        setReviewData(nextReview);
        const initialExpanded = {};
        (nextReview.blocks || []).forEach((_, idx) => { initialExpanded[idx] = true; });
        setExpandedBlocks(initialExpanded);

        toast.success(
          nextReview.isLabResult
            ? 'Lab diagnostic detected! Please review the biomarker values.'
            : 'Extraction completed. Review data and preview labels before confirming.',
          { id: 'upload-toast' }
        );
        return;
      }

      // Multi-file Batch Queue flow (bounded concurrency = 2)
      const initialQueue = files.map((file, idx) => {
        const url = URL.createObjectURL(file);
        objectUrlsRef.current.push(url);
        return {
          id: `${Date.now()}_${idx}`,
          file,
          fileName: file.name,
          fileType: file.type || '',
          fileUrl: url,
          sha256: null,
          requestId: makeImportRequestId(),
          status: idx < 2 ? 'extracting' : 'queued',
          reviewData: null,
          duplicateMatch: null,
          error: null,
        };
      });

      setBatchQueue(initialQueue);
      setActiveQueueIdx(0);
      setPreflightEstimate(estimatePass1Preflight(files[0]));
      setUploading(true);

      let firstActivated = false;
      const runItem = async (idx) => {
        setBatchQueue((prev) => prev.map((it, i) => (i === idx ? { ...it, status: 'extracting' } : it)));
        try {
          const res = await processSingleFileForReview(initialQueue[idx].file);
          const updatedEntry = {
            ...initialQueue[idx],
            sha256: res.sha256,
            status: res.status === 'duplicate' ? 'duplicate' : 'ready',
            reviewData: res.reviewData || null,
            duplicateMatch: res.duplicateMatch || null,
          };
          setBatchQueue((prev) => prev.map((it, i) => (i === idx ? updatedEntry : it)));
          if (!firstActivated && (updatedEntry.reviewData || updatedEntry.duplicateMatch)) {
            firstActivated = true;
            setUploading(false);
            activateQueueEntry(updatedEntry, idx);
          }
        } catch (err) {
          setBatchQueue((prev) => prev.map((it, i) => (i === idx ? { ...it, status: 'error', error: err?.message || 'Failed' } : it)));
        }
      };

      let cursor = 0;
      const workerCount = Math.min(2, initialQueue.length);
      await Promise.all(
        Array.from({ length: workerCount }, async () => {
          while (cursor < initialQueue.length) {
            const myIdx = cursor++;
            await runItem(myIdx);
          }
        })
      );

      setUploading(false);
      toast.success(`Batch scan complete (${files.length} files queued)`, { id: 'upload-toast' });
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to analyze document', { id: 'upload-toast' });
    } finally {
      setUploading(false);
    }
  }, [activateQueueEntry, onExtractionComplete, originalFileUrl, processSingleFileForReview]);

  // Block updates
  const handleUpdateBlockField = (blockIdx, field, value) => {
    setReviewData(prev => {
      if (!prev) return prev;
      const nextBlocks = [...prev.blocks];
      if (!nextBlocks[blockIdx]) return prev;
      nextBlocks[blockIdx] = {
        ...nextBlocks[blockIdx],
        [field]: value
      };
      return { ...prev, blocks: nextBlocks };
    });
  };

  // Ingredient updates
  const handleUpdateIngredient = (blockIdx, itemIdx, changes) => {
    setReviewData(prev => {
      if (!prev) return prev;
      const nextBlocks = [...prev.blocks];
      const curBlock = nextBlocks[blockIdx];
      if (!curBlock || !curBlock.items) return prev;
      const nextItems = [...curBlock.items];
      nextItems[itemIdx] = {
        ...nextItems[itemIdx],
        ...changes
      };
      nextBlocks[blockIdx] = { ...curBlock, items: nextItems };
      return { ...prev, blocks: nextBlocks };
    });
  };

  // Add ingredient
  const handleAddIngredient = (blockIdx) => {
    setReviewData(prev => {
      if (!prev) return prev;
      const nextBlocks = [...prev.blocks];
      const curBlock = nextBlocks[blockIdx];
      if (!curBlock) return prev;
      const newItem = {
        id: `custom_item_${Date.now()}`,
        name: '',
        dose: '',
        isVehicleOrBase: false,
        productId: null,
        sku: '',
        isPlaceholder: false
      };
      nextBlocks[blockIdx] = {
        ...curBlock,
        items: [...(curBlock.items || []), newItem]
      };
      return { ...prev, blocks: nextBlocks };
    });
  };

  // Delete ingredient
  const handleDeleteIngredient = (blockIdx, itemIdx) => {
    setReviewData(prev => {
      if (!prev) return prev;
      const nextBlocks = [...prev.blocks];
      const curBlock = nextBlocks[blockIdx];
      if (!curBlock || !curBlock.items) return prev;
      const nextItems = curBlock.items.filter((_, idx) => idx !== itemIdx);
      nextBlocks[blockIdx] = { ...curBlock, items: nextItems };
      return { ...prev, blocks: nextBlocks };
    });
  };

  // Confirm and persist import
  const handleConfirmImport = async () => {
    if (!reviewData) return;

    // 3rd Option: Use Existing (recently uploaded / duplicate) without creating a duplicate or refill
    if (importMode === 'existing' && refillTargetRx) {
      const existingCode = refillTargetRx.code || refillTargetRx.id;
      toast.success(`Loaded existing prescription #${existingCode} ✓`);
      if (onImported) {
        onImported([{
          ...refillTargetRx,
          id: refillTargetRx.id || existingCode,
          code: existingCode,
          patientName: refillTargetRx.patientName || reviewData.patientName,
          reusedExisting: true
        }]);
      }
      resetState();
      if (onClose) onClose();
      return;
    }

    try {
      setIsSaving(true);

      // ── 1. Laboratory Biomarker DBS Path ──
      if (reviewData.isLabResult) {
        toast.loading('Saving Lab Result to Atlas...', { id: 'save-toast' });
        const cleanCode = String(reviewData.protocolNumber || Date.now()).trim();
        const docId = `LAB-${cleanCode}-NAD`;
        const docRef = doc(collection(db, 'lab_results'), docId);
        
        const zone = String(reviewData.labZone || 'yellow').toLowerCase();
        const zoneColor = (zone === 'green' || zone === 'optimal') ? '#15803d' :
                          (zone === 'light_green' || zone === 'near_optimal') ? '#16a34a' :
                          (zone === 'dark_red') ? '#991b1b' :
                          (zone === 'red' || zone === 'deficient') ? '#dc2626' : '#d97706';
        const zoneBg = (zone === 'green' || zone === 'light_green') ? '#f0fdf4' :
                       (zone === 'red' || zone === 'dark_red') ? '#fef2f2' : '#fffbeb';

        const payload = {
          id: docId,
          code: cleanCode,
          protocolNumber: cleanCode,
          patient: {
            code: reviewData.patientCode || 'Anonymous',
            id: reviewData.patientCode || 'Anonymous',
            name: reviewData.patientName || `Patient #${reviewData.patientCode || 'Anonymous'}`,
            gender: reviewData.patientGender || 'Male',
            age: Number(reviewData.patientAge) || 50
          },
          patientCode: reviewData.patientCode || 'Anonymous',
          patientName: reviewData.patientName || `Patient #${reviewData.patientCode || 'Anonymous'}`,
          doctorId: reviewData.doctorId || null,
          doctorName: reviewData.doctorName || '',
          doctorSpecialty: 'Aesthetic Medicine & Regenerative Biology',
          clinicName: reviewData.clinicName || '',
          testType: 'nad_dbs',
          testName: reviewData.labTestName || 'Nicotinamide Adenine Dinucleotide (NAD+) Quantitative Test',
          shortName: 'NAD+ Dried Blood Spot (DBS)',
          biomarker: reviewData.labBiomarker || 'NAD+ (Total Intracellular)',
          sampleType: 'Dried Blood Spot (DBS)',
          value: Number(reviewData.labValue) || 0,
          unit: reviewData.labUnit || 'µmol/L',
          zone: reviewData.labZone || 'yellow',
          zoneLabel: reviewData.labZoneLabel || 'Insufficient / Suboptimal',
          zoneColor,
          zoneBg,
          resultCategory: reviewData.labZone || 'insufficient',
          collectionDate: reviewData.collectionDate || '',
          receiptDate: reviewData.receiptDate || '',
          analysisDate: reviewData.analysisDate || '',
          protocolDate: reviewData.analysisDate || '',
          method: 'Enzymatic cyclic assay (XLT01690-0)',
          laboratory: {
            name: 'LifeLab1',
            city: 'Vilnius',
            country: 'Lithuania',
            license: 'License 4864',
            standards: 'ISO 15189 / EU IVDR Accredited'
          },
          referenceRanges: {
            deficient: { min: 0, max: 8.8, label: 'Deficient / Depleted', color: '#dc2626' },
            insufficient: { min: 8.8, max: 17.4, label: 'Insufficient / Suboptimal', color: '#d97706' },
            near_optimal: { min: 17.4, max: 21.7, label: 'Near-Optimal', color: '#16a34a' },
            optimal: { min: 21.7, max: 33.7, label: 'Optimal / Longevity Range', color: '#15803d' }
          },
          interpretation: reviewData.interpretation || '',
          pdfReportUrl: `/reports/bloodo-nad-${cleanCode}.pdf`,
          status: 'completed',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        };

        await setDoc(docRef, payload, { merge: true });

        toast.success(`Lab report #${cleanCode} (${reviewData.labValue} ${reviewData.labUnit}) successfully imported!`, { id: 'save-toast' });
        if (onImported) {
          onImported([{ id: docId, code: cleanCode, patientName: reviewData.patientName, isLabResult: true }]);
        }
        handleClose();
        return;
      }

      // ── 2. Clinical Prescription Path (Single or Multi-Phase) ──
      toast.loading('Saving prescription to Atlas & generating labels...', { id: 'save-toast' });

      const {
        patientName,
        clinicName,
        clinicId,
        doctorName,
        doctorId,
        doctorLicense,
        protocolNumber,
        blocks
      } = reviewData;

      const effectiveBlocks = Array.isArray(blocks) && blocks.length > 0 ? blocks : [];
      let totalNewPlaceholders = 0;
      let totalMatchedCatalog = 0;
      const pendingDocs = [];
      const created = [];

      // 1. Clean code to ONLY the alphanumeric identifier (max 24 chars, no notes/sentences)
      const cleanPatientName = patientName.trim() || 'Unknown Patient';
      const rawCode = String(protocolNumber || reviewData.patientCode || reviewData.boxId || Date.now()).trim();
      let cleanCode = rawCode.replace(/^#/, '');
      const boxMatch = cleanCode.match(/\b(BOX[0-9]{4,6}[A-Z0-9]+)\b/i);
      if (boxMatch) {
        cleanCode = boxMatch[1].toUpperCase();
      } else {
        const rxMatch = cleanCode.match(/\b(RX-[A-Z0-9-]+)\b/i);
        if (rxMatch) {
          cleanCode = rxMatch[1].toUpperCase();
        } else {
          const digitMatch = cleanCode.match(/\b\d{4,8}\b/);
          if (digitMatch) {
            cleanCode = digitMatch[0];
          } else {
            cleanCode = cleanCode.replace(/\(.*?\)/g, '').split(/[.;,\n]/)[0].trim().slice(0, 24);
          }
        }
      }

      // 2. Doctor / Clinic auto-matching (never default unrelated doctors to another clinic)
      let finalDoctorName = doctorName.trim() || 'Unknown Doctor';
      let finalDoctorId = doctorId || null;
      let finalDoctorSlug = doctorId || null;
      let finalDoctorLicense = doctorLicense || null;
      let finalClinicName = clinicName || null;
      let finalClinicId = clinicId || null;

      const clinicLower = (clinicName || '').toLowerCase();
      const docLower = (doctorName || '').toLowerCase();
      if (clinicLower.includes('my london') || clinicLower.includes('london skin') || docLower.includes('sobia')) {
        finalDoctorName = 'Dr. Sobia Mirza';
        finalDoctorId = 'dr-sobia';
        finalDoctorSlug = 'dr-sobia';
        finalDoctorLicense = 'Licensed Physician';
        finalClinicName = 'My London Skin Clinic';
        finalClinicId = 'IdDU1oK1VuAVVYrGz6E7';
      }

      // 3. Map all items per block and construct consolidated parts
      const allMappedItems = [];
      const parts = [];

      for (let bIdx = 0; bIdx < effectiveBlocks.length; bIdx++) {
        const block = effectiveBlocks[bIdx];
        const blockItems = Array.isArray(block.items) ? block.items : [];
        const mappedBlockItems = [];

        for (let itIdx = 0; itIdx < blockItems.length; itIdx++) {
          const item = blockItems[itIdx];
          let prodId = item.productId || null;
          let prodSku = item.sku || '';
          let isPlace = !!item.isPlaceholder;
          let matchedName = item.name;
          const isVehicle = Boolean(item.isVehicleOrBase || isGalenicVehicleOrBase(item.name));

          // If not linked to catalog yet and not a galenic vehicle/base, attempt Algolia/Genomics resolution
          if (!prodId && item.name && !isVehicle) {
            try {
              const res = await resolveIngredients([{ name: item.name, dose: item.dose }], {
                supplierHint: 'Fagron Iberia',
                importSource: 'fagron_genomics'
              });
              if (res && res[0]) {
                const candidateName = res[0].matchedName || '';
                const rawLower = String(item.name || '').toLowerCase();
                const candLower = candidateName.toLowerCase();
                // Prevent finished multi-API or wrong-route SKUs (e.g. "ESTRIOL 1MG + DHEA 10MG (Vaginal Pessaries)") from overwriting a single compounding API
                const isFalseMultiOrWrongForm =
                  (candLower.includes('+') && !rawLower.includes('+')) ||
                  (/\b(pessar|vaginal|suppositor|bundle|kit|pen)\b/i.test(candLower) && !/\b(pessar|vaginal|suppositor|bundle|kit|pen)\b/i.test(rawLower));
                if (!isFalseMultiOrWrongForm) {
                  prodId = res[0].productId || null;
                  matchedName = candidateName || item.name;
                  isPlace = res[0].isPlaceholder;
                  prodSku = res[0].matchedProduct?.sku || '';
                }
              }
            } catch (err) {
              console.warn('[ImportPrescriptionModal] Resolve fallback error for item:', item.name);
            }
          }

          if (isPlace) totalNewPlaceholders++;
          if (prodId && !isPlace) totalMatchedCatalog++;

          const itemObj = {
            id: `ai_item_${Date.now()}_${bIdx}_${itIdx}`,
            formulationIndex: bIdx + 1,
            formulationBlock: block.treatmentType || `Part ${bIdx + 1}`,
            productId: prodId,
            variantId: null,
            productName: item.name,
            drugName: item.name,
            catalogProductName: matchedName || item.name,
            sku: prodSku,
            activeIngredient: item.name,
            concentration: item.dose || '',
            dosage: item.dose || '',
            dose: item.dose || '',
            isVehicleOrBase: isVehicle,
            quantity: 1,
            price: 0,
            instructions: block.posology || '',
            _aiRawName: item.name,
            _aiRawDose: item.dose,
            _isPlaceholder: isPlace,
            _needsProductMapping: !isVehicle && (!prodId || isPlace),
            status: 'Pending'
          };
          mappedBlockItems.push(itemObj);
          allMappedItems.push(itemObj);
        }

        parts.push({
          partIndex: bIdx + 1,
          phaseNumber: bIdx + 1,
          title: block.treatmentType || `Part ${bIdx + 1}`,
          treatmentType: block.treatmentType || `Part ${bIdx + 1}`,
          treatmentProgram: block.treatmentProgram || 'Compounding',
          volume: resolveDeterministicVolume(block, reviewData),
          dispensingForm: block.dispensingForm || block.treatmentType || 'Magistral Formulation',
          duration: block.duration || '',
          treatmentDays: block.treatmentDays || null,
          posology: block.posology || '',
          posologySteps: Array.isArray(block.posologySteps) ? block.posologySteps : [],
          safetyWarnings: Array.isArray(block.safetyWarnings) ? block.safetyWarnings : [],
          instructions: block.posology || '',
          items: mappedBlockItems
        });
      }

      // 4. Construct ONE single prescription document containing all parts
      const resolvedKind = detectTestKind({ ...reviewData, code: cleanCode, parts, items: allMappedItems }, preflightEstimate.testType);
      const baseTreatmentLabel = parts.length > 1
        ? `${parts.length}-Part Multi-Formula Regimen (${parts.map(p => p.treatmentType).join(', ')})`
        : (parts[0]?.treatmentType || 'Compounding Formula');
      const testPrefix =
        resolvedKind === 'TrichoTest' ? 'Fagron TrichoTest · ' :
        resolvedKind === 'TeloTest' ? 'Fagron TeloTest · ' :
        resolvedKind === 'AcneTest' ? 'Fagron AcneTest · ' :
        resolvedKind === 'NutriGenomics' ? 'Fagron NutriGen · ' : '';
      const finalTreatmentTitle = testPrefix && !baseTreatmentLabel.toLowerCase().includes(resolvedKind.toLowerCase().slice(0, 5))
        ? `${testPrefix}${baseTreatmentLabel}`
        : baseTreatmentLabel;

      const aiAuditMetrics = computeExtractionDiffMetrics(reviewData.extractedData, reviewData);
      const idempotencyKey = pendingImportRequestId || makeImportRequestId();
      const allowDuplicateOverride = importMode === 'refill' || Boolean(shaDuplicateMatch);

      const newRx = buildImportedPrescriptionPayload({
        prescriptionSchema,
        context,
        reviewData,
        cleanCode,
        cleanPatientName,
        doctorInfo: {
          finalDoctorName,
          finalDoctorId,
          finalDoctorSlug,
          finalDoctorLicense,
          finalClinicName,
          finalClinicId
        },
        parts,
        allMappedItems,
        resolvedKind,
        baseTreatmentLabel,
        finalTreatmentTitle,
        nowIso: new Date().toISOString(),
        sourceFileHash: currentFileSha256,
        importIdempotencyKey: idempotencyKey,
        aiAuditMetrics,
        humanVerifiedOverride,
        clinicalSanity: confidenceAudit?.clinicalSanity || null,
        createdAt: persistEndpoint ? null : serverTimestamp(),
        updatedAt: persistEndpoint ? null : serverTimestamp(),
      });

      if (persistEndpoint) {
        pendingDocs.push(newRx);
      } else {
        // Phase 1 Server-Side Transactional & Idempotent Persistence + Cloud Storage Custody
        const authHeaders = await getBearerAuthHeaders();
        const form = new FormData();
        form.append('payload', JSON.stringify({
          ...newRx,
          createdAt: undefined,
          updatedAt: undefined,
          allowDuplicateOverride,
        }));
        if (currentSourceFile) {
          form.append('file', currentSourceFile);
        }

        const serverRes = await fetch('/api/prescriptions/import', {
          method: 'POST',
          headers: authHeaders,
          body: form,
        });

        if (serverRes.status === 409) {
          const dupJson = await serverRes.json().catch(() => ({}));
          if (dupJson?.existingPrescription) {
            setShaDuplicateMatch(dupJson.existingPrescription);
            setIsSaving(false);
            toast.error(`Duplicate file detected (#${dupJson.existingPrescription.code}). Confirm override or use existing.`, { id: 'save-toast' });
            return;
          }
        }

        if (serverRes.ok) {
          const serverJson = await serverRes.json().catch(() => ({}));
          if (serverJson?.success && Array.isArray(serverJson.created)) {
            created.push(...serverJson.created);
            // Non-blocking Zoho Books payment verification right on import
            for (const c of serverJson.created) {
              fetch('/api/prescriptions/sync-zoho-payments', {
                method: 'POST',
                headers: { ...authHeaders, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  prescriptionId: c.id,
                  patientName: c.patientName || cleanPatientName,
                  rxCode: c.code || cleanCode,
                }),
              }).catch(() => {});
            }
          } else {
            throw new Error(serverJson?.error || 'Server import failed');
          }
        } else if (serverRes.status === 401 || serverRes.status === 403) {
          // Legacy client-auth fallback when server session cookie/token is unavailable
          const docRef = await addDoc(collection(db, 'prescriptions'), newRx);
          created.push({ id: docRef.id, code: cleanCode, patientName: cleanPatientName });

          syncPrescriptionToAlgolia({ ...newRx, id: docRef.id }).catch(err => {
            console.warn('[ImportPrescriptionModal] Algolia rx sync error:', err);
          });
          if (newRx.patient?.name) {
            syncPatientToAlgolia({
              id: docRef.id,
              name: newRx.patient.name,
              code: newRx.code,
              doctorName: newRx.doctorName,
              clinicName: newRx.clinicName
            }).catch(err => {
              console.warn('[ImportPrescriptionModal] Algolia patient sync error:', err);
            });
          }
          processPrescriptionZohoOnImport({
            prescriptionId: docRef.id,
            rxData: newRx,
            userEmail: 'import_modal'
          }).catch(err => {
            console.warn('[ImportPrescriptionModal] Zoho auto-ingest error:', err);
          });
          fetch('/api/prescriptions/notify-import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              prescriptionId: docRef.id,
              rxData: { ...newRx, id: docRef.id, code: cleanCode, patientName: cleanPatientName },
              importChannel: 'portal_import_modal'
            })
          }).catch(err => {
            console.warn('[ImportPrescriptionModal] Email notification error:', err);
          });
        } else {
          const errJson = await serverRes.json().catch(() => ({}));
          throw new Error(errJson?.error || `Server import failed (${serverRes.status})`);
        }
      }

      if (persistEndpoint && pendingDocs.length > 0) {
        const saveRes = await fetch(persistEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prescriptions: pendingDocs })
        });
        const saveJson = await saveRes.json().catch(() => ({}));
        if (!saveRes.ok || !saveJson.success) {
          throw new Error(saveJson.error || 'Failed to save imported prescription');
        }
        created.push(...(saveJson.created || []));
      }

      const savedStatus = created[0]?.status || newRx.status;
      const statusTag = savedStatus === 'pending' ? ' · Routed to Pharmacist Review (pending)' : '';
      const baseMsg = effectiveBlocks.length > 1
        ? `${effectiveBlocks.length} formulations successfully imported (${effectiveBlocks.map(b => b.treatmentType).join(', ')})`
        : 'Prescription successfully imported';
      const matchMsg = totalMatchedCatalog > 0
        ? ` · ${totalMatchedCatalog} catalog API${totalMatchedCatalog > 1 ? 's' : ''}`
        : '';
      const placeholderMsg = totalNewPlaceholders > 0
        ? ` · ${totalNewPlaceholders} custom item${totalNewPlaceholders > 1 ? 's' : ''}`
        : '';

      toast.success(`${baseMsg}${matchMsg}${placeholderMsg}${statusTag}`, { id: 'save-toast' });
      if (onImported) onImported(created);

      // Multi-file queue: advance to next pending file if present instead of closing
      if (batchQueue.length > 1) {
        const nextQueue = batchQueue.map((q, idx) => (
          idx === activeQueueIdx ? { ...q, status: 'imported', reviewData } : q
        ));
        setBatchQueue(nextQueue);
        const nextPendingIdx = nextQueue.findIndex((q, idx) => idx !== activeQueueIdx && (q.status === 'ready' || q.status === 'duplicate'));
        if (nextPendingIdx !== -1) {
          activateQueueEntry(nextQueue[nextPendingIdx], nextPendingIdx);
          return;
        }
      }

      handleClose();
    } catch (error) {
      console.error("Save error:", error);
      toast.error(error.message || 'Error saving prescription', { id: 'save-toast' });
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (!isOpen || !reviewData || isSaving || uploading) return undefined;
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && reviewData?.patientName?.trim()) {
        e.preventDefault();
        handleConfirmImport();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    multiple: true,
    maxFiles: 20,
    accept: { 
      'application/pdf': ['.pdf'], 
      'image/*': ['.png', '.jpg', '.jpeg', '.webp'] 
    },
    disabled: uploading || isSaving
  });

  if (!isOpen) return null;

  const currentPreviewBlock = reviewData?.blocks?.[previewBlockIdx] || reviewData?.blocks?.[0] || {};
  const currentPreviewIngredients = (currentPreviewBlock.items || []).map(it => {
    return `${it.name || ''} ${it.dose || ''}`.trim();
  }).filter(Boolean);

  return (
    <div style={embeddedPage ? {
      width: '100%',
      display: 'flex',
      justifyContent: 'center',
      padding: '1.25rem 1rem 3rem'
    } : {
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.70)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem',
      overflowY: 'auto'
    }}>
      <div style={{
        backgroundColor: '#ffffff',
        borderRadius: '14px',
        width: '100%',
        maxWidth: embeddedPage
          ? (showOriginalSplit && originalFileUrl ? '1240px' : '960px')
          : (reviewData || shaDuplicateMatch ? (showOriginalSplit && originalFileUrl ? '1260px' : '940px') : '560px'),
        maxHeight: embeddedPage ? 'none' : '92vh',
        boxShadow: embeddedPage ? '0 4px 20px rgba(15, 23, 42, 0.06)' : '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        animation: 'slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        overflow: embeddedPage ? 'visible' : 'hidden',
        transition: 'max-width 0.2s ease',
        border: '1px solid #dadce0'
      }}>
        {/* Header (GCP Style) */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          padding: '1.25rem 1.5rem',
          borderBottom: '1px solid #e2e8f0',
          backgroundColor: '#f8fafc',
          gap: '1rem'
        }}>
          <AIContextBadge
            title={reviewData ? (reviewData.isLabResult ? 'Review & Confirm Lab Result' : 'Review, Edit & Preview Prescription') : title}
            subtitle={reviewData 
              ? (reviewData.isLabResult
                  ? 'Verify biomarkers, patient, and prescribing physician before filing into laboratory records.'
                  : 'Review and verify active ingredients matched with the catalog, and inspect regulatory vial labels before import.')
              : 'Clinical AI parses prescriptions, genetic reports, and provider signatures into official records'}
            contextPill={reviewData?.isLabResult 
              ? `Biomarker: ${reviewData.labBiomarker || 'NAD+'} · #${reviewData.protocolNumber || 'Lab'}` 
              : (reviewData?.testName ? `${reviewData.testName}${reviewData.boxId ? ` · #${reviewData.boxId}` : ''}` : (context?.patientName ? `Patient: ${context.patientName}` : "Target: Official Rx Engine"))}
            accentColor={reviewData?.isLabResult ? "#2563eb" : "#0d9488"}
            model="Active Intelligence"
          />
          <button 
            onClick={handleClose}
            disabled={isSaving || uploading}
            style={{
              background: 'none', border: 'none', padding: '0.5rem',
              cursor: 'pointer', color: '#64748b', borderRadius: '8px',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              minWidth: '40px', minHeight: '40px'
            }}
            onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f1f5f9'}
            onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body Container */}
        <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
          {/* Batch Queue Strip (when multiple PDFs/images are dropped) */}
          {batchQueue.length > 1 && (
            <div style={{ marginBottom: '12px' }}>
              <BatchImportQueueBar
                items={batchQueue}
                activeIndex={activeQueueIdx}
                onSelect={handleSelectQueueItem}
              />
            </div>
          )}

          {/* Instant Zero-AI SHA-256 Exact File Duplicate Gate */}
          {!reviewData && shaDuplicateMatch ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div
                style={{
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #fca5a5',
                  background: '#fef2f2',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#991b1b', fontWeight: 800, fontSize: '0.90rem' }}>
                  <ShieldAlert size={18} />
                  <span>Exact Source File Already Imported (SHA-256 Deduplication)</span>
                </div>
                <p style={{ margin: 0, fontSize: '0.80rem', color: '#7f1d1d', lineHeight: 1.45 }}>
                  This exact file (<code>{currentFileSha256?.slice(0, 12)}...</code>) is already registered in Atlas as{' '}
                  <strong>#{shaDuplicateMatch.code}</strong> for <strong>{shaDuplicateMatch.patientName}</strong>{' '}
                  ({shaDuplicateMatch.doctorName || 'Physician'} · status: <strong>{shaDuplicateMatch.status}</strong>).
                  Gemini AI extraction was skipped to avoid duplicate charges and twin records.
                </p>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      toast.success(`Using existing prescription #${shaDuplicateMatch.code} ✓`);
                      if (onImported) {
                        onImported([{ ...shaDuplicateMatch, reusedExisting: true }]);
                      }
                      if (batchQueue.length > 1) {
                        const nextQueue = batchQueue.map((q, idx) => (idx === activeQueueIdx ? { ...q, status: 'imported' } : q));
                        setBatchQueue(nextQueue);
                        const nextIdx = nextQueue.findIndex((q, idx) => idx !== activeQueueIdx && (q.status === 'ready' || q.status === 'duplicate'));
                        if (nextIdx !== -1) {
                          activateQueueEntry(nextQueue[nextIdx], nextIdx);
                          return;
                        }
                      }
                      handleClose();
                    }}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: 'none',
                      background: '#0d9488',
                      color: '#ffffff',
                      fontSize: '0.80rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Use Existing (#{shaDuplicateMatch.code})
                  </button>
                  <button
                    type="button"
                    onClick={handleReextractDuplicateSha}
                    disabled={uploading}
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      border: '1px solid #d97706',
                      background: '#fffbeb',
                      color: '#b45309',
                      fontSize: '0.80rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {uploading ? 'Scanning...' : 'Re-extract with AI Anyway'}
                  </button>
                  <button
                    type="button"
                    onClick={() => resetState()}
                    style={{
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      background: '#ffffff',
                      color: '#475569',
                      fontSize: '0.80rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel / Upload Another
                  </button>
                </div>
              </div>
              {originalFileUrl && (
                <OriginalRxSplitViewer
                  fileUrl={originalFileUrl}
                  fileType={originalFileType}
                  fileName={currentSourceFile?.name}
                  sha256={currentFileSha256}
                />
              )}
            </div>
          ) : reviewData ? (
            /* ── Step 2: Extraction Review, Interactive Editor & Preview ── */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

              {/* Mode Specific Banners */}
              {reviewData.isLabResult ? (
                /* Lab DBS Banner */
                <div style={{
                  background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdf4 100%)',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  boxShadow: '0 1px 3px rgba(37,99,235,0.08)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '42px', height: '42px', borderRadius: '10px',
                      background: '#2563eb', color: '#ffffff',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                    }}>
                      <FlaskConical size={22} />
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#1e40af', letterSpacing: '0.04em' }}>
                          DBS Laboratory Analytics
                        </span>
                        <span style={{ fontSize: '0.68rem', background: '#dbeafe', color: '#1d4ed8', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                          Protocol #{reviewData.protocolNumber || 'N/A'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>
                        {reviewData.labBiomarker || 'NAD+ (Total Intracellular)'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {reviewData.laboratory || 'LifeLab1'} · {reviewData.sampleType || 'Dried Blood Spot (DBS)'}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                    <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#0f172a', lineHeight: 1 }}>
                      {reviewData.labValue} <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#64748b' }}>{reviewData.labUnit}</span>
                    </div>
                    <span style={{
                      fontSize: '0.72rem', fontWeight: 700, padding: '2px 8px', borderRadius: '999px',
                      background: (reviewData.labZone === 'green' || reviewData.labZone === 'optimal' || reviewData.labZone === 'light_green') ? '#dcfce7' : '#fef3c7',
                      color: (reviewData.labZone === 'green' || reviewData.labZone === 'optimal') ? '#15803d' : '#b45309'
                    }}>
                      {reviewData.labZoneLabel || 'Suboptimal'}
                    </span>
                  </div>
                </div>
              ) : (
                /* Top GCP Tab Strip for Prescriptions: Editor vs. Label Preview */
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {(algoliaMatches.prescriptions.length > 0 || algoliaMatches.patients.length > 0) && (() => {
                    const cls = algoliaMatches.classification || 'different_test';
                    const isDup = cls === 'exact_duplicate';
                    const isRefill = cls === 'refill_candidate';
                    const isDiffTest = cls === 'different_test';
                    const existingKind = refillTargetRx ? detectTestKind(refillTargetRx) : '—';
                    const currentKind = detectTestKind(reviewData, preflightEstimate.testType);
                    const existingCodeDisplay = refillTargetRx?.code || refillTargetRx?.protocolNumber || refillTargetRx?.fileNumber || refillTargetRx?.id || '—';
                    const currentCodeDisplay = reviewData?.protocolNumber || reviewData?.boxId || reviewData?.fileNumber || 'Auto-Code';
                    const existingUploaded = formatShortDate(refillTargetRx?.createdAt || refillTargetRx?.uploadedAt || refillTargetRx?.updatedAt);
                    const existingReport = formatShortDate(refillTargetRx?.mfgDate || refillTargetRx?.manufacturingDate || refillTargetRx?.reportDate || refillTargetRx?.date);
                    const currentReport = formatShortDate(reviewData?.mfgDate || reviewData?.manufacturingDate || reviewData?.reportDate || reviewData?.date);

                    return (
                    <div
                      style={{
                        padding: '12px 14px',
                        borderRadius: '10px',
                        border: isDup ? '1px solid #fca5a5' : isRefill ? '1px solid #fde68a' : '1px solid #bfdbfe',
                        background: isDup ? '#fef2f2' : isRefill ? '#fffbeb' : '#eff6ff',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '7px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            color: isDup ? '#b91c1c' : isRefill ? '#92400e' : '#1e40af',
                          }}
                        >
                          <Search size={14} />
                          <span>
                            {isDup
                              ? `Possible Duplicate Upload Detected (#${refillTargetRx?.code || refillTargetRx?.id})`
                              : isRefill
                                ? `Prior ${existingKind} Found — Refill Candidate (#${refillTargetRx?.code || refillTargetRx?.id})`
                                : `Patient Record Linked (${existingKind} already on file — this ${currentKind} is a different test)`}
                          </span>
                        </div>
                        {algoliaMatches.prescriptions.length > 0 && !isDiffTest && (
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              onClick={() => setImportMode('existing')}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: importMode === 'existing' ? '1px solid #0d9488' : '1px solid #cbd5e1',
                                background: importMode === 'existing' ? '#0d9488' : '#ffffff',
                                color: importMode === 'existing' ? '#ffffff' : '#334155',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <Check size={12} />
                              <span>Use Existing (#{refillTargetRx?.code || refillTargetRx?.id})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setImportMode('refill')}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: importMode === 'refill' ? '1px solid #d97706' : '1px solid #cbd5e1',
                                background: importMode === 'refill' ? '#d97706' : '#ffffff',
                                color: importMode === 'refill' ? '#ffffff' : '#334155',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              <RefreshCw size={12} />
                              <span>Mark as Refill</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setImportMode('new')}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: importMode === 'new' ? '1px solid #1a73e8' : '1px solid #cbd5e1',
                                background: importMode === 'new' ? '#1a73e8' : '#ffffff',
                                color: importMode === 'new' ? '#ffffff' : '#334155',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              New Prescription
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Simple Side-by-Side Date & Test Comparison */}
                      {refillTargetRx && (
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                            gap: '8px',
                            background: 'rgba(255,255,255,0.85)',
                            border: '1px solid rgba(148,163,184,0.3)',
                            borderRadius: '8px',
                            padding: '8px 10px',
                            fontSize: '0.73rem',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 800, color: '#475569', textTransform: 'uppercase', fontSize: '0.66rem', marginBottom: '3px' }}>
                              Existing on File
                            </div>
                            <div style={{ color: '#0f172a', fontWeight: 700 }}>
                              #{existingCodeDisplay} · {existingKind}
                            </div>
                            <div style={{ color: '#64748b' }}>
                              Uploaded: <strong>{existingUploaded}</strong> · Report Date: <strong>{existingReport}</strong>
                            </div>
                          </div>
                          <div>
                            <div style={{ fontWeight: 800, color: '#1d4ed8', textTransform: 'uppercase', fontSize: '0.66rem', marginBottom: '3px' }}>
                              Current Upload (Not Saved Yet)
                            </div>
                            <div style={{ color: '#0f172a', fontWeight: 700 }}>
                              #{currentCodeDisplay} · {currentKind}
                            </div>
                            <div style={{ color: '#64748b' }}>
                              Status: <strong>Pending confirmation</strong> · Report Date: <strong>{currentReport}</strong>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                    );
                  })()}

                  {/* Compounding Readiness Gate (EU GMP / USP <795> Minimum Requirements) */}
                  {(() => {
                    const readiness = validateCompoundingReadiness(reviewData);
                    return (
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: readiness.isComplete ? '1px solid #bbf7d0' : '1px solid #fcd34d',
                          background: readiness.isComplete ? '#f0fdf4' : '#fffbeb',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '6px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: readiness.isComplete ? '#166534' : '#92400e' }}>
                            {readiness.isComplete ? <CheckCircle2 size={15} color="#16a34a" /> : <AlertCircle size={15} color="#d97706" />}
                            <span>
                              {readiness.isComplete
                                ? 'Compounding Readiness: 100% Complete — Ready for Pharmacy Preparation'
                                : `Missing ${readiness.missingItems.length} Required Field${readiness.missingItems.length > 1 ? 's' : ''} for Pharmacy Compounding`}
                            </span>
                          </div>
                          {originalFileUrl && (
                            <button
                              type="button"
                              onClick={() => setShowOriginalSplit((v) => !v)}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '6px',
                                border: showOriginalSplit ? '1px solid #1a73e8' : '1px solid #cbd5e1',
                                background: showOriginalSplit ? '#1a73e8' : '#ffffff',
                                color: showOriginalSplit ? '#ffffff' : '#0f172a',
                                fontSize: '0.74rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '5px',
                              }}
                            >
                              <Eye size={13} />
                              <span>{showOriginalSplit ? 'Hide Original Rx' : 'View Original Rx'}</span>
                            </button>
                          )}
                        </div>
                        {!readiness.isComplete && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.72rem', color: '#78350f' }}>
                              Complete below (or check Original Rx for handwritten values):
                            </span>
                            {readiness.missingItems.map((m) => (
                              <span
                                key={m.key}
                                style={{
                                  fontSize: '0.70rem',
                                  fontWeight: 700,
                                  color: '#b45309',
                                  background: '#fef3c7',
                                  border: '1px solid #fde68a',
                                  padding: '2px 8px',
                                  borderRadius: '9999px',
                                }}
                              >
                                {m.label}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  {/* Clinical Dose Safety Guardrails & Human Review Gate */}
                  {confidenceAudit && (confidenceAudit.clinicalSanity.hasWarnings || confidenceAudit.needsPharmacyReview) && (
                    <div
                      style={{
                        padding: '10px 14px',
                        borderRadius: '10px',
                        border: confidenceAudit.clinicalSanity.hasCritical ? '1px solid #fca5a5' : '1px solid #fde68a',
                        background: confidenceAudit.clinicalSanity.hasCritical ? '#fef2f2' : '#fffbeb',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 800, color: confidenceAudit.clinicalSanity.hasCritical ? '#991b1b' : '#92400e' }}>
                          <ShieldAlert size={15} />
                          <span>
                            {confidenceAudit.clinicalSanity.hasCritical
                              ? 'Clinical Safety Alert — Pharmacist Verification Required'
                              : 'Review Recommended Before Auto-Approval'}
                          </span>
                        </div>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: humanVerifiedOverride ? '#dcfce7' : '#ffffff',
                            color: humanVerifiedOverride ? '#166534' : '#92400e',
                            border: `1px solid ${humanVerifiedOverride ? '#86efac' : '#fcd34d'}`,
                          }}
                        >
                          {humanVerifiedOverride ? 'Override Confirmed → status: approved' : 'Default Safe Route → status: pending'}
                        </span>
                      </div>

                      {confidenceAudit.clinicalSanity.warnings.length > 0 && (
                        <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '0.74rem', color: '#78350f', lineHeight: 1.45 }}>
                          {confidenceAudit.clinicalSanity.warnings.map((w, idx) => (
                            <li key={`${w.code}_${idx}`}>
                              <strong style={{ color: w.severity === 'critical' ? '#b91c1c' : '#b45309' }}>
                                [{w.severity.toUpperCase()}]
                              </strong>{' '}
                              {w.message}
                            </li>
                          ))}
                        </ul>
                      )}

                      {confidenceAudit.needsPharmacyReview && (
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            color: '#0f172a',
                            cursor: 'pointer',
                            background: 'rgba(255,255,255,0.75)',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: '1px solid #e2e8f0',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={humanVerifiedOverride}
                            onChange={(e) => setHumanVerifiedOverride(e.target.checked)}
                          />
                          <span>
                            I checked the original document ({confidenceAudit.reviewReasons.join(' · ')}) and approve immediately upon import.
                          </span>
                        </label>
                      )}
                    </div>
                  )}

                  {/* Tab switcher bar stays pinned above split grid */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderBottom: '1px solid #e2e8f0',
                  paddingBottom: '8px',
                  flexWrap: 'wrap',
                  gap: '8px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setActiveTab('editor')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '6px',
                        border: 'none',
                        background: activeTab === 'editor' ? '#e0f2fe' : 'transparent',
                        color: activeTab === 'editor' ? '#0369a1' : '#64748b',
                        fontWeight: activeTab === 'editor' ? 700 : 600,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Edit3 size={14} />
                      <span>1. Clinical Data &amp; Formulas</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('preview')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '8px 14px',
                        borderRadius: '6px',
                        border: 'none',
                        background: activeTab === 'preview' ? '#e0f2fe' : 'transparent',
                        color: activeTab === 'preview' ? '#0369a1' : '#64748b',
                        fontWeight: activeTab === 'preview' ? 700 : 600,
                        fontSize: '0.82rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <Eye size={14} />
                      <span>2. Preview Labels</span>
                      <span style={{
                        fontSize: '0.68rem',
                        background: activeTab === 'preview' ? '#0284c7' : '#94a3b8',
                        color: '#ffffff',
                        padding: '1px 6px',
                        borderRadius: '999px',
                        fontWeight: 700
                      }}>
                        {reviewData.blocks.length}
                      </span>
                    </button>
                  </div>

                  {reviewData.extractedData?.confidenceScore && (
                    <span style={{
                      fontSize: '0.72rem',
                      background: '#dcfce7',
                      color: '#15803d',
                      padding: '3px 8px',
                      borderRadius: '4px',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}>
                      <CheckCircle2 size={12} />
                      {reviewData.extractedData.confidenceScore}% OCR Accuracy
                    </span>
                  )}
                </div>
                </div>
              )}

              {/* True Side-by-Side Split-Screen Workspace (Desktop >= 1024px) */}
              <div className={showOriginalSplit && originalFileUrl ? 'rx-split-grid active' : 'rx-split-grid'}>
                {showOriginalSplit && originalFileUrl && (
                  <div className="rx-split-left">
                    <OriginalRxSplitViewer
                      fileUrl={originalFileUrl}
                      fileType={originalFileType}
                      fileName={currentSourceFile?.name}
                      sha256={currentFileSha256}
                    />
                  </div>
                )}

                <div className="rx-split-right" style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
              {/* ── TAB 1: Clinical Identification & Formulation Editor ── */}
              {activeTab === 'editor' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                  {/* Section A: Identification & Attributions */}
                  <div style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px'
                  }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 800, textTransform: 'uppercase', color: '#475569', letterSpacing: '0.04em' }}>
                      Patient &amp; Prescribing Provider Identification
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                      {/* Patient Name */}
                      <div>
                        {(() => {
                          const sem = SEMAPHORE_STYLES[confidenceAudit?.fieldStatus?.patientName || 'green'];
                          return (
                            <>
                              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                  <User size={13} color="#64748b" />
                                  <span>Patient Name</span>
                                  <span style={{ color: '#dc2626' }}>*</span>
                                </span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', color: sem.dot, fontWeight: 700 }}>
                                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: sem.dot }} />
                                  {sem.label}
                                </span>
                              </label>
                              <input
                                type="text"
                                value={reviewData.patientName}
                                onChange={(e) => setReviewData(prev => ({ ...prev, patientName: e.target.value }))}
                                style={{
                                  width: '100%', height: '38px', borderRadius: '6px',
                                  border: `1px solid ${sem.border}`, background: sem.bg, padding: '0 12px',
                                  fontSize: '0.88rem', color: '#0f172a', boxSizing: 'border-box'
                                }}
                                placeholder="Full Patient Legal Name"
                              />
                            </>
                          );
                        })()}
                      </div>

                      {/* File Number / Prescription Code */}
                      <div>
                        {(() => {
                          const sem = SEMAPHORE_STYLES[confidenceAudit?.fieldStatus?.protocolNumber || 'green'];
                          return (
                            <>
                              <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                                  <FileText size={13} color="#64748b" />
                                  <span>Medical File / Protocol / Rx #</span>
                                </span>
                                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.65rem', color: sem.dot, fontWeight: 700 }}>
                                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: sem.dot }} />
                                  {sem.label}
                                </span>
                              </label>
                              <input
                                type="text"
                                value={reviewData.protocolNumber}
                                onChange={(e) => setReviewData(prev => ({ ...prev, protocolNumber: e.target.value }))}
                                style={{
                                  width: '100%', height: '38px', borderRadius: '6px',
                                  border: `1px solid ${sem.border}`, background: sem.bg, padding: '0 12px',
                                  fontSize: '0.88rem', color: '#0f172a', boxSizing: 'border-box'
                                }}
                                placeholder="e.g. 51861 or BOX03509AATRI"
                              />
                            </>
                          );
                        })()}
                      </div>

                      {/* Destination Country (UAE vs Kuwait/KSA hormone labeling rule) */}
                      <div>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                          <span>Destination Country (Label Rule)</span>
                          {(() => {
                            const hasHormoneBlock = (reviewData.blocks || []).some((b) => isHormonalTransdermalCream(b));
                            if (!hasHormoneBlock) return null;
                            const masked = shouldMaskHormoneIngredientsForDestination({
                              ...(reviewData.blocks?.[0] || {}),
                              destinationCountry: reviewData.destinationCountry,
                            });
                            return (
                              <span style={{
                                fontSize: '0.66rem',
                                fontWeight: 700,
                                padding: '1px 6px',
                                borderRadius: '999px',
                                background: masked ? '#fffbeb' : '#f0fdf4',
                                color: masked ? '#b45309' : '#15803d',
                                border: `1px solid ${masked ? '#fcd34d' : '#86efac'}`
                              }}>
                                {masked ? 'General Formula (GCC)' : 'Full Hormone APIs'}
                              </span>
                            );
                          })()}
                        </label>
                        <select
                          value={reviewData.destinationCountry || 'UAE'}
                          onChange={(e) => setReviewData(prev => ({ ...prev, destinationCountry: e.target.value }))}
                          style={{
                            width: '100%', height: '38px', borderRadius: '6px',
                            border: '1px solid #cbd5e1', padding: '0 10px',
                            fontSize: '0.86rem', color: '#0f172a', background: '#ffffff', boxSizing: 'border-box'
                          }}
                        >
                          {DESTINATION_COUNTRY_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.labelEn}{opt.masksHormones ? ' — General Hormone Formula' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Clinic & Prescribing Doctor with Pickers */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                      {/* Clinic */}
                      <div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                          <Building2 size={13} color="#64748b" />
                          <span>Clinic / Medical Facility</span>
                        </label>
                        <ClinicPicker
                          value={reviewData.clinicId || ''}
                          clinicName={reviewData.clinicName || ''}
                          allowCustom={true}
                          placeholder="Select or search clinic in Atlas..."
                          onChange={({ clinicId, clinicName }) => {
                            setReviewData(prev => ({
                              ...prev,
                              clinicId: clinicId || '',
                              clinicName: clinicName || '',
                            }));
                          }}
                        />
                      </div>

                      {/* Doctor */}
                      <div>
                        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <Stethoscope size={13} color="#64748b" />
                            <span>Prescribing Physician</span>
                            <span style={{ color: '#dc2626' }}>*</span>
                          </span>
                          {reviewData.matchedByDirectory && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontSize: '0.65rem', fontWeight: 700, color: '#15803d', background: '#dcfce7', padding: '1px 6px', borderRadius: '999px' }}>
                              <ShieldCheck size={10} /> Atlas Matched
                            </span>
                          )}
                        </label>
                        <PhysicianPicker
                          value={reviewData.doctorId || ''}
                          physicianName={reviewData.doctorName || ''}
                          clinicId={reviewData.clinicId || ''}
                          clinicName={reviewData.clinicName || ''}
                          strictClinic={Boolean(reviewData.clinicId || reviewData.clinicName)}
                          allowCustom={true}
                          placeholder="Select clinic physician or enter custom name..."
                          onChange={({ doctorId, doctorName, license, clinicId, clinicName }) => {
                            setReviewData(prev => ({
                              ...prev,
                              doctorId: doctorId || '',
                              doctorName: doctorName || '',
                              doctorLicense: license || prev.doctorLicense,
                              clinicId: prev.clinicId || clinicId || '',
                              clinicName: prev.clinicName || clinicName || '',
                            }));
                          }}
                        />
                      </div>
                    </div>

                    {/* Manufacturing / Report Date */}
                    <div>
                      <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <Calendar size={13} color="#64748b" />
                          <span>Manufacturing / Genetic Report Date</span>
                          <span style={{ color: '#dc2626' }}>*</span>
                        </div>
                        <span style={{ fontSize: '0.66rem', color: '#059669', fontWeight: 600 }}>
                          Sourced from document or clinical signature (not upload date)
                        </span>
                      </label>
                      {(() => {
                        const sem = SEMAPHORE_STYLES[confidenceAudit?.fieldStatus?.mfgDate || 'green'];
                        return (
                          <input
                            type="text"
                            value={reviewData.mfgDate}
                            onChange={(e) => setReviewData(prev => ({ ...prev, mfgDate: e.target.value }))}
                            style={{
                              width: '100%', height: '38px', borderRadius: '6px',
                              border: `1px solid ${sem.border}`, background: sem.bg, padding: '0 12px',
                              fontSize: '0.88rem', color: '#0f172a', boxSizing: 'border-box'
                            }}
                            placeholder="YYYY-MM-DD (e.g. 2026-10-29)"
                          />
                        );
                      })()}
                    </div>
                  </div>

                  {/* Section B: Formulation Blocks & Algolia Ingredients Editor */}
                  {!reviewData.isLabResult && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <Pill size={16} color="#0d9488" />
                          <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>
                            Formulations &amp; Active Ingredients ({reviewData.blocks.length})
                          </span>
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          Search each API to match with the official compounding catalog.
                        </span>
                      </div>

                      {reviewData.blocks.map((block, bIdx) => {
                        const isExpanded = !!expandedBlocks[bIdx];
                        return (
                          <div
                            key={bIdx}
                            style={{
                              border: '1px solid #cbd5e1',
                              borderRadius: '10px',
                              background: '#ffffff',
                              overflow: 'hidden',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
                            }}
                          >
                            {/* Block Header Accordion Bar */}
                            <div
                              onClick={() => toggleBlockExpanded(bIdx)}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '12px 14px',
                                background: '#f8fafc',
                                borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none',
                                cursor: 'pointer',
                                userSelect: 'none'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{
                                  background: '#0d9488',
                                  color: '#ffffff',
                                  fontSize: '0.70rem',
                                  fontWeight: 800,
                                  padding: '2px 8px',
                                  borderRadius: '4px'
                                }}>
                                  FORMULA {bIdx + 1}
                                </span>
                                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
                                  {block.treatmentType || `Formula ${bIdx + 1}`}
                                </span>
                                {block.volume && (
                                  <span style={{ fontSize: '0.72rem', color: '#64748b', background: '#e2e8f0', padding: '1px 6px', borderRadius: '4px', fontWeight: 600 }}>
                                    {block.volume}
                                  </span>
                                )}
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 600 }}>
                                  {(block.items || []).length} active{(block.items || []).length === 1 ? '' : 's'}
                                </span>
                                {reviewData.blocks.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleRemoveBlock(bIdx);
                                    }}
                                    title="Remove this entire formula"
                                    style={{
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      border: '1px solid #fecaca',
                                      background: '#fef2f2',
                                      color: '#dc2626',
                                      fontSize: '0.7rem',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    <Trash2 size={12} />
                                    <span>Remove</span>
                                  </button>
                                )}
                                {isExpanded ? <ChevronUp size={16} color="#64748b" /> : <ChevronDown size={16} color="#64748b" />}
                              </div>
                            </div>

                            {/* Block Content */}
                            {isExpanded && (
                              <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {/* Formula Title, Form, Volume */}
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                                  <div>
                                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 700, color: '#475569', marginBottom: '3px', textTransform: 'uppercase' }}>
                                      Formula Name
                                    </label>
                                    <input
                                      type="text"
                                      value={block.treatmentType}
                                      onChange={(e) => handleUpdateBlockField(bIdx, 'treatmentType', e.target.value)}
                                      style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '0.82rem', boxSizing: 'border-box' }}
                                      placeholder="e.g. TrichoSol Topical Solution"
                                    />
                                  </div>

                                  <div>
                                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 700, color: '#475569', marginBottom: '3px', textTransform: 'uppercase' }}>
                                      Galenic Dosage Form
                                    </label>
                                    <input
                                      type="text"
                                      value={block.dispensingForm}
                                      onChange={(e) => handleUpdateBlockField(bIdx, 'dispensingForm', e.target.value)}
                                      style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '0.82rem', boxSizing: 'border-box' }}
                                      placeholder="e.g. Topical Solution, Oral Capsules"
                                    />
                                  </div>

                                  <div>
                                    <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 700, color: '#475569', marginBottom: '3px', textTransform: 'uppercase' }}>
                                      Volume / Packaging
                                    </label>
                                    <input
                                      type="text"
                                      value={block.volume}
                                      onChange={(e) => handleUpdateBlockField(bIdx, 'volume', e.target.value)}
                                      style={{ width: '100%', height: '34px', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '0 8px', fontSize: '0.82rem', boxSizing: 'border-box' }}
                                      placeholder="e.g. 100 mL or 60 Capsules"
                                    />
                                  </div>
                                </div>

                                {/* Posology Instructions */}
                                <div>
                                  <label style={{ display: 'block', fontSize: '0.70rem', fontWeight: 700, color: '#475569', marginBottom: '3px', textTransform: 'uppercase' }}>
                                    Posology &amp; Directions for Use
                                  </label>
                                  <textarea
                                    rows={2}
                                    value={block.posology}
                                    onChange={(e) => handleUpdateBlockField(bIdx, 'posology', e.target.value)}
                                    style={{ width: '100%', borderRadius: '6px', border: '1px solid #cbd5e1', padding: '6px 10px', fontSize: '0.80rem', resize: 'vertical', boxSizing: 'border-box' }}
                                    placeholder="e.g. Apply 1 mL every 24 hours on dry scalp..."
                                  />
                                </div>

                                {/* Active Ingredients Table with Algolia Picker */}
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
                                    <label style={{ fontSize: '0.70rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                      Active Pharmaceutical Ingredients (Catalog Match)
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => handleAddIngredient(bIdx)}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '4px',
                                        padding: '4px 8px',
                                        borderRadius: '4px',
                                        border: '1px solid #0d9488',
                                        background: '#f0fdfa',
                                        color: '#0f766e',
                                        fontSize: '0.72rem',
                                        fontWeight: 700,
                                        cursor: 'pointer'
                                      }}
                                    >
                                      <Plus size={12} />
                                      <span>Add Ingredient</span>
                                    </button>
                                  </div>

                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {(block.items || []).map((item, itIdx) => (
                                      <div
                                        key={item.id || itIdx}
                                        style={{
                                          display: 'grid',
                                          gridTemplateColumns: 'minmax(200px, 2fr) minmax(110px, 1fr) auto auto',
                                          gap: '8px',
                                          alignItems: 'center',
                                          background: '#f8fafc',
                                          padding: '8px',
                                          borderRadius: '6px',
                                          border: '1px solid #e2e8f0'
                                        }}
                                      >
                                        {/* Algolia Search Input */}
                                        <AlgoliaIngredientSearchInput
                                          value={item.name}
                                          productId={item.productId}
                                          sku={item.sku}
                                          isPlaceholder={item.isPlaceholder}
                                          onChange={({ name, productId, sku, isPlaceholder }) => {
                                            handleUpdateIngredient(bIdx, itIdx, {
                                              name,
                                              productId,
                                              sku,
                                              isPlaceholder
                                            });
                                          }}
                                        />

                                        {/* Dose / Concentration */}
                                        <input
                                          type="text"
                                          value={item.dose || ''}
                                          onChange={(e) => handleUpdateIngredient(bIdx, itIdx, { dose: e.target.value })}
                                          placeholder="Dose (e.g. 5% or 2 mg)"
                                          style={{
                                            height: '36px',
                                            borderRadius: '6px',
                                            border: '1px solid #cbd5e1',
                                            padding: '0 8px',
                                            fontSize: '0.82rem',
                                            boxSizing: 'border-box'
                                          }}
                                        />

                                        {/* Vehicle / Base Checkbox */}
                                        <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', color: '#475569', cursor: 'pointer', whiteSpace: 'nowrap' }}>
                                          <input
                                            type="checkbox"
                                            checked={!!item.isVehicleOrBase}
                                            onChange={(e) => handleUpdateIngredient(bIdx, itIdx, { isVehicleOrBase: e.target.checked })}
                                          />
                                          <span>Base</span>
                                        </label>

                                        {/* Delete Action */}
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteIngredient(bIdx, itIdx)}
                                          title="Remove active ingredient"
                                          style={{
                                            background: 'none',
                                            border: 'none',
                                            color: '#ef4444',
                                            cursor: 'pointer',
                                            padding: '4px',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center'
                                          }}
                                        >
                                          <Trash2 size={15} />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ── TAB 2: Live Vector SVG Label Preview (Modular Shared Component) ── */}
              {activeTab === 'preview' && !reviewData.isLabResult && (
                <RxLabelPreviewStep
                  reviewData={reviewData}
                  previewBlockIdx={previewBlockIdx}
                  onSelectBlock={setPreviewBlockIdx}
                />
              )}

                </div>
              </div>
            </div>
          ) : (
            /* ── Step 1: Upload Dropzone ── */
            <>
              <div 
                {...getRootProps()}
                style={{ 
                  background: isDragActive ? '#f0f9ff' : '#fff', 
                  border: `2px dashed ${isDragActive ? '#0ea5e9' : '#cbd5e1'}`, 
                  borderRadius: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '2.5rem',
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  opacity: uploading ? 0.5 : 1,
                  transition: 'all 0.2s'
                }}>
                <input {...getInputProps()} />
                
                {uploading ? (() => {
                  const estSec = Math.max(6, preflightEstimate.estimatedSeconds || 12);
                  const pct = Math.min(94, Math.max(12, Math.round((elapsedSeconds / estSec) * 90) + 12));
                  const steps = [
                    '1. Document Type',
                    '2. Deep Formula Scan',
                    '3. Duplicate & Dates',
                    '4. Ready for Review',
                  ];
                  return (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', width: '100%', maxWidth: '460px' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        color: '#0369a1',
                        background: '#e0f2fe',
                        border: '1px solid #bae6fd',
                        padding: '3px 10px',
                        borderRadius: '9999px',
                      }}
                    >
                      Pass 1 Detected: {preflightEstimate.testType} · Est. ~{estSec}s
                    </span>

                    <div
                      style={{
                        width: '64px',
                        height: '64px',
                        borderRadius: '50%',
                        background: 'linear-gradient(135deg, #eff6ff 0%, #f0fdfa 100%)',
                        border: '2px solid #bae6fd',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        animation: 'atlasIconMorph 1.1s ease-in-out infinite',
                      }}
                    >
                      {loadingPhase === 0 && <Activity size={30} color="#0ea5e9" />}
                      {loadingPhase === 1 && <Dna size={30} color="#0d9488" />}
                      {loadingPhase >= 2 && <Sparkles size={30} color="#2563eb" />}
                    </div>

                    <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1rem', fontWeight: 700, textAlign: 'center' }}>
                      {loadingPhase === 0 && 'Pass 1: Identifying Document & Format...'}
                      {loadingPhase === 1 && 'Pass 2: Extracting Formulations & Active Ingredients...'}
                      {loadingPhase === 2 && 'Checking Algolia History & Upload Dates...'}
                      {loadingPhase >= 3 && 'Finalizing Clinical Review & Label Preview...'}
                    </h3>

                    {/* Relative Progress Bar */}
                    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '5px' }}>
                      <div style={{ width: '100%', height: '8px', borderRadius: '9999px', background: '#e2e8f0', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            borderRadius: '9999px',
                            background: 'linear-gradient(90deg, #0284c7 0%, #2563eb 100%)',
                            transition: 'width 0.5s ease',
                          }}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, color: '#475569' }}>
                        <span>{pct}% complete</span>
                        <span>Elapsed: {elapsedSeconds}s / ~{estSec}s</span>
                      </div>
                    </div>

                    {/* 4-Phase Stepper */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', width: '100%', marginTop: '2px' }}>
                      {steps.map((lbl, idx) => {
                        const isDone = idx < loadingPhase;
                        const isCurr = idx === loadingPhase;
                        return (
                          <div
                            key={lbl}
                            style={{
                              fontSize: '0.66rem',
                              fontWeight: isCurr || isDone ? 700 : 500,
                              color: isDone ? '#16a34a' : isCurr ? '#1d4ed8' : '#94a3b8',
                              textAlign: 'center',
                              padding: '4px 2px',
                              borderTop: `2px solid ${isDone ? '#16a34a' : isCurr ? '#1d4ed8' : '#e2e8f0'}`,
                            }}
                          >
                            {lbl}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  );
                })() : (
                  <>
                    <Upload size={48} color={isDragActive ? '#0ea5e9' : '#94a3b8'} style={{ marginBottom: '16px' }} />
                    <h3 style={{ margin: '0 0 8px 0', color: '#0f172a', fontSize: '1rem', textAlign: 'center' }}>
                      Drag &amp; Drop or Click to Upload (Single or Batch up to 20 PDFs)
                    </h3>
                    <p style={{ margin: 0, color: '#64748b', textAlign: 'center', fontSize: '0.85rem', marginBottom: '16px' }}>
                      Supported formats: PDF, PNG, JPG, JPEG, WEBP · Instant SHA-256 duplicate protection
                    </p>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', marginBottom: '20px' }}>
                      <div style={{
                        background: '#f0fdfa',
                        border: '1px solid #14b8a6',
                        color: '#0f766e',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}>
                        <Pill size={13} /> Prescriptions (TrichoTest, BHRT)
                      </div>
                      <div style={{
                        background: '#eff6ff',
                        border: '1px solid #3b82f6',
                        color: '#1d4ed8',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px'
                      }}>
                        <FlaskConical size={13} /> Lab Diagnostics (Bloodo NAD+, DBS)
                      </div>
                    </div>

                    <div style={{ 
                      background: '#f0fdfa', 
                      border: '1px solid #14b8a6', 
                      color: '#0f766e', 
                      padding: '6px 12px', 
                      borderRadius: '12px', 
                      fontSize: '0.75rem', 
                      fontWeight: 600, 
                      display: 'inline-flex', 
                      alignItems: 'center', 
                      gap: '6px' 
                    }}>
                      <CheckCircle2 size={14} /> AI Extraction &amp; Review Enabled
                    </div>
                  </>
                )}
              </div>
              
              <div style={{
                marginTop: '1.25rem',
                padding: '1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '8px',
                display: 'flex',
                gap: '12px',
                alignItems: 'flex-start'
              }}>
                <AlertCircle size={18} color="#64748b" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ fontSize: '0.8rem', color: '#475569', lineHeight: '1.5' }}>
                  <strong>Clinical Access:</strong> {note || 'Restricted to licensed physicians and administrators. Files are parsed via clinical intelligence to enable formulation verification before official records are committed.'}
                </div>
              </div>
            </>
          )}
        </div>

        {/* ── Pinned GCP Modal Footer (Always Visible on Scroll) ── */}
        {reviewData && (
          <div
            style={{
              flexShrink: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '0.9rem 1.5rem',
              borderTop: '1px solid #e2e8f0',
              background: '#f8fafc',
              boxShadow: '0 -4px 12px rgba(15, 23, 42, 0.04)',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => setReviewData(null)}
                disabled={isSaving}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  minHeight: '40px',
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#475569',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                <ArrowLeft size={14} />
                <span>Upload Another Document</span>
              </button>
              {!reviewData.isLabResult && (
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b' }}>
                  {(reviewData.blocks || []).length} formula{(reviewData.blocks || []).length === 1 ? '' : 's'} ready
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              {activeTab === 'editor' && !reviewData.isLabResult && (
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    minHeight: '40px',
                    padding: '8px 14px',
                    borderRadius: '6px',
                    border: '1px solid #0284c7',
                    background: '#e0f2fe',
                    color: '#0369a1',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Eye size={14} />
                  <span>Preview Label</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleConfirmImport}
                disabled={isSaving || !reviewData.patientName.trim()}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  minHeight: '40px',
                  padding: '8px 22px',
                  borderRadius: '6px',
                  border: 'none',
                  background: isSaving ? '#94a3b8' : (reviewData.isLabResult ? '#2563eb' : '#1a73e8'),
                  color: '#ffffff',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  boxShadow: reviewData.isLabResult ? '0 1px 3px rgba(37,99,235,0.3)' : '0 1px 3px rgba(26,115,232,0.3)',
                }}
              >
                {isSaving ? (
                  <>
                    <Activity size={14} className="spin" />
                    <span>Saving to Records...</span>
                  </>
                ) : (
                  <>
                    <Check size={16} />
                    <span>
                      {importMode === 'existing' && refillTargetRx
                        ? `Use Existing (#${refillTargetRx.code || refillTargetRx.id})`
                        : importMode === 'refill' && refillTargetRx
                          ? `Confirm Refill (#${refillTargetRx.code || refillTargetRx.id})`
                          : reviewData.isLabResult
                            ? 'Confirm & Import Lab Result'
                            : (!persistEndpoint && confidenceAudit?.needsPharmacyReview && !humanVerifiedOverride)
                              ? 'Confirm & Queue for Review (Pending)'
                              : 'Confirm & Import Prescription'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px) scale(0.95); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes atlasIconMorph {
          0%, 100% { transform: scale(1) rotate(0deg); box-shadow: 0 0 0 0 rgba(14, 165, 233, 0.25); }
          50% { transform: scale(1.08) rotate(4deg); box-shadow: 0 0 0 10px rgba(14, 165, 233, 0); }
        }
        .rx-split-grid {
          display: flex;
          flex-direction: column;
          gap: 14px;
        }
        @media (min-width: 1024px) {
          .rx-split-grid.active {
            display: grid;
            grid-template-columns: minmax(340px, 44%) minmax(0, 1fr);
            align-items: start;
            gap: 16px;
          }
          .rx-split-grid.active .rx-split-left {
            position: sticky;
            top: 0;
          }
        }
      `}} />
    </div>
  );
}
