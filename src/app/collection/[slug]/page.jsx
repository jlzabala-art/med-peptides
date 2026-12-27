import React from 'react';
import { redirect } from 'next/navigation';
import { fetchProductsAction } from '../../../actions/productsActions';
import CollectionClientWrapper from './CollectionClientWrapper';
import { sanitizeForClient } from '../../../utils/sanitizeForClient';
import { adminDb } from '../../../lib/firebaseAdmin';
import { trackReferralVisitAction } from '@/actions/vialsCatalogActions';
import { resolvePeptideCategory } from '../../../data/peptideCategoriesRegistry';

const BASE_URL = 'https://www.atlashealth-services.com';

const BRAND_METADATA = {
  colway: {
    title: 'Colway® Bioactive Native Collagen, Cosmeceuticals & Trichology | Atlas Clinical Collection',
    description: 'Explore Colway® biologically active freshwater fish tropocollagen (Colvita oral nutriceuticals, Blue Diamond VEP-peptide dermocosmetics, and trichological follicular hair systems). EU GMP and ISO 22716 certified.',
    image: `${BASE_URL}/images/products/colway/colway-dermatology-clinic-hero-v2.jpg`,
    section: 'Clinical Nutriceuticals, Dermocosmetics & Follicular Trichology',
    keywords: ['Colway', 'Native Collagen', 'Colvita', 'Blue Diamond Cream', 'Blue Diamond Peeling', 'Trichology Shampoo', 'Conditioner', 'Baicapil', 'Tropocollagen']
  },
  mcg: {
    title: 'MCG Cosmetics • Follicular Trichology & 5% Procapil® Anti-Hair Loss | Atlas Clinical Collection',
    description: 'Explore MCG Cosmetics medical cosmeceuticals and intensive trichology treatments. Patented 5% Procapil® peptide formulations, botanical DHT blockers, and hair follicle revitalizers.',
    image: `${BASE_URL}/images/products/colway/colway-dermatology-clinic-hero-v2.jpg`,
    section: 'Medical Cosmeceuticals & Follicular Trichology',
    keywords: ['MCG Cosmetics', 'Kapigen', 'Procapil', 'Anti-Hair Loss', 'Biotinyl-GHK', 'Oleanolic Acid', 'Apigenin', 'Trichology Spray']
  },
  norma: {
    title: 'Norma Hellas® Pharmaceuticals • Testosterone Enanthate & TRT | Atlas Clinical Collection',
    description: 'Explore Norma Hellas S.A. pharmaceutical formulations: Testosterone Enanthate/Norma® 250 mg/ml sterile oily depot solution for intramuscular TRT. EU GMP batch-certified by EVER Pharma Jena GmbH.',
    image: `${BASE_URL}/images/products/norma/testosterone-enanthate-norma-250mg.svg`,
    section: 'Hormone Replacement Therapy (TRT) & Endocrinology',
    keywords: ['Norma Hellas', 'Testosterone Enanthate', 'TRT', 'Hormone Replacement Therapy', 'G03BA03', 'EVER Pharma', 'Hypogonadism']
  },
  hormones: {
    title: 'Hormone Replacement Therapy (TRT & BHRT) & Endocrinology | Atlas Clinical Collection',
    description: 'Prescription endocrine optimization and Testosterone Replacement Therapy (TRT): Norma® Testosterone Enanthate 250 mg/ml, bioidentical hormones, and endocrine blood telemetry.',
    image: `${BASE_URL}/images/products/norma/testosterone-enanthate-norma-250mg.svg`,
    section: 'Clinical Endocrinology & Hormone Optimization',
    keywords: ['Hormone Therapy', 'TRT', 'BHRT', 'Testosterone Enanthate', 'Norma Hellas', 'Endocrinology', 'Hypogonadism']
  },
  bloodo: {
    title: 'Bloodo™ Capillary Blood Diagnostics | CE-IVDR Test Kits | Atlas Collection',
    titleEs: 'Bloodo™ Diagnóstico Capilar en Sangre | Kits CE-IVDR | Colección Atlas',
    description: 'Discover Bloodo™ precision Dried Blood Spot (DBS) tests: NAD+ Intracellular, Testosterone+, HbA1c 90-Day, Diurnal Cortisol CAR, Omega-3/6 Ratio & Vitamin D3. ISO 15189 accredited lab analysis.',
    descriptionEs: 'Descubre los tests capilares DBS de precisión Bloodo™: NAD+ Intracelular, Testosterona+, HbA1c 90 Días, Cortisol Diurno CAR, Ratio Omega-3/6 y Vitamina D3. Análisis acreditado ISO 15189.',
    image: `${BASE_URL}/images/products/bloodo/nad.jpg`,
    section: 'Capillary Blood Diagnostics & CE-IVDR Kits',
    sectionEs: 'Diagnóstico Capilar en Sangre y Kits CE-IVDR',
    keywords: ['Bloodo', 'NAD+ Test', 'DBS Test', 'Capillary Blood Test', 'Cortisol Test', 'Testosterone Test', 'HbA1c', 'Omega Ratio']
  },
  ultraperson: {
    title: 'UltraPerson™ Precision Supplements & Longevity Protocols | Atlas Collection',
    description: 'Medical-grade personalization supplements with CoQ10, PQQ, Ashwagandha, Bacopa monnieri, and Apigenin in acid-resistant vegan HPMC capsules. 3-Month AAA Protocol synergy.',
    image: `${BASE_URL}/assets/vials/eterna-longevity.png`,
    section: 'Precision Personalization & Longevity Supplements',
    keywords: ['UltraPerson', 'EU GMP', 'Mitochondrial CoQ10 PQQ', 'Cognitive Focus Bacopa', 'Stress Resilience Ashwagandha', 'Sleep Apigenin', 'Longevity Cellular Renewal']
  },
  eterna: {
    title: 'ETERNA® Multi-Omics Diagnostics & Organ Proteomics | Atlas Collection',
    description: 'Clinical multi-omics integrating high-throughput genomics (+700,000 SNPs), organ-specific biological age proteomics, and longitudinal telemetry for precision longevity medicine.',
    image: `${BASE_URL}/images/products/eterna/eterna-kit-box.png`,
    section: 'Multi-Omics Genomics & Organ Proteomics',
    keywords: ['ETERNA DX', 'Organ Proteomics', 'Epigenetic Age Test', 'Eurofins Longevity', 'Multi-Omics']
  },
  teletest: {
    title: 'TeleTest Analytika® Clinical Genomics & Laboratory Diagnostics | Atlas Collection',
    description: 'Explore TeleTest Analytika® accredited clinical diagnostics: High-resolution HLA Immunogenetics & Celiac Predisposition, plus ICP-MS/MS Hair Tissue Mineral & Heavy Metal Toxicology (HTMA). Generalitat de Catalunya E08750211 & ISO 17025 accredited.',
    image: `${BASE_URL}/images/products/teletest/hla-autoinmunidad.svg`,
    section: 'Clinical Laboratory Diagnostics & Pharmacogenomics',
    keywords: ['TeleTest Analytika', 'Hair Tissue Mineral Analysis', 'HTMA', 'Heavy Metal Toxicology', 'HLA Autoimmunity', 'Celiac Disease Genetics', 'Omega-3 Index', 'ISO 17025 European Reference Laboratory']
  },
  peptides: {
    title: 'Clinical Peptides Portfolio & Lyophilized Vials | Atlas Collection',
    titleEs: 'Catálogo de Péptidos Clínicos y Viales Liofilizados | Colección Atlas',
    description: 'Explore the official clinical peptide collection: high-purity lyophilized 10R vials (≥99.0% HPLC purity, certified mass spectrometry, endotoxin-tested). BPC-157, TB-500, GHK-Cu, Epithalon, MOTS-c, GLP-1 analogues, and secretagogues.',
    descriptionEs: 'Explora la colección clínica oficial de péptidos: viales estériles 10R liofilizados de alta pureza (≥99,0% RP-HPLC, ESI-MS y LAL verificados). BPC-157, TB-500, GHK-Cu, GLOW, Epithalon y análogos GLP-1.',
    ogTopic: 'peptides',
    image: `${BASE_URL}/og-peptides.png`,
    section: 'Lyophilized Clinical Peptides & Monographs',
    sectionEs: 'Péptidos Clínicos Liofilizados y Monografías',
    keywords: ['Clinical Peptides', 'Research Peptides', 'BPC-157', 'TB-500', 'GHK-Cu', 'Epithalon', 'Peptides Catalog', 'Lyophilized Vials']
  },
  supplements: {
    title: 'Clinical Grade Supplements & Nutraceuticals | Atlas Platform',
    titleEs: 'Suplementos de Grado Clínico y Nutracéuticos | Plataforma Atlas',
    description: 'Explore high-purity therapeutic cofactors, mitochondrial precursors, and targeted nutraceuticals formulated to clinical research standards.',
    descriptionEs: 'Explora cofactores terapéuticos de alta pureza, precursores mitocondriales y nutracéuticos formulados bajo estándares de investigación clínica.',
    image: `${BASE_URL}/images/longevity_supps.png`,
    section: 'Clinical Supplements',
    sectionEs: 'Suplementación Clínica',
    keywords: ['Supplements', 'NAD Precursors', 'Mitochondrial Support', 'Nutraceuticals']
  },
  protocols: {
    title: 'Clinical Peptide Protocols & Therapeutic Pathways | Atlas Platform',
    titleEs: 'Protocolos Clínicos con Péptidos y Vías Terapéuticas | Plataforma Atlas',
    description: 'Explore validated clinical protocols for tissue repair, metabolic optimization, neuro-cognitive resilience, and biological longevity.',
    descriptionEs: 'Explora protocolos clínicos validados para reparación tisular, optimización metabólica, resiliencia neurocognitiva y longevidad biológica.',
    ogTopic: 'compendium',
    image: `${BASE_URL}/og-peptides.png`,
    section: 'Clinical Protocols',
    sectionEs: 'Protocolos Clínicos',
    keywords: ['Peptide Protocols', 'Longevity Protocols', 'Tissue Repair Pathways']
  },
  'hair-treatments': {
    title: 'Hair Treatments & Clinical Trichology | Colway® & Peptide Protocols | Atlas Collection',
    description: 'Explore the integrated clinical hair treatment collection: Colway® Baicapil™ anti-loss shampoo & conditioner, native tropocollagen Colvita, lyophilized GHK-Cu copper peptides, and TeleTest® HTMA trace mineral diagnostics.',
    image: `${BASE_URL}/images/products/colway/colway-trichology-banner.jpg`,
    section: 'Clinical Trichology & Follicular Hair Treatments',
    keywords: ['Hair Treatments', 'Trichology', 'Colway Shampoo', 'Colway Conditioner', 'Baicapil', 'GHK-Cu', 'Copper Peptides', 'HTMA', 'Hair Loss', 'Alopecia']
  },
  'weight-management': {
    title: 'Precision Weight Management & Metabolic Health | Peptides & Fagron NutriGen™ | Atlas Collection',
    titleEs: 'Control Metabólico y Gestión de Peso de Precisión | Péptidos y NutriGen™',
    description: 'Evidence-based precision clinical weight management: Dual/triple incretin mimetics (Tirzepatide, Semaglutide, Retatrutide, AOD-9604, Tesofensine), Fagron Genomics NutriGen™ compounded oral formulations, and CE-IVDR Bloodo™ HbA1c telemetry.',
    descriptionEs: 'Gestión clínica metabólica y de peso de precisión: miméticos incretínicos duales y triples (Tirzepatida, Semaglutida, Retatrutida, AOD-9604, Tesofensina) y formulaciones personalizadas.',
    ogTopic: 'peptides',
    image: `${BASE_URL}/og-peptides.png`,
    section: 'Precision Weight Management & Metabolic Compounding',
    sectionEs: 'Gestión Metabólica y Formulación Clínica',
    keywords: ['Weight Management', 'Incretin Agonists', 'Tirzepatide', 'Semaglutide', 'Retatrutide', 'AOD-9604', 'Tesofensine', 'NutriGen', 'Berberine', 'Fagron Genomics', 'HbA1c']
  },
  'weight-loss': {
    title: 'Precision Weight Management & Metabolic Health | Peptides & Fagron NutriGen™ | Atlas Collection',
    titleEs: 'Control Metabólico y Gestión de Peso de Precisión | Péptidos y NutriGen™',
    description: 'Evidence-based precision clinical weight management: Dual/triple incretin mimetics (Tirzepatide, Semaglutide, Retatrutide, AOD-9604, Tesofensine), Fagron Genomics NutriGen™ compounded oral formulations, and CE-IVDR Bloodo™ HbA1c telemetry.',
    descriptionEs: 'Gestión clínica metabólica y de peso de precisión: miméticos incretínicos duales y triples (Tirzepatida, Semaglutida, Retatrutida, AOD-9604, Tesofensina) y formulaciones personalizadas.',
    ogTopic: 'peptides',
    image: `${BASE_URL}/og-peptides.png`,
    section: 'Precision Weight Management & Metabolic Compounding',
    sectionEs: 'Gestión Metabólica y Formulación Clínica',
    keywords: ['Weight Management', 'Incretin Agonists', 'Tirzepatide', 'Semaglutide', 'Retatrutide', 'AOD-9604', 'Tesofensine', 'NutriGen', 'Berberine', 'Fagron Genomics', 'HbA1c']
  },
  'tissue-repair': {
    title: 'Tissue Repair & Rapid Recovery | BPC-157, TB-500 & Native Tropocollagen | Atlas Collection',
    titleEs: 'Reparación Tisular y Recuperación Acelerada | BPC-157, TB-500 y Tropocolágeno',
    description: 'Advanced cellular reconstruction and musculoskeletal recovery: BPC-157, TB-500, KPV, Colway biologically active freshwater fish tropocollagen, and TeleTest® mineral balance.',
    descriptionEs: 'Reconstrucción celular avanzada y recuperación musculoesquelética con BPC-157, TB-500, GHK-Cu, KPV y tropocolágeno nativo.',
    ogTopic: 'peptides',
    image: `${BASE_URL}/og-peptides.png`,
    section: 'Cellular Reconstruction & Musculoskeletal Recovery',
    sectionEs: 'Reconstrucción Celular y Recuperación',
    keywords: ['Tissue Repair', 'BPC-157', 'TB-500', 'Tendon Healing', 'Tropocollagen', 'Wound Healing', 'Recovery']
  },
  'longevity-cellular': {
    title: 'Cellular Longevity & Telomeres | Epithalon, MOTS-c & Multi-Omics | Atlas Collection',
    description: 'Biological age reversal and telomerase activation: Epithalon, MOTS-c, FOXO4-DRI senolytics, ETERNA® 700k SNP Multi-Omics, and Bloodo™ intracellular NAD+ test kits.',
    image: `${BASE_URL}/images/products/eterna/eterna-kit-box.png`,
    section: 'Cellular Longevity & Epigenetics',
    keywords: ['Longevity', 'Epithalon', 'MOTS-c', 'Telomeres', 'ETERNA Multi-Omics', 'NAD+ Intracellular', 'Senolytics']
  },
  'neuro-performance': {
    title: 'Neuro-Performance, Focus & Sleep Optimization | Semax, Selank & DSIP | Atlas Collection',
    description: 'Cognitive enhancement and sleep architecture: Semax (BDNF up-regulation), Selank (GABA anxiolysis without sedation), DSIP (delta sleep peptide), and Bloodo™ Diurnal Cortisol CAR.',
    image: `${BASE_URL}/images/longevity_supps.png`,
    section: 'Neuro-Performance & Sleep Architecture',
    keywords: ['Neuro-Performance', 'Semax', 'Selank', 'DSIP', 'Nootropics', 'BDNF', 'Cortisol CAR', 'Sleep Optimization']
  },
  'dermal-aesthetics': {
    title: 'Dermal Aesthetics & Epigenetic Skin Barrier | Blue Diamond & GHK-Cu | Atlas Collection',
    description: 'Clinical dermocosmetics and extracellular matrix neocollagenesis: Colway® Blue Diamond epigenetic VEP peptides, freshwater fish tropocollagen, and GHK-Cu copper peptides.',
    image: `${BASE_URL}/images/products/colway/colway-dermatology-clinic-hero-v2.jpg`,
    section: 'Clinical Dermocosmetics & Skin Barrier',
    keywords: ['Dermal Aesthetics', 'Blue Diamond', 'Colway', 'GHK-Cu', 'Decorin', 'VEP Peptides', 'Tropocollagen']
  },
  'aesthetic-injectables': {
    title: 'Aesthetic Injectables Clinical Portfolio | Dermal Fillers, Biostimulators & Polynucleotides | Atlas Collection',
    description: 'Explore the complete 40-SKU aesthetic injectables collection: JUVÉDERM®, TEOXANE RHA®, Restylane®, Sculptra® PLLA, RADIESSE® CaHA, BELOTERO®, Neauvia® PEG-HA, PhilArt® Polynucleotides & AQUALYX®.',
    image: `${BASE_URL}/images/products/colway/colway-dermatology-clinic-hero-v2.jpg`,
    section: 'Aesthetic Injectables & Biostimulators',
    keywords: ['Dermal Fillers', 'Juvederm', 'Teoxane', 'Restylane', 'Sculptra', 'Radiesse', 'Belotero', 'Neauvia', 'PhilArt', 'Aqualyx']
  },
  'telstar-lyophilizers': {
    title: 'Telstar® (Syntegon) Laboratory & Pilot GMP Freeze Dryers • 2027 Portfolio | Atlas Collection',
    titleEs: 'Liofilizadores Telstar® (Syntegon) Laboratorio y GMP • Catálogo 2027 | Colección Atlas',
    description: 'Official 2027 Syntegon Telstar Technologies freeze dryers portfolio: LYOQUEST (-55/-85/Arctic/Teflon), LYOALFA floor-standing, and LYOBETA pilot/GMP cabinet lyophilizers with modular chambers, pumps & IQ-OQ services.',
    descriptionEs: 'Catálogo oficial 2027 de liofilizadores Syntegon Telstar Technologies: series LYOQUEST (-55/-85/Arctic/Teflon), LYOALFA de pie y LYOBETA GMP/piloto con configurador modular.',
    ogTopic: 'compendium',
    image: `${BASE_URL}/og-catalog.png`,
    section: 'Laboratory & GMP Lyophilization Equipment',
    sectionEs: 'Equipos de Liofilización de Laboratorio y GMP',
    keywords: ['Telstar', 'Syntegon', 'LyoQuest', 'LyoAlfa', 'LyoBeta', 'Freeze Dryer', 'Lyophilizer', 'Lyosuite', 'GMP']
  }
};

