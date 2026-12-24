import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import {
  listInboundQuoteInboxServer,
  resolveInboundQuoteInboxItemServer,
} from '@/repositories/quotationRepository.server';

const ResolveSchema = z.object({
  inboxId: z.string().trim().min(2).max(160),
  action: z.enum(['dismiss', 'link_existing', 'create_new']),
  targetId: z.string().trim().max(160).optional().default(''),
});

export const GET = withApiHandler(
  async ({ db }) => {
    const items = await listInboundQuoteInboxServer({ maxLimit: 50, db });
    return { items };
  },
  {
    auth: 'admin',
    requireDb: true,
    rateLimit: { limit: 60, windowMs: 60_000, keyPrefix: 'inbound_inbox_get' },
  }
);

export const POST = withApiHandler(
  async ({ body, db }) => {
    const result = await resolveInboundQuoteInboxItemServer(body.inboxId, body.action, body.targetId, { db });
    if (result?.error) {
      return { status: result.status || 400, data: { error: result.error } };
    }
    return result;
  },
  {
    auth: 'admin',
    requireDb: true,
    bodySchema: ResolveSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 30, windowMs: 60_000, keyPrefix: 'inbound_inbox_post' },
  }
);
