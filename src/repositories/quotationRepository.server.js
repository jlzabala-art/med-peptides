/**
 * src/repositories/quotationRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-only data-access layer for B2B quotations, agency RFQs, supplier RFQs,
 * approvals, and PO conversion (uses `adminDb`, never re-exported from index.js).
 *
 * Centralizes confidentiality guarantees:
 *   - Client-facing records NEVER include `internalAudit`, `discountPct`, or `commissionPct`.
 *   - Supplier-facing RFQs NEVER include client name, selling price, or agency margin.
 */
import { adminDb } from '../lib/firebaseAdmin.js';
import {
  computeInboundMessageIdHash,
  computeSemanticFingerprint,
  computeItemOverlapScore,
  classifyInboundDecision,
  normalizeEntityKey,
} from '../lib/quotes/inboundQuoteDedupe.js';

/**
 * Finds the matching `agency_rfqs` document reference for a quotation ID without hardcoded maps.
 */
export async function findLinkedAgencyRfqRef(db, quoteId) {
  if (!db || !quoteId) return null;
  const byQuoteNum = await db
    .collection('agency_rfqs')
    .where('quotationNumber', '==', quoteId)
    .limit(1)
    .get();
  if (!byQuoteNum.empty) return byQuoteNum.docs[0].ref;

  const byQuoteId = await db
    .collection('agency_rfqs')
    .where('quoteId', '==', quoteId)
    .limit(1)
    .get();
  if (!byQuoteId.empty) return byQuoteId.docs[0].ref;

  const directSnap = await db.collection('agency_rfqs').doc(quoteId).get();
  return directSnap.exists ? directSnap.ref : null;
}

/**
 * Reads published client-facing quotations from Firestore (bounded, sanitized — strips `internalAudit`).
 */
export async function listPublishedClientQuotationsServer(clientSlug, { maxLimit = 50, db = adminDb } = {}) {
  if (!db || !clientSlug) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 100);
  try {
    const snap = await db
      .collection('quotations')
      .where('clientSlug', '==', String(clientSlug))
      .limit(safeLimit)
      .get();

    return snap.docs
      .map((d) => {
        const data = d.data() || {};
        // Strip internal audit block unconditionally before returning to RSC/UI
        const { internalAudit: _omit, ...publicFields } = data;
        return {
          id: d.id,
          ...publicFields,
          recordId: publicFields.quotationNumber || d.id,
        };
      })
      .sort((a, b) => String(b.publishedAt || b.date || '').localeCompare(String(a.publishedAt || a.date || '')));
  } catch {
    return [];
  }
}

/**
 * Reads a single client-facing quotation from Firestore by ID (sanitized — strips `internalAudit`).
 */
export async function getPublishedClientQuotationByIdServer(quoteId, { db = adminDb } = {}) {
  if (!db || !quoteId) return null;
  try {
    const snap = await db.collection('quotations').doc(String(quoteId)).get();
    if (!snap.exists) return null;
    const { internalAudit: _omit, ...publicFields } = snap.data() || {};
    return { id: snap.id, ...publicFields };
  } catch {
    return null;
  }
}

/**
 * Unified server resolver for public/B2B quotation records (shared by RSC pages and QA Pack API).
 * Combines sanitized Firestore data with optional static fallback records, never exposing `internalAudit`.
 */
