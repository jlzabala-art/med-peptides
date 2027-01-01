/**
 * labelsKpisRepository.server.js
 * Server-side Firestore collection accessors for `/api/labels/kpis`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const labelsKpisRepo = {
  isReady: () => Boolean(adminDb),
  prescriptions: () => adminDb.collection('prescriptions'),
  meta: () => adminDb.collection('_meta'),
};
