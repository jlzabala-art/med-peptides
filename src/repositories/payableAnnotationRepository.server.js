/**
 * payableAnnotationRepository.server.js
 * Server-side Firestore collection accessors for `/api/payables/[token]/bill-annotation`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const payableAnnotationRepo = {
  isReady: () => Boolean(adminDb),
  sharedStatements: () => adminDb.collection('shared_payable_statements'),
  statements: () => adminDb.collection('payables_statements'),
};
