import { NextResponse } from 'next/server';
import { generateMealplanPdf } from '@/lib/pdf/generators/generateMealplanPdf';
import { generateArabicDnaPdf } from '@/lib/pdf/generators/generateArabicDnaPdf';
import { computeNutritionistToken } from '@/utils/genomics/nutritionistAccess';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sampleId = searchParams.get('sample') || '24G-QA-90421';
    const patientName = searchParams.get('patient') || undefined;
    const doctorName = searchParams.get('doctor') || undefined;
    const clinicName = searchParams.get('clinic') || undefined;
    const mealPlanPartner = searchParams.get('partner') || undefined;
    const lang = searchParams.get('lang') || 'en';
    const audience = searchParams.get('audience') === 'nutritionist' ? 'nutritionist' : 'patient';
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
          })
        : await generateMealplanPdf({
            sampleId,
            patientName,
            doctorName,
            clinicName,
            mealPlanPartner,
            includeOriginal,
            audience,
            nutritionistToken,
          });

    const langSuffix = lang === 'ar' ? '-AR' : '';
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
