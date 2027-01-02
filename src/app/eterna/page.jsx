import React, { Suspense } from 'react';
import EternaEcosystemHub from '@/components/product/layouts/EternaEcosystemHub';
import { ETERNA_HUB_MODULES, ETERNA_LEGAL_ENTITY } from '@/data/eternaRegistry';
import { productRepositoryServer } from '@/repositories/productRepository.server';
import { listRecentBlogPostsServer } from '@/repositories/blogRepository.server';
import { buildAtlasSocialMetadata } from '@/lib/social/socialMetadataBuilder';

export const revalidate = 300;

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#003666',
};

const ETERNA_KEYWORDS = [
  'ETERNA wellness',
  'ETERNA longevity ecosystem',
  'ETERNA B2B clinic platform',
  'GEN age DNA test',
  'ProAge biological age',
  'AgeScan 48 biomarkers',
  'gut microbiota test Spain',
  'ETERNAi smart ring',
  'Garmin Oura Apple Health longevity sync',
  'EU GDPR anonymous wellness testing',
];

export async function generateMetadata({ searchParams }) {
  const sp = (await searchParams) || {};
  const mod = typeof sp.module === 'string' ? sp.module.toLowerCase() : '';
  const view = typeof sp.view === 'string' ? sp.view.toLowerCase() : '';
  const audience = typeof sp.audience === 'string' ? sp.audience.toLowerCase() : '';

  const reqLang = typeof sp.lang === 'string' && sp.lang.toLowerCase().startsWith('es') ? 'es' : 'en';
  const isEsMeta = reqLang === 'es';

  let title = isEsMeta
    ? 'ETERNA® — Tu ADN es tu mapa. Tu reloj, tu brújula.'
    : 'ETERNA® — Your DNA Is Your Map. Your Watch, Your Compass.';
  let description = isEsMeta
    ? 'Un ecosistema de longevidad RGPD (UE) que une ADN (GEN age), edad biológica (ProAge™), analíticas (AgeScan 35/48), microbiota y 8 wearables. Para Clínicas (B2B) e Individual (18+).'
    : 'One EU-GDPR longevity ecosystem bridging DNA (GEN age), biological age (ProAge™), blood labs (AgeScan 35/48), gut microbiota & 8 wearables. For Clinics (B2B) & Individuals (18+).';
  let imageUrl =
    'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-unified-wellness-ecosystem.jpg';
  let imageAlt = 'ETERNA® Wellness & Longevity Ecosystem';
  let canonicalPath = isEsMeta ? '/eterna?lang=es' : '/eterna';

  if (mod === 'b2b' || (audience === 'b2b' && !view && !mod)) {
    title = isEsMeta
      ? 'ETERNA® Portal Clínico B2B — Demo interactiva de 7 pasos'
      : 'ETERNA® B2B Clinic Platform — 7-Step Interactive Demo';
    description = isEsMeta
      ? 'Portal unificado para clínicas de longevidad: Clientes y Alertas, Genética, Analíticas, Sueño, Actividad, Glucosa (CGM) y Planes. Beta gratuita hasta el 31 ene 2027.'
      : 'Unified light-mode portal for longevity clinics: Clients & Alerts, Genetics, Blood Labs, Sleep, Activity, Glucose (CGM) & Plans. Free Clinic Beta until 31 Jan 2027.';
    imageUrl = 'https://www.atlashealth-services.com/images/products/eterna/eterna-before-after_en.jpg';
    imageAlt = 'ETERNA® B2B Clinic Portal — Before and After';
    canonicalPath = isEsMeta ? '/eterna?audience=b2b&module=b2b&lang=es' : '/eterna?audience=b2b&module=b2b';
  } else if (mod === 'proage') {
    title = isEsMeta
      ? 'ProAge™ — Edad Biológica Proteómica (>1.000 proteínas · PDF 12p)'
      : 'ProAge™ — Biological Age & GrimAge Proteomics (12p PDF)';
    description = isEsMeta
      ? 'Mide tu velocidad real de envejecimiento en 5 sistemas (Cardio, Inflamación, Metabolismo, Inmunidad y Envejecimiento) con el reloj proteómico GrimAge. Retest cada 6–12 meses.'
      : 'Measure your true aging pace across 5 organ systems (Cardio, Inflammation, Metabolism, Immunity, Aging) calibrated with the GrimAge proteomic clock. Retest every 6–12 months.';
    imageUrl = 'https://www.atlashealth-services.com/images/products/eterna/eterna-map-4layers_en.jpg';
    imageAlt = 'ProAge™ Biological Age & ETERNA® 4-Layer Ecosystem';
    canonicalPath = isEsMeta ? '/eterna?audience=b2c&module=proage&lang=es' : '/eterna?audience=b2c&module=proage';
  } else if (mod === 'dna' || mod === 'progen') {
    title = isEsMeta
      ? 'GEN age / ProGen — Mapa Genético (~700K SNPs · PDF 34p)'
      : 'GEN age / ProGen — Lifetime DNA Map (~700K SNPs · 34p PDF)';
    description = isEsMeta
      ? 'Test de saliva en casa o importa tu archivo .TXT/.CSV anterior. Nutrición, deporte, longevidad y farmacogenética (>400 fármacos) bajo RGPD (UE).'
      : 'At-home saliva kit or import your raw .TXT/.CSV file. Nutrition, sport, longevity & pharmacogenetics (>400 drugs) under EU-GDPR standards.';
    imageUrl =
      'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-unified-wellness-ecosystem.jpg';
    imageAlt = 'GEN age / ProGen DNA Map';
    canonicalPath = isEsMeta ? '/eterna?audience=b2c&module=dna&lang=es' : '/eterna?audience=b2c&module=dna';
  } else if (mod === 'agescan') {
    title = isEsMeta
      ? 'AgeScan — Panel de Biomarcadores en Sangre (35 / 48)'
      : 'AgeScan — Blood Biomarker Panel (35 / 48 Markers)';
    description = isEsMeta
      ? 'Analítica cuantitativa de longevidad (35 biomarcadores base o 48 avanzados) conectada a tu panel ETERNA®.'
      : 'Quantitative longevity blood panel (35 base or 48 advanced biomarkers) integrated directly into your ETERNA® dashboard.';
    imageUrl = 'https://www.atlashealth-services.com/images/products/eterna/eterna-map-4layers_en.jpg';
    imageAlt = 'AgeScan 35/48 Blood Biomarker Panel';
    canonicalPath = isEsMeta ? '/eterna?audience=b2c&module=agescan&lang=es' : '/eterna?audience=b2c&module=agescan';
  } else if (view === 'wearables') {
    title = isEsMeta
      ? 'ETERNA® Wearables Abiertos — 8 Plataformas y Anillos Inteligentes'
      : 'ETERNA® Open Wearables — 8 Platforms & Smart Rings';
    description = isEsMeta
      ? 'Sin bloqueo de marca: sincroniza Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings y Dexcom CGM junto a los anillos inteligentes ETERNA.'
      : 'Zero hardware lock-in: sync Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings & Dexcom CGM alongside native ETERNA smart rings.';
    imageUrl =
      'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-open-wearables-smart-rings.jpg';
    imageAlt = isEsMeta ? 'Wearables y Anillos Inteligentes Compatibles con ETERNA®' : 'ETERNA® Compatible Wearables and Smart Rings';
    canonicalPath = isEsMeta ? '/eterna?view=wearables&lang=es' : '/eterna?view=wearables';
  } else if (view === 'insights') {
    title = isEsMeta
      ? 'ETERNA® Insights — Guías Clínicas y Posts de LinkedIn'
      : 'ETERNA® Insights — Clinic Guides & LinkedIn Posts';
    description = isEsMeta
      ? 'Notas oficiales de Atlas y publicaciones de LinkedIn sobre clínicas de longevidad ETERNA®, biomarcadores y wearables abiertos.'
      : 'Official Atlas research notes and LinkedIn posts on ETERNA® longevity clinics, biomarkers and open wearables.';
    imageUrl =
      'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-b2b-clinic-platform.jpg';
    imageAlt = isEsMeta ? 'Insights Clínicos B2B de ETERNA®' : 'ETERNA® B2B Clinic Insights';
    canonicalPath = isEsMeta ? '/eterna?view=insights&lang=es' : '/eterna?view=insights';
  } else if (view === 'app') {
    title = isEsMeta
      ? 'ETERNA® App y Panel Web — Móvil (iOS/Android) y Portátil'
      : 'ETERNA® App & Web Dashboard — Mobile (iOS/Android) & Laptop';
    description = isEsMeta
      ? 'Una sola cuenta de bienestar sincronizada en navegador web y app móvil (Apple Health y Health Connect). Resumen matinal, hábitos, bóveda de analíticas e IA.'
      : 'One synced wellness account on both laptop web browser and mobile app (iOS Apple Health & Android Health Connect). Morning Briefing, habit log, lab vault & Eternity AI.';
    imageUrl = 'https://www.atlashealth-services.com/images/products/eterna/eterna-day-rhythm_en.jpg';
    imageAlt = isEsMeta ? 'Vista General de la App Móvil y Panel Web ETERNA®' : 'ETERNA® Mobile App and Web Dashboard Overview';
    canonicalPath = isEsMeta ? '/eterna?audience=b2c&view=app&lang=es' : '/eterna?audience=b2c&view=app';
  } else if (view === 'pricing') {
    if (audience === 'b2c') {
      title = isEsMeta
        ? 'Configurador de Plan ETERNA® — Crea tu Kit (EUR / USD / AED)'
        : 'ETERNA® Plan Configurator — Build Your Kit (EUR / USD / AED)';
      description = isEsMeta
        ? 'Empieza con ADN GEN age y personaliza tu plan ETERNA® con AgeScan 35/48, edad biológica ProAge™ y App + 8 Wearables. Desglose en vivo en EUR, USD y AED.'
        : 'Start with GEN age DNA and customize your ETERNA® wellness plan with AgeScan 35/48, ProAge™ biological age & App + 8 Wearables sync. Live breakdown in EUR, USD & AED.';
      imageUrl =
        'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-unified-wellness-ecosystem.jpg';
      imageAlt = isEsMeta ? 'Configurador de Plan Personal ETERNA® (EUR / USD / AED)' : 'ETERNA® Personal Plan Configurator (EUR / USD / AED)';
      canonicalPath = isEsMeta ? '/eterna?audience=b2c&view=pricing&lang=es' : '/eterna?audience=b2c&view=pricing';
    } else {
      title = isEsMeta
        ? 'Tarifas ETERNA® — Clínicas B2B y Planes Individuales (EUR / USD / AED)'
        : 'ETERNA® Pricing — B2B Clinics & Individual Plans (EUR / USD / AED)';
      description = isEsMeta
        ? 'Precios indicativos oficiales para planes B2B de clínicas ETERNA® (Beta gratuita hasta 31 ene 2027) y tests individuales (GEN age, AgeScan 35/48, App) en EUR, USD y AED.'
        : 'Official indicative pricing for ETERNA® B2B clinic tiers (Free Beta until 31 Jan 2027) and individual wellness tests (GEN age, AgeScan 35/48, App sync) in EUR, USD & AED.';
      imageUrl =
        'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-b2b-clinic-platform.jpg';
      imageAlt = isEsMeta ? 'Tarifas B2B y B2C de ETERNA® (EUR / USD / AED)' : 'ETERNA® B2B & B2C Pricing (EUR / USD / AED)';
      canonicalPath = isEsMeta ? '/eterna?audience=b2b&view=pricing&lang=es' : '/eterna?audience=b2b&view=pricing';
    }
  }

  return {
    ...buildAtlasSocialMetadata({
      title,
      description,
      canonicalPath,
      lang: reqLang,
      type: 'website',
      imageUrl,
      imageAlt,
      alternateLanguages: false,
    }),
    keywords: ETERNA_KEYWORDS,
    robots: { index: true, follow: true },
  };
}

