import { NextResponse } from 'next/server';
import { invalidateRxCache } from '@/lib/rxCache';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

export const POST = withApiHandler(async ({ body }) => {
  const code = body?.code || body?.id || body?.rxId;
  invalidateRxCache(code);
  return NextResponse.json({
    success: true,
    invalidated: code || 'all',
    timestamp: new Date().toISOString(),
  });
});
