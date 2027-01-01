/**
 * catalogClientsRepository.server.js
 * Server-side Firestore collection accessors for `/api/catalog/clients`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const catalogClientsRepo = {
  isReady: () => Boolean(adminDb),
  wholesellers: () => adminDb.collection('wholesellers'),
  customers: () => adminDb.collection('customers'),
  clinics: () => adminDb.collection('clinics'),
  users: () => adminDb.collection('users'),
  patients: () => adminDb.collection('patients'),
};
