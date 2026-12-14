import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { generateWithResilientGemini, AI_TIER } from '@/lib/ai/geminiModelRouter';
import { buildLinkedInCopyPrompt, cleanGeneratedCopy, LINKEDIN_TONES, DEFAULT_TONE } from '@/lib/social/linkedinCopy';
import { buildInstagramCopyPrompt, cleanInstagramCopy, INSTAGRAM_STYLES, DEFAULT_IG_STYLE } from '@/lib/social/instagramCopy';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  // withApiHandler passes the parsed JSON body as `body` (there is no `request` key).
  async ({ body, db }) => {
    const {
      postId,
      channel = 'linkedin',
      tone: rawTone,
      style: rawStyle,
      onlyIfEmpty = false,
    } = body || {};
    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
    }
    const tone = LINKEDIN_TONES[rawTone] ? rawTone : DEFAULT_TONE;
    const style = INSTAGRAM_STYLES[rawStyle] ? rawStyle : DEFAULT_IG_STYLE;

    const docRef = db.collection('blogPosts').doc(postId);
    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ ok: false, error: 'Blog article not found' }, { status: 404 });
    }
    const post = snap.data() || {};

    if (channel === 'instagram') {
      if (onlyIfEmpty && String(post.instagramCaption || '').trim()) {
        return NextResponse.json({ ok: true, postId, channel: 'instagram', instagramCaption: post.instagramCaption, skipped: true });
      }
      const result = await generateWithResilientGemini({
        tier: AI_TIER.FAST,
        contents: buildInstagramCopyPrompt(post, { style }),
        config: { temperature: 0.7 },
        totalBudgetMs: 45000,
      });
      const instagramCaption = cleanInstagramCopy(result?.text || result?.response?.text || '');
      if (!instagramCaption) {
        return NextResponse.json({ ok: false, error: 'AI returned empty Instagram caption. Please retry.' }, { status: 502 });
      }
      await docRef.set(
        {
          instagramCaption,
          instagramStyle: style,
          instagramCopyGeneratedAt: new Date(),
          updatedAt: new Date(),
        },
        { merge: true }
      );
      return NextResponse.json({ ok: true, postId, channel: 'instagram', instagramCaption, style, modelUsed: result?.modelUsed || null });
    }

    if (channel === 'both') {
      const updates = { updatedAt: new Date() };
      let linkedinPost = post.linkedinPost || '';
      let instagramCaption = post.instagramCaption || '';

      if (!onlyIfEmpty || !String(linkedinPost).trim()) {
        const liRes = await generateWithResilientGemini({
          tier: AI_TIER.FAST,
          contents: buildLinkedInCopyPrompt(post, { tone }),
          config: { temperature: 0.7 },
          totalBudgetMs: 30000,
        });
        const cleanedLi = cleanGeneratedCopy(liRes?.text || liRes?.response?.text || '');
        if (cleanedLi) {
          linkedinPost = cleanedLi;
          updates.linkedinPost = cleanedLi;
          updates.linkedinTone = tone;
          updates.linkedinCopyGeneratedAt = new Date();
          updates.lang = 'en';
        }
      }

      if (!onlyIfEmpty || !String(instagramCaption).trim()) {
        const igRes = await generateWithResilientGemini({
          tier: AI_TIER.FAST,
          contents: buildInstagramCopyPrompt(post, { style }),
          config: { temperature: 0.7 },
          totalBudgetMs: 30000,
        });
        const cleanedIg = cleanInstagramCopy(igRes?.text || igRes?.response?.text || '');
        if (cleanedIg) {
          instagramCaption = cleanedIg;
          updates.instagramCaption = cleanedIg;
          updates.instagramStyle = style;
          updates.instagramCopyGeneratedAt = new Date();
        }
      }

      await docRef.set(updates, { merge: true });
      return NextResponse.json({ ok: true, postId, channel: 'both', linkedinPost, instagramCaption, tone, style });
    }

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