// Aliases for seamless routing and brand discovery
BRAND_METADATA.ultraman = BRAND_METADATA.ultraperson;
BRAND_METADATA['injectables'] = BRAND_METADATA['aesthetic-injectables'];
BRAND_METADATA['dermal-fillers'] = BRAND_METADATA['aesthetic-injectables'];
BRAND_METADATA['fillers'] = BRAND_METADATA['aesthetic-injectables'];
BRAND_METADATA['hair-treatment'] = BRAND_METADATA['hair-treatments'];
BRAND_METADATA['trichology'] = BRAND_METADATA['hair-treatments'];
BRAND_METADATA['hair'] = BRAND_METADATA['hair-treatments'];
BRAND_METADATA['trichotest'] = BRAND_METADATA['hair-treatments'];
BRAND_METADATA['weight'] = BRAND_METADATA['weight-management'];
BRAND_METADATA['weight-loss'] = BRAND_METADATA['weight-management'];
BRAND_METADATA['metabolic'] = BRAND_METADATA['weight-management'];
BRAND_METADATA['nutrigen'] = BRAND_METADATA['weight-management'];
BRAND_METADATA['repair'] = BRAND_METADATA['tissue-repair'];
BRAND_METADATA['recovery'] = BRAND_METADATA['tissue-repair'];
BRAND_METADATA['longevity'] = BRAND_METADATA['longevity-cellular'];
BRAND_METADATA['neuro'] = BRAND_METADATA['neuro-performance'];
BRAND_METADATA['cognitive'] = BRAND_METADATA['neuro-performance'];
BRAND_METADATA['dermal'] = BRAND_METADATA['dermal-aesthetics'];
BRAND_METADATA['telstar'] = BRAND_METADATA['telstar-lyophilizers'];
BRAND_METADATA['lyophilizers'] = BRAND_METADATA['telstar-lyophilizers'];
BRAND_METADATA['freeze-dryers'] = BRAND_METADATA['telstar-lyophilizers'];

