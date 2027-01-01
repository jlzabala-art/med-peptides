/**
 * rxContactRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore repository backing /api/prescriptions/[code]/contact
 * with Zod validation.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload, nonEmptyString } from './serverValidation.js';

export const contactAuditSchema = z
  .object({
    action: nonEmptyString(80),
    resourceType: nonEmptyString(80),
    resourceId: nonEmptyString(160),
    timestamp: nonEmptyString(64),
  })
  .passthrough();

export async function findAndUpdatePrescriptionContact(code, updates) {
  if (!adminDb || !code) return null;
  const rxDoc = await adminDb.collection('prescriptions').doc(code).get();
  if (rxDoc.exists) {
    await rxDoc.ref.set(updates, { merge: true });
    return rxDoc.data()?.patientId || null;
  }
  const qSnap = await adminDb
    .collection('prescriptions')
    .where('code', '==', code)
    .limit(1)
    .get();
  if (!qSnap.empty) {
    await qSnap.docs[0].ref.set(updates, { merge: true });
    return qSnap.docs[0].data()?.patientId || null;
  }
  return null;
}

export async function updatePatientMasterContact({ patientId, patientName, updates }) {
  if (!adminDb) return;
  if (patientId) {
    return adminDb.collection('patients').doc(patientId).set(updates, { merge: true });
  }
  if (patientName) {
    const pSnap = await adminDb
      .collection('patients')
      .where('name', '==', patientName)
      .limit(1)
      .get();
    if (!pSnap.empty) {
      return pSnap.docs[0].ref.set(updates, { merge: true });
    }
  }
}

export async function recordContactAuditLog(payload) {
  if (!adminDb) return;
  const validated = parseRepoPayload(contactAuditSchema, payload, 'rxContact.auditLog');
  return adminDb.collection('audit_logs').add(validated);
}
