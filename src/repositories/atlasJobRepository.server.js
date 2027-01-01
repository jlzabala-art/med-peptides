/**
 * atlasJobRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-side Firestore repository backing src/lib/ai/atlasJobRunner.js.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';
import { parseRepoPayload, nonEmptyString } from './serverValidation.js';

export const jobNotificationSchema = z
  .object({
    message: nonEmptyString(1500),
    type: nonEmptyString(64),
    link: z.string().max(500).optional(),
  })
  .passthrough();

export async function updateAiJobDoc(jobId, patch) {
  if (!adminDb || !jobId) return;
  return adminDb
    .collection('ai_jobs')
    .doc(jobId)
    .set({ ...patch, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
}

export async function addAdminJobNotification(message, link = '/admin') {
  if (!adminDb) return;
  const validated = parseRepoPayload(
    jobNotificationSchema,
    { message, type: 'ai_job', link },
    'atlasJob.notifyAdmins'
  );
  return adminDb.collection('notifications').add({
    ...validated,
    targetRoles: ['admin'],
    userId: null,
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });
}

export async function sampleCollectionDocs(collectionName, limitCount = 50) {
  if (!adminDb || !collectionName) return { docs: [] };
  return adminDb
    .collection(collectionName)
    .limit(limitCount)
    .get()
    .catch(() => ({ docs: [] }));
}
