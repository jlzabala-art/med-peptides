#!/usr/bin/env node
/**
 * scripts/tagPriceScheduleIds.mjs
 *
 * Idempotent Firestore data-model regularizer:
 * Writes canonical `priceScheduleIds: string[]` directly onto every active/published
 * document in `products` so `/api/catalog/public?schedule=<id>` and `UnifiedPriceHub`
 * query Firestore directly (`where('priceScheduleIds', 'array-contains', scheduleId)`)
 * with ZERO hardcoded alias/mapping tables in runtime code.
 *
 * Also writes authoritative server-side counts to `_meta/price_schedules_facets`
 * (Golden Rules #2 and #22).
 */

import { adminDb } from '../src/lib/firebaseAdmin.js';

const ALL_SCHEDULE_IDS = [
  'peptides',
  '24genetics',
  'colway',
  'colway-hair',
  'colway-qatar',
  '24genomics-qatar',
  'bloodo',
  'ultraperson',
  'weight-management',
  'hair-treatments',
  'teletest',
  'eterna',
  'aesthetic-injectables',
  'pellets',
  'dnlab-pens',
  'larimedical',
  'telstar-freeze-dryers',
];

function computePriceScheduleIds(docId, data = {}) {
  const ids = new Set(Array.isArray(data.priceScheduleIds) ? data.priceScheduleIds : []);
  const cat = String(data.categoryId || data.category || '').trim().toLowerCase();
  const sub = String(data.subcategory || '').trim().toLowerCase();
  const sup = String(data.supplierId || '').trim().toLowerCase();
  const brand = String(data.brand || data.manufacturer || '').trim().toLowerCase();
  const name = String(data.canonicalName || data.name || '').trim().toLowerCase();
  const tags = Array.isArray(data.tags) ? data.tags.map((t) => String(t).toLowerCase()).join(' ') : '';
  const goals = Array.isArray(data.goals) ? data.goals.map((g) => String(g).toLowerCase()).join(' ') : '';
  const corpus = `${docId} ${cat} ${sub} ${sup} ${brand} ${name} ${tags} ${goals}`;

  // 1. Peptides (lyophilized vials & clinical peptides)
  if (cat === 'peptide' && !/pen\b|prefilled|pre-filled/.test(corpus)) {
    ids.add('peptides');
  }

  // 2. Pre-filled Peptide Pens (DNLab / Bioniq / Europeptides pens)
  if (
    cat === 'prefilled_pens' ||
    sup === 'supplier-bioniq' ||
    sup === 'supplier-europeptides' ||
    /\b(dnlab|pre-?filled\s+pen|peptide\s+pen|u-?100\s+pen)\b/i.test(corpus)
  ) {
    ids.add('dnlab-pens');
  }

  // 3. 24Genetics & 24Genomics Qatar
  if (sup === 'supplier-24genetics' || brand.includes('24genetics') || /24genetics|24genomics/.test(corpus)) {
    ids.add('24genetics');
    ids.add('24genomics-qatar');
  }

  // 4. Colway, Colway Hair, Colway Qatar
  if (brand.includes('colway') || sup === 'supplier-pod-poland' || /colway/.test(corpus)) {
    ids.add('colway');
    ids.add('colway-qatar');
    if (/hair|scalp|shampoo|tricholog|conditioner|capilar|ganoderma|diosmin/.test(corpus)) {
      ids.add('colway-hair');
    }
  }

  // 5. Bloodo DBS Diagnostics
  if (sup === 'supplier-bloodo' || brand.includes('bloodo') || /bloodo|lifelab1|nad\+\s*dbs|dried\s*blood\s*spot/.test(corpus)) {
    ids.add('bloodo');
  }

  // 6. UltraPerson / Ultraman Compounding
  if (/ultraperson|ultraman/.test(corpus)) {
    ids.add('ultraperson');
  }

  // 7. Weight Management (GLP-1 / Tirzepatide / Semaglutide / Retatrutide / AOD / MOTS-c / 5-Amino-1MQ)
  if (
    /weight[\s_-]*management|glp-?1|tirzepatide|semaglutide|retatrutide|cagrilintide|mazdutide|survodutide|aod-?9604|5-?amino-?1mq|tesofensine|orlistat/.test(corpus)
  ) {
    ids.add('weight-management');
  }

  // 8. Hair Treatments (TrichoTest, TrichoSol, TrichoOil, TrichoWash, Minoxidil, Finasteride, Dutasteride, Latanoprost, GHK-Cu hair)
  if (
    cat === 'trichology_hair_care' ||
    /trichotest|trichosol|trichooil|trichofoam|trichowash|minoxidil|finasteride|dutasteride|latanoprost|igrantine|prostaquinon|hair[\s_-]*loss|alopecia/.test(corpus)
  ) {
    ids.add('hair-treatments');
  }

  // 9. TeloTest / Fagron Genomics
  if (sup === 'supplier-fagron-genomics' || /telotest|fagron\s*genomics|telomere/.test(corpus)) {
    ids.add('teletest');
  }

  // 10. Eterna DX Epigenetics
  if (sup === 'supplier-eternadx' || /eterna\s*dx|eternadx|epigenetic\s*clock/.test(corpus)) {
    ids.add('eterna');
  }

  // 11. Aesthetic Injectables / Dermal Fillers
  if (
    cat === 'dermal-fillers' ||
    cat === 'aesthetic injectables' ||
    sup === 'supplier-dubai-aesthetics'
  ) {
    ids.add('aesthetic-injectables');
  }

  // 12. Hormone Pellets
  if (cat === 'hormone-pellets' || cat === 'hormone pellets' || cat === 'c. pellets' || /\bpellet\b/.test(name)) {
    ids.add('pellets');
  }

  // 13. Larimide & Larimedical
  if (sup === 'supplier-larimedical' || brand.includes('larimide') || brand.includes('larimedical')) {
    ids.add('larimedical');
  }

  // 14. Telstar Freeze Dryers (Lab Equipment)
  if (cat === 'equipment' || sup === 'supplier-syntegon-telstar' || /telstar|lyoquest|lyoalfa|lyobeta/.test(corpus)) {
    ids.add('telstar-freeze-dryers');
  }

  return Array.from(ids).sort();
}

