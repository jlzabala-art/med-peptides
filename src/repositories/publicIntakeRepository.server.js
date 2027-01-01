/**
 * publicIntakeRepository.server.js
 * Server-side Firestore collection accessors for `/api/prescriptions/public-intake`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const publicIntakeRepo = {
  isReady: () => Boolean(adminDb),
  rawDb: () => adminDb,
  prescriptions: () => adminDb.collection('prescriptions'),
  patients: () => adminDb.collection('patients'),
};
