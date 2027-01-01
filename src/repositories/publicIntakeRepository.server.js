/**
 * publicIntakeRepository.server.js
 * Server-side Firestore repository with Zod validation for `/api/prescriptions/public-intake`.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload } from './serverValidation';

export const PublicIntakeSchema = z
  .object({
    status: z.string().min(1).max(64).optional(),
    source: z.string().max(120).optional(),
    patientId: z.string().max(200).nullable().optional(),
  })
  .passthrough();

export const publicIntakeRepo = {
  isReady: () => Boolean(adminDb),
  rawDb: () => adminDb,
  prescriptions: () => adminDb.collection('prescriptions'),
  patients: () => adminDb.collection('patients'),
  async createIntakePrescription(payload) {
    const validated = parseRepoPayload(PublicIntakeSchema, payload, 'publicIntakeRepo.createIntakePrescription');
    return adminDb.collection('prescriptions').add(validated);
  },
};
