/**
 * variantModalRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository backing VariantDetailsModal.jsx.
 */
import { addDoc, collection, getDocs, query } from 'firebase/firestore';
import { db } from '@/firebase';

export async function listSuppliersForVariantModal() {
  return getDocs(collection(db, 'suppliers'));
}

export async function listVariantsForProductModal(productId) {
  return getDocs(query(collection(db, 'products', productId, 'variants')));
}

export function createWholesalerForVariantModal(companyName) {
  return addDoc(collection(db, 'wholesalers'), {
    companyName,
    createdAt: new Date().toISOString(),
    status: 'active',
  });
}
