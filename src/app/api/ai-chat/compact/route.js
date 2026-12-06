import { NextResponse } from 'next/server';
import { checkRateLimit, rateLimitExceededResponse, applyRateLimitHeaders } from '@/utils/rateLimiter';
import { generateConversationSummary } from '@/lib/ai/atlasContextCompaction';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_GENAI_API_KEY || '';

/**
 * POST /api/ai-chat/compact
 * In-app equivalent of `/compact`: turns a long Atlas conversation into a
 * structured, copyable session summary + durable memory for subsequent turns.
 *
 * Body: { history: [{ sender, text }], memory?: object, lang?: 'en' | 'es' }
 */
export async function POST(req) {
  const rateInfo = checkRateLimit(req, { limit: 10, windowMs: 60 * 1000, tier: 'ai-chat-compact' });
  if (!rateInfo.allowed) return rateLimitExceededResponse(rateInfo);

  const body = await req.json().catch(() => ({}));
  const history = Array.isArray(body?.history) ? body.history : [];
  if (history.length === 0 && !body?.memory) {
    return NextResponse.json({ error: 'history is required' }, { status: 400 });
  }
  if (!GEMINI_API_KEY) {
    return NextResponse.json({ error: 'AI service not configured' }, { status: 503 });
  }

  try {
    const { summary, memory } = await generateConversationSummary({
      history,
      memory: body?.memory,
      apiKey: GEMINI_API_KEY,
      lang: body?.lang === 'es' ? 'es' : 'en',
    });
    return applyRateLimitHeaders(NextResponse.json({ summary, memory }), rateInfo);
  } catch (err) {
    console.error('[Atlas Compact] Error:', err);
    return NextResponse.json({ error: 'Could not summarize the conversation right now.' }, { status: 502 });
  }
}
