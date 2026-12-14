import { adminDb } from '@/lib/firebaseAdmin';

/**
 * Single source of truth for Zoho OAuth access tokens (server-side only).
 * Credentials come exclusively from environment variables
 * (ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET, ZOHO_REFRESH_TOKEN).
 * Tokens are cached in Firestore (zoho_token_cache) and in module memory.
 */

const TOKEN_URLS = [
  'https://accounts.zoho.com/oauth/v2/token',
  'https://accounts.zoho.me/oauth/v2/token',
];
const API_ORIGINS = [
  'https://www.zohoapis.com',
  'https://www.zohoapis.me',
];
const EXPIRY_MARGIN_MS = 5 * 60 * 1000;
const DEFAULT_SCOPE = 'ZohoBooks.fullaccess.all ZohoInventory.fullaccess.all';

let memoryToken = null; // { access_token, expires_at, api_domain }

function hasFullAccess(data) {
  return !data?.scope || data.scope.includes('fullaccess') || data.scope.includes('settings');
}

/**
 * @param {boolean} [forceRefresh=false] Skip caches and refresh via refresh_token.
 * @returns {Promise<string|null>}
 */
export async function getZohoAccessToken(forceRefresh = false) {
  if (!adminDb) return null;
  try {
    const now = Date.now();

    if (!forceRefresh && memoryToken && memoryToken.expires_at > now + EXPIRY_MARGIN_MS) {
      return memoryToken.access_token;
    }

    const cacheCol = adminDb.collection('zoho_token_cache');
    const snapV2 = await cacheCol.doc('access_token_v2').get();
    const dataV2 = snapV2.exists ? snapV2.data() : null;

    if (!forceRefresh && dataV2?.access_token && (dataV2.expires_at || 0) > now + EXPIRY_MARGIN_MS && hasFullAccess(dataV2)) {
      memoryToken = {
        access_token: dataV2.access_token,
        expires_at: dataV2.expires_at,
        api_domain: dataV2.api_domain || null,
      };
      return dataV2.access_token;
    }

    const snapV1 = await cacheCol.doc('access_token').get();
    const dataV1 = snapV1.exists ? snapV1.data() : null;

    let creds = null;
    if (!process.env.ZOHO_CLIENT_SECRET || !process.env.ZOHO_CLIENT_ID) {
      const snapCreds = await cacheCol.doc('credentials').get().catch(() => null);
      if (snapCreds?.exists) creds = snapCreds.data();
    }

    const refreshToken = dataV2?.refresh_token || dataV1?.refresh_token || process.env.ZOHO_REFRESH_TOKEN || creds?.refresh_token;
    const clientId = process.env.ZOHO_CLIENT_ID || creds?.client_id;
    const clientSecret = process.env.ZOHO_CLIENT_SECRET || creds?.client_secret;

    if (refreshToken && clientId && clientSecret) {
      const params = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
      });

      const preferredTokenUrl = dataV2?.oauth_origin ? `${dataV2.oauth_origin}/oauth/v2/token` : null;
      const orderedUrls = preferredTokenUrl
        ? [preferredTokenUrl, ...TOKEN_URLS.filter((u) => u !== preferredTokenUrl)]
        : TOKEN_URLS;

      for (const tokenUrl of orderedUrls) {
        try {
          const resp = await fetch(tokenUrl, {
            method: 'POST',
            body: params,
            signal: AbortSignal.timeout(8000),
          });
          const refreshed = await resp.json().catch(() => ({}));
          if (refreshed.access_token) {
            const expiresAt = now + (refreshed.expires_in || 3600) * 1000;
            const oauthOrigin = new URL(tokenUrl).origin;
            const payload = {
              access_token: refreshed.access_token,
              refresh_token: refreshToken,
              expires_at: expiresAt,
              updated_at: now,
              refreshed_at: now,
              scope: refreshed.scope || DEFAULT_SCOPE,
              api_domain: refreshed.api_domain || dataV2?.api_domain || null,
              oauth_origin: oauthOrigin,
            };
            await cacheCol.doc('access_token_v2').set(payload, { merge: true });
            await cacheCol.doc('access_token').set(payload, { merge: true });
            memoryToken = {
              access_token: refreshed.access_token,
              expires_at: expiresAt,
              api_domain: payload.api_domain,
            };
            return refreshed.access_token;
          }
        } catch (oauthErr) {
          console.warn(`[zohoClient] OAuth refresh attempt failed for ${tokenUrl}:`, oauthErr.message);
        }
      }
    } else {
      console.warn('[zohoClient] Missing ZOHO_CLIENT_ID / ZOHO_CLIENT_SECRET / ZOHO_REFRESH_TOKEN');
    }

    if (!forceRefresh) return dataV2?.access_token || dataV1?.access_token || null;
  } catch (err) {
    console.warn('[zohoClient] Token error:', err.message);
  }
  return null;
}

