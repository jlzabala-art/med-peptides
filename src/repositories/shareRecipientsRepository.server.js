/**
 * shareRecipientsRepository.server.js
 * Server-side Firestore collection accessors for `/api/shares/recipients`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const shareRecipientsRepo = {
  isReady: () => Boolean(adminDb),
  suppliers: () => adminDb.collection('suppliers'),
  users: () => adminDb.collection('users'),
  patients: () => adminDb.collection('patients'),
};
