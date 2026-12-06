/**
 * functions/src/scheduled/algoliaPrescriptionSync.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Backwards-compatible scheduled export that delegates to the canonical
 * Zero-Drift Master Reconciler (prescriptions-focused safety net at 03:15 AM).
 * Stored in `functions/src/scheduled/` so `npm run build:cron` always preserves it.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { onSchedule } = require('firebase-functions/v2/scheduler');
const { getFirestore } = require('firebase-admin/firestore');
const { CANONICAL_INDICES, getAlgoliaAdminClient } = require('../lib/algoliaSerializers');
const { runMasterAlgoliaReconciliation } = require('./algoliaMasterReconcile');

exports.nightlyAlgoliaPrescriptionSync = onSchedule(
  {
    schedule: '15 3 * * *',
    timeZone: 'Asia/Dubai',
    region: 'europe-west1',
    timeoutSeconds: 300,
  },
  async () => {
    const client = getAlgoliaAdminClient();
    if (!client) {
      console.warn('[nightlyAlgoliaPrescriptionSync] Missing ALGOLIA_ADMIN_KEY. Skipping.');
      return;
    }
    const db = getFirestore();
    const res = await runMasterAlgoliaReconciliation(db, client, {
      onlyIndices: [CANONICAL_INDICES.prescriptions],
    });
    console.log(`✅ [nightlyAlgoliaPrescriptionSync] Reconciled prescriptions in ${res.durationMs}ms.`);
  }
);
