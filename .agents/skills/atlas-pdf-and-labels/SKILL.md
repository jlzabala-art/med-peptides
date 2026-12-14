---
name: atlas-pdf-and-labels
description: >-
  Enforces declarative @react-pdf/renderer documents (AtlasPdfKit) and pdfme
  JSON label templates whenever creating or updating clinical PDFs, price
  schedules, packing lists, COAs, or compounding pharmacy labels.
  (ES: PDF, etiqueta, vial, certificado COA, lista de precios, Labels Studio).
---

# Atlas Declarative PDFs & Visual Label Studio Standard

Use this skill whenever creating or modifying any PDF generator (`src/pdf/*`, `src/utils/*Pdf*.js`, `src/app/api/pdf/*`) or label template (`src/utils/labels/*`, `src/components/labels/*`).

## 1. Multi-Page Documents (`@react-pdf/renderer`)
- Build new PDFs declaratively using `src/pdf/AtlasPdfKit.jsx` (`AtlasPdfDocument`, `AtlasPdfHeader`, `AtlasPdfSection`, `AtlasPdfTable`, `AtlasPdfCallout`, `AtlasPdfBadge`) instead of manual `jsPDF` `X/Y` coordinate math.
- On the client, trigger downloads with `downloadReactPdfBlob(docElement, filename)` from `src/pdf/index.js`.
- On the server (Node runtime API routes), use `renderToBuffer(docElement)` from `@react-pdf/renderer` and return `Content-Type: application/pdf`.
- **Node `--test` compatibility**: When importing `@/pdf` from a shared `src/utils/*.js` module tested by `node --test`, use a lazy relative dynamic import (`await import('../pdf/index.js')`) inside the async function rather than a top-level `@/` alias import.

## 2. Labels & Certificates (`@pdfme` v4.5.2)
- Store visual label templates as `pdfme` JSON schemas in Firestore (`label_templates/{id}`) or `src/utils/labels/pdfmeDefaultTemplates.js` (`vial_50x25`, `pharmacy_80x50`, `coa_certificate_a4`).
- Keep `@pdfme/*` pinned to `4.5.2` (do not upgrade to `6.x` until upstream fixes its `pako@^3.0.2` dependency).
- Always lazy-import `@pdfme/ui` and `@pdfme/generator` on the client.

## 3. Clinical & Commercial Guardrails
- Enforce GMP BUD/expiry date rules (`labelDateRules.js`) and storage normalization (`labelStoragePresets.js`).
- **Rule #73**: Public, patient, clinic, and catalog PDFs must **never** expose internal supplier names or net supplier costs.
