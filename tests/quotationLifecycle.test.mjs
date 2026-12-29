import test from 'node:test';
import assert from 'node:assert/strict';
import {
  markQuoteSentServer,
  approveQuoteServer,
  getQuoteApprovalServer,
  listQuoteApprovalsByClientServer,
  listPublishedClientQuotationsServer,
} from '../src/repositories/quotationRepository.server.js';

/** Minimal in-memory Firestore mock matching the subset used by quotationRepository.server.js */
function createMockDb(initial = {}) {
  const store = new Map();
  for (const [col, docs] of Object.entries(initial)) {
    const colMap = new Map();
    for (const [id, data] of Object.entries(docs)) {
      colMap.set(id, structuredClone(data));
    }
    store.set(col, colMap);
  }

  function getCol(name) {
    if (!store.has(name)) store.set(name, new Map());
    return store.get(name);
  }

  function makeDocRef(colName, docId) {
    return {
      id: docId,
      async get() {
        const data = getCol(colName).get(docId);
        return {
          exists: Boolean(data),
          id: docId,
          ref: makeDocRef(colName, docId),
          data: () => (data ? structuredClone(data) : undefined),
        };
      },
      async set(payload, opts) {
        const col = getCol(colName);
        if (opts?.merge && col.has(docId)) {
          col.set(docId, { ...col.get(docId), ...structuredClone(payload) });
        } else {
          col.set(docId, structuredClone(payload));
        }
      },
    };
  }

  return {
    collection(colName) {
      return {
        doc: (docId) => makeDocRef(colName, String(docId)),
        where(field, op, val) {
          let max = Infinity;
          const chain = {
            limit(n) {
              max = n;
              return chain;
            },
            async get() {
              const matches = [];
              for (const [id, data] of getCol(colName).entries()) {
                if (op === '==' && data?.[field] === val) {
                  matches.push({
                    id,
                    ref: makeDocRef(colName, id),
                    data: () => structuredClone(data),
                  });
                }
                if (matches.length >= max) break;
              }
              return { empty: matches.length === 0, docs: matches };
            },
          };
          return chain;
        },
      };
    },
  };
}

test('draft -> sent (whatsapp) -> sent (email_official) -> approved preserves full sentHistory', async () => {
  const db = createMockDb();

  // 1. Mark sent via WhatsApp
  const s1 = await markQuoteSentServer(
    { quoteId: 'QT-MAG-TEST', clientSlug: 'magenta', channel: 'whatsapp', recipientSummary: '+971 50 521 4903' },
    { db, actor: 'jose@mediluxeme.com' }
  );
  assert.equal(s1.status, 'sent');
  assert.equal(s1.deliveryStatus, 'sent');
  assert.equal(s1.lastSentChannel, 'whatsapp');
  assert.equal(s1.sentHistory.length, 1);

  // 2. Mark sent via Email (PDF) — appends history
  const s2 = await markQuoteSentServer(
    { quoteId: 'QT-MAG-TEST', clientSlug: 'magenta', channel: 'email_official', recipientSummary: 'lynn@magenta.ae' },
    { db, actor: 'resend_official' }
  );
  assert.equal(s2.status, 'sent');
  assert.equal(s2.lastSentChannel, 'email_official');
  assert.equal(s2.sentHistory.length, 2);

  // 3. Sending does NOT block client approval
  const a1 = await approveQuoteServer(
    {
      quoteId: 'QT-MAG-TEST',
      clientSlug: 'magenta',
      approvedByName: 'Lynn Iglesia',
      approvedByEmail: 'liglesia@magenta-investments.com',
      poNumber: 'PO-9001',
      grandTotalUSD: 157847.25,
    },
    { db }
  );
  assert.equal(a1.alreadyApproved, false);
  assert.equal(a1.approval.status, 'approved');

  const persisted = await getQuoteApprovalServer('QT-MAG-TEST', { db });
  assert.equal(persisted.status, 'approved');
  assert.equal(persisted.deliveryStatus, 'approved');
  assert.equal(persisted.poNumber, 'PO-9001');
  assert.equal(persisted.sentHistory.length, 2);

  // 4. Subsequent markQuoteSent MUST NOT overwrite approved status
  const s3 = await markQuoteSentServer(
    { quoteId: 'QT-MAG-TEST', clientSlug: 'magenta', channel: 'whatsapp', recipientSummary: 'follow-up' },
    { db, actor: 'jose@mediluxeme.com' }
  );
  assert.equal(s3.status, 'approved');
  assert.equal(s3.deliveryStatus, 'approved');
  assert.equal(s3.sentHistory.length, 3);
  assert.equal(s3.lastSentChannel, 'whatsapp');

  // 5. Second approval is idempotent
  const a2 = await approveQuoteServer(
    {
      quoteId: 'QT-MAG-TEST',
      clientSlug: 'magenta',
      approvedByName: 'Other User',
      approvedByEmail: 'other@magenta.ae',
    },
    { db }
  );
  assert.equal(a2.alreadyApproved, true);
});

