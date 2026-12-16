'use server';

import { adminDb } from '@/lib/firebaseAdmin';
import { FieldValue } from 'firebase-admin/firestore';
import { filterProductVariantsStrictly, isApiOrRawMaterialVariant } from '@/utils/strictFilterEngine';
import { resolveVariantPrice } from '@/utils/resolvePrice';
import { PRICING_TIER } from '@/constants/productEnums';
import { deduplicateVariants } from '@/utils/variantSorter';
import { SUPPORTED_COLLECTIONS } from '@/constants/supportedCollections';
import { toProductViewModel } from '@/utils/productViewModel';
import { productRepositoryServer } from '@/repositories/productRepository.server';
import { scrubSupplierText } from '@/lib/supplierSanitizer';

/**
 * Sanitizes any proprietary supplier or partner brand name from display texts.
 * Strict White-labeling: delegates to centralized supplierSanitizer + strips personal clinical descriptors.
 */
function sanitizeBrandName(text) {
  if (!text) return '';
  return scrubSupplierText(String(text))
    .replace(/\b(?:nplabs|np\s*labs|regenpept|psathas|nikolaos)\b/gi, '')
    .replace(/\s*[•\-–]\s*Medical\b/gi, '')
    .replace(/\bMedical\s*[•\-–]\s*/gi, '')
    .replace(/\s*[•\-–]\s*$/g, '')
    .replace(/^\s*[•\-–]\s*/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Resolves wholesale prices for a variant or item.
 * For Lotusland lyophilized peptide vials (sold via Wholeseller schedule), applies:
 *   1. +15% Mediluxe Margin over Lotusland base cost: mediluxePrice = round2(baseCost * 1.15)
 *   2. +15% Wholeseller Margin over Mediluxe price: unitPrice = round2(mediluxePrice * 1.15)
 *   Effective compound factor = 1.15 * 1.15 = 1.3225 (+32.25% over Lotusland base cost).
 *   Zero internal cost or margin fields are exposed to the public client.
 */
function resolveWholesalePricing(variant, defaultPrice = 35.0, markupPercent = 15, isDistributor = false) {
  const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
  const vSupp = String(variant?.supplierId || variant?.supplier_id || variant?.supplier || variant?.supplierName || '').toLowerCase();
  const isLotusland = vSupp.includes('lotusland') || variant?.supplierId === 'OLlBbQjgrj6tY7GmM2Jo';

  if (isLotusland) {
    const baseCost = Number(
      variant.cost_tiers?.cost_1 ??
      variant.cost_1 ??
      variant.cost ??
      variant.pricing?.master?.perUnit ??
      variant.unit_price ??
      defaultPrice
    );

    const rawCost10 = Number(
      variant.cost_tiers?.cost_10 ??
      variant.cost_10 ??
      variant.price_per_kit_10 ??
      variant.pricing?.master?.kit ??
      0
    );

    // Distributor tier: strictly +15% over Lotusland cost. Standard wholesale: dual +15% margin (1.15 * 1.15 = 1.3225)
    const unitPrice = isDistributor
      ? round2(baseCost * 1.15)
      : round2(round2(baseCost * 1.15) * (1 + Number(markupPercent || 15) / 100));

    // Pack 10 / Box Volume Pricing:
    // Sourced directly from Lotusland's official cost_10 when available (typically 30% - 50% discount)
    let pack10Price;
    let tier10UnitPrice;

    if (rawCost10 > 0 && rawCost10 < baseCost * 10) {
      pack10Price = isDistributor
        ? round2(rawCost10 * 1.15)
        : round2(round2(rawCost10 * 1.15) * (1 + Number(markupPercent || 15) / 100));
      tier10UnitPrice = round2(pack10Price / 10);
    } else {
      tier10UnitPrice = round2(unitPrice * 0.85);
      pack10Price = round2(tier10UnitPrice * 10);
    }

    return {
      unitPrice,
      tier10UnitPrice,
      pack10Price,
      currency: 'USD',
      currencySymbol: '$'
    };
  }

  const resolved = resolveVariantPrice(variant, {
    tier: PRICING_TIER.MASTER,
    targetCurrency: 'USD'
  });

  const baseCost = Number(
    variant.cost ??
    variant.pricing?.master?.perUnit ??
    resolved?.perUnit ??
    variant.unit_price ??
    defaultPrice
  );

  const mediluxePrice = round2(baseCost * 1.15);
  const factor = isDistributor ? 1 : (1 + (Number(markupPercent || 15) / 100));
  const unitPrice = round2(mediluxePrice * factor);
  const tier10UnitPrice = round2(unitPrice * 0.90);
  const pack10Price = round2(tier10UnitPrice * 10);

  return {
    unitPrice,
    tier10UnitPrice,
    pack10Price,
    currency: 'USD',
    currencySymbol: '$'
  };
}

/**
 * Unified Collection Fetcher: Supports vials, bloodo, colway, ultraman/ultraperson, and teletest.
 * Sourced dynamically from Firestore (Golden Rule #2) with high-fidelity registry fallbacks.
 */
export async function fetchCollectionProductsAction(collectionSlug = 'vials', referralRef = null) {
  const normSlug = String(collectionSlug || 'vials').toLowerCase().trim();
  const targetCollection = normSlug === 'ultraperson' ? 'ultraman' : (SUPPORTED_COLLECTIONS[normSlug] ? normSlug : 'vials');

  try {
    if (targetCollection === 'vials') {
      return await fetchLotuslandVials(referralRef);
    }

    if (targetCollection === 'bloodo') {
      return await fetchBloodoProducts();
    }

    if (targetCollection === 'colway') {
      return await fetchColwayProducts();
    }

    if (targetCollection === 'ultraman') {
      return await fetchUltraPersonProducts();
    }

    if (targetCollection === 'teletest') {
      return await fetchTeleTestProducts();
    }

    return await fetchLotuslandVials(referralRef);
  } catch (error) {
    console.error(`[fetchCollectionProductsAction] Error loading ${targetCollection}:`, error);
    return [];
  }
}

/** Backward compatibility alias */
export async function fetchLotuslandVialsAction(referralRef = null) {
  return fetchCollectionProductsAction('vials', referralRef);
}

/** 1. Peptides & Vials Fetcher (Lotusland Finished Peptide Vials via canonical productRepositoryServer) */
async function fetchLotuslandVials(referralRef = null) {
  if (!adminDb) return [];
  const isDistributor = String(referralRef || '').toLowerCase().includes('distrib');
  const lotusProducts = await productRepositoryServer.getProducts({
    supplierId: 'lotusland',
    status: null,
    limitCount: 150,
  });

  const vials = [];
  for (const data of lotusProducts) {
    const productId = data.id;

    if (data.status === 'archived' || data.status === 'hidden') continue;
    if (data.productType === 'raw_material' || data.category === 'raw_material') continue;
    const pNameLower = String(data.canonicalName || data.name || '').toLowerCase();
    if (pNameLower.includes('bulk api') || pNameLower.includes('benzocaine') || pNameLower.includes('syringe')) continue;

    const docVariants = Array.isArray(data.variants) ? data.variants : [];
    if (docVariants.length === 0) continue;

    const cleanVariants = filterProductVariantsStrictly(
      { ...data, id: productId, variants: deduplicateVariants(docVariants) },
      { supplierFilter: 'supplier-lotusland' }
    );

    for (const v of cleanVariants) {
      if (isApiOrRawMaterialVariant(v, data)) continue;
      const vDoseStr = String(v.dosage || v.dose || v.presentation || v.format || '').toLowerCase();
      if (vDoseStr.includes('bulk') || vDoseStr.includes('powder') || vDoseStr.includes('000g') || vDoseStr.includes('starter') || vDoseStr.includes('bottle')) continue;

      const pricing = resolveWholesalePricing(v, 30.0, 15, isDistributor);
      if (!pricing.unitPrice || pricing.unitPrice <= 0) continue;

      const cleanName = sanitizeBrandName(v.name || data.canonicalName || data.name || 'Clinical Peptide');
      const cleanDosage = String(v.dosage || v.dose || data.dosage || '10 mg').trim();
      const rawPres = String(v.presentation || v.presentationName || v.format || 'Vial').trim();
      const presLower = rawPres.toLowerCase();
      const presentationLabel = presLower.includes('cap')
        ? `Oral Capsules (${v.pack_size || v.pieces_per_kit || 30} caps)`
        : presLower.includes('spray') || presLower.includes('nasal')
          ? 'Intranasal Spray'
          : presLower.includes('drop') || presLower.includes('sublingual')
            ? 'Sublingual Drops'
            : presLower.includes('bottle')
              ? 'Sterile Multi-Dose Bottle'
              : 'Lyophilized Vial (10R)';
      const unitNoun = presLower.includes('cap') || presLower.includes('bottle')
        ? 'Bottle'
        : presLower.includes('spray')
          ? 'Spray'
          : presLower.includes('drop')
            ? 'Dropper'
            : 'Vial';
      const cleanDesc = sanitizeBrandName(data.description || data.clinicalSummary || 'Certified analytical-grade peptide formulation with ≥99.0% HPLC purity verification.');

      vials.push({
        id: `${productId}_${v.id || v.sku || cleanDosage.replace(/\s+/g, '_')}`,
        productId,
        slug: data.slug || productId,
        variantId: v.id || null,
        collection: 'vials',
        productName: cleanName,
        dosage: cleanDosage,
        presentation: presentationLabel,
        purity: v.purity || data.purity || '≥99.0% (HPLC Verified)',
        category: 'peptide',
        primaryGoal: data.primaryGoal || 'general_health',
        goals: Array.isArray(data.goals) ? data.goals : ['general_health'],
        description: cleanDesc,
        unitPrice: pricing.unitPrice,
        tier10UnitPrice: pricing.tier10UnitPrice,
        pack10Price: pricing.pack10Price,
        currency: pricing.currency,
        currencySymbol: pricing.currencySymbol,
        inStock: v.stock !== 0,
        unitNoun
      });
    }
  }

  vials.sort((a, b) => a.productName.localeCompare(b.productName));
  return vials.map((v) => toProductViewModel(v, { tier: 'wholesale', targetCurrency: 'USD' }));
}

/** 2. Bloodo Diagnostics Fetcher */
async function fetchBloodoProducts() {
  const bloodoItems = [
    {
      id: 'bloodo-nad',
      productName: 'Bloodo™ Intracellular NAD+ / NADH Bioenergetics Panel',
      dosage: 'DBS Capillary Matrix (3 Drops)',
      presentation: 'Capillary Dried Blood Spot Kit (CE-IVDR)',
      purity: 'UHPLC-MS/MS · ISO 15189 Accredited Lab',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'general_health'],
      description: 'Quantifies true intracellular cellular bioenergetics vs uninformative extracellular plasma. Evaluates baseline sirtuin cofactor availability and monitors response to NMN and NAD+ therapy.',
      unitPrice: 120.0,
      tier10UnitPrice: 102.0,
      pack10Price: 1020.0
    },
    {
      id: 'bloodo-testosterone',
      productName: 'Bloodo™ Free & Total Testosterone LC-MS/MS Androgen Panel',
      dosage: 'DBS Capillary Fasting Matrix',
      presentation: 'Capillary Dried Blood Spot Kit (CE-IVDR)',
      purity: 'Isotope-Dilution LC-MS/MS · ISO 15189',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'fat_loss'],
      description: 'Circadian-calibrated androgen testing bypassing immunoassay interference. Monitors endogenous HPTA axis function during secretagogue or TRT protocols.',
      unitPrice: 95.0,
      tier10UnitPrice: 80.75,
      pack10Price: 807.5
    },
    {
      id: 'bloodo-cortisol',
      productName: 'Bloodo™ Adrenal Diurnal CAR & Cortisol Endocrine Curve',
      dosage: 'Multi-Point Capillary Collection',
      presentation: 'Capillary Dried Blood Spot Kit (CE-IVDR)',
      purity: 'Tandem Mass Spectrometry (LC-MS/MS)',
      primaryGoal: 'cognitive',
      goals: ['cognitive', 'general_health'],
      description: 'Reveals allostatic adrenal load, sympathetic overactivation, and flattened diurnal cortisol curves indicating chronic neuro-endocrine burnout.',
      unitPrice: 110.0,
      tier10UnitPrice: 93.5,
      pack10Price: 935.0
    },
    {
      id: 'bloodo-hba1c',
      productName: 'Bloodo™ 90-Day Glycated Hemoglobin (HbA1c) Index',
      dosage: 'DBS Capillary Blood Spot',
      presentation: 'Capillary Dried Blood Spot Kit (CE-IVDR)',
      purity: 'Affinity HPLC Chromatography · CE-IVDR',
      primaryGoal: 'fat_loss',
      goals: ['fat_loss', 'general_health'],
      description: 'Gold-standard 90-day glycemic index calibrating insulin sensitivity and systemic glycation damage before microvascular impairment develops.',
      unitPrice: 45.0,
      tier10UnitPrice: 38.25,
      pack10Price: 382.5
    }
  ];

  return bloodoItems.map(item => ({
    ...item,
    productId: item.id,
    variantId: null,
    collection: 'bloodo',
    category: 'diagnostic_test',
    currency: 'USD',
    currencySymbol: '$',
    inStock: true,
    unitNoun: 'Test Kit'
  }));
}

