/**
 * productLookupRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository for product slug lookups and price schedule
 * product queries/updates.
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase';

export async function fetchProductWithVariantsBySlug(slug) {
  if (!db || !slug) return null;
  const targetSlug = slug.toLowerCase().trim();

  const docSnap = await getDoc(doc(db, 'products', targetSlug));
  if (docSnap.exists()) {
    const productData = { id: docSnap.id, ...docSnap.data() };
    const variantsSnap = await getDocs(collection(db, `products/${docSnap.id}/variants`));
    productData.variants = variantsSnap.docs.map((v) => ({ id: v.id, ...v.data() }));
    return productData;
  }

  const snap1 = await getDocs(query(collection(db, 'products'), where('slug', '==', targetSlug), limit(1)));
  if (!snap1.empty) {
    const first = snap1.docs[0];
    const productData = { id: first.id, ...first.data() };
    const variantsSnap = await getDocs(collection(db, `products/${first.id}/variants`));
    productData.variants = variantsSnap.docs.map((v) => ({ id: v.id, ...v.data() }));
    return productData;
  }

  return null;
}

export async function queryProductsBySupplier(supplierId, limitCount = 200) {
  if (!db || !supplierId) return [];
  const snap = await getDocs(
    query(collection(db, 'products'), where('supplierId', '==', supplierId), limit(limitCount))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function queryProductsByScheduleId(groupId, limitCount = 200) {
  if (!db || !groupId) return [];
  const snap = await getDocs(
    query(
      collection(db, 'products'),
      where('priceScheduleIds', 'array-contains', groupId),
      limit(limitCount)
    )
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function queryProductsByCategoryId(categoryId, limitCount = 100) {
  if (!db || !categoryId) return [];
  const snap = await getDocs(
    query(collection(db, 'products'), where('categoryId', '==', categoryId), limit(limitCount))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function upsertScheduleProductDoc(productId, payload) {
  if (!db || !productId) throw new Error('Database or product ID unavailable');
  return setDoc(doc(db, 'products', productId), payload, { merge: true });
}
