/**
 * repositories/uiDataRepository.js
 * Bounded, reusable Firestore data-access helpers for UI components.
 * Enforces Golden Rule #1 (limit() on collection reads) and Golden Rule #2
 * (centralizes firebase/firestore imports inside src/repositories/).
 */
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  startAfter,
  getCountFromServer,
  collectionGroup,
  increment,
  writeBatch,
  deleteField,
  Timestamp,
  documentId,
  endAt,
  getAggregateFromServer,
  or,
  runTransaction,
  startAt,
  sum,
} from 'firebase/firestore';

export {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  arrayUnion,
  arrayRemove,
  startAfter,
  getCountFromServer,
  collectionGroup,
  increment,
  writeBatch,
  deleteField,
  Timestamp,
  documentId,
  endAt,
  getAggregateFromServer,
  or,
  runTransaction,
  startAt,
  sum,
};
import { db } from '../firebase.js';

function buildConstraints({ filters = [], orderByField = null, orderDir = 'desc', maxLimit = 50 } = {}) {
  const parts = [];
  for (const f of filters) {
    if (f && f.field && f.op) {
      parts.push(where(f.field, f.op, f.value));
    }
  }
  if (orderByField) {
    parts.push(orderBy(orderByField, orderDir));
  }
  const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 250);
  parts.push(limit(safeLimit));
  return parts;
}

export async function getDocByPath(...segments) {
  if (!db || segments.some((s) => !s)) return null;
  const snap = await getDoc(doc(db, ...segments.map(String)));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function setDocByPath(segments = [], data = {}, { merge = true, withUpdatedAt = false } = {}) {
  if (!db || !Array.isArray(segments) || segments.length < 2) return;
  const payload = withUpdatedAt ? { ...data, updatedAt: serverTimestamp() } : data;
  await setDoc(doc(db, ...segments.map(String)), payload, { merge });
}

export async function updateDocByPath(segments = [], updates = {}, { withUpdatedAt = false } = {}) {
  if (!db || !Array.isArray(segments) || segments.length < 2) return;
  const payload = withUpdatedAt ? { ...updates, updatedAt: serverTimestamp() } : updates;
  await updateDoc(doc(db, ...segments.map(String)), payload);
}

export async function deleteDocByPath(...segments) {
  if (!db || segments.some((s) => !s)) return;
  await deleteDoc(doc(db, ...segments.map(String)));
}

export async function createDocInCollection(collectionName, data = {}, { withTimestamps = false } = {}) {
  if (!db || !collectionName) return null;
  const payload = withTimestamps
    ? { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
    : data;
  const ref = await addDoc(collection(db, collectionName), payload);
  return ref.id;
}

export async function listCollectionBounded(collectionName, options = {}) {
  if (!db || !collectionName) return [];
  const constraints = buildConstraints(options);
  const q = query(collection(db, collectionName), ...constraints);
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function subscribeCollectionBounded(collectionName, options = {}, onData, onError) {
  if (!db || !collectionName) return () => {};
  const constraints = buildConstraints(options);
  const q = query(collection(db, collectionName), ...constraints);
  return onSnapshot(
    q,
    (snap) => {
      onData?.(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    },
    (err) => {
      onError?.(err);
    }
  );
}
