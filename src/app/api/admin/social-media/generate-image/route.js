import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import sharp from 'sharp';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { admin } from '@/lib/firebaseAdmin';
import { slugifyHeading } from '@/lib/blog/mdxClinicalUtils';
import { generateEditorialHeroBuffer } from '@/lib/social/editorialImageGenerator.server';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export const POST = withApiHandler(
  async ({ body }) => {
    const title = typeof body?.title === 'string' ? body.title.trim() : '';
    if (!title) {
      return NextResponse.json(
        { ok: false, error: 'Article title is required to generate an editorial image.' },
        { status: 400 },
      );
    }

    const rawSlug = typeof body?.slug === 'string' ? body.slug.trim() : '';
    const cleanSlug = slugifyHeading(rawSlug || title) || `article-${Date.now()}`;
    const rawStyle = body?.styleIndex;
    const parsedStyle = Number(rawStyle);
    const styleIndex =
      rawStyle !== undefined && rawStyle !== null && rawStyle !== '' && Number.isInteger(parsedStyle)
        ? parsedStyle
        : null;

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    let generated;
    try {
      generated = await generateEditorialHeroBuffer({
        title,
        apiKey,
        styleIndex,
      });
    } catch (err) {
      const msg = String(err?.message || err || '');
      const status = err?.status || (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED') ? 429 : 500);
      if (status === 429) {
        return NextResponse.json(
          { ok: false, error: 'Gemini image quota exhausted (429). Check billing on GEMINI_API_KEY.' },
          { status: 429 },
        );
      }
      throw err;
    }

    const normalizedBuffer = await sharp(generated.buffer)
      .resize(1280, 720, { fit: 'cover', position: 'centre' })
      .jpeg({ quality: 88, mozjpeg: true })
      .toBuffer();

    const bucketName =
      process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'med-peptides-app.firebasestorage.app';
    const storagePath = `blog-assets/atlas-v2/${cleanSlug}.jpg`;
    const bucket = admin.storage().bucket(bucketName);
    const file = bucket.file(storagePath);
    const token = crypto.randomUUID();

    await file.save(normalizedBuffer, {
      resumable: false,
      contentType: 'image/jpeg',
      metadata: {
        cacheControl: 'public, max-age=31536000, immutable',
        metadata: { firebaseStorageDownloadTokens: token },
      },
    });

    let publicUrl = `https://storage.googleapis.com/${bucketName}/${storagePath}`;
    try {
      await file.makePublic();
    } catch {
      publicUrl = `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodeURIComponent(storagePath)}?alt=media&token=${token}`;
    }

    return NextResponse.json({
      ok: true,
      imageUrl: publicUrl,
      storagePath,
      modelUsed: generated.modelUsed,
      styleIndex: styleIndex ?? 0,
    });
  },
  {
    auth: 'admin',
    requireDb: false,
    rateLimit: { limit: 15, windowMs: 60_000, keyPrefix: 'social-gen-img' },
  },
);
