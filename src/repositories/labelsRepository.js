/**
 * labelsRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative Firestore repository for Compounded & Dispensary Labels.
 * Adheres to Golden Rules:
 *   #2  Firestore is the Single Source of Truth + Multi-tier caching + Cache Invalidation
 *   #8  Unified Status Taxonomy ('draft', 'approved')
 *   #28 Strict status vocabulary
 *
 * Persists labels into both:
 *   1. prescriptions/{rxId} document (pharmacyLabels array + labelsMeta) for fast atomic hydration
 *   2. prescriptions/{rxId}/labels/{partKey} subcollection for granular audit trail & version history
 */

import {
  doc,
  getDoc,
  updateDoc,
  setDoc,
  collection,
  query,
  where,
  getDocs,
  limit,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db } from '../firebase';
import { getCustomsFriendlySuggestions } from '../utils/labels/customsNaming';
import { normalizeLabelsArray } from '../utils/labels/labelContract';
import { prescriptionRepository } from './prescriptionRepository';
import { logger } from '../utils/logger';
import { fetchJson } from '@/lib/http/fetchJson';

// Layer 1: In-memory cache with TTL (Golden Rule #2)
const memoryCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

/**
 * Recursively removes all `undefined` values from objects and arrays
 * while strictly preserving Firestore FieldValues (serverTimestamp, etc.) and Date instances.
 */
function deepSanitizeFirestore(obj, depth = 0) {
  if (depth > 12) return obj;
  if (obj === undefined) return null;
  if (obj === null) return null;
  if (typeof obj !== 'object') return obj;

  // Preserve Firestore FieldValues (serverTimestamp(), deleteField(), etc.)
  if (obj.constructor && (obj.constructor.name === 'FieldValue' || obj._methodName || typeof obj.isEqual === 'function')) {
    return obj;
  }
  // Preserve Date instances
  if (obj instanceof Date) return obj;

  // Array: filter undefined and recursively sanitize items
  if (Array.isArray(obj)) {
    return obj
      .filter(item => item !== undefined)
      .map(item => deepSanitizeFirestore(item, depth + 1));
  }

  // Plain object: omit keys whose value is undefined
  const clean = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      clean[key] = deepSanitizeFirestore(val, depth + 1);
    }
  }
  return clean;
}

