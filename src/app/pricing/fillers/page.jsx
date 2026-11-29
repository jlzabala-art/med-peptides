import React from 'react';
import { adminDb } from '@/lib/firebaseAdmin';
import FillersPriceListClient from './FillersPriceListClient';
import { buildBilingualMetadata, normalizeMetaLang } from '@/utils/metadataHelper';
import { buildPricingPageJsonLd } from '@/lib/seoPricingJsonLd';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { sanitizePublicProductForViewer } from '@/lib/supplierSanitizer';
import { extractCost } from '@/lib/pricing/pricingCore';
import { FX_RATES_FROM_EUR } from '@/constants/fxRates';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ searchParams }) {
  const resolvedSearch = await searchParams;
  const lang = normalizeMetaLang(resolvedSearch);
  const currency = String(resolvedSearch?.cur || resolvedSearch?.currency || 'EUR').toUpperCase();
  const validCurrency = ['AED', 'USD', 'EUR'].includes(currency) ? currency : 'EUR';

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';

  return buildBilingualMetadata({
    lang,
    topic: 'fillers',
    currency: validCurrency,
    path: '/pricing/fillers',
    siteName: 'Atlas Health Services',
    en: {
      title: `Dermal Fillers & Skin Boosters • Wholeseller B2B Catalog (${validCurrency})`,
      description: `Direct Wholeseller pricing for 40 CE-marked originals across 8 leading brands (Juvéderm, Restylane, Belotero, Profhilo, Sculptra, Radiesse, PhilArt, Aqualyx). Local stock in Dubai · Fast dispatch & live PDF.`
    },
    es: {
      title: `Fillers Dérmicos y Skin Boosters • Tarifa Wholeseller B2B (${validCurrency})`,
      description: `Precios directos Wholeseller en 40 referencias originales con marcado CE de 8 marcas líderes (Juvéderm, Restylane, Belotero, Profhilo, Sculptra, Radiesse, PhilArt, Aqualyx). Stock local en Dubái · Envío rápido y PDF.`
    }
  });
}

function serializeDoc(doc) {
  const data = doc.data() || {};
  return {
    ...JSON.parse(JSON.stringify(data)),
    id: doc.id,
    slug: data.slug || doc.id
  };
}

export default async function FillersPricingPage({ searchParams }) {
  const resolvedSearch = await searchParams;
  const rawCur = String(resolvedSearch?.cur || resolvedSearch?.currency || '').toUpperCase();
  const initialCurrency = ['EUR', 'AED', 'USD'].includes(rawCur) ? rawCur : 'EUR';
  const initialLang = normalizeMetaLang(resolvedSearch);

  let products = [];
  try {
    if (adminDb) {
      const snap = await adminDb
        .collection('products')
        .where('categoryId', '==', 'dermal-fillers')
        .limit(100)
        .get();

      if (!snap.empty) {
        products = snap.docs
          .map(serializeDoc)
          .filter((p) => p.status !== 'archived' && p.status !== 'hidden' && p.isActive !== false)
          .sort((a, b) => String(a.brand || a.name || '').localeCompare(String(b.brand || b.name || '')));
      }
    }
  } catch (err) {
    console.error('[FillersPricingPage] Firestore query error:', err);
  }

  if (products.length === 0) {
    const { getAestheticInjectablesCatalog } = await import('@/data/aestheticInjectablesRegistry');
    products = getAestheticInjectablesCatalog();
  }

  const isAdmin = await isAdminServerSession();
  const safeProducts = products.map((p) => {
    const costEur = Number(extractCost(p) || p.costPriceEur || p.cost || 0);
    const landedAed = p.landedCostAed ?? Number((costEur * FX_RATES_FROM_EUR.AED).toFixed(2));
    const clinicEur = Number(p.pricing?.clinic?.perUnit ?? p.clinicPriceEur ?? Number((costEur * 1.3225 * 1.15).toFixed(2)));
    const retailEur = Number(p.pricing?.retail?.perUnit ?? p.retailPriceEur ?? Number((clinicEur * 1.3).toFixed(2)));

    const enriched = {
      ...p,
      wholesalePriceAed: p.wholesalePriceAed ?? Number((landedAed * 1.3225).toFixed(2)),
      clinicPriceAed: p.clinicPriceAed ?? Number((clinicEur * FX_RATES_FROM_EUR.AED).toFixed(2)),
      retailPriceAed: p.retailPriceAed ?? Number((retailEur * FX_RATES_FROM_EUR.AED).toFixed(2)),
      ...(isAdmin
        ? {
            landedCostAed: Number(landedAed),
            distributorPriceAed: Number((landedAed * 1.15).toFixed(2)),
          }
        : {}),
    };

    if (isAdmin) return enriched;

    const clean = sanitizePublicProductForViewer(enriched, { isAdmin: false });
    delete clean.cost;
    delete clean.costPriceEur;
    delete clean.landedCostAed;
    delete clean.distributorPriceAed;
    delete clean.exWorksCostUsd;
    return clean;
  });

  const jsonLd = buildPricingPageJsonLd({
    path: '/pricing/fillers',
    name: 'Dermal Fillers & Skin Boosters • Wholeseller B2B Catalog',
    description: 'Direct B2B pricing for 40 CE-marked original aesthetic injectables across Juvéderm, Restylane, Belotero, Profhilo, Sculptra, Radiesse, PhilArt, and Aqualyx.',
    currency: initialCurrency,
    category: 'Dermal Fillers & Aesthetic Injectables',
    products: safeProducts,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <FillersPriceListClient
        initialProducts={safeProducts}
        initialCurrency={initialCurrency}
        initialLang={initialLang}
      />
    </>
  );
}