async function run() {
  const snap = await adminDb.collection('products').get();
  console.log(`Scanning ${snap.size} products in Firestore...`);

  const countsBySchedule = Object.fromEntries(ALL_SCHEDULE_IDS.map((id) => [id, 0]));
  let updatedCount = 0;
  let totalTaggedProducts = 0;

  let batch = adminDb.batch();
  let opsInBatch = 0;

  for (const docSnap of snap.docs) {
    const data = docSnap.data() || {};
    if (['draft', 'archived', 'disabled'].includes(data.status)) continue;

    const nextIds = computePriceScheduleIds(docSnap.id, data);
    if (nextIds.length > 0) {
      totalTaggedProducts++;
      for (const sid of nextIds) {
        if (countsBySchedule[sid] !== undefined) {
          countsBySchedule[sid]++;
        }
      }
    }

    const prevIds = Array.isArray(data.priceScheduleIds) ? [...data.priceScheduleIds].sort() : [];
    const changed = JSON.stringify(prevIds) !== JSON.stringify(nextIds);
    if (changed) {
      batch.set(docSnap.ref, { priceScheduleIds: nextIds }, { merge: true });
      opsInBatch++;
      updatedCount++;
      if (opsInBatch >= 400) {
        await batch.commit();
        batch = adminDb.batch();
        opsInBatch = 0;
      }
    }
  }

  if (opsInBatch > 0) {
    await batch.commit();
  }

  const totalScheduleSkus = Object.values(countsBySchedule).reduce((a, b) => a + b, 0);
  await adminDb.collection('_meta').doc('price_schedules_facets').set(
    {
      countsBySchedule,
      totalTaggedProducts,
      totalScheduleEntries: totalScheduleSkus,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  console.log(`Updated ${updatedCount} products with canonical priceScheduleIds.`);
  console.log('Authoritative counts written to _meta/price_schedules_facets:');
  console.table(countsBySchedule);
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