export async function resolveQuoteRecordServer(quoteId, { fallbackRecord = null, sampleRecord = null, db = adminDb } = {}) {
  if (!quoteId) return null;
  if (sampleRecord && String(quoteId) === String(sampleRecord.recordId)) {
    return sampleRecord;
  }
  const fsQuote = await getPublishedClientQuotationByIdServer(quoteId, { db });
  if (!fsQuote) return fallbackRecord;
  if (fallbackRecord) {
    return {
      ...fallbackRecord,
      status: fsQuote.status || fallbackRecord.status,
      grandTotalUSD: fsQuote.grandTotalUSD ?? fallbackRecord.grandTotalUSD,
      items: Array.isArray(fsQuote.items) && fsQuote.items.length > 0 ? fsQuote.items : fallbackRecord.items,
      updatedAt: fsQuote.updatedAt || fallbackRecord.updatedAt || '',
    };
  }
  return {
    recordId: fsQuote.quotationNumber || fsQuote.id || String(quoteId),
    recordType: 'active_quote',
    typeLabel: 'Active Quote',
    status: fsQuote.status || 'published',
    date: String(fsQuote.publishedAt || fsQuote.updatedAt || '').slice(0, 10),
    updatedAt: fsQuote.updatedAt || '',
    supplierName: fsQuote.supplierName || 'Lotusland Limited',
    totalQuantityGrams: Number(fsQuote.totalQuantityGrams || 0),
    grandTotalUSD: Number(fsQuote.grandTotalUSD || 0),
    client: {
      companyName: 'Magenta Pharma Medicine Trading LLC',
      contactName: 'Lynn Iglesia',
      contactEmail: 'liglesia@magenta-investments.com',
      paymentTerms: '100% upon PO issuance (payment against Purchase Order)',
    },
    items: Array.isArray(fsQuote.items) ? fsQuote.items : [],
  };
}

/**
 * Fetches server-side quotation KPI counts and recent pipeline snapshot (bounded to 100 docs).
 */
export async function getQuotationsKpiSnapshotServer({ db = adminDb } = {}) {
  if (!db) return null;
  const quotesRef = db.collection('quotations');
  const [totalSnap, pendingSnap, approvedSnap, convertedSnap, recentQuotesSnap] = await Promise.all([
    quotesRef.count().get().catch(() => ({ data: () => ({ count: 0 }) })),
    quotesRef.where('status', 'in', ['pending', 'Pending', 'sent', 'Sent', 'draft', 'Draft']).count().get().catch(() => ({ data: () => ({ count: 0 }) })),
    quotesRef.where('status', 'in', ['approved', 'Approved', 'accepted', 'Accepted']).count().get().catch(() => ({ data: () => ({ count: 0 }) })),
    quotesRef.where('status', 'in', ['converted', 'Converted']).count().get().catch(() => ({ data: () => ({ count: 0 }) })),
    quotesRef.orderBy('createdAt', 'desc').limit(100).get().catch(() => ({ docs: [] })),
  ]);
  return {
    totalCount: totalSnap.data().count || recentQuotesSnap.docs.length,
    pendingCount: pendingSnap.data().count || 0,
    approvedCount: approvedSnap.data().count || 0,
    convertedCount: convertedSnap.data().count || 0,
    recentDocs: recentQuotesSnap.docs,
  };
}

/**
 * Fetches a single quotation document + optional linked patient document for Admin detail bundles.
 */
export async function getQuotationDetailsBundleServer(quotationId, { db = adminDb } = {}) {
  if (!db || !quotationId) return null;
  const docSnap = await db.collection('quotations').doc(String(quotationId)).get();
  if (!docSnap.exists) return null;
  const patientId = docSnap.data()?.patientId || null;
  const patientSnap = patientId
    ? await db.collection('patients').doc(String(patientId)).get()
    : null;
  return {
    quoteSnap: docSnap,
    patientSnap: patientSnap && patientSnap.exists ? patientSnap : null,
  };
}

/**
 * Gets approval record for a quotation ID.
 */
export async function getQuoteApprovalServer(quoteId, { db = adminDb } = {}) {
  if (!db || !quoteId) return null;
  const snap = await db.collection('quotation_approvals').doc(String(quoteId)).get();
  if (!snap.exists) return null;
  const d = snap.data() || {};
  const resolvedStatus = d.status || (d.approvedAt ? 'approved' : d.lastSentAt ? 'sent' : 'active');
  return {
    quoteId: d.quoteId || String(quoteId),
    approvedByName: d.approvedByName || '',
    approvedByEmail: d.approvedByEmail || '',
    approvedAt: d.approvedAt || '',
    poNumber: d.poNumber || '',
    poId: d.poId || '',
    status: resolvedStatus,
    deliveryStatus: d.deliveryStatus || (d.approvedAt ? 'approved' : d.lastSentAt ? 'sent' : 'draft'),
    lastSentAt: d.lastSentAt || '',
    lastSentChannel: d.lastSentChannel || '',
    lastSentTo: d.lastSentTo || '',
    sentHistory: Array.isArray(d.sentHistory) ? d.sentHistory : [],
  };
}

