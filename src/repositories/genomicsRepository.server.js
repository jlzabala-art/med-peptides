/**
 * src/repositories/genomicsRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Canonical server-only repository for genomic dossiers (`genomic_reports/{sampleId}`).
 * Uses `adminDb` (never re-exported from src/repositories/index.js).
 */
import { adminDb } from '../lib/firebaseAdmin.js';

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

export async function listGenomicReportsByDoctorServer(doctorId, { maxLimit = 50, db = adminDb } = {}) {
  if (!db || !doctorId) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 100);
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
