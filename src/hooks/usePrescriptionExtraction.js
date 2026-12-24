'use client';

import { useState, useCallback, useRef } from 'react';
import * as fb from '@/firebase';
import { collection, doc, setDoc, serverTimestamp } from '@/repositories/uiDataRepository';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import {
  extractPrescriptionFromDocument,
  normalizeExtractedPrescriptions,
  checkDuplicatesInFirestore,
  savePrescriptionsToFirestore,
} from '@/services/prescriptionAiService';

const MAX_TRANSIENT_RETRIES = 2;
const RETRY_BACKOFF_MS = [1500, 3000];

function isRetryableExtractionError(err) {
  if (!err || err.name === 'AbortError') return false;
  if (err.retryable === true) return true;
  const status = Number(err.status || 0);
  if ([429, 502, 503, 504].includes(status)) return true;
  const msg = String(err.message || '');
  return /\b(429|502|503|504)\b|bad gateway|temporar|peak demand|overloaded|timeout|timed out|high demand/i.test(msg);
}

/**
 * usePrescriptionExtraction (Canonical Single Source of Truth)
 * ─────────────────────────────────────────────────────────────────────────────
 * THE single React hook for ALL prescription & clinical document imports across
 * the entire Atlas platform:
 *   - `/rx/intake` & `/labels` & Admin Drawers (`ImportPrescriptionModal`)
 *   - `/dr/[slug]` & Universal Table (`PrescriptionIntakeWorkspace`)
 *   - Fagron Physician Portal (`FagronPhysicianWorkspace`)
 *   - Checkout (`PrescriptionUploadSection`)
 *   - Admin Intake Queue (`PrescriptionIntakeLayout`)
 *
 * All extraction flows pass through `/api/ai-extract-prescription` (backed by
 * the resilient multi-version `geminiModelRouter`) with deterministic retry on
 * transient 429/502/503/504/timeout errors, preserving 100% of the trained
 * clinical extraction rules and schema.
 */
