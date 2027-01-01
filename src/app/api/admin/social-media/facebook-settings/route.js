import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';
const DEFAULT_FB_PAGE_ID = '110754161447905';

export const dynamic = 'force-dynamic';

async function inspectMetaToken(token, pageId) {
  if (!token) return { valid: false, permissions: [], hasManagePosts: false, pageName: null, error: 'No token' };
  try {
    const [permRes, pageRes] = await Promise.all([
      fetch(`${GRAPH_API_BASE}/me/permissions?access_token=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(8000) }),
      fetch(`${GRAPH_API_BASE}/${encodeURIComponent(pageId)}?fields=id,name&access_token=${encodeURIComponent(token)}`, { signal: AbortSignal.timeout(8000) }),
    ]);
    const permJson = await permRes.json().catch(() => ({}));
    const pageJson = await pageRes.json().catch(() => ({}));
    const permissions = Array.isArray(permJson?.data)
      ? permJson.data.filter((p) => p.status === 'granted').map((p) => p.permission)
      : [];
    const hasManagePosts = permissions.includes('pages_manage_posts');
    const pageReachable = pageRes.ok && Boolean(pageJson?.id);
    return {
      valid: pageReachable,
      pageName: pageJson?.name || null,
      permissions,
      hasManagePosts,
      error: pageReachable ? null : (pageJson?.error?.message || 'Cannot read Facebook Page with this token'),
    };
  } catch (err) {
    return { valid: false, permissions: [], hasManagePosts: false, pageName: null, error: err?.message || 'Network error' };
  }
}

export const GET = withApiHandler(
  async ({ db }) => {
    const [fbSnap, igSnap] = await Promise.all([
      db.collection('settings').doc('facebook').get(),
      db.collection('settings').doc('instagram').get(),
    ]);
    const fb = fbSnap.exists ? fbSnap.data() || {} : {};
    const ig = igSnap.exists ? igSnap.data() || {} : {};
    const pageId = String(fb.pageId || DEFAULT_FB_PAGE_ID);
    const hasSeparateToken = Boolean(fb.pageAccessToken || fb.accessToken);
    const effectiveToken = fb.pageAccessToken || fb.accessToken || ig.accessToken || '';

    const check = effectiveToken ? await inspectMetaToken(effectiveToken, pageId) : null;
    // Page Access Tokens do not support /me/permissions in Graph API; trust ONLY if live Graph API check passes
    const isPersistedPageToken = Boolean(fb.pageAccessToken);
    const hasManagePosts =
      Boolean(check?.valid) &&
      (Boolean(check?.hasManagePosts) || (isPersistedPageToken && fb.hasManagePosts !== false));
    const isExpired = Boolean(check && !check.valid && /expired|190|463/i.test(String(check.error || '')));
    return NextResponse.json({
      ok: true,
      pageId,
      pageName: fb.pageName || check?.pageName || 'Mediluxe',
      hasSeparateToken,
      isPermanentPageToken: isPersistedPageToken && Boolean(check?.valid),
      expired: isExpired,
      usingFallbackInstagramToken: !hasSeparateToken && Boolean(ig.accessToken),
      hasManagePosts,
      permissions: check?.permissions || (hasManagePosts ? ['pages_manage_posts'] : []),
      pageReachable: Boolean(check?.valid),
      error: check?.error || null,
    });
  },
  { auth: 'admin', requireDb: true }
);

export const POST = withApiHandler(
  async ({ body, db }) => {
    const rawPageId = String(body?.pageId || DEFAULT_FB_PAGE_ID).trim();
    const rawPageName = String(body?.pageName || 'Mediluxe').trim() || 'Mediluxe';
    const rawToken = String(body?.pageAccessToken || body?.accessToken || '').trim();

    if (!/^\d{6,25}$/.test(rawPageId)) {
      return NextResponse.json({ ok: false, error: 'Facebook Page ID must be numeric (e.g. 110754161447905).' }, { status: 400 });
    }
    if (!rawToken) {
      return NextResponse.json({ ok: false, error: 'Please provide a Facebook Page or User Access Token.' }, { status: 400 });
    }

    const check = await inspectMetaToken(rawToken, rawPageId);
    if (!check.valid) {
      return NextResponse.json({ ok: false, error: check.error || 'Token could not access the specified Facebook Page.' }, { status: 422 });
    }

    // Store strictly in settings/facebook — NEVER touch settings/instagram
    await db.collection('settings').doc('facebook').set(
      {
        pageId: rawPageId,
        pageName: check.pageName || rawPageName,
        accessToken: rawToken,
        pageAccessToken: body?.isPageToken ? rawToken : null,
        separateTokenConfigured: true,
        permissions: check.permissions,
        hasManagePosts: check.hasManagePosts,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return NextResponse.json({
      ok: true,
      pageId: rawPageId,
      pageName: check.pageName || rawPageName,
      hasSeparateToken: true,
      hasManagePosts: check.hasManagePosts,
      permissions: check.permissions,
    });
  },
  { auth: 'admin', requireDb: true }
);
