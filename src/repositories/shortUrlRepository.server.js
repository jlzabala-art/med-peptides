/**
 * shortUrlRepository.server.js
 * Server-side Firestore repository with Zod validation for `/api/short-url`.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload } from './serverValidation';

export const ShortLinkRecordSchema = z
  .object({
    code: z.string().trim().min(1).max(64).optional(),
    shortUrl: z.string().url().optional(),
    targetUrl: z.string().min(1).optional(),
    assetType: z.string().max(64).optional(),
    createdAt: z.string().optional(),
    updatedAt: z.string().optional(),
  })
  .passthrough();

export const shortUrlRepo = {
  isReady: () => Boolean(adminDb),
  shortLinks: () => adminDb.collection('datasheet_short_links'),
  sharedRecords: () => adminDb.collection('shared_records'),
  sharedCatalogLinks: () => adminDb.collection('shared_catalog_links'),
  users: () => adminDb.collection('users'),
  recipientPublicPages: () => adminDb.collection('recipient_public_pages'),
  async saveShortLink(code, payload) {
    const validated = parseRepoPayload(ShortLinkRecordSchema, payload, 'shortUrlRepo.saveShortLink');
    await adminDb.collection('datasheet_short_links').doc(code).set(validated);
    return validated;
  },
};
