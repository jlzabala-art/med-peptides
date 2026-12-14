---
name: atlas-canonical-data-firestore
description: >-
  Enforces Atlas Health's canonical Zod schemas, Firestore DataConverters,
  bounded React Query hooks, strict status taxonomy, withApiHandler routes,
  env validation, and HL7 FHIR R4 interoperability mapping.
  (ES: Firestore, esquema Zod, formulario, API, caché, receta, exportación FHIR).
---

# Atlas Canonical Data, Firestore & FHIR R4 Standard

Use this skill whenever touching Firestore reads/writes, Zod schemas, React Hook Form forms, Next.js API routes, or clinical exports.

## 1. Single Source of Truth (Zod + Firestore Converters)
- Define and re-export schemas in `src/schemas/canonicalSchemas.js`.
- Use `createZodFirestoreConverter(schema)` and `normalizeFirestoreTimestamp(val)` from `src/schemas/firestoreConverters.js` on Firestore `doc(...)` / `collection(...)` references.
- Connect React Hook Form via `canonicalFormResolver(schema)` (`@hookform/resolvers/zod`) so form validation matches Firestore and API validation 1:1.

## 2. Bounded Queries & 4-Layer Cache (Golden Rules #1 & #2)
- **NEVER** fetch an unbounded Firestore collection. Always enforce `limit(50)` or `limit(100)`.
- Use `useFirestoreCanonicalDoc` / `useFirestoreCanonicalCollection` (`src/hooks/useFirestoreCanonicalQuery.js`) with `@tanstack/react-query` (`staleTime` 30–60 min) and expose cache invalidation after mutations.

## 3. Strict Status Taxonomy (Golden Rule #28) & API Wrapper
- Use only canonical lowercase statuses (`draft`, `pending`, `approved`, `processing`, `en tránsito`, `completed`, `cancelled`, `active`, `published`, etc.) rendered with `<StatusBadge />`.
- Wrap App Router API routes with `withApiHandler(handler, { auth, requireDb, bodySchema })` (`src/lib/api/withApiHandler.js`).
- Validate environment variables in `src/lib/env.js` (`@t3-oss/env-nextjs`).
- For clinical interoperability exports (patients, prescriptions, Bloodo observations, 24Genomics reports), map through `src/lib/fhir/atlasFhirMapper.js` (`@medplum/core`).
