import React from 'react';
import PatientDnaPortalClient from './PatientDnaPortalClient';
import { evaluateNutrigenomicProfile } from '@/data/genomics/clinicalNutrigenomicEngine';
import { getGenomicReport } from '@/services/genomicsRepository';
import { computeNutritionistToken, verifyNutritionistToken } from '@/utils/genomics/nutritionistAccess';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const BASE_URL = 'https://www.atlashealth-services.com';

export async function generateMetadata({ searchParams }) {
  const sp = await searchParams;
  const sample = sp?.sample || '24G-QA-90421';
  const stored = await getGenomicReport(sample).catch(() => null);
  const patient = sp?.patient || stored?.patientName || 'Precision Nutrition Patient';

  const title = `Genomic Nutrition & Formulation Report · ${patient}`;
  const description = `Confidential CE-IVD DNA Analysis & Personalized Formulation Guide (Sample #${sample}). Issued by Atlas Health Services.`;
  const shareUrl = `${BASE_URL}/patient/dna-report?patient=${encodeURIComponent(patient)}&sample=${encodeURIComponent(sample)}`;
  const imageUrl = `${BASE_URL}/og-preview.png`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url: shareUrl,
      siteName: 'Atlas Health Services · Precision Genomics',
      type: 'article',
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `Personal Genomic Report for ${patient}`,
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

export default async function PatientDnaReportPage({ searchParams }) {
  const sp = await searchParams;
  const sampleCode = sp?.sample || '24G-QA-90421';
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
    ancestry: storedReport?.ancestry,
  });

  const resolvedPatient = initialProfile.patient?.name || sp?.patient || storedReport?.patientName || 'Patient';
  const resolvedClinic = initialProfile.patient?.clinic || sp?.clinic || storedReport?.clinic || 'Atlas Health Services';
  const resolvedDoctor = initialProfile.patient?.doctor || sp?.doctor || storedReport?.doctor || 'Attending Specialist';
  const initialArabicTranslation = storedReport?.translations?.ar?.data || null;

  return (
    <PatientDnaPortalClient
      initialPatientName={resolvedPatient}
      initialSampleCode={sampleCode}
      initialClinic={resolvedClinic}
      initialDoctor={resolvedDoctor}
      initialProfile={initialProfile}
      initialCanAccessNutritionist={canAccessNutritionist}
      initialNutritionistToken={nutritionistToken}
      initialArabicTranslation={initialArabicTranslation}
    />
  );
}
