import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';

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

/**
 * Step 3 of sourcing cycle (Admin only):
 * Converts an approved client quotation (`quotation_approvals/{quoteId}` with status `approved`)
 * into a formal supplier Purchase Order in `purchaseOrders/{poId}`.
 */
export const POST = withApiHandler(
  async ({ body, db }) => {
    const {
      quoteId,
      sqId,
      supplierId,
      supplierName,
      notes,
      expectedDeliveryDate,
      items,
    } = body;

    const approvalRef = db.collection('quotation_approvals').doc(quoteId);
    const approvalSnap = await approvalRef.get();
    if (!approvalSnap.exists) {
      return {
        status: 400,
        data: { error: `Quotation "${quoteId}" has not been approved yet.` },
      };
    }

    const approval = approvalSnap.data() || {};
    if (approval.status !== 'approved') {
      return {
        status: 400,
        data: { error: `Quotation "${quoteId}" is not in approved status.` },
      };
    }

    if (approval.poId) {
      return {
        alreadyConverted: true,
        poId: approval.poId,
        poNumber: approval.poNumber || approval.poId,
        status: 'open',
      };
    }

    let lineItems = Array.isArray(items) && items.length > 0 ? items : [];
    let resolvedSqId = sqId || '';

    if (resolvedSqId) {
      const sqSnap = await db.collection('supplier_quotations').doc(resolvedSqId).get();
      if (sqSnap.exists && lineItems.length === 0) {
        const sq = sqSnap.data() || {};
        lineItems = (sq.items || []).map((it) => ({
          name: it.name || it.apiName || 'API Item',
          quantityGrams: Number(it.quantityGrams || it.quantity || 0),
          unitPriceUsd: Number(it.unitPriceUsd || it.pricePerGram || 0),
        }));
      }
    }

    const now = new Date().toISOString();
    const dateStamp = now.slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const poNumber = `PO-${dateStamp}-${suffix}`;
    const poId = poNumber;

    const totalAmount = Number(
      lineItems
        .reduce((acc, it) => acc + Number(it.quantityGrams || 0) * Number(it.unitPriceUsd || 0), 0)
        .toFixed(2)
    );

    await db.collection('purchaseOrders').doc(poId).set({
      id: poId,
      poNumber,
      status: 'open',
      supplierId,
      supplierName,
      sourceQuoteId: quoteId,
      supplierQuotationId: resolvedSqId || null,
      clientPoReference: approval.poNumber || null,
      currency: 'USD',
      items: lineItems.map((it, idx) => ({
        lineNumber: idx + 1,
        productName: it.name,
        quantity: it.quantityGrams,
        unit: 'g',
        unitPrice: Number(it.unitPriceUsd || 0),
      })),
      totalAmount,
      expectedDeliveryDate: expectedDeliveryDate || null,
      notes: notes || '',
      createdAt: now,
      updatedAt: now,
    });

    await approvalRef.set(
      {
        poId,
        poNumber: approval.poNumber || poNumber,
        supplierPoNumber: poNumber,
        poCreatedAt: now,
        updatedAt: now,
      },
      { merge: true }
    );

    return {
      alreadyConverted: false,
      poId,
      poNumber,
      status: 'open',
      totalAmount,
      itemCount: lineItems.length,
    };
  },
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: ConvertToPoSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'quotes_convert_po' },
  }
);
