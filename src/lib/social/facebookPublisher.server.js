// Server-only module (Meta Graph API v21.0 Facebook Page publishing). Never import from client components.
export const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';
const DEFAULT_FB_PAGE_ID = '110754161447905'; // Mediluxe official Page

export class FacebookPublishError extends Error {
  constructor(message, { code = 'FB_ERROR', status = 500 } = {}) {
    super(message);
    this.name = 'FacebookPublishError';
    this.code = code;
    this.status = status;
  }
}

function appendFacebookUtm(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!u.searchParams.has('utm_source')) {
      u.searchParams.set('utm_source', 'facebook');
      u.searchParams.set('utm_medium', 'social');
      u.searchParams.set('utm_campaign', 'atlas_journal');
    }
    return u.toString();
  } catch {
    return rawUrl;
  }
}

function resolveAbsoluteImageUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${BASE_URL}${trimmed.startsWith('/') ? trimmed : `/${trimmed}`}`;
}

async function resolveFacebookCredentials(db) {
  const fbSnap = await db.collection('settings').doc('facebook').get();
  const fbData = fbSnap.exists ? fbSnap.data() || {} : {};
  if (fbData.pageAccessToken && fbData.pageId) {
    return {
      pageId: String(fbData.pageId),
      pageName: fbData.pageName || 'Mediluxe',
      pageAccessToken: fbData.pageAccessToken,
    };
  }

  // Fallback: reuse the Meta System User token stored in settings/instagram
  const igSnap = await db.collection('settings').doc('instagram').get();
  const igData = igSnap.exists ? igSnap.data() || {} : {};
  const userToken = fbData.accessToken || igData.accessToken;
  if (!userToken) {
    throw new FacebookPublishError(
      'Facebook Page is not connected. Connect Meta / Instagram first so Atlas can access the Mediluxe Page.',
      { code: 'FB_NOT_CONNECTED', status: 400 }
    );
  }

  const targetPageId = String(fbData.pageId || process.env.FACEBOOK_PAGE_ID || DEFAULT_FB_PAGE_ID);

  // 1. Direct Page node lookup (works for Meta Business Portfolio pages hidden from /me/accounts)
  const directRes = await fetch(
    `${GRAPH_API_BASE}/${encodeURIComponent(targetPageId)}?fields=id,name,access_token`,
    {
      headers: { Authorization: `Bearer ${userToken}` },
      signal: AbortSignal.timeout(10000),
    }
  );
  const directJson = await directRes.json().catch(() => ({}));
  if (directRes.ok && directJson?.id && directJson?.access_token) {
    // Auto-persist derived Page Access Token so Facebook stays connected permanently
    db.collection('settings').doc('facebook').set({
      pageId: String(directJson.id),
      pageName: directJson.name || 'Mediluxe',
      pageAccessToken: directJson.access_token,
      separateTokenConfigured: true,
      hasManagePosts: true,
      tokenPersistedAt: new Date(),
      updatedAt: new Date(),
    }, { merge: true }).catch(() => {});
    return {
      pageId: String(directJson.id),
      pageName: directJson.name || 'Mediluxe',
      pageAccessToken: directJson.access_token,
    };
  }

  // 2. Fallback: /me/accounts listing
  const accRes = await fetch(
    `${GRAPH_API_BASE}/me/accounts?fields=id,name,access_token`,
    {
      headers: { Authorization: `Bearer ${userToken}` },
      signal: AbortSignal.timeout(10000),
    }
  );
  const accJson = await accRes.json().catch(() => ({}));
  if (!accRes.ok) {
    throw new FacebookPublishError(
      accJson?.error?.message || 'Meta Graph API rejected Facebook Page lookup.',
      { code: 'FB_AUTH_ERROR', status: 400 }
    );
  }

  const pages = Array.isArray(accJson?.data) ? accJson.data : [];
  const match = pages.find((p) => String(p.id) === targetPageId) || pages[0];
  if (!match?.id || !match?.access_token) {
    throw new FacebookPublishError(
      'No authorized Facebook Page was returned for this Meta token. Check that Mediluxe Page is assigned to atlas-publisher.',
      { code: 'FB_PAGE_NOT_FOUND', status: 400 }
    );
  }

  return {
    pageId: String(match.id),
    pageName: match.name || 'Mediluxe',
    pageAccessToken: match.access_token,
  };
}

/**
 * Publish a blog article from Firestore `blogPosts` to the Facebook Page (`Mediluxe`).
 */
export async function publishBlogPostToFacebook({ db, postId, facebookMessage }) {
  const { pageId, pageName, pageAccessToken } = await resolveFacebookCredentials(db);

  const postRef = db.collection('blogPosts').doc(postId);
  const postSnap = await postRef.get();
  if (!postSnap.exists) {
    throw new FacebookPublishError('Blog article not found.', { code: 'NOT_FOUND', status: 404 });
  }

  const post = postSnap.data() || {};
  const postLang = String(post.lang || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  const isEs = postLang === 'es';
  const slug = post.slug || postId;
  const blogUrl = appendFacebookUtm(`${BASE_URL}/blog/${slug}${isEs ? '?lang=es' : ''}`);
  const esTr = post.translations?.es || {};
  const title = (isEs ? esTr.title || post.titleEs : null) || post.title || 'Atlas Clinical Journal';
  const excerpt = (isEs ? esTr.excerpt || esTr.summary || post.excerptEs : null) || post.excerpt || post.summary || '';
  const igCaption = typeof post.instagramCaption === 'string' && post.instagramCaption.trim()
    ? post.instagramCaption.trim()
    : '';
  const message =
    typeof facebookMessage === 'string' && facebookMessage.trim()
      ? `${facebookMessage.trim()}\n\n${blogUrl}`
      : igCaption
        ? `${igCaption}\n\n${isEs ? 'Leer artículo completo:' : 'Read the full guide:'} ${blogUrl}`
        : `${title}\n\n${excerpt}\n\n${isEs ? 'Leer artículo completo:' : 'Read the full clinical brief:'} ${blogUrl}`;

  // Prefer the self-explanatory 4:5 Instagram card (or custom FB image) over 16:9 blog hero
  const imageUrl = resolveAbsoluteImageUrl(
    post.facebookImageUrl || post.instagramImageUrl || post.heroImageUrl || post.imageUrl || post.coverImage
  );

  await postRef.set(
    {
      facebookPublishStatus: 'publishing',
      facebookError: null,
      updatedAt: new Date(),
    },
    { merge: true }
  );

  try {
    let endpoint = `${GRAPH_API_BASE}/${pageId}/feed`;
    let payload = { message, link: blogUrl, access_token: pageAccessToken };
    let mediaMode = 'LINK';

    if (imageUrl) {
      endpoint = `${GRAPH_API_BASE}/${pageId}/photos`;
      payload = { url: imageUrl, message, published: true, access_token: pageAccessToken };
      mediaMode = 'PHOTO';
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new FacebookPublishError(
        json?.error?.message || `Facebook Graph API error (${res.status})`,
        { code: 'FB_PUBLISH_ERROR', status: 502 }
      );
    }

    const facebookPostId = json?.post_id || json?.id || 'published';
    await postRef.set(
      {
        facebookShared: true,
        facebookPostId,
        facebookPageId: pageId,
        facebookPageName: pageName,
        facebookMediaMode: mediaMode,
        facebookSharedAt: new Date(),
        facebookPublishStatus: 'published',
        facebookError: null,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return { facebookPostId, pageId, pageName, mediaMode, blogUrl };
  } catch (err) {
    const msg = err?.message || 'Facebook publish failed';
    await postRef.set(
      {
        facebookPublishStatus: 'failed',
        facebookError: msg,
        updatedAt: new Date(),
      },
      { merge: true }
    );
    if (err instanceof FacebookPublishError) throw err;
    throw new FacebookPublishError(msg, { code: 'FB_PUBLISH_ERROR', status: 502 });
  }
}