const ETERNA_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': 'https://www.atlashealth-services.com/eterna#webpage',
      url: 'https://www.atlashealth-services.com/eterna',
      name: 'ETERNA® — Wellness & Longevity Ecosystem (18+)',
      description:
        'Informational preventive wellness ecosystem connecting lifetime DNA (GEN age), ProAge™ biological age, AgeScan 35/48 blood panels, gut microbiota, smart rings, and 8+ compatible wearables under EU GDPR pseudonymized standards. Not a medical device or diagnosis.',
      inLanguage: ['en', 'es'],
      isPartOf: { '@type': 'WebSite', url: 'https://www.atlashealth-services.com' },
    },
    {
      '@type': 'Organization',
      name: ETERNA_LEGAL_ENTITY.legalName,
      taxID: ETERNA_LEGAL_ENTITY.taxId,
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Gijón',
        addressCountry: 'ES',
      },
    },
    {
      '@type': 'ItemList',
      name: 'ETERNA® Wellness Modalities',
      itemListElement: ETERNA_HUB_MODULES.map((mod, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        name: mod.labelEn,
        url: `https://www.atlashealth-services.com/eterna?module=${encodeURIComponent(mod.id)}`,
      })),
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Is ETERNA a medical diagnostic test?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. ETERNA provides informational wellness, prevention, and self-knowledge insights for adults (18+). It does not diagnose conditions or replace medical care.',
          },
        },
        {
          '@type': 'Question',
          name: 'Which wearables are compatible with ETERNA?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'ETERNA syncs with Apple Health, Health Connect, Garmin Connect, Oura Ring, Fitbit, Polar, Withings, and Dexcom CGM (open beta), alongside its native ETERNAi and Health smart rings.',
          },
        },
        {
          '@type': 'Question',
          name: 'How is personal data protected in ETERNA?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Samples travel with an anonymous pseudonymized code without personal names to EU partner labs (Eurofins/IBIAN, Unilabs Barcelona, Lab Dra. Teresa Marín) under EU GDPR / LOPDGDD standards.',
          },
        },
      ],
    },
  ],
};

