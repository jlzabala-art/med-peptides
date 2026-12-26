import React from 'react';
import { NextResponse } from 'next/server';
import { renderReactPdfBuffer } from '@/pdf/index.js';
import { generateMealplanPdf } from '@/lib/pdf/generators/generateMealplanPdf';
import { generateArabicDnaPdf } from '@/lib/pdf/generators/generateArabicDnaPdf';
import { computeNutritionistToken } from '@/utils/genomics/nutritionistAccess';
import { getGenomicReport } from '@/services/genomicsRepository';
import { buildDnaReportViewModel } from '@/lib/genomics/buildDnaReportViewModel';
import { buildDietaryCompatibilityMatrixV3 } from '@/lib/genomics/buildDietaryCompatibilityMatrixV3';
import { AtlasGenomicsAuditV2Document } from '@/pdf/AtlasGenomicsAuditV2Document';
import { AtlasDietaryMatrixV3Document } from '@/pdf/AtlasDietaryMatrixV3Document';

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
    const rawVer = (searchParams.get('version') || 'v1').trim().toLowerCase();
    const version = rawVer === 'v3' ? 'v3' : rawVer === 'v2' ? 'v2' : 'v1';
    const planParam = (searchParams.get('plan') || '').trim().toUpperCase();
    const preferences = {
      breakfast: searchParams.get('breakfast') || (planParam === 'B' ? 'Overnight oats' : ''),
      lunch: searchParams.get('lunch') || (planParam === 'B' ? 'Packed cold lunch' : ''),
      weeklyPattern: searchParams.get('weeklyPattern') || (planParam === 'B' ? '2 meat/fish-free days' : ''),
      snack: searchParams.get('snack') || (planParam === 'B' ? 'Sweet afternoon snack (moved once)' : ''),
      drinks: searchParams.get('drinks') || (planParam === 'B' ? 'Plain rooibos (caffeine-free)' : ''),
    };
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

    const langSuffix = lang === 'ar' ? '-AR' : lang === 'es' ? '-ES' : '';

    // V3: Dietary Compatibility Matrix (ASK/CONTEXT/REVIEW + Plan A/B + 5 questions + USDA estimates)
    if (version === 'v3') {
      const storedReport = await getGenomicReport(sampleId);
      const mergedReport = {
        ...(storedReport || {}),
        sampleId,
        patientName: storedReport?.patientName || patientName || 'Patient',
        doctor: storedReport?.doctor || doctorName || '',
        clinic: storedReport?.clinic || clinicName || '',
      };
      const hasPrefs = Object.values(preferences).some(Boolean);
      const matrix = buildDietaryCompatibilityMatrixV3(mergedReport, {
        audience,
        lang,
        preferences: hasPrefs ? preferences : null,
      });
      const pdfBytes = await renderReactPdfBuffer(
        React.createElement(AtlasDietaryMatrixV3Document, { matrix })
      );
      const filePrefix =
        audience === 'nutritionist'
          ? `Atlas-Nutritionist-DietaryMatrix-V3${langSuffix}`
          : `Atlas-Patient-DietaryMatrix-V3${langSuffix}`;
      return new NextResponse(pdfBytes, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${filePrefix}-${sampleId}.pdf"`,
          'Content-Length': pdfBytes.length.toString(),
          'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
        },
      });
    }

    // V2: Scientific Audit (5-point categorical scale, zero synthetic %, shared ViewModel)
    if (version === 'v2') {
      const storedReport = await getGenomicReport(sampleId);
      const mergedReport = {
        ...(storedReport || {}),
        sampleId,
        patientName: storedReport?.patientName || patientName || 'Patient',
        doctor: storedReport?.doctor || doctorName || '',
        clinic: storedReport?.clinic || clinicName || '',
      };
      const viewModel = buildDnaReportViewModel(mergedReport, { version: 'v2', audience, lang });
      const pdfBytes = await renderReactPdfBuffer(
        React.createElement(AtlasGenomicsAuditV2Document, { viewModel })
      );
      const filePrefix =
        audience === 'nutritionist'
          ? `Atlas-Nutritionist-MealPlan-V2${langSuffix}`
          : `Atlas-Patient-MealPlan-V2${langSuffix}`;
      return new NextResponse(pdfBytes, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="${filePrefix}-${sampleId}.pdf"`,
          'Content-Length': pdfBytes.length.toString(),
          'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
        },
      });
    }

    // V1 (Legacy): preserved untouched for side-by-side comparison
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

    const filePrefix =
      audience === 'nutritionist'
        ? `Atlas-Nutritionist-MealPlan-V1${langSuffix}`
        : `Atlas-Patient-MealPlan-V1${langSuffix}`;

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
