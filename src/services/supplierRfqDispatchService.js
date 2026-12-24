import { getFunctions, httpsCallable } from 'firebase/functions';
import { collection, getDocs, limit, query, orderBy, doc, updateDoc, serverTimestamp } from '@/repositories/uiDataRepository';
import app, { db, storage, auth, ref, uploadBytes } from '../firebase';
import {
  resolveSupplierEmail,
  resolveSupplierContact,
  normalizeSupplierRecord,
  recommendSuppliersForItems,
} from '../utils/supplierRfqHelpers';

export {
  resolveSupplierEmail,
  resolveSupplierContact,
  normalizeSupplierRecord,
  recommendSuppliersForItems,
};

const US_CENTRAL_REGION = 'us-central1';

let _suppliersMemCache = { data: null, ts: 0 };
const SUPPLIERS_CACHE_TTL_MS = 5 * 60 * 1000;

function getUsCentralFunctions() {
  return getFunctions(app, US_CENTRAL_REGION);
}

/**
 * Loads recent outbound purchase_rfqs documents for AdminProcurementRFQsTab.
 * @param {number} limitCount
 */
export async function loadPurchaseRfqs(limitCount = 100) {
  const q = query(collection(db, 'purchase_rfqs'), orderBy('createdAt', 'desc'), limit(limitCount));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

/**
 * Loads active suppliers from Firestore (with RAM TTL cache).
 * @param {{ forceRefresh?: boolean }} opts
 */
export async function loadActiveSuppliers({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && _suppliersMemCache.data && now - _suppliersMemCache.ts < SUPPLIERS_CACHE_TTL_MS) {
    return _suppliersMemCache.data;
  }

  const snap = await getDocs(query(collection(db, 'suppliers'), limit(200)));
  const list = snap.docs
    .map((d) => normalizeSupplierRecord(d.id, d.data()))
    .filter((s) => s.status !== 'archived' && s.status !== 'disabled')
    .sort((a, b) => a.companyName.localeCompare(b.companyName));

  _suppliersMemCache = { data: list, ts: now };
  return list;
}

/**
 * Persists a newly added or corrected email directly on the supplier doc in Firestore.
 * @param {string} supplierId
 * @param {string} email
 */
export async function saveSupplierEmailQuick(supplierId, email) {
  if (!supplierId || !email) return;
  await updateDoc(doc(db, 'suppliers', supplierId), {
    email: email.trim(),
    updatedAt: serverTimestamp(),
  });
  _suppliersMemCache = { data: null, ts: 0 };
}

/**
 * Uploads an RFQ file (image/PDF/CSV/Excel) to temp_imports/{uid} and extracts items via AI.
 * @param {File} file
 */
export async function parseRfqFileWithAi(file) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('You must be signed in to upload RFQ files.');

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
  const storagePath = `temp_imports/${uid}/${Date.now()}_${safeName}`;
  await uploadBytes(ref(storage, storagePath), file);

  const fn = httpsCallable(getUsCentralFunctions(), 'parseQuickRfqItems');
  const res = await fn({
    storagePath,
    mimeType: file.type || 'application/octet-stream',
  });
  return res.data;
}

/**
 * Extracts structured RFQ items from pasted plain text / WhatsApp message via AI.
 * @param {string} rawText
 */
export async function parseRfqTextWithAi(rawText) {
  const fn = httpsCallable(getUsCentralFunctions(), 'parseQuickRfqItems');
  const res = await fn({ rawText });
  return res.data;
}

/**
 * Generates personalized email drafts per selected supplier via Cloud Function.
 */
export async function generateSupplierRfqDraftsCall(payload) {
  const fn = httpsCallable(getUsCentralFunctions(), 'generateSupplierRfqDrafts');
  const res = await fn(payload);
  return res.data;
}

/**
 * Dispatches personalized supplier RFQ emails via Jose's Google Workspace SMTP & saves purchase_rfqs.
 */
export async function dispatchSupplierRfqsCall(payload) {
  const fn = httpsCallable(getUsCentralFunctions(), 'dispatchSupplierRfqs');
  const res = await fn(payload);
  return res.data;
}
