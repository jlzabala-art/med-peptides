/**
 * src/lib/quotations/sampleQuoteRecord.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Anonymized, illustrative commercial proposal record safe to share with
 * prospective partners and suppliers (e.g., demonstrating proposal UX & QA Pack
 * presentation). Contains ZERO real client names, contacts, selling prices,
 * or internal margins.
 */

export const SAMPLE_QUOTE_ID = 'QT-SAMPLE-202701';

export const SAMPLE_QUOTE_RECORD = {
  recordId: SAMPLE_QUOTE_ID,
  recordType: 'active_quote',
  typeLabel: 'Sample Proposal',
  status: 'active',
  statusLabel: 'Active Sample',
  isOfficialQuote: false,
  clientSlug: 'sample',
  date: '2026-12-28',
  validUntil: '2027-03-28',
  supplierName: 'Lotusland Limited',
  commercialTerms: {
    incoterm: 'EXW (Ex-Works)',
    paymentTerms: '100% upon PO issuance (illustrative terms)',
  },
  client: {
    companyName: 'Sample Pharmacy Partner LLC (Demo)',
    contactName: 'Procurement & QA Team',
    contactEmail: '',
    trn: 'DEMO-000000000',
    paymentTerms: '100% upon PO issuance (illustrative terms)',
  },
  items: [
    { itemNumber: 1, apiName: 'Cartalax', casNumber: '85806-95-7', grade: '≥99% RP-HPLC', therapeuticClass: 'Cartilage Bioregulator', quantityGrams: 10, unitPriceUSD: 100.0, lineTotalUSD: 1000.0 },
    { itemNumber: 2, apiName: 'Thymogen', casNumber: '122933-59-9', grade: '≥99% RP-HPLC', therapeuticClass: 'Immune Bioregulator', quantityGrams: 10, unitPriceUSD: 100.0, lineTotalUSD: 1000.0 },
    { itemNumber: 3, apiName: 'Testagen', casNumber: '1026993-38-3', grade: '≥99% RP-HPLC', therapeuticClass: 'Endocrine Bioregulator', quantityGrams: 10, unitPriceUSD: 100.0, lineTotalUSD: 1000.0 },
    { itemNumber: 4, apiName: 'Cardiogen', casNumber: '857267-11-9', grade: '≥99% RP-HPLC', therapeuticClass: 'Cardiovascular Bioregulator', quantityGrams: 10, unitPriceUSD: 100.0, lineTotalUSD: 1000.0 },
    { itemNumber: 5, apiName: 'Thymulin', casNumber: '63958-90-7', grade: '≥98% RP-HPLC', therapeuticClass: 'Thymic Nonapeptide', quantityGrams: 10, unitPriceUSD: 100.0, lineTotalUSD: 1000.0 },
    { itemNumber: 6, apiName: 'PEG-MGF', casNumber: '108174-48-7', grade: '≥98% RP-HPLC', therapeuticClass: 'Growth Factor Peptide', quantityGrams: 5, unitPriceUSD: 100.0, lineTotalUSD: 500.0 },
    { itemNumber: 7, apiName: 'SNAP-8', casNumber: '868844-74-0', grade: '≥98% RP-HPLC', therapeuticClass: 'Dermal Peptide', quantityGrams: 10, unitPriceUSD: 100.0, lineTotalUSD: 1000.0 },
  ],
  totalQuantityGrams: 65,
  grandTotalUSD: 6500.0,
};
