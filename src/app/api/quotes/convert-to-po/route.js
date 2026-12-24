import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { convertApprovedQuoteToPoServer } from '@/repositories/quotationRepository.server';

const ConvertToPoSchema = z.object({
  quoteId: z.string().trim().min(2).max(120),
  sqId: z.string().trim().max(120).optional().default(''),
  supplierId: z.string().trim().max(120).optional().default('OLlBbQjgrj6tY7GmM2Jo'),
  supplierName: z.string().trim().min(2).max(160).optional().default('Lotusland Limited'),
  notes: z.string().trim().max(1000).optional().default(''),
  expectedDeliveryDate: z.string().trim().max(40).optional().default(''),
  items: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(160),
        quantityGrams: z.number().finite().positive(),
        unitPriceUsd: z.number().finite().nonnegative().optional(),
      })
    )
    .optional(),
});

export const POST = withApiHandler(
  async ({ body, db }) => {
    const result = await convertApprovedQuoteToPoServer(body, { db });
    if (result?.error) {
      return { status: result.status || 400, data: { error: result.error } };
    }
    return result;
  },
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: ConvertToPoSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'quotes_convert_po' },
  }
);
