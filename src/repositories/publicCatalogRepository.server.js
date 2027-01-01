/**
 * publicCatalogRepository.server.js
 * Server-side Firestore collection accessors for `/api/catalog/public`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const publicCatalogRepo = {
  isReady: () => Boolean(adminDb),
  meta: () => adminDb.collection('_meta'),
  products: () => adminDb.collection('products'),
};
