---
name: atlas-supplier-onboarding
description: >-
  Repeatable workflow to onboard a supplier in Atlas Firestore: create
  suppliers/{id}, upload regulatory PDFs to Storage and register them in the
  documents subcollection, pull contacts from Zoho Bigin, list missing items.
  (ES: dar de alta proveedor, supplier, licencias, documentos, contactos Bigin, GDP, WDA).
---

# Atlas Supplier Onboarding Standard

Reference records: `suppliers/supplier-pharmex-srl` and `suppliers/supplier-farmadismo-slu`.

## 1. Identify before writing
- Search `suppliers` by name and tax id first; reuse the existing doc id if found.
- Identify each uploaded PDF by its content markers (registration / licence / certificate numbers); keep the original files, never delete the uploads.

## 2. Supplier document (`suppliers/supplier-<slug>`, `merge: true`)
- Identity: `id`, `slug`, `name`, `displayName`, `legalName`, `legalForm`, `taxId`, `taxIdType`, `vatId`/`vatNumber`, addresses, `country`, `city`, `postalCode`, `currency`.
- Status: `status: 'active'`, `statusB2B`, `type`, `category`, `categories`.
- Regulatory: `authorizationNumber`, `certifications[]` (with validity), `regulatoryProfile{}`, `technicalResponsible{}`.
- Commercial: `email`, `phone`, `mobile`, `contacts[]` (with `biginContactId`), `zohoBiginAccountId`, `documentsCount`, `missingOnboardingItems[]`.
- Rule #73: supplier data is internal; never expose supplier names or ids to non-admin viewers.

## 3. Documents
- Upload to `suppliers/<supplierId>/<FILE_NAME>.pdf` (bucket `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`) with `firebaseStorageDownloadTokens`.
- Register in `suppliers/<id>/documents/<docId>` using the Pharmex schema: `id, supplierId, supplierName, title, name, type, documentType (LICENSE|CERTIFICATE), mimeType, storagePath, fileUrl, sha256, sizeBytes, size, status:'verified', extractedData, uploadedAt, createdAt, updatedAt`.
- Verify each `fileUrl` with `curl -4 -sI` (200, `application/pdf`).

## 4. Contacts from Zoho Bigin
- Use `Bigin_searchRecords` on `Accounts` (word = company) then `Contacts`. Read-only; follow the Bigin guardrails (no CRM writes without explicit confirmation).
- Copy: name, title, email, phone/mobile, ids. Mark the commercial contact `isPrimary`.

## 5. Product aliases
- When the supplier imports products, map names to canonical keys through `deriveCanonicalIdentity` so `BPC` becomes `BPC-157`; merge duplicates and archive the loser with `mergedInto`.

## 6. Close-out
- Read back the doc + subcollection count; report remaining gaps (e.g. IBAN/SWIFT).
