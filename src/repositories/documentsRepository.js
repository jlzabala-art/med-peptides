/**
 * src/repositories/documentsRepository.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Bounded data-access layer for the `uploaded_documents` collection
 * (Golden Rules #1 & #2). Covers intake documents, COAs, supplier licenses,
 * and patient/clinical attachments across Admin, Doctor, Patient, and Supplier portals.
 */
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
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { invalidateCache } from '../lib/cache';

const COLLECTION = 'uploaded_documents';
const CACHE_PREFIX = 'uploaded_docs_';
const memoryCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

export function invalidateDocumentsCache(entityId = null) {
  if (entityId) {
    memoryCache.delete(String(entityId));
  } else {
    memoryCache.clear();
  }
  invalidateCache(entityId ? `${CACHE_PREFIX}${entityId}` : CACHE_PREFIX);
}

export async function getDocumentById(documentId) {
  if (!db || !documentId) return null;
  const snap = await getDoc(doc(db, COLLECTION, String(documentId)));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function listDocumentsByEntity({
  entityId = null,
  entityField = 'entityId',
  maxLimit = 50,
  forceRefresh = false,
} = {}) {
  if (!db) return [];
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 200);
  const cacheKey = entityId ? `${entityField}:${entityId}:${safeLimit}` : `all:${safeLimit}`;

  if (!forceRefresh && memoryCache.has(cacheKey)) {
    const entry = memoryCache.get(cacheKey);
    if (Date.now() - entry.ts < CACHE_TTL_MS) return entry.data;
  }

  const constraints = [];
  if (entityId) constraints.push(where(entityField, '==', entityId));
  constraints.push(limit(safeLimit));

  let snap;
  try {
    snap = await getDocs(query(collection(db, COLLECTION), orderBy('createdAt', 'desc'), ...constraints));
  } catch {
    snap = await getDocs(query(collection(db, COLLECTION), ...constraints));
  }

  const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  memoryCache.set(cacheKey, { data: docs, ts: Date.now() });
  return docs;
}

export async function createDocumentRecord(data = {}) {
  if (!db) throw new Error('Firestore database is not initialized');
  const ref = await addDoc(collection(db, COLLECTION), {
    ...data,
    createdAt: data.createdAt || serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  invalidateDocumentsCache(data.entityId || null);
  return ref.id;
}

export async function updateDocumentRecord(documentId, updates = {}) {
  if (!db || !documentId) return;
  await updateDoc(doc(db, COLLECTION, String(documentId)), {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  invalidateDocumentsCache(updates.entityId || null);
}

export async function deleteDocumentRecord(documentId, entityId = null) {
  if (!db || !documentId) return;
  await deleteDoc(doc(db, COLLECTION, String(documentId)));
  invalidateDocumentsCache(entityId);
}

export const documentsRepository = {
  invalidateDocumentsCache,
  getDocumentById,
  listDocumentsByEntity,
  createDocumentRecord,
  updateDocumentRecord,
  deleteDocumentRecord,
};

export default documentsRepository;
