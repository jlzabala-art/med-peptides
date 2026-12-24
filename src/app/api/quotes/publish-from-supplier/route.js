import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';

const PublishFromSupplierSchema = z.object({
  sqId: z.string().trim().min(2).max(120),
  sourceQuoteId: z.string().trim().min(2).max(120),
  clientSlug: z.string().trim().min(1).max(80).optional().default('magenta'),
  discountPct: z.number().finite().min(0).max(90).optional().default(25),
  commissionPct: z.number().finite().min(0).max(100).optional().default(6),
  notes: z.string().trim().max(1000).optional().default(''),
});

/**
 * Step 2 of sourcing cycle (Admin only):
 * Takes a supplier quotation (`supplier_quotations/{sqId}`), applies supplier discount
 * and agency commission server-side, and publishes a sanitized client quotation into
 * `quotations/{clientQuoteId}` (keeping audit breakdown isolated under `internalAudit`).
 */
export const POST = withApiHandler(
  async ({ body, db }) => {
    const { sqId, sourceQuoteId, clientSlug, discountPct, commissionPct, notes } = body;

    const sqRef = db.collection('supplier_quotations').doc(sqId);
    const sqSnap = await sqRef.get();
    if (!sqSnap.exists) {
      return { status: 404, data: { error: `Supplier quotation "${sqId}" not found` } };
    }

    const sq = sqSnap.data() || {};
    const rawItems = Array.isArray(sq.items) ? sq.items : [];
    if (rawItems.length === 0) {
      return { status: 400, data: { error: 'Supplier quotation has no line items' } };
    }

    const hasPrices = rawItems.some((it) => Number(it.unitPriceUsd || it.pricePerGram || 0) > 0);
    if (!hasPrices) {
      return {
        status: 400,
        data: { error: 'Supplier quotation has no unit prices yet. Enter supplier prices before publishing.' },
      };
    }

    const discountFactor = 1 - discountPct / 100;
    const commissionFactor = 1 + commissionPct / 100;

    let listTotalUSD = 0;
    let supplierNetTotalUSD = 0;
    let grandTotalUSD = 0;
    let totalQuantityGrams = 0;

    const publicItems = rawItems.map((it, idx) => {
      const qty = Number(it.quantityGrams || it.quantity || 0);
      const listUnit = Number(it.unitPriceUsd || it.pricePerGram || 0);
      const netUnit = Number((listUnit * discountFactor).toFixed(4));
      const clientUnit = Number((netUnit * commissionFactor).toFixed(4));
      const lineTotal = Number((clientUnit * qty).toFixed(2));

      listTotalUSD += listUnit * qty;
      supplierNetTotalUSD += netUnit * qty;
      grandTotalUSD += lineTotal;
      totalQuantityGrams += qty;

      return {
        itemNumber: idx + 1,
        apiName: it.name || it.apiName || `Item ${idx + 1}`,
        casNumber: it.casNumber || 'Available on CoA',
        quantityGrams: qty,
        unitPriceUSD: clientUnit,
        lineTotalUSD: lineTotal,
      };
    });

    listTotalUSD = Number(listTotalUSD.toFixed(2));
    supplierNetTotalUSD = Number(supplierNetTotalUSD.toFixed(2));
    grandTotalUSD = Number(grandTotalUSD.toFixed(2));
    totalQuantityGrams = Number(totalQuantityGrams.toFixed(2));
    const commissionTotalUSD = Number((grandTotalUSD - supplierNetTotalUSD).toFixed(2));

    const now = new Date().toISOString();
    const dateStamp = now.slice(0, 10).replace(/-/g, '');
    const clientQuoteId = `QT-${clientSlug.slice(0, 3).toUpperCase()}-${dateStamp}`;

    // Public-safe quotation payload (zero discountPct/commissionPct in items or root summary)
    await db
      .collection('quotations')
      .doc(clientQuoteId)
      .set(
        {
          id: clientQuoteId,
          quotationNumber: clientQuoteId,
          sourceQuoteId,
          supplierQuotationId: sqId,
          clientSlug,
          supplierName: sq.supplierName || 'Lotusland Limited',
          currency: sq.currency || 'USD',
          status: 'published',
          totalQuantityGrams,
          grandTotalUSD,
          items: publicItems,
          notes: notes || '',
          // Strictly isolated internal audit object (admin-only reads)
          internalAudit: {
            listTotalUSD,
            discountPct,
            supplierNetTotalUSD,
            commissionPct,
            commissionTotalUSD,
            computedAt: now,
          },
          publishedAt: now,
          updatedAt: now,
        },
        { merge: true }
      );

    await sqRef.set(
      {
        status: 'published',
        publishedQuoteId: clientQuoteId,
        updatedAt: now,
      },
      { merge: true }
    );

    return {
      clientQuoteId,
      sqId,
      status: 'published',
      totalQuantityGrams,
      grandTotalUSD,
      itemCount: publicItems.length,
    };
  },
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: PublishFromSupplierSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'quotes_publish_supplier' },
  }
);
