import { NextResponse } from 'next/server';
import { generatePatientGenomicsPdf } from '@/lib/pdf/generators/generatePatientGenomicsPdf';
import { generateArabicDnaPdf } from '@/lib/pdf/generators/generateArabicDnaPdf';
import { computeNutritionistToken } from '@/utils/genomics/nutritionistAccess';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sampleId = searchParams.get('sample') || '24G-QA-90421';
    const patientName = searchParams.get('patient') || undefined;
    const doctorNameParam = searchParams.get('doctor') || undefined;
    const clinicName = searchParams.get('clinic') || undefined;
    const modalityParam = searchParams.get('modality') || 'modalityB';
    const lang = searchParams.get('lang') || 'en';
    const isOptionA = modalityParam === 'optionA' || modalityParam === 'modalityA';
    const audience = searchParams.get('audience') === 'nutritionist' ? 'nutritionist' : 'patient';
    const includeOriginal =
      audience === 'nutritionist' &&
      searchParams.get('full') !== 'false' &&
      searchParams.get('includeOriginal') !== 'false';
    const nutritionistToken = audience === 'nutritionist' ? computeNutritionistToken(sampleId) : null;

    const pdfBytes =
      lang === 'ar'
        ? await generateArabicDnaPdf({
            mode: 'patient',
            sampleId,
            patientName,
            doctorName: doctorNameParam,
            clinicName,
            isOptionA,
            audience,
            nutritionistToken,
          })
        : await generatePatientGenomicsPdf({
            sampleId,
            patientName,
            doctorNameParam,
            clinicName,
            isOptionA,
            includeOriginal,
            audience,
            nutritionistToken,
          });

    const langSuffix = lang === 'ar' ? '-AR' : '';
    const filePrefix =
      audience === 'nutritionist'
        ? `Atlas-Nutritionist-Dossier${langSuffix}`
        : `Atlas-Patient-Guide${langSuffix}`;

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
    console.error('[API /api/reports/24genomics-patient-pdf] Generation failed:', error);
    return NextResponse.json(
      { error: 'Failed to generate genomic patient prescription PDF', details: error.message },
      { status: 500 }
    );
  }
}