test('listQuoteApprovalsByClientServer returns map scoped to clientSlug', async () => {
  const db = createMockDb({
    quotation_approvals: {
      'QT-1': { quoteId: 'QT-1', clientSlug: 'magenta', status: 'sent', deliveryStatus: 'sent', lastSentAt: '2026-12-26T10:00:00Z', lastSentChannel: 'whatsapp' },
      'QT-2': { quoteId: 'QT-2', clientSlug: 'other-client', status: 'approved', deliveryStatus: 'approved', approvedAt: '2026-12-26T11:00:00Z' },
    },
  });
  const map = await listQuoteApprovalsByClientServer('magenta', { db });
  assert.ok(map['QT-1']);
  assert.equal(map['QT-1'].lastSentChannel, 'whatsapp');
  assert.equal(map['QT-2'], undefined);
});

test('listPublishedClientQuotationsServer strips internalAudit unconditionally', async () => {
  const db = createMockDb({
    quotations: {
      'QT-MAG-20261224': {
        quotationNumber: 'QT-MAG-20261224',
        clientSlug: 'magenta',
        date: '2026-12-24',
        grandTotalUSD: 157847.25,
        internalAudit: { lotuslandNetCostUSD: 148912.5, mediluxeGrossMarginUSD: 8934.75 },
      },
    },
  });
  const rows = await listPublishedClientQuotationsServer('magenta', { db });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].internalAudit, undefined);
  assert.equal(rows[0].grandTotalUSD, 157847.25);
});

test('resolveQuoteCoaUrl & getQuoteCoaCoverage match all 7 Magenta peptides with QA status', async () => {
  const { resolveQuoteCoaUrl, getQuoteCoaCoverage, getCoaBadgeMeta, validateCoaMetadata } = await import('../src/lib/quotations/resolveQuoteCoaUrl.js');
  const items = [
    { apiName: 'Cartalax', casNumber: '85806-95-7' },
    { apiName: 'Thymogen', casNumber: '122933-59-9' },
    { apiName: 'Testagen', casNumber: '1026993-38-3' },
    { apiName: 'Cardiogen', casNumber: '857267-11-9' },
    { apiName: 'Thymulin', casNumber: '63958-90-7' },
    { apiName: 'PEG-MGF', casNumber: '108174-48-7' },
    { apiName: 'SNAP-8', casNumber: '868844-74-0' },
  ];
  const refDate = new Date('2026-12-28T00:00:00Z');
  const coverage = getQuoteCoaCoverage(items, { referenceDate: refDate });
  assert.equal(coverage.total, 7);
  assert.equal(coverage.available, 7);
  assert.equal(coverage.allReady, true);
  assert.equal(coverage.verifiedCount, 7);
  assert.equal(coverage.pendingCount, 0);
  assert.equal(coverage.flaggedItems.length, 0);
  assert.match(resolveQuoteCoaUrl(items[0]), /cartalax-coa\.pdf$/);
  assert.equal(getCoaBadgeMeta({ ...items[0], purityPct: 99.4 }, { referenceDate: refDate }).label, 'CoA · 99.4% HPLC ↗');

  // Thymulin reissued CoA fixes both re-test date (2027-12-15) and Sequence (Glp-Ala-Lys-Ser-Gln-Gly-Gly-Ser-Asn) -> verified
  const thymulinMeta = getCoaBadgeMeta(items[4], { referenceDate: refDate });
  assert.equal(thymulinMeta.qaStatus, 'verified');
  const thymulinCodes = thymulinMeta.validation.issues.map((i) => i.code);
  assert.ok(!thymulinCodes.includes('retest_before_mfg'));
  assert.ok(!thymulinCodes.includes('sequence_mismatch'));

  // Cardiogen analysis date is now fixed (2025-11-12, 7 days post-mfg) -> verified
  const cardiogenMeta = getCoaBadgeMeta(items[3], { referenceDate: refDate });
  assert.equal(cardiogenMeta.qaStatus, 'verified');
  assert.ok(!cardiogenMeta.validation.issues.some((i) => i.code === 'analysis_gap_gt_30d'));

  // Expiring soon (<90d) detection
  const expiring = validateCoaMetadata(
    { mfgDate: '2025-02-01', analysisDate: '2025-02-05', retestDate: '2027-02-01', purityPct: 99.2 },
    { referenceDate: refDate }
  );
  assert.equal(expiring.status, 'expiring_soon');
  assert.ok(expiring.issues.some((i) => i.code === 'retest_expiring_soon'));
});

