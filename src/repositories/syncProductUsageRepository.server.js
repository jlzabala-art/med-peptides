/**
 * syncProductUsageRepository.server.js
 * Server-side Firestore collection accessors for `/api/admin/sync-product-usage`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const syncProductUsageRepo = {
  isReady: () => Boolean(adminDb),
  batch: () => adminDb.batch(),
  products: () => adminDb.collection('products'),
  protocols: () => adminDb.collection('protocols'),
  prescriptions: () => adminDb.collection('prescriptions'),
  orders: () => adminDb.collection('orders'),
  productUsage: () => adminDb.collection('product_usage'),
};