export const labelsRepository = {
  /**
   * Clears the in-memory cache for a given prescription ID (or all).
   */
  invalidateLabelsCache(rxId = null) {
    if (rxId) {
      memoryCache.delete(String(rxId));
    } else {
      memoryCache.clear();
    }
    if (rxId && typeof prescriptionRepository?.invalidatePrescriptionCache === 'function') {
      prescriptionRepository.invalidatePrescriptionCache(String(rxId));
    }
  },

  /**
   * Resolves a target prescription Firestore document reference & data
   * by direct ID or fallback search across codes/file numbers.
   */
  async resolvePrescriptionDoc(rawId, fallbackCandidates = []) {
    if (!db) throw new Error('Firestore database is not initialized');

    let targetDocRef = null;
    let existingData = null;

    // 1. Direct document lookup
    if (rawId) {
      try {
        const directRef = doc(db, 'prescriptions', String(rawId));
        const snap = await getDoc(directRef);
        if (snap.exists()) {
          return { ref: directRef, data: snap.data() };
        }
      } catch (err) {
        logger.warn('[labelsRepository] Direct lookup fallback:', err);
      }
    }

    // 2. Query fallback across identifiers
    const candidates = [String(rawId || ''), ...fallbackCandidates.map(c => String(c || ''))].filter(Boolean);

    for (const cand of candidates) {
      for (const field of ['code', 'prescriptionCode', 'fileNumber', 'id', 'fagron.boxId', 'fagronDetails.boxId']) {
        try {
          const q = query(collection(db, 'prescriptions'), where(field, '==', cand), limit(1));
          const qSnap = await getDocs(q);
          if (!qSnap.empty) {
            targetDocRef = qSnap.docs[0].ref;
            existingData = qSnap.docs[0].data();
            break;
          }
        } catch (queryErr) {
          logger.warn(`[labelsRepository] Search query by ${field} error:`, queryErr);
        }
      }
      if (targetDocRef) break;
    }

    if (!targetDocRef) {
      throw new Error(`Prescription "${rawId || 'current'}" not found in Firestore.`);
    }

    return { ref: targetDocRef, data: existingData };
  },

  /**
   * Fetches labels data for a prescription, checking memory cache first.
   */
  async getPrescriptionLabels(rxId, { forceRefresh = false } = {}) {
    if (!rxId) return null;
    const cacheKey = String(rxId);

    if (!forceRefresh) {
      const cached = memoryCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        return cached.data;
      }
    }

    const { data } = await this.resolvePrescriptionDoc(rxId);
    const result = {
      pharmacyLabels: Array.isArray(data?.pharmacyLabels) ? data.pharmacyLabels : [],
      labelsMeta: data?.labelsMeta || null
    };

    memoryCache.set(cacheKey, { timestamp: Date.now(), data: result });
    return result;
  },

  /**
   * Saves and snapshots a label, updating both the parent document and subcollection.
   */
  async savePrescriptionLabel({
    rawId,
    currentItem,
    markdownText = '',
    activeVariant = 'backQr',
    labels = [],
    selectedProductIdx = 0,
    editedOverrides = {},
    actorId = null,
    approvalStatus = null, // 'draft' | 'approved'
    boldPosology = true
  }) {
    // ⚡ Primary Strategy: Call authoritative Server-Side Admin API route
    // This completely eliminates permission denials from firestore.rules for public/unauthenticated studio users
    try {
      const baseUrl = typeof window !== 'undefined' ? '' : (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000');
      const response = await fetch(`${baseUrl}/api/labels/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawId,
          currentItem,
          markdownText,
          activeVariant,
          labels,
          selectedProductIdx,
          editedOverrides,
          actorId: actorId || 'pharmacy_label_studio',
          approvalStatus,
          boldPosology
        })
      });

      if (response.ok) {
        const result = await response.json();
        if (result.success) {
          // Invalidate local memory caches
          this.invalidateLabelsCache(result.docId);
          if (rawId && rawId !== result.docId) this.invalidateLabelsCache(rawId);

          // Update memory cache with fresh snapshot
          if (Array.isArray(result.currentLabelsSnapshot)) {
            memoryCache.set(String(result.docId), {
              timestamp: Date.now(),
              data: {
                pharmacyLabels: result.currentLabelsSnapshot,
                labelsMeta: {
                  lastVariant: activeVariant,
                  partsCount: result.currentLabelsSnapshot.length,
                  latestApprovalStatus: result.approvalStatus
                }
              }
            });
          }

          return {
            success: true,
            docId: result.docId,
            updatedLabel: result.updatedLabel,
            currentLabelsSnapshot: result.currentLabelsSnapshot,
            version: result.version,
            approvalStatus: result.approvalStatus
          };
        } else {
          throw new Error(result.error || 'Server rejected save operation.');
        }
      } else {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with HTTP ${response.status}`);
      }
    } catch (apiErr) {
      logger.warn('[labelsRepository] /api/labels/save error:', apiErr);
      // If the error was an explicit server rejection, throw it immediately to avoid false success
      if (apiErr.message && !apiErr.message.includes('Failed to fetch') && !apiErr.message.includes('NetworkError')) {
        throw apiErr;
      }
      logger.warn('[labelsRepository] Network unreachable, attempting client-side write fallback...');
    }

    const { ref: targetDocRef, data: existingData } = await this.resolvePrescriptionDoc(
      rawId,
      [currentItem.fileNumber, currentItem.rxCode, currentItem.batchCode]
    );

    const nowIso = new Date().toISOString();
    const phaseIdx = Math.max(0, (currentItem.phaseNumber || selectedProductIdx + 1) - 1);
    const partKey = `part_${phaseIdx + 1}`;

    // Resolve Customs and Delivery Titles (Hair-only standard)
    const shippingTitleResolved = currentItem.shippingTitle
      || getCustomsFriendlySuggestions(currentItem, labels)[0]
      || 'Hair Vitamins 60 caps';
    const deliveryTitleResolved = currentItem.deliveryTitle
      || currentItem.productTitle
      || currentItem.productName
      || '';

    // Prior snapshot array
    const allModalLabels = labels.map((lbl, idx) => {
      const ovr = editedOverrides[idx];
      return ovr ? { ...lbl, ...ovr } : lbl;
    });

    const currentLabelsSnapshot = Array.isArray(existingData?.pharmacyLabels) && existingData.pharmacyLabels.length >= allModalLabels.length
      ? [...existingData.pharmacyLabels]
      : [...allModalLabels];

    const prevLabel = currentLabelsSnapshot[phaseIdx] || {};
    const nextVersion = (Number(prevLabel.version) || 0) + 1;
    const resolvedStatus = (typeof approvalStatus === 'string' && approvalStatus.trim())
      || (typeof currentItem.approvalStatus === 'string' && currentItem.approvalStatus.trim())
      || (typeof prevLabel.approvalStatus === 'string' && prevLabel.approvalStatus.trim())
      || 'draft';

    const historyEntry = {
      version: nextVersion,
      status: resolvedStatus,
      savedAt: nowIso,
      variant: activeVariant,
      modifiedBy: actorId || 'pharmacy_label_editor',
      shippingTitle: shippingTitleResolved,
      deliveryTitle: deliveryTitleResolved
    };

    const updatedHistory = Array.isArray(prevLabel.history)
      ? [historyEntry, ...prevLabel.history.slice(0, 19)] // Keep last 20 audit entries
      : [historyEntry];

    // Build the updated label object
    const updatedLabelRecord = {
      ...prevLabel,
      ...currentItem,
      phaseNumber: phaseIdx + 1,
      partKey,
      version: nextVersion,
      approvalStatus: resolvedStatus,
      shippingTitle: shippingTitleResolved,
      deliveryTitle: deliveryTitleResolved,
      lastVariant: activeVariant,
      labelMarkdown: markdownText,
      labelSavedAt: nowIso,
      history: updatedHistory
    };

    currentLabelsSnapshot[phaseIdx] = updatedLabelRecord;

    // Build parent update payload
    const updatePayload = {
      updatedAt: serverTimestamp(),
      lastModifiedBy: actorId || 'pharmacy_label_editor',
      pharmacyLabels: normalizeLabelsArray(currentLabelsSnapshot),
      labelsMeta: {
        lastVariant: activeVariant,
        shippingTitle: shippingTitleResolved,
        deliveryTitle: deliveryTitleResolved,
        partsCount: currentLabelsSnapshot.length,
        savedAt: nowIso,
        schemaVersion: 2,
        activePart: phaseIdx + 1,
        latestApprovalStatus: resolvedStatus
      }
    };

    // Propagate scalar fields into parent doc if present
    if (currentItem.patientName) {
      updatePayload.patientName = currentItem.patientName;
      if (existingData?.patient && typeof existingData.patient === 'object') {
        updatePayload['patient.name'] = currentItem.patientName;
        updatePayload['patient.displayName'] = currentItem.patientName;
      }
    }

    if (currentItem.doctorName) {
      updatePayload.doctorName = currentItem.doctorName;
      if (existingData?.treatingDoctor && typeof existingData.treatingDoctor === 'object') {
        updatePayload['treatingDoctor.name'] = currentItem.doctorName;
      }
      if (existingData?.doctor && typeof existingData.doctor === 'object') {
        updatePayload['doctor.name'] = currentItem.doctorName;
      }
    }

    // NOTE: Clinic name on labels is strictly optional and label-scoped (stored inside pharmacyLabels[]).
    // Editing or clearing clinicName in the Label Studio must NEVER overwrite the doctor's or prescription's
    // master clinic association in Firebase (treatingClinic, treatingDoctor.clinic, clinicName).

    if (currentItem.productTitle || currentItem.productName || currentItem.title) {
      const fullTitle = currentItem.productTitle || currentItem.productName || currentItem.title;
      updatePayload.productTitle = fullTitle;
      updatePayload.productName = fullTitle;
      updatePayload.title = fullTitle;
      updatePayload.medicationName = fullTitle;
    }

    if (currentItem.vehicle || currentItem.compoundingVehicle) {
      const vVal = currentItem.vehicle || currentItem.compoundingVehicle;
      updatePayload.vehicle = vVal;
      updatePayload.compoundingVehicle = vVal;
    }

    if (Array.isArray(currentItem.apis) && currentItem.apis.length > 0) {
      updatePayload.apis = currentItem.apis;
      updatePayload.items = currentItem.apis;
      updatePayload.compounds = currentItem.apis;
    }

    if (currentItem.batchCode) {
      updatePayload.batchCode = currentItem.batchCode;
      updatePayload.dispensingBatch = currentItem.batchCode;
      if (existingData?.fagron) {
        updatePayload['fagron.boxId'] = currentItem.batchCode;
      }
    }

    if (currentItem.volume) updatePayload.volume = currentItem.volume;
    if (currentItem.expDate) {
      updatePayload.expDate = currentItem.expDate;
      updatePayload.expiryDate = currentItem.expDate;
    }
    if (currentItem.prodDate || currentItem.mfgDate) {
      updatePayload.mfgDate = currentItem.prodDate || currentItem.mfgDate;
      updatePayload.prodDate = currentItem.prodDate || currentItem.mfgDate;
    }
    if (currentItem.directions) {
      updatePayload.directions = currentItem.directions;
      updatePayload.instructions = currentItem.directions;
      if (existingData?.posology && typeof existingData.posology === 'object') {
        updatePayload['posology.regimen'] = currentItem.directions;
      }
    }
    if (currentItem.storage) updatePayload.storage = currentItem.storage;
    if (currentItem.warnings) updatePayload.warnings = currentItem.warnings;
    if (currentItem.formula) updatePayload.formula = currentItem.formula;

    if (currentItem.pharmacyName || currentItem.dispensingPharmacy || currentItem.pharmacy) {
      const pharm = currentItem.pharmacyName || currentItem.dispensingPharmacy || currentItem.pharmacy;
      updatePayload.pharmacyName = pharm;
      updatePayload.dispensingPharmacy = pharm;
      updatePayload.pharmacy = pharm;
    }

    if (currentItem.pharmacyAddress || currentItem.dispensingPharmacyAddress) {
      const pAddr = currentItem.pharmacyAddress || currentItem.dispensingPharmacyAddress;
      updatePayload.pharmacyAddress = pAddr;
      updatePayload.dispensingPharmacyAddress = pAddr;
    }

    if (markdownText) updatePayload.labelMarkdown = markdownText;

    // Sync sequential parts array if present in existing data
    if (Array.isArray(existingData?.parts)) {
      const updatedParts = [...existingData.parts];
      if (updatedParts[phaseIdx]) {
        updatedParts[phaseIdx] = {
          ...updatedParts[phaseIdx],
          title: currentItem.productTitle || updatedParts[phaseIdx].title,
          volume: currentItem.volume || updatedParts[phaseIdx].volume,
          directions: currentItem.directions || updatedParts[phaseIdx].directions,
          posology: currentItem.directions || updatedParts[phaseIdx].posology,
          vehicle: currentItem.vehicle || updatedParts[phaseIdx].vehicle,
          apis: currentItem.apis || updatedParts[phaseIdx].apis,
          pharmacy: currentItem.pharmacyName || updatedParts[phaseIdx].pharmacy,
          pharmacyAddress: currentItem.pharmacyAddress || updatedParts[phaseIdx].pharmacyAddress,
          expDate: currentItem.expDate || updatedParts[phaseIdx].expDate,
          mfgDate: currentItem.prodDate || currentItem.mfgDate || updatedParts[phaseIdx].mfgDate
        };
        updatePayload.parts = updatedParts;
      }
    }

    // Execute atomic parent update with strict deep sanitization
    // Completely strips any nested undefined values from objects and arrays to prevent Firestore errors
    const sanitizedPayload = deepSanitizeFirestore(updatePayload);

    await updateDoc(targetDocRef, sanitizedPayload);

    // Save into granular subcollection prescriptions/{rxId}/labels/{partKey}
    try {
      const subcollectionDocRef = doc(db, 'prescriptions', targetDocRef.id, 'labels', partKey);
      await setDoc(subcollectionDocRef, deepSanitizeFirestore({
        ...updatedLabelRecord,
        rxId: targetDocRef.id,
        updatedAt: serverTimestamp()
      }), { merge: true });
    } catch (subcolErr) {
      logger.warn('[labelsRepository] Subcollection write warning (non-fatal):', subcolErr);
    }

    // Invalidate caches (Memory + API)
    this.invalidateLabelsCache(targetDocRef.id);
    if (rawId && rawId !== targetDocRef.id) this.invalidateLabelsCache(rawId);

    try {
      fetch('/api/prescriptions/invalidate-cache', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: rawId || targetDocRef.id })
      }).catch(err => logger.warn('[labelsRepository] Invalidate cache warning:', err));
    } catch (cacheErr) {
      logger.warn('[labelsRepository] Cache invalidation fetch call failed:', cacheErr);
    }

    return {
      success: true,
      docId: targetDocRef.id,
      docRef: targetDocRef,
      payload: updatePayload,
      updatedLabel: updatedLabelRecord,
      currentLabelsSnapshot
    };
  }
};

