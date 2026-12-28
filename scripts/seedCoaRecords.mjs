/**
 * scripts/seedCoaRecords.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Idempotent seed script for Firestore `coa_records/{key}` SSOT.
 *
 * Usage:
 *   node --env-file=.env.local scripts/seedCoaRecords.mjs          # dry run
 *   node --env-file=.env.local scripts/seedCoaRecords.mjs --apply  # write live
 */

import { adminDb } from '../src/lib/firebaseAdmin.js';
import { CANONICAL_QUOTE_COAS } from '../src/lib/quotations/resolveQuoteCoaUrl.js';

const APPLY = process.argv.includes('--apply');

async function main() {
  if (!adminDb) {
    console.error('Firebase Admin DB not initialized. Check .env.local credentials.');
    process.exit(1);
  }

  console.log(`[seedCoaRecords] Mode: ${APPLY ? 'APPLY (write)' : 'DRY RUN'} · ${CANONICAL_QUOTE_COAS.length} records`);
  const now = new Date().toISOString();

  for (const coa of CANONICAL_QUOTE_COAS) {
    const ref = adminDb.collection('coa_records').doc(coa.key);
    const snap = await ref.get();
    const action = snap.exists ? 'UPDATE' : 'CREATE';
    console.log(`  [${action}] coa_records/${coa.key} | batch=${coa.batchNumber} | retest=${coa.retestDate} | qa=${coa.qaStatus}`);

    if (APPLY) {
      await ref.set(
        {
          ...coa,
          seededAt: snap.exists ? (snap.data()?.seededAt || now) : now,
          updatedAt: now,
        },
        { merge: true }
      );
    }
  }

  console.log(`[seedCoaRecords] Done (${APPLY ? 'written to Firestore' : 'no changes made'}).`);
  process.exit(0);
}

main().catch((err) => {
  console.error('[seedCoaRecords] Failed:', err);
  process.exit(1);
});
