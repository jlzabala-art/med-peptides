'use client';

import { useQuery } from '@tanstack/react-query';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit as firestoreLimit,
  query as firestoreQuery,
} from '@/repositories/uiDataRepository';
import { db } from '@/firebase';
import { createZodFirestoreConverter } from '@/schemas/firestoreConverters';

const DEFAULT_STALE_MS = 30 * 60 * 1000; // 30 min (Golden Rule #2)

/**
 * Fetches a single Firestore document validated through a Zod converter
 * and cached via @tanstack/react-query.
 */
export function useFirestoreCanonicalDoc({
  queryKey,
  collectionName,
  docId,
  schema = null,
  enabled = true,
  staleTime = DEFAULT_STALE_MS,
}) {
  return useQuery({
    queryKey: queryKey || ['firestore-doc', collectionName, docId],
    enabled: Boolean(enabled && collectionName && docId),
    staleTime,
    queryFn: async () => {
      const converter = createZodFirestoreConverter(schema);
      const ref = doc(db, collectionName, String(docId)).withConverter(converter);
      const snap = await getDoc(ref);
      return snap.exists() ? snap.data() : null;
    },
  });
}

/**
 * Fetches a bounded Firestore collection (enforcing limit() per Golden Rule #1)
 * validated through a Zod converter and cached via @tanstack/react-query.
 */
export function useFirestoreCanonicalCollection({
  queryKey,
  collectionName,
  constraints = [],
  maxLimit = 50,
  schema = null,
  enabled = true,
  staleTime = DEFAULT_STALE_MS,
}) {
  return useQuery({
    queryKey: queryKey || ['firestore-col', collectionName, maxLimit],
    enabled: Boolean(enabled && collectionName),
    staleTime,
    queryFn: async () => {
      const converter = createZodFirestoreConverter(schema);
      const baseRef = collection(db, collectionName).withConverter(converter);
      const safeLimit = Math.min(Math.max(Number(maxLimit) || 50, 1), 100);
      const q = firestoreQuery(baseRef, ...constraints, firestoreLimit(safeLimit));
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data());
    },
  });
}
