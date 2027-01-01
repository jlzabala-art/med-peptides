/**
 * draftOrderRepository.server.js
 * Server-side Firestore repository with Zod validation for `/api/orders/create-draft`.
 */
import { z } from 'zod';
import { adminDb } from '@/lib/firebaseAdmin';
import { parseRepoPayload, optionalNullableString } from './serverValidation';

export const DraftOrderWriteSchema = z
  .object({
    customerEmail: optionalNullableString(320),
    collection: z.string().min(1).max(120),
    accountManagerName: z.string().max(240).optional(),
    accountManagerEmail: optionalNullableString(320),
    accountManagerId: optionalNullableString(128),
    requiresAcknowledgment: z.boolean(),
    acknowledged: z.boolean(),
    isRead: z.boolean(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .passthrough();

export const draftOrderRepo = {
  isReady: () => Boolean(adminDb),
  sharedCatalogLinks: () => adminDb.collection('shared_catalog_links'),
  orders: () => adminDb.collection('orders'),
  wholesalerReferrals: () => adminDb.collection('wholesaler_referrals'),
  users: () => adminDb.collection('users'),
  notifications: () => adminDb.collection('notifications'),
  catalogLogs: () => adminDb.collection('catalog_generation_logs'),
  async createDraftOrder(orderDocData) {
    const validated = parseRepoPayload(DraftOrderWriteSchema, orderDocData, 'draftOrderRepo.createDraftOrder');
    return adminDb.collection('orders').add(validated);
  },
};
