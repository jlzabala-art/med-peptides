/* eslint-disable react-refresh/only-export-components -- Next.js App Router: metadata exports must live in page/layout files */
import React from 'react';
import { PricingVisibilityProvider } from '@/context/PricingVisibilityContext';
import { isBlogReferral } from '@/utils/blogReferral';
import { notFound, redirect } from 'next/navigation';
import { headers, cookies } from 'next/headers';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { resolveMetadataLang } from '@/utils/socialImageResolver';
import { sanitizePublicProductForViewer } from '@/lib/supplierSanitizer';
import { productRepositoryServer } from '@/repositories/productRepository.server';
import { protocolRepositoryServer } from '@/repositories/protocolRepository.server';
import PublicDatasheetView from '../../../components/product/PublicDatasheetView';
import AestheticInjectableDetail from '../../../components/product/layouts/AestheticInjectableDetail';
import CosmeticsDetail from '../../../components/product/layouts/CosmeticsDetail';
import EternaGenomicsDetail from '../../../components/product/layouts/EternaGenomicsDetail';
import EternaUnifiedProductDetail from '../../../components/product/layouts/EternaUnifiedProductDetail';
import { resolveEternaProduct } from '../../../data/eternaRegistry';
import TeletestDiagnosticDetail from '../../../components/product/layouts/TeletestDiagnosticDetail';
import NormaPharmaceuticalDetail from '../../../components/product/layouts/NormaPharmaceuticalDetail';
import HormonePelletDetail from '../../../components/product/layouts/HormonePelletDetail';
import LabEquipmentDetail from '../../../components/product/layouts/LabEquipmentDetail';
import { resolveProductDomain } from '@/lib/products/productTypeResolver';
import { sanitizeForClient } from '../../../utils/sanitizeForClient';
import { generateProductJsonLd, generateBreadcrumbJsonLd } from '../../../utils/seoStructuredData';

export const revalidate = 3600; // ISR: regenerate at most every 60 min
export const dynamicParams = true; // Allow slugs not in generateStaticParams

const BASE_URL = 'https://www.atlashealth-services.com';

async function getPublicProduct(slug, supplierFilter = null) {
  return productRepositoryServer.getPublicProductBySlug(slug, { supplierFilter });
}

export async function generateStaticParams() {
  // Pre-render only the top flagship compounds at build time for instant initial load.
  // All other compounds render seamlessly on-demand via ISR in <100ms and get cached.
  return [
    { slug: 'tirzepatide' },
    { slug: 'semaglutide' },
    { slug: 'retatrutide' },
    { slug: 'bpc-157' },
    { slug: 'tb-500' },
    { slug: 'cjc-1295' },
    { slug: 'ipamorelin' },
    { slug: 'nad-plus' },
    { slug: 'estradiol-12-5mg-pellet' },
    { slug: 'estradiol-25mg-pellet' },
    { slug: 'testosterone-50mg-pellet' },
    { slug: 'testosterone-100mg-pellet' },
    { slug: 'telstar-lyoquest-55' },
    { slug: 'telstar-lyoquest-85' },
    { slug: 'telstar-lyobeta-mini-1p' },
    { slug: 'telstar-lyobeta-3ps' },
  ];
}

