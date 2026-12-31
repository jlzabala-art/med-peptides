import { NextResponse } from 'next/server';
import { getStorage } from 'firebase-admin/storage';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { renderInstagramCardBuffer } from '@/lib/social/instagramCardGenerator.server';

const DEFAULT_STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || 'med-peptides-app.firebasestorage.app';

export const maxDuration = 30;
export const dynamic = 'force-dynamic';

export const POST = withApiHandler(
  async ({ body, db }) => {
    const { postId, title, category, bullets = [], handle = 'mediluxegulf', persist = false } = body || {};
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

    const cleanTitle = (typeof title === 'string' && title.trim()) || post.instagramCardHeadline || post.title || 'Atlas Wellness';
    const cleanBullets = (Array.isArray(bullets) ? bullets : [])
      .map((b) => String(b || '').trim())
      .filter(Boolean)
      .slice(0, 3);
    const finalBullets = cleanBullets.length ? cleanBullets : post.instagramCardBullets || post.takeaways || [];

    const cardBuf = await renderInstagramCardBuffer({
      imageBuffer: rawBuf,
      title: cleanTitle,
      category: (typeof category === 'string' && category.trim()) || post.category || 'LONGEVITY',
      bullets: finalBullets,
      handle,
    });

    let savedUrl = null;
    if (persist) {
      const bucket = getStorage().bucket(DEFAULT_STORAGE_BUCKET);
      const dest = `social/instagram/${postId}_4x5_card.jpg`;
      const file = bucket.file(dest);
      await file.save(cardBuf, {
        metadata: { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' },
      });
      await file.makePublic();
      savedUrl = `https://storage.googleapis.com/${bucket.name}/${dest}`;
      await db.collection('blogPosts').doc(postId).set(
        {
          instagramImageUrl: savedUrl,
          instagramCardHeadline: cleanTitle,
          instagramCardBullets: finalBullets,
          updatedAt: new Date(),
        },
        { merge: true }
      );
    }

    const dataUrl = `data:image/jpeg;base64,${cardBuf.toString('base64')}`;
    return NextResponse.json({
      ok: true,
      postId,
      width: 1080,
      height: 1350,
      bytes: cardBuf.length,
      savedUrl,
      dataUrl,
    });
  },
  { auth: 'admin', requireDb: true }
);
