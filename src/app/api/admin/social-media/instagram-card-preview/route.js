import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { renderInstagramCardBuffer } from '@/lib/social/instagramCardGenerator.server';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const { postId, title, category, bullets = [], handle = 'mediluxegulf' } = body || {};
    if (!postId || typeof postId !== 'string') {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
    }

    const snap = await db.collection('blogPosts').doc(postId).get();
    if (!snap.exists) {
      return NextResponse.json({ ok: false, error: 'Article not found' }, { status: 404 });
    }
    const post = snap.data() || {};
    const imageUrl = post.heroImageUrl || post.imageUrl || post.coverImage;
    if (!imageUrl || !/^https:\/\//i.test(imageUrl)) {
      return NextResponse.json(
        { ok: false, error: 'This article needs an HTTPS cover image before previewing its 4:5 card.' },
        { status: 422 }
      );
    }

    const resp = await fetch(imageUrl, { signal: AbortSignal.timeout(10000) });
    if (!resp.ok) {
      return NextResponse.json({ ok: false, error: 'Could not download article cover image.' }, { status: 502 });
    }
    const rawBuf = Buffer.from(await resp.arrayBuffer());

    const cleanBullets = (Array.isArray(bullets) ? bullets : [])
      .map((b) => String(b || '').trim())
      .filter(Boolean)
      .slice(0, 3);

    const cardBuf = await renderInstagramCardBuffer({
      imageBuffer: rawBuf,
      title: (typeof title === 'string' && title.trim()) || post.instagramCardHeadline || post.title || 'Atlas Wellness',
      category: (typeof category === 'string' && category.trim()) || post.category || 'LONGEVITY',
      bullets: cleanBullets.length ? cleanBullets : post.instagramCardBullets || post.takeaways || [],
      handle,
    });

    const dataUrl = `data:image/jpeg;base64,${cardBuf.toString('base64')}`;
    return NextResponse.json({
      ok: true,
      postId,
      width: 1080,
      height: 1350,
      dataUrl,
    });
  },
  { auth: 'admin', requireDb: true }
);
