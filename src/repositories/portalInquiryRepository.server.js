/**
 * portalInquiryRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore collection accessors for `/api/portal/inquiry`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const portalInquiryRepo = {
  isReady: () => Boolean(adminDb),
  inquiries: () => adminDb.collection('institutional_inquiries'),
  subscribers: () => adminDb.collection('newsletter_subscribers'),
  shortLinks: () => adminDb.collection('datasheet_short_links'),
  sharedRecords: () => adminDb.collection('shared_records'),
  sharedCatalogLinks: () => adminDb.collection('shared_catalog_links'),
  users: () => adminDb.collection('users'),
  prescriptions: () => adminDb.collection('prescriptions'),
  patients: () => adminDb.collection('patients'),
};
