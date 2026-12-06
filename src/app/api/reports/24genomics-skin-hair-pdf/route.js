import { NextResponse } from 'next/server';
import { generateSkinHairReportPdf } from '@/lib/pdf/generators/generateSkinHairReportPdf';
import { PRACTICE_MODES } from '@/data/genomics/skinHairEngine24g';

export const dynamic = 'force-dynamic';

function buildPdfResponse(bytes, sampleId, mode, lang) {
  const modeTag = mode === PRACTICE_MODES.MEDICAL_RX ? 'Medical-Rx' : 'Aesthetic-Cosmetic';
  const langTag = lang === 'en' ? 'EN' : 'ES';
  return new NextResponse(bytes, {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="Atlas-DermaHair-${modeTag}-${langTag}-${sampleId}.pdf"`,
      'Content-Length': bytes.length.toString(),
      'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
    },
  });
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const sampleId = searchParams.get('sample') || '356556';
    const practiceMode = searchParams.get('mode') === PRACTICE_MODES.MEDICAL_RX
      ? PRACTICE_MODES.MEDICAL_RX
      : PRACTICE_MODES.AESTHETIC_CLINIC;
    const audience = searchParams.get('audience') === 'client' ? 'client' : 'professional';
    const lang = searchParams.get('lang') === 'en' ? 'en' : 'es';
    const hairLossType = searchParams.get('hairLossType') || undefined;
    const pregnantOrBreastfeeding = searchParams.get('pregnant') === 'true';

    const { bytes, report } = await generateSkinHairReportPdf({
      sampleId,
      practiceMode,
      audience,
      lang,
      anamnesis: {
        ...(hairLossType ? { hairLossType } : {}),
        pregnantOrBreastfeeding,
      },
    });

    return buildPdfResponse(bytes, report.patient.sampleId, practiceMode, lang);
  } catch (error) {
    console.error('[API /api/reports/24genomics-skin-hair-pdf GET] Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate Skin & Hair DNA PDF', details: error.message },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const practiceMode = body?.practiceMode === PRACTICE_MODES.MEDICAL_RX
      ? PRACTICE_MODES.MEDICAL_RX
      : PRACTICE_MODES.AESTHETIC_CLINIC;
    const audience = body?.audience === 'client' ? 'client' : 'professional';
    const lang = body?.lang === 'en' ? 'en' : 'es';

    const { bytes, report } = await generateSkinHairReportPdf({
      sampleId: body?.sampleId || '356556',
      patientName: body?.patientName,
      clinicName: body?.clinicName,
      specialistName: body?.specialistName,
      traits: body?.traits,
      gender: body?.gender,
      practiceMode,
      audience,
      anamnesis: body?.anamnesis || {},
      lang,
    });

    return buildPdfResponse(bytes, report.patient.sampleId, practiceMode, lang);
  } catch (error) {
    console.error('[API /api/reports/24genomics-skin-hair-pdf POST] Error:', error);
    return NextResponse.json(
      { error: 'Failed to generate custom Skin & Hair DNA PDF', details: error.message },
      { status: 500 }
    );
  }
}
