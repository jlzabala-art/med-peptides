import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { publishBlogPostToLinkedIn, LinkedInPublishError } from '@/lib/social/linkedinPublisher.server';

// Hosting → Cloud Run allows 60 s; every external call inside is time-boxed well below this.
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  // NOTE: withApiHandler already parses the JSON body and passes it as `body`.
  // (Previously this route destructured a non-existent `request` → "Cannot read properties of undefined (reading 'json')".)
  async ({ body, db }) => {
    const { postId, linkedinPost, linkInFirstComment = false } = body || {};
    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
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
