/**
 * rxInquiryRepository.server.js
 * Server-side Firestore collection accessors for `/api/prescriptions/[code]/inquiry`.
 */
import { adminDb } from '@/lib/firebaseAdmin';

export const rxInquiryRepo = {
  isReady: () => Boolean(adminDb),
  prescriptions: () => adminDb.collection('prescriptions'),
  clinicalTasks: () => adminDb.collection('clinical_tasks'),
  inquiries: () => adminDb.collection('institutional_inquiries'),
};
