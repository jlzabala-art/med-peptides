/**
 * scripts/algoliaReconcileAll.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Executes the EXACT same Zero-Drift Master Reconciliation used by the
 * nightly Cloud Scheduler (`functions/src/scheduled/algoliaMasterReconcile.js`),
 * plus populates `products_query_suggestions` for predictive autocomplete.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import dotenv from 'dotenv';
import path from 'path';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const require = createRequire(import.meta.url);
const { initializeApp, cert, getApps, applicationDefault } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { algoliasearch } = require('algoliasearch');
const { runMasterAlgoliaReconciliation } = require('../functions/src/scheduled/algoliaMasterReconcile.js');

const APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'G722EVODUJ';
const ADMIN_KEY = process.env.ALGOLIA_ADMIN_KEY;

if (!ADMIN_KEY) {
  console.error('❌ Missing ALGOLIA_ADMIN_KEY in .env.local');
  process.exit(1);
}

if (!getApps().length) {
  const saPath = path.resolve(__dirname, '../serviceAccount-target.json');
  const pk = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/^"|"$/g, '').replace(/\\n/g, '\n');
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.FIREBASE_PROJECT_ID || 'med-peptides-app';

  if (pk && clientEmail) {
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey: pk }) });
  } else if (existsSync(saPath)) {
    const sa = JSON.parse(readFileSync(saPath, 'utf8'));
    initializeApp({ credential: cert(sa) });
  } else {
    initializeApp({ credential: applicationDefault(), projectId });
  }
}

const db = getFirestore();
const client = algoliasearch(APP_ID, ADMIN_KEY);

async function seedQuerySuggestions(dbInstance, algoliaClient) {
  const suggestionsMap = new Map();
  const addSuggestion = (query, category, popularity = 10) => {
    const clean = String(query || '').trim();
    if (clean.length < 2) return;
    const key = clean.toLowerCase();
    const prev = suggestionsMap.get(key);
    if (!prev || popularity > prev.popularity) {
      suggestionsMap.set(key, {
        objectID: `qs-${key.replace(/[^a-z0-9]+/g, '-').slice(0, 60)}`,
        query: clean,
        category: category || 'Clinical',
        popularity,
      });
    }
  };

  // Curated high-intent bilingual clinical queries
  const curated = [
    ['BPC-157', 'Recovery & Repair', 100],
    ['Tirzepatide', 'Metabolic & Weight', 98],
    ['Semaglutide', 'Metabolic & Weight', 95],
    ['TB-500', 'Recovery & Repair', 92],
    ['NAD+', 'Longevity & Anti-Aging', 90],
    ['GHK-Cu', 'Skin & Aesthetics', 88],
    ['Retatrutide', 'Metabolic & Weight', 86],
    ['CJC-1295 / Ipamorelin', 'Hormonal Optimization', 84],
    ['Epitalon', 'Longevity & Anti-Aging', 82],
    ['MOTS-c', 'Longevity & Anti-Aging', 80],
    ['KPV', 'Recovery & Repair', 78],
    ['Semax', 'Cognitive & Mood', 76],
    ['Selank', 'Cognitive & Mood', 75],
    ['PT-141', 'Hormonal Optimization', 74],
    ['Tesamorelin', 'Metabolic & Weight', 73],
    ['DSIP', 'Sleep & Circadian', 72],
    ['GLOW Blend', 'Peptide Blends', 71],
    ['KLOW Blend', 'Peptide Blends', 70],
    ['Bacteriostatic Water', 'Research Supplies', 68],
    ['Skin Boosters', 'Aesthetics', 66],
    ['Protocolo Longevidad', 'Protocols', 65],
    ['Weight Loss Protocol', 'Protocols', 64],
  ];
  curated.forEach(([q, cat, pop]) => addSuggestion(q, cat, pop));

  // Add active product canonical names & protocol titles
  const [prodSnap, protoSnap] = await Promise.all([
    dbInstance.collection('products').where('status', '==', 'published').limit(300).get().catch(() => ({ docs: [] })),
    dbInstance.collection('protocols').limit(150).get().catch(() => ({ docs: [] })),
  ]);

  prodSnap.docs.forEach((d) => {
    const p = d.data();
    const label = p.canonicalName || p.name;
    if (label) addSuggestion(label, p.category || 'Products', 40 + Number(p.prescriptionCount || 0));
  });
  protoSnap.docs.forEach((d) => {
    const pr = d.data();
    if (pr.title || pr.name) addSuggestion(pr.title || pr.name, 'Protocols', 45);
  });

  const objects = Array.from(suggestionsMap.values());
  await algoliaClient.replaceAllObjects({ indexName: 'products_query_suggestions', objects });
  return objects.length;
}

async function run() {
  console.log('\n🚀 Running Master Zero-Drift Algolia Reconciliation...\n');
  const result = await runMasterAlgoliaReconciliation(db, client);
  const qsCount = await seedQuerySuggestions(db, client);

  console.log('\n📊 Reconciliation Summary:');
  for (const [idx, info] of Object.entries(result.indices)) {
    console.log(`   • ${idx.padEnd(20)} → ${String(info.count).padStart(5)} records (${info.status})`);
  }
  console.log(`   • ${'products_query_suggestions'.padEnd(20)} → ${String(qsCount).padStart(5)} suggestions (synced)`);
  console.log(`\n✅ Completed in ${(result.durationMs / 1000).toFixed(2)}s · Total records: ${result.totalRecords + qsCount}`);
  console.log('🩺 Sync health written to Firestore: _meta/algolia_sync_health\n');
}

run().catch((err) => {
  console.error('❌ Master Reconciliation failed:', err);
  process.exit(1);
});