/**
 * Performs a resilient Zoho Bigin REST API request (supports v2 primary + v1 fallback,
 * regional .com / .me origins, and single automatic 401 token refresh).
 *
 * @param {string} path Relative path under /bigin/v{1|2}, e.g. '/Contacts/search?email=...'
 * @param {object} [options]
 * @param {string} [options.method='GET']
 * @param {object|string} [options.body]
 * @param {'v2'|'v1'} [options.version='v2']
 * @param {boolean} [options.fallbackToV1=true]
 * @param {number} [options.timeoutMs=10000]
 * @returns {Promise<{ ok: boolean, status: number, data: any, version: string, origin: string }>}
 */
export async function biginRequest(path, options = {}) {
  const {
    method = 'GET',
    body = undefined,
    version = 'v2',
    fallbackToV1 = true,
    timeoutMs = 10000,
  } = options;

  let accessToken = await getZohoAccessToken(false);
  if (!accessToken) {
    throw new Error('No active Zoho OAuth access token found in system cache');
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const preferredOrigin = memoryToken?.api_domain;
  const origins = preferredOrigin
    ? [preferredOrigin, ...API_ORIGINS.filter((o) => o !== preferredOrigin)]
    : API_ORIGINS;
  const versions = version === 'v2' && fallbackToV1 ? ['v2', 'v1'] : [version];

  let refreshedOnce = false;
  let lastResult = { ok: false, status: 500, data: null, version, origin: origins[0] };

  for (const ver of versions) {
    // Map v2 'Pipelines' <-> v1 'Deals' automatically if falling back to v1
    const versionedPath =
      ver === 'v1' ? normalizedPath.replace(/^\/Pipelines(\b)/, '/Deals$1') : normalizedPath;

    for (const origin of origins) {
      const url = `${origin}/bigin/${ver}${versionedPath}`;
      const headers = {
        Authorization: `Zoho-oauthtoken ${accessToken}`,
      };
      let serializedBody;
      if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        serializedBody = typeof body === 'string' ? body : JSON.stringify(body);
      }

      try {
        let res = await fetch(url, {
          method,
          headers,
          body: serializedBody,
          signal: AbortSignal.timeout(timeoutMs),
        });

        if (res.status === 401 && !refreshedOnce) {
          refreshedOnce = true;
          const freshToken = await getZohoAccessToken(true);
          if (freshToken) {
            accessToken = freshToken;
            headers.Authorization = `Zoho-oauthtoken ${freshToken}`;
            res = await fetch(url, {
              method,
              headers,
              body: serializedBody,
              signal: AbortSignal.timeout(timeoutMs),
            });
          }
        }

        if (res.status === 204) {
          return { ok: true, status: 204, data: null, version: ver, origin };
        }

        const text = await res.text().catch(() => '');
        let parsed = null;
        if (text) {
          try {
            parsed = JSON.parse(text);
          } catch {
            parsed = { raw: text };
          }
        }

        lastResult = { ok: res.ok, status: res.status, data: parsed, version: ver, origin };

        if (res.ok) {
          return lastResult;
        }

        // If 404 (not found in this DC) or scope/version mismatch, allow fallback to next origin/version
        const code = parsed?.code || '';
        const canRetryAnother =
          res.status === 404 ||
          res.status === 401 ||
          code === 'OAUTH_SCOPE_MISMATCH' ||
          code === 'INVALID_URL_PATTERN';
        if (!canRetryAnother) {
          return lastResult;
        }
      } catch (err) {
        lastResult = { ok: false, status: 502, data: { error: err.message }, version: ver, origin };
      }
    }
  }

  return lastResult;
}

/**
 * Fetch the authoritative bill PDF from Zoho Books.
 * @returns {Promise<Response>}
 */
export async function fetchBillPdf(billId, orgId) {
  const accessToken = await getZohoAccessToken();
  if (!accessToken) return null;
  const url = `https://www.zohoapis.com/books/v3/bills/${encodeURIComponent(billId)}?organization_id=${orgId}&accept=pdf`;
  return fetch(url, { headers: { Authorization: `Zoho-oauthtoken ${accessToken}` } });
}