/**
 * Lists all approval & delivery-tracking records for a client slug in a single bounded query (zero N+1).
 */
export async function listQuoteApprovalsByClientServer(clientSlug = 'magenta', { maxLimit = 50, db = adminDb } = {}) {
  if (!db || !clientSlug) return {};
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 100);
  try {
    const snap = await db
      .collection('quotation_approvals')
      .where('clientSlug', '==', String(clientSlug))
      .limit(safeLimit)
      .get();
    const map = {};
    snap.docs.forEach((docSnap) => {
      const d = docSnap.data() || {};
      const key = d.quoteId || docSnap.id;
      const resolvedStatus = d.status || (d.approvedAt ? 'approved' : d.lastSentAt ? 'sent' : 'active');
      map[key] = {
        quoteId: key,
        status: resolvedStatus,
        deliveryStatus: d.deliveryStatus || (d.approvedAt ? 'approved' : d.lastSentAt ? 'sent' : 'draft'),
        lastSentAt: d.lastSentAt || '',
        lastSentChannel: d.lastSentChannel || '',
        lastSentTo: d.lastSentTo || '',
        approvedAt: d.approvedAt || '',
        approvedByName: d.approvedByName || '',
      };
    });
    return map;
  } catch {
    return {};
  }
}

/**
 * Records that a quotation proposal was sent via Email or WhatsApp without overwriting an approved status.
 */
export async function markQuoteSentServer(payload, { db = adminDb, actor = 'admin' } = {}) {
  const { quoteId, clientSlug = 'magenta', channel, recipientSummary = '' } = payload;
  const approvalRef = db.collection('quotation_approvals').doc(String(quoteId));
  const existing = await approvalRef.get();
  const prev = existing.exists ? existing.data() || {} : {};
  const isAlreadyApproved = prev.status === 'approved' || Boolean(prev.approvedAt);
  const now = new Date().toISOString();
  const prevHistory = Array.isArray(prev.sentHistory) ? prev.sentHistory : [];
  const entry = {
    channel,
    sentAt: now,
    sentTo: String(recipientSummary || '').slice(0, 180),
    sentBy: String(actor || 'admin').slice(0, 120),
  };
  const nextHistory = [...prevHistory.slice(-19), entry];
  const nextDeliveryStatus = isAlreadyApproved ? 'approved' : 'sent';
  const nextStatus = isAlreadyApproved ? 'approved' : 'sent';

  await approvalRef.set(
    {
      id: String(quoteId),
      quoteId: String(quoteId),
      clientSlug,
      status: nextStatus,
      deliveryStatus: nextDeliveryStatus,
      lastSentAt: now,
      lastSentChannel: channel,
      lastSentTo: entry.sentTo,
      sentHistory: nextHistory,
      updatedAt: now,
    },
    { merge: true }
  );

  // Best-effort sync to linked agency_rfqs doc
  try {
    const rfqRef = await findLinkedAgencyRfqRef(db, quoteId);
    if (rfqRef) {
      await rfqRef.set(
        {
          deliveryStatus: nextDeliveryStatus,
          lastSentAt: now,
          lastSentChannel: channel,
          updatedAt: now,
        },
        { merge: true }
      );
    }
  } catch {
    // non-fatal sync
  }

  return getQuoteApprovalServer(quoteId, { db });
}

/**
 * Idempotently approves a quotation and syncs the linked `agency_rfqs` status.
 */