export async function generateMetadata({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const lang = String(resolvedSearch?.lang || '').toLowerCase() === 'es' ? 'es' : 'en';
  const isEs = lang === 'es';
  const rawSlug = (resolvedParams?.slug || '').toLowerCase();
  const slug = rawSlug === 'ultraman' ? 'ultraperson' : rawSlug;

  const meta = BRAND_METADATA[slug] || {
    title: isEs
      ? `${slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : 'Catálogo'} | Colección Atlas`
      : `${slug ? slug.charAt(0).toUpperCase() + slug.slice(1) : 'Catalog'} | Atlas Collection`,
    description: isEs
      ? `Explora nuestro catálogo especializado de ${slug} y formulaciones clínicas en Atlas Health.`
      : `Explore our specialized ${slug} catalog and clinical formulations at Atlas Health.`,
    ogTopic: 'peptides',
    image: `${BASE_URL}/api/og?topic=peptides&lang=${lang}`,
    section: isEs ? 'Catálogo Clínico' : 'Clinical Catalog'
  };

  const localizedTitle = isEs ? (meta.titleEs || meta.title) : meta.title;
  const localizedDescription = isEs ? (meta.descriptionEs || meta.description) : meta.description;
  const localizedSection = isEs ? (meta.sectionEs || meta.section) : meta.section;

  // Resolve WhatsApp-compatible raster PNG (never broken /images/og-* or .svg)
  const rawMetaImage = String(meta.image || '');
  const inferredTopic = meta.ogTopic
    || (slug.includes('teletest') || slug.includes('eterna') ? 'genomics'
      : slug.includes('bloodo') ? 'bloodo'
      : slug.includes('colway') ? 'colway'
      : slug.includes('fillers') || slug.includes('aesthetic') ? 'fillers'
      : slug.includes('telstar') || slug.includes('lyophil') ? 'compendium'
      : 'peptides');
  const resolvedImage = (!rawMetaImage
    || rawMetaImage.includes('/images/og-')
    || rawMetaImage.toLowerCase().endsWith('.svg')
    || isEs && meta.ogTopic)
    ? `${BASE_URL}/api/og?topic=${inferredTopic}&lang=${lang}`
    : rawMetaImage;

  const canonicalUrl = `${BASE_URL}/collection/${slug}${isEs ? '?lang=es' : ''}`;
  const isPng = resolvedImage.toLowerCase().endsWith('.png') || resolvedImage.includes('/api/og');
  const imageType = isPng ? 'image/png' : 'image/jpeg';

  return {
    title: localizedTitle,
    description: localizedDescription,
    alternates: {
      canonical: canonicalUrl,
      languages: {
        en: `${BASE_URL}/collection/${slug}?lang=en`,
        es: `${BASE_URL}/collection/${slug}?lang=es`,
      },
    },
    openGraph: {
      title: localizedTitle,
      description: localizedDescription,
      url: canonicalUrl,
      siteName: isEs ? 'Plataforma Clínica Atlas Health' : 'Atlas Clinical Healthcare Platform',
      images: [
        {
          url: resolvedImage,
          secureUrl: resolvedImage,
          width: 1200,
          height: 630,
          type: imageType,
          alt: localizedTitle,
        },
      ],
      type: 'website',
      locale: isEs ? 'es_ES' : 'en_US',
    },
    twitter: {
      card: 'summary_large_image',
      title: localizedTitle,
      description: localizedDescription,
      images: [resolvedImage],
    },
    other: {
      'article:section': localizedSection,
    },
    robots: { index: true, follow: true },
  };
}

// Server-side targeted product fetching for brand collections
async function fetchTargetedBrandProducts(brandSlug) {
  const s = brandSlug.toLowerCase();
  const targetBrand = (s === 'ultraman') ? 'ultraperson' : s;

  // Syntegon Telstar Laboratory & Pilot GMP Freeze Dryers (14 base units, 2027 tariff)
  if (targetBrand === 'telstar-lyophilizers' || targetBrand === 'telstar' || targetBrand === 'lyophilizers' || targetBrand === 'freeze-dryers') {
    try {
      if (adminDb) {
        const snap = await adminDb
          .collection('products')
          .where('collectionSlug', '==', 'telstar-lyophilizers')
          .limit(50)
          .get();
        const list = [];
        snap.forEach((d) => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          list.push({ id: d.id, ...data });
        });
        if (list.length > 0) return list.sort((a, b) => (a.listPriceEur || 0) - (b.listPriceEur || 0));
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Telstar Firestore error, falling back to registry:', e?.message);
    }
    const { getAllTelstarEquipment } = await import('../../../data/telstarLyophilizersRegistry');
    return getAllTelstarEquipment();
  }

  // UltraPerson fallback: if Firestore is empty or unreachable, return official clinical registry items
  if (targetBrand === 'ultraperson') {
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products').get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          const id = (d.id || '').toLowerCase();
          const brand = (data.brand || data.brandId || '').toLowerCase();
          // Precise UltraPerson matching without cross-contamination with other products
          if (id.startsWith('ultraperson-') || brand.includes('ultraperson')) {
            list.push({ id: d.id, ...data });
          }
        });
        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Firestore read error, falling back to registry:', e.message);
    }

    const { CLINICAL_SUPPLEMENTS } = await import('../../../data/clinicalSupplementsRegistry');
    return Object.values(CLINICAL_SUPPLEMENTS).filter(p => p.id?.startsWith('ultraperson-') || p.slug?.startsWith('ultraperson-'));
  }

  // TeleTest: bounded Firestore query via productRepositoryServer (no full-collection scan)
  // enriched with canonical English metadata so Spanish Firestore fields never leak into EN mode.
  if (targetBrand === 'teletest') {
    const { getTeletestCatalog, getTeletestProductBySlug } = await import('../../../data/teletestRegistry');
    const { productRepositoryServer } = await import('@/repositories/productRepository.server');
    try {
      const dbList = await productRepositoryServer.listProductsBySupplierServer('supplier-teletest', { limitCount: 50 });
      if (dbList.length > 0) {
        return dbList.map((data) => {
          const reg = getTeletestProductBySlug(data.id) || getTeletestProductBySlug(data.slug) || {};
          return {
            ...data,
            ...reg,
            // Preserve live Firestore commercial & lifecycle fields
            id: data.id,
            slug: reg.slug || data.slug || data.id,
            price: data.price ?? reg.price,
            status: data.status || reg.status,
            inStock: data.inStock ?? reg.inStock,
            variants: Array.isArray(data.variants) && data.variants.length > 0 ? data.variants : reg.variants,
            // Keep Spanish Firestore copy under .es for ES toggle without polluting EN default
            es: {
              ...(reg.es || {}),
              ...(data.name ? { name: data.name, title: data.title || data.name } : {}),
              ...(data.shortDescription ? { shortDescription: data.shortDescription } : {}),
              ...(data.description ? { description: data.description } : {}),
            },
          };
        });
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] TeleTest Firestore error, falling back to registry:', e.message);
    }

    return getTeletestCatalog();
  }

  // Clinical Peptides Collection: NPLAB (+15% Mediluxe + +15% Nikolas Wholeseller = Cost * 1.15 * 1.15) & Lyophilized Formulations
  if (targetBrand === 'peptides' || targetBrand === 'nplabs' || targetBrand === 'nplab') {
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products')
          .where('supplierIds', 'array-contains', 'supplier-nplabs')
          .limit(150)
          .get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          if (data.productType === 'raw_material' || data.category === 'raw_material') return;
          if (data.type === 'pellet' || data.productType === 'pellet' || data.isPellet === true || data.is_pellet === true) return;

          const variants = Array.isArray(data.variants) ? data.variants : [];
          const nplabVariants = variants.filter(v => {
            const vSupp = String(v.supplierId || v.supplier_id || v.supplier || v.supplierName || '').toLowerCase();
            return vSupp.includes('nplab') || vSupp.includes('np-lab') || vSupp.includes('np lab');
          }).map(v => {
            const costEur = Number(v.price_eur ?? v.cost ?? v.pricing?.master?.perUnit ?? v.unit_price ?? 50);
            const mediluxePriceEur = Number((costEur * 1.15).toFixed(2));
            const nikolasPublicPriceEur = Number((mediluxePriceEur * 1.15).toFixed(2));
            return {
              ...v,
              cost: costEur,
              costPrice: costEur,
              price_eur: costEur,
              mediluxePrice: mediluxePriceEur,
              wholesalePrice: mediluxePriceEur,
              clinicPrice: nikolasPublicPriceEur,
              price: nikolasPublicPriceEur,
              unit_price: nikolasPublicPriceEur,
              currency: 'EUR'
            };
          });

          if (nplabVariants.length > 0) {
            const primaryVar = nplabVariants[0];
            list.push({
              id: d.id,
              ...data,
              category: resolvePeptideCategory({ id: d.id, ...data }),
              costPrice: primaryVar.costPrice,
              cost: primaryVar.cost,
              mediluxePrice: primaryVar.mediluxePrice,
              wholesalePrice: primaryVar.wholesalePrice,
              clinicPrice: primaryVar.clinicPrice,
              price: primaryVar.price,
              priceEur: primaryVar.price,
              currency: 'EUR',
              variants: nplabVariants,
              supplierId: 'supplier-nplabs',
              supplierName: 'NP Labs International',
              referralPartner: 'Nikolaos Psathas (NP Labs)',
              referralLink: 'https://www.atlashealth-services.com/c/CAT-RX-7482',
              mediluxeMarkupPercent: 15,
              wholesalerMarkupPercent: 15,
              referralMarkupPercent: 32.25
            });
          }
        });

        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Peptides Firestore error, falling back to registry:', e.message);
    }

    const { getLotuslandPeptidesCatalog } = await import('../../../data/lotuslandPeptidesRegistry');
    return getLotuslandPeptidesCatalog();
  }

  // Hair Treatments Collection: Strictly 3 Sections:
  // 1) 6 TrichoTest Compounded Formulations
  // 2) Hair Peptides (GHK-Cu & TB-500)
  // 3) 2 Colway Hair Products (Strengthening Anti-Hair Loss Shampoo & Conditioner)
  if (targetBrand === 'hair-treatments' || targetBrand === 'hair-treatment' || targetBrand === 'trichology' || targetBrand === 'hair' || targetBrand === 'trichotest') {
    let compoundedList = [];
    try {
      const { getTrichoCompoundedCatalog } = await import('../../../data/trichoCompoundedRegistry');
      compoundedList = getTrichoCompoundedCatalog();
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Tricho compounding registry load error:', e);
    }

    const colwayHairItems = [];
    try {
      const { COLWAY_PRODUCTS_INCI_REGISTRY } = await import('../../../data/colwayInciRegistry');
      const trichKeys = [
        { key: 'colway-strengthening-shampoo', costEur: 22.00, retailEur: 39.00 },
        { key: 'colway-strengthening-conditioner', costEur: 24.00, retailEur: 42.00 }
      ];
      trichKeys.forEach(({ key, costEur, retailEur }) => {
        if (COLWAY_PRODUCTS_INCI_REGISTRY[key]) {
          colwayHairItems.push({
            id: key,
            ...COLWAY_PRODUCTS_INCI_REGISTRY[key],
            supplier: 'Colway',
            brand: 'Colway',
            category: 'colway-hair',
            costPriceEur: costEur,
            costPrice: costEur,
            wholesalePriceEur: Math.round(costEur * 1.20 * 100) / 100,
            clinicPriceEur: Math.round(costEur * 1.30 * 100) / 100,
            priceEur: retailEur,
            price: retailEur
          });
        }
      });
    } catch (err) {
      console.warn('[fetchTargetedBrandProducts] Colway hair registry error:', err?.message);
    }

    const hairPeptidesList = [];
    try {
      const { getLotuslandPeptidesCatalog } = await import('../../../data/lotuslandPeptidesRegistry');
      const peps = getLotuslandPeptidesCatalog();
      peps.forEach(p => {
        const pid = (p.id || '').toLowerCase();
        const pname = (p.name || p.title || '').toLowerCase();
        if (pid.includes('ghk') || pname.includes('ghk') || pid.includes('tb-500') || pid.includes('tb500')) {
          const isGhk100 = pid.includes('100') || pname.includes('100');
          const isTb500 = pid.includes('tb-500') || pid.includes('tb500');
          const defaultCost = isGhk100 ? 38.00 : isTb500 ? 28.00 : 24.00;
          const defaultRetail = isGhk100 ? 65.00 : isTb500 ? 48.00 : 42.00;
          const cost = Number(p.costPriceEur || p.costPrice || p.cost || defaultCost);
          hairPeptidesList.push({
            ...p,
            category: 'peptides',
            costPriceEur: cost,
            costPrice: cost,
            wholesalePriceEur: Math.round(cost * 1.20 * 100) / 100,
            clinicPriceEur: Math.round(cost * 1.30 * 100) / 100,
            priceEur: Number(p.priceEur || p.price || defaultRetail),
            price: Number(p.priceEur || p.price || defaultRetail)
          });
        }
      });
    } catch (err) {
      console.warn('[fetchTargetedBrandProducts] Hair peptides error:', err?.message);
    }

    return [
      ...compoundedList,
      ...hairPeptidesList,
      ...colwayHairItems
    ];
  }

  // Weight Management & Metabolic Health Collection: Incretins + Lipolytics + Fagron NutriGen Oral Compounding
  if (targetBrand === 'weight-management' || targetBrand === 'weight-loss' || targetBrand === 'weight' || targetBrand === 'metabolic' || targetBrand === 'nutrigen') {
    let compoundedWeightList = [];
    try {
      const { getWeightManagementCompoundedCatalog } = await import('../../../data/weightManagementCompoundedRegistry');
      compoundedWeightList = getWeightManagementCompoundedCatalog();
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Weight compounding registry load error:', e);
    }

    try {
      if (adminDb) {
        const snap = await adminDb.collection('products').get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          const id = (d.id || '').toLowerCase();
          const name = (data.name || data.title || '').toLowerCase();
          const str = (id + ' ' + name + ' ' + (data.category || '') + ' ' + JSON.stringify(data.keywords || [])).toLowerCase();

          const isIncretinOrLipolytic = id.includes('semaglutide') || id.includes('tirzepatide') || id.includes('retatrutide') || id.includes('tesamorelin') || id.includes('aod') || id.includes('cagrilintide') || id.includes('mots') || id.includes('tesofensine');
          const isNutrigen = id.includes('nutrigen') || str.includes('nutrigen') || str.includes('berberine');
          const isMetabolicTest = id.includes('bloodo-hba1c') || str.includes('hba1c') || str.includes('glycat');
          const isMetabolicSupp = (id.includes('ultraperson') || id.includes('ultraman')) && (str.includes('coq10') || str.includes('energy') || str.includes('metabolic'));

          if (isIncretinOrLipolytic || isNutrigen || isMetabolicTest || isMetabolicSupp) {
            list.push({ id: d.id, ...data });
          }
        });

        // Ensure all 9 precision compounded weight management formulations are included
        compoundedWeightList.forEach(c => {
          if (!list.some(item => item.id === c.id || item.slug === c.slug)) {
            list.unshift(c);
          }
        });

        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Weight Loss Firestore error:', e.message);
    }

    const fallbackList = [...compoundedWeightList];
    try {
      const { getLotuslandPeptidesCatalog } = await import('../../../data/lotuslandPeptidesRegistry');
      const peps = getLotuslandPeptidesCatalog();
      peps.forEach(p => {
        const pid = (p.id || '').toLowerCase();
        if (pid.includes('semaglutide') || pid.includes('tirzepatide') || pid.includes('retatrutide') || pid.includes('tesamorelin') || pid.includes('aod') || pid.includes('mots')) {
          if (!fallbackList.some(item => item.id === p.id)) {
            fallbackList.push(p);
          }
        }
      });
    } catch (err) {
      console.warn('[fetchTargetedBrandProducts] Weight Loss products fallback error:', err?.message);
    }
    return fallbackList;
  }

  // Tissue Repair & Rapid Recovery: BPC-157, TB-500, Tropocollagen
  if (targetBrand === 'tissue-repair' || targetBrand === 'repair' || targetBrand === 'recovery') {
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products').get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          const id = (d.id || '').toLowerCase();
          const name = (data.name || data.title || '').toLowerCase();
          const str = (id + ' ' + name + ' ' + (data.category || '')).toLowerCase();

          const isRepairPeptide = id.includes('bpc') || id.includes('tb-500') || id.includes('tb500') || id.includes('kpv');
          const isColwayRepair = str.includes('colway') && (str.includes('colvita') || str.includes('vege') || str.includes('wash'));

          if (isRepairPeptide || isColwayRepair) {
            list.push({ id: d.id, ...data });
          }
        });
        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Tissue Repair query error:', e?.message);
    }

    const fallbackList = [];
    try {
      const { getLotuslandPeptidesCatalog } = await import('../../../data/lotuslandPeptidesRegistry');
      const peps = getLotuslandPeptidesCatalog();
      peps.forEach(p => {
        const pid = (p.id || '').toLowerCase();
        if (pid.includes('bpc') || pid.includes('tb-500')) fallbackList.push(p);
      });
    } catch (err) {
      console.warn('[fetchTargetedBrandProducts] Lotusland repair fallback error:', err?.message);
    }
    return fallbackList;
  }

  // Cellular Longevity & Telomeres: Epithalon, MOTS-c, ETERNA, Bloodo NAD+
  if (targetBrand === 'longevity-cellular' || targetBrand === 'longevity') {
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products').get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          const id = (d.id || '').toLowerCase();
          const str = (id + ' ' + (data.name || '') + ' ' + (data.title || '')).toLowerCase();

          const isLongevity = id.includes('epithalon') || id.includes('mots') || id.includes('foxo') || id.includes('nad') || id.includes('eterna') || str.includes('longevity');
          if (isLongevity) list.push({ id: d.id, ...data });
        });
        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Longevity query error:', e?.message);
    }
  }

  // Neuro-Performance & Sleep: Semax, Selank, DSIP, Cortisol
  if (targetBrand === 'neuro-performance' || targetBrand === 'neuro' || targetBrand === 'cognitive') {
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products').get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          const id = (d.id || '').toLowerCase();
          const str = (id + ' ' + (data.name || '') + ' ' + (data.title || '')).toLowerCase();

          const isNeuro = id.includes('semax') || id.includes('selank') || id.includes('dsip') || str.includes('cortisol') || str.includes('focus') || str.includes('sleep');
          if (isNeuro) list.push({ id: d.id, ...data });
        });
        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Neuro query error:', e?.message);
    }
  }

  // Dermal Aesthetics: Colway Blue Diamond, GHK-Cu, Colvita
  if (targetBrand === 'dermal-aesthetics' || targetBrand === 'dermal') {
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products').get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          const id = (d.id || '').toLowerCase();
          const str = (id + ' ' + (data.name || '') + ' ' + (data.title || '')).toLowerCase();

          const isDermal = id.includes('diamond') || id.includes('ghk') || id.includes('vege') || id.includes('colvita') || str.includes('dermal') || str.includes('peeling');
          if (isDermal) list.push({ id: d.id, ...data });
        });
        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Dermal query error:', e?.message);
    }
  }

  // Aesthetic Injectables: Juvéderm, Teoxane, Galderma, Merz, Neauvia, Aqualyx, Croma PhilArt (40 SKUs)
  if (targetBrand === 'aesthetic-injectables' || targetBrand === 'injectables' || targetBrand === 'dermal-fillers' || targetBrand === 'fillers') {
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products')
          .where('categoryId', '==', 'dermal-fillers')
          .limit(100)
          .get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          list.push({ id: d.id, ...data });
        });
        if (list.length > 0) return list;
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Aesthetic Injectables Firestore error:', e.message);
    }

    const { getAestheticInjectablesCatalog } = await import('../../../data/aestheticInjectablesRegistry');
    return getAestheticInjectablesCatalog();
  }

  // Hormones, BHRT, Pellets & TRT (Pharmapolis Bulgaria 43 Master Preparations + Norma / NP LABS)
  if (targetBrand === 'hormones' || targetBrand === 'bhrt' || targetBrand === 'trt' || targetBrand === 'norma' || targetBrand === 'pharmapolis') {
    const { getPharmapolisHormonesCatalog } = await import('../../../data/pharmapolisHormonesRegistry');
    const pharmapolisList = getPharmapolisHormonesCatalog();
    try {
      if (adminDb) {
        const snap = await adminDb.collection('products')
          .where('track', '==', 'hormones')
          .limit(120)
          .get();
        const list = [];
        snap.forEach(d => {
          const data = d.data();
          if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
          if (d.id.startsWith('pharmapolis-hormone-') || data.brand === 'pharmapolis' || d.id.includes('norma')) {
            list.push({ id: d.id, ...data });
          }
        });
        if (list.length > 0) {
          return list.sort((a, b) => (a.itemNumber || 999) - (b.itemNumber || 999));
        }
      }
    } catch (e) {
      console.warn('[fetchTargetedBrandProducts] Hormones Firestore error, using EU GMP registry:', e.message);
    }
    return pharmapolisList;
  }

  if (!adminDb) return [];
  try {
    const snap = await adminDb.collection('products').get();
    const list = [];
    snap.forEach(d => {
      const data = d.data();
      if (data.status === 'archived' || data.status === 'hidden' || data.isActive === false) return;
      const str = (d.id + ' ' + (data.name || '') + ' ' + (data.title || '') + ' ' + (data.supplier || '') + ' ' + (data.brand || '') + ' ' + (data.category || '') + ' ' + JSON.stringify(data.keywords || [])).toLowerCase();

      let matches = false;
      if (s === 'colway') {
        matches = str.includes('colway');
      } else if (s === 'bloodo') {
        matches = str.includes('bloodo') || ((data.category === 'diagnostic_test' || str.includes('dbs')) && (d.id.includes('test') || data.sampleType?.includes('DBS')));
      } else if (s === 'eterna') {
        matches = str.includes('eterna') || str.includes('proteom') || d.id.startsWith('eternadx-') || d.id.startsWith('eterna-');
      } else if (s === 'teletest') {
        matches = str.includes('teletest') || d.id.startsWith('teletest-') || data.supplierId === 'supplier-teletest';
      }

      if (matches) {
        list.push({ id: d.id, ...data });
      }
    });
    return list;
  } catch (err) {
    console.error(`[fetchTargetedBrandProducts] Error loading ${s}:`, err);
    return [];
  }
}

