/**
 * src/repositories/genomicsRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical server-only repository for genomic dossiers (`genomic_reports/{sampleId}`)
 * and its subcollections (`portal_state/profile`, `food_scans/*`, `translations.ar`).
 * Uses `adminDb` (never re-exported from src/repositories/index.js).
 */
import { adminDb } from '../lib/firebaseAdmin.js';

const MAX_LIMIT = 100;

export async function getGenomicReportServer(sampleId, { db = adminDb } = {}) {
  if (!db || !sampleId) return null;
  try {
    const snap = await db.collection('genomic_reports').doc(String(sampleId).trim()).get();
    if (!snap.exists) return null;
    return { id: snap.id, ...snap.data() };
  } catch {
    return null;
  }
}

export async function upsertGenomicReportFieldsServer(sampleId, patch, { db = adminDb } = {}) {
  if (!db || !sampleId || !patch || typeof patch !== 'object') return false;
  try {
    await db
      .collection('genomic_reports')
      .doc(String(sampleId).trim())
      .set(patch, { merge: true });
    return true;
  } catch {
    return false;
  }
}

export async function listGenomicReportsByDoctorServer(doctorId, { maxLimit = 50, db = adminDb } = {}) {
  if (!db || !doctorId) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), MAX_LIMIT);
  try {
    const snap = await db
      .collection('genomic_reports')
      .where('doctorId', '==', String(doctorId))
      .limit(safeLimit)
      .get();
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch {
    return [];
  }
}

export async function getGenomicPortalStateServer(sampleId, { db = adminDb } = {}) {
  if (!db || !sampleId) return null;
  const docSnap = await db
    .collection('genomic_reports')
    .doc(String(sampleId).trim())
    .collection('portal_state')
    .doc('profile')
    .get();
  return docSnap.exists ? docSnap.data() : {};
}

export async function saveGenomicPortalStateServer(
  sampleId,
  updatePayload,
  { mirrorRootFields = null, db = adminDb } = {}
) {
  if (!db || !sampleId) return false;
  const cleanId = String(sampleId).trim();
  const rootRef = db.collection('genomic_reports').doc(cleanId);
  await rootRef.collection('portal_state').doc('profile').set(updatePayload, { merge: true });
  if (mirrorRootFields && Object.keys(mirrorRootFields).length > 0) {
    await rootRef.set(mirrorRootFields, { merge: true });
  }
  return true;
}

export async function listGenomicFoodScansServer(sampleId, { maxLimit = 40, db = adminDb } = {}) {
  if (!db || !sampleId) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 40, 1), MAX_LIMIT);
  const snap = await db
    .collection('genomic_reports')
    .doc(String(sampleId).trim())
    .collection('food_scans')
    .orderBy('scannedAtTs', 'desc')
    .limit(safeLimit)
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function saveGenomicFoodScanServer(sampleId, scanId, record, { db = adminDb } = {}) {
  if (!db || !sampleId || !scanId) return false;
  await db
    .collection('genomic_reports')
    .doc(String(sampleId).trim())
    .collection('food_scans')
    .doc(String(scanId).trim())
    .set(record, { merge: true });
  return true;
}

export async function deleteGenomicFoodScanServer(
  sampleId,
  { scanId = null, clearAll = false, db = adminDb } = {}
) {
  if (!db || !sampleId) return 0;
  const colRef = db.collection('genomic_reports').doc(String(sampleId).trim()).collection('food_scans');
  if (clearAll) {
    const snap = await colRef.limit(50).get();
    const batch = db.batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    return snap.size;
  }
  if (scanId) {
    await colRef.doc(String(scanId).trim()).delete();
    return 1;
  }
  return 0;
}

export async function getGenomicArabicTranslationCacheServer(sampleId, { db = adminDb } = {}) {
  const report = await getGenomicReportServer(sampleId, { db });
  return report?.translations?.ar || null;
}

export async function saveGenomicArabicTranslationCacheServer(sampleId, entry, { db = adminDb } = {}) {
  return upsertGenomicReportFieldsServer(
    sampleId,
    { translations: { ar: entry } },
    { db }
  );
}
