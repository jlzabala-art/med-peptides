import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { submitSupplierRfqResponseServer } from '@/repositories/supplierRepository.server';

const LinePriceSchema = z.object({
  lineNumber: z.number().int().positive(),
  unitPriceUsd: z.number().finite().positive(),
});

const RfqResponseSchema = z.object({
  sqId: z.string().trim().min(2).max(120),
  shareToken: z.string().trim().max(256).optional().default(''),
  items: z.array(LinePriceSchema).min(1).max(100),
  notes: z.string().trim().max(1000).optional().default(''),
  documentUrl: z.string().trim().url().max(1000).optional().or(z.literal('')).default(''),
  documentTitle: z.string().trim().max(160).optional().default(''),
});

export const POST = withApiHandler(
  async ({ params, body, db }) => {
    const slug = String(params?.slug || '').trim();
    if (!slug) {
      return { status: 400, data: { error: 'Invalid supplier portal slug' } };
    }
    const isAdmin = await isAdminServerSession();
    const result = await submitSupplierRfqResponseServer(slug, body, { isAdmin, db });
    if (result?.error) {
      return { status: result.status || 400, data: { error: result.error } };
    }
    return result;
  },
  {
    auth: 'public',
    requireDb: true,
    bodySchema: RfqResponseSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'supplier_rfq_response' },
  }
);
