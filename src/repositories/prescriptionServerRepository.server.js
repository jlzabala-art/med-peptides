/**
 * prescriptionServerRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore repository for prescription lookups and mutations
 * with Zod payload validation.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { FieldPath } from 'firebase-admin/firestore';
import {
  parseRepoPayload,
  nonEmptyString,
  optionalNullableString,
} from './serverValidation.js';

export const prescriptionCodeLookupSchema = z.object({
  code: nonEmptyString(160),
});

export const treatingDoctorUpdateSchema = z
  .object({
    name: nonEmptyString(200),
    specialty: optionalNullableString(200),
    license: optionalNullableString(120),
    clinic: optionalNullableString(200),
    address: optionalNullableString(400),
    phone: optionalNullableString(80),
    updatedAt: z.string().optional(),
    role: z.string().optional(),
  })
  .passthrough();

export const prescriptionStatusUpdateSchema = z
  .object({
    status: nonEmptyString(60),
    state: nonEmptyString(60),
    updatedAt: z.string().optional(),
  })
  .passthrough();

export async function getPrescriptionDocById(docId) {
  if (!adminDb || !docId) return null;
  return adminDb.collection('prescriptions').doc(String(docId)).get().catch(() => null);
}

export async function findPrescriptionByFieldIn(field, values, limitCount = 1) {
  if (!adminDb || !field || !Array.isArray(values) || values.length === 0) return null;
  const snap = await adminDb
    .collection('prescriptions')
    .where(field, 'in', values.slice(0, 10))
    .limit(limitCount)
    .get()
    .catch(() => null);
  return snap && !snap.empty ? snap.docs[0] : null;
}

export async function findPrescriptionByArrayContainsAny(field, values, limitCount = 1) {
  if (!adminDb || !field || !Array.isArray(values) || values.length === 0) return null;
  const snap = await adminDb
    .collection('prescriptions')
    .where(field, 'array-contains-any', values.slice(0, 10))
    .limit(limitCount)
    .get()
    .catch(() => null);
  return snap && !snap.empty ? snap.docs[0] : null;
}

export async function findPrescriptionByIdPrefix(prefix, limitCount = 1) {
  if (!adminDb || !prefix) return null;
  const snap = await adminDb
    .collection('prescriptions')
    .where(FieldPath.documentId(), '>=', prefix)
    .where(FieldPath.documentId(), '<=', `${prefix}\uf8ff`)
    .limit(limitCount)
    .get()
    .catch(() => null);
  return snap && !snap.empty ? snap.docs[0] : null;
}

export async function findPrescriptionByFieldEquals(field, value, limitCount = 1) {
  if (!adminDb || !field || value === undefined || value === null) return null;
  const snap = await adminDb
    .collection('prescriptions')
    .where(field, '==', value)
    .limit(limitCount)
    .get()
    .catch(() => null);
  return snap && !snap.empty ? snap.docs[0] : null;
}

export async function listPrescriptionsByFieldEquals(field, value, limitCount = 10) {
  if (!adminDb || !field || value === undefined || value === null) return null;
  return adminDb
    .collection('prescriptions')
    .where(field, '==', value)
    .limit(limitCount)
    .get()
    .catch(() => null);
}

export async function updatePrescriptionDoc(docRef, payload, context = 'prescription') {
  if (!docRef) throw new Error('[prescriptionServerRepository] Missing docRef');
  if (context === 'status') {
    parseRepoPayload(prescriptionStatusUpdateSchema, payload, 'prescription.updateStatus');
  } else if (context === 'treatingDoctor' && payload?.treatingDoctor) {
    parseRepoPayload(
      treatingDoctorUpdateSchema,
      payload.treatingDoctor,
      'prescription.updateTreatingDoctor'
    );
  }
  return docRef.update(payload);
}
