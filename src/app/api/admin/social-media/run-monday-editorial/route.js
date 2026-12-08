import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { createRequire } from 'node:module';

export const maxDuration = 120;
export const dynamic = 'force-dynamic';

const require = createRequire(import.meta.url);

export const POST = withApiHandler(
  async ({ body, db }) => {
    const { publishNow = false } = body || {};
    const { runMondayEditorialPipeline } = require('../../../../../../functions/src/cron/mondayAuthorityBlog.js');

    const result = await runMondayEditorialPipeline({
      db,
      apiKey: process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY,
      forcePublishLinkedIn: Boolean(publishNow),
    });

    return NextResponse.json({
      ok: true,
      ...result,
    });
  },
  { auth: 'admin', requireDb: true }
);
