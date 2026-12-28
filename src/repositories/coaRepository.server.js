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
