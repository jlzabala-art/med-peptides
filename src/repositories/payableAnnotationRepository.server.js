/**
 * payableAnnotationRepository.server.js
 * Server-side Firestore repository with Zod validation for `/api/payables/[token]/bill-annotation`.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload, optionalNullableString } from './serverValidation';

export const BillAnnotationSchema = z
  .object({
    adminDescription: z.string().max(4000),
    adminDescriptionUpdatedAt: z.string().min(1),
    adminDescriptionUpdatedBy: z.string().min(1).max(320),
    associatedProducts: z.array(z.object({ id: z.string().optional(), name: z.string().optional() }).passthrough()),
    associatedSuppliers: z.array(z.object({ id: z.string().optional(), name: z.string().optional(), country: optionalNullableString(120) }).passthrough()),
    updatedAt: z.string().min(1),
  })
  .passthrough();

export const payableAnnotationRepo = {
  isReady: () => Boolean(adminDb),
  sharedStatements: () => adminDb.collection('shared_payable_statements'),
  statements: () => adminDb.collection('payables_statements'),
  async saveBillAnnotation({ wholesalerId, billId, payload }) {
    const validated = parseRepoPayload(BillAnnotationSchema, payload, 'payableAnnotationRepo.saveBillAnnotation');
    const billRef = adminDb.collection('payables_statements').doc(wholesalerId).collection('bills').doc(billId);
    await billRef.set(validated, { merge: true });
    return validated;
  },
};
