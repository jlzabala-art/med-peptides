import React from 'react';
import { fetchBrandPricingProductsAction } from '@/actions/pricingActions';
import ColwayPriceListClient from './ColwayPriceListClient';
import { buildBilingualMetadata, normalizeMetaLang } from '@/utils/metadataHelper';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { sanitizePublicProductForViewer } from '@/lib/supplierSanitizer';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ searchParams }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
  const resolvedSearch = await searchParams;
  const lang = normalizeMetaLang(resolvedSearch);
  const ogImageUrl = `${appUrl}/og-colway.png`;

  return buildBilingualMetadata({
    lang,
    topic: 'colway',
    currency: 'AED',
    path: '/pricing/colway',
    siteName: 'Atlas Health Services',
    en: {
      title: 'Colway Medical & Cellular Derma • Official UAE Wholesale Price Schedule',
      description: 'Official UAE B2B price list and landed cost breakdown for Colway native biologically active collagen, trichology hair strengthening systems, and cellular cosmeceuticals.',
    },
    es: {
      title: 'Colway Medical & Cellular Derma • Tarifa Oficial Mayorista EAU',
      description: 'Tarifa oficial B2B y desglose de costes para colágeno nativo bioactivo Colway, sistemas capilares de tricología y cosmecéuticos celulares.',
    },
  });
}

const FALLBACK_COLWAY_PRODUCTS = [
  {
    id: 'colway-colvita',
    sku: 'SKU-COLWAY-COLVITA-60',
    name: 'Colvita Bioactive Native Collagen & Marine Algae',
    subtitle: 'Lyophilized Native Fish Tropocollagen, Fucus Algae & Vitamin E',
    volume: '60 Capsules',
    presentation: 'Luxury Retail Box (60 Capsules in Blister Packs)',
    category: 'Systemic Nutraceutical',
    image: '/images/products/colway/colvita.png',
    keyActives: 'Lyophilized Native Tropocollagen (Triple Helix), Fucus Vesiculosus Algae, Natural Vitamin E',
    clinicalFocus: 'Systemic extracellular matrix support, joint & dermis neocollagenesis, hair follicle anchoring.',
    landedCostAed: 105,
    wholesalePriceAed: 120.75,
    clinicPriceAed: 160,
    retailPriceAed: 210,
    stockStatus: 'In Stock (Dubai)'
  },
  {
    id: 'colway-collagen-vege',
    sku: 'SKU-COLWAY-VEGE-45',
    name: 'Colway Collagen Vege (100% Plant-Based Bioactive Tropocollagen)',
    subtitle: 'Plant Aminogram Replicating Human Tropocollagen Type I',
    volume: '45 mL',
    presentation: 'Airless Precision Dispenser',
    category: 'Bioactive Barrier Care',
    image: '/images/products/colway/vege-collagen.png',
    keyActives: 'Chlorella Vulgaris Hydroxyproline, Young Coconut Water, Centella Asiatica, Niacinamide',
    clinicalFocus: '100% vegan post-procedure recovery, sensitive & rosacea-prone skin soothing, cellular rehydration.',
    landedCostAed: 85,
    wholesalePriceAed: 97.75,
    clinicPriceAed: 135,
    retailPriceAed: 175,
    stockStatus: 'In Stock (Dubai)'
  },
  {
    id: 'colway-strengthening-shampoo',
    sku: 'SKU-COLWAY-STR-SHAMPOO-250',
    name: 'Colway Strengthening Hair Shampoo',
    subtitle: 'Follicular Ostium Cleanser & Microcirculation Activator',
    volume: '250 mL',
    presentation: 'Dispenser Pump Bottle',
    category: 'Trichology & Scalp',
    image: '/images/products/colway/shampoo.png',
    keyActives: 'Native Fish Tropocollagen, Caffeine, Niacinamide, Zinc PCA, Diosmin',
    clinicalFocus: 'Pre-transplant scalp optimization, follicular ostium cleansing, post-FUE maintenance (Day 10+).',
    exWorksCostUsd: 32.69,
    landedCostAed: 120,
    wholesalePriceAed: 138,
    clinicPriceAed: 174,
    retailPriceAed: 216,
    stockStatus: 'In Stock (Dubai)'
  },
  {
    id: 'colway-strengthening-conditioner',
    sku: 'SKU-COLWAY-STR-COND-200',
    name: 'Colway Strengthening Hair Conditioner',
    subtitle: 'Peribulbar Cuticle Sealer & Dermal Matrix Reinforcement',
    volume: '200 mL',
    presentation: 'Flexible Dispenser Tube',
    category: 'Trichology & Scalp',
    image: '/images/products/colway/conditioner.png',
    keyActives: 'Native Collagen, Hydrolyzed Keratin, D-Panthenol, Argan Oil, Cotton Seed Oil',
    clinicalFocus: 'Cuticular barrier restoration, tensile strength enhancement (+24%), shock-loss mitigation.',
    exWorksCostUsd: 32.69,
    landedCostAed: 120,
    wholesalePriceAed: 138,
    clinicPriceAed: 174,
    retailPriceAed: 216,
    stockStatus: 'In Stock (Dubai)'
  },
  {
    id: 'colway-blue-diamond-cream',
    sku: 'SKU-COLWAY-BLUEDIAMOND-50',
    name: 'Colway Blue Diamond Cream',
    subtitle: 'FGF-1 Recombinant Vector & Native Tropocollagen Cellular Emulsion',
    volume: '50 mL',
    presentation: 'Luxury Frosted Cosmetic Jar',
    category: 'Advanced Cellular Anti-Aging',
    image: '/images/products/colway/blue-diamond-cream.png',
    keyActives: 'sh-Polypeptide-1 (bFGF-1), Native Tropocollagen, Liposomal CoQ10, Ceramides NP/AP/EOP, Kinetin',
    clinicalFocus: 'Post-procedure barrier reconstruction (microneedling, laser, peels), deep dermal matrix redensification.',
    landedCostAed: 220,
    wholesalePriceAed: 253,
    clinicPriceAed: 320,
    retailPriceAed: 395,
    stockStatus: 'In Stock (Dubai)'
  },
  {
    id: 'colway-blue-diamond-peeling',
    sku: 'SKU-COLWAY-BLUEDIAMOND-PEELING-75',
    name: 'Colway Blue Diamond Peeling',
    subtitle: 'Diamond Powder Micro-Dermabrasion & Enzymatic Exfoliator',
    volume: '75 mL',
    presentation: 'Cosmetic Treatment Tube',
    category: 'Exfoliation & Cellular Renewal',
    image: '/images/products/colway/blue-diamond-peeling.png',
    keyActives: 'Natural Diamond Dust, Papain Enzymes, Native Collagen, Jojoba Esters',
    clinicalFocus: 'Non-abrasive stratum corneum polishing, transdermal permeability priming before peptide application.',
    landedCostAed: 115,
    wholesalePriceAed: 132.25,
    clinicPriceAed: 175,
    retailPriceAed: 220,
    stockStatus: 'In Stock (Dubai)'
  },
  {
    id: 'colway-collagen-lip-care',
    sku: 'SKU-COLWAY-LIP-CARE',
    name: 'Colway Bioactive Collagen Lip Care',
    subtitle: 'Lipid-Replenishing Transdermal Labial Barrier Balm',
    volume: '4.5 g',
    presentation: 'Precision Twist Stick',
    category: 'Bioactive Barrier Care',
    image: '/images/products/colway/lip-care.png',
    keyActives: 'Native Collagen, Elastin, Shea Butter, Argan Oil, Carnauba Wax, Palmitoyl Oligopeptide',
    clinicalFocus: 'Perioral vermilion border repair, severe cheilitis recovery, post-lip filler hydration and soothing.',
    landedCostAed: 15,
    wholesalePriceAed: 17.25,
    clinicPriceAed: 25,
    retailPriceAed: 35,
    stockStatus: 'In Stock (Dubai)'
  },
  {
    id: 'colway-collagen-wash-gel',
    sku: 'SKU-COLWAY-WASH-250',
    name: 'Colway Cellular Collagen Hydrolipid Wash Gel',
    subtitle: 'Sulphate-Free Physiologic pH 5.5 Intact Cutaneous Cleanser',
    volume: '250 mL',
    presentation: 'Ergonomic Pump Dispenser',
    category: 'Cellular Cleansing',
    image: '/images/products/colway/washing-gel.png',
    keyActives: 'Native Tropocollagen, Aloe Barbadensis, Noni Extract, D-Panthenol',
    clinicalFocus: 'Hypoallergenic facial and full-body preparation, sensitive and compromised post-procedure cutaneous hygiene.',
    landedCostAed: 100,
    wholesalePriceAed: 115,
    clinicPriceAed: 145,
    retailPriceAed: 185,
    stockStatus: 'In Stock (Dubai)'
  }
];

