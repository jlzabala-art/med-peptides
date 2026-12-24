import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { generateWithMultiProviderFallback } from '@/lib/ai/multiProviderRouter';
import { ingestInboundQuoteEmailServer } from '@/repositories/quotationRepository.server';

const InboundEmailSchema = z.object({
  messageId: z.string().max(300).optional().default(''),
  from: z.string().max(300).optional().default(''),
  to: z.string().max(300).optional().default('jose+quotes@mediluxeme.com'),
  subject: z.string().max(500).optional().default(''),
  text: z.string().min(3).max(50000),
  forceDirection: z.enum(['client_rfq', 'supplier_quote', '']).optional().default(''),
});

/**
 * Simple deterministic fallback parser used only if AI providers are unavailable.
 * Extracts lines like "Cartalax 10g" or "Cartalax: 10 g - $2500".
 */
function fallbackParseEmail(text = '', forceDirection = '') {
  const lines = String(text || '').split(/\r?\n/);
  const items = [];
  for (const line of lines) {
    const m = line.match(/^\s*[-*•]?\s*([A-Za-z][A-Za-z0-9\-\s()]{1,40}?)\s*[:|\t\-]?\s*(\d+(?:\.\d+)?)\s*(?:g|gr|grams)\b(?:\s*[^\d$€]{0,12}[\$€]?\s*(\d+(?:[.,]\d+)?))?/i);
    if (m) {
      const unitPrice = m[3] ? Number(m[3].replace(',', '.')) : undefined;
      items.push({
        rawName: m[1].trim(),
        quantityGrams: Number(m[2]),
        ...(Number.isFinite(unitPrice) && unitPrice > 0 ? { unitPriceUsd: unitPrice } : {}),
      });
    }
  }
  const hasPrices = items.some((it) => Number(it.unitPriceUsd || 0) > 0);
  const direction = forceDirection || (hasPrices ? 'supplier_quote' : 'client_rfq');
  return { direction, entityName: '', externalRef: '', items, currency: 'USD', notes: '', confidence: items.length > 0 ? 0.8 : 0.4 };
}

export const POST = withApiHandler(
  async ({ req, body, db }) => {
    const configuredSecret = process.env.INBOUND_EMAIL_WEBHOOK_SECRET || '';
    const headerSecret = req.headers.get('x-webhook-secret') || '';
    const secretOk = Boolean(configuredSecret && headerSecret && headerSecret === configuredSecret);
    const isAdmin = await isAdminServerSession();

    if (!secretOk && !isAdmin) {
      return { status: 401, data: { error: 'Unauthorized: valid x-webhook-secret or Admin session required' } };
    }

    let parsed = null;
    try {
      const prompt = [
        'Classify this forwarded B2B pharmaceutical/peptide email and extract line items as STRICT JSON only (no markdown).',
        'JSON schema: {"direction":"client_rfq"|"supplier_quote"|"unknown","entityName":string,"externalRef":string,"currency":"USD"|"EUR","notes":string,"confidence":number,"items":[{"rawName":string,"quantityGrams":number,"unitPriceUsd":number|null}]}',
        `Force direction if non-empty: "${body.forceDirection || ''}"`,
        `From: ${body.from}`,
        `Subject: ${body.subject}`,
        `Body:\n${body.text.slice(0, 8000)}`,
      ].join('\n\n');

      const aiRes = await generateWithMultiProviderFallback({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: { responseMimeType: 'application/json', temperature: 0.1 },
      });
      const rawJson = String(aiRes?.text || '').replace(/```json|```/g, '').trim();
      parsed = JSON.parse(rawJson);
      if (body.forceDirection) parsed.direction = body.forceDirection;
    } catch {
      parsed = fallbackParseEmail(body.text, body.forceDirection);
    }

    const result = await ingestInboundQuoteEmailServer(parsed, {
      rawMeta: {
        messageId: body.messageId,
        from: body.from,
        to: body.to,
        subject: body.subject,
        text: body.text,
      },
      db,
    });

    return result;
  },
  {
    auth: 'public',
    requireDb: true,
    bodySchema: InboundEmailSchema,
    allowEmptyBody: false,
    rateLimit: { limit: 30, windowMs: 60_000, keyPrefix: 'inbound_quote_email' },
  }
);