export async function generateMetadata({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const slug = resolvedParams?.slug;

  const [headersList, cookieStore] = await Promise.all([
    headers().catch(() => null),
    cookies().catch(() => null),
  ]);
  const lang = resolveMetadataLang({
    searchParams: resolvedSearchParams,
    cookieLang: cookieStore?.get?.('atlas_lang')?.value || '',
    acceptLanguage: headersList?.get?.('accept-language') || '',
  });
  const isEs = lang === 'es';
  const viewMode = String(resolvedSearchParams?.view || '').toLowerCase() === 'patient' ? 'patient' : 'doctor';
  const supplierFilter = resolvedSearchParams?.supplier || resolvedSearchParams?.supplierId || null;
  const formatParam = resolvedSearchParams?.format || null;
  const doseParam = resolvedSearchParams?.dose || resolvedSearchParams?.strength || null;
  const product = await getPublicProduct(slug, supplierFilter);

  if (!product) {
    return {
      title: isEs ? 'Monografía Farmacéutica | Atlas Services' : 'Pharmaceutical Monograph | Atlas Services',
      description: isEs ? 'Monografías clínicas y farmacéuticas de péptidos.' : 'Clinical and pharmaceutical peptide monographs.',
    };
  }

  const name = product.canonicalName || product.name || product.title || slug;
  const formatSuffix = formatParam ? ` [${formatParam.toUpperCase()}]` : '';
  const doseSuffix = doseParam ? ` (${doseParam.replace(/_/g, ' ')})` : '';

  const { resolveSocialImage, resolveSocialContent } = await import('../../../utils/socialImageResolver');
  const resolvedSocial = resolveSocialContent({
    product,
    variant: { dose: doseParam, format: formatParam },
    recipient: null,
    lang,
  });

  const domainInfo = resolveProductDomain(product, slug);
  const { isCosmetics: isCosmetic, isEterna, isTeletest, isNorma, isPellet, isLabEquipment, typeSuffix } = domainInfo;

  const pageTitle = viewMode === 'patient'
    ? (isEs ? `${name} — Guía del Paciente y Reconstitución | Atlas Health` : `${name} — Patient Guide & Reconstitution | Atlas Health`)
    : isLabEquipment
    ? (isEs
      ? `${name} | Telstar (Syntegon) · Liofilizadores GMP y de Laboratorio`
      : `${name} | Telstar — A Syntegon Company • 2027 Laboratory & GMP Freeze Dryers`)
    : isPellet
    ? (isEs
      ? `${name} | Atlas Health Services • Pellets Subcutáneos EU GMP`
      : `${name} | Atlas Health Services • EU GMP Subcutaneous Pellets`)
    : isNorma
    ? `${name} | Norma Hellas S.A. • EU GMP Human Pharmaceuticals & TRT`
    : isTeletest
    ? `${name} | TeleTest Analytika® ISO 17025`
    : isEterna
    ? (isEs
      ? 'ETERNA® Test de ADN y Longevidad Epigenética | ETERNA DX'
      : 'ETERNA® DNA & Epigenetic Longevity Test | ETERNA DX · Fagron Genomics')
    : (resolvedSocial.title || `${name}${formatSuffix}${doseSuffix} — ${typeSuffix}`);
  const rawPageDesc = viewMode === 'patient'
    ? (isEs
      ? `Guía clara para el paciente sobre ${name}: qué es, pasos de reconstitución, conservación y preguntas frecuentes.`
      : `Clear patient guide for ${name}: overview, step-by-step reconstitution instructions, storage, and safety FAQ.`)
    : isPellet
    ? (isEs
      ? (product.es?.shortDescription || 'Pellet subcutáneo de hormonas bioidénticas certificado EU GMP. Implante cristalino 100% puro.')
      : (product.shortDescription || product.description || 'Bioidentical Hormone Subcutaneous Pellet (EU GMP certified). 100% pure crystalline implant.'))
    : isNorma
    ? (isEs
      ? 'Testosterona Enantato Norma® 250 mg/ml solución oleosa inyectable (ampolla 1 mL). Monografía técnica clínica y ficha técnica autorizada.'
      : 'Testosterone Enanthate/Norma® 250 mg/ml oily solution for injection (1 mL ampoule). EOF Greece MA # 45945/03-10-2008. Batch release by EVER Pharma Jena GmbH. Authoritative SmPC and clinical monograph.')
    : isTeletest
    ? (isEs
      ? (product.es?.shortDescription || 'Diagnóstico clínico acreditado TeleTest Analytika® (ISO 17025): inmunogenética HLA, toxicología de metales pesados y ácidos grasos.')
      : (product.shortDescription || product.description || 'TeleTest Analytika® ISO 17025 clinical diagnostic panel from Barcelona, EU. Certified physician report with FNMT digital signature.'))
    : isEterna
    ? (isEs
      ? 'Prueba genética y epigenética de alta resolución a partir de saliva (+700.000 SNPs). Mide edad biológica, 5 pilares de salud y sincronización con wearables (Apple, Garmin, Oura).'
      : 'High-resolution genetic & epigenetic longevity test from saliva (+700,000 SNPs). Measures biological age, 5 health pillars, and wearable sync (Apple, Garmin, Oura).')
    : resolvedSocial.description;
  const pageDesc = (() => {
    const s = String(rawPageDesc || '').replace(/\s+/g, ' ').trim();
    if (s.length <= 165) return s;
    return `${s.slice(0, 162).replace(/\s+\S*$/, '')}…`;
  })();
  const rawExplicitImage = product.image || product.image_url || product.imageUrl || product.photo_url || null;
  const explicitProductImage = rawExplicitImage && !String(rawExplicitImage).toLowerCase().includes('.svg')
    ? (rawExplicitImage.startsWith('http') ? rawExplicitImage : `${BASE_URL}${rawExplicitImage.startsWith('/') ? '' : '/'}${rawExplicitImage}`)
    : null;
  const rawResolvedImage = isTeletest
    ? (explicitProductImage || `${BASE_URL}/images/products/teletest/og-teletest.jpg`)
    : isEterna
    ? `${BASE_URL}/images/products/eterna/og-eterna.jpg`
    : ((isCosmetic && explicitProductImage)
      ? explicitProductImage
      : resolveSocialImage(product, formatParam, lang));
  const isPenFormat = String(formatParam || '').toLowerCase().includes('pen');
  const previewImageUrl = !rawResolvedImage || rawResolvedImage.endsWith('/og-catalog.png') || rawResolvedImage.toLowerCase().includes('.svg')
    ? `${BASE_URL}/api/og?topic=${isPellet ? 'pellets' : isPenFormat ? 'pens' : 'peptides'}&lang=${lang}`
    : rawResolvedImage;
  const isPng = previewImageUrl.toLowerCase().endsWith('.png') || previewImageUrl.includes('/api/og');
  const imageType = isPng ? 'image/png' : 'image/jpeg';
  const canonicalUrl = viewMode === 'patient'
    ? `${BASE_URL}/p/${slug}?view=patient${isEs ? '&lang=es' : ''}`
    : `${BASE_URL}/p/${slug}${isEs ? '?lang=es' : ''}`;

  return {
    title: pageTitle,
    description: pageDesc,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `${BASE_URL}/p/${slug}?lang=en`,
        es: `${BASE_URL}/p/${slug}?lang=es`,
      },
    },
    openGraph: {
      title: pageTitle,
      description: pageDesc,
      url: canonicalUrl,
      siteName: viewMode === 'patient'
        ? (isEs ? 'Atlas Health · Guía para Pacientes' : 'Atlas Health · Patient Education')
        : isTeletest
        ? 'TeleTest Analytika® · ISO 17025'
        : isEterna
        ? 'ETERNA Diagnostics · Fagron Genomics'
        : isCosmetic
        ? ((product.brand || '').toLowerCase().includes('mcg') ? 'MCG Cosmetics' : 'Colway Clinical Care')
        : (isEs ? 'Atlas Health Services · Referencia Clínica' : 'Atlas Health Services · Clinical Reference'),
      images: [
        {
          url: previewImageUrl,
          secureUrl: previewImageUrl,
          width: 1200,
          height: 630,
          type: imageType,
          alt: pageTitle,
        },
      ],
      locale: isEs ? 'es_ES' : 'en_US',
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: pageDesc,
      images: [previewImageUrl],
    },
    other: {
      'article:section': isTeletest
        ? 'Clinical Genomics & Laboratory Diagnostics'
        : isEterna
        ? 'Precision Genomics & Epigenetics'
        : isCosmetic
        ? 'Dermocosmetic Care'
        : 'Clinical Reference Documentation',
    },
    robots: { index: true, follow: true },
  };
}

