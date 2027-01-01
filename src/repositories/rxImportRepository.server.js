/**
 * rxImportRepository.server.js
 * Server-side Firestore repository with Zod validation for `/api/prescriptions/import`.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload } from './serverValidation';

export const PrescriptionImportSchema = z
  .object({
    status: z.string().min(1).max(64).optional(),
    source: z.string().max(120).optional(),
    items: z.array(z.any()).optional(),
  })
  .passthrough();

export const rxImportRepo = {
  isReady: () => Boolean(adminDb),
  batch: () => adminDb.batch(),
  users: () => adminDb.collection('users'),
  patients: () => adminDb.collection('patients'),
  prescriptions: () => adminDb.collection('prescriptions'),
  validateImportPayload(payload) {
    return parseRepoPayload(PrescriptionImportSchema, payload, 'rxImportRepo.validateImportPayload');
  },
};
