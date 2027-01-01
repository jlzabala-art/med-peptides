/**
 * generatePdfRepository.server.js
 * Server-side Firestore collection accessors for `/api/generate-pdf`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const generatePdfRepo = {
  isReady: () => Boolean(adminDb),
  collection: (name) => adminDb.collection(name),
  variantsGroup: () => adminDb.collectionGroup('variants'),
  quotations: () => adminDb.collection('quotations'),
  products: () => adminDb.collection('products'),
  pubmedCache: () => adminDb.collection('pubmed_cache'),
  protocols: () => adminDb.collection('protocols'),
  catalogLogs: () => adminDb.collection('catalog_generation_logs'),
};
