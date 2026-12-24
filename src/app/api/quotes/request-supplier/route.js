import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { createSupplierRfqServer } from '@/repositories/quotationRepository.server';

const ItemSchema = z.object({
  name: z.string().trim().min(1).max(160),
  quantityGrams: z.number().finite().positive(),
  casNumber: z.string().trim().max(60).optional().default(''),
});

const RequestSupplierQuoteSchema = z.object({
  sourceQuoteId: z.string().trim().min(2).max(120),
  supplierId: z.string().trim().min(2).max(120).default('OLlBbQjgrj6tY7GmM2Jo'),
  supplierName: z.string().trim().min(2).max(160).default('Lotusland Limited'),
  supplierSlug: z.string().trim().min(2).max(80).default('lotusland'),
  notes: z.string().trim().max(1000).optional().default(''),
  items: z.array(ItemSchema).min(1).max(100),
});

export const POST = withApiHandler(
  async ({ body, db }) => createSupplierRfqServer(body, { db }),
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: RequestSupplierQuoteSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'quotes_request_supplier' },
  }
);
