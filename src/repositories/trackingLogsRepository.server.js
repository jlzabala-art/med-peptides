/**
 * trackingLogsRepository.server.js
 * Server-side Firestore collection accessors for `/api/catalog/tracking-logs`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const trackingLogsRepo = {
  isReady: () => Boolean(adminDb),
  catalogLogs: () => adminDb.collection('catalog_generation_logs'),
  sharedCatalogLinks: () => adminDb.collection('shared_catalog_links'),
  wholesalerReferrals: () => adminDb.collection('wholesaler_referrals'),
};
