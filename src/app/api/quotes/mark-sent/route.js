import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { markQuoteSentServer } from '@/repositories/quotationRepository.server';

const MarkQuoteSentSchema = z.object({
  quoteId: z.string().trim().min(2).max(120),
  clientSlug: z.string().trim().min(1).max(60).optional().default('magenta'),
  channel: z.enum(['email_official', 'email_mailto', 'whatsapp']),
  recipientSummary: z.string().trim().max(180).optional().default(''),
});

export const POST = withApiHandler(
  async ({ body, db, user }) => {
    const actor = user?.email || user?.uid || 'admin';
    const approval = await markQuoteSentServer(body, { db, actor });
    return { ok: true, approval };
  },
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: MarkQuoteSentSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 30, windowMs: 60_000, keyPrefix: 'quotes_mark_sent' },
  }
);
