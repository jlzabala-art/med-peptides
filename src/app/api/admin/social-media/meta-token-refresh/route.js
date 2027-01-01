import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';

export const dynamic = 'force-dynamic';

/**
 * POST /api/admin/social-media/meta-token-refresh
 * Exchanges the stored Meta long-lived User Token for a fresh 60-day token
 * using `appId` + `appSecret` stored in `settings/instagram` (or env vars).
 * Safe to invoke from Admin UI or a monthly Cloud Scheduler job.
 */
export const POST = withApiHandler(
  async ({ db }) => {
    const igRef = db.collection('settings').doc('instagram');
    const igSnap = await igRef.get();
    const ig = igSnap.exists ? igSnap.data() || {} : {};

    const currentToken = ig.accessToken;
    const appId = ig.appId || process.env.META_APP_ID || '';
    const appSecret = ig.appSecret || process.env.META_APP_SECRET || '';

    if (!currentToken) {
      return NextResponse.json({ ok: false, error: 'No Meta token found in settings/instagram.' }, { status: 400 });
    }
    if (!appId || !appSecret) {
      return NextResponse.json(
        { ok: false, skipped: true, reason: 'Add Meta App ID & App Secret in Instagram Settings to enable automatic monthly refresh.' },
        { status: 200 }
      );
    }

    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: String(appId),
      client_secret: String(appSecret),
      fb_exchange_token: String(currentToken),
    });
    const res = await fetch(`${GRAPH_API_BASE}/oauth/access_token?${params.toString()}`, {
      signal: AbortSignal.timeout(10000),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.access_token) {
      return NextResponse.json(
        { ok: false, error: json?.error?.message || `Meta token refresh failed (${res.status})` },
        { status: 502 }
      );
    }

    const expiresInSec = Number(json.expires_in) || 60 * 86400;
    const expiresAt = new Date(Date.now() + expiresInSec * 1000);

    await igRef.set(
      {
        accessToken: json.access_token,
        expiresAt,
        lastRefreshedAt: new Date(),
        updatedAt: new Date(),
      },
      { merge: true }
    );

    return NextResponse.json({
      ok: true,
      refreshed: true,
      expiresAt: expiresAt.toISOString(),
      daysRemaining: Math.round(expiresInSec / 86400),
    });
  },
  { auth: 'admin', requireDb: true }
);
