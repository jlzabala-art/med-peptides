import React, { Suspense } from 'react';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import ContextualPublicFooter from '@/components/shared/ContextualPublicFooter';
import HomePageClient from './HomePageClient';
import { getFeaturedProductsServer } from '../repositories/productRepository';
import { getHomeBlogSummariesServer, getHomeLayoutServer } from '../lib/homeServerData';

export const metadata = {
  metadataBase: new URL('https://www.atlashealth-services.com'),
  title: 'Atlas Health Services | Genomics, Biomarker Panels, Clinical Protocols & Precision Formulations',
  description: 'Atlas Health Services connects wellness genomics (24Genomics), capillary DBS biomarker panels (Bloodo), physician clinical intake workflows, personalized EU GMP supplement compounding, and peptide protocols.',
  alternates: {
    canonical: 'https://www.atlashealth-services.com/',
  },
  openGraph: {
    title: 'Atlas Health Services | Genomics, Biomarker Panels & Clinical Protocols',
    description: 'Wellness genetic panels, Dried Blood Spot (DBS) biomarker kits, physician prescription workflows, and EU GMP personalized compounding.',
    url: 'https://www.atlashealth-services.com/',
    siteName: 'Atlas Health Services',
    type: 'website',
  },
};

import { sanitizeForClient } from '../utils/sanitizeForClient';
import { sanitizePublicProduct } from '../repositories/publicDataSanitizer';

export default async function HomePage() {
  const [catalog, initialBlogPosts, initialHomeLayout] = await Promise.all([
    getFeaturedProductsServer(),
    getHomeBlogSummariesServer(24),
    getHomeLayoutServer(),
  ]);
  const safeCatalog = (catalog || []).map(p => sanitizePublicProduct(p, p.variants || []));
  const serializedCatalog = sanitizeForClient(safeCatalog);
  
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--m3-surface-container-low, #f8f9fa)' }}>
      <PublicUnifiedHeader hideCopyButton />
      <main style={{ flex: 1 }}>
        <Suspense fallback={null}>
          <HomePageClient
            initialProducts={serializedCatalog}
            initialBlogPosts={initialBlogPosts}
            initialHomeLayout={initialHomeLayout}
          />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <ContextualPublicFooter variant="home" />
      </Suspense>
    </div>
  );
}

// Use ISR to drastically improve TTFB and reduce Firestore reads
export const revalidate = 3600;
