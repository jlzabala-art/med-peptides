// Server-only module (uses node:fs + LinkedIn access tokens). Never import from client components.
import path from 'node:path';
import { promises as fs } from 'node:fs';

/**
 * LinkedIn Publisher (server) — time-boxed, status-tracked publishing
 * ─────────────────────────────────────────────────────────────────────────────
 * Every external call has an explicit timeout so the whole operation always
 * finishes well inside the Hosting → Cloud Run 60 s window and the route can
 * ALWAYS answer with JSON (never an HTML 504 page).
 *
 * Status lifecycle persisted on blogPosts/{id}:
 *   linkedInPublishStatus: 'publishing' → 'published' | 'failed'
 *   linkedInError: string | null
 */

export const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

const TIMEOUTS = {
  imageRead: 6000,
  register: 8000,
  upload: 12000,
  post: 12000,
};

const MIME_BY_EXT = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export function resolveAbsoluteImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${BASE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

export function insertCommentPointerBeforeHashtags(text, lang = 'en') {
  const isEs = String(lang || 'en').toLowerCase().startsWith('es');
  const clean = String(text || '').replace(/https?:\/\/\S+/gi, '').trim();
  const pointer = isEs
    ? '🔗 Resumen clínico completo en el primer comentario.'
    : '🔗 Full clinical brief in the first comment below.';
  if (!clean) return pointer;
  if (/first comment|primer comentario/i.test(clean)) return clean;

  const lines = clean.split('\n');
  const lastNonEmptyIdx = lines.reduce((acc, line, idx) => (line.trim() ? idx : acc), -1);
  if (lastNonEmptyIdx >= 0 && /^(#[A-Za-z0-9_]+\s*)+$/.test(lines[lastNonEmptyIdx].trim())) {
    const before = lines.slice(0, lastNonEmptyIdx).join('\n').trimEnd();
    const tagsLine = lines[lastNonEmptyIdx].trim();
    return `${before}\n\n${pointer}\n\n${tagsLine}`;
  }
  return `${clean}\n\n${pointer}`;
}

const CTA_LABELS_EN = [
  'Read the complete clinical brief on Atlas:',
  'Full comparison table & clinical references:',
  'Protocol notes & B2B summary:',
];

const CTA_LABELS_ES = [
  'Lee la revisión clínica completa en Atlas:',
  'Tabla comparativa y referencias científicas:',
  'Notas de protocolo y resumen clínico B2B:',
];

function pickCtaLabel(seed = '', lang = 'en') {
  const labels = String(lang || 'en').toLowerCase().startsWith('es') ? CTA_LABELS_ES : CTA_LABELS_EN;
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return labels[h % labels.length];
}

function appendLinkedInUtm(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!u.searchParams.has('utm_source')) {
      u.searchParams.set('utm_source', 'linkedin');
      u.searchParams.set('utm_medium', 'social');
      u.searchParams.set('utm_campaign', 'atlas_journal');
    }
    return u.toString();
  } catch {
    return rawUrl;
  }
}

export function insertLinkBeforeHashtags(text, url, lang = 'en') {
  const clean = String(text || '').trim();
  const taggedUrl = appendLinkedInUtm(url);
  const cta = `🔗 ${pickCtaLabel(url, lang)} ${taggedUrl}`;
  if (!clean) return cta;
  if (clean.includes(url)) return clean;

  const lines = clean.split('\n');
  const lastNonEmptyIdx = lines.reduce((acc, line, idx) => (line.trim() ? idx : acc), -1);
  if (lastNonEmptyIdx >= 0 && /^(#[A-Za-z0-9_]+\s*)+$/.test(lines[lastNonEmptyIdx].trim())) {
    const before = lines.slice(0, lastNonEmptyIdx).join('\n').trimEnd();
    const tagsLine = lines[lastNonEmptyIdx].trim();
    return `${before}\n\n${cta}\n\n${tagsLine}`;
  }
  return `${clean}\n\n${cta}`;
}

/**
 * Read hero image bytes WITHOUT round-tripping through our own public domain
 * when possible (avoids Hosting → Cloud Run cold-start latency):
 *   1. Relative path → read from the bundled /public folder on disk.
 *   2. Absolute URL  → HTTP GET with a strict timeout.
 */
async function readHeroImage(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  const isAbsolute = /^https?:\/\//i.test(trimmed);
  const ownDomainPath = (() => {
    if (!isAbsolute) return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    try {
      const u = new URL(trimmed);
      const base = new URL(BASE_URL);
      return u.host === base.host ? u.pathname : null;
    } catch {
      return null;
    }
  })();

  if (ownDomainPath && !ownDomainPath.startsWith('/api/')) {
    try {
      const safeRel = path.normalize(decodeURIComponent(ownDomainPath)).replace(/^(\.\.[/\\])+/, '');
      const filePath = path.join(process.cwd(), 'public', safeRel);
      const buffer = await fs.readFile(filePath);
      if (buffer.length) {
        const contentType = MIME_BY_EXT[path.extname(filePath).toLowerCase()] || 'image/jpeg';
        return { buffer, contentType };
      }
    } catch {
      // Not on disk (dynamic route / CDN) → fall through to HTTP
    }
  }

  const absoluteUrl = resolveAbsoluteImageUrl(trimmed);
  if (!absoluteUrl) return null;
  const resp = await fetch(absoluteUrl, { signal: AbortSignal.timeout(TIMEOUTS.imageRead) });
  if (!resp.ok) return null;
  const buffer = Buffer.from(await resp.arrayBuffer());
  if (!buffer.length) return null;
  return { buffer, contentType: resp.headers.get('content-type') || 'image/jpeg' };
}

async function uploadNativeImage({ accessToken, urn, imageUrl }) {
  try {
    const img = await readHeroImage(imageUrl);
    if (!img) return null;

    const registerResp = await fetch('https://api.linkedin.com/v2/assets?action=registerUpload', {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUTS.register),
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        registerUploadRequest: {
          recipes: ['urn:li:digitalmediaRecipe:feedshare-image'],
          owner: urn,
          serviceRelationships: [{ relationshipType: 'OWNER', identifier: 'urn:li:userGeneratedContent' }],
        },
      }),
    });
    if (!registerResp.ok) return null;
    const registerJson = await registerResp.json();

    const uploadUrl =
      registerJson?.value?.uploadMechanism?.['com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest']?.uploadUrl;
    const asset = registerJson?.value?.asset;
    if (!uploadUrl || !asset) return null;

    const putResp = await fetch(uploadUrl, {
      method: 'PUT',
      signal: AbortSignal.timeout(TIMEOUTS.upload),
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': img.contentType },
      body: img.buffer,
    });
    if (!putResp.ok) return null;

    return asset;
  } catch (err) {
    console.warn('[LinkedInPublisher] Native image upload skipped → ARTICLE card fallback:', err.response?.data || err.message);
    return null;
  }
}

