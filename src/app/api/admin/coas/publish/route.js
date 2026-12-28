import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { generateWithMultiProviderFallback } from '@/lib/ai/multiProviderRouter';
import { AI_TIER } from '@/lib/ai/geminiModelRouter';
import { validateCoaMetadata } from '@/lib/quotations/resolveQuoteCoaUrl';
import {
  archiveAndPublishCoaRecordServer,
  getCoaRecordServer,
} from '@/repositories/coaRepository.server';

export const runtime = 'nodejs';

const PublishCoaSchema = z.object({
  key: z.string().min(2).max(60),
  pdfBase64: z.string().min(40),
  filename: z.string().max(200).optional(),
  force: z.boolean().optional(),
  minPurityPct: z.number().min(50).max(100).optional(),
});

function extractJsonObject(rawText) {
  const cleaned = String(rawText || '')
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end <= start) {
    throw new Error('Model did not return valid JSON');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

/**
 * Admin-only atomic CoA update pipeline (zero-deploy propagation):
 *   1. Extracts metadata from the uploaded PDF via multi-provider AI (VISION tier)
 *   2. Validates dates, sequence & purity deterministically (`validateCoaMetadata`)
 *   3. Blocks auto-publication on critical QA defects unless `force: true`
 *   4. Archives the previous record into `coa_records/{key}/history`
 *   5. Uploads the new versioned PDF to public Storage
 *   6. Updates `coa_records/{key}`, invalidates RAM cache, and revalidates quote routes
 */
export const POST = withApiHandler(
  async ({ body, session }) => {
    const existing = await getCoaRecordServer(body.key);
    const prompt = [
      'Extract exact fields from this Certificate of Analysis (CoA) PDF and return ONLY a single JSON object (no markdown).',
      'Normalize dates to YYYY-MM-DD when unambiguous.',
      'Keys: productName, casNumber, batchNumber, mfgDate, analysisDate, retestDate, purityPct, mw, sequence, issuer.',
    ].join('\n');

    const aiRes = await generateWithMultiProviderFallback({
      tier: AI_TIER.VISION,
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { inlineData: { mimeType: 'application/pdf', data: body.pdfBase64 } },
          ],
        },
      ],
      temperature: 0.0,
      maxTokens: 700,
    });

    if (!aiRes?.text) {
      return NextResponse.json(
        { error: 'CoA extraction service unavailable', serviceUnavailable: true },
        { status: 503 }
      );
    }

    const extracted = extractJsonObject(aiRes.text);
    const validation = validateCoaMetadata(
      {
        mfgDate: extracted.mfgDate,
        analysisDate: extracted.analysisDate,
        retestDate: extracted.retestDate,
        purityPct: extracted.purityPct,
        sequence: extracted.sequence,
        expectedSequence: existing?.expectedSequence || null,
      },
      { minPurityPct: body.minPurityPct ?? 98.0 }
    );

    if (!validation.isValid && !body.force) {
      return NextResponse.json(
        {
          published: false,
          blockedByQaGate: true,
          extracted,
          validation,
          message: 'Critical QA validation issues detected. Reissue from lab or pass force: true to override.',
        },
        { status: 422 }
      );
    }

    const pdfBuffer = Buffer.from(body.pdfBase64, 'base64');
    const result = await archiveAndPublishCoaRecordServer({
      key: body.key,
      pdfBuffer,
      extracted,
      validation,
      actor: session?.email || 'admin',
    });

    // Trigger immediate Next.js ISR revalidation on quote pages
    try {
      revalidatePath('/b2b/quotes/magenta/[quoteId]', 'page');
      revalidatePath('/b2b/quotes/sample');
    } catch {
      // non-fatal outside Next request context
    }

    return NextResponse.json({
      published: true,
      filename: body.filename || null,
      extracted,
      validation,
      ...result,
    });
  },
  {
    requireAuth: true,
    requireRole: 'admin',
    schema: PublishCoaSchema,
  }
);
