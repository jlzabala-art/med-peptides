import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { publishBlogPostToLinkedIn, LinkedInPublishError } from '@/lib/social/linkedinPublisher.server';
import { publishBlogPostToInstagram, InstagramPublishError } from '@/lib/social/instagramPublisher.server';
import { publishBlogPostToFacebook, FacebookPublishError } from '@/lib/social/facebookPublisher.server';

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
      facebookMessage,
      linkInFirstComment = false,
    } = body || {};
    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
    }

    if (channel === 'instagram') {
      try {
        const result = await publishBlogPostToInstagram({ db, postId, instagramCaption });
        return NextResponse.json({ ok: true, postId, channel: 'instagram', ...result });
      } catch (err) {
        if (err instanceof InstagramPublishError) {
          return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: err.status });
        }
        throw err;
      }
    }

    if (channel === 'facebook') {
      try {
        const result = await publishBlogPostToFacebook({ db, postId, facebookMessage });
        return NextResponse.json({ ok: true, postId, channel: 'facebook', ...result });
      } catch (err) {
        if (err instanceof FacebookPublishError) {
          return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: err.status });
        }
        throw err;
      }
    }

    if (channel === 'both' || channel === 'all') {
      const results = {
        ok: false,
        postId,
        channel,
        linkedin: null,
        instagram: null,
        facebook: null,
        errors: {},
      };
      try {
        results.linkedin = await publishBlogPostToLinkedIn({
          db,
          postId,
          linkedinPost,
          linkInFirstComment: Boolean(linkInFirstComment),
        });
      } catch (err) {
        results.errors.linkedin = err?.message || 'LinkedIn publish failed';
      }
      try {
        results.instagram = await publishBlogPostToInstagram({ db, postId, instagramCaption });
      } catch (err) {
        results.errors.instagram = err?.message || 'Instagram publish failed';
      }
      if (channel === 'all') {
        try {
          results.facebook = await publishBlogPostToFacebook({ db, postId, facebookMessage });
        } catch (err) {
          results.errors.facebook = err?.message || 'Facebook publish failed';
        }
      }
      results.ok = Boolean(results.linkedin || results.instagram || results.facebook);
      const status = results.ok ? 200 : 400;
      const errorMsg = Object.values(results.errors).filter(Boolean).join(' | ');
      return NextResponse.json({ ...results, ...(errorMsg && !results.ok ? { error: errorMsg } : {}) }, { status });
    }

    try {
      const result = await publishBlogPostToLinkedIn({ db, postId, linkedinPost, linkInFirstComment: Boolean(linkInFirstComment) });
      return NextResponse.json({ ok: true, postId, ...result });
    } catch (err) {
      if (err instanceof LinkedInPublishError) {
        return NextResponse.json({ ok: false, code: err.code, error: err.message }, { status: err.status });
      }
      throw err;
    }
  },
  { auth: 'admin', requireDb: true }
);
