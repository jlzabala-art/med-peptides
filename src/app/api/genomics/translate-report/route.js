import { NextResponse } from 'next/server';
import { checkRateLimit, rateLimitExceededResponse, applyRateLimitHeaders } from '@/utils/rateLimiter';
import { getGenomicReport } from '@/services/genomicsRepository';
import { evaluateNutrigenomicProfile } from '@/data/genomics/clinicalNutrigenomicEngine';
import { getOrTranslateArabicReport } from '@/lib/genomics/translateGenomicReportAr';

const RATE_LIMIT_OPTIONS = {
  limit: 20,
  windowMs: 60 * 1000,
  tier: 'genomics-translate-report',
};

const SAFE_SAMPLE_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;

/**
 * POST /api/genomics/translate-report
 * Returns cached or newly generated Modern Standard Arabic translations
 * for a given specimen's clinical dossier.
 */
export async function POST(request) {
  const rateInfo = checkRateLimit(request, RATE_LIMIT_OPTIONS);
  if (!rateInfo.allowed) {
    return rateLimitExceededResponse(rateInfo);
  }

  try {
    const body = await request.json().catch(() => ({}));
    const sampleCode = String(body?.sampleCode || '').trim();
    const forceRefresh = Boolean(body?.forceRefresh);

    if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
      return NextResponse.json(
        { ok: false, error: 'Valid sampleCode is required' },
        { status: 400 }
      );
    }

    const storedReport = await getGenomicReport(sampleCode);
    const clinicalProfile = evaluateNutrigenomicProfile({
      sampleCode,
      patientName: storedReport?.patientName || body?.patientName,
      clinic: storedReport?.clinic || body?.clinic,
      doctor: storedReport?.doctor || body?.doctor,
      genotypes: storedReport?.snps,
      ancestry: storedReport?.ancestry,
    });

    const result = await getOrTranslateArabicReport({
      sampleCode,
      clinicalProfile,
      forceRefresh,
    });

    const res = NextResponse.json({
      ok: true,
      sampleCode,
      cached: Boolean(result.cached),
      source: result.source || (result.cached ? 'firestore_cache' : 'generated'),
      arData: result.data,
    });
    return applyRateLimitHeaders(res, rateInfo);
  } catch (error) {
    console.error('[API /api/genomics/translate-report] Error:', error);
    return NextResponse.json(
      { ok: false, error: 'Failed to translate genomic report' },
      { status: 500 }
    );
  }
}