export async function recordCustomsProformaInvoice(payload = {}) {
  if (!db) return null;
  const ref = await addDoc(collection(db, 'customs_proforma_invoices'), {
    ...payload,
    createdAt: payload.createdAt || new Date().toISOString(),
  });
  return ref.id;
}

export const LABELS_QUERY_KEYS = {
  all: ['labels'],
  kpis: () => ['labels', 'kpis'],
  worklist: (q = '') => ['labels', 'worklist', String(q || '').trim().toLowerCase()],
  rx: (code = '') => ['labels', 'rx', String(code || '').trim().replace(/^#+/, '').toUpperCase()],
};

function mergeHeaders(authHeaders = {}, extra = {}) {
  return {
    ...authHeaders,
    ...extra,
  };
}

export async function fetchLabelsKpis({ authHeaders = {} } = {}) {
  return fetchJson('/api/labels/kpis', {
    headers: mergeHeaders(authHeaders),
    cache: 'no-store',
  });
}

export async function searchLabelsWorklist(queryText = '', { authHeaders = {} } = {}) {
  const q = String(queryText || '').trim();
  return fetchJson(`/api/labels/search?q=${encodeURIComponent(q)}`, {
    headers: mergeHeaders(authHeaders),
    cache: 'no-store',
  });
}

export async function loadPrescriptionLabels(code, { authHeaders = {}, fresh = true } = {}) {
  const cleanCode = String(code || '').trim().replace(/^#+/, '');
  if (!cleanCode) {
    throw new Error('Missing prescription code');
  }
  const qs = fresh ? '&fresh=1' : '';
  return fetchJson(`/api/labels/load?code=${encodeURIComponent(cleanCode)}${qs}`, {
    headers: mergeHeaders(authHeaders),
    cache: 'no-store',
  });
}

export async function removeLabelPart({ rawId, partIndex, labelsSnapshot, reason, authHeaders = {} }) {
  return fetchJson('/api/labels/remove-part', {
    method: 'POST',
    headers: mergeHeaders(authHeaders, { 'Content-Type': 'application/json' }),
    cache: 'no-store',
    body: JSON.stringify({
      rawId,
      partIndex,
      labelsSnapshot,
      reason,
    }),
  });
}

export async function restoreLabelPart({ rawId, removedIndex = 0, authHeaders = {} }) {
  return fetchJson('/api/labels/remove-part', {
    method: 'PUT',
    headers: mergeHeaders(authHeaders, { 'Content-Type': 'application/json' }),
    cache: 'no-store',
    body: JSON.stringify({ rawId, removedIndex }),
  });
}

export async function savePrescriptionLabels(payload, { authHeaders = {} } = {}) {
  return fetchJson('/api/labels/save', {
    method: 'POST',
    headers: mergeHeaders(authHeaders, { 'Content-Type': 'application/json' }),
    cache: 'no-store',
    body: JSON.stringify(payload),
  });
}

export async function importPrescriptionsBatch(prescriptions, { authHeaders = {} } = {}) {
  return fetchJson('/api/labels/import', {
    method: 'POST',
    headers: mergeHeaders(authHeaders, { 'Content-Type': 'application/json' }),
    cache: 'no-store',
    body: JSON.stringify({ prescriptions }),
  });
}

export async function markLabelPrinted(payload, { authHeaders = {} } = {}) {
  return fetchJson('/api/labels/labeled', {
    method: 'POST',
    headers: mergeHeaders(authHeaders, { 'Content-Type': 'application/json' }),
    cache: 'no-store',
    body: JSON.stringify(payload),
  });
}

export default labelsRepository;
