import MediluxeCompanyProfile from '../../templates/MediluxeCompanyProfile';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';

export const revalidate = 86400; // 24h CDN static cache

export const metadata = {
  title: 'Mediluxe Health Solutions | Biotech · Longevity · International Distribution',
  description:
    'Mediluxe Health Solutions (Mediluxe Medical Supplies L.L.C., Est. 2011). Biotech, Longevity & International Distribution connecting European innovation with clinics, hospitals, and partners across Europe & GCC (UAE, Qatar, Kuwait, Saudi Arabia).',
  alternates: {
    canonical: 'https://www.atlashealth-services.com/mediluxe',
  },
  openGraph: {
    title: 'Mediluxe Health Solutions | Biotech · Longevity · International Distribution',
    description:
      'Connecting European biotechnology and clinical longevity solutions with institutions across Europe & the GCC. Managed by Jose Luis Zabala, Managing Partner.',
    url: 'https://www.atlashealth-services.com/mediluxe',
    siteName: 'Mediluxe Health Solutions · Atlas Health',
    images: [
      {
        url: 'https://www.atlashealth-services.com/og-preview.png',
        width: 1200,
        height: 630,
        alt: 'Mediluxe Health Solutions - Company Profile',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mediluxe Health Solutions | Biotech · Longevity · International Distribution',
    description:
      'Connecting European biotechnology and clinical longevity solutions with institutions across Europe & the GCC (Spain · UAE · Qatar · Kuwait · Saudi Arabia).',
    images: ['https://www.atlashealth-services.com/og-preview.png'],
  },
};

export default function MediluxePage() {
  return (
    <div className="atlas-page-bg">
      <PublicUnifiedHeader />
      <MediluxeCompanyProfile />
      <PublicUnifiedFooter />
    </div>
  );
}
