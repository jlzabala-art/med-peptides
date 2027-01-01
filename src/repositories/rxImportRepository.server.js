/**
 * rxImportRepository.server.js
 * Server-side Firestore collection accessors for `/api/prescriptions/import`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const rxImportRepo = {
  isReady: () => Boolean(adminDb),
  batch: () => adminDb.batch(),
  users: () => adminDb.collection('users'),
  patients: () => adminDb.collection('patients'),
  prescriptions: () => adminDb.collection('prescriptions'),
};
