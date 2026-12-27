/**
 * scripts/syncTeletestToFirestore.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Idempotent sync script to update TeleTest Analytika® documents in Firestore
 * `products/` with canonical English SSOT metadata and `supplierIds: ['supplier-teletest']`.
 * Preserves existing Firestore `price`, `status`, `inStock`, and `variants`, and
 * archives any previous Spanish title/description under `.es`.
 *
 * Usage:
 *   node --env-file=.env.local scripts/syncTeletestToFirestore.mjs          # dry-run
 *   node --env-file=.env.local scripts/syncTeletestToFirestore.mjs --apply  # write to Firestore
 */
import { adminDb } from '../src/lib/firebaseAdmin.js';
import { getTeletestCatalog } from '../src/data/teletestRegistry.js';

const shouldApply = process.argv.includes('--apply');

async function main() {
  if (!adminDb) {
    console.error('Firebase Admin SDK not initialized.');
    process.exit(1);
  }
  const catalog = getTeletestCatalog();
  console.log(`Syncing ${catalog.length} TeleTest panels (mode: ${shouldApply ? 'APPLY' : 'DRY-RUN'})...`);

  for (const item of catalog) {
    const ref = adminDb.collection('products').doc(item.id);
    const snap = await ref.get();
    const existing = snap.exists ? snap.data() : {};

    const patch = {
      name: item.name,
      canonicalName: item.canonicalName,
      shortDescription: item.shortDescription,
      description: item.description,
      sampleMatrix: item.sampleMatrix,
      sampleType: item.sampleType,
      methodology: item.methodology,
      turnaround: item.turnaround,
      sampleReportUrl: item.sampleReportUrl,
      image: item.image,
      imageUrl: item.imageUrl,
      supplierId: 'supplier-teletest',
      supplierIds: ['supplier-teletest'],
      supplierName: item.supplierName,
      es: {
        ...(existing.es || {}),
        ...(existing.name && existing.name !== item.name ? { name: existing.name, title: existing.title || existing.name } : {}),
        ...(existing.shortDescription && existing.shortDescription !== item.shortDescription ? { shortDescription: existing.shortDescription } : {}),
        ...(existing.description && existing.description !== item.description ? { description: existing.description } : {}),
      },
      updatedAt: new Date().toISOString(),
    };

    console.log(` - ${item.id} (${snap.exists ? 'update' : 'create'}): ${item.name}`);
    if (shouldApply) {
      await ref.set(patch, { merge: true });
    }
  }
  console.log(shouldApply ? 'Done. All TeleTest panels synced.' : 'Dry-run complete. Pass --apply to write.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
