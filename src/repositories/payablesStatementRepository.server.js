/**
 * payablesStatementRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore repository for /api/payables/[token] with Zod validation.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload, nonEmptyString } from './serverValidation.js';

export const statementAccessAuditSchema = z
  .object({
    lastAccessedAt: nonEmptyString(64),
    accessCount: z.number().int().nonnegative(),
    lastAccessEmail: nonEmptyString(256),
    lastAccessKind: z.string().max(64).optional(),
  })
  .passthrough();

export function getPayableStatementRef(wholesalerId) {
  if (!adminDb || !wholesalerId) return null;
  return adminDb.collection('payables_statements').doc(String(wholesalerId));
}

export async function findSharedStatementByTokenOrId(token) {
  if (!adminDb || !token) return { docRef: null, data: null, wholesalerId: null };
  const tokenQuery = await adminDb
    .collection('shared_payable_statements')
    .where('token', '==', token)
    .limit(1)
    .get();

  if (!tokenQuery.empty) {
    const doc = tokenQuery.docs[0];
    const data = doc.data();
    return { docRef: doc.ref, data, wholesalerId: data.wholesalerId || doc.id };
  }

  const directRef = adminDb.collection('shared_payable_statements').doc(token);
  const directDoc = await directRef.get();
  if (directDoc.exists) {
    const data = directDoc.data();
    return { docRef: directRef, data, wholesalerId: data.wholesalerId || directDoc.id };
  }

  return { docRef: null, data: null, wholesalerId: null };
}

export async function listPayableBills(wholesalerId, maxBills = 1000) {
  if (!adminDb || !wholesalerId) return [];
  const snap = await adminDb
    .collection('payables_statements')
    .doc(String(wholesalerId))
    .collection('bills')
    .orderBy('date', 'desc')
    .limit(maxBills)
    .get();
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function recordStatementAccessAudit(docRef, payload) {
  if (!docRef) return Promise.resolve();
  const validated = parseRepoPayload(statementAccessAuditSchema, payload, 'payables.accessAudit');
  return docRef.set(validated, { merge: true });
}
