/**
 * prescriptionRefillRepository.server.js
 * Server-side Firestore collection accessors for `/api/prescriptions/refill`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const prescriptionRefillRepo = {
  isReady: () => Boolean(adminDb),
  prescriptions: () => adminDb.collection('prescriptions'),
  notifications: () => adminDb.collection('notifications'),
};
