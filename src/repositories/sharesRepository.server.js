/**
 * sharesRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore collection accessors for `/api/shares`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const sharesRepo = {
  isReady: () => Boolean(adminDb),
  sharedRecords: () => adminDb.collection('shared_records'),
  catalogLogs: () => adminDb.collection('catalog_generation_logs'),
  sharedCatalogLinks: () => adminDb.collection('shared_catalog_links'),
  users: () => adminDb.collection('users'),
};
