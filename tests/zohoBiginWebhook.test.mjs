import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBiginEventKey,
  extractBiginWebhookRecord,
  mapBiginStageToAtlasStatus,
  normalizeBiginPipelineRecord,
  shouldSyncUserToBigin,
  verifyBiginWebhookSecret,
} from '../src/lib/zoho/biginWebhookHelpers.js';
import { processBiginWebhook } from '../src/lib/zoho/biginWebhookService.js';

function createMockDb(seed = {}) {
  const store = new Map();
  for (const [col, docs] of Object.entries(seed)) {
    const colMap = new Map();
    for (const [id, data] of Object.entries(docs)) {
      colMap.set(id, structuredClone(data));
    }
    store.set(col, colMap);
  }

  let autoCounter = 1;

  function ensureCol(name) {
    if (!store.has(name)) store.set(name, new Map());
    return store.get(name);
  }

  function makeDocRef(colName, id) {
    const colMap = ensureCol(colName);
    return {
      id,
      async get() {
        const exists = colMap.has(id);
        return {
          id,
          exists,
          data: () => (exists ? structuredClone(colMap.get(id)) : undefined),
        };
      },
      async set(data, opts = {}) {
        const prev = opts.merge && colMap.has(id) ? colMap.get(id) : {};
        colMap.set(id, { ...prev, ...structuredClone(data) });
      },
      async update(patch) {
        const prev = colMap.get(id) || {};
        const next = { ...prev };
        for (const [k, v] of Object.entries(patch)) {
          if (k.includes('.')) {
            const [parent, child] = k.split('.');
            next[parent] = { ...(next[parent] || {}), [child]: v };
          } else {
            next[k] = v;
          }
        }
        colMap.set(id, next);
      },
    };
  }

  function getNested(obj, fieldPath) {
    return fieldPath.split('.').reduce((acc, part) => (acc && typeof acc === 'object' ? acc[part] : undefined), obj);
  }

  return {
    store,
    collection(colName) {
      const colMap = ensureCol(colName);
      return {
        doc(id) {
          const docId = id || `auto_${autoCounter++}`;
          return makeDocRef(colName, docId);
        },
        async add(data) {
          const docId = `auto_${autoCounter++}`;
          colMap.set(docId, structuredClone(data));
          return { id: docId };
        },
        where(field, op, val) {
          const filters = [{ field, op, val }];
          const q = {
            where(f2, o2, v2) {
              filters.push({ field: f2, op: o2, val: v2 });
              return q;
            },
            limit() {
              return q;
            },
            async get() {
              const docs = [];
              for (const [id, data] of colMap.entries()) {
                const match = filters.every((flt) => getNested(data, flt.field) === flt.val);
                if (match) {
                  docs.push({
                    id,
                    ref: makeDocRef(colName, id),
                    data: () => structuredClone(data),
                  });
                }
              }
              return { empty: docs.length === 0, docs };
            },
          };
          return q;
        },
      };
    },
  };
}

describe('Bigin Webhook Security & Parsing Helpers', () => {
  it('verifies webhook secret across header, bearer, query, and watch token', () => {
    const secret = 'super-secret-bigin-key';

    const reqBearer = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { authorization: `Bearer ${secret}` },
    });
    assert.equal(verifyBiginWebhookSecret(reqBearer, secret), true);

    const reqHeader = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'x-bigin-secret': secret },
    });
    assert.equal(verifyBiginWebhookSecret(reqHeader, secret), true);

    const reqQuery = new Request(`https://atlas.test/api/webhooks/zoho-bigin?secret=${secret}`, {
      method: 'POST',
    });
    assert.equal(verifyBiginWebhookSecret(reqQuery, secret), true);

    const reqWatchBody = new Request('https://atlas.test/api/webhooks/zoho-bigin', { method: 'POST' });
    assert.equal(verifyBiginWebhookSecret(reqWatchBody, secret, { token: secret }), true);

    const reqBad = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'x-bigin-secret': 'wrong-secret' },
    });
    assert.equal(verifyBiginWebhookSecret(reqBad, secret), false);
  });

  it('extracts Contacts vs Pipelines/Deals across Bigin v1, v2, and /actions/watch payloads', () => {
    const v2Pipeline = extractBiginWebhookRecord({
      Pipelines: [{ id: '123', Deal_Name: 'Clinic Supply', Stage: 'Closed Won', Sub_Pipeline: 'B2B' }],
    });
    assert.equal(v2Pipeline.module, 'Pipelines');
    assert.equal(v2Pipeline.record.Deal_Name, 'Clinic Supply');

    const v1Deal = extractBiginWebhookRecord({
      Deals: [{ id: '456', Deal_Name: 'Legacy Deal', Stage: 'Qualification' }],
    });
    assert.equal(v1Deal.module, 'Pipelines');

    const watch = extractBiginWebhookRecord({
      channel_id: 'ch-1',
      resource_uri: 'https://www.zohoapis.me/bigin/v2/Pipelines',
      operation: 'edit',
      ids: ['789'],
    });
    assert.equal(watch.module, 'Pipelines');
    assert.deepEqual(watch.watchIds, ['789']);
    assert.equal(watch.operation, 'edit');

    const contact = extractBiginWebhookRecord({
      Contacts: [{ id: '999', Email: 'dr@clinic.ae', Title: 'Dr.' }],
    });
    assert.equal(contact.module, 'Contacts');
  });

  it('normalizes Pipeline fields and maps stage to Atlas status', () => {
    const norm = normalizeBiginPipelineRecord({
      id: '111222',
      Deal_Name: 'Dubai Aesthetic Order',
      Stage: 'Closed Won',
      Sub_Pipeline: 'Sales Pipeline Standard',
      Amount: '12500',
      Contact_Name: { id: '333', name: 'Dr. Elena' },
      Account_Name: { id: '444', name: 'Mediluxe Clinic' },
    });
    assert.equal(norm.dealId, '111222');
    assert.equal(norm.amount, 12500);
    assert.equal(norm.contactId, '333');
    assert.equal(norm.accountName, 'Mediluxe Clinic');
    assert.equal(mapBiginStageToAtlasStatus(norm.stage), 'won');
    assert.equal(mapBiginStageToAtlasStatus('Proposal/Price Quote'), 'quoted');
  });
});

