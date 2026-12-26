/**
 * Idempotent seed script to migrate Magenta quotations & historical invoices
 * into Firestore `quotations/{recordId}` (Golden Rule #2 — Firestore SSOT).
 *
 * Strictly isolates internal costs/margins inside `internalAudit` so client-facing
 * queries (`listPublishedClientQuotationsServer` / `getPublishedClientQuotationByIdServer`)
 * strip them unconditionally.
 *
 * Run: node --env-file=.env.local scripts/seedMagentaQuotations.mjs
 */
import { createRequire } from 'node:module';
import { buildUnifiedRecords } from '../src/app/b2b/quotes/magenta/magentaQuotesData.js';

const require = createRequire(import.meta.url);
const admin = require('firebase-admin');

if (!admin.apps.length) {
  const sa = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
    ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
    : null;
  if (sa) {
    admin.initializeApp({ credential: admin.credential.cert(sa) });
  } else {
    admin.initializeApp({ projectId: 'med-peptides-app' });
  }
}

const db = admin.firestore();
const now = new Date().toISOString();

async function main() {
  const records = buildUnifiedRecords();
  console.log(`Seeding ${records.length} Magenta quotation/invoice records into Firestore quotations/...`);
  const batch = db.batch();

  for (const rec of records) {
    const publicItems = (rec.items || []).map((it) => ({
      itemNumber: it.itemNumber,
      apiName: it.apiName,
      casNumber: it.casNumber || 'Available on CoA',
      therapeuticClass: it.therapeuticClass || 'Bulk API',
      grade: it.grade || 'Compounding Reference Grade',
      quantityGrams: Number(it.quantityGrams || 0),
      unitPriceUSD: Number(it.unitPriceUSD || 0),
      lineTotalUSD: Number(it.lineTotalUSD || 0),
    }));

    const itemCosts = (rec.items || []).map((it) => ({
      itemNumber: it.itemNumber,
      apiName: it.apiName,
      lotuslandUnitCostUSD: Number(it.lotuslandUnitCostUSD || 0),
    }));

    const docRef = db.collection('quotations').doc(String(rec.recordId));
    batch.set(
      docRef,
      {
        id: String(rec.recordId),
        quotationNumber: String(rec.recordId),
        recordId: String(rec.recordId),
        clientSlug: 'magenta',
        customerId: 'bioblend-compounding-pharmacy',
        recordType: rec.recordType,
        typeLabel: rec.typeLabel,
        status: rec.status,
        statusLabel: rec.statusLabel,
        date: rec.date,
        validUntil: rec.validUntil || null,
        supplierName: rec.supplierName || 'Lotusland Limited',
        client: rec.client || {},
        commercialTerms: rec.commercialTerms || {},
        currency: rec.currency || 'USD',
        totalQuantityGrams: Number(rec.totalQuantityGrams || 0),
        grandTotalUSD: Number(rec.grandTotalUSD || 0),
        isOfficialQuote: Boolean(rec.isOfficialQuote),
        items: publicItems,
        internalAudit: {
          lotuslandNetCostUSD: Number(rec.lotuslandNetCostUSD || 0),
          mediluxeGrossMarginUSD: Number(rec.mediluxeGrossMarginUSD || 0),
          itemCosts,
        },
        seededAt: now,
        updatedAt: now,
      },
      { merge: true }
    );
  }

  await batch.commit();
  console.log(`✓ Seeded ${records.length} documents into Firestore quotations/`);
  for (const r of records) {
    console.log(`  - ${r.recordId} | ${r.recordType} | ${r.date} | $${r.grandTotalUSD}`);
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
