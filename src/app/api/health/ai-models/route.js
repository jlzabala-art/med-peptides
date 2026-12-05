import { NextResponse } from 'next/server';
import { getGeminiRouterHealthSnapshot } from '@/lib/ai/geminiModelRouter';

export const dynamic = 'force-dynamic';

/**
 * GET /api/health/ai-models
 * Live diagnostic snapshot of the Atlas Resilient Gemini Model Router:
 * active waterfalls, last healthy model per tier, live discovered model count,
 * and quarantined models across Cloud Run instances.
 */
export async function GET() {
  try {
    const snapshot = await getGeminiRouterHealthSnapshot();
    return NextResponse.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      ...snapshot,
    });
  } catch (err) {
    return NextResponse.json(
      { status: 'error', error: err?.message || 'Failed to inspect AI model router health' },
      { status: 500 }
    );
  }
}
