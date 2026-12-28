/**
 * scripts/syncEternaToFirestore.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Idempotent script to upsert normalized ETERNA Diagnostics® catalog entries
 * from `src/data/eternaRegistry.js` into Firestore `products/{slug}`.
 *
 * Usage:
 *   node --env-file=.env.local scripts/syncEternaToFirestore.mjs          # dry run
 *   node --env-file=.env.local scripts/syncEternaToFirestore.mjs --apply  # write live
 */

import { adminDb } from '../src/lib/firebaseAdmin.js';
import { ETERNA_CATALOG, ETERNA_LEGAL_ENTITY } from '../src/data/eternaRegistry.js';

const APPLY = process.argv.includes('--apply');

async function main() {
  if (!adminDb) {
    console.error('Firebase Admin DB not initialized.');
    process.exit(1);
  }

  console.log(`[syncEternaToFirestore] Mode: ${APPLY ? 'APPLY (write)' : 'DRY RUN'} · ${ETERNA_CATALOG.length} products`);
  const now = new Date().toISOString();

  for (const item of ETERNA_CATALOG) {
    const ref = adminDb.collection('products').doc(item.slug);
    const snap = await ref.get();
    const action = snap.exists ? 'UPDATE' : 'CREATE';
    console.log(`  [${action}] products/${item.slug} | ${item.category} | ${item.canonicalName}`);

    if (APPLY) {
      await ref.set(
        {
          id: item.slug,
          slug: item.slug,
          name: item.canonicalName,
          shortName: item.shortName,
          brand: 'ETERNA',
          supplierId: 'supplier-eternadx',
          supplierIds: ['supplier-eternadx'],
          supplierName: ETERNA_LEGAL_ENTITY.legalName,
          category: item.category,
          categoryLabel: item.categoryLabelEn,
          sampleMatrix: item.sampleTypeEn,
          turnaround: item.turnaroundEn,
          markerCount: item.markerCount,
          labPartner: item.labPartner,
          description: item.summaryEn,
          descriptionEs: item.summaryEs,
          regulatoryNote: ETERNA_LEGAL_ENTITY.disclaimerEn,
          certifications: ETERNA_LEGAL_ENTITY.certifications,
          active: true,
          status: 'active',
          updatedAt: now,
          ...(snap.exists ? {} : { createdAt: now }),
        },
        { merge: true }
      );
    }
  }

  console.log(`[syncEternaToFirestore] Done (${APPLY ? 'written to Firestore' : 'no changes made'}).`);
  process.exit(0);
}

main().catch((err) => {
  console.error('[syncEternaToFirestore] Failed:', err);
  process.exit(1);
});
