import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';

const ApproveQuoteSchema = z.object({
  quoteId: z.string().trim().min(2).max(120),
  clientSlug: z.string().trim().min(1).max(60).optional().default('magenta'),
  approvedByName: z.string().trim().min(2, 'Full name is required').max(120),
  approvedByEmail: z.string().trim().email('Valid email is required').max(160),
  poNumber: z.string().trim().max(80).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  grandTotalUSD: z.number().finite().nonnegative().optional(),
});

export const GET = withApiHandler(
  async ({ req, db }) => {
    const url = new URL(req.url);
    const quoteId = (url.searchParams.get('quoteId') || '').trim();
    if (!quoteId) {
      return { status: 400, data: { error: 'quoteId is required' } };
    }

    const snap = await db.collection('quotation_approvals').doc(quoteId).get();
    if (!snap.exists) {
      return { approval: null };
    }
    const d = snap.data() || {};
    return {
      approval: {
        quoteId: d.quoteId,
        approvedByName: d.approvedByName,
        approvedByEmail: d.approvedByEmail,
        approvedAt: d.approvedAt,
        poNumber: d.poNumber || '',
        status: d.status || 'approved',
      },
    };
  },
  {
    auth: 'public',
    requireDb: true,
    rateLimit: { limit: 60, windowMs: 60_000, keyPrefix: 'quotes_approve_get' },
  }
);

export const POST = withApiHandler(
  async ({ body, db }) => {
    const {
      quoteId,
      clientSlug,
      approvedByName,
      approvedByEmail,
      poNumber,
      notes,
      grandTotalUSD,
    } = body;

    const now = new Date().toISOString();
    const approvalRef = db.collection('quotation_approvals').doc(quoteId);
    const existing = await approvalRef.get();

    if (existing.exists) {
      const d = existing.data() || {};
      return {
        alreadyApproved: true,
        approval: {
          quoteId: d.quoteId,
          approvedByName: d.approvedByName,
          approvedByEmail: d.approvedByEmail,
          approvedAt: d.approvedAt,
          poNumber: d.poNumber || '',
          status: 'approved',
        },
      };
    }

    const record = {
      id: quoteId,
      quoteId,
      clientSlug,
      status: 'approved',
      approvedByName,
      approvedByEmail,
      poNumber,
      notes,
      grandTotalUSD: typeof grandTotalUSD === 'number' ? grandTotalUSD : null,
      approvedAt: now,
      updatedAt: now,
    };

    await approvalRef.set(record);

    // Dynamically find matching agency_rfqs record without hardcoded ID maps
    let linkedRfqRef = null;
    const byQuoteNum = await db
      .collection('agency_rfqs')
      .where('quotationNumber', '==', quoteId)
      .limit(1)
      .get();
    if (!byQuoteNum.empty) {
      linkedRfqRef = byQuoteNum.docs[0].ref;
    } else {
      const byQuoteId = await db
        .collection('agency_rfqs')
        .where('quoteId', '==', quoteId)
        .limit(1)
        .get();
      if (!byQuoteId.empty) {
        linkedRfqRef = byQuoteId.docs[0].ref;
      } else {
        const directSnap = await db.collection('agency_rfqs').doc(quoteId).get();
        if (directSnap.exists) linkedRfqRef = directSnap.ref;
      }
    }

    if (linkedRfqRef) {
      await linkedRfqRef.set(
        {
          status: 'approved',
          approvedAt: now,
          approvedByName,
          approvedByEmail,
          poNumber: poNumber || null,
          approvalNotes: notes || null,
          updatedAt: now,
        },
        { merge: true }
      );
    }

    return {
      alreadyApproved: false,
      approval: {
        quoteId,
        approvedByName,
        approvedByEmail,
        approvedAt: now,
        poNumber,
        status: 'approved',
      },
    };
  },
  {
    auth: 'public',
    requireDb: true,
    bodySchema: ApproveQuoteSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 15, windowMs: 60_000, keyPrefix: 'quotes_approve_post' },
  }
);
