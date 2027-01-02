import { z } from 'zod';

const eternaAiRequestSchema = z.object({
  question: z.string().trim().min(1).max(600),
  lang: z.enum(['en', 'es']).optional().default('en'),
  activeModule: z.string().max(40).nullable().optional(),
  activeView: z.string().max(40).nullable().optional(),
  audience: z.enum(['b2b', 'b2c']).nullable().optional(),
});

const eternaAiResponseSchema = z.object({
  answer: z.string().optional(),
  provider: z.string().optional(),
  fallback: z.boolean().optional(),
  error: z.string().optional(),
});

/**
 * src/repositories/eternaRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client repository encapsulating ETERNA® API requests with Zod validation
 * so UI components never embed raw `fetch('/api/eterna/*')` calls directly.
 */
export const eternaRepository = {
  async askEternaAi(payload = {}) {
    const parsedReq = eternaAiRequestSchema.safeParse(payload);
    if (!parsedReq.success) {
      return { ok: false, status: 400, data: { error: 'Invalid question payload' } };
    }

    const res = await fetch('/api/eterna/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsedReq.data),
    });
    const raw = await res.json().catch(() => ({}));
    const parsedRes = eternaAiResponseSchema.safeParse(raw);
    const data = parsedRes.success ? parsedRes.data : {};
    return { ok: res.ok && !data?.error, status: res.status, data };
  },
};