export default async function NextCollectionPage({ params, searchParams }) {
  const resolvedParams = await params;
  const resolvedSearch = await searchParams;
  const rawSlug = (resolvedParams?.slug || '').toLowerCase();
  const slug = rawSlug === 'ultraman' ? 'ultraperson' : rawSlug;

  if (slug === 'protocols' || slug === 'protocol' || slug === 'proto') {
    redirect('/proto');
  }

  // Canonical consolidation: brand collections with dedicated GCP B2B pricing pages
  // redirect cleanly to /pricing/* while preserving all query parameters.
  const CANONICAL_PRICING_REDIRECTS = {
    peptides: '/pricing/peptides?view=cards',
    pellets: '/pricing/pellets',
    'hormone-pellets': '/pricing/pellets',
    'subcutaneous-pellets': '/pricing/pellets',
    colway: '/pricing/colway',
    bloodo: '/pricing/bloodo',
    hormones: '/pricing/bhrt',
    bhrt: '/pricing/bhrt',
    trt: '/pricing/bhrt',
    norma: '/pricing/bhrt',
    pharmapolis: '/pricing/bhrt',
    fillers: '/pricing/fillers',
    'dermal-fillers': '/pricing/fillers',
    injectables: '/pricing/fillers',
    'aesthetic-injectables': '/pricing/fillers',
    '24genomics': '/pricing/24genetics',
    '24genetics': '/pricing/24genetics',
  };

  if (CANONICAL_PRICING_REDIRECTS[slug]) {
    const [basePath, defaultQuery] = CANONICAL_PRICING_REDIRECTS[slug].split('?');
    const forward = new URLSearchParams(defaultQuery || '');
    for (const [k, v] of Object.entries(resolvedSearch || {})) {
      if (v != null && v !== '') {
        forward.set(k === 'cur' ? 'currency' : k, Array.isArray(v) ? v[0] : String(v));
      }
    }
    const qs = forward.toString();
    redirect(qs ? `${basePath}?${qs}` : basePath);
  }

  const ref = resolvedSearch?.ref || resolvedSearch?.referral || null;
  const code = resolvedSearch?.code || ref;

  if (ref) {
    trackReferralVisitAction({
      wholesalerId: ref,
      referralCode: code,
      collection: slug
    }).catch(() => { });
  }

  const ALL_TARGETED_SLUGS = [
    'colway', 'bloodo', 'ultraperson', 'eterna', 'teletest', 'peptides',
    'hair-treatments', 'hair-treatment', 'trichology', 'hair', 'trichotest',
    'weight-management', 'weight-loss', 'weight', 'metabolic', 'nutrigen',
    'tissue-repair', 'repair', 'recovery',
    'longevity-cellular', 'longevity',
    'neuro-performance', 'neuro', 'cognitive',
    'dermal-aesthetics', 'dermal',
    'aesthetic-injectables', 'injectables', 'dermal-fillers', 'fillers',
    'hormones', 'bhrt', 'trt', 'norma', 'pharmapolis',
    'telstar-lyophilizers', 'telstar', 'lyophilizers', 'freeze-dryers'
  ];

  let catalog;
  if (ALL_TARGETED_SLUGS.includes(slug)) {
    catalog = await fetchTargetedBrandProducts(slug);
  } else {
    catalog = await fetchProductsAction({ limitCount: 200 });
  }

  const safeCatalog = sanitizeForClient(catalog || []);

  // Compute category counts on server side (Rule #22 - Server-Side Facet Calculations)
  const { computeServerCategoryCounts } = await import('../../../data/peptideCategoriesRegistry');
  const serverCategoryCounts = computeServerCategoryCounts(safeCatalog || [], slug);

  return (
    <CollectionClientWrapper
      serverParams={{ ...resolvedParams, slug }}
      referralRef={ref}
      initialProducts={safeCatalog}
      serverCategoryCounts={serverCategoryCounts}
    />
  );
}

export const revalidate = 60;
