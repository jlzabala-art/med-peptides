/**
 * scripts/algoliaConfigureAll.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Declarative Algolia Infrastructure-as-Code Setup:
 * 1. Configures settings, facets, custom ranking, distinct & replicas for ALL
 *    canonical indices (`products`, `protocols`, `prescriptions`, `atlas_patients`,
 *    `atlas_users`, `orders`, `atlas_suppliers`, `atlas_clinics`, `atlas_physicians`,
 *    `atlas_rfqs`, `atlas_leads`, `clinical_studies`, `products_query_suggestions`).
 * 2. Syncs 40+ bilingual (EN/ES) clinical synonyms to `products`, `protocols`,
 *    and `clinical_studies`.
 * 3. Configures Clinical Merchandising Rules on `products` (returning `userData`
 *    intent banners & boosting relevant therapeutic categories).
 * 4. Removes confirmed zombie/duplicate indices (`atlas_products`, `atlas_protocols`).
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { algoliasearch } from 'algoliasearch';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'G722EVODUJ';
const ADMIN_KEY = process.env.ALGOLIA_ADMIN_KEY;

if (!ADMIN_KEY) {
  console.error('❌ Missing ALGOLIA_ADMIN_KEY in .env.local');
  process.exit(1);
}

const client = algoliasearch(APP_ID, ADMIN_KEY);

const CLINICAL_SYNONYMS = [
  // GLP-1 & Metabolic
  { objectID: 'syn-semaglutide', type: 'synonym', synonyms: ['semaglutide', 'semaglutida', 'ozempic', 'wegovy', 'rybelsus', 'glp-1', 'glp1'] },
  { objectID: 'syn-tirzepatide', type: 'synonym', synonyms: ['tirzepatide', 'tirzepatida', 'mounjaro', 'zepbound', 'kwikpen', 'glp-1/gip', 'dual agonist'] },
  { objectID: 'syn-retatrutide', type: 'synonym', synonyms: ['retatrutide', 'retatrutida', 'ly3437943', 'triple agonist', 'triple g', 'reta', 'ggg peptide'] },
  { objectID: 'syn-cagrilintide', type: 'synonym', synonyms: ['cagrilintide', 'cagrisema', 'amylin analog', 'nn9838'] },
  { objectID: 'syn-aod9604', type: 'synonym', synonyms: ['aod-9604', 'aod 9604', 'aod9604', 'lipotropin', 'fat burner peptide'] },
  { objectID: 'syn-5amino1mq', type: 'synonym', synonyms: ['5-amino-1mq', '5 amino 1mq', 'nnmt inhibitor'] },
  { objectID: 'syn-weightloss-es', type: 'synonym', synonyms: ['weight loss', 'fat loss', 'perdida de peso', 'adelgazar', 'bajar de peso', 'metabolic', 'metabolico'] },

  // Tissue Repair & Inflammation
  { objectID: 'syn-bpc157', type: 'synonym', synonyms: ['bpc-157', 'bpc 157', 'bpc157', 'bepecin', 'body protection compound', 'pl-14736', 'wolverine'] },
  { objectID: 'syn-tb500', type: 'synonym', synonyms: ['tb-500', 'tb 500', 'tb500', 'thymosin beta-4', 'thymosin beta 4', 'tβ4', 'lkktetq'] },
  { objectID: 'syn-kpv', type: 'synonym', synonyms: ['kpv', 'lysine-proline-valine', 'alpha-msh fragment', 'gut anti-inflammatory'] },
  { objectID: 'syn-ta1', type: 'synonym', synonyms: ['thymosin alpha-1', 'thymosin alpha 1', 'ta-1', 'ta1', 'zadaxin', 'thymalfasin'] },
  { objectID: 'syn-ll37', type: 'synonym', synonyms: ['ll-37', 'll37', 'cathelicidin', 'antimicrobial peptide'] },
  { objectID: 'syn-recovery-es', type: 'synonym', synonyms: ['recovery', 'repair', 'healing', 'recuperacion', 'reparacion', 'lesion', 'tendon', 'ligament'] },

  // Longevity & Cellular Health
  { objectID: 'syn-epitalon', type: 'synonym', synonyms: ['epitalon', 'epithalon', 'epithalamin', 'aedg', 'telomerase activator', 'khavinson'] },
  { objectID: 'syn-nad', type: 'synonym', synonyms: ['nad+', 'nad', 'nicotinamide adenine dinucleotide', 'nad plus'] },
  { objectID: 'syn-motsc', type: 'synonym', synonyms: ['mots-c', 'motsc', 'mots c', 'mitochondrial peptide'] },
  { objectID: 'syn-ss31', type: 'synonym', synonyms: ['ss-31', 'ss31', 'elamipretide', 'bendavia', 'mitochondrial repair'] },
  { objectID: 'syn-foxo4', type: 'synonym', synonyms: ['foxo4-dri', 'foxo4', 'senolytic peptide'] },
  { objectID: 'syn-glutathione', type: 'synonym', synonyms: ['glutathione', 'glutation', 'gsh', 'antioxidant'] },
  { objectID: 'syn-longevity-es', type: 'synonym', synonyms: ['longevity', 'longevidad', 'anti-aging', 'antiaging', 'antienvejecimiento', 'rejuvenecimiento'] },

  // Growth Hormone Secretagogues
  { objectID: 'syn-cjc1295', type: 'synonym', synonyms: ['cjc-1295', 'cjc 1295', 'cjc1295', 'cjc dac', 'cjc no dac', 'mod grf', 'mod grf 1-29'] },
  { objectID: 'syn-ipamorelin', type: 'synonym', synonyms: ['ipamorelin', 'ipam', 'ghrp', 'gh secretagogue'] },
  { objectID: 'syn-tesamorelin', type: 'synonym', synonyms: ['tesamorelin', 'egrifta', 'th9507', 'visceral fat peptide'] },
  { objectID: 'syn-sermorelin', type: 'synonym', synonyms: ['sermorelin', 'geref', 'grf 1-29'] },
  { objectID: 'syn-mk677', type: 'synonym', synonyms: ['mk-677', 'mk 677', 'mk677', 'ibutamoren'] },
  { objectID: 'syn-igf1', type: 'synonym', synonyms: ['igf-1 lr3', 'igf1 lr3', 'igf-1', 'somatomedin'] },

  // Cognitive, Mood & Sleep
  { objectID: 'syn-semax', type: 'synonym', synonyms: ['semax', 'na-semax', 'n-acetyl semax', 'nootropic peptide', 'focus peptide'] },
  { objectID: 'syn-selank', type: 'synonym', synonyms: ['selank', 'na-selank', 'tp-7', 'anxiolytic peptide'] },
  { objectID: 'syn-dsip', type: 'synonym', synonyms: ['dsip', 'delta sleep-inducing peptide', 'delta sleep inducing peptide', 'emideltide', 'deep sleep peptide', 'sueno'] },
  { objectID: 'syn-dihexa', type: 'synonym', synonyms: ['dihexa', 'pnb-0408'] },
  { objectID: 'syn-cerebrolysin', type: 'synonym', synonyms: ['cerebrolysin', 'p21', 'neurotrophic'] },

  // Aesthetics, Skin, Hair & Biostimulators
  { objectID: 'syn-ghkcu', type: 'synonym', synonyms: ['ghk-cu', 'ghk cu', 'ghkcu', 'copper peptide', 'peptido de cobre', 'collagen peptide'] },
  { objectID: 'syn-skin-boosters', type: 'synonym', synonyms: ['skin booster', 'skin boosters', 'booster', 'profhilo', 'polynucleotides', 'polinucleotidos', 'biorevitalization', 'nctf', 'rejuran'] },
  { objectID: 'syn-dermal-fillers', type: 'synonym', synonyms: ['dermal filler', 'dermal fillers', 'filler', 'fillers', 'relleno', 'hyaluronic acid', 'acido hialuronico', 'juvederm', 'teoxane', 'restylane', 'belotero'] },
  { objectID: 'syn-biostimulators', type: 'synonym', synonyms: ['biostimulator', 'biostimulators', 'bioestimulador', 'sculptra', 'radiesse', 'plla', 'caha', 'collagen stimulator'] },
  { objectID: 'syn-exosomes', type: 'synonym', synonyms: ['exosomes', 'exosomas', 'exosome', 'extracellular vesicles'] },

  // Hormonal, Sexual Health & Blends
  { objectID: 'syn-pt141', type: 'synonym', synonyms: ['pt-141', 'pt 141', 'pt141', 'bremelanotide', 'vyleesi', 'libido peptide'] },
  { objectID: 'syn-melanotan2', type: 'synonym', synonyms: ['melanotan 2', 'melanotan ii', 'mt-2', 'mt2'] },
  { objectID: 'syn-kisspeptin', type: 'synonym', synonyms: ['kisspeptin', 'kisspeptin-10', 'kisspeptin 10'] },
  { objectID: 'syn-pellets-bhrt', type: 'synonym', synonyms: ['pellet', 'pellets', 'bhrt', 'bioidentical', 'hormone pellet', 'estradiol pellet', 'testosterone pellet', 'trocar'] },
  { objectID: 'syn-bac-water', type: 'synonym', synonyms: ['bac water', 'bacteriostatic water', 'agua bacteriostatica', 'diluent', 'reconstitution water'] },

  // Administration Formats (EN/ES)
  { objectID: 'syn-format-pen', type: 'synonym', synonyms: ['pen', 'pluma', 'cartridge', 'cartucho', 'injector pen', 'autoinjector'] },
  { objectID: 'syn-format-vial', type: 'synonym', synonyms: ['vial', 'viales', 'lyophilized', 'liofilizado', 'ampoule'] },
  { objectID: 'syn-format-nasal', type: 'synonym', synonyms: ['nasal', 'nasal spray', 'spray nasal', 'intranasal'] },
  { objectID: 'syn-format-topical', type: 'synonym', synonyms: ['topical', 'topico', 'cream', 'crema', 'serum', 'suero', 'foam', 'espuma'] },
  { objectID: 'syn-dermahair-24g', type: 'synonym', synonyms: ['dermahair', '24genetics', 'trichotest', 'alopecia', 'caida de cabello', 'hair loss', 'genetica', 'dna test'] },
  { objectID: 'syn-bloodo-dbs', type: 'synonym', synonyms: ['bloodo', 'dbs', 'dried blood spot', 'gota seca', 'analitica', 'blood test', 'iso 15189', 'biomarker'] },
  { objectID: 'syn-colway', type: 'synonym', synonyms: ['colway', 'collagen', 'colageno', 'native collagen', 'atiq'] },
  { objectID: 'syn-pellets-es', type: 'synonym', synonyms: ['pellets hormonales', 'implante hormonal', 'reemplazo hormonal', 'terapia hormonal', 'hormona bioidentica'] },
];

const CLINICAL_MERCHANDISING_RULES = [
  {
    objectID: 'rule-intent-metabolic',
    conditions: [
      { anchoring: 'contains', pattern: 'weight loss' },
      { anchoring: 'contains', pattern: 'fat loss' },
      { anchoring: 'contains', pattern: 'adelgazar' },
      { anchoring: 'contains', pattern: 'perdida de peso' },
      { anchoring: 'contains', pattern: 'glp-1' },
    ],
    consequence: {
      userData: {
        bannerType: 'clinical_protocol_cta',
        title: 'Metabolic & GLP-1 Clinical Protocols',
        subtitle: 'Explore evidence-based titration schedules & dosing calculators for incretin therapies.',
        ctaLabel: 'Open Protocol Finder',
        ctaHref: '/protocol-finder?goal=metabolic',
      },
    },
    description: 'Surface Protocol Finder CTA on metabolic / weight-loss queries',
  },
  {
    objectID: 'rule-intent-recovery',
    conditions: [
      { anchoring: 'contains', pattern: 'tendon' },
      { anchoring: 'contains', pattern: 'injury' },
      { anchoring: 'contains', pattern: 'lesion' },
      { anchoring: 'contains', pattern: 'tissue repair' },
      { anchoring: 'contains', pattern: 'wolverine' },
    ],
    consequence: {
      userData: {
        bannerType: 'clinical_protocol_cta',
        title: 'Soft-Tissue & Recovery Monotherapy Protocols',
        subtitle: 'Review HHS 503A single-API guidance for BPC-157 & TB-500 clinical administration.',
        ctaLabel: 'Explore Recovery Protocols',
        ctaHref: '/protocol-finder?goal=recovery',
      },
    },
    description: 'Surface 503A single-API clinical guidance on tissue repair queries',
  },
  {
    objectID: 'rule-intent-longevity',
    conditions: [
      { anchoring: 'contains', pattern: 'longevity' },
      { anchoring: 'contains', pattern: 'longevidad' },
      { anchoring: 'contains', pattern: 'anti-aging' },
      { anchoring: 'contains', pattern: 'antienvejecimiento' },
    ],
    consequence: {
      userData: {
        bannerType: 'clinical_protocol_cta',
        title: 'Cellular Longevity & Mitochondrial Optimization',
        subtitle: 'NAD+, Epitalon, MOTS-c and SS-31 monographs with peer-reviewed dosing benchmarks.',
        ctaLabel: 'View Longevity Protocols',
        ctaHref: '/protocol-finder?goal=longevity',
      },
    },
    description: 'Surface Longevity Protocol Finder CTA on longevity queries',
  },
  {
    objectID: 'rule-commercial-brand-notice',
    conditions: [
      { anchoring: 'contains', pattern: 'ozempic' },
      { anchoring: 'contains', pattern: 'wegovy' },
      { anchoring: 'contains', pattern: 'mounjaro' },
      { anchoring: 'contains', pattern: 'zepbound' },
    ],
    consequence: {
      userData: {
        bannerType: 'regulatory_info',
        title: 'Clinical API & Monograph Reference',
        subtitle: 'Showing active ingredient monographs and licensed practitioner formulations matching your query.',
        ctaLabel: 'Dosing Calculator',
        ctaHref: '/calculator',
      },
    },
    description: 'Display clinical reference notice for commercial incretin brand searches',
  },
];

const INDEX_SETTINGS = {
  products: {
    attributeForDistinct: 'canonicalKey',
    distinct: 1,
    minWordSizefor1Typo: 5,
    disableTypoToleranceOnWords: [
      'glow', 'klow', 'bpc', 'ghk', 'kpv', 'mots', 'dsip', 'cjc', 'nad', 'telo', 'tymo', 'pt', 'ss', 'ta1', 'll37',
    ],
    searchableAttributes: [
      'unordered(canonicalName)',
      'unordered(name)',
      'unordered(title)',
      'unordered(brand)',
      'unordered(vendor)',
      'unordered(slug)',
      'unordered(canonicalKey)',
      'unordered(searchableGoals)',
      'unordered(tags)',
      'unordered(dosages)',
      'unordered(formats)',
      'unordered(supplierName)',
      'unordered(supplier)',
      'unordered(sku)',
      'unordered(subtitle)',
      'unordered(description)',
    ],
    attributesForFaceting: [
      'filterOnly(canonicalKey)',
      'filterOnly(canonicalName)',
      'searchable(category)',
      'searchable(categoryId)',
      'searchable(searchableGoals)',
      'searchable(goals)',
      'searchable(tags)',
      'searchable(supplierName)',
      'searchable(supplier)',
      'searchable(productType)',
      'searchable(formats)',
      'searchable(dosages)',
      'filterOnly(fdaStatus)',
      'filterOnly(isFda503aRecommended)',
      'filterOnly(isFdaApproved)',
      'filterOnly(inStock)',
      'filterOnly(stock)',
      'filterOnly(price)',
      'filterOnly(hasCoa)',
      'filterOnly(hasGmp)',
      'filterOnly(status)',
      'filterOnly(isActive)',
      'filterOnly(isPublished)',
      'filterOnly(isFeatured)',
    ],
    attributesToHighlight: [
      'canonicalName',
      'name',
      'subtitle',
      'category',
      'sku',
      'dosages',
      'formats',
      'searchableGoals',
      'fdaStatusLabel',
    ],
    attributesToSnippet: ['description:24'],
    customRanking: [
      'desc(inStock)',
      'desc(isFeatured)',
      'desc(hasCoa)',
      'desc(hasGmp)',
      'desc(prescriptionCount)',
      'desc(protocolCount)',
      'desc(stock)',
      'desc(updatedAt_ts)',
    ],
    replicas: [
      'products_price_asc',
      'products_price_desc',
      'products_popular',
    ],
  },

  products_price_asc: {
    ranking: ['asc(priceMin)', 'typo', 'geo', 'words', 'filters', 'proximity', 'attribute', 'exact', 'custom'],
    attributeForDistinct: 'canonicalKey',
    distinct: 1,
  },

  products_price_desc: {
    ranking: ['desc(priceMin)', 'typo', 'geo', 'words', 'filters', 'proximity', 'attribute', 'exact', 'custom'],
    attributeForDistinct: 'canonicalKey',
    distinct: 1,
  },

  products_popular: {
    ranking: ['desc(prescriptionCount)', 'desc(protocolCount)', 'desc(isFeatured)', 'typo', 'geo', 'words', 'filters', 'proximity', 'attribute', 'exact', 'custom'],
    attributeForDistinct: 'canonicalKey',
    distinct: 1,
  },

  protocols: {
    searchableAttributes: [
      'unordered(title)',
      'unordered(name)',
      'unordered(subtitle)',
      'unordered(itemNames)',
      'unordered(goals)',
      'unordered(primary_goal)',
      'unordered(tags)',
      'unordered(category)',
      'unordered(description)',
    ],
    attributesForFaceting: [
      'filterOnly(status)',
      'filterOnly(isCustomTemplate)',
      'filterOnly(isFeatured)',
      'searchable(category)',
      'searchable(categoryId)',
      'searchable(evidence_level)',
      'searchable(goals)',
      'searchable(primary_goal)',
      'searchable(tags)',
    ],
    attributesToHighlight: ['title', 'subtitle', 'itemNames', 'goals'],
    attributesToSnippet: ['description:24'],
    customRanking: ['desc(isFeatured)', 'desc(itemCount)', 'desc(updatedAt_ts)'],
  },

  prescriptions: {
    searchableAttributes: [
      'code',
      'prescriptionCode',
      'fileNumber',
      'patientName',
      'doctorName',
      'clinicName',
      'searchableItems',
      'treatmentTitle',
      'batchCode',
    ],
    attributesForFaceting: [
      'filterOnly(status)',
      'filterOnly(doctorId)',
      'filterOnly(patientId)',
      'filterOnly(clinicId)',
      'filterOnly(source)',
      'filterOnly(isPrinted)',
      'filterOnly(dispensingForm)',
      'filterOnly(createdAt_ts)',
    ],
    customRanking: ['desc(createdAt_ts)'],
  },

  atlas_patients: {
    searchableAttributes: [
      'name',
      'fullName',
      'email',
      'phone',
      'physician',
      'doctorName',
      'clinic',
      'clinicName',
      'prescribingDoctorNames',
      'prescribedProductCategories',
    ],
    attributesForFaceting: [
      'filterOnly(status)',
      'filterOnly(physicianId)',
      'filterOnly(doctorId)',
      'filterOnly(doctorIds)',
      'filterOnly(clinicId)',
      'filterOnly(clinicIds)',
      'filterOnly(country)',
      'searchable(prescribedProductCategories)',
      'searchable(prescribingDoctorNames)',
    ],
    customRanking: ['desc(lastActivityDate)', 'desc(prescriptionCount)'],
  },

  atlas_users: {
    searchableAttributes: ['name', 'displayName', 'email', 'phone', 'companyName', 'institution', 'role', 'country'],
    attributesForFaceting: [
      'filterOnly(roles)',
      'filterOnly(role)',
      'filterOnly(status)',
      'filterOnly(approved)',
      'filterOnly(clinicId)',
      'filterOnly(clinicIds)',
      'filterOnly(pricingChannel)',
      'filterOnly(country)',
    ],
    customRanking: ['desc(createdAt_ts)'],
  },

  orders: {
    searchableAttributes: ['code', 'orderId', 'customerName', 'customerEmail', 'doctorName', 'wholesalerName', 'itemNames'],
    attributesForFaceting: [
      'filterOnly(status)',
      'filterOnly(doctorId)',
      'filterOnly(wholesalerId)',
      'filterOnly(prescriptionId)',
      'filterOnly(currency)',
      'filterOnly(country)',
    ],
    customRanking: ['desc(createdAt_ts)'],
  },

  atlas_suppliers: {
    searchableAttributes: ['name', 'companyName', 'displayName', 'country', 'category', 'email'],
    attributesForFaceting: ['filterOnly(status)', 'filterOnly(statusB2B)', 'searchable(country)', 'searchable(category)'],
    customRanking: ['desc(productsSupplied)', 'desc(updatedAt_ts)'],
  },

  atlas_clinics: {
    searchableAttributes: ['name', 'country', 'city', 'specialty', 'email', 'phone'],
    attributesForFaceting: ['filterOnly(status)', 'searchable(country)', 'searchable(specialty)'],
    customRanking: ['desc(updatedAt_ts)'],
  },

  atlas_physicians: {
    searchableAttributes: ['name', 'email', 'clinicName', 'specialty', 'country'],
    attributesForFaceting: ['filterOnly(status)', 'filterOnly(clinicId)', 'searchable(specialty)', 'searchable(country)'],
    customRanking: ['desc(prescriptionCount)', 'desc(patientCount)'],
  },

  atlas_rfqs: {
    searchableAttributes: ['code', 'title', 'clientName', 'supplierName', 'itemNames'],
    attributesForFaceting: ['filterOnly(status)', 'filterOnly(sourceCollection)', 'filterOnly(currency)'],
    customRanking: ['desc(createdAt_ts)'],
  },

  atlas_leads: {
    searchableAttributes: ['name', 'email', 'company', 'interest', 'message', 'country'],
    attributesForFaceting: ['filterOnly(status)', 'filterOnly(sourceCollection)', 'searchable(country)'],
    customRanking: ['desc(leadScore)', 'desc(createdAt_ts)'],
  },

  clinical_studies: {
    searchableAttributes: ['unordered(title)', 'unordered(peptide)', 'unordered(abstract)', 'journal', 'pmid'],
    attributesForFaceting: ['searchable(peptide)', 'searchable(journal)', 'filterOnly(year)'],
    attributesToHighlight: ['title', 'peptide', 'abstract'],
    attributesToSnippet: ['abstract:30'],
    customRanking: ['desc(year)', 'desc(updatedAt_ts)'],
  },

  products_query_suggestions: {
    searchableAttributes: ['query', 'category'],
    customRanking: ['desc(popularity)'],
  },

  atlas_web_content: {
    searchableAttributes: [
      'unordered(title)',
      'unordered(headings)',
      'unordered(section)',
      'unordered(description)',
      'unordered(content)',
      'url',
    ],
    attributesForFaceting: [
      'filterOnly(type)',
      'searchable(section)',
    ],
    attributesToHighlight: ['title', 'headings', 'description'],
    attributesToSnippet: ['content:36'],
    customRanking: ['desc(updatedAt_ts)'],
  },
};

const ZOMBIE_INDICES = ['atlas_products', 'atlas_protocols'];

async function run() {
  console.log(`\n⚙️  Configuring Algolia App: ${APP_ID}\n`);

  // 1. Configure settings for all canonical indices + replicas
  for (const [indexName, indexSettings] of Object.entries(INDEX_SETTINGS)) {
    try {
      await client.setSettings({ indexName, indexSettings });
      console.log(`✅ Settings applied → ${indexName}`);
    } catch (err) {
      console.warn(`⚠️  Settings warning for ${indexName}:`, err.message);
    }
  }

  // 2. Sync bilingual clinical synonyms
  for (const idx of ['products', 'protocols', 'clinical_studies', 'atlas_web_content']) {
    try {
      await client.saveSynonyms({
        indexName: idx,
        synonymHit: CLINICAL_SYNONYMS,
        replaceExistingSynonyms: true,
        forwardToReplicas: idx === 'products',
      });
      console.log(`✅ Synced ${CLINICAL_SYNONYMS.length} clinical synonyms → ${idx}`);
    } catch (err) {
      console.warn(`⚠️  Synonym sync warning for ${idx}:`, err.message);
    }
  }

  // 3. Configure Clinical Merchandising Rules on `products`
  try {
    await client.saveRules({
      indexName: 'products',
      rules: CLINICAL_MERCHANDISING_RULES,
      replaceExistingRules: true,
      forwardToReplicas: true,
    });
    console.log(`✅ Configured ${CLINICAL_MERCHANDISING_RULES.length} clinical merchandising rules → products`);
  } catch (err) {
    console.warn('⚠️  Rules sync warning (may depend on Algolia plan tier):', err.message);
  }

  // 4. Delete zombie/duplicate indices
  const existing = await client.listIndices().catch(() => ({ items: [] }));
  const existingNames = new Set((existing.items || []).map((i) => i.name));
  for (const zombie of ZOMBIE_INDICES) {
    if (existingNames.has(zombie)) {
      try {
        await client.deleteIndex({ indexName: zombie });
        console.log(`🗑️  Removed zombie/duplicate index → ${zombie}`);
      } catch (err) {
        console.warn(`⚠️  Could not delete zombie index ${zombie}:`, err.message);
      }
    }
  }

  console.log('\n🎉 Algolia Declarative Configuration Complete!\n');
}

run().catch((err) => {
  console.error('❌ Fatal configuration error:', err);
  process.exit(1);
});