export function usePrescriptionExtraction({
  doctorContext = null,
  persistEndpoint = null,
  mode = 'doctor_portal',
} = {}) {
  const [isExtracting, setIsExtracting] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [extractionError, setExtractionError] = useState(null);
  const [rawExtracted, setRawExtracted] = useState(null);
  const [normalizedList, setNormalizedList] = useState([]);
  const [lastAiMeta, setLastAiMeta] = useState(null);
  const abortControllerRef = useRef(null);

  const cancelExtraction = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const extractWithRetry = useCallback(async (file) => {
    cancelExtraction();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    let lastErr = null;
    try {
      for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt++) {
        try {
          const result = await extractPrescriptionFromDocument(file, {
            signal: controller.signal,
          });
          if (result?._aiMeta) {
            setLastAiMeta(result._aiMeta);
          }
          return result;
        } catch (err) {
          lastErr = err;
          if (attempt < MAX_TRANSIENT_RETRIES && isRetryableExtractionError(err)) {
            const delayMs = RETRY_BACKOFF_MS[attempt] || 2000;
            console.warn(
              `[usePrescriptionExtraction] Transient AI error (${err.code || err.status || 'retryable'}), retry ${attempt + 1}/${MAX_TRANSIENT_RETRIES} in ${delayMs}ms...`
            );
            await new Promise((r) => setTimeout(r, delayMs));
            if (controller.signal.aborted) throw err;
            continue;
          }
          throw err;
        }
      }
      throw lastErr;
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, [cancelExtraction]);

  /**
   * Extracts raw structured clinical JSON via the unified resilient Gemini API.
   * Used by `ImportPrescriptionModal` and `FagronPhysicianWorkspace`.
   */
  const extractRawDocument = useCallback(async (file) => {
    if (!file) return null;
    setIsExtracting(true);
    setExtractionError(null);
    try {
      const raw = await extractWithRetry(file);
      setRawExtracted(raw);
      return raw;
    } catch (err) {
      setExtractionError(err?.message || 'Failed to analyze prescription document');
      throw err;
    } finally {
      setIsExtracting(false);
    }
  }, [extractWithRetry]);

  /**
   * Full extraction + canonical normalization + Firestore deduplication.
   * Used by `PrescriptionIntakeWorkspace` and portal flows.
   */
  const extractFile = useCallback(async (file, extraOptions = {}) => {
    if (!file) return null;
    setIsExtracting(true);
    setExtractionError(null);
    try {
      const raw = await extractWithRetry(file);
      setRawExtracted(raw);
      const normalized = await normalizeExtractedPrescriptions(raw, {
        currentUser: extraOptions.currentUser || null,
        context: doctorContext || {},
        splitBlocksIntoSeparatePrescriptions: extraOptions.splitBlocksIntoSeparatePrescriptions ?? false,
      });
      const list = Array.isArray(normalized) ? normalized : [normalized].filter(Boolean);
      const deduplicated = extraOptions.skipDedupe ? list : await checkDuplicatesInFirestore(list);
      setNormalizedList(deduplicated);
      return { raw, normalized: deduplicated };
    } catch (err) {
      setExtractionError(err?.message || 'Failed to analyze prescription document');
      throw err;
    } finally {
      setIsExtracting(false);
    }
  }, [doctorContext, extractWithRetry]);

  /**
   * Unified checkout/B2C & quick-verification processor (replaces legacy `usePrescriptionAI.processPrescription`).
   * Runs through the exact same `extractWithRetry` + `normalizeExtractedPrescriptions` pipeline.
   */
  const processPrescription = useCallback(async (file) => {
    if (!file) return null;
    setIsExtracting(true);
    setExtractionError(null);
    try {
      const rawAiData = await extractWithRetry(file);
      setRawExtracted(rawAiData);

      if (rawAiData.documentType === 'LabResult' || rawAiData.labResult) {
        const lr = rawAiData.labResult || {};
        const pCode = lr.patientCode || rawAiData.patient?.code || rawAiData.fileNumber || '';
        return {
          isLabResult: true,
          documentType: 'LabResult',
          rawDocId: `direct_${Date.now()}`,
          fileUrl: URL.createObjectURL(file),
          fileName: file.name,
          patientName: pCode ? `Patient #${pCode}` : (rawAiData.patient?.name || 'Verified Patient'),
          patientCode: pCode,
          patientAge: lr.patientAge || rawAiData.patient?.age || null,
          patientGender: lr.patientGender || rawAiData.patient?.gender || null,
          doctorName: rawAiData.doctor?.name || '',
          doctorId: rawAiData.matchedDoctor?.id || null,
          clinicName: rawAiData.doctor?.clinicName || rawAiData.clinic || '',
          testName: lr.testName || 'Nicotinamide Adenine Dinucleotide (NAD+) Quantitative Test',
          biomarker: lr.biomarker || 'NAD+ (Total Intracellular)',
          value: lr.value != null ? lr.value : null,
          unit: lr.unit || 'µmol/L',
          zone: lr.zone || 'yellow',
          zoneLabel: lr.zoneLabel || 'Insufficient / Suboptimal',
          protocolNumber: lr.protocolNumber || rawAiData.prescriptionNumber || '',
          sampleType: lr.sampleType || 'Dried Blood Spot (DBS)',
          collectionDate: lr.collectionDate || '',
          receiptDate: lr.receiptDate || '',
          analysisDate: lr.analysisDate || '',
          protocolDate: lr.protocolDate || '',
          laboratory: lr.laboratory || 'LifeLab1 / Bloodo',
          interpretation: lr.interpretation || '',
          rawAiData,
        };
      }

      const normalized = await normalizeExtractedPrescriptions(rawAiData, {
        context: doctorContext || {},
      });
      const list = Array.isArray(normalized) ? normalized : [normalized].filter(Boolean);
      setNormalizedList(list);
      const firstRx = list[0] || {};
      const lines = firstRx.prescriptionLines || [];

      return {
        rawDocId: `direct_${Date.now()}`,
        fileUrl: URL.createObjectURL(file),
        fileName: file.name,
        patientName: firstRx.patientName || rawAiData.patient?.name || '',
        doctorName: firstRx.doctorName || rawAiData.doctor?.name || '',
        dosage: lines[0]?.dosage || lines[0]?.dose || 'Not Detected',
        frequency: lines[0]?.frequency || 'Not Detected',
        instructions: lines[0]?.instructions || 'Not Detected',
        match: true,
        matchedProducts: lines.map((l) => ({
          name: l.productName || l.activeIngredient,
          category: l.category || '',
          dosage: l.dosage || l.dose,
          frequency: l.frequency,
          instructions: l.instructions,
          quantity: l.quantity || 1,
          variants: [],
        })),
        rawAiData,
        rxDetails: {
          patientName: firstRx.patientName,
          doctorName: firstRx.doctorName,
          treatmentProgram: firstRx.treatmentProgram,
          treatmentType: firstRx.treatmentType,
          clinicalIndication: firstRx.clinicalIndication,
        },
        formulationBlocks: list.map((rx) => ({
          treatmentProgram: rx.treatmentProgram || '',
          treatmentType: rx.treatmentType || '',
          clinicalIndication: rx.clinicalIndication || '',
          items: (rx.prescriptionLines || []).map((p) => ({
            name: p.productName || p.activeIngredient,
            category: p.category || '',
            dosage: p.dosage || p.dose,
            frequency: p.frequency,
            instructions: p.instructions,
            quantity: p.quantity,
            variants: [],
          })),
        })),
      };
    } catch (err) {
      setExtractionError(err?.message || 'Failed to analyze prescription document');
      throw err;
    } finally {
      setIsExtracting(false);
    }
  }, [doctorContext, extractWithRetry]);

  /**
   * Enqueues a document into Storage + Firestore `inbound_emails` for background intake queue.
   * Used by `PrescriptionIntakeLayout`.
   */
  const queuePrescription = useCallback(async (file, currentUid = 'anonymous', metadata = {}) => {
    const db = fb?.db;
    const storage = fb?.storage;
    if (!db || !storage) {
      throw new Error('Firebase Storage/Firestore not initialized');
    }
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;
    const storagePath = `prescriptions/${currentUid}/${fileName}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, file);
    const downloadURL = await getDownloadURL(storageRef);

    const docId = `rx_${Date.now()}_${currentUid}`;
    const docRef = doc(collection(db, 'inbound_emails'), docId);

    await setDoc(docRef, {
      from: currentUid === 'anonymous' ? 'b2c_checkout@regenpept.com' : `${currentUid}@regenpept.com`,
      to: 'system@regenpept.com',
      subject: `Prescription Upload: ${file.name}`,
      textBody: 'Please process the attached prescription document for clinical review.',
      htmlBody: '',
      attachments: [
        {
          name: file.name,
          contentType: file.type,
          path: storagePath,
          url: downloadURL,
        },
      ],
      receivedAt: serverTimestamp(),
      status: 'pending_ai',
      source: currentUid === 'anonymous' ? 'b2c_checkout' : 'b2b_portal',
      ...metadata,
    });

    return { docId, docRef, downloadURL, storagePath };
  }, []);

  /**
   * Persists extracted prescriptions via `persistEndpoint` (e.g. `/api/labels/import`)
   * or directly to Firestore.
   */
  const saveExtracted = useCallback(async (prescriptionsToSave, saveOptions = {}) => {
    const items = Array.isArray(prescriptionsToSave) ? prescriptionsToSave : normalizedList;
    if (!items || items.length === 0) return [];
    setIsSaving(true);
    try {
      if (persistEndpoint) {
        const res = await fetch(persistEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prescriptions: items,
            doctorContext,
            mode,
            ...saveOptions,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Failed to persist prescriptions');
        return data?.prescriptions || data?.created || [data];
      }
      return await savePrescriptionsToFirestore(items, {
        doctorContext,
        mode,
        ...saveOptions,
      });
    } finally {
      setIsSaving(false);
    }
  }, [normalizedList, persistEndpoint, doctorContext, mode]);

  const resetExtraction = useCallback(() => {
    cancelExtraction();
    setRawExtracted(null);
    setNormalizedList([]);
    setExtractionError(null);
    setLastAiMeta(null);
  }, [cancelExtraction]);

  return {
    isExtracting,
    isProcessing: isExtracting,
    isSaving,
    extractionError,
    error: extractionError,
    rawExtracted,
    normalizedList,
    lastAiMeta,
    setNormalizedList,
    extractRawDocument,
    extractFile,
    processPrescription,
    queuePrescription,
    saveExtracted,
    cancelExtraction,
    resetExtraction,
  };
}

export const usePrescriptionImport = usePrescriptionExtraction;
export default usePrescriptionExtraction;
