/**
 * documentUploadRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Client-side Firestore repository backing DocumentUploadModule.jsx.
 */
import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '@/firebase';

export async function fetchUploadedDocumentsAndProducts() {
  const [docsSnap, prodsSnap] = await Promise.all([
    getDocs(query(collection(db, 'uploaded_documents'), orderBy('createdAt', 'desc'))),
    getDocs(query(collection(db, 'products'), orderBy('name'))),
  ]);
  return { docsSnap, prodsSnap };
}

export async function fetchProductVariantsDocs(productId) {
  return getDocs(collection(db, 'products', productId, 'variants'));
}

export function createUploadedDocumentRecord(payload) {
  return addDoc(collection(db, 'uploaded_documents'), {
    ...payload,
    createdAt: serverTimestamp(),
  });
}
