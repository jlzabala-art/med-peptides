/**
 * catalogSummaryRepository.server.js
 * Server-side Firestore collection accessors for `/api/catalog/summary`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const catalogSummaryRepo = {
  isReady: () => Boolean(adminDb),
  meta: () => adminDb.collection('_meta'),
  products: () => adminDb.collection('products'),
};