/** 3. Colway Dermocosmetics Fetcher */
async function fetchColwayProducts() {
  const colwayItems = [
    {
      id: 'colway-blue-diamond-cream',
      productName: 'Colway® Blue Diamond Cellular Rejuvenation Cream',
      dosage: '50 ml Airless Dispenser',
      presentation: 'Lamellar Emulsion with Native Tropocollagen',
      purity: 'Matrigenics 14G & Recombinant FGF-1 (sh-Polypeptide-1)',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'tissue_repair'],
      description: 'Biologically active freshwater tropocollagen activating 14 youth genes. Formulated with Matrigenics 14G, recombinant FGF-1, and Superox-C Kakadu Plum.',
      unitPrice: 65.0,
      tier10UnitPrice: 55.25,
      pack10Price: 552.5
    },
    {
      id: 'colway-colvita',
      productName: 'Colway® Colvita Bioactive Native Collagen Capsules',
      dosage: '120 Gastric-Resistant Capsules',
      presentation: 'Oral Lyophilized Tropocollagen & Sea Algae',
      purity: 'Pure Marine Tropocollagen + Tocopherols',
      primaryGoal: 'tissue_repair',
      goals: ['tissue_repair', 'anti_aging'],
      description: 'Complete systemic extracellular matrix restoration. Supplies intact pro-collagen peptide building blocks and micro-ionized bladderwrack minerals.',
      unitPrice: 50.0,
      tier10UnitPrice: 42.5,
      pack10Price: 425.0
    },
    {
      id: 'colway-blue-diamond-peeling',
      productName: 'Colway® Blue Diamond Resurfacing Micro-Peeling',
      dosage: '75 ml Professional Tube',
      presentation: 'Enzymatic & Mechanical Exfoliating Complex',
      purity: 'Papain, Subtilisin & Volcanic Diamond Dust',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'general_health'],
      description: 'Dual-action resurfacing peeling accelerating stratum corneum turnover and potentiating peptide cream transdermal absorption.',
      unitPrice: 45.0,
      tier10UnitPrice: 38.25,
      pack10Price: 382.5
    },
    {
      id: 'colway-strengthening-shampoo',
      productName: 'Colway® Trichological Follicular Hair Shampoo',
      dosage: '200 ml Clinical Bottle',
      presentation: 'Physiological pH 5.5 Biomimetic Hair Cleanser',
      purity: 'Diosmin & Baicapil™ Hair Matrix Activator',
      primaryGoal: 'tissue_repair',
      goals: ['tissue_repair', 'general_health'],
      description: 'Micronized diosmin stimulates scalp dermal papilla microcirculation, anchoring hair follicles and counteracting telogen phase hair thinning.',
      unitPrice: 32.0,
      tier10UnitPrice: 27.2,
      pack10Price: 272.0
    }
  ];

  return colwayItems.map(item => ({
    ...item,
    productId: item.id,
    variantId: null,
    collection: 'colway',
    category: 'cosmetic',
    currency: 'USD',
    currencySymbol: '$',
    inStock: true,
    unitNoun: 'Unit'
  }));
}

