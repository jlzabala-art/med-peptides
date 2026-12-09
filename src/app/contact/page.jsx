import React, { Suspense } from 'react';
import ContactPageClient from './ContactPageClient';

export const metadata = {
  title: 'Contact Atlas Health Services | Clinical, Partner & Supply Inquiries',
  description:
    'Connect with Atlas Health Services for clinical onboarding, supplier & pharmacy partnerships, compounding inquiries, or patient support.',
  alternates: {
    canonical: 'https://www.atlashealth-services.com/contact',
  },
};

export default function ContactPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', background: '#f8fafc' }} />}>
      <ContactPageClient />
    </Suspense>
  );
}
