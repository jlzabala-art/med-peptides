# Atlas Health — Legacy Codebase Migration Audit

Audit of existing/legacy modules vs. the newly adopted open-source repositories, tracking completed upgrades and the prioritized backlog for incremental migration.

---

## 1. Completed Legacy Migrations (Live in Production)

| Legacy Module / Pattern | Upgraded To (Open-Source Repo) | Benefits Gained |
| :--- | :--- | :--- |
| `src/components/ui/GcpSideDrawer.jsx` | `@radix-ui/react-dialog` | Native focus-trap, `Esc`, nested-dialog safety, iOS scroll-lock while keeping `.gcp-drawer-*` API |
| `src/components/ui/Modal.jsx` | `@radix-ui/react-dialog` | Removed inline `<style>` and manual portal/keyboard handlers; full WAI-ARIA compliance |
| `src/components/ui/Tabs.jsx` | `@radix-ui/react-tabs` | Keyboard arrow navigation & ARIA roles on desktop while preserving mobile `<select>` (Rule #23) |
| `src/utils/exportBlogBriefPdf.js` | `@react-pdf/renderer` (`src/pdf/AtlasPdfKit.jsx`) | Declarative Flexbox PDF layout with automatic page breaks and `jsPDF` fallback |
| `src/utils/checkout/invoiceGenerator.js` | `@react-pdf/renderer` (`AtlasInvoiceDocument`) | Declarative Order Confirmation PDF with automatic `jsPDF` fallback for weekly protocol calendars |
| `src/utils/labels/packingListPdfGenerator.js`, `customsPackPdfGenerator.js`, `exportPriceSchedulePdf.js`, `doctorPdfGenerator.js`, `clinicalPdfEngine.js`, `ClinicProfileWorkspace`, `FinanceReporting`, `PhysicianProfileDrawer`, `PatientGeneticConsentModal`, `ClinicalDispensingLifecycleHub`, `ProtocolHeaderCharts`, `PDFGenerator`, `IncomingOrderAcknowledgmentModal`, `PatientWelcomePdfModal` | `@react-pdf/renderer` (`AtlasPdfKit`: `AtlasPackingListDocument`, `AtlasCustomsPackDocument`, `AtlasPriceScheduleDocument`, `AtlasDoctorProtocolDocument`, `AtlasPatientWelcomeDocument`, `AtlasGenericReportDocument`, `AtlasGeneticConsentDocument`) | 100% of clinical, institutional, consent, and QR welcome card PDFs migrated to declarative React-PDF with automatic `jsPDF` fallback |
| `src/pdf/pdfmeLabelRenderer.js`, `a4BatchPdfGenerator.js`, `vectorPdfEngine.js` | `@pdfme/generator` + `@pdfme/schemas` | Exact-millimeter declarative JSON label templates (`basePdf` in `mm` + native `qrcode` schema) exported alongside vector label pipeline |
| `src/components/shared/MedicalSupervisionModal.jsx`, `ContactPageClient.jsx`, `PublicInstitutionalInquiryDrawer.jsx`, `UserFormDrawer.jsx`, `Checkout.jsx` | `react-hook-form` + `canonicalFormResolver` (Zod) | Type-safe Zod schema validation via `canonicalFormResolver` across all 5 primary intake, admin, and checkout forms |
| `src/emails/*` (`WelcomeUserEmail`, `AdminNewUserAlertEmail`, `ClientConfirmationEmail`, `OrderNotificationEmail`) | `@react-email/render` (`AtlasEmailLayout`) | Complete declarative React Email suite (`renderAtlasEmail.js`) covering onboarding, admin alerts, client confirmations, and orders |
| 58 `Firestore-in-UI` components/templates migrated | `src/repositories/*` + `uiDataRepository.js` | Removed direct `firebase/firestore` imports from 58 UI files (94 → 36) and tightened CI ratchet to `<= 38` |
| `src/components/admin/AdminMarketingTab.jsx` & `src/components/prescription/preview/PrescriptionPreview.jsx` | `@tiptap/react` (`AtlasBlogEditor`) + HL7 FHIR R4 (`/api/fhir/export`) | Clinical Journal Tiptap/MDX authoring drawer in Admin & 1-click FHIR R4 bundle export in prescription preview |
| `scripts/audit-golden-rules.mjs` & `e2e/smoke.spec.mjs` | CI Ratchets + Playwright E2E Guards | Enforced `jsPDF`, `react-hot-toast`, and `Firestore-in-UI` ratchets + zero `pageerror` / `#public-unified-footer` E2E assertions |
| `src/app/lab/[code]/PublicLabResultClient.jsx` | `echarts` (`ClinicalBiomarkerRangeChart`) | Mounted interactive SVG biomarker range trajectory chart on quantitative NAD+ lab reports |
| `src/app/api/quotes/create/route.js` & `src/app/api/prescriptions/[code]/request-refill/route.js` | `@react-email/render` (`renderAtlasEmail`) | Wired React Email rendering into live B2B quotation and patient refill notification routes |
| `src/components/ui/UnifiedFiltersDrawer.jsx` | `vaul` (`GcpMobileSheet`) | Native swipe-to-dismiss mobile bottom sheet for catalog/portal filters on `<= 768px` |
| `src/services/NotificationService.jsx` & `src/app/GlobalClientWrapper.jsx` | `sonner` (`<GcpToaster />`) | Unified `NotificationService` and portal routes onto `sonner` toast notifications |
| `src/components/ui/TooltipWrapper.jsx` | `@radix-ui/react-tooltip` (`GcpTooltip`) | Upgraded legacy hover tooltip wrapper to accessible Radix Tooltip primitive |
| `src/components/product/layouts/PeptideDetail.jsx` & `RawApiDatasheetView.jsx` | `smiles-drawer` + `3dmol` (`PeptideStructureViewer`) | Interactive 2D chemical diagrams & 3D PDB/PubChem conformer models on peptide monographs |
| `src/app/labels/LabelsPageClient.jsx` | `@pdfme/ui` + `@pdfme/generator` (`PdfmeLabelDesignerDrawer`) | Visual drag-and-drop JSON label template studio persisted in Firestore |
| `src/lib/api/withApiHandler.js` | `rateLimit.js` + `reportError.js` | Sliding-window rate limiting (HTTP `429`) and PII-scrubbing Cloud Logging JSON |
| `src/app/GlobalClientWrapper.jsx` | `sonner` (`<GcpToaster />`) | Swipe-to-dismiss mobile-first toast notifications |

---

## 2. Prioritized Remaining Legacy Migration Backlog

### Priority 1 (High ROI — PDFs & Firestore)
1. **Remaining `jsPDF` generators → `src/pdf/AtlasPdfKit.jsx` (`@react-pdf/renderer`)**:
   - `src/utils/a4BatchPdfGenerator.js` (thermal/A4 label vector grid)
   - Component-embedded PDF modals (`PatientWelcomePdfModal.jsx`, `ProtocolPreviewModal.jsx`, `FinanceReporting.jsx`, `PhysicianProfileDrawer.jsx`, `ClinicProfileWorkspace.jsx`, etc.)
2. **36 remaining direct `Firestore-in-UI` imports (ratchet `<= 38`) → `useFirestoreCanonicalQuery.js` + `firestoreConverters.js` / `src/repositories/*`**:
   - Migrate remaining direct `firebase/firestore` calls inside `src/components/*` to bounded React Query hooks (`limit(50|100)`) backed by Zod `DataConverter`s.

### Priority 2 (Architecture — Tables, Forms, Emails)
3. **`src/components/ui/DataTable.jsx` (73 KB) → `useAtlasTableEngine.js` (`@tanstack/react-table`)**:
   - Replace manual sorting/filtering/pagination loops with TanStack Table v8 while keeping `.gcp-table-container` mobile cards.
4. **Legacy forms → `canonicalFormResolver(schema)` (`@hookform/resolvers/zod`)**:
   - Unify client form validation with `src/schemas/canonicalSchemas.js`.
5. **Legacy HTML email strings in `functions/emailTemplates` → `src/emails/AtlasEmailLayout.js` (`@react-email/render`)**:
   - Migrate remaining raw HTML template strings to declarative React Email components.

### Priority 3 (CSS Consolidation)
6. **Legacy CSS sheets (`mobile.css`, `sections.css`, `publicDesignSystem.css`)**:
   - Incrementally retire duplicated button, spacing, and card rules in favor of `src/styles/gcp-m3-tokens.css` and `src/styles/gcp-primitives.css`.


## Fase 5 — Cierre de Adopción (2026-12-15)
- `GcpCommandPalette` (`cmdk`, atajo `⌘K` / `Ctrl+K`) montado en `src/components/shell/PanelShell.jsx` para navegar entre módulos y abrir Atlas AI en cualquier portal.
- Último email HTML manual en Next.js API (`/api/payables/[token]/otp/route.js`) migrado a `PayablesOtpEmail` / `renderPayablesOtpEmail` (`@react-email/render`).
- Adaptador canónico `src/lib/toast.js` sobre `sonner` creado y adoptado en 36 componentes de `shared/`, `doctor/`, `prescription/` y `patient/` (`react-hot-toast` ratchet reducido de `303` → `267`).
- `Firestore-in-UI` reducido de `36` → `22` archivos mediante `src/repositories/uiDataRepository.js` (ratchet ajustado a `<= 22`).
