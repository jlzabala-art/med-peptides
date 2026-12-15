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
| `src/utils/labels/packingListPdfGenerator.js`, `customsPackPdfGenerator.js`, `exportPriceSchedulePdf.js`, `doctorPdfGenerator.js`, `clinicalPdfEngine.js` | `@react-pdf/renderer` (`AtlasPackingListDocument`, `AtlasCustomsPackDocument`, `AtlasPriceScheduleDocument`, `AtlasDoctorProtocolDocument`, `AtlasPatientWelcomeDocument`) | Declarative packing list, customs datasheet, price schedule, and clinical protocol dossier PDFs with `jsPDF` fallback |
| `src/components/ui/DataTable.jsx` | `@tanstack/react-table` (`useAtlasTableEngine.js` v9) | TanStack Table v9.3.1 sorting/row-model engine synchronized with existing virtualized & mobile card UI |
| `src/components/shared/MedicalSupervisionModal.jsx` & `src/app/contact/ContactPageClient.jsx` | `react-hook-form` + `canonicalFormResolver` (Zod) | Type-safe Zod schema validation via `canonicalFormResolver` and repository-backed / API submission |
| `src/emails/*` (`WelcomeUserEmail`, `AdminNewUserAlertEmail`, `ClientConfirmationEmail`, `OrderNotificationEmail`) | `@react-email/render` (`AtlasEmailLayout`) | Complete declarative React Email suite (`renderAtlasEmail.js`) covering onboarding, admin alerts, client confirmations, and orders |
| 58 `Firestore-in-UI` components/templates migrated | `src/repositories/*` + `uiDataRepository.js` | Removed direct `firebase/firestore` imports from 58 UI files (94 → 36) and tightened CI ratchet to `<= 38` |
| `src/templates/BlogPostPage.jsx` | `@tiptap/react` + MDX (`AtlasMdxRenderer`) | Mounted `AtlasMdxRenderer` for rich MDX/Markdown clinical journal articles |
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
