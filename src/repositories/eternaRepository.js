/**
 * src/repositories/eternaRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client repository encapsulating ETERNA® API requests so UI components
 * never embed raw `fetch('/api/eterna/*')` calls directly.
 */
export const eternaRepository = {
  async askEternaAi(payload = {}) {
    const res = await fetch('/api/eterna/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && !data?.error, status: res.status, data };
  },
};
