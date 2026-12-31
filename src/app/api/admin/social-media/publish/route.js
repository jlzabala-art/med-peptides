import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { dispatchSocialPublish, SOCIAL_CHANNEL_REGISTRY } from '@/lib/social/socialChannelRegistry.server';

// Hosting → Cloud Run allows 60 s; every external call inside is time-boxed well below this.
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const {
      postId,
      channel = 'linkedin',
      linkedinPost,
      instagramCaption,
      instagramMode = 'single',
      facebookMessage,
      linkInFirstComment = false,
    } = body || {};
    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
    }

    try {
      const outcome = await dispatchSocialPublish({
        db,
        postId,
        channel,
        payload: { linkedinPost, instagramCaption, instagramMode, facebookMessage, linkInFirstComment },
      });

      if (outcome.single) {
        return NextResponse.json({ ok: true, postId, channel: outcome.channel, ...outcome.result });
      }

      const { results } = outcome;
      const status = results.ok ? 200 : 400;
      const errorMsg = Object.values(results.errors).filter(Boolean).join(' | ');
      return NextResponse.json({ ...results, ...(errorMsg && !results.ok ? { error: errorMsg } : {}) }, { status });
    } catch (err) {
      const adapter = SOCIAL_CHANNEL_REGISTRY[channel];
      if (adapter?.ErrorClass && err instanceof adapter.ErrorClass) {
        return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: err.status });
      }
      throw err;
    }
  },
  { auth: 'admin', requireDb: true }
);
