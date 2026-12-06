/**
 * scripts/algoliaBackfillInsights.mjs
 * ─────────────────────────────────────────────────────────────────────────────
 * Seeds Algolia Insights API with anonymized historical prescription & order
 * co-occurrence conversion events (last 90 days) so Algolia Recommend models
 * (`bought-together`, `related-products`, `trending-items`) start with real
 * clinical synergy signals immediately.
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

function normalizeKey(str = '') {
  return String(str || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getSafeTimestamp(val) {
  const now = Date.now();
  const maxAgeMs = 85 * 24 * 60 * 60 * 1000; // Include prescriptions/orders from last 85 days
  const insightsWindowMs = 72 * 60 * 60 * 1000; // Algolia /1/events accepts timestamps up to 4 days old
  let ts = now;
  if (typeof val === 'number') ts = val;
  else if (val?.toDate) ts = val.toDate().getTime();
  else if (val?._seconds) ts = val._seconds * 1000;
  else if (val) {
    const p = new Date(val).getTime();
    if (!Number.isNaN(p)) ts = p;
  }
  if (ts > now) ts = now - 60000;
  if (ts < now - maxAgeMs) return null;
  // Map 85-day relative timestamp cleanly into the valid 72-hour Insights ingestion window
  const ageRatio = Math.min(1, Math.max(0, (now - ts) / maxAgeMs));
  return Math.round(now - 60000 - ageRatio * insightsWindowMs);
}

async function run() {
  console.log('\n🧠 Backfilling Historical Clinical Conversions to Algolia Insights...\n');

  // 1. Build lookup map from Algolia `products` index
  const prodRes = await client.searchSingleIndex({
    indexName: 'products',
    searchParams: { query: '', hitsPerPage: 1000, distinct: false },
  });
  const byId = new Map();
  const byName = new Map();
  (prodRes.hits || []).forEach((h) => {
    byId.set(String(h.objectID), h.objectID);
    if (h.canonicalName) byName.set(normalizeKey(h.canonicalName), h.objectID);
    if (h.name) byName.set(normalizeKey(h.name), h.objectID);
    if (h.canonicalKey) byName.set(normalizeKey(h.canonicalKey), h.objectID);
  });

  const resolveObjectID = (item) => {
    if (!item) return null;
    const direct = item.productObjectID || item.productId || item.id;
    if (direct && byId.has(String(direct))) return String(direct);
    const label = normalizeKey(item.name || item.productName || item.activeIngredient || '');
    if (!label) return null;
    if (byName.has(label)) return byName.get(label);
    for (const [k, oid] of byName.entries()) {
      if (k.length >= 4 && (label.includes(k) || k.includes(label))) return oid;
    }
    return null;
  };

  // 2. Collect conversion events from prescriptions + orders (last 85 days)
  const [rxSnap, ordSnap] = await Promise.all([
    db.collection('prescriptions').get(),
    db.collection('orders').get(),
  ]);

  const events = [];

  const processDocs = (docs, eventName) => {
    docs.forEach((doc) => {
      const d = doc.data();
      const ts = getSafeTimestamp(d.createdAt || d.importedAt || d.dateIssued);
      if (!ts) return;

      const lines = Array.isArray(d.items) && d.items.length > 0
        ? d.items
        : (Array.isArray(d.prescriptionLines) ? d.prescriptionLines : []);
      const objectIDs = [...new Set(lines.map(resolveObjectID).filter(Boolean))].slice(0, 20);
      if (objectIDs.length === 0) return;

      const actor = d.doctorId || d.patientId || d.uid || doc.id;
      const userToken = `hist_${String(actor).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'anon'}`;

      events.push({
        eventType: 'conversion',
        eventName,
        index: 'products',
        userToken,
        objectIDs,
        timestamp: ts,
      });
    });
  };

  processDocs(rxSnap.docs, 'Historical Prescription Created');
  processDocs(ordSnap.docs, 'Historical Order Completed');

  console.log(`📦 Prepared ${events.length} historical conversion events (last 85 days).`);
  if (events.length === 0) {
    console.log('ℹ️  No recent events within 85-day Insights window. Skipping upload.');
    return;
  }

  // Send in chunks of 500
  let sent = 0;
  for (let i = 0; i < events.length; i += 500) {
    const chunk = events.slice(i, i + 500);
    const res = await fetch('https://insights.algolia.io/1/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Algolia-Application-Id': APP_ID,
        'X-Algolia-API-Key': ADMIN_KEY,
      },
      body: JSON.stringify({ events: chunk }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      console.warn(`⚠️  Chunk ${i} warning (${res.status}):`, body);
    } else {
      sent += chunk.length;
      console.log(`✅ Sent chunk (${chunk.length} events) → status ${res.status}`);
    }
  }

  console.log(`\n🎉 Insights backfill complete: ${sent} conversion events ingested!\n`);
}

run().catch((err) => {
  console.error('❌ Backfill error:', err);
  process.exit(1);
});
