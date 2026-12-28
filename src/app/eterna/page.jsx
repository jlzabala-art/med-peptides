import React from 'react';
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

  const liveProducts = await productRepositoryServer
    .listProductsBySupplierServer('supplier-eternadx', { limitCount: 50 })
    .catch(() => []);

  return (
    <EternaEcosystemHub
      initialModule={initialModule}
      initialVariant={initialVariant}
      liveProducts={Array.isArray(liveProducts) ? liveProducts : []}
    />
  );
}
