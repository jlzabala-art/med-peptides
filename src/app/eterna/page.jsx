import React from 'react';
import EditorialPageLayout from '@/components/shared/layouts/EditorialPageLayout';

const TITLE = 'ETERNA — Precision Health Ecosystem for Modern Clinics';
const DESCRIPTION =
  'Unified multiomics platform bridging advanced patient diagnostics (Genetics 360, AgeScan biomarkers, wearable telemetry) and AI-driven clinic management.';
const PREVIEW_IMAGE = 'https://www.atlashealth-services.com/docs/eterna-preview.png';
const PDF_PATH = '/docs/eterna-precision-health-ecosystem.pdf';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    type: 'website',
    url: 'https://www.atlashealth-services.com/eterna',
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'ETERNA',
    images: [
      {
        url: PREVIEW_IMAGE,
        width: 1600,
        height: 893,
        alt: 'ETERNA: The Complete Precision Health Ecosystem for Modern Clinics',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: TITLE,
    description: DESCRIPTION,
    images: [PREVIEW_IMAGE],
  },
};

export default function EternaOverviewPage() {
  return (
    <EditorialPageLayout
      variant="landing"
      badge="ETERNA • Precision Health Ecosystem"
      title="ETERNA: The Complete Precision Health Ecosystem for Modern Clinics"
      subtitle="Integrated Multiomics (Genetics 360, AgeScan Biomarkers, Wearables) & AI-Driven Clinic Platform"
      breadcrumbs={[
        { label: 'Home', href: '/' },
        { label: 'ETERNA Ecosystem' },
      ]}
      heroExtra={
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
          <a
            href={PDF_PATH}
            target="_blank"
            rel="noopener noreferrer"
            className="gcp-btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '44px',
              padding: '0 16px',
              textDecoration: 'none',
            }}
          >
            Open PDF
          </a>
          <a
            href={PDF_PATH}
            download="ETERNA_Precision_Health_Ecosystem.pdf"
            className="gcp-btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '44px',
              padding: '0 18px',
              textDecoration: 'none',
            }}
          >
            Download PDF
          </a>
        </div>
      }
    >
      <section
        style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          overflow: 'hidden',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.05)',
        }}
      >
        <img
          src="/docs/eterna-preview.png"
          alt="ETERNA: The Complete Precision Health Ecosystem for Modern Clinics"
          style={{ width: '100%', height: 'auto', display: 'block' }}
        />
      </section>
    </EditorialPageLayout>
  );
}
