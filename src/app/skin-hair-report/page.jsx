import React from 'react';
import SkinHairReportClient from './SkinHairReportClient';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Atlas DermaHair DNA™ · 24Genetics Skin & Hair Studio',
  description:
    'TrichoTest-inspired clinical and aesthetic dermocosmetic report generator powered strictly by 24Genetics Skin & Hair genotypes.',
  robots: { index: false, follow: false },
};

export default async function SkinHairReportPage({ searchParams }) {
  const sp = await searchParams;
  const initialSample = String(sp?.sample || '356556').trim();
  const initialMode = sp?.mode === 'medical_rx' ? 'medical_rx' : 'aesthetic_clinic';
  const initialLang = sp?.lang === 'es' ? 'es' : sp?.lang === 'en' ? 'en' : '';

  return (
    <SkinHairReportClient
      initialSample={initialSample}
      initialMode={initialMode}
      initialLang={initialLang}
    />
  );
}