export async function approveQuoteServer(payload, { db = adminDb } = {}) {
  const { quoteId, clientSlug = 'magenta', approvedByName, approvedByEmail, poNumber = '', notes = '', grandTotalUSD } = payload;
  const approvalRef = db.collection('quotation_approvals').doc(quoteId);
  const existing = await approvalRef.get();

  if (existing.exists && (existing.data()?.status === 'approved' || Boolean(existing.data()?.approvedAt))) {
    const d = existing.data() || {};
    return {
      alreadyApproved: true,
      approval: {
        quoteId: d.quoteId,
        approvedByName: d.approvedByName,
        approvedByEmail: d.approvedByEmail,
        approvedAt: d.approvedAt,
        poNumber: d.poNumber || '',
        status: 'approved',
        deliveryStatus: 'approved',
        lastSentAt: d.lastSentAt || '',
        lastSentChannel: d.lastSentChannel || '',
        lastSentTo: d.lastSentTo || '',
        sentHistory: Array.isArray(d.sentHistory) ? d.sentHistory : [],
      },
    };
  }

  const now = new Date().toISOString();
  await approvalRef.set(
    {
      id: quoteId,
      quoteId,
      clientSlug,
      status: 'approved',
      deliveryStatus: 'approved',
      approvedByName,
      approvedByEmail,
      poNumber,
      notes,
      grandTotalUSD: typeof grandTotalUSD === 'number' ? grandTotalUSD : null,
      approvedAt: now,
      updatedAt: now,
    },
    { merge: true }
  );

  const linkedRfqRef = await findLinkedAgencyRfqRef(db, quoteId);
  if (linkedRfqRef) {
    await linkedRfqRef.set(
      {
        status: 'approved',
        approvedAt: now,
        approvedByName,
        approvedByEmail,
        poNumber: poNumber || null,
        approvalNotes: notes || null,
        updatedAt: now,
      },
      { merge: true }
    );
  }

  return {
    alreadyApproved: false,
    approval: { quoteId, approvedByName, approvedByEmail, approvedAt: now, poNumber, status: 'approved' },
  };
}

/**
 * Step 1: Creates a confidential supplier RFQ (`supplier_quotations/{sqId}`) with zero client/price/margin data.
 */
export async function createSupplierRfqServer(payload, { db = adminDb } = {}) {
  const { sourceQuoteId, supplierId, supplierName, supplierSlug, notes = '', items = [] } = payload;
  const now = new Date().toISOString();
  const dateStamp = now.slice(0, 10).replace(/-/g, '');
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const sqId = `SQ-${supplierSlug.toUpperCase()}-${dateStamp}-${suffix}`;

  const totalQuantityGrams = Number(
    items.reduce((acc, it) => acc + Number(it.quantityGrams || 0), 0).toFixed(2)
  );

  const cleanItems = items.map((it, idx) => ({
    lineNumber: idx + 1,
    name: it.name,
    quantityGrams: it.quantityGrams,
    units: 'g',
    casNumber: it.casNumber || null,
    unitPriceUsd: null,
    totalUsd: null,
  }));

  await db.collection('supplier_quotations').doc(sqId).set({
    id: sqId,
    quotationNumber: sqId,
    title: `${supplierName} RFQ (${dateStamp})`,
    sourceQuoteId,
    supplierId,
    supplierName,
    supplierSlug,
    currency: 'USD',
    status: 'awaiting',
    totalQuantityGrams,
    items: cleanItems,
    notes,
    createdAt: now,
    updatedAt: now,
  });

  return {
    sqId,
    supplierPortalUrl: `/b2b/supplier/${encodeURIComponent(supplierSlug)}?rfq=${encodeURIComponent(sqId)}`,
    status: 'awaiting',
    totalQuantityGrams,
    itemCount: cleanItems.length,
  };
}

/**
 * Step 2: Publishes a client-facing quote from a priced supplier RFQ with isolated `internalAudit`.
 */
