import { zodResolver } from '@hookform/resolvers/zod';

/**
 * Normalizes Firestore Timestamp, { seconds, nanoseconds }, Date, or ISO string
 * into an ISO-8601 string (or null when empty).
 */
export function normalizeFirestoreTimestamp(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value.toDate === 'function') {
    try {
      return value.toDate().toISOString();
    } catch {
      return null;
    }
  }
  if (typeof value.seconds === 'number') {
    return new Date(value.seconds * 1000).toISOString();
  }
  return null;
}

/**
 * Creates a Firestore-compatible DataConverter (`toFirestore`, `fromFirestore`)
 * backed by a Zod schema so reads & writes share a single canonical contract.
 */
export function createZodFirestoreConverter(schema, { strictWrite = false } = {}) {
  return {
    toFirestore(data) {
      if (!schema) return data;
      const parsed = schema.safeParse(data);
      if (parsed.success) return parsed.data;
      if (strictWrite) {
        throw new Error(`Firestore write validation failed: ${parsed.error.message}`);
      }
      return data;
    },
    fromFirestore(snapshot, options) {
      const raw = typeof snapshot?.data === 'function' ? snapshot.data(options) : snapshot;
      const base = {
        ...(raw || {}),
        id: snapshot?.id || raw?.id,
        ...(raw?.createdAt !== undefined
          ? { createdAt: normalizeFirestoreTimestamp(raw.createdAt) ?? raw.createdAt }
          : {}),
        ...(raw?.updatedAt !== undefined
          ? { updatedAt: normalizeFirestoreTimestamp(raw.updatedAt) ?? raw.updatedAt }
          : {}),
      };

      if (!schema) return base;
      const parsed = schema.safeParse(base);
      return parsed.success ? { ...base, ...parsed.data } : base;
    },
  };
}

/**
 * Bridges React Hook Form with canonical Zod schemas.
 */
export function canonicalFormResolver(schema, schemaOptions, resolverOptions) {
  return zodResolver(schema, schemaOptions, resolverOptions);
}
