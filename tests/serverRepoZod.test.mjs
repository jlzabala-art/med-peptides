import test from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'zod';
import { parseRepoPayload, safeParseRepoPayload } from '../src/repositories/serverValidation.js';

const BillAnnotationSchema = z
  .object({
    adminDescription: z.string().max(4000),
    adminDescriptionUpdatedAt: z.string().min(1),
    adminDescriptionUpdatedBy: z.string().min(1).max(320),
    associatedProducts: z.array(z.object({ id: z.string().optional(), name: z.string().optional() }).passthrough()),
    associatedSuppliers: z.array(z.object({ id: z.string().optional(), name: z.string().optional() }).passthrough()),
    updatedAt: z.string().min(1),
  })
  .passthrough();

const DraftOrderWriteSchema = z
  .object({
    collection: z.string().min(1).max(120),
    requiresAcknowledgment: z.boolean(),
    acknowledged: z.boolean(),
    isRead: z.boolean(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .passthrough();

test('parseRepoPayload accepts valid bill annotation and preserves extra fields', () => {
  const input = {
    adminDescription: 'Verified against Zoho Books',
    adminDescriptionUpdatedAt: '2027-01-01T12:00:00.000Z',
    adminDescriptionUpdatedBy: 'admin@atlashealth-services.com',
    associatedProducts: [{ id: 'p1', name: 'BPC-157' }],
    associatedSuppliers: [{ id: 's1', name: 'Lotusland' }],
    updatedAt: '2027-01-01T12:00:00.000Z',
    extraFlag: true,
  };
  const out = parseRepoPayload(BillAnnotationSchema, input, 'test.billAnnotation');
  assert.equal(out.adminDescription, 'Verified against Zoho Books');
  assert.equal(out.extraFlag, true);
});

test('parseRepoPayload throws 400 error on invalid draft order payload', () => {
  assert.throws(
    () =>
      parseRepoPayload(
        DraftOrderWriteSchema,
        { collection: '', requiresAcknowledgment: 'yes' },
        'test.draftOrder'
      ),
    (err) => err.status === 400 && /test\.draftOrder/.test(err.message)
  );
});

test('safeParseRepoPayload returns structured failure without throwing', () => {
  const res = safeParseRepoPayload(BillAnnotationSchema, { adminDescription: 123 });
  assert.equal(res.success, false);
  assert.ok(res.error.issues.length > 0);
});