function toDate(val) {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

export class LinkedInPublishError extends Error {
  constructor(message, { status = 502, code = 'LINKEDIN_API_ERROR' } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/**
 * Publish a blog article to LinkedIn.
 * @returns {Promise<{ linkedInPostId: string, mediaMode: 'IMAGE'|'ARTICLE', blogUrl: string }>}
 */
export async function publishBlogPostToLinkedIn({ db, postId, linkedinPost, linkInFirstComment = false }) {
  const liSnap = await db.collection('settings').doc('linkedin').get();
  const liData = liSnap.exists ? liSnap.data() || {} : {};
  if (!liData.accessToken || !liData.urn) {
    throw new LinkedInPublishError('LinkedIn is not connected. Click "Connect LinkedIn" first.', {
      status: 400,
      code: 'LINKEDIN_NOT_CONNECTED',
    });
  }
  const expiresAt = toDate(liData.expiresAt);
  if (expiresAt && expiresAt.getTime() <= Date.now()) {
    throw new LinkedInPublishError('Your LinkedIn token has expired. Click "Reconnect LinkedIn".', {
      status: 400,
      code: 'LINKEDIN_TOKEN_EXPIRED',
    });
  }

  let postRef = db.collection('blogPosts').doc(postId);
  let postSnap = await postRef.get();
  if (!postSnap.exists) {
    const altRef = db.collection('blog_posts').doc(postId);
    const altSnap = await altRef.get();
    if (altSnap.exists) {
      postRef = altRef;
      postSnap = altSnap;
    }
  }
  if (!postSnap.exists) {
    throw new LinkedInPublishError('Blog article not found.', { status: 404, code: 'NOT_FOUND' });
  }

  const post = postSnap.data() || {};
  if (post.linkedInPublishStatus === 'publishing') {
    const startedAt = toDate(post.linkedInPublishStartedAt);
    if (startedAt && Date.now() - startedAt.getTime() < 90_000) {
      throw new LinkedInPublishError('This article is already being published. Please wait a few seconds.', {
        status: 409,
        code: 'ALREADY_PUBLISHING',
      });
    }
  }

  const postLang = String(post.lang || liData.postLang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const isEs = postLang === 'es';
  const slug = post.slug || postId;
  const blogUrl = `${BASE_URL}/blog/${slug}${isEs ? '?lang=es' : ''}`;
  const esTr = post.translations?.es || {};
  const excerpt = (isEs ? esTr.excerpt || esTr.summary || post.excerptEs : null) || post.excerpt || post.summary || '';
  const title = (isEs ? esTr.title || post.titleEs : null) || post.title || 'Atlas Clinical Journal';
  const finalCopy =
    typeof linkedinPost === 'string' && linkedinPost.trim() ? linkedinPost.trim() : String(post.linkedinPost || '').trim();
  const wasBlogPublished = post.publishToBlog === true || post.status === 'published';

  // The blog must be public BEFORE LinkedIn scrapes the URL (ARTICLE card / link preview).
  await postRef.set(
    {
      publishToBlog: true,
      status: 'published',
      linkedInPublishStatus: 'publishing',
      linkedInPublishStartedAt: new Date(),
      linkedInError: null,
      ...(finalCopy ? { linkedinPost: finalCopy } : {}),
      updatedAt: new Date(),
    },
    { merge: true }
  );

  try {
    const baseText = finalCopy || `${title}\n\n${excerpt}`;
    const commentary = linkInFirstComment
      ? insertCommentPointerBeforeHashtags(baseText, postLang)
      : insertLinkBeforeHashtags(baseText, blogUrl, postLang);

    const imageAsset = await uploadNativeImage({
      accessToken: liData.accessToken,
      urn: liData.urn,
      imageUrl: post.heroImageUrl || post.imageUrl || post.coverImage || post.featuredImage || post.image || `${BASE_URL}/api/og?topic=peptides&lang=${postLang}`,
    });

    const shareContent = imageAsset
      ? {
          shareCommentary: { text: commentary },
          shareMediaCategory: 'IMAGE',
          media: [{ status: 'READY', media: imageAsset, description: { text: excerpt || title }, title: { text: title } }],
        }
      : {
          shareCommentary: { text: commentary },
          shareMediaCategory: 'ARTICLE',
          media: [{ status: 'READY', description: { text: excerpt || title }, originalUrl: blogUrl, title: { text: title } }],
        };

    const liRes = await fetch('https://api.linkedin.com/v2/ugcPosts', {
      method: 'POST',
      signal: AbortSignal.timeout(TIMEOUTS.post),
      headers: {
        Authorization: `Bearer ${liData.accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        author: liData.urn,
        lifecycleState: 'PUBLISHED',
        specificContent: { 'com.linkedin.ugc.ShareContent': shareContent },
        visibility: { 'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC' },
      }),
    });
    const liJson = await liRes.json().catch(() => ({}));
    if (!liRes.ok) {
      const err = new Error(liJson?.message || `LinkedIn API error (${liRes.status})`);
      err.response = { status: liRes.status, data: liJson };
      throw err;
    }

    const linkedInPostId = liJson?.id || liRes.headers.get('x-restli-id') || 'published';
    const mediaMode = imageAsset ? 'IMAGE' : 'ARTICLE';

    let linkedInCommentId = null;
    if (linkInFirstComment && linkedInPostId && linkedInPostId !== 'published') {
      try {
        const commentRes = await fetch(
          `https://api.linkedin.com/v2/socialActions/${encodeURIComponent(linkedInPostId)}/comments`,
          {
            method: 'POST',
            signal: AbortSignal.timeout(10000),
            headers: {
              Authorization: `Bearer ${liData.accessToken}`,
              'X-Restli-Protocol-Version': '2.0.0',
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              actor: liData.urn,
              message: { text: isEs ? `Lee la revisión clínica completa: ${blogUrl}` : `Read the full clinical brief: ${blogUrl}` },
            }),
          }
        );
        if (commentRes.ok) {
          const commentJson = await commentRes.json().catch(() => ({}));
          linkedInCommentId = commentJson?.id || 'posted';
        }
      } catch (commentErr) {
        console.warn('[LinkedInPublisher] 1st comment failed (non-fatal):', commentErr.response?.data || commentErr.message);
      }
    }

    await postRef.set(
      {
        publishToLinkedIn: true,
        linkedInShared: true,
        linkedInPostId,
        linkedInMediaMode: mediaMode,
        linkedInLinkInFirstComment: Boolean(linkInFirstComment),
        ...(linkedInCommentId ? { linkedInCommentId } : {}),
        linkedInSharedAt: new Date(),
        linkedInPublishStatus: 'published',
        linkedInError: null,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return { linkedInPostId, linkedInCommentId, mediaMode, blogUrl };
  } catch (err) {
    const httpStatus = err.response?.status;
    const isTimeout = err.code === 'ECONNABORTED' || /timeout/i.test(err.message || '');
    const apiMsg =
      err.response?.data?.message ||
      (isTimeout ? 'LinkedIn did not respond in time. Please retry.' : err.message) ||
      'LinkedIn API rejected the post';

    const mapped =
      httpStatus === 401
        ? new LinkedInPublishError('LinkedIn authorization expired or revoked. Please click "Reconnect LinkedIn".', {
            status: 401,
            code: 'LINKEDIN_UNAUTHORIZED',
          })
        : new LinkedInPublishError(apiMsg, { status: isTimeout ? 504 : 502, code: isTimeout ? 'LINKEDIN_TIMEOUT' : 'LINKEDIN_API_ERROR' });

    // Roll back blog visibility if we made it public only for this attempt.
    await postRef
      .set(
        {
          linkedInPublishStatus: 'failed',
          linkedInError: mapped.message,
          ...(wasBlogPublished ? {} : { publishToBlog: false, status: 'draft' }),
          updatedAt: new Date(),
        },
        { merge: true }
      )
      .catch(() => {});

    throw mapped;
  }
}
