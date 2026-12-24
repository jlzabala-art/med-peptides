import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';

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
  async ({ body, db }) => {
    const {
      sourceQuoteId,
      supplierId,
      supplierName,
      supplierSlug,
      notes,
      items,
    } = body;

    const now = new Date().toISOString();
    const dateStamp = now.slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const sqId = `SQ-${supplierSlug.toUpperCase()}-${dateStamp}-${suffix}`;

    const totalQuantityGrams = Number(
      items.reduce((acc, it) => acc + Number(it.quantityGrams || 0), 0).toFixed(2)
    );

    // STRICT CONFIDENTIALITY: never store client name, target sale price, or commission
    // in the supplier-facing line items.
    const cleanItems = items.map((it, idx) => ({
      lineNumber: idx + 1,
      name: it.name,
      quantityGrams: it.quantityGrams,
      units: 'g',
      casNumber: it.casNumber || null,
      unitPriceUsd: null,
      totalUsd: null,
    }));

    await db.collection('supplier_quotations').doc(sqId).set({
      id: sqId,
      quotationNumber: sqId,
      title: `${supplierName} RFQ (${dateStamp})`,
      sourceQuoteId, // internal cross-reference only
      supplierId,
      supplierName,
      supplierSlug,
      currency: 'USD',
      status: 'awaiting',
      totalQuantityGrams,
      items: cleanItems,
      notes: notes || '',
      createdAt: now,
      updatedAt: now,
    });

    const supplierPortalUrl = `/b2b/supplier/${encodeURIComponent(supplierSlug)}?rfq=${encodeURIComponent(sqId)}`;

    return {
      sqId,
      supplierPortalUrl,
      status: 'awaiting',
      totalQuantityGrams,
      itemCount: cleanItems.length,
    };
  },
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: RequestSupplierQuoteSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'quotes_request_supplier' },
  }
);
