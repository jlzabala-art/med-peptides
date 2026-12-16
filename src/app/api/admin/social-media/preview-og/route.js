import { NextResponse } from 'next/server';
import ogs from 'open-graph-scraper';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { ATLAS_PUBLIC_BASE_URL } from '@/lib/social/socialMetadataBuilder';

const ALLOWED_HOST = new URL(ATLAS_PUBLIC_BASE_URL).hostname;

/**
 * POST /api/admin/social-media/preview-og
 * Inspects real rendered OpenGraph tags for any Atlas URL using `open-graph-scraper`
 * with a WhatsApp crawler User-Agent and checks PNG/JPG & <300 KB WhatsApp rules.
 */
export const POST = withApiHandler(
  async ({ req }) => {
    const body = await req.json().catch(() => ({}));
    const rawTarget = String(body?.url || '').trim();
    if (!rawTarget) {
      return NextResponse.json({ error: 'url is required' }, { status: 400 });
    }

    let parsed;
    try {
      parsed = new URL(rawTarget, ATLAS_PUBLIC_BASE_URL);
    } catch {
      return NextResponse.json({ error: 'Invalid URL' }, { status: 400 });
    }

    if (parsed.hostname !== ALLOWED_HOST && !parsed.hostname.endsWith('.atlashealth-services.com')) {
      return NextResponse.json({ error: 'Only Atlas Health URLs may be inspected' }, { status: 403 });
    }

    const targetUrl = parsed.toString();
    const { result, error } = await ogs({
      url: targetUrl,
      timeout: 8000,
      fetchOptions: {
        headers: {
          'user-agent': 'WhatsApp/2.23.20.0 A',
          ...(body?.lang === 'es' ? { 'accept-language': 'es-ES,es;q=0.9' } : {}),
        },
      },
    });

    if (error || !result?.success) {
      return NextResponse.json(
        { error: result?.error || 'Failed to inspect OpenGraph tags', url: targetUrl },
        { status: 502 }
      );
    }

    const ogImgObj = Array.isArray(result.ogImage) ? result.ogImage[0] : result.ogImage;
    const imageUrl = ogImgObj?.url || '';
    const imageType = ogImgObj?.type || '';
    const isSvg = imageUrl.toLowerCase().includes('.svg') || imageType.includes('svg');

    let imageBytes = null;
    if (imageUrl) {
      try {
        const headRes = await fetch(imageUrl, { method: 'HEAD', signal: AbortSignal.timeout(4000) });
        const len = headRes.headers.get('content-length');
        if (len) imageBytes = Number(len);
      } catch {
        // Optional HEAD sizing check
      }
    }

    const warnings = [];
    if (!result.ogTitle) warnings.push('Missing og:title');
    if (!result.ogDescription) warnings.push('Missing og:description');
    if (!imageUrl) warnings.push('Missing og:image');
    if (isSvg) warnings.push('WhatsApp rejects SVG og:image — use PNG/JPEG');
    if (imageBytes && imageBytes > 300 * 1024) {
      warnings.push(`Image size ${(imageBytes / 1024).toFixed(0)} KB exceeds 300 KB WhatsApp recommendation`);
    }

    return NextResponse.json({
      ok: true,
      url: targetUrl,
      ogTitle: result.ogTitle || '',
      ogDescription: result.ogDescription || '',
      ogLocale: result.ogLocale || '',
      ogSiteName: result.ogSiteName || '',
      ogType: result.ogType || '',
      imageUrl,
      imageType,
      imageBytes,
      warnings,
    });
  },
  { auth: 'admin', requireDb: false, rateLimit: { limit: 30, windowMs: 60_000, keyPrefix: 'preview-og' } }
);
