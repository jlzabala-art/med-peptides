import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { isAdminServerSession } from '@/lib/serverAdminAuth';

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

/**
 * Allows an authorized supplier (via private `shareToken` matching `supplier_portals/{slug}.accessToken`)
 * or an Admin session to submit unit prices for an `awaiting` supplier RFQ (`supplier_quotations/{sqId}`),
 * transitioning it to `status: 'quoted'`. Optionally registers an attached PDF/COA URL into `uploaded_documents`.
 */
export const POST = withApiHandler(
  async ({ params, body, db }) => {
    const slug = String(params?.slug || '').trim();
    if (!slug) {
      return { status: 400, data: { error: 'Invalid supplier portal slug' } };
    }

    const { sqId, shareToken, items, notes, documentUrl, documentTitle } = body;

    const isAdmin = await isAdminServerSession();
    const portalSnap = await db.collection('supplier_portals').doc(slug).get();
    const expectedToken = portalSnap.exists ? String(portalSnap.data()?.accessToken || '') : '';
    const tokenOk = Boolean(shareToken && expectedToken && shareToken === expectedToken);

    if (!isAdmin && !tokenOk) {
      return { status: 403, data: { error: 'Invalid or missing supplier portal access token' } };
    }

    const sqRef = db.collection('supplier_quotations').doc(sqId);
    const sqSnap = await sqRef.get();
    if (!sqSnap.exists) {
      return { status: 404, data: { error: `Supplier RFQ "${sqId}" not found` } };
    }

    const sq = sqSnap.data() || {};
    if (sq.supplierSlug && sq.supplierSlug !== slug && !isAdmin) {
      return { status: 403, data: { error: 'RFQ does not belong to this supplier portal' } };
    }

    const priceByLine = new Map(items.map((it) => [it.lineNumber, Number(it.unitPriceUsd)]));
    let grandTotalUsd = 0;

    const updatedItems = (sq.items || []).map((it, idx) => {
      const lineNumber = Number(it.lineNumber || idx + 1);
      const nextUnit = priceByLine.has(lineNumber)
        ? priceByLine.get(lineNumber)
        : Number(it.unitPriceUsd || 0);
      const qty = Number(it.quantityGrams || it.quantity || 0);
      const lineTotal = nextUnit > 0 ? Number((nextUnit * qty).toFixed(2)) : null;
      if (lineTotal) grandTotalUsd += lineTotal;
      return {
        ...it,
        lineNumber,
        unitPriceUsd: nextUnit > 0 ? nextUnit : null,
        totalUsd: lineTotal,
      };
    });

    grandTotalUsd = Number(grandTotalUsd.toFixed(2));
    const now = new Date().toISOString();

    await sqRef.set(
      {
        items: updatedItems,
        grandTotalUsd,
        status: 'quoted',
        supplierNotes: notes || sq.supplierNotes || '',
        respondedAt: now,
        updatedAt: now,
      },
      { merge: true }
    );

    let registeredDocId = null;
    if (documentUrl) {
      const docRef = await db.collection('uploaded_documents').add({
        entityId: sqId,
        entityType: 'supplier_quotation',
        title: documentTitle || `Supplier Quote / CoA (${sqId})`,
        fileUrl: documentUrl,
        supplierSlug: slug,
        category: 'quotation',
        createdAt: now,
        updatedAt: now,
      });
      registeredDocId = docRef.id;
    }

    return {
      sqId,
      status: 'quoted',
      grandTotalUsd,
      itemCount: updatedItems.length,
      registeredDocId,
    };
  },
  {
    auth: 'public',
    requireDb: true,
    bodySchema: RfqResponseSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 20, windowMs: 60_000, keyPrefix: 'supplier_rfq_response' },
  }
);
