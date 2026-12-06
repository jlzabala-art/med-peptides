import React from 'react';
import PatientDnaPortalClient from './PatientDnaPortalClient';
import { evaluateNutrigenomicProfile } from '@/data/genomics/clinicalNutrigenomicEngine';
import { getGenomicReport } from '@/services/genomicsRepository';
import {
  computeNutritionistToken,
  verifyNutritionistToken,
  buildDnaCopilotUrl,
} from '@/utils/genomics/nutritionistAccess';
import { buildDeterministicArabicFallback } from '@/lib/genomics/translateGenomicReportAr';
import { SUPPORTED_DNA_LANGUAGES } from '@/utils/genomics/dnaPortalI18n';

const BASE_URL = 'https://www.atlashealth-services.com';

export async function buildDnaReportMetadata(sp, { forcedLanguage = null } = {}) {
  const sample = sp?.sample || '24G-QA-90421';
  const stored = await getGenomicReport(sample).catch(() => null);
  const patient = sp?.patient || stored?.patientName || 'Precision Nutrition Patient';
  const lang = forcedLanguage || (SUPPORTED_DNA_LANGUAGES.includes(sp?.lang) ? sp.lang : 'en');
  const isAr = lang === 'ar';

  const title = isAr
    ? `تقرير التغذية الجينية الدقيق · ${patient}`
    : `Genomic Nutrition & Formulation Report · ${patient}`;
  const description = isAr
    ? `تحليل الحمض النووي المعتمد CE-IVD وخطة التغذية والمكملات اليومية (العينة #${sample}) من Atlas Health Services.`
    : `Confidential CE-IVD DNA Analysis & Personalized Formulation Guide (Sample #${sample}). Issued by Atlas Health Services.`;
  const shareUrl = isAr
    ? `${BASE_URL}/patient/dna-report/ar?sample=${encodeURIComponent(sample)}`
    : `${BASE_URL}/patient/dna-report?patient=${encodeURIComponent(patient)}&sample=${encodeURIComponent(sample)}`;
  const imageUrl = `${BASE_URL}/og-preview.png`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: shareUrl,
      siteName: isAr ? 'Atlas Health Services · التغذية الجينية الدقيقة' : 'Atlas Health Services · Precision Genomics',
      locale: isAr ? 'ar_AE' : 'en_US',
      type: 'article',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: isAr ? `التقرير الجيني الشخصي لـ ${patient}` : `Personal Genomic Report for ${patient}`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  };
}

export async function renderDnaReportView(sp, { forcedLanguage = null } = {}) {
  const sampleCode = sp?.sample || '24G-QA-90421';
  const initialLanguage = forcedLanguage || (SUPPORTED_DNA_LANGUAGES.includes(sp?.lang) ? sp.lang : 'en');
  const requestedView =
    sp?.view === 'nutritionist' || sp?.audience === 'nutritionist' ? 'nutritionist' : 'patient';
  const canAccessNutritionist =
    requestedView === 'nutritionist' && verifyNutritionistToken(sampleCode, sp?.nt);
  const nutritionistToken = canAccessNutritionist ? computeNutritionistToken(sampleCode) : null;

  // Canonical Firestore & 4-tier cache resolution (Golden Rule #2)
  const storedReport = await getGenomicReport(sampleCode);
  const initialProfile = evaluateNutrigenomicProfile({
    sampleCode,
    patientName: sp?.patient || storedReport?.patientName,
    clinic: sp?.clinic || storedReport?.clinic,
    doctor: sp?.doctor || storedReport?.doctor,
    genotypes: storedReport?.snps,
    nativeTraits: storedReport?.nativeTraits,
    rawGsa24Snps: storedReport?.rawGsa24Snps,
    anthropometrics: storedReport?.anthropometrics,
    ancestry: storedReport?.ancestry,
  });

  const resolvedPatient = initialProfile.patient?.name || sp?.patient || storedReport?.patientName || 'Patient';
  const resolvedClinic = initialProfile.patient?.clinic || sp?.clinic || storedReport?.clinic || 'Atlas Health Services';
  const resolvedDoctor = initialProfile.patient?.doctor || sp?.doctor || storedReport?.doctor || 'Attending Specialist';

  // Instant zero-flash Arabic SSR hydration: prefer Firestore cached translation, fall back deterministically
  const cachedAr = storedReport?.translations?.ar?.data || null;
  const initialArabicTranslation =
    cachedAr || (initialLanguage === 'ar' ? buildDeterministicArabicFallback(initialProfile) : null);

  const standaloneCopilotUrl = buildDnaCopilotUrl({
    baseUrl: BASE_URL,
    sampleCode,
    language: initialLanguage,
    includeToken: true,
  });

  return (
    <PatientDnaPortalClient
      initialPatientName={resolvedPatient}
      initialSampleCode={sampleCode}
      initialClinic={resolvedClinic}
      initialDoctor={resolvedDoctor}
      initialProfile={initialProfile}
      initialLanguage={initialLanguage}
      initialCanAccessNutritionist={canAccessNutritionist}
      initialNutritionistToken={nutritionistToken}
      initialArabicTranslation={initialArabicTranslation}
      initialCopilotUrl={standaloneCopilotUrl}
    />
  );
}