export default async function EternaOverviewPage({ searchParams }) {
  const sp = (await searchParams) || {};
  const rawCurrency = typeof sp.currency === 'string' ? sp.currency.toUpperCase() : 'EUR';
  const initialCurrency = ['EUR', 'USD', 'AED'].includes(rawCurrency) ? rawCurrency : 'EUR';
  const initialModule = typeof sp.module === 'string' ? sp.module.toLowerCase() : 'dna';
  const initialVariant = typeof sp.variant === 'string' ? sp.variant.toLowerCase() : null;
  const rawAudience = typeof sp.audience === 'string' ? sp.audience.toLowerCase() : '';
  const initialAudience = rawAudience === 'b2b' || rawAudience === 'b2c'
    ? rawAudience
    : (initialModule === 'b2b' ? 'b2b' : null);
  const initialB2bStep = typeof sp.b2bStep === 'string' ? sp.b2bStep.toLowerCase() : null;
  const initialView = typeof sp.view === 'string'
    ? sp.view.toLowerCase()
    : (typeof sp.module === 'string' ? 'module' : (initialAudience === 'b2b' ? 'module' : 'overview'));

  const [rawProducts, rawPosts] = await Promise.all([
    productRepositoryServer
      .listProductsBySupplierServer('supplier-eternadx', { limitCount: 50 })
      .catch(() => []),
    listRecentBlogPostsServer({ maxLimit: 80 }).catch(() => []),
  ]);

  // Serialize related ETERNA posts safely for RSC (no Firestore Timestamp objects)
  const relatedPosts = (Array.isArray(rawPosts) ? rawPosts : [])
    .filter((p) => {
      const id = String(p.id || '').toLowerCase();
      const slug = String(p.slug || '').toLowerCase();
      const tags = Array.isArray(p.tags) ? p.tags.map((t) => String(t).toLowerCase()) : [];
      return (p.status === 'published' || p.publishToBlog === true) && (id.includes('eterna') || slug.includes('eterna') || tags.includes('eterna'));
    })
    .map((p) => {
      const slug = String(p.slug || p.id || '');
      const rawDate = p.publishedAt || p.linkedInSharedAt || p.createdAt;
      const isoDate = rawDate?.toDate
        ? rawDate.toDate().toISOString()
        : typeof rawDate === 'string'
          ? rawDate
          : null;
      return {
        id: String(p.id || slug),
        slug,
        title: String(p.title || slug),
        titleEs: p.translations?.es?.title ? String(p.translations.es.title) : null,
        summary: String(p.summary || p.excerpt || ''),
        summaryEs: p.translations?.es?.summary ? String(p.translations.es.summary) : null,
        coverImage: String(p.coverImage || p.image || p.heroImageUrl || p.imageUrl || ''),
        category: String(p.category || 'Longevity'),
        linkedInShared: Boolean(p.linkedInShared),
        linkedInPostId: p.linkedInPostId ? String(p.linkedInPostId) : null,
        publishedAt: isoDate,
      };
    });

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
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ETERNA_JSON_LD) }}
      />
      <Suspense fallback={<div style={{ minHeight: '100vh', backgroundColor: '#f8fafc' }} />}>
        <EternaEcosystemHub
          initialView={initialView}
          initialModule={initialModule}
          initialVariant={initialVariant}
          initialAudience={initialAudience}
          initialB2bStep={initialB2bStep}
          initialCurrency={initialCurrency}
          liveProducts={liveProducts}
          relatedPosts={relatedPosts}
        />
      </Suspense>
    </>
  );
}