async function PublicProductRouteInner({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const slug = resolvedParams?.slug;
  const rawTarget = decodeURIComponent(slug || '').toLowerCase().trim();
  if (rawTarget.includes('verified coa') || rawTarget.includes('coa attached') || rawTarget === 'verified coa attached') {
    redirect('/c/CAT-MU9L9GBN');
  }

  const isAdmin = await isAdminServerSession();
  const hasSupplierQuery = Boolean(resolvedSearchParams?.supplier || resolvedSearchParams?.supplierId);
  if (!isAdmin && hasSupplierQuery) {
    const cleanParams = new URLSearchParams();
    Object.entries(resolvedSearchParams || {}).forEach(([k, v]) => {
      if (k === 'supplier' || k === 'supplierId' || v == null || v === '') return;
      cleanParams.set(k, Array.isArray(v) ? String(v[0]) : String(v));
    });
    const qs = cleanParams.toString();
    redirect(qs ? `/p/${encodeURIComponent(slug)}?${qs}` : `/p/${encodeURIComponent(slug)}`);
  }

  const supplierFilter = isAdmin ? (resolvedSearchParams?.supplier || resolvedSearchParams?.supplierId || null) : null;
  const initialFormat = resolvedSearchParams?.format || resolvedSearchParams?.presentation || null;
  const initialStrength = resolvedSearchParams?.dose || resolvedSearchParams?.strength || null;
  const rawLangParam = String(resolvedSearchParams?.lang || '').toLowerCase();
  const initialLang = rawLangParam === 'es' ? 'es' : rawLangParam === 'en' ? 'en' : null;
  const initialViewMode = String(resolvedSearchParams?.view || '').toLowerCase() === 'patient' ? 'patient' : 'doctor';
  const initialBatch = resolvedSearchParams?.batch || resolvedSearchParams?.vialCode || null;
  const initialPhase = resolvedSearchParams?.phase || null;
  const product = await getPublicProduct(slug, supplierFilter);

  if (!product) {
    notFound();
  }

  const rawSafeProduct = sanitizeForClient(product);
  const safeProduct = sanitizePublicProductForViewer(rawSafeProduct, { isAdmin });
  const associatedProtocols = await protocolRepositoryServer.getAssociatedProtocolsForProduct(
    safeProduct.id,
    slug,
    safeProduct.canonicalName || safeProduct.name
  );
  const jsonLd = generateProductJsonLd(safeProduct, BASE_URL);

  const {
    isLabEquipment,
    isPellet,
    isNorma,
    isTeletest,
    isEterna,
    isAesthetic,
    isCosmetics,
    isRawApi,
    sectionLabel,
    sectionUrl,
  } = resolveProductDomain(rawSafeProduct, slug);

  const productName = safeProduct.canonicalName || safeProduct.name || slug;
  const breadcrumbJsonLd = generateBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: sectionLabel, url: sectionUrl },
    { name: productName, url: `/p/${slug}` }
  ], BASE_URL);

  if (isLabEquipment) {
    return (
      <>
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
        {breadcrumbJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          />
        )}
        <LabEquipmentDetail product={safeProduct} slug={slug} baseUrl={BASE_URL} />
      </>
    );
  }

  if (isPellet) {
    return (
      <>
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
        {breadcrumbJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          />
        )}
        <HormonePelletDetail product={safeProduct} slug={slug} baseUrl={BASE_URL} />
      </>
    );
  }

  if (isNorma) {
    return (
      <>
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
        {breadcrumbJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          />
        )}
        <NormaPharmaceuticalDetail product={safeProduct} slug={slug} baseUrl={BASE_URL} />
      </>
    );
  }

  if (isTeletest) {
    return (
      <>
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
        {breadcrumbJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          />
        )}
        <TeletestDiagnosticDetail product={safeProduct} slug={slug} baseUrl={BASE_URL} />
      </>
    );
  }

  // Fetch compact sibling products in the same brand/category (Golden Rule #1: bounded limit)
  const collectionName = safeProduct.brand || safeProduct.category || 'Collection';
  const collectionHref = safeProduct.collectionSlug
    ? `/collection/${encodeURIComponent(safeProduct.collectionSlug)}`
    : (String(safeProduct.brand || '').toLowerCase().includes('colway') ? '/collection/colway' : '');
  const collectionSiblings = isAesthetic
    ? []
    : await productRepositoryServer.getCollectionSiblings({
        brand: safeProduct.brand,
        category: safeProduct.category,
        currentSlug: slug || safeProduct.slug,
        currentId: safeProduct.id,
        maxLimit: 12,
      });

  if (isAesthetic) {
    return (
      <>
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
        {breadcrumbJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          />
        )}
        <AestheticInjectableDetail product={safeProduct} slug={slug} baseUrl={BASE_URL} isQuickView={false} />
      </>
    );
  }
  if (isCosmetics) {
    return (
      <>
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
        {breadcrumbJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          />
        )}
        <CosmeticsDetail
          product={safeProduct}
          collectionSiblings={collectionSiblings}
          collectionName={collectionName}
          collectionHref={collectionHref}
        />
      </>
    );
  }
  if (isEterna) {
    const unifiedEntry = resolveEternaProduct(slug);
    return (
      <>
        {jsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        )}
        {breadcrumbJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
          />
        )}
        {unifiedEntry ? (
          <EternaUnifiedProductDetail product={safeProduct} slug={slug} />
        ) : (
          <EternaGenomicsDetail product={safeProduct} slug={slug} baseUrl={BASE_URL} />
        )}
      </>
    );
  }
  if (isRawApi) {
    const cleanRawSlug = safeProduct.canonicalKey || slug.replace(/^api-/, '').replace(/-bulk$/, '');
    redirect(`/raw/${cleanRawSlug}`);
  }


  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      {breadcrumbJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
        />
      )}
      <PublicDatasheetView 
        product={safeProduct} 
        slug={slug} 
        baseUrl={BASE_URL}
        initialSupplierFilter={supplierFilter}
        initialFormat={initialFormat}
        initialStrength={initialStrength}
        initialLang={initialLang}
        initialViewMode={initialViewMode}
        initialBatch={initialBatch}
        initialPhase={initialPhase}
        associatedProtocols={associatedProtocols}
        collectionSiblings={collectionSiblings}
        collectionName={collectionName}
        collectionHref={collectionHref}
      />
    </>
  );
}

// Blog referrals (?from=blog) never display prices or order controls
export default async function PublicProductRoute(props) {
  const resolvedSearch = await props.searchParams;
  const content = await PublicProductRouteInner(props);
  return (
    <PricingVisibilityProvider hidden={isBlogReferral(resolvedSearch)}>
      {content}
    </PricingVisibilityProvider>
  );
}
