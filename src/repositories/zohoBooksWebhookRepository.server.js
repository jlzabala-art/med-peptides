/**
 * zohoBooksWebhookRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore repository backing /api/webhooks/zoho-books-bills
 * with Zod validation.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload, nonEmptyString } from './serverValidation.js';

export const zohoBillUpsertSchema = z
  .object({
    id: nonEmptyString(120),
    billId: nonEmptyString(120),
    status: nonEmptyString(60),
    total: z.number().finite(),
    balance: z.number().finite(),
  })
  .passthrough();

export async function findWholesalerIdByZohoVendorId(vendorId) {
  if (!adminDb || !vendorId) return null;
  const snapAED = await adminDb
    .collection('wholesellers')
    .where('zohoBooksVendorId', '==', vendorId)
    .limit(1)
    .get();
  if (!snapAED.empty) return snapAED.docs[0].id;

  const snapEUR = await adminDb
    .collection('wholesellers')
    .where('zohoBooksVendorIdEUR', '==', vendorId)
    .limit(1)
    .get();
  return snapEUR.empty ? null : snapEUR.docs[0].id;
}

export async function upsertWholesalerBill(wholesalerId, billId, payload) {
  if (!adminDb || !wholesalerId || !billId) return;
  const validated = parseRepoPayload(zohoBillUpsertSchema, payload, 'zohoBooksWebhook.upsertBill');
  return adminDb
    .collection('payables_statements')
    .doc(wholesalerId)
    .collection('bills')
    .doc(billId)
    .set(validated, { merge: true });
}

export async function listWholesalerBillDocs(wholesalerId) {
  if (!adminDb || !wholesalerId) return [];
  const snap = await adminDb
    .collection('payables_statements')
    .doc(wholesalerId)
    .collection('bills')
    .get();
  return snap.docs.map((d) => d.data());
}

export async function updatePayableStatementSummary(wholesalerId, summary) {
  if (!adminDb || !wholesalerId) return;
  return adminDb
    .collection('payables_statements')
    .doc(wholesalerId)
    .set(summary, { merge: true });
}
