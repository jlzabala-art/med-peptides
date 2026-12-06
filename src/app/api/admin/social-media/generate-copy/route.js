import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import { buildLinkedInCopyPrompt, cleanGeneratedCopy, LINKEDIN_TONES, DEFAULT_TONE } from '@/lib/social/linkedinCopy';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  // withApiHandler passes the parsed JSON body as `body` (there is no `request` key).
  async ({ body, db }) => {
    const { postId, tone: rawTone, onlyIfEmpty = false } = body || {};
    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
    }
    const tone = LINKEDIN_TONES[rawTone] ? rawTone : DEFAULT_TONE;

    const docRef = db.collection('blogPosts').doc(postId);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ ok: false, error: 'Blog article not found' }, { status: 404 });
    }
    const post = snap.data() || {};

    // Idempotent auto-generation: never overwrite copy the admin already has.
    if (onlyIfEmpty && String(post.linkedinPost || '').trim()) {
      return NextResponse.json({ ok: true, postId, linkedinPost: post.linkedinPost, skipped: true });
    }

    const result = await generateWithResilientGemini({
      tier: AI_TIER.FAST,
      contents: buildLinkedInCopyPrompt(post, { tone }),
      config: { temperature: 0.7 },
      totalBudgetMs: 45000,
    });

    const linkedinPost = cleanGeneratedCopy(result?.text || result?.response?.text || '');
    if (!linkedinPost) {
      return NextResponse.json({ ok: false, error: 'AI returned empty copy. Please retry.' }, { status: 502 });
    }

    await docRef.set(
      {
        linkedinPost,
        linkedinTone: tone,
        linkedinCopyGeneratedAt: new Date(),
        lang: 'en',
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return NextResponse.json({ ok: true, postId, linkedinPost, tone, modelUsed: result?.modelUsed || null });
  },
  { auth: 'admin', requireDb: true }
);
