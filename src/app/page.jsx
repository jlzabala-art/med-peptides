import React, { Suspense } from 'react';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import ContextualPublicFooter from '@/components/shared/ContextualPublicFooter';
import HomePageClient from './HomePageClient';
import { getFeaturedProductsServer } from '../repositories/productRepository';
import { getHomeBlogSummariesServer, getHomeLayoutServer } from '../lib/homeServerData';

export const metadata = {
  metadataBase: new URL('https://www.atlashealth-services.com'),
  title: 'Atlas Health Services | Accredited Diagnostics, Clinical Protocols & Precision Formulations',
  description: 'Atlas Health Services provides certified CE-IVDR capillary blood diagnostics (Bloodo DBS, LifeLab1 ISO 15189), physician clinical intake workflows, high-purity peptides, and advanced health protocols.',
  alternates: {
    canonical: 'https://www.atlashealth-services.com/',
  },
  openGraph: {
    title: 'Atlas Health Services | Accredited Diagnostics & Clinical Protocols',
    description: 'Precision Dried Blood Spot (DBS) tests, physician prescription workflows, and medical-grade protocols backed by ISO 15189 reference laboratory standards.',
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#f8f9fa' }}>
      <PublicUnifiedHeader />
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
