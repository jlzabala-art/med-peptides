import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';
import { validateQuotationWrite } from './quotationWriteGuard';
import { getCache, setCache, invalidateCache } from '../lib/cache';
import {
  quotationConverter,
  supplierQuotationConverter,
  quotationApprovalConverter,
} from './converters';
import logger from '../utils/logger';

const COLLECTION = 'quotations';

export async function getQuotationById(quotationId) {
  if (!quotationId) return null;
  const cacheKey = `${COLLECTION}/${quotationId}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  const snap = await getDoc(doc(db, COLLECTION, quotationId));
  if (!snap.exists()) return null;

  const data = { id: snap.id, ...snap.data() };
  setCache(cacheKey, data);
  return data;
}

export function invalidateQuotationCache(quotationId = null) {
  if (!quotationId) {
    invalidateCache(`${COLLECTION}/`);
    invalidateCache('supplier_quotations_');
    return;
  }
  invalidateCache(`${COLLECTION}/${quotationId}`);
  invalidateCache(`supplier_quotations_${quotationId}`);
}

export async function createQuotation(data) {
  const cleanData = validateQuotationWrite(data, false);
  const ref = await addDoc(collection(db, COLLECTION), cleanData);
  return ref.id;
}

export async function updateQuotation(quotationId, updates) {
  const cleanData = validateQuotationWrite(updates, true);
  await updateDoc(doc(db, COLLECTION, quotationId), cleanData);
  invalidateQuotationCache(quotationId);
}

export async function deleteQuotation(quotationId) {
  await deleteDoc(doc(db, COLLECTION, quotationId));
  invalidateQuotationCache(quotationId);
}

export async function getQuotationsPage({ filters = {}, pageSize = 50, lastDoc = null } = {}) {
  const constraints = [orderBy('createdAt', 'desc'), limit(pageSize)];
  
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      constraints.unshift(where(k, '==', v));
    }
  });

  if (lastDoc) constraints.push(startAfter(lastDoc));

  const q = query(collection(db, COLLECTION), ...constraints);
  const snap = await getDocs(q);

  const quotations = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const nextLastDoc = snap.docs[snap.docs.length - 1] ?? null;

  return { data: quotations, lastDoc: nextLastDoc, hasMore: snap.docs.length === pageSize };
}

// ── Quotations Hub (Realtime Subscription with limits) ─────────────────────────

export const subscribeToAllQuotationsAndRfqs = (onData, maxLimit = 100) => {
  const qQuotes = query(collection(db, 'quotations'), orderBy('createdAt', 'desc'), limit(maxLimit));
  const qRfqs = query(collection(db, 'rfqs'), orderBy('createdAt', 'desc'), limit(maxLimit));

  let quotesData = [];
  let rfqsData = [];

  const processData = () => {
    const merged = [...quotesData, ...rfqsData].sort((a, b) => {
      const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
      const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
      return timeB - timeA;
    });
    onData(merged);
  };

  const unsubQuotes = onSnapshot(qQuotes, (snapshot) => {
    quotesData = snapshot.docs.map(d => ({ id: d.id, type: 'quotation', ...d.data() }));
    processData();
  }, (err) => {
    logger.error('[quotationRepository] Error fetching quotations', { error: err.message });
  });

  const unsubRfqs = onSnapshot(qRfqs, (snapshot) => {
    rfqsData = snapshot.docs.map(d => ({ id: d.id, type: 'rfq', ...d.data() }));
    processData();
  }, (err) => {
    logger.error('[quotationRepository] Error fetching RFQs', { error: err.message });
  });

  return () => {
    unsubQuotes();
    unsubRfqs();
  };
};

export const fetchAgencyRFQById = async (id) => {
  try {
    const docRef = doc(db, 'agency_rfqs', id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    logger.error('[quotationRepository] fetchAgencyRFQById failed', { id, error: err.message });
    throw err;
  }
};

export const updateAgencyRFQStatus = async (id, status) => {
  try {
    await updateDoc(doc(db, 'agency_rfqs', id), { status, updatedAt: serverTimestamp() });
    logger.info('[quotationRepository] Agency RFQ status updated', { id, status });
  } catch (err) {
    logger.error('[quotationRepository] updateAgencyRFQStatus failed', { id, error: err.message });
    throw err;
  }
};

export const fetchPurchaseRFQById = async (id) => {
  try {
    const docRef = doc(db, 'purchase_rfqs', id);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    logger.error('[quotationRepository] fetchPurchaseRFQById failed', { id, error: err.message });
    throw err;
  }
};

export const updatePurchaseRFQ = async (id, updates) => {
  try {
    await updateDoc(doc(db, 'purchase_rfqs', id), { ...updates, updatedAt: serverTimestamp() });
    logger.info('[quotationRepository] Purchase RFQ updated', { id });
  } catch (err) {
    logger.error('[quotationRepository] updatePurchaseRFQ failed', { id, error: err.message });
    throw err;
  }
};

export const fetchB2BSupplierPOById = async (poId) => {
  try {
    const docRef = doc(db, 'purchaseOrders', poId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    logger.error('[quotationRepository] fetchB2BSupplierPOById failed', { poId, error: err.message });
    throw err;
  }
};

export const submitSupplierBillForPO = async (poId, billInfo) => {
  try {
    await updateDoc(doc(db, 'purchaseOrders', poId), {
      status: 'billed',
      supplierBillNumber: billInfo.billNumber,
      supplierBillAmount: billInfo.billAmount,
      billedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    logger.info('[quotationRepository] Supplier Bill registered for PO', { poId });
  } catch (err) {
    logger.error('[quotationRepository] submitSupplierBillForPO failed', { poId, error: err.message });
    throw err;
  }
};

export const fetchB2BClientQuoteById = async (quoteId) => {
  try {
    // 1. Check primary authoritative collection 'quotations'
    const primaryRef = doc(db, 'quotations', quoteId);
    const primarySnap = await getDoc(primaryRef);
    if (primarySnap.exists()) {
      return { id: primarySnap.id, ...primarySnap.data() };
    }

    // 2. Fallback to legacy 'b2b_quotations'
    const legacyRef = doc(db, 'b2b_quotations', quoteId);
    const legacySnap = await getDoc(legacyRef);
    if (legacySnap.exists()) {
      return { id: legacySnap.id, ...legacySnap.data() };
    }

    return null;
  } catch (err) {
    logger.error('[quotationRepository] fetchB2BClientQuoteById failed', { quoteId, error: err.message });
    throw err;
  }
};

export const updateB2BClientQuoteStatus = async (quoteId, status) => {
  try {
    const primaryRef = doc(db, 'quotations', quoteId);
    const primarySnap = await getDoc(primaryRef);
    if (primarySnap.exists()) {
      await updateDoc(primaryRef, { status, updatedAt: serverTimestamp() });
      logger.info('[quotationRepository] Quote status updated in quotations', { quoteId, status });
      return;
    }

    await updateDoc(doc(db, 'b2b_quotations', quoteId), { status, updatedAt: serverTimestamp() });
    logger.info('[quotationRepository] B2B Quote status updated in b2b_quotations', { quoteId, status });
  } catch (err) {
    logger.error('[quotationRepository] updateB2BClientQuoteStatus failed', { quoteId, error: err.message });
    throw err;
  }
};

export const fetchSupplierQuotationById = async (quotationId) => {
  try {
    const docRef = doc(db, 'supplier_quotations', quotationId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (err) {
    logger.error('[quotationRepository] fetchSupplierQuotationById failed', { quotationId, error: err.message });
    throw err;
  }
};

export const updateSupplierQuotation = async (quotationId, updates) => {
  try {
    const docRef = doc(db, 'supplier_quotations', quotationId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp()
    });
    logger.info('[quotationRepository] Supplier quotation updated', { quotationId });
  } catch (err) {
    logger.error('[quotationRepository] updateSupplierQuotation failed', { quotationId, error: err.message });
    throw err;
  }
};

export const extendQuotationValidity = async (quotationId, days = 15) => {
  try {
    const newExpiry = new Date(Date.now() + (days * 24 * 3600 * 1000));
    const docRef = doc(db, 'quotations', quotationId);
    await updateDoc(docRef, {
      expiresAt: newExpiry,
      updatedAt: serverTimestamp()
    });
    logger.info('[quotationRepository] Extended quotation validity', { quotationId, days });
  } catch (err) {
    logger.error('[quotationRepository] extendQuotationValidity failed', { quotationId, error: err.message });
    throw err;
  }
};

export const fetchSupplierQuotationRevisions = async (quoteGroupId) => {
  if (!quoteGroupId) return [];
  try {
    const q = query(
      collection(db, 'supplier_quotations'),
      where('quoteGroupId', '==', quoteGroupId),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (Number(b.revisionNumber) || 1) - (Number(a.revisionNumber) || 1));
  } catch (err) {
    logger.error('[quotationRepository] fetchSupplierQuotationRevisions failed', { quoteGroupId, error: err.message });
    return [];
  }
};

export async function getQuoteApproval(quoteId) {
  if (!quoteId) return null;
  const res = await fetch(`/api/quotes/approve?quoteId=${encodeURIComponent(quoteId)}`);
  if (!res.ok) return null;
  const json = await res.json();
  return json?.approval || json?.data?.approval || null;
}

export async function markQuoteSent(payload) {
  const res = await fetch('/api/quotes/mark-sent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Failed to update delivery status');
  }
  if (payload?.quoteId) {
    invalidateQuotationCache(payload.quoteId);
  }
  return json?.approval || json?.data?.approval || null;
}

export async function approveQuote(payload) {
  const res = await fetch('/api/quotes/approve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Approval failed');
  }
  if (payload?.quoteId) {
    invalidateQuotationCache(payload.quoteId);
  }
  return {
    alreadyApproved: Boolean(json?.alreadyApproved),
    approval: json?.approval || json?.data?.approval || null,
  };
}

export async function listSupplierQuotationsBySourceQuote(sourceQuoteId, maxLimit = 20) {
  if (!sourceQuoteId) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 20, 1), 50);
  const cacheKey = `supplier_quotations_${sourceQuoteId}_${safeLimit}`;
  const cached = getCache(cacheKey);
  if (cached) return cached;

  try {
    const colRef = collection(db, 'supplier_quotations').withConverter(supplierQuotationConverter);
    const q = query(colRef, where('sourceQuoteId', '==', sourceQuoteId), limit(safeLimit));
    const snap = await getDocs(q);
    const rows = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    setCache(cacheKey, rows);
    return rows;
  } catch (err) {
    logger.error('[quotationRepository] listSupplierQuotationsBySourceQuote failed', {
      sourceQuoteId,
      error: err.message,
    });
    return [];
  }
}

export async function requestSupplierQuote(payload) {
  const res = await fetch('/api/quotes/request-supplier', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Failed to create supplier RFQ');
  }
  invalidateQuotationCache(payload?.sourceQuoteId || null);
  return json?.data || json;
}

export async function publishClientQuoteFromSupplier(payload) {
  const res = await fetch('/api/quotes/publish-from-supplier', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Failed to publish client quote');
  }
  invalidateQuotationCache(payload?.sourceQuoteId || null);
  return json?.data || json;
}

export async function convertApprovedQuoteToSupplierPO(payload) {
  const res = await fetch('/api/quotes/convert-to-po', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Failed to convert quote to supplier PO');
  }
  invalidateQuotationCache(payload?.quoteId || null);
  return json?.data || json;
}

export async function submitInboundQuoteEmail(payload) {
  const res = await fetch('/api/webhooks/inbound-quote-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Failed to process forwarded email');
  }
  invalidateQuotationCache();
  return json?.data || json;
}

export async function listInboundQuoteInbox() {
  const res = await fetch('/api/quotes/inbound-inbox');
  if (!res.ok) return [];
  const json = await res.json();
  return json?.items || json?.data?.items || [];
}

export async function resolveInboundQuoteInboxItem(payload) {
  const res = await fetch('/api/quotes/inbound-inbox', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Failed to resolve inbox item');
  }
  invalidateQuotationCache();
  return json?.data || json;
}

export async function sendOfficialQuoteEmail(payload) {
  const res = await fetch('/api/quotes/send-email', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || json?.message || 'Failed to send official quote email');
  }
  return json?.data || json;
}

export const quotationRepository = {
  sendOfficialQuoteEmail,
  submitInboundQuoteEmail,
  listInboundQuoteInbox,
  resolveInboundQuoteInboxItem,
  getQuoteApproval,
  markQuoteSent,
  approveQuote,
  requestSupplierQuote,
  publishClientQuoteFromSupplier,
  convertApprovedQuoteToSupplierPO,
  listSupplierQuotationsBySourceQuote,
  getQuotationById,
  createQuotation,
  updateQuotation,
  deleteQuotation,
  getQuotationsPage,
  invalidateQuotationCache,
  subscribeToAllQuotationsAndRfqs,
  fetchAgencyRFQById,
  updateAgencyRFQStatus,
  fetchPurchaseRFQById,
  updatePurchaseRFQ,
  fetchB2BSupplierPOById,
  submitSupplierBillForPO,
  fetchB2BClientQuoteById,
  updateB2BClientQuoteStatus,
  fetchSupplierQuotationById,
  fetchSupplierQuotationRevisions,
  updateSupplierQuotation,
  extendQuotationValidity,
  converter: quotationConverter,
  supplierQuotationConverter,
  quotationApprovalConverter,
};

export default quotationRepository;