export default async function ColwayPricingPage({ searchParams }) {
  const resolvedSearch = searchParams ? await searchParams : {};
  const rawCur = String(resolvedSearch?.cur || resolvedSearch?.currency || '').toUpperCase();
  const initialCurrency = ['AED', 'USD', 'EUR'].includes(rawCur) ? rawCur : 'AED';
  const rawCat = String(resolvedSearch?.category || '').toLowerCase().trim();
  const isHairLineFocus = rawCat === 'hair' || rawCat === 'trichology' || rawCat === 'trichology & scalp';
  const initialCategory = isHairLineFocus ? 'Trichology & Scalp' : undefined;
  const rawMarket = String(resolvedSearch?.market || resolvedSearch?.region || '').toLowerCase();
  const initialMarket = (rawMarket === 'qatar' || rawMarket === 'qa') ? 'qatar' : 'uae';

  const standaloneProducts = await fetchBrandPricingProductsAction({
    brand: 'colway',
    fallbackProducts: FALLBACK_COLWAY_PRODUCTS,
    excludeCombos: true,
  });

  const isAdmin = await isAdminServerSession();
  const visibleProducts = isAdmin
    ? standaloneProducts
    : standaloneProducts.map((p) => {
        const clean = sanitizePublicProductForViewer(p, { isAdmin: false });
        delete clean.landedCostAed;
        delete clean.exWorksCostUsd;
        delete clean.costPriceEur;
        delete clean.cost;
        delete clean.distributorPriceAed;
        return clean;
      });

  return (
    <ColwayPriceListClient
      initialProducts={visibleProducts}
      initialCurrency={initialCurrency}
      initialCategory={initialCategory}
      isHairLineFocus={isHairLineFocus}
      initialMarket={initialMarket}
    />
  );
}
