import React from 'react';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import DiscoverClient from './DiscoverClient';
import DiscoverFooter from './DiscoverFooter';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Discover Atlas | B2C Precision Triage & Certified Clinic Gateway — Atlas Health',
  description:
    'Complete a 60-second precision triage, explore live Atlas DNA & biomarker tools, and connect directly with an Atlas Certified Clinic.',
  alternates: {
    canonical: 'https://www.atlashealth-services.com/discover',
  },
  openGraph: {
    title: 'Discover Atlas — Precision Triage & Certified Clinics',
    description:
      'Explore DermaHair DNA™, Nutrigenetics, and Clinical Biomarkers, then activate your protocol with an Atlas Certified Clinic.',
    url: 'https://www.atlashealth-services.com/discover',
    siteName: 'Atlas Health',
    type: 'website',
  },
};

export default async function DiscoverPage({ searchParams }) {
  const resolved = (await searchParams) || {};
  const initialGoal = typeof resolved.goal === 'string' ? resolved.goal : '';
  const initialSampleId = typeof resolved.sample === 'string' ? resolved.sample : '';
  const initialStep = typeof resolved.step === 'string' ? resolved.step : '';
  const initialLang = resolved.lang === 'es' ? 'es' : resolved.lang === 'en' ? 'en' : '';

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8f9fa' }}>
      <PublicUnifiedHeader />
      <main style={{ flex: 1 }}>
        <DiscoverClient
          initialGoal={initialGoal}
          initialSampleId={initialSampleId}
          initialStep={initialStep}
          initialLang={initialLang}
        />
      </main>
      <DiscoverFooter initialLang={initialLang} />
    </div>
  );
}