export async function publishClientQuoteFromSupplierServer(payload, { db = adminDb } = {}) {
  const { sqId, sourceQuoteId, clientSlug = 'magenta', discountPct = 25, commissionPct = 6, notes = '' } = payload;
  const sqRef = db.collection('supplier_quotations').doc(sqId);
  const sqSnap = await sqRef.get();
  if (!sqSnap.exists) {
    return { error: `Supplier quotation "${sqId}" not found`, status: 404 };
  }

  const sq = sqSnap.data() || {};
  const rawItems = Array.isArray(sq.items) ? sq.items : [];
  if (rawItems.length === 0) {
    return { error: 'Supplier quotation has no line items', status: 400 };
  }

  const hasPrices = rawItems.some((it) => Number(it.unitPriceUsd || it.pricePerGram || 0) > 0);
  if (!hasPrices) {
    return { error: 'Supplier quotation has no unit prices yet. Enter supplier prices before publishing.', status: 400 };
  }

  const discountFactor = 1 - discountPct / 100;
  const commissionFactor = 1 + commissionPct / 100;
  let listTotalUSD = 0;
  let supplierNetTotalUSD = 0;
  let grandTotalUSD = 0;
  let totalQuantityGrams = 0;

  const publicItems = rawItems.map((it, idx) => {
    const qty = Number(it.quantityGrams || it.quantity || 0);
    const listUnit = Number(it.unitPriceUsd || it.pricePerGram || 0);
    const netUnit = Number((listUnit * discountFactor).toFixed(4));
    const clientUnit = Number((netUnit * commissionFactor).toFixed(4));
    const lineTotal = Number((clientUnit * qty).toFixed(2));
    listTotalUSD += listUnit * qty;
    supplierNetTotalUSD += netUnit * qty;
    grandTotalUSD += lineTotal;
    totalQuantityGrams += qty;
    return {
      itemNumber: idx + 1,
      apiName: it.name || it.apiName || `Item ${idx + 1}`,
      casNumber: it.casNumber || 'Available on CoA',
      quantityGrams: qty,
      unitPriceUSD: clientUnit,
      lineTotalUSD: lineTotal,
    };
  });

  listTotalUSD = Number(listTotalUSD.toFixed(2));
  supplierNetTotalUSD = Number(supplierNetTotalUSD.toFixed(2));
  grandTotalUSD = Number(grandTotalUSD.toFixed(2));
  totalQuantityGrams = Number(totalQuantityGrams.toFixed(2));
  const commissionTotalUSD = Number((grandTotalUSD - supplierNetTotalUSD).toFixed(2));

  const now = new Date().toISOString();
  const dateStamp = now.slice(0, 10).replace(/-/g, '');
  const clientQuoteId = `QT-${clientSlug.slice(0, 3).toUpperCase()}-${dateStamp}`;

  await db
    .collection('quotations')
    .doc(clientQuoteId)
    .set(
      {
        id: clientQuoteId,
        quotationNumber: clientQuoteId,
        sourceQuoteId,
        supplierQuotationId: sqId,
        clientSlug,
        supplierName: sq.supplierName || 'Lotusland Limited',
        currency: sq.currency || 'USD',
        status: 'published',
        totalQuantityGrams,
        grandTotalUSD,
        items: publicItems,
        notes,
        internalAudit: { listTotalUSD, discountPct, supplierNetTotalUSD, commissionPct, commissionTotalUSD, computedAt: now },
        publishedAt: now,
        updatedAt: now,
      },
      { merge: true }
    );

  await sqRef.set({ status: 'published', publishedQuoteId: clientQuoteId, updatedAt: now }, { merge: true });

  return { clientQuoteId, sqId, status: 'published', totalQuantityGrams, grandTotalUSD, itemCount: publicItems.length };
}

/**
 * Step 3: Converts an approved client quotation into a supplier Purchase Order.
 */
