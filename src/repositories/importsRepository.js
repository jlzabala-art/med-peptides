import {
  collection,
  query,
  orderBy,
  limit,
  getDocs,
  addDoc,
  serverTimestamp,
  doc,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { db } from '../firebase';
import { invalidateProductsCache } from './productRepository';

/**
 * importsRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Typed Firestore access for catalog import history, price change tracking,
 * supplier wholesale catalog syncs, and agency RFQ submissions.
 */
export async function getImportHistory(limitCount = 50) {
  if (!db) return [];
  const q = query(
    collection(db, 'import_history'),
    orderBy('timestamp', 'desc'),
    limit(limitCount)
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function getRecentPriceUpdates(limitCount = 5) {
  if (!db) return [];
  const q = query(
    collection(db, 'price_updates'),
    orderBy('createdAt', 'desc'),
    limit(limitCount)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function createAgencyRfq(rfqData = {}) {
  if (!db) throw new Error('Database not initialized');
  const docRef = await addDoc(collection(db, 'agency_rfqs'), {
    ...rfqData,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function recordPriceImportBatch(docData = {}) {
  if (!db) throw new Error('Database not initialized');
  const docRef = await addDoc(collection(db, 'import_history'), {
    ...docData,
    timestamp: serverTimestamp(),
  });
  return docRef.id;
}

export async function getAllWholesellersList() {
  if (!db) return [];
  const snap = await getDocs(collection(db, 'wholesellers'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function incrementWholesellerProductCounts(supplierCounts = {}) {
  if (!db || !supplierCounts || Object.keys(supplierCounts).length === 0) return;
  const supplierBatch = writeBatch(db);
  for (const sId of Object.keys(supplierCounts)) {
    const sRef = doc(db, 'wholesellers', sId);
    supplierBatch.update(sRef, { productsSupplied: increment(supplierCounts[sId]) });
  }
  await supplierBatch.commit();
  invalidateProductsCache();
}
