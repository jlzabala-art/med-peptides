// Server-only module (Instagram Graph API v21.0 + optional 4:5 sharp resize). Never import from client components.
import { getStorage } from 'firebase-admin/storage';
import { formatInstagramCaption } from './instagramCopy';
import { renderInstagramCardBuffer, renderInstagramCarouselBuffers } from './instagramCardGenerator.server';

export const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';
const DEFAULT_STORAGE_BUCKET = process.env.FIREBASE_STORAGE_BUCKET || 'med-peptides-app.firebasestorage.app';

export class InstagramPublishError extends Error {
  constructor(message, { code = 'IG_ERROR', status = 500 } = {}) {
    super(message);
    this.name = 'InstagramPublishError';
    this.code = code;
    this.status = status;
  }
}

export function resolveAbsoluteImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${BASE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

/**
 * Generates an Instagram-native 4:5 (1080x1350) JPEG asset in Firebase Storage when `sharp` is available,
 * falling back cleanly to the original HTTPS cover URL.
 */
export async function prepareInstagramImageUrl({
  imageUrl,
  postId,
  existingIgImageUrl = null,
  title,
  category,
  bullets,
  handle = 'mediluxegulf',
}) {
  if (existingIgImageUrl && /^https:\/\//i.test(existingIgImageUrl)) {
    return existingIgImageUrl;
  }
  const absUrl = resolveAbsoluteImageUrl(imageUrl);
  if (!absUrl) {
    throw new InstagramPublishError(
      'This article does not have a cover image. Instagram requires an HTTPS JPEG/PNG image.',
      { code: 'MISSING_IMAGE', status: 422 }
    );
  }

  try {
    const resp = await fetch(absUrl, { signal: AbortSignal.timeout(10000) });
    if (!resp.ok) return absUrl;
    const rawBuf = Buffer.from(await resp.arrayBuffer());

    let buf;
    try {
      buf = await renderInstagramCardBuffer({
        imageBuffer: rawBuf,
        title: title || 'Atlas Wellness',
        category: category || 'LONGEVITY',
        bullets: Array.isArray(bullets) ? bullets : [],
        handle,
      });
    } catch {
      const { default: sharp } = await import('sharp');
      buf = await sharp(rawBuf)
        .resize(1080, 1350, { fit: 'cover', position: 'attention' })
        .jpeg({ quality: 90, mozjpeg: true })
        .toBuffer();
    }

    const bucket = getStorage().bucket(DEFAULT_STORAGE_BUCKET);
    const dest = `social/instagram/${postId}_4x5_card.jpg`;
    const file = bucket.file(dest);
    await file.save(buf, {
      metadata: { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' },
    });
    await file.makePublic();
    return `https://storage.googleapis.com/${bucket.name}/${dest}`;
  } catch {
    return absUrl;
  }
}

async function waitForContainerReady(creationId, accessToken, maxAttempts = 6) {
  for (let i = 0; i < maxAttempts; i++) {
    const statusResp = await fetch(
      `${GRAPH_API_BASE}/${creationId}?fields=status_code,status`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(8000),
      }
    );
    const statusJson = await statusResp.json().catch(() => ({}));
    const code = statusJson?.status_code;
    if (code === 'FINISHED') return true;
    if (code === 'ERROR' || code === 'EXPIRED') {
      throw new InstagramPublishError(`Instagram media processing failed (${code}).`, {
        code: 'MEDIA_CONTAINER_FAILED',
        status: 502,
      });
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  return true;
}

export async function publishBlogPostToInstagram({
  db,
  postId,
  instagramCaption = null,
  lang = null,
  instagramMode = 'single',
}) {
  const igSettingsSnap = await db.collection('settings').doc('instagram').get();
  let postSnap = await db.collection('blogPosts').doc(postId).get();
  if (!postSnap.exists) {
    const altSnap = await db.collection('blog_posts').doc(postId).get();
    if (altSnap.exists) postSnap = altSnap;
  }

  if (!igSettingsSnap.exists) {
    throw new InstagramPublishError('Instagram is not connected yet. Connect an Instagram Business account in settings first.', {
      code: 'IG_NOT_CONNECTED',
      status: 400,
    });
  }

  const igSettings = igSettingsSnap.data() || {};
  const { igUserId, accessToken, username = 'mediluxegulf' } = igSettings;
  if (!igUserId || !accessToken) {
    throw new InstagramPublishError('Incomplete Instagram credentials in settings/instagram.', {
      code: 'IG_INCOMPLETE_CREDENTIALS',
      status: 400,
    });
  }

  if (!postSnap.exists) {
    throw new InstagramPublishError('Blog article not found.', { code: 'POST_NOT_FOUND', status: 404 });
  }
  const post = postSnap.data() || {};
  const postRef = postSnap.ref;
  const resolvedLang = String(lang || post.lang || igSettings.postLang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';

  const caption = formatInstagramCaption(instagramCaption || post.instagramCaption || '', post, {
    lang: resolvedLang,
    handle: username,
  });
  const rawImage =
    post.heroImageUrl ||
    post.imageUrl ||
    post.image ||
    `${BASE_URL}/api/og?topic=peptides&lang=${resolvedLang}`;

  await postRef.set(
    {
      instagramPublishStatus: 'publishing',
      instagramError: null,
      instagramCaption: caption,
      updatedAt: new Date(),
    },
    { merge: true }
  );

  try {
    let creationId = null;

    if (instagramMode === 'carousel') {
      const heroResp = await fetch(resolveAbsoluteImageUrl(rawImage), { signal: AbortSignal.timeout(10000) });
      if (!heroResp.ok) throw new InstagramPublishError('Could not fetch article cover for carousel.', { code: 'MISSING_IMAGE', status: 422 });
      const heroBuf = Buffer.from(await heroResp.arrayBuffer());
      const slides = await renderInstagramCarouselBuffers({
        imageBuffer: heroBuf,
        title: post.instagramCardHeadline || post.title,
        category: post.category || 'LONGEVITY',
        bullets: Array.isArray(post.instagramCardBullets) && post.instagramCardBullets.length
          ? post.instagramCardBullets
          : Array.isArray(post.takeaways)
            ? post.takeaways
            : [],
        handle: username,
      });

      const bucket = getStorage().bucket(DEFAULT_STORAGE_BUCKET);
      const childIds = [];
      for (let i = 0; i < slides.length; i++) {
        const dest = `social/instagram/${postId}_carousel_${i + 1}.jpg`;
        const file = bucket.file(dest);
        await file.save(slides[i], { metadata: { contentType: 'image/jpeg', cacheControl: 'public, max-age=31536000' } });
        await file.makePublic();
        const slideUrl = `https://storage.googleapis.com/${bucket.name}/${dest}`;
        const childRes = await fetch(`${GRAPH_API_BASE}/${encodeURIComponent(igUserId)}/media`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ image_url: slideUrl, is_carousel_item: 'true' }).toString(),
          signal: AbortSignal.timeout(15000),
        });
        const childJson = await childRes.json().catch(() => ({}));
        if (!childRes.ok || !childJson?.id) {
          throw new InstagramPublishError(childJson?.error?.message || `Carousel slide ${i + 1} failed.`, { code: 'IG_CAROUSEL_ITEM_ERROR', status: 502 });
        }
        childIds.push(childJson.id);
      }

      const parentRes = await fetch(`${GRAPH_API_BASE}/${encodeURIComponent(igUserId)}/media`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ media_type: 'CAROUSEL', children: childIds.join(','), caption }).toString(),
        signal: AbortSignal.timeout(15000),
      });
      const parentJson = await parentRes.json().catch(() => ({}));
      if (!parentRes.ok || !parentJson?.id) {
        throw new InstagramPublishError(parentJson?.error?.message || 'Carousel parent container failed.', { code: 'IG_CAROUSEL_ERROR', status: 502 });
      }
      creationId = parentJson.id;
    } else {
      const mediaUrl = await prepareInstagramImageUrl({
        imageUrl: rawImage,
        postId,
        existingIgImageUrl: post.instagramImageUrl || null,
        title: post.instagramCardHeadline || post.title,
        category: post.category,
        bullets: Array.isArray(post.instagramCardBullets) && post.instagramCardBullets.length
          ? post.instagramCardBullets
          : Array.isArray(post.takeaways)
            ? post.takeaways
            : Array.isArray(post.keyTakeaways)
              ? post.keyTakeaways
              : [],
        handle: username,
      });

      // Step 1: Create IG media container (send caption in form body + Bearer token header to avoid HTTP 414 & query-string token exposure)
      const createBody = new URLSearchParams({
        image_url: mediaUrl,
        caption,
      });
      const createResp = await fetch(
        `${GRAPH_API_BASE}/${encodeURIComponent(igUserId)}/media`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: createBody.toString(),
          signal: AbortSignal.timeout(15000),
        }
      );
      const createJson = await createResp.json().catch(() => ({}));
      if (!createResp.ok) {
        const err = new Error(createJson?.error?.message || `Instagram media error (${createResp.status})`);
        err.response = { status: createResp.status, data: createJson };
        throw err;
      }

      creationId = createJson?.id;
    }

    if (!creationId) {
      throw new InstagramPublishError('Instagram did not return a media container ID.', {
        code: 'IG_CONTAINER_EMPTY',
        status: 502,
      });
    }

    // Step 2: Ensure container is ready, then publish
    await waitForContainerReady(creationId, accessToken);

    const publishBody = new URLSearchParams({ creation_id: creationId });
    const publishResp = await fetch(
      `${GRAPH_API_BASE}/${encodeURIComponent(igUserId)}/media_publish`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: publishBody.toString(),
        signal: AbortSignal.timeout(15000),
      }
    );
    const publishJson = await publishResp.json().catch(() => ({}));
    if (!publishResp.ok) {
      const err = new Error(publishJson?.error?.message || `Instagram publish error (${publishResp.status})`);
      err.response = { status: publishResp.status, data: publishJson };
      throw err;
    }

    const mediaId = publishJson?.id || creationId;
    const now = new Date();

    await postRef.set(
      {
        publishToInstagram: true,
        instagramShared: true,
        instagramMediaId: String(mediaId),
        instagramImageUrl: mediaUrl,
        instagramSharedAt: now,
        instagramPublishStatus: 'published',
        instagramError: null,
        instagramUsername: username,
        updatedAt: now,
      },
      { merge: true }
    );

    return {
      instagramMediaId: String(mediaId),
      instagramImageUrl: mediaUrl,
      instagramSharedAt: now.toISOString(),
      username,
    };
  } catch (err) {
    const msg =
      err?.response?.data?.error?.message ||
      err?.message ||
      'Instagram publish failed';
    await postRef.set(
      {
        instagramPublishStatus: 'failed',
        instagramError: msg,
        updatedAt: new Date(),
      },
      { merge: true }
    );
    if (err instanceof InstagramPublishError) throw err;
    throw new InstagramPublishError(msg, {
      code: 'IG_API_ERROR',
      status: err?.response?.status === 401 || err?.response?.status === 403 ? 401 : 502,
    });
  }
}