export async function convertApprovedQuoteToPoServer(payload, { db = adminDb } = {}) {
  const { quoteId, sqId = '', supplierId = 'OLlBbQjgrj6tY7GmM2Jo', supplierName = 'Lotusland Limited', notes = '', expectedDeliveryDate = '', items } = payload;

  const approvalRef = db.collection('quotation_approvals').doc(quoteId);
  const approvalSnap = await approvalRef.get();
  if (!approvalSnap.exists || approvalSnap.data()?.status !== 'approved') {
    return { error: `Quotation "${quoteId}" has not been approved yet.`, status: 400 };
  }

  const approval = approvalSnap.data() || {};
  if (approval.poId) {
    return { alreadyConverted: true, poId: approval.poId, poNumber: approval.poNumber || approval.poId, status: 'open' };
  }

  let lineItems = Array.isArray(items) && items.length > 0 ? items : [];
  if (sqId && lineItems.length === 0) {
    const sqSnap = await db.collection('supplier_quotations').doc(sqId).get();
    if (sqSnap.exists) {
      lineItems = (sqSnap.data()?.items || []).map((it) => ({
        name: it.name || it.apiName || 'API Item',
        quantityGrams: Number(it.quantityGrams || it.quantity || 0),
        unitPriceUsd: Number(it.unitPriceUsd || it.pricePerGram || 0),
      }));
    }
  }

  const now = new Date().toISOString();
  const dateStamp = now.slice(0, 10).replace(/-/g, '');
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  const poNumber = `PO-${dateStamp}-${suffix}`;
  const totalAmount = Number(
    lineItems.reduce((acc, it) => acc + Number(it.quantityGrams || 0) * Number(it.unitPriceUsd || 0), 0).toFixed(2)
  );

  await db.collection('purchaseOrders').doc(poNumber).set({
    id: poNumber,
    poNumber,
    status: 'open',
    supplierId,
    supplierName,
    sourceQuoteId: quoteId,
    supplierQuotationId: sqId || null,
    clientPoReference: approval.poNumber || null,
    currency: 'USD',
    items: lineItems.map((it, idx) => ({
      lineNumber: idx + 1,
      productName: it.name,
      quantity: it.quantityGrams,
      unit: 'g',
      unitPrice: Number(it.unitPriceUsd || 0),
    })),
    totalAmount,
    expectedDeliveryDate: expectedDeliveryDate || null,
    notes,
    createdAt: now,
    updatedAt: now,
  });

  await approvalRef.set(
    { poId: poNumber, poNumber: approval.poNumber || poNumber, supplierPoNumber: poNumber, poCreatedAt: now, updatedAt: now },
    { merge: true }
  );

  return { alreadyConverted: false, poId: poNumber, poNumber, status: 'open', totalAmount, itemCount: lineItems.length };
}

/**
 * Ingests a parsed inbound quote/RFQ email using 4-layer deduplication:
 *   Layer 1: `inbound_email_events/{messageHash}` (idempotency)
 *   Layer 2: Explicit reference (`QT-`/`SQ-`/`RFQ-`) match
 *   Layer 3: Semantic `fingerprintHash` (14-day window)
 *   Layer 4: Partial item overlap (>= 70%) or low confidence -> `inbound_quote_inbox` (`needs_review`)
 */
