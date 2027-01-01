/**
 * doctorCacheRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore repository backing src/lib/doctorCache.js
 * with bounded queries and Zod validation on writes.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload, nonEmptyString } from './serverValidation.js';

export const doctorProfileUpsertSchema = z
  .object({
    updatedAt: z.string().optional(),
  })
  .passthrough();

export async function listUsersForDoctorDirectory() {
  if (!adminDb) return null;
  return adminDb.collection('users').get();
}

export async function listPrescriptionsForDoctorCache(limitCount = 500) {
  if (!adminDb) return null;
  return adminDb.collection('prescriptions').limit(limitCount).get();
}

export async function listActiveProductsBySupplier(supplierId, { arrayField = false, limitCount = 100 } = {}) {
  if (!adminDb || !supplierId) return { docs: [] };
  const ref = arrayField
    ? adminDb.collection('products').where('supplierIds', 'array-contains', supplierId)
    : adminDb.collection('products').where('supplierId', '==', supplierId);
  return ref
    .where('status', 'in', ['active', 'published'])
    .limit(limitCount)
    .get()
    .catch(() => ({ docs: [] }));
}

export async function listProductsBySupplierId(supplierId, limitCount = 100) {
  if (!adminDb || !supplierId) return { docs: [], forEach: () => {} };
  return adminDb
    .collection('products')
    .where('supplierId', '==', supplierId)
    .limit(limitCount)
    .get();
}

export async function listProtocolsForDoctorCache(limitCount = 30) {
  if (!adminDb) return { docs: [] };
  const snap = await adminDb
    .collection('protocols')
    .where('status', 'in', ['active', 'published'])
    .limit(limitCount)
    .get();
  if (!snap.docs || snap.docs.length < 6) {
    return adminDb.collection('protocols').limit(limitCount).get();
  }
  return snap;
}

export async function listLabResultsForDoctorCache(limitCount = 150) {
  if (!adminDb) return { docs: [], forEach: () => {} };
  return adminDb.collection('lab_results').limit(limitCount).get();
}

export async function upsertDoctorProfile(docId, payload) {
  if (!adminDb) return;
  parseRepoPayload(z.object({ docId: nonEmptyString(200) }), { docId }, 'doctor.upsert.id');
  const validated = parseRepoPayload(doctorProfileUpsertSchema, payload, 'doctor.upsert.payload');
  await adminDb.collection('users').doc(docId).set(validated, { merge: true });
  try {
    await adminDb.collection('doctors').doc(docId).set(validated, { merge: true });
  } catch {
    // Non-critical if doctors collection doc doesn't exist
  }
}