describe('Firestore <-> Bigin Anti-Loop Guard', () => {
  it('skips outbound Bigin sync when write originated from bigin_webhook within cooldown window', () => {
    const now = Date.now();
    const res = shouldSyncUserToBigin(
      { email: 'dr@clinic.ae', role: 'doctor', name: 'Old' },
      {
        email: 'dr@clinic.ae',
        role: 'doctor',
        name: 'Dr. Updated',
        syncSource: 'bigin_webhook',
        lastBiginWebhookAt: new Date(now - 5000).toISOString(),
      },
      now
    );
    assert.equal(res.shouldSync, false);
    assert.equal(res.reason, 'origin_bigin_webhook');
  });

  it('skips outbound Bigin sync when only non-CRM metadata fields changed', () => {
    const base = {
      email: 'dr@clinic.ae',
      role: 'doctor',
      name: 'Dr. Elena',
      clinicName: 'Mediluxe',
      phone: '+9715000000',
    };
    const res = shouldSyncUserToBigin(base, {
      ...base,
      updatedAt: '2026-12-14T10:00:00Z',
      lastLoginAt: '2026-12-14T10:00:00Z',
    });
    assert.equal(res.shouldSync, false);
    assert.equal(res.reason, 'no_crm_field_changes');
  });

  it('allows outbound Bigin sync when a CRM field genuinely changes outside webhook window', () => {
    const before = { email: 'dr@clinic.ae', role: 'doctor', clinicName: 'Old Clinic' };
    const after = {
      email: 'dr@clinic.ae',
      role: 'doctor',
      clinicName: 'New Clinic',
      syncSource: 'admin_panel',
    };
    const res = shouldSyncUserToBigin(before, after);
    assert.equal(res.shouldSync, true);
    assert.equal(res.reason, 'crm_fields_changed');
  });
});