export async function ingestInboundQuoteEmailServer(parsed, { rawMeta = {}, db = adminDb } = {}) {
  const {
    direction = 'unknown',
    entityName = '',
    externalRef = '',
    items = [],
    currency = 'USD',
    notes = '',
    confidence = 0.8,
  } = parsed || {};

  const now = new Date().toISOString();
  const messageHash = computeInboundMessageIdHash(
    rawMeta.messageId,
    `${rawMeta.from || ''}|${rawMeta.subject || ''}|${(rawMeta.text || '').slice(0, 500)}`
  );

  // Layer 1: exact Message-ID / payload hash
  const eventRef = db.collection('inbound_email_events').doc(messageHash);
  const existingEvent = await eventRef.get();
  const messageExists = existingEvent.exists;

  const hasIncomingPrices = (Array.isArray(items) ? items : []).some((it) => Number(it?.unitPriceUsd || 0) > 0);
  const entityKey = normalizeEntityKey(entityName || rawMeta.from || '');
  const fingerprintHash = computeSemanticFingerprint({ direction, entityKey, items });

  const targetCol = direction === 'supplier_quote' ? 'supplier_quotations' : 'agency_rfqs';
  let threadMatch = null;
  let fingerprintMatch = null;
  let overlapMatch = null;

  if (!messageExists) {
    // Layer 2: explicit reference lookup
    if (externalRef) {
      const refSnap = await db.collection(targetCol).doc(externalRef).get();
      if (refSnap.exists) {
        threadMatch = { id: refSnap.id, ...(refSnap.data() || {}) };
      }
    }

    // Layer 3 & 4: bounded recent scan (last 40 docs) for fingerprint & partial overlap
    if (!threadMatch) {
      const recentSnap = await db.collection(targetCol).limit(40).get();
      const cutoffMs = Date.now() - 14 * 24 * 60 * 60 * 1000;
      let bestScore = 0;
      let bestDoc = null;

      for (const docSnap of recentSnap.docs) {
        const d = docSnap.data() || {};
        if (d.fingerprintHash && d.fingerprintHash === fingerprintHash) {
          const createdMs = Date.parse(d.createdAt || d.updatedAt || '') || Date.now();
          if (createdMs >= cutoffMs) {
            fingerprintMatch = { id: docSnap.id, ...d };
            break;
          }
        }
        const score = computeItemOverlapScore(items, d.items || []);
        if (score > bestScore) {
          bestScore = score;
          bestDoc = { id: docSnap.id, score };
        }
      }
      if (!fingerprintMatch && bestDoc && bestDoc.score >= 0.7) {
        overlapMatch = bestDoc;
      }
    }
  }

  const decision = classifyInboundDecision({
    messageExists,
    threadMatch,
    fingerprintMatch,
    hasIncomingPrices,
    overlapMatch,
    confidence,
    direction,
  });

  let createdOrUpdatedId = decision.matchedId || null;

  if (decision.action === 'create_new') {
    const dateStamp = now.slice(0, 10).replace(/-/g, '');
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const totalQuantityGrams = Number(
      items.reduce((acc, it) => acc + Number(it?.quantityGrams || 0), 0).toFixed(2)
    );

    if (direction === 'supplier_quote') {
      const sqId = `SQ-MAIL-${dateStamp}-${suffix}`;
      const pricedItems = items.map((it, idx) => {
        const qty = Number(it?.quantityGrams || 0);
        const unit = Number(it?.unitPriceUsd || 0);
        return {
          lineNumber: idx + 1,
          name: it.rawName || it.name || `Item ${idx + 1}`,
          quantityGrams: qty,
          units: 'g',
          unitPriceUsd: unit > 0 ? unit : null,
          totalUsd: unit > 0 ? Number((unit * qty).toFixed(2)) : null,
        };
      });
      const grandTotalUsd = Number(pricedItems.reduce((acc, it) => acc + Number(it.totalUsd || 0), 0).toFixed(2));
      await db.collection('supplier_quotations').doc(sqId).set({
        id: sqId,
        quotationNumber: sqId,
        title: `${entityName || 'Supplier'} Quote (${dateStamp})`,
        supplierName: entityName || 'Unknown Supplier',
        currency,
        status: hasIncomingPrices ? 'quoted' : 'awaiting',
        totalQuantityGrams,
        grandTotalUsd,
        items: pricedItems,
        notes,
        fingerprintHash,
        source: 'inbound_email',
        createdAt: now,
        updatedAt: now,
      });
      createdOrUpdatedId = sqId;
    } else {
      const rfqId = `rfq-mail-${dateStamp}-${suffix.toLowerCase()}`;
      await db.collection('agency_rfqs').doc(rfqId).set({
        id: rfqId,
        clientName: entityName || rawMeta.from || 'Unknown Client',
        status: 'pending',
        currency,
        totalQuantityGrams,
        items: items.map((it, idx) => ({
          lineNumber: idx + 1,
          name: it.rawName || it.name || `Item ${idx + 1}`,
          quantityGrams: Number(it?.quantityGrams || 0),
        })),
        notes,
        fingerprintHash,
        source: 'inbound_email',
        createdAt: now,
        updatedAt: now,
      });
      createdOrUpdatedId = rfqId;
    }
  } else if (decision.action === 'merge_quoted' && decision.matchedId) {
    const sqRef = db.collection('supplier_quotations').doc(decision.matchedId);
    const sqSnap = await sqRef.get();
    if (sqSnap.exists) {
      const existingItems = sqSnap.data()?.items || [];
      const mergedItems = existingItems.map((ex, idx) => {
        const match = items.find((inc) =>
          computeItemOverlapScore([inc], [ex]) >= 1
        );
        const unit = match ? Number(match.unitPriceUsd || 0) : Number(ex.unitPriceUsd || 0);
        const qty = Number(ex.quantityGrams || 0);
        return {
          ...ex,
          lineNumber: ex.lineNumber || idx + 1,
          unitPriceUsd: unit > 0 ? unit : null,
          totalUsd: unit > 0 ? Number((unit * qty).toFixed(2)) : null,
        };
      });
      const grandTotalUsd = Number(mergedItems.reduce((acc, it) => acc + Number(it.totalUsd || 0), 0).toFixed(2));
      await sqRef.set(
        { items: mergedItems, grandTotalUsd, status: 'quoted', fingerprintHash, updatedAt: now },
        { merge: true }
      );
    }
  }

  // Record idempotency event & inbox entry
  if (!messageExists) {
    await eventRef.set({ id: messageHash, action: decision.action, matchedId: createdOrUpdatedId, createdAt: now });
  }

  const inboxStatus =
    decision.action === 'create_new'
      ? 'created'
      : decision.action === 'merge_quoted'
        ? 'merged_quoted'
        : decision.action === 'skip_duplicate' || decision.action === 'attach_thread'
          ? 'skipped_duplicate'
          : 'needs_review';

  const inboxRef = await db.collection('inbound_quote_inbox').add({
    messageHash,
    direction,
    entityName: entityName || rawMeta.from || 'Unknown',
    senderEmail: rawMeta.from || '',
    subject: rawMeta.subject || '',
    externalRef: externalRef || null,
    fingerprintHash,
    action: decision.action,
    status: inboxStatus,
    reason: decision.reason,
    linkedRecordId: createdOrUpdatedId,
    confidence: Number(confidence || 0),
    itemCount: Array.isArray(items) ? items.length : 0,
    items: Array.isArray(items) ? items : [],
    currency,
    notes,
    createdAt: now,
    updatedAt: now,
  });

  return {
    inboxId: inboxRef.id,
    action: decision.action,
    status: inboxStatus,
    reason: decision.reason,
    linkedRecordId: createdOrUpdatedId,
    direction,
    itemCount: Array.isArray(items) ? items.length : 0,
  };
}