/** 4. UltraPerson / Ultraman Longevity Supplements Fetcher (Firestore Primary Source of Truth) */
async function fetchUltraPersonProducts() {
  if (adminDb) {
    try {
      const snap = await adminDb.collection('products')
        .where('collection', '==', 'ultraman')
        .limit(50)
        .get();

      if (!snap.empty) {
        return snap.docs
          .filter(doc => {
            const d = doc.data();
            return d.status !== 'archived' && d.status !== 'hidden';
          })
          .map(doc => {
            const d = doc.data();
            const clinicPrice = Number(d.price_clinic || d.unitPrice || 95.0);
            const tier10Price = Number(d.tier10UnitPrice || (d.price_wholesale ? d.price_wholesale : clinicPrice * 0.85));
            const pack10 = Number(d.pack10Price || (tier10Price * 10));

            return {
              id: doc.id,
              productId: doc.id,
              variantId: d.variants?.[0]?.id || null,
              collection: 'ultraman',
              category: 'supplement',
              productName: d.canonicalName || d.name || d.product_name,
              dosage: d.variants?.[0]?.dosage || d.dosage || d.format || '60 Capsules',
              presentation: d.format || 'Acid-Resistant Vegan Capsules',
              purity: d.purity || 'Compounded Pharmaceutical Grade',
              primaryGoal: d.goalIds?.[0] || d.primaryGoal || 'anti_aging',
              goals: d.goalIds || d.goals || ['anti_aging', 'general_health'],
              description: d.shortDescription || d.description || '',
              unitPrice: clinicPrice,
              tier10UnitPrice: tier10Price,
              pack10Price: pack10,
              currency: d.currency || 'EUR',
              currencySymbol: d.currencySymbol || '€',
              inStock: d.inStock !== false,
              unitNoun: 'Pack'
            };
          });
      }
    } catch (err) {
      console.warn('[fetchUltraPersonProducts] Error fetching from Firestore, falling back to static list:', err);
    }
  }

  const ultraItems = [
    {
      id: 'ultraperson-am-pm-vitality-sleep',
      productName: 'UltraMan™ Circadian Vitality & Neuro-Restorative Sleep Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 1 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: P-5-P + Niacin + Zn + D3/C · PM: NAC + Valerian + B12 + Vit E',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'general_health'],
      description: 'Circadian AM/PM chronotherapy delivering morning bioenergetic co-factors and nocturnal GABAergic neuro-restorative sleep support.',
      unitPrice: 95.0,
      tier10UnitPrice: 55.0,
      pack10Price: 550.0
    },
    {
      id: 'ultraperson-am-pm-detox-cardio',
      productName: 'UltraMan™ Hepato-Cellular Detox & Cardiovascular Shield Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 0 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: Algal Omega-3 + Methylfolate + Zn + D3/C · PM: NAC + Taurine + Resveratrol + Silibin',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'general_health'],
      description: 'Advanced hepatic Phase I/II biotransformation matrix combined with marine algal omega-3 and endothelial vascular protection.',
      unitPrice: 98.0,
      tier10UnitPrice: 85.0,
      pack10Price: 850.0
    },
    {
      id: 'ultraperson-am-pm-mitoshield-antiox',
      productName: 'UltraMan™ Mitochondrial Shield & Master Glutathione Booster Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 0 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: Ubiquinol + Astaxanthin + K2 MK-7 + Omega-3 · PM: Reduced Glutathione + Cureit + NAC + Taurine',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'tissue_repair'],
      description: 'Targeted electron transport chain Complex I/II bioenergetics paired with master intracellular glutathione and curcumin redox defense.',
      unitPrice: 125.0,
      tier10UnitPrice: 109.0,
      pack10Price: 1090.0
    },
    {
      id: 'ultraperson-am-pm-longevity-sirtuin',
      productName: 'UltraMan™ Advanced Longevity Sirtuin & Telomere Defense Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 00 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: Mitocondrin + CitrusiM + Brocophanus + Ubiquinol · PM: Cureit + Resveratrol + Glutathione + Miodesin',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'general_health'],
      description: 'Cutting-edge longevity chronotherapy activating SIRT-1 deacetylases, cellular autophagy, and telomere integrity.',
      unitPrice: 155.0,
      tier10UnitPrice: 119.0,
      pack10Price: 1190.0
    },
    {
      id: 'ultraperson-am-pm-dermal-matrix',
      productName: 'UltraMan™ Dermal Matrix & Hair Follicle Regeneration Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 1 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: Biotin (5000mcg) + SiliciuMax + Horsetail + Zn · PM: Algal Omega-3 + NAC + Silibin + Ginseng',
      primaryGoal: 'tissue_repair',
      goals: ['tissue_repair', 'anti_aging'],
      description: 'Nutraceutical follicle and dermal collagen renewal formula with high-dose Biotin, SiliciuMax orthosilicic acid, Horsetail, and Panax Ginseng.',
      unitPrice: 110.0,
      tier10UnitPrice: 95.0,
      pack10Price: 950.0
    },
    {
      id: 'ultraperson-am-pm-hepato-neuro',
      productName: 'UltraMan™ Hepato-Biliary Detox & Neuro-Restoration Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 0 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: Artichoke + Copper Bisglycinate + B5 + Vit A/E · PM: Taurine + Silibin + Valerian + B12 + NAC',
      primaryGoal: 'anti_aging',
      goals: ['anti_aging', 'cognitive'],
      description: 'Cynarin-driven biliary clearance, copper-zinc enzymatic balance, and nocturnal neuro-glial glymphatic cleansing.',
      unitPrice: 105.0,
      tier10UnitPrice: 89.0,
      pack10Price: 890.0
    },
    {
      id: 'ultraperson-am-pm-cardio-stress',
      productName: 'UltraMan™ Essential Cardiometabolic & Adaptogenic Calm Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 0 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: Algal Omega-3 + Methylfolate + Zn + D3/C · PM: NAC + Taurine + Valerian',
      primaryGoal: 'cognitive',
      goals: ['cognitive', 'general_health'],
      description: 'Core cardiovascular homocysteine balance, algal EPA/DHA, and targeted evening HPA axis adaptogenic calm.',
      unitPrice: 89.0,
      tier10UnitPrice: 49.0,
      pack10Price: 490.0
    },
    {
      id: 'ultraperson-am-pm-gut-inflammation',
      productName: 'UltraMan™ Systemic Anti-Inflammatory & Microbiome Barrier Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 00 AM Bottle + Size 00 PM Delayed-Release Bottle',
      purity: 'AM: Cureit Curcumin + Resveratrol + ALA + D3 · PM: Biointestil + Valerian',
      primaryGoal: 'tissue_repair',
      goals: ['tissue_repair', 'anti_aging'],
      description: 'Dual-target formulation addressing mucosal tight junction integrity via Biointestil and systemic NF-kB suppression via Cureit Curcumin, Resveratrol, and ALA.',
      unitPrice: 98.0,
      tier10UnitPrice: 85.0,
      pack10Price: 850.0
    },
    {
      id: 'ultraperson-am-pm-neuro-metabolic',
      productName: 'UltraMan™ Neuro-Metabolic Synaptic & Insulin Sensitivity Duo',
      dosage: '60 Capsules (30 AM + 30 PM)',
      presentation: 'Duo Pack: Size 1 AM Bottle + Size 0 PM Delayed-Release Bottle',
      purity: 'AM: Methylcobalamin (1000mcg) + D3 + Zn + Omega-3 · PM: Taurine + Myo-Inositol',
      primaryGoal: 'cognitive',
      goals: ['cognitive', 'anti_aging'],
      description: 'High-potency Methylcobalamin one-carbon methylation donor paired with Myo-Inositol for insulin receptor second messenger cascade and synaptic density.',
      unitPrice: 88.0,
      tier10UnitPrice: 75.0,
      pack10Price: 750.0
    }
  ];

  return ultraItems.map(item => ({
    ...item,
    productId: item.id,
    variantId: null,
    collection: 'ultraman',
    category: 'supplement',
    currency: 'EUR',
    currencySymbol: '€',
    inStock: true,
    unitNoun: 'Pack'
  }));
}

