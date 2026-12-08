import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import { extractArticleText } from '@/lib/social/linkedinCopy';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const { postId } = body || {};
    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
    }

    const snap = await db.collection('blogPosts').doc(postId).get();
    if (!snap.exists) {
      return NextResponse.json({ ok: false, error: 'Blog article not found' }, { status: 404 });
    }
    const post = snap.data() || {};

    const prompt = `You are writing LinkedIn opening hooks for José Luis Zabala del Ojo, Founder of Atlas Health Services.
Article: "${post.title || ''}"
Excerpt: "${post.excerpt || post.summary || ''}"
Notes: ${extractArticleText(post, 1500)}

Generate 3 distinct English opening hooks (each MAX 135 characters, 1 single line, zero emojis, zero hashtags, HCP-compliant).
Styles:
1. Contrarian (challenges a common clinical assumption)
2. Data-Led (leads with a concrete mechanism, number or finding)
3. Clinical Practice (speaks directly to clinic directors / physicians)

Respond strictly as JSON array:
[{"style":"Contrarian","hook":"..."},{"style":"Data-Led","hook":"..."},{"style":"Clinical","hook":"..."}]`;

    const result = await generateWithResilientGemini({
      tier: AI_TIER.FAST,
      contents: prompt,
      config: { temperature: 0.85, responseMimeType: 'application/json' },
      totalBudgetMs: 35000,
    });

    const raw = String(result?.text || result?.response?.text || '').trim();
    let hooks = [];
    try {
      const parsed = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ''));
      if (Array.isArray(parsed)) {
        hooks = parsed
          .filter((h) => h && typeof h.hook === 'string' && h.hook.trim())
          .slice(0, 3)
          .map((h) => ({ style: String(h.style || 'Hook'), hook: h.hook.trim().slice(0, 140) }));
      }
    } catch {
      // Fallback: extract non-empty lines if model returned plain text
      hooks = raw
        .split('\n')
        .map((l) => l.replace(/^\d+[.)]\s*/, '').trim())
        .filter((l) => l.length > 15 && l.length <= 150)
        .slice(0, 3)
        .map((hook, i) => ({ style: ['Contrarian', 'Data-Led', 'Clinical'][i] || 'Hook', hook }));
    }

    if (hooks.length === 0) {
      return NextResponse.json({ ok: false, error: 'Could not generate hooks. Please retry.' }, { status: 502 });
    }

    return NextResponse.json({ ok: true, postId, hooks });
  },
  { auth: 'admin', requireDb: true }
);