test('buildQuoteShareUrl appends deterministic WhatsApp cache-busting tag', async () => {
  const { buildQuoteShareUrl } = await import('../src/lib/quotations/resolveQuoteCoaUrl.js');
  assert.equal(
    buildQuoteShareUrl({ recordId: 'QT-MAG-20261224', clientSlug: 'magenta' }),
    'https://www.atlashealth-services.com/b2b/quotes/magenta/QT-MAG-20261224?v=2'
  );
  assert.equal(
    buildQuoteShareUrl({ recordId: 'QT-MAG-20261224', clientSlug: 'magenta', updatedAt: '2026-12-28T10:00:00Z' }),
    'https://www.atlashealth-services.com/b2b/quotes/magenta/QT-MAG-20261224?v=20261228'
  );
  assert.equal(
    buildQuoteShareUrl({ recordId: 'QT-SAMPLE-202701', clientSlug: 'sample' }),
    'https://www.atlashealth-services.com/b2b/quotes/sample?v=2'
  );
});

test('live coaRecords registry override flips Thymulin from pending_reissue to verified without code deploy', async () => {
  const { getCoaBadgeMeta, getQuoteCoaCoverage, CANONICAL_QUOTE_COAS } = await import('../src/lib/quotations/resolveQuoteCoaUrl.js');
  const refDate = new Date('2026-12-28T00:00:00Z');
  const liveRegistry = CANONICAL_QUOTE_COAS.map((c) => {
    if (c.key === 'thymulin') {
      return {
        ...c,
        url: 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/public-coas/lotusland/thymulin-v2.pdf',
        retestDate: '2027-12-15',
        sequence: 'Pyr-Ala-Lys-Ser-Gln-Gly-Gly-Ser-Asn',
        qaStatus: 'verified',
        qaNote: null,
        version: 2,
      };
    }
    if (c.key === 'cardiogen') {
      return { ...c, analysisDate: '2025-11-10', qaStatus: 'verified', qaNote: null, version: 2 };
    }
    return c;
  });

  const items = [
    { apiName: 'Cartalax' },
    { apiName: 'Thymogen' },
    { apiName: 'Testagen' },
    { apiName: 'Cardiogen' },
    { apiName: 'Thymulin' },
    { apiName: 'PEG-MGF' },
    { apiName: 'SNAP-8' },
  ];

  const thymulinLive = getCoaBadgeMeta({ apiName: 'Thymulin' }, { referenceDate: refDate, coaRecords: liveRegistry });
  assert.equal(thymulinLive.qaStatus, 'verified');
  assert.equal(thymulinLive.version, 2);
  assert.match(thymulinLive.url, /thymulin-v2\.pdf$/);

  const liveCoverage = getQuoteCoaCoverage(items, { referenceDate: refDate, coaRecords: liveRegistry });
  assert.equal(liveCoverage.verifiedCount, 7);
  assert.equal(liveCoverage.pendingCount, 0);
  assert.equal(liveCoverage.allVerified, true);
});

test('B2B quotation pages use dedicated b2b-quote-preview.jpg (never generic peptides tariff card or legacy /images/og-*)', async () => {
  const { readFileSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const ogPath = join(process.cwd(), 'public', 'images', 'b2b-quote-preview.jpg');
  const stat = statSync(ogPath);
  assert.ok(stat.size > 10_000 && stat.size < 300_000, `Unexpected b2b-quote-preview.jpg size: ${stat.size}`);

  for (const rel of [
    'src/app/b2b/quotes/magenta/[quoteId]/page.jsx',
    'src/app/b2b/quotes/sample/page.jsx',
  ]) {
    const src = readFileSync(join(process.cwd(), rel), 'utf8');
    assert.ok(!src.includes("imageTopic: 'peptides'"), `${rel} must not use generic imageTopic: 'peptides'`);
    assert.ok(!src.includes('/images/og-'), `${rel} must not use legacy /images/og-* prefix blocked by socialMetadataBuilder`);
    assert.ok(src.includes('/images/b2b-quote-preview.jpg'), `${rel} must reference /images/b2b-quote-preview.jpg`);
  }
});
