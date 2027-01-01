/**
 * draftOrderRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore collection accessors for `/api/orders/create-draft`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const draftOrderRepo = {
  isReady: () => Boolean(adminDb),
  sharedCatalogLinks: () => adminDb.collection('shared_catalog_links'),
  orders: () => adminDb.collection('orders'),
  wholesalerReferrals: () => adminDb.collection('wholesaler_referrals'),
  users: () => adminDb.collection('users'),
  notifications: () => adminDb.collection('notifications'),
  catalogLogs: () => adminDb.collection('catalog_generation_logs'),
};
