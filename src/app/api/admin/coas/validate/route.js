import { NextResponse } from 'next/server';
import { z } from 'zod';
import { withApiHandler } from '@/lib/api/withApiHandler';
import { generateWithMultiProviderFallback } from '@/lib/ai/multiProviderRouter';
import { AI_TIER } from '@/lib/ai/geminiModelRouter';
import { validateCoaMetadata } from '@/lib/quotations/resolveQuoteCoaUrl';

export const runtime = 'nodejs';

const RequestSchema = z.object({
  pdfBase64: z.string().min(40),
  filename: z.string().max(200).optional(),
  expectedName: z.string().max(120).optional(),
  expectedCas: z.string().max(60).optional(),
  expectedSequence: z.string().max(300).optional(),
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

export const POST = withApiHandler(
  async ({ body }) => {
    const prompt = [
      'Extract exact fields from this Certificate of Analysis (CoA) PDF and return ONLY a single JSON object (no markdown, no explanation).',
      'Normalize dates to YYYY-MM-DD when unambiguous.',
      'JSON keys:',
      '{',
      '  "productName": string | null,',
      '  "casNumber": string | null,',
      '  "batchNumber": string | null,',
      '  "mfgDate": string | null,',
      '  "analysisDate": string | null,',
      '  "retestDate": string | null,',
      '  "purityPct": number | null,',
      '  "mw": number | null,',
      '  "sequence": string | null,',
      '  "issuer": string | null,',
      '  "dateFormatFooter": string | null',
      '}',
    ].join('\n');

    const aiRes = await generateWithMultiProviderFallback({
      tier: AI_TIER.VISION,
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: 'application/pdf',
                data: body.pdfBase64,
              },
            },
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
        expectedSequence: body.expectedSequence || null,
      },
      { minPurityPct: body.minPurityPct ?? 98.0 }
    );

    return NextResponse.json({
      filename: body.filename || null,
      extracted,
      validation,
    });
  },
  {
    requireAuth: true,
    requireRole: 'admin',
    schema: RequestSchema,
  }
);