/** 5. TeleTest Clinical Laboratory Panels Fetcher */
async function fetchTeleTestProducts() {
  const teleItems = [
    {
      id: 'teletest-htma-toxicology',
      productName: 'TeleTest® Hair Tissue Mineral Analysis & Toxic Metals (HTMA)',
      dosage: 'Scalp Hair Specimen (0.5g)',
      presentation: 'Clinical Specimen Collection Kit & Lab Analysis',
      purity: 'ICP-MS/MS Tandem Mass Spectrometry · ISO 17025',
      primaryGoal: 'general_health',
      goals: ['general_health', 'anti_aging'],
      description: 'Comprehensive intracellular 90-day mineral and heavy metal screening quantifying toxic loads (mercury, lead, cadmium, arsenic) and essential mineral ratios.',
      unitPrice: 145.0,
      tier10UnitPrice: 123.25,
      pack10Price: 1232.5
    },
    {
      id: 'teletest-hla-celiac',
      productName: 'TeleTest® HLA Immunogenetics & Celiac Disease Predisposition',
      dosage: 'Buccal DNA Swab Protocol',
      presentation: 'Clinical Genetic Specimen Kit & Molecular Assay',
      purity: 'High-Resolution Real-Time PCR (HLA-DQ2.5 / DQ8)',
      primaryGoal: 'general_health',
      goals: ['general_health', 'tissue_repair'],
      description: 'High-resolution immunogenetic typing of HLA-DQ2.5 and HLA-DQ8 heterodimers, establishing authoritative genetic susceptibility for autoimmune celiac enteropathy.',
      unitPrice: 160.0,
      tier10UnitPrice: 136.0,
      pack10Price: 1360.0
    }
  ];

  return teleItems.map(item => ({
    ...item,
    productId: item.id,
    variantId: null,
    collection: 'teletest',
    category: 'diagnostic_test',
    currency: 'USD',
    currencySymbol: '$',
    inStock: true,
    unitNoun: 'Laboratory Panel'
  }));
}

