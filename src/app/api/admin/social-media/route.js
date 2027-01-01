import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

function toIso(val) {
  if (!val) return null;
  if (typeof val.toDate === 'function') return val.toDate().toISOString();
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function computeLinkedInStatus(data) {
  if (!data || !data.accessToken) {
    return {
      connected: false,
      hasAccessToken: false,
      hasRefreshToken: false,
      isExpired: false,
      isExpiringSoon: false,
      daysRemaining: null,
      expiresAt: null,
      updatedAt: null,
      urn: null,
      memberName: null,
      autopilot: data?.autopilot !== false,
      postLang: data?.postLang === 'es' ? 'es' : 'en',
    };
  }

  const expiresIso = toIso(data.expiresAt);
  const updatedIso = toIso(data.updatedAt);
  const now = Date.now();
  const expiresMs = expiresIso ? new Date(expiresIso).getTime() : null;
  const rawDays = expiresMs !== null ? Math.ceil((expiresMs - now) / (1000 * 60 * 60 * 24)) : null;
  const isExpired = rawDays !== null ? rawDays <= 0 : false;
  const isExpiringSoon = rawDays !== null ? rawDays > 0 && rawDays <= 7 : false;

  return {
    connected: !isExpired,
    hasAccessToken: true,
    hasRefreshToken: Boolean(data.refreshToken),
    isExpired,
    isExpiringSoon,
    daysRemaining: rawDays,
    expiresAt: expiresIso,
    updatedAt: updatedIso,
    urn: data.urn || null,
    memberName: data.memberName || null,
    autopilot: data.autopilot !== false,
    postLang: data.postLang === 'es' ? 'es' : 'en',
  };
}

function computeInstagramStatus(data) {
  if (!data || !data.accessToken || !data.igUserId) {
    return {
      connected: false,
      hasAccessToken: Boolean(data?.accessToken),
      isExpired: false,
      isExpiringSoon: false,
      daysRemaining: null,
      expiresAt: null,
      updatedAt: toIso(data?.updatedAt),
      igUserId: data?.igUserId || null,
      username: data?.username || 'mediluxegulf',
      autopilot: data?.autopilot !== false,
    };
  }

  const expiresIso = toIso(data.expiresAt);
  const updatedIso = toIso(data.updatedAt);
  const now = Date.now();
  const expiresMs = expiresIso ? new Date(expiresIso).getTime() : null;
  const rawDays = expiresMs !== null ? Math.ceil((expiresMs - now) / (1000 * 60 * 60 * 24)) : null;
  const isExpired = rawDays !== null ? rawDays <= 0 : false;
  const isExpiringSoon = rawDays !== null ? rawDays > 0 && rawDays <= 7 : false;

  return {
    connected: !isExpired,
    hasAccessToken: true,
    isExpired,
    isExpiringSoon,
    daysRemaining: rawDays,
    expiresAt: expiresIso,
    updatedAt: updatedIso,
    igUserId: data.igUserId,
    username: data.username || 'mediluxegulf',
    autopilot: data.autopilot !== false,
  };
}

export const GET = withApiHandler(
  async ({ db }) => {
    const [liSnap, igSnap, postsSnap] = await Promise.all([
      db.collection('settings').doc('linkedin').get(),
      db.collection('settings').doc('instagram').get(),
      db.collection('blogPosts').limit(150).get(),
    ]);

    const linkedinStatus = computeLinkedInStatus(liSnap.exists ? liSnap.data() : null);
    const instagramStatus = computeInstagramStatus(igSnap.exists ? igSnap.data() : null);

    const posts = postsSnap.docs.map((doc) => {
      const b = doc.data() || {};
      const blogPublished = b.status === 'published' || b.publishToBlog === true;
      const linkedInShared = b.linkedInShared === true;
      const instagramShared = b.instagramShared === true;
      return {
        id: doc.id,
        title: b.title || 'Untitled Article',
        slug: b.slug || doc.id,
        author: b.author || 'Atlas Health Team',
        category: b.category || 'Clinical Research',
        excerpt: b.excerpt || b.summary || '',
        tags: Array.isArray(b.tags) ? b.tags : [],
        heroImageUrl: b.heroImageUrl || b.imageUrl || '',
        publishDate: b.publishDate || null,
        createdAt: toIso(b.createdAt),
        updatedAt: toIso(b.updatedAt),
        status: blogPublished ? 'published' : 'draft',
        publishToBlog: blogPublished,
        publishToLinkedIn: b.publishToLinkedIn === true,
        linkedInShared,
        linkedInPostId: b.linkedInPostId || null,
        linkedInSharedAt: toIso(b.linkedInSharedAt),
        linkedInScheduledAt: toIso(b.linkedInScheduledAt),
        linkedinPost: b.linkedinPost || b.linkedInDraft || '',
        linkedinTone: b.linkedinTone || null,
        linkedInMediaMode: b.linkedInMediaMode || null,
        linkedInPublishStatus: b.linkedInPublishStatus || (linkedInShared ? 'published' : null),
        linkedInError: b.linkedInError || null,
        publishToInstagram: b.publishToInstagram === true,
        instagramShared,
        instagramMediaId: b.instagramMediaId || null,
        instagramImageUrl: b.instagramImageUrl || '',
        instagramSharedAt: toIso(b.instagramSharedAt),
        instagramScheduledAt: toIso(b.instagramScheduledAt),
        facebookShared: b.facebookShared === true,
        facebookPostId: b.facebookPostId || null,
        facebookPageId: b.facebookPageId || null,
        facebookSharedAt: toIso(b.facebookSharedAt),
        facebookScheduledAt: toIso(b.facebookScheduledAt),
        facebookPublishStatus: b.facebookPublishStatus || (b.facebookShared === true ? 'published' : null),
        facebookError: b.facebookError || null,
        instagramCaption: b.instagramCaption || '',
        instagramStyle: b.instagramStyle || null,
        instagramPublishStatus: b.instagramPublishStatus || (instagramShared ? 'published' : null),
        instagramError: b.instagramError || null,
        lang: b.lang || 'en',
        pillar: b.pillar || null,
        hasBodyMdx: Boolean(b.bodyMdx),
        translations: b.translations?.es
          ? {
              es: {
                title: b.translations.es.title || '',
                excerpt: b.translations.es.excerpt || '',
              },
            }
          : undefined,
        views: Number(b.views) || 0,
      };
    });

    const kpis = {
      total: posts.length,
      publishedBlog: posts.filter((p) => p.publishToBlog).length,
      sharedLinkedIn: posts.filter((p) => p.linkedInShared).length,
      readyInQueue: posts.filter((p) => !p.linkedInShared).length,
      copyReady: posts.filter((p) => !p.linkedInShared && p.linkedinPost.trim()).length,
      failed: posts.filter((p) => p.linkedInPublishStatus === 'failed').length,
      sharedInstagram: posts.filter((p) => p.instagramShared).length,
      readyInstagramQueue: posts.filter((p) => p.publishToBlog && !p.instagramShared && Boolean(p.heroImageUrl)).length,
      instagramCopyReady: posts.filter((p) => !p.instagramShared && p.instagramCaption.trim()).length,
      instagramFailed: posts.filter((p) => p.instagramPublishStatus === 'failed').length,
    };

    return NextResponse.json({
      ok: true,
      linkedinStatus,
      instagramStatus,
      kpis,
      posts,
    });
  },
  { auth: 'admin', requireDb: true }
);

// NOTE: withApiHandler passes the already-parsed JSON body as `body` and the
// query string as `searchParams`. There is NO `request` key — destructuring it
// produced "Cannot read properties of undefined (reading 'json')".
export const PATCH = withApiHandler(
  async ({ body: rawBody, db }) => {
    const body = rawBody || {};
    const { action } = body;

    if (action === 'updateSettings') {
      const updates = { updatedSettingsAt: new Date() };
      if (typeof body.autopilot === 'boolean') updates.autopilot = body.autopilot;
      if (body.postLang === 'en' || body.postLang === 'es') updates.postLang = body.postLang;

      await db.collection('settings').doc('linkedin').set(updates, { merge: true });
      const fresh = await db.collection('settings').doc('linkedin').get();
      return NextResponse.json({
        ok: true,
        linkedinStatus: computeLinkedInStatus(fresh.exists ? fresh.data() : null),
      });
    }

    if (action === 'updateInstagramSettings' || action === 'connectInstagram') {
      const existingSnap = await db.collection('settings').doc('instagram').get();
      const existing = existingSnap.exists ? existingSnap.data() || {} : {};
      const updates = { updatedAt: new Date() };
      if (typeof body.autopilot === 'boolean') updates.autopilot = body.autopilot;
      if (typeof body.username === 'string' && body.username.trim()) {
        updates.username = body.username.trim().replace(/^@/, '');
      }

      const igUserId = String(body.igUserId || existing.igUserId || '').trim();
      const accessToken = String(body.accessToken || existing.accessToken || '').trim();

      if (action === 'connectInstagram') {
        if (!igUserId || !accessToken) {
          return NextResponse.json({ ok: false, error: 'IG User ID and Meta Long-Lived Access Token are required.' }, { status: 400 });
        }
        const verifyRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igUserId)}?fields=id,username&access_token=${encodeURIComponent(accessToken)}`
        );
        const verifyData = await verifyRes.json().catch(() => ({}));
        if (!verifyRes.ok || !verifyData.id) {
          const msg = verifyData?.error?.message || 'Meta Graph API rejected the Instagram User ID or Access Token.';
          return NextResponse.json({ ok: false, error: msg }, { status: 400 });
        }
        updates.igUserId = String(verifyData.id);
        updates.accessToken = accessToken;
        updates.username = verifyData.username || updates.username || 'mediluxegulf';
        updates.expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
        if (typeof body.appId === 'string' && body.appId.trim()) updates.appId = body.appId.trim();
        if (typeof body.appSecret === 'string' && body.appSecret.trim()) updates.appSecret = body.appSecret.trim();
      }

      await db.collection('settings').doc('instagram').set(updates, { merge: true });
      const freshIg = await db.collection('settings').doc('instagram').get();
      return NextResponse.json({
        ok: true,
        instagramStatus: computeInstagramStatus(freshIg.exists ? freshIg.data() : null),
      });
    }

    if (action === 'disconnectInstagram') {
      await db.collection('settings').doc('instagram').set(
        { accessToken: null, updatedAt: new Date() },
        { merge: true }
      );
      const freshIg = await db.collection('settings').doc('instagram').get();
      return NextResponse.json({
        ok: true,
        instagramStatus: computeInstagramStatus(freshIg.exists ? freshIg.data() : null),
      });
    }

    if (action === 'updatePost') {
      const { postId } = body;
      if (!postId || typeof postId !== 'string') {
        return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
      }
      const updates = { updatedAt: new Date() };
      if (typeof body.publishToBlog === 'boolean') {
        updates.publishToBlog = body.publishToBlog;
        updates.status = body.publishToBlog ? 'published' : 'draft';
      }
      if (typeof body.linkedinPost === 'string') {
        updates.linkedinPost = body.linkedinPost.trim();
        updates.linkedinCopyEditedAt = new Date();
      }
      if (typeof body.instagramCaption === 'string') {
        updates.instagramCaption = body.instagramCaption.trim();
        updates.instagramCopyEditedAt = new Date();
      }
      if (body.resetPublishStatus === true) {
        updates.linkedInPublishStatus = null;
        updates.linkedInError = null;
      }
      if (body.resetInstagramStatus === true) {
        updates.instagramPublishStatus = null;
        updates.instagramError = null;
      }
      await db.collection('blogPosts').doc(postId).set(updates, { merge: true });
      return NextResponse.json({ ok: true, postId, updates });
    }

    return NextResponse.json({ ok: false, error: 'Unsupported action' }, { status: 400 });
  },
  { auth: 'admin', requireDb: true }
);

export const DELETE = withApiHandler(
  async ({ searchParams, db }) => {
    const postId = searchParams.get('postId');
    if (!postId) {
      return NextResponse.json({ ok: false, error: 'Missing postId' }, { status: 400 });
    }
    await db.collection('blogPosts').doc(postId).delete();
    return NextResponse.json({ ok: true, deleted: postId });
  },
  { auth: 'admin', requireDb: true }
);
