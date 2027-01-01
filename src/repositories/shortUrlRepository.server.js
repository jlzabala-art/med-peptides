/**
 * shortUrlRepository.server.js
 * Server-side Firestore collection accessors for `/api/short-url`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const shortUrlRepo = {
  isReady: () => Boolean(adminDb),
  shortLinks: () => adminDb.collection('datasheet_short_links'),
  sharedRecords: () => adminDb.collection('shared_records'),
  sharedCatalogLinks: () => adminDb.collection('shared_catalog_links'),
  users: () => adminDb.collection('users'),
  recipientPublicPages: () => adminDb.collection('recipient_public_pages'),
};
