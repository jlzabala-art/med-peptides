/**
 * fetchJson — Resilient client-side JSON fetch helper
 * ─────────────────────────────────────────────────────────────────────────────
 * Never calls `res.json()` blindly. Reads the body as text first so that
 * HTML error pages (Hosting/Cloud Run 502/504 timeouts, Next.js error pages)
 * surface as a human-readable error instead of the cryptic
 * "Unexpected token '<' … is not valid JSON".
 *
 * Resolves with the parsed payload when `res.ok` and `payload.ok !== false`.
 * Rejects with an Error carrying `status`, `code` and `payload` otherwise.
 */

const STATUS_HINTS = {
  401: 'Your session has expired. Please sign in again.',
  403: 'You do not have permission to perform this action.',
  404: 'The requested resource was not found.',
  413: 'The request is too large.',
  429: 'Too many requests. Please wait a moment and retry.',
  500: 'Internal server error.',
  502: 'The server did not respond correctly (bad gateway). Please retry in a few seconds.',
  503: 'Service temporarily unavailable. Please retry in a few seconds.',
  504: 'The server took too long to respond (timeout). The operation may still complete — check the status in a moment.',
};

export class FetchJsonError extends Error {
  constructor(message, { status = 0, code = null, payload = null } = {}) {
    super(message);
    this.name = 'FetchJsonError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export async function readJsonSafe(res) {
  let text;
  try {
    text = await res.text();
  } catch {
    text = '';
  }
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return null; // Non-JSON body (HTML error page, plain text, …)
  }
}

export async function fetchJson(url, options = {}) {
  let res;
  try {
    res = await fetch(url, options);
  } catch {
    throw new FetchJsonError(
      'Network error: could not reach the server. Check your connection and retry.',
      { status: 0, code: 'NETWORK_ERROR' }
    );
  }

  const payload = await readJsonSafe(res);

  if (payload === null) {
    const hint = STATUS_HINTS[res.status] || `Unexpected server response (HTTP ${res.status}).`;
    throw new FetchJsonError(`${hint} [HTTP ${res.status}]`, {
      status: res.status,
      code: res.status === 504 ? 'TIMEOUT' : 'NON_JSON_RESPONSE',
    });
  }

  if (!res.ok || payload.ok === false) {
    const message = payload.error || STATUS_HINTS[res.status] || `Request failed (HTTP ${res.status}).`;
    throw new FetchJsonError(message, { status: res.status, code: payload.code || null, payload });
  }

  return payload;
}

export default fetchJson;
