/**
 * regularizeCustomersRepository.server.js
 * Server-side Firestore collection accessors for `/api/admin/regularize-customers`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const regularizeCustomersRepo = {
  isReady: () => Boolean(adminDb),
  batch: () => adminDb.batch(),
  patients: () => adminDb.collection('patients'),
  customers: () => adminDb.collection('customers'),
  clinics: () => adminDb.collection('clinics'),
  wholesellers: () => adminDb.collection('wholesellers'),
  users: () => adminDb.collection('users'),
};
