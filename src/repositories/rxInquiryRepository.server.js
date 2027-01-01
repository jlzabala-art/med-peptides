/**
 * rxInquiryRepository.server.js
 * Server-side Firestore repository with Zod validation for `/api/prescriptions/[code]/inquiry`.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload } from './serverValidation';

export const RxInquiryTaskSchema = z
  .object({
    id: z.string().trim().min(1).max(200),
    actionLabel: z.string().max(120).optional(),
    actionUrl: z.string().max(500).optional(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .passthrough();

export const rxInquiryRepo = {
  isReady: () => Boolean(adminDb),
  prescriptions: () => adminDb.collection('prescriptions'),
  clinicalTasks: () => adminDb.collection('clinical_tasks'),
  inquiries: () => adminDb.collection('institutional_inquiries'),
  async saveClinicalTask(taskPayload) {
    const validated = parseRepoPayload(RxInquiryTaskSchema, taskPayload, 'rxInquiryRepo.saveClinicalTask');
    await adminDb.collection('clinical_tasks').doc(validated.id).set(validated);
    return validated;
  },
};
