import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { getQuoteApprovalServer, approveQuoteServer } from '@/repositories/quotationRepository.server';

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
    const approval = await getQuoteApprovalServer(quoteId, { db });
    return { approval };
  },
  {
    auth: 'public',
    requireDb: true,
    rateLimit: { limit: 60, windowMs: 60_000, keyPrefix: 'quotes_approve_get' },
  }
);

export const POST = withApiHandler(
  async ({ body, db }) => approveQuoteServer(body, { db }),
  {
    auth: 'public',
    requireDb: true,
    bodySchema: ApproveQuoteSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 15, windowMs: 60_000, keyPrefix: 'quotes_approve_post' },
  }
);
