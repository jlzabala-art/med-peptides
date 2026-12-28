import React, { Suspense } from 'react';
import EternaEcosystemHub from '@/components/product/layouts/EternaEcosystemHub';
import { productRepositoryServer } from '@/repositories/productRepository.server';
import { buildAtlasSocialMetadata } from '@/lib/social/socialMetadataBuilder';

export const revalidate = 300;

export const metadata = buildAtlasSocialMetadata({
  title: 'ETERNA® — Wellness & Longevity Ecosystem (18+)',
  description:
    'Informational wellness & longevity insights: GEN age DNA (~700k variants), ProAge™ biological age, AgeScan 35/48 panels, gut microbiota & smart rings. Not for medical diagnosis.',
  canonicalPath: '/eterna',
  type: 'website',
  imageUrl: 'https://www.atlashealth-services.com/images/products/eterna/og-eterna.jpg',
  imageAlt: 'ETERNA® Wellness & Longevity Ecosystem',
  alternateLanguages: false,
});

export default async function EternaOverviewPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const initialModule = typeof sp.module === 'string' ? sp.module.toLowerCase() : 'dna';
  const initialVariant = typeof sp.variant === 'string' ? sp.variant.toLowerCase() : null;
  const initialView = typeof sp.view === 'string'
    ? sp.view.toLowerCase()
    : (typeof sp.module === 'string' ? 'module' : 'overview');

  const rawProducts = await productRepositoryServer
    .listProductsBySupplierServer('supplier-eternadx', { limitCount: 50 })
    .catch(() => []);

  // Explicitly pick plain JSON-serializable fields so React Server Components can never crash on Firestore types
  const liveProducts = (Array.isArray(rawProducts) ? rawProducts : []).map((p) => ({
    id: String(p.id || ''),
    slug: String(p.slug || p.id || ''),
    name: p.name ? String(p.name) : null,
    shortName: p.shortName ? String(p.shortName) : null,
    category: p.category ? String(p.category) : null,
    categoryLabel: p.categoryLabel ? String(p.categoryLabel) : null,
    sampleMatrix: p.sampleMatrix ? String(p.sampleMatrix) : null,
    turnaround: p.turnaround ? String(p.turnaround) : null,
    markerCount: p.markerCount ? String(p.markerCount) : null,
    labPartner: p.labPartner ? String(p.labPartner) : null,
    description: p.description ? String(p.description) : null,
    descriptionEs: p.descriptionEs ? String(p.descriptionEs) : null,
  }));

  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }} />}>
      <EternaEcosystemHub
        initialView={initialView}
        initialModule={initialModule}
        initialVariant={initialVariant}
        liveProducts={liveProducts}
      />
    </Suspense>
  );
}