export async function listInboundQuoteInboxServer({ maxLimit = 50, db = adminDb } = {}) {
  if (!db) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 100);
  const snap = await db.collection('inbound_quote_inbox').limit(safeLimit).get();
  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() || {}) }))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
}

export async function resolveInboundQuoteInboxItemServer(inboxId, action, targetId = '', { db = adminDb } = {}) {
  const ref = db.collection('inbound_quote_inbox').doc(String(inboxId));
  const snap = await ref.get();
  if (!snap.exists) return { error: 'Inbox item not found', status: 404 };
  const item = snap.data() || {};
  const now = new Date().toISOString();

  if (action === 'dismiss') {
    await ref.set({ status: 'dismissed', updatedAt: now }, { merge: true });
    return { id: inboxId, status: 'dismissed' };
  }

  if (action === 'link_existing') {
    await ref.set({ status: 'linked', linkedRecordId: targetId || item.linkedRecordId || null, updatedAt: now }, { merge: true });
    return { id: inboxId, status: 'linked', linkedRecordId: targetId || item.linkedRecordId || null };
  }

  if (action === 'create_new') {
    const res = await ingestInboundQuoteEmailServer(
      {
        direction: item.direction === 'supplier_quote' ? 'supplier_quote' : 'client_rfq',
        entityName: item.entityName,
        items: item.items || [],
        currency: item.currency || 'USD',
        notes: item.notes || '',
        confidence: 1,
      },
      { rawMeta: { messageId: `force-${inboxId}-${Date.now()}`, from: item.senderEmail, subject: item.subject }, db }
    );
    await ref.set({ status: 'created', linkedRecordId: res.linkedRecordId, updatedAt: now }, { merge: true });
    return { id: inboxId, status: 'created', linkedRecordId: res.linkedRecordId };
  }

  return { error: 'Unsupported action', status: 400 };
}