describe('processBiginWebhook End-to-End Orchestration', () => {
  it('rejects invalid secrets with 401', async () => {
    const adminDb = createMockDb();
    const req = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-bigin-secret': 'bad' },
      body: JSON.stringify({ Contacts: [{ id: '1', Email: 'a@b.com' }] }),
    });
    const res = await processBiginWebhook(req, { adminDb, secret: 'expected-secret' });
    assert.equal(res.status, 401);
  });

  it('syncs Doctor contact with anti-loop marker, cascades prescriptions, and deduplicates replay', async () => {
    const adminDb = createMockDb({
      prescriptions: {
        rx1: { treatingDoctor: { zohoContactId: '5550001', name: 'Old Dr' } },
      },
    });

    const payload = {
      Contacts: [
        {
          id: '5550001',
          Full_Name: 'Elena Vance',
          Title: 'Dr.',
          Email: 'elena@clinic.ae',
          Account_Name: { id: 'acc-1', name: 'Vance Aesthetics' },
          Speciality: 'Regenerative Medicine',
          Description: 'DHA License: DHA-99881',
          Modified_Time: '2026-12-14T08:00:00+04:00',
        },
      ],
    };

    const req1 = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-bigin-secret': 'sec' },
      body: JSON.stringify(payload),
    });

    const res1 = await processBiginWebhook(req1, { adminDb, secret: 'sec' });
    assert.equal(res1.status, 200);
    assert.equal(res1.body.success, true);

    const usersCol = Array.from(adminDb.store.get('users').values());
    assert.equal(usersCol.length, 1);
    assert.equal(usersCol[0].syncSource, 'bigin_webhook');
    assert.equal(usersCol[0].license, 'DHA-99881');
    assert.ok(usersCol[0].lastBiginWebhookAt);

    const rx1 = adminDb.store.get('prescriptions').get('rx1');
    assert.equal(rx1.clinicName, 'Vance Aesthetics');
    assert.equal(rx1.treatingDoctor.license, 'DHA-99881');

    // Replay identical webhook -> must skip idempotently
    const req2 = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-bigin-secret': 'sec' },
      body: JSON.stringify(payload),
    });
    const res2 = await processBiginWebhook(req2, { adminDb, secret: 'sec' });
    assert.equal(res2.status, 200);
    assert.equal(res2.body.status, 'skipped');
  });

  it('routes Wholesaler contacts with syncSource=bigin_webhook', async () => {
    const adminDb = createMockDb();
    let capturedArgs = null;
    const importMock = async (args) => {
      capturedArgs = args;
      return { success: true, wholesaler: { id: 'med-partners', name: args.contact.name } };
    };

    const req = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        Contacts: [
          {
            id: '777001',
            First_Name: 'Carlos',
            Last_Name: 'Ruiz',
            Email: 'carlos@dist.es',
            Mailing_Country: 'Spain',
            Account_Name: 'Dist Iberia SL',
          },
        ],
      }),
    });

    const res = await processBiginWebhook(req, {
      adminDb,
      secret: '',
      importBiginWholesalerAction: importMock,
    });
    assert.equal(res.status, 200);
    assert.equal(capturedArgs.syncSource, 'bigin_webhook');
    assert.equal(capturedArgs.currency, 'EUR');
  });

  it('handles Pipelines/Deals stage transition, updates inquiries & quotations, and notifies admin', async () => {
    const adminDb = createMockDb({
      institutional_inquiries: {
        inq1: { zohoBiginDealId: '900100', topic: 'Wholesale B2B' },
      },
      quotations: {
        q1: { biginDealId: '900100', quotationNumber: 'QT-100' },
      },
    });

    const req = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        Pipelines: [
          {
            id: '900100',
            Deal_Name: 'Iberia Clinic Onboarding',
            Stage: 'Closed Won',
            Sub_Pipeline: 'Sales Pipeline Standard',
            Amount: 18000,
            Contact_Name: { id: '777001', name: 'Carlos Ruiz' },
          },
        ],
      }),
    });

    const res = await processBiginWebhook(req, { adminDb, secret: '' });
    assert.equal(res.status, 200);
    assert.equal(res.body.module, 'Pipelines');
    assert.equal(res.body.atlasStatus, 'won');
    assert.equal(res.body.inquiriesUpdated, 1);
    assert.equal(res.body.quotationsUpdated, 1);

    const dealDoc = adminDb.store.get('crm_deals').get('900100');
    assert.equal(dealDoc.atlasStatus, 'won');
    assert.equal(dealDoc.syncSource, 'bigin_webhook');

    const inq = adminDb.store.get('institutional_inquiries').get('inq1');
    assert.equal(inq.biginStage, 'Closed Won');
    assert.equal(inq.crmStatus, 'won');

    const notifications = Array.from(adminDb.store.get('notifications').values());
    assert.equal(notifications.length, 1);
    assert.equal(notifications[0].type, 'bigin_pipeline_stage');
  });

  it('fetches full record on Notification API (/actions/watch) ID-only payloads and records DLQ on error', async () => {
    const adminDb = createMockDb();
    let fetchedPath = null;
    const mockBiginRequest = async (path) => {
      fetchedPath = path;
      return {
        ok: true,
        status: 200,
        data: {
          data: [{ id: '888222', Deal_Name: 'Watch Deal', Stage: 'Proposal/Price Quote', Amount: 5000 }],
        },
      };
    };

    const reqWatch = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        resource_uri: 'https://www.zohoapis.me/bigin/v2/Pipelines',
        operation: 'edit',
        ids: ['888222'],
      }),
    });

    const resWatch = await processBiginWebhook(reqWatch, {
      adminDb,
      secret: '',
      biginRequest: mockBiginRequest,
    });
    assert.equal(fetchedPath, '/Pipelines/888222');
    assert.equal(resWatch.status, 200);
    assert.equal(resWatch.body.atlasStatus, 'quoted');

    // Verify DLQ insertion on unexpected error
    const failingReq = new Request('https://atlas.test/api/webhooks/zoho-bigin', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ Contacts: [{ id: 'fail-1', Email: 'fail@test.com' }] }),
    });
    const resFail = await processBiginWebhook(failingReq, {
      adminDb,
      secret: '',
      importBiginWholesalerAction: async () => {
        throw new Error('Simulated Firestore write outage');
      },
    });
    assert.equal(resFail.status, 500);
    const dlqItems = Array.from(adminDb.store.get('integrations_dlq').values());
    assert.equal(dlqItems.length, 1);
    assert.equal(dlqItems[0].source, 'zoho-bigin');
    assert.match(dlqItems[0].error, /Simulated Firestore write outage/);

    // Sanity check deterministic event keys
    const k1 = buildBiginEventKey({ module: 'Contacts', record: { id: '1', Email: 'a@b.com' } });
    const k2 = buildBiginEventKey({ module: 'Contacts', record: { id: '1', Email: 'a@b.com' } });
    assert.equal(k1, k2);
  });
});