/**
 * Server Action: Tracks referral link visits asynchronously without blocking the user.
 * Increments visitsCount in Firestore collection `wholesaler_referrals`.
 */
export async function trackReferralVisitAction({ wholesalerId, referralCode, collection = 'vials', userAgent = '' }) {
  if (!wholesalerId || !adminDb) return { success: false };

  try {
    const rawId = String(wholesalerId).trim();
    const isNikolas = ['np-labs-international', 'nikolaos-psathas', 'nplabs', 'nplab', 'cat-rx-7482', 'nikolas'].includes(rawId.toLowerCase());
    const cleanId = isNikolas ? 'np-labs-international' : rawId;
    const cleanCode = String(referralCode || (isNikolas ? 'CAT-RX-7482' : cleanId)).trim();
    const cleanCollection = String(collection || 'vials').toLowerCase();
    const now = new Date().toISOString();

    const refDocRef = adminDb.collection('wholesaler_referrals').doc(cleanId);
    await refDocRef.set({
      wholesalerId: cleanId,
      wholesalerName: isNikolas ? 'Nikolaos Psathas (NP Labs)' : cleanId,
      wholesalerEmail: isNikolas ? 'nikpsathas@gmail.com' : '',
      attributedTo: isNikolas ? 'Por atención de Nikolaos Psathas (NP Labs)' : `Referred by ${cleanId}`,
      referralCode: cleanCode,
      visitsCount: FieldValue.increment(1),
      lastVisitedAt: now,
      lastCollection: cleanCollection,
      [`collections.${cleanCollection}.visitsCount`]: FieldValue.increment(1),
      lastUserAgent: userAgent ? String(userAgent).substring(0, 200) : null,
      updatedAt: now
    }, { merge: true });

    // Record granular visit log in subcollection for audit trail
    await refDocRef.collection('visits').add({
      wholesalerId: cleanId,
      wholesalerName: isNikolas ? 'Nikolaos Psathas (NP Labs)' : cleanId,
      attributedTo: isNikolas ? 'Por atención de Nikolaos Psathas (NP Labs)' : `Referred by ${cleanId}`,
      referralCode: cleanCode,
      collection: cleanCollection,
      userAgent: userAgent ? String(userAgent).substring(0, 200) : null,
      visitedAt: now
    }).catch(() => { });

    // Also mirror to catalog_generation_logs & shared_catalog_links if Nikolas / CAT-RX-7482
    if (isNikolas || cleanCode === 'CAT-RX-7482') {
      await adminDb.collection('shared_catalog_links').doc('CAT-RX-7482').set({
        visitsCount: FieldValue.increment(1),
        lastVisitedAt: now,
        readStatus: 'read',
        attributedTo: 'Por atención de Nikolaos Psathas (NP Labs)'
      }, { merge: true }).catch(() => { });

      await adminDb.collection('catalog_generation_logs').doc('CAT-RX-7482').set({
        viewCount: FieldValue.increment(1),
        lastViewedAt: now,
        attributedTo: 'Por atención de Nikolaos Psathas (NP Labs)',
        updatedAt: now
      }, { merge: true }).catch(() => { });
    }

    return { success: true };
  } catch (err) {
    console.warn('[trackReferralVisitAction] Non-blocking tracking notice:', err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Server Action: Fetches real referral metrics for a wholesaler dashboard across all collections.
 */
export async function fetchWholesalerReferralStatsAction(wholesalerId) {
  if (!wholesalerId || !adminDb) {
    return {
      wholesalerId: wholesalerId || '',
      visitsCount: 0,
      ordersCount: 0,
      totalRevenue: 0,
      totalUnits: 0,
      conversionRate: '0.0%',
      collections: {},
      recentOrders: []
    };
  }

  try {
    const cleanId = String(wholesalerId).trim();

    // 1. Fetch referral stats document
    const refDoc = await adminDb.collection('wholesaler_referrals').doc(cleanId).get();
    const data = refDoc.exists ? refDoc.data() : {};

    // 2. Fetch attributed orders (Golden Rule #1: limit 50)
    const ordersSnap = await adminDb.collection('orders')
      .where('wholesalerId', '==', cleanId)
      .limit(50)
      .get();

    const orders = ordersSnap.docs.map(doc => {
      const d = doc.data();
      return {
        id: doc.id,
        orderCode: d.orderCode || d.orderId || doc.id,
        collection: d.collection || 'vials',
        customerName: d.customerName || 'Direct Client',
        customerEmail: d.customerEmail || '',
        customerPhone: d.customerPhone || '',
        totalUnits: Number(d.totalUnits || 0),
        grandTotal: Number(d.grandTotal || d.total || 0),
        currency: d.currency || 'USD',
        status: (d.status || 'draft').toLowerCase(),
        paymentMethod: d.paymentMethod || 'payment_link_24h',
        createdAt: d.createdAt || null
      };
    });

    // Sort recent orders descending by date
    orders.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    const visitsCount = Number(data.visitsCount || 0);
    const ordersCount = orders.length > 0 ? orders.length : Number(data.ordersCount || 0);
    const totalRevenue = orders.reduce((acc, o) => acc + o.grandTotal, 0) || Number(data.totalRevenue || 0);
    const totalUnits = orders.reduce((acc, o) => acc + o.totalUnits, 0) || Number(data.totalUnits || 0);
    const conversionRate = visitsCount > 0 ? `${((ordersCount / visitsCount) * 100).toFixed(1)}%` : (ordersCount > 0 ? '100%' : '0.0%');

    return {
      wholesalerId: cleanId,
      referralCode: data.referralCode || cleanId,
      visitsCount,
      ordersCount,
      totalRevenue: Math.round(totalRevenue * 100) / 100,
      totalUnits,
      conversionRate,
      collections: data.collections || {},
      recentOrders: orders
    };
  } catch (err) {
    console.error('[fetchWholesalerReferralStatsAction] Error fetching stats:', err);
    return {
      wholesalerId,
      visitsCount: 0,
      ordersCount: 0,
      totalRevenue: 0,
      totalUnits: 0,
      conversionRate: '0.0%',
      collections: {},
      recentOrders: []
    };
  }
}
