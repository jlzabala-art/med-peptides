import { NextResponse } from 'next/server';
import { generateMealplanPdf } from '@/lib/pdf/generators/generateMealplanPdf';
import { generateArabicDnaPdf } from '@/lib/pdf/generators/generateArabicDnaPdf';
import { computeNutritionistToken } from '@/utils/genomics/nutritionistAccess';

export const dynamic = 'force-dynamic';

function normalizeReportLang(raw) {
  const v = String(raw || 'en').trim().toLowerCase();
  if (v === 'ar' || v.startsWith('ar-') || v === 'arabic' || v === 'arabe' || v === 'árabe') return 'ar';
  if (v === 'es' || v.startsWith('es-') || v === 'spanish' || v === 'espanol' || v === 'español') return 'es';
  return 'en';
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sampleId = (searchParams.get('sample') || '').trim();
    if (!sampleId) {
      return NextResponse.json(
        { error: 'sample query parameter is required' },
        { status: 400 }
      );
    }
    const patientName = searchParams.get('patient') || undefined;
    const doctorName = searchParams.get('doctor') || undefined;
    const clinicName = searchParams.get('clinic') || undefined;
    const mealPlanPartner = searchParams.get('partner') || undefined;
    const lang = normalizeReportLang(searchParams.get('lang'));
    const ageP = Number(searchParams.get('age'));
    const heightP = Number(searchParams.get('height'));
    const weightP = Number(searchParams.get('weight'));
    const goalWeightP = Number(searchParams.get('goalWeight'));
    const sexP = searchParams.get('sex') || undefined;
    const activityP = searchParams.get('activity') || undefined;
    const anthropometricsOverride =
      ageP > 0 && heightP > 0 && weightP > 0
        ? {
            age: ageP,
            heightCm: heightP,
            weightKg: weightP,
            goalWeightKg: goalWeightP > 0 ? goalWeightP : undefined,
            sex: sexP || 'male',
            activityLevel: activityP || 'light',
          }
        : null;
    const audience = searchParams.get('audience') === 'nutritionist' ? 'nutritionist' : 'patient';
    const full = searchParams.get('full') === 'true';
    const includeOriginal =
      audience === 'nutritionist' &&
      searchParams.get('full') !== 'false' &&
      searchParams.get('includeOriginal') !== 'false';
    const nutritionistToken = audience === 'nutritionist' ? computeNutritionistToken(sampleId) : null;

    const pdfBytes =
      lang === 'ar'
        ? await generateArabicDnaPdf({
            mode: 'mealplan',
            sampleId,
            patientName,
            doctorName,
            clinicName,
            audience,
            nutritionistToken,
            anthropometricsOverride,
          })
        : await generateMealplanPdf({
            sampleId,
            patientName,
            doctorName,
            clinicName,
            mealPlanPartner,
            includeOriginal,
            full,
            audience,
            nutritionistToken,
            lang,
            anthropometricsOverride,
          });

    const langSuffix = lang === 'ar' ? '-AR' : lang === 'es' ? '-ES' : '';
    const filePrefix =
      audience === 'nutritionist'
        ? `Atlas-Nutritionist-MealPlan${langSuffix}`
        : `Atlas-Patient-MealPlan${langSuffix}`;

    return new NextResponse(pdfBytes, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filePrefix}-${sampleId}.pdf"`,
        'Content-Length': pdfBytes.length.toString(),
        'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
      },
    });
  } catch (error) {
    console.error('[API /api/reports/24genomics-mealplan-pdf] Generation failed:', error);
    return NextResponse.json(
      { error: 'Failed to generate meal plan guide PDF', details: error.message },
      { status: 500 }
    );
  }
}
