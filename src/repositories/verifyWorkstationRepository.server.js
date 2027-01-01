/**
 * verifyWorkstationRepository.server.js
 * Server-side Firestore collection accessors for `/api/doctor/verify-workstation`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const verifyWorkstationRepo = {
  isReady: () => Boolean(adminDb),
  workstations: () => adminDb.collection('doctor_workstations'),
  magicTokens: () => adminDb.collection('doctor_magic_tokens'),
  users: () => adminDb.collection('users'),
  notifications: () => adminDb.collection('notifications'),
  doctorClaims: () => adminDb.collection('doctor_claims'),
};
