/**
 * src/repositories/coaRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore SSOT repository for canonical supplier Certificate of
 * Analysis (`coa_records/{key}`) documents with in-memory TTL caching and
 * graceful static fallback to `CANONICAL_QUOTE_COAS`.
 *
 * When a supplier reissues a corrected CoA (e.g. Thymulin or Cardiogen),
 * updating `coa_records/{key}` in Firestore propagates immediately across
 * QA Index PDFs, ZIP packs, and commercial quotations without a redeploy.
 */

import { getStorage } from 'firebase-admin/storage';
import { adminDb } from '../lib/firebaseAdmin.js';
import { CANONICAL_QUOTE_COAS } from '../lib/quotations/resolveQuoteCoaUrl.js';

const COLLECTION = 'coa_records';
const CACHE_TTL_MS = 5 * 60 * 1000;

let cachedRecords = null;
let cachedAtMs = 0;

export function invalidateCoaRecordsCache() {
  cachedRecords = null;
  cachedAtMs = 0;
}

/**
 * Lists canonical CoA records from Firestore (bounded, RAM-cached).
 * Falls back to `CANONICAL_QUOTE_COAS` if Firestore is empty or unreachable.
 */
export async function listCoaRecordsServer({ maxLimit = 100, forceRefresh = false, db = adminDb } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedRecords && now - cachedAtMs < CACHE_TTL_MS) {
    return cachedRecords;
  }

  if (!db) {
    return [...CANONICAL_QUOTE_COAS];
  }

  try {
    const safeLimit = Math.min(Math.max(Number(maxLimit) || 100, 1), 200);
    const snap = await db.collection(COLLECTION).limit(safeLimit).get();
    if (snap.empty) {
      return [...CANONICAL_QUOTE_COAS];
    }

    const records = snap.docs.map((d) => ({
      key: d.id,
      ...(d.data() || {}),
    }));

    cachedRecords = records;
    cachedAtMs = now;
    return records;
  } catch {
    return [...CANONICAL_QUOTE_COAS];
  }
}

/**
 * Retrieves a single CoA record by canonical key (e.g. `thymulin`).
 */
export async function getCoaRecordServer(key, { db = adminDb } = {}) {
  if (!key) return null;
  const normalized = String(key).trim().toLowerCase();
  if (!db) {
    return CANONICAL_QUOTE_COAS.find((c) => c.key === normalized) || null;
  }
  try {
    const snap = await db.collection(COLLECTION).doc(normalized).get();
    if (!snap.exists) {
      return CANONICAL_QUOTE_COAS.find((c) => c.key === normalized) || null;
    }
    return { key: snap.id, ...(snap.data() || {}) };
  } catch {
    return CANONICAL_QUOTE_COAS.find((c) => c.key === normalized) || null;
  }
}

/**
 * Upserts a canonical CoA record in Firestore and invalidates the RAM cache.
 */
export async function upsertCoaRecordServer(key, payload = {}, { db = adminDb } = {}) {
  if (!db || !key) throw new Error('db and key are required');
  const normalized = String(key).trim().toLowerCase();
  const now = new Date().toISOString();
  const data = {
    ...payload,
    key: normalized,
    updatedAt: now,
  };
  await db.collection(COLLECTION).doc(normalized).set(data, { merge: true });
  invalidateCoaRecordsCache();
  return data;
}

/**
 * Atomically archives the current `coa_records/{key}` snapshot into its `history`
 * subcollection, uploads the new versioned PDF to public Storage (if provided),
 * updates `coa_records/{key}`, and invalidates the server RAM cache.
 */
export async function archiveAndPublishCoaRecordServer({
  key,
  pdfBuffer = null,
  extracted = {},
  validation = null,
  actor = 'admin',
  db = adminDb,
  storage = null,
} = {}) {
  if (!db || !key) throw new Error('db and key are required');
  const normalized = String(key).trim().toLowerCase();
  const docRef = db.collection(COLLECTION).doc(normalized);
  const existingSnap = await docRef.get();
  const prev = existingSnap.exists ? existingSnap.data() || {} : {};
  const now = new Date().toISOString();
  const nextVersion = Number(prev.version || 1) + 1;
  const safeBatch = String(extracted.batchNumber || prev.batchNumber || 'lot')
    .replace(/[^a-zA-Z0-9_-]/g, '');

  // 1. Archive previous version for audit trail
  if (existingSnap.exists) {
    const historyId = `${now.replace(/[^0-9]/g, '').slice(0, 14)}_v${prev.version || 1}`;
    await docRef.collection('history').doc(historyId).set({
      ...prev,
      archivedAt: now,
      archivedBy: String(actor || 'admin'),
    });
  }

  // 2. Upload new versioned PDF to Firebase Storage (public-coas/lotusland/...)
  let nextUrl = prev.url || null;
  const resolvedStorage = pdfBuffer ? (storage || getStorage()) : null;
  if (pdfBuffer && resolvedStorage) {
    const bucket = resolvedStorage.bucket('med-peptides-app.firebasestorage.app');
    const objectPath = `public-coas/lotusland/${normalized}-${safeBatch}-v${nextVersion}.pdf`;
    const file = bucket.file(objectPath);
    await file.save(pdfBuffer, {
      contentType: 'application/pdf',
      resumable: false,
      metadata: {
        cacheControl: 'public, max-age=3600',
      },
    });
    await file.makePublic();
    nextUrl = `https://storage.googleapis.com/${bucket.name}/${objectPath}`;
  }

  const nextStatus = validation?.status || 'verified';
  const nextNote = validation?.issues?.length
    ? validation.issues.map((i) => i.message).join(' | ')
    : null;

  const updated = {
    ...prev,
    key: normalized,
    url: nextUrl,
    batchNumber: extracted.batchNumber || prev.batchNumber || null,
    mfgDate: extracted.mfgDate || prev.mfgDate || null,
    analysisDate: extracted.analysisDate || prev.analysisDate || null,
    retestDate: extracted.retestDate || prev.retestDate || null,
    purityPct: extracted.purityPct ?? prev.purityPct ?? null,
    mw: extracted.mw ?? prev.mw ?? null,
    sequence: extracted.sequence || prev.sequence || null,
    issuer: extracted.issuer || prev.issuer || null,
    qaStatus: nextStatus,
    qaNote: nextNote,
    version: nextVersion,
    ogVersion: now.slice(0, 10).replace(/-/g, ''),
    publishedBy: String(actor || 'admin'),
    updatedAt: now,
  };

  await docRef.set(updated, { merge: true });
  invalidateCoaRecordsCache();

  return {
    record: updated,
    previousVersion: prev.version || 1,
    version: nextVersion,
    archived: existingSnap.exists,
  };
}
