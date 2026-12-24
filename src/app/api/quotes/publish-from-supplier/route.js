import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { publishClientQuoteFromSupplierServer } from '@/repositories/quotationRepository.server';

const PublishFromSupplierSchema = z.object({
  sqId: z.string().trim().min(2).max(120),
  sourceQuoteId: z.string().trim().min(2).max(120),
  clientSlug: z.string().trim().min(1).max(80).optional().default('magenta'),
  discountPct: z.number().finite().min(0).max(90).optional().default(25),
  commissionPct: z.number().finite().min(0).max(100).optional().default(6),
  notes: z.string().trim().max(1000).optional().default(''),
});

export const POST = withApiHandler(
  async ({ body, db }) => {
    const result = await publishClientQuoteFromSupplierServer(body, { db });
    if (result?.error) {
      return { status: result.status || 400, data: { error: result.error } };
    }
    return result;
  },
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: PublishFromSupplierSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'quotes_publish_supplier' },
  }
);
