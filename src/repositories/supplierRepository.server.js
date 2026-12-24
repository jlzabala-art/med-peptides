/**
 * src/repositories/supplierRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-only data-access layer for private supplier portals and supplier RFQ
 * responses (uses `adminDb`, never re-exported from src/repositories/index.js).
 */
import { adminDb } from '@/lib/firebaseAdmin';

export async function getSupplierPortalBySlugServer(slug, { db = adminDb } = {}) {
  if (!db || !slug) return null;
  const snap = await db.collection('supplier_portals').doc(String(slug)).get();
  if (!snap.exists) return null;
  return JSON.parse(JSON.stringify(snap.data() || {}));
}

/**
 * Reads a supplier RFQ sanitized for the supplier-facing UI (never leaks `sourceQuoteId`,
 * client name, selling price, discount, or commission).
 */
export async function getSanitizedSupplierRfqServer(rfqId, { db = adminDb } = {}) {
  if (!db || !rfqId) return null;
  const snap = await db.collection('supplier_quotations').doc(String(rfqId)).get();
  if (!snap.exists) return null;
  const rfqData = JSON.parse(JSON.stringify(snap.data() || {}));
  return {
    id: snap.id,
    quotationNumber: rfqData.quotationNumber || snap.id,
    title: rfqData.title || snap.id,
    status: rfqData.status || 'awaiting',
    currency: rfqData.currency || 'USD',
    totalQuantityGrams: Number(rfqData.totalQuantityGrams || 0),
    notes: rfqData.notes || '',
    supplierNotes: rfqData.supplierNotes || '',
    items: Array.isArray(rfqData.items)
      ? rfqData.items.map((it, idx) => ({
          lineNumber: Number(it.lineNumber || idx + 1),
          name: it.name || it.apiName || `Item ${idx + 1}`,
          quantityGrams: Number(it.quantityGrams || it.quantity || 0),
          casNumber: it.casNumber || '',
          unitPriceUsd: it.unitPriceUsd ?? '',
        }))
      : [],
  };
}

export async function submitSupplierRfqResponseServer(slug, payload, { isAdmin = false, db = adminDb } = {}) {
  const { sqId, shareToken = '', items = [], notes = '', documentUrl = '', documentTitle = '' } = payload;

  const portalSnap = await db.collection('supplier_portals').doc(slug).get();
  const expectedToken = portalSnap.exists ? String(portalSnap.data()?.accessToken || '') : '';
  const tokenOk = Boolean(shareToken && expectedToken && shareToken === expectedToken);
  if (!isAdmin && !tokenOk) {
    return { error: 'Invalid or missing supplier portal access token', status: 403 };
  }

  const sqRef = db.collection('supplier_quotations').doc(sqId);
  const sqSnap = await sqRef.get();
  if (!sqSnap.exists) {
    return { error: `Supplier RFQ "${sqId}" not found`, status: 404 };
  }

  const sq = sqSnap.data() || {};
  if (sq.supplierSlug && sq.supplierSlug !== slug && !isAdmin) {
    return { error: 'RFQ does not belong to this supplier portal', status: 403 };
  }

  const priceByLine = new Map(items.map((it) => [it.lineNumber, Number(it.unitPriceUsd)]));
  let grandTotalUsd = 0;

  const updatedItems = (sq.items || []).map((it, idx) => {
    const lineNumber = Number(it.lineNumber || idx + 1);
    const nextUnit = priceByLine.has(lineNumber)
      ? priceByLine.get(lineNumber)
      : Number(it.unitPriceUsd || 0);
    const qty = Number(it.quantityGrams || it.quantity || 0);
    const lineTotal = nextUnit > 0 ? Number((nextUnit * qty).toFixed(2)) : null;
    if (lineTotal) grandTotalUsd += lineTotal;
    return { ...it, lineNumber, unitPriceUsd: nextUnit > 0 ? nextUnit : null, totalUsd: lineTotal };
  });

  grandTotalUsd = Number(grandTotalUsd.toFixed(2));
  const now = new Date().toISOString();

  await sqRef.set(
    {
      items: updatedItems,
      grandTotalUsd,
      status: 'quoted',
      supplierNotes: notes || sq.supplierNotes || '',
      respondedAt: now,
      updatedAt: now,
    },
    { merge: true }
  );

  let registeredDocId = null;
  if (documentUrl) {
    const docRef = await db.collection('uploaded_documents').add({
      entityId: sqId,
      entityType: 'supplier_quotation',
      title: documentTitle || `Supplier Quote / CoA (${sqId})`,
      fileUrl: documentUrl,
      supplierSlug: slug,
      category: 'quotation',
      createdAt: now,
      updatedAt: now,
    });
    registeredDocId = docRef.id;
  }

  return { sqId, status: 'quoted', grandTotalUsd, itemCount: updatedItems.length, registeredDocId };
}
