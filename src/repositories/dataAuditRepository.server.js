/**
 * dataAuditRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore repository backing /api/admin/data-audit.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export async function fetchDataAuditSnapshots() {
  if (!adminDb) return null;
  return Promise.all([
    adminDb.collection('products').get(),
    adminDb.collection('protocols').get(),
    adminDb.collection('prescriptions').get(),
    adminDb.collection('quotations').get(),
    adminDb.collection('suppliers').get(),
  ]);
}
