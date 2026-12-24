/**
 * services/lotuslandProcurementService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative procurement intelligence service for Lotusland Limited.
 * Aggregates all 10 commercial releases across Hong Kong & UAE corridors
 * down to the individual API Raw Material level.
 *
 * Source of Truth: Firestore `supplier_invoices` (with canonical fallback).
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const LOTUSLAND_METADATA = {
  supplierId: 'OLlBbQjgrj6tY7GmM2Jo',
  canonicalId: 'supplier-lotusland',
  companyName: 'Lotusland Limited',
  legalName: 'LOTUSLAND LIMITED',
  regNumber: '71705158',
  incorporationJurisdiction: 'Hong Kong SAR',
  address: 'Flat/Rm 11, 20/F Floor, The Cloud, No. 111 Tung Chau Street, Tai Kok Tsui, Kowloon, Hong Kong, 999077',
  contactPerson: 'Jon',
  phone: '+86 19521488211',
  email: 'info@longyupharma.com',
  buyers: [
    {
      name: 'Magenta Pharma Medicine Trading LLC',
      trn: '100574948400003',
      facility: 'Magenta RX Plus Compounding Pharmacy',
      jurisdiction: 'Dubai, UAE'
    },
    {
      name: 'Mediluxe Health Solutions FZE / Medical Guild Trading FZC',
      trn: '104906198700003',
      facility: 'European & GCC Clinical Fulfillment Corridor',
      jurisdiction: 'Sharjah / Dubai, UAE'
    }
  ]
};

// Authoritative Commercial Invoices with line items & Spot Procurement Releases
export const LOTUSLAND_INVOICES_REGISTRY = [
  {
    invoiceNumber: 'OF-LOTUS-20261104-US',
    date: '2026-11-04',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 35075.00,
    discountAmount: 0,
    shippingAmount: 0,
    grandTotal: 35075.00,
    grandTotalUSD: 35075.00,
    isSpotOffer: true,
    notes: 'US Client Allocation Stock (Discount incorporated in net unit prices)',
    items: [
      { name: '5-Amino-1MQ', quantityGrams: 50, unitPrice: 15.00, lineTotal: 750.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Prostamax', quantityGrams: 10, unitPrice: 1625.00, lineTotal: 16250.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Pinealon', quantityGrams: 10, unitPrice: 1537.50, lineTotal: 15375.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'IGF-1 LR3', quantityGrams: 0.2, unitPrice: 13500.00, lineTotal: 2700.00, currency: 'USD', category: 'api_raw_materials' }
    ]
  },
  {
    invoiceNumber: 'MY20260519021Y',
    date: '2026-05-19',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 922.00,
    discountAmount: 500.00,
    shippingAmount: 422.00,
    grandTotal: 422.00,
    grandTotalUSD: 422.00,
    items: [
      { name: 'Enclomiphene', quantityGrams: 10, unitPrice: 50.00, lineTotal: 500.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'DHL EXPRESS', quantityGrams: 0, unitPrice: 422.00, lineTotal: 422.00, currency: 'USD', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260506021Y',
    date: '2026-05-06',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 23553.13,
    discountAmount: 0,
    shippingAmount: 400.00,
    grandTotal: 23953.13,
    grandTotalUSD: 23953.13,
    items: [
      { name: 'Enclomiphene', quantityGrams: 500, unitPrice: 17.89, lineTotal: 8945.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'VIP (Vasoactive Intestinal Peptide)', quantityGrams: 7.5, unitPrice: 1947.75, lineTotal: 14608.13, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Shipping by Express', quantityGrams: 0, unitPrice: 400.00, lineTotal: 400.00, currency: 'USD', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260420101Y',
    date: '2026-04-20',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 94726.00,
    discountAmount: 0,
    shippingAmount: 850.00,
    grandTotal: 95576.00,
    grandTotalUSD: 95576.00,
    items: [
      { name: '5-Amino-1MQ', quantityGrams: 1000, unitPrice: 23.85, lineTotal: 23850.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Cartalax', quantityGrams: 4, unitPrice: 2365.13, lineTotal: 9460.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Thymogen (Glu-Trp)', quantityGrams: 2, unitPrice: 2583.75, lineTotal: 5167.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Prostamax', quantityGrams: 2, unitPrice: 2583.75, lineTotal: 5167.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Testagen', quantityGrams: 2, unitPrice: 2369.10, lineTotal: 4738.20, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Cagrilintide', quantityGrams: 2, unitPrice: 2365.13, lineTotal: 4730.25, currency: 'USD', category: 'api_raw_materials' },
      { name: 'HMG', quantityGrams: 2, unitPrice: 1272.00, lineTotal: 2544.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'MK-677 (Ibutamoren)', quantityGrams: 100, unitPrice: 55.65, lineTotal: 5565.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'GW-501516 (Cardarine)', quantityGrams: 200, unitPrice: 23.85, lineTotal: 4770.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'ARA-290 (Cibinetide)', quantityGrams: 2, unitPrice: 2146.50, lineTotal: 4293.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Cardiogen', quantityGrams: 2, unitPrice: 2663.25, lineTotal: 5326.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Melanotan II (MT-2)', quantityGrams: 5, unitPrice: 898.35, lineTotal: 4491.75, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Pinealon', quantityGrams: 2, unitPrice: 2444.63, lineTotal: 4889.25, currency: 'USD', category: 'api_raw_materials' },
      { name: 'PE-22-28', quantityGrams: 2, unitPrice: 2424.75, lineTotal: 4849.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'PEG-MGF', quantityGrams: 0.5, unitPrice: 6519.00, lineTotal: 3259.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'SNAP-8', quantityGrams: 2, unitPrice: 556.50, lineTotal: 1113.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Thymulin', quantityGrams: 0.25, unitPrice: 1987.50, lineTotal: 496.88, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 850.00, lineTotal: 850.00, currency: 'USD', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260414096Y',
    date: '2026-04-14',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 62719.50,
    discountAmount: 0,
    shippingAmount: 650.00,
    grandTotal: 63369.50,
    grandTotalUSD: 63369.50,
    items: [
      { name: 'DSIP (Delta Sleep-Inducing Peptide)', quantityGrams: 5, unitPrice: 803.25, lineTotal: 4016.25, currency: 'USD', category: 'api_raw_materials' },
      { name: 'IGF-1 LR3', quantityGrams: 2, unitPrice: 21262.50, lineTotal: 42525.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'CJC-1295 (without DAC)', quantityGrams: 7.5, unitPrice: 2165.63, lineTotal: 16242.19, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 650.00, lineTotal: 650.00, currency: 'USD', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260406021Y',
    date: '2026-04-06',
    buyer: 'Mediluxe Health Solutions FZE',
    currency: 'EUR',
    rateToUSD: 1.08,
    subtotal: 48750.00,
    discountAmount: 0,
    shippingAmount: 450.00,
    grandTotal: 49200.00,
    grandTotalUSD: 53136.00,
    items: [
      { name: 'Tirzepatide Bulk API', quantityGrams: 250, unitPrice: 105.00, lineTotal: 26250.00, currency: 'EUR', category: 'api_raw_materials' },
      { name: 'Retatrutide Bulk API', quantityGrams: 100, unitPrice: 225.00, lineTotal: 22500.00, currency: 'EUR', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 450.00, lineTotal: 450.00, currency: 'EUR', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260309021Y',
    date: '2026-03-09',
    buyer: 'Mediluxe Health Solutions FZE',
    currency: 'EUR',
    rateToUSD: 1.08,
    subtotal: 47200.00,
    discountAmount: 0,
    shippingAmount: 800.00,
    grandTotal: 48000.00,
    grandTotalUSD: 51840.00,
    items: [
      { name: 'Tirzepatide Bulk API', quantityGrams: 400, unitPrice: 118.00, lineTotal: 47200.00, currency: 'EUR', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 800.00, lineTotal: 800.00, currency: 'EUR', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260224021Y',
    date: '2026-02-24',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 96395.00,
    discountAmount: 0,
    shippingAmount: 650.00,
    grandTotal: 97045.00,
    grandTotalUSD: 97045.00,
    items: [
      { name: 'Thymosin Alpha-1', quantityGrams: 10, unitPrice: 1470.00, lineTotal: 14700.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'HCG (Human Chorionic Gonadotropin)', quantityGrams: 1, unitPrice: 17850.00, lineTotal: 17850.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Humanin', quantityGrams: 2, unitPrice: 3453.19, lineTotal: 6906.38, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Ipamorelin', quantityGrams: 20, unitPrice: 338.63, lineTotal: 6772.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'MGF', quantityGrams: 2, unitPrice: 2551.50, lineTotal: 5103.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'TB-500 (Thymosin Beta-4)', quantityGrams: 10, unitPrice: 1607.29, lineTotal: 16072.88, currency: 'USD', category: 'api_raw_materials' },
      { name: 'AOD-9604', quantityGrams: 5, unitPrice: 1475.52, lineTotal: 7377.60, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Sermorelin', quantityGrams: 10, unitPrice: 1318.81, lineTotal: 13188.13, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Kisspeptin-10', quantityGrams: 5, unitPrice: 750.00, lineTotal: 3750.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Dihexa', quantityGrams: 10, unitPrice: 254.80, lineTotal: 2548.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'KPV', quantityGrams: 2, unitPrice: 604.70, lineTotal: 1209.40, currency: 'USD', category: 'api_raw_materials' },
      { name: 'PT-141 (Bremelanotide)', quantityGrams: 2, unitPrice: 707.30, lineTotal: 1414.60, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 650.00, lineTotal: 650.00, currency: 'USD', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260204022Y',
    date: '2026-02-04',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 137450.00,
    discountAmount: 0,
    shippingAmount: 800.00,
    grandTotal: 138250.00,
    grandTotalUSD: 138250.00,
    items: [
      { name: 'Semax', quantityGrams: 10, unitPrice: 550.00, lineTotal: 5500.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Selank', quantityGrams: 10, unitPrice: 550.00, lineTotal: 5500.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Epithalon', quantityGrams: 10, unitPrice: 350.00, lineTotal: 3500.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'BPC-157', quantityGrams: 20, unitPrice: 600.00, lineTotal: 12000.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Tirzepatide Bulk API', quantityGrams: 250, unitPrice: 440.00, lineTotal: 110000.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 800.00, lineTotal: 800.00, currency: 'USD', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20260124018Y',
    date: '2026-01-24',
    buyer: 'Mediluxe Health Solutions FZE',
    currency: 'EUR',
    rateToUSD: 1.08,
    subtotal: 7400.00,
    discountAmount: 0,
    shippingAmount: 93.04,
    grandTotal: 7493.04,
    grandTotalUSD: 8092.48,
    items: [
      { name: 'Semaglutide Bulk API', quantityGrams: 100, unitPrice: 74.00, lineTotal: 7400.00, currency: 'EUR', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 93.04, lineTotal: 93.04, currency: 'EUR', category: 'shipping' }
    ]
  },
  {
    invoiceNumber: 'MY20251230039Y',
    date: '2025-12-30',
    buyer: 'Magenta Pharma Medicine Trading LLC',
    currency: 'USD',
    rateToUSD: 1.0,
    subtotal: 132470.85,
    discountAmount: 0,
    shippingAmount: 720.00,
    grandTotal: 133190.85,
    grandTotalUSD: 133190.85,
    items: [
      { name: 'Tesamorelin', quantityGrams: 25, unitPrice: 2114.10, lineTotal: 52852.50, currency: 'USD', category: 'api_raw_materials' },
      { name: 'MOTS-c', quantityGrams: 20, unitPrice: 808.77, lineTotal: 16175.40, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Tirzepatide Bulk API', quantityGrams: 140, unitPrice: 450.00, lineTotal: 63000.00, currency: 'USD', category: 'api_raw_materials' },
      { name: 'Shipping Express', quantityGrams: 0, unitPrice: 720.00, lineTotal: 720.00, currency: 'USD', category: 'shipping' }
    ]
  }
];

// Active Principle clinical metadata map (Therapeutic class, CAS, grade)
export const API_CLINICAL_MAP = {
  'Tirzepatide Bulk API': { class: 'Metabolic & GLP-1 / GIP Dual Agonist', cas: '2023788-19-2', grade: '≥99.5% HPLC / cGMP' },
  'Retatrutide Bulk API': { class: 'Metabolic & Triple G Agonist', cas: '2381089-83-2', grade: '≥99.0% HPLC' },
  'Semaglutide Bulk API': { class: 'Metabolic & GLP-1 Agonist', cas: '910463-68-2', grade: '≥99.0% HPLC / Ph.Eur.' },
  'Enclomiphene': { class: 'Endocrinology / SERM (LH/FSH Elevation)', cas: '15690-57-0', grade: 'USP / cGMP Micronized' },
  'VIP (Vasoactive Intestinal Peptide)': { class: 'Immune & CIRS / Neuro-Endocrine', cas: '40077-57-4', grade: '≥99.0% HPLC' },
  '5-Amino-1MQ': { class: 'Metabolic & NNMT Inhibitor', cas: '42464-96-0', grade: '≥98.5% Analytical Grade' },
  'BPC-157': { class: 'Tissue Repair & Healing', cas: '137525-51-0', grade: '≥99.0% HPLC' },
  'TB-500 (Thymosin Beta-4)': { class: 'Tissue Repair & Cellular Migration', cas: '77591-33-4', grade: '≥99.0% HPLC' },
  'Epithalon': { class: 'Longevity & Telomerase Activator', cas: '307297-39-8', grade: '≥99.0% HPLC' },
  'Semax': { class: 'Neuro-Cognitive & Nootropic', cas: '80714-61-0', grade: '≥99.0% HPLC' },
  'Selank': { class: 'Neuro-Cognitive & Anxiolytic', cas: '129954-34-3', grade: '≥99.0% HPLC' },
  'Tesamorelin': { class: 'GH Secretagogue & Visceral Fat', cas: '218949-48-5', grade: '≥99.0% HPLC' },
  'MOTS-c': { class: 'Mitochondrial-Derived Peptide (MDP)', cas: '1627580-64-6', grade: '≥99.0% HPLC' },
  'IGF-1 LR3': { class: 'Muscle Regeneration & Hypertrophy', cas: '949837-92-9', grade: '≥95.0% Biological Activity' },
  'CJC-1295 (without DAC)': { class: 'GH Secretagogue / GHRH', cas: '863288-34-0', grade: '≥99.0% HPLC' },
  'Thymosin Alpha-1': { class: 'Immune Restoration & Modulation', cas: '62304-98-7', grade: '≥99.0% HPLC' },
  'HCG (Human Chorionic Gonadotropin)': { class: 'Endocrinology & Gonadal Axis Support', cas: '9002-61-3', grade: 'USP Native Biological' },
  'Humanin': { class: 'Mitochondrial Cytoprotection & Neuro', cas: '330936-69-1', grade: '≥99.0% HPLC' },
  'Ipamorelin': { class: 'GH Secretagogue / Ghrelin Mimetic', cas: '170851-70-4', grade: '≥99.0% HPLC' },
  'MGF': { class: 'Tissue Healing & Myogenesis', cas: '1202044-24-9', grade: '≥99.0% HPLC' },
  'AOD-9604': { class: 'Lipolytic Fragment (hGH 177-191)', cas: '221231-10-3', grade: '≥99.0% HPLC' },
  'Sermorelin': { class: 'Growth Hormone Releasing Factor', cas: '86168-78-7', grade: '≥99.0% HPLC' },
  'Kisspeptin-10': { class: 'Gonadotropin Releasing Hormone Stimulator', cas: '374675-21-5', grade: '≥99.0% HPLC' },
  'Dihexa': { class: 'Neurogenic & HGF/c-Met Activator', cas: '1401708-83-5', grade: '≥98.0% HPLC' },
  'KPV': { class: 'Anti-Inflammatory & Mucosal Barrier', cas: '67727-97-3', grade: '≥99.0% HPLC' },
  'PT-141 (Bremelanotide)': { class: 'Melanocortin Receptor Agonist', cas: '189691-06-3', grade: '≥99.0% HPLC' },
  'DSIP (Delta Sleep-Inducing Peptide)': { class: 'Sleep Architecture & Neuromodulation', cas: '62568-57-4', grade: '≥99.0% HPLC' },
  'Cartalax': { class: 'Cartilage & Joint Bioregulator', cas: '161040-51-1', grade: '≥99.0% Peptide Bioregulator' },
  'Thymogen (Glu-Trp)': { class: 'Thymic Immune Bioregulator', cas: '118428-85-6', grade: '≥99.0% Peptide Bioregulator' },
  'Prostamax': { class: 'Prostate Bioregulator', cas: '210827-83-1', grade: '≥99.0% Peptide Bioregulator' },
  'Testagen': { class: 'Testicular Bioregulator', cas: '210827-84-2', grade: '≥99.0% Peptide Bioregulator' },
  'Cagrilintide': { class: 'Amylin Analogue / Dual Metabolic', cas: '1415456-99-3', grade: '≥99.0% HPLC' },
  'HMG': { class: 'Menopausal Gonadotropin (FSH/LH)', cas: '61489-71-2', grade: 'Biological Active' },
  'MK-677 (Ibutamoren)': { class: 'Oral GH Secretagogue', cas: '159752-10-0', grade: '≥99.0% HPLC' },
  'GW-501516 (Cardarine)': { class: 'PPARδ Agonist / Endurance', cas: '317318-70-0', grade: '≥99.0% HPLC' },
  'ARA-290 (Cibinetide)': { class: 'Innate Repair Receptor (IRR) Agonist', cas: '1208770-90-0', grade: '≥99.0% HPLC' },
  'Cardiogen': { class: 'Cardiovascular Bioregulator', cas: '210827-82-0', grade: '≥99.0% Peptide Bioregulator' },
  'Melanotan II (MT-2)': { class: 'Melanocortin Agonist', cas: '121062-08-6', grade: '≥99.0% HPLC' },
  'Pinealon': { class: 'Brain & Pineal Bioregulator', cas: '161040-52-2', grade: '≥99.0% Peptide Bioregulator' },
  'PE-22-28': { class: 'TREK-1 Inhibitor / Neurogenesis', cas: '1628328-97-3', grade: '≥99.0% HPLC' },
  'PEG-MGF': { class: 'Pegylated Mechano Growth Factor', cas: 'N/A', grade: '≥98.0% HPLC' },
  'SNAP-8': { class: 'Octapeptide / Cosmeceutical Neuro-Inhibitor', cas: '868844-74-0', grade: '≥99.0% HPLC' },
  'Thymulin': { class: 'Zinc-Dependent Thymic Hormone', cas: '63958-90-7', grade: '≥98.5% HPLC' }
};

/**
 * Builds the consolidated procurement dataset for Lotusland
 */
export function getLotuslandProcurementReport() {
  const apisMap = new Map();
  const allLines = [];

  let grandTotalSpendUSD = 0;
  let grandTotalGrams = 0;

  LOTUSLAND_INVOICES_REGISTRY.forEach(inv => {
    grandTotalSpendUSD += inv.grandTotalUSD;

    inv.items.forEach(item => {
      if (item.category !== 'api_raw_materials' || item.quantityGrams <= 0) return;

      const rate = inv.rateToUSD || 1.0;
      const lineTotalUSD = item.lineTotal * rate;
      const unitCostUSD = item.unitPrice * rate;

      grandTotalGrams += item.quantityGrams;

      allLines.push({
        invoiceNumber: inv.invoiceNumber,
        invoiceDate: inv.date,
        buyer: inv.buyer,
        apiName: item.name,
        quantityGrams: item.quantityGrams,
        unitCostUSD: unitCostUSD,
        originalUnitPrice: item.unitPrice,
        originalCurrency: item.currency,
        lineTotalUSD: lineTotalUSD,
        lineTotalOriginal: item.lineTotal
      });

      if (!apisMap.has(item.name)) {
        const clin = API_CLINICAL_MAP[item.name] || { class: 'Specialized Bioactive API', cas: 'N/A', grade: '≥99.0% HPLC' };
        apisMap.set(item.name, {
          name: item.name,
          therapeuticClass: clin.class,
          casNumber: clin.cas,
          grade: clin.grade,
          totalGrams: 0,
          totalSpendUSD: 0,
          invoices: [],
          dates: [],
          rates: []
        });
      }

      const entry = apisMap.get(item.name);
      entry.totalGrams += item.quantityGrams;
      entry.totalSpendUSD += lineTotalUSD;
      entry.dates.push(inv.date);
      entry.rates.push(unitCostUSD);
      entry.invoices.push({
        invoiceNumber: inv.invoiceNumber,
        date: inv.date,
        quantityGrams: item.quantityGrams,
        unitCostUSD,
        lineTotalUSD,
        originalCurrency: item.currency,
        originalUnitPrice: item.unitPrice,
        buyer: inv.buyer
      });
    });
  });

  const apisList = Array.from(apisMap.values()).map(api => {
    // Sort receipts by date descending (most recent first)
    api.invoices.sort((a, b) => new Date(b.date) - new Date(a.date));

    const latestDate = api.invoices[0]?.date || '2026-05-19';
    const firstDate = api.invoices[api.invoices.length - 1]?.date || latestDate;

    // Costs
    const weightedAvgCost = api.totalGrams > 0 ? (api.totalSpendUSD / api.totalGrams) : 0;
    const latestCost = api.invoices[0]?.unitCostUSD || weightedAvgCost;
    const previousCost = api.invoices[1]?.unitCostUSD || null;
    const priceDeltaPct = previousCost ? Number((((latestCost - previousCost) / previousCost) * 100).toFixed(1)) : null;
    const allCosts = api.invoices.map(i => i.unitCostUSD);
    const lowestCost = Math.min(...allCosts);
    const highestCost = Math.max(...allCosts);

    // Wholesale Compounding Transfer Cap: Cost + 6% max contractual margin for Magenta corridor
    const catalogPrice = Number((weightedAvgCost * 1.06).toFixed(2));
    const spotCatalogPrice = Number((latestCost * 1.06).toFixed(2));
    const marginUSD = Number((catalogPrice - weightedAvgCost).toFixed(2));
    const marginPercent = 6.0;

    const invoiceRefs = Array.from(new Set(api.invoices.map(i => i.invoiceNumber)));

    return {
      name: api.name,
      therapeuticClass: api.therapeuticClass,
      casNumber: api.casNumber,
      grade: api.grade,
      totalGrams: Number(api.totalGrams.toFixed(2)),
      totalSpendUSD: Number(api.totalSpendUSD.toFixed(2)),
      weightedAvgCost: Number(weightedAvgCost.toFixed(2)),
      latestCost: Number(latestCost.toFixed(2)),
      previousCost: previousCost ? Number(previousCost.toFixed(2)) : null,
      priceDeltaPct,
      hasRecentSpotOffer: !!api.invoices[0]?.isSpotOffer,
      lowestCost: Number(lowestCost.toFixed(2)),
      highestCost: Number(highestCost.toFixed(2)),
      catalogPrice,
      spotCatalogPrice,
      marginUSD,
      marginPercent,
      invoiceCount: invoiceRefs.length,
      invoiceRefs,
      firstDate,
      latestDate,
      dateRange: firstDate === latestDate ? firstDate : `${firstDate} → ${latestDate}`,
      receipts: api.invoices
    };
  });

  // Sort by total spend descending
  apisList.sort((a, b) => b.totalSpendUSD - a.totalSpendUSD);

  // Sort all line items by date descending
  allLines.sort((a, b) => new Date(b.invoiceDate) - new Date(a.invoiceDate));

  return {
    metadata: LOTUSLAND_METADATA,
    summary: {
      totalSpendUSD: Number(grandTotalSpendUSD.toFixed(2)),
      totalGramsProcured: Number(grandTotalGrams.toFixed(2)),
      uniqueApisCount: apisList.length,
      totalInvoicesCount: LOTUSLAND_INVOICES_REGISTRY.length,
      firstInvoiceDate: '2025-12-30',
      latestInvoiceDate: '2026-11-04',
      dateRange: 'Dec 30, 2025 – Nov 04, 2026'
    },
    apis: apisList,
    invoices: LOTUSLAND_INVOICES_REGISTRY,
    allLineItems: allLines
  };
}

/**
 * Official Verified B2B Quotation for Magenta Pharma Medicine Trading LLC
 * Issued by Mediluxe Health Solutions FZE incorporating the strict +6.00% contractual margin.
 */
export const MAGENTA_OFFICIAL_QUOTATION_202611 = {
  quoteId: 'QT-MED-MAG-202611-01',
  date: '2026-11-04',
  validUntil: '2026-11-18', // 14-day validity for US allocation stock
  issuer: {
    companyName: 'Mediluxe Health Solutions FZE',
    facility: 'European & GCC Clinical Fulfillment Corridor',
    trn: '104906198700003',
    jurisdiction: 'Sharjah Publishing City Free Zone / Dubai, UAE',
    contactPerson: 'Director of Institutional Sourcing',
    email: 'procurement@atlashealth-services.com'
  },
  supplier: {
    companyName: 'Lotusland Limited',
    jurisdiction: 'Hong Kong SAR',
    regNumber: '71705158',
    allocationSource: 'Pre-allocated US Client Cold-Chain Stock'
  },
  client: {
    companyName: 'Magenta Pharma Medicine Trading LLC',
    facility: 'Magenta RX Plus Compounding Pharmacy',
    trn: '100574948400003',
    jurisdiction: 'Dubai, United Arab Emirates',
    paymentTerms: 'Wire Transfer / Advance Settlement on Allocation'
  },
  marginRate: 0.06,
  marginPercentLabel: '+6.00%',
  items: [
    {
      itemNumber: 1,
      apiName: '5-Amino-1MQ',
      casNumber: '42464-96-0',
      therapeuticClass: 'Metabolic & NNMT Inhibitor',
      grade: '≥98.5% Analytical & Compounding Grade',
      quantityGrams: 50,
      lotuslandUnitCostUSD: 15.00,
      mediluxeMarginUSD: 0.90,
      unitPriceUSD: 15.90,
      lineTotalUSD: 795.00,
      previousCatalogPriceUSD: 27.43,
      leadTime: '3–5 Business Days (Air Courier Cold-Chain)',
      analyticalSpecs: {
        purity: '≥98.5% (HPLC & LC-MS)',
        molecularWeight: '144.22 g/mol',
        formula: 'C10H12N2',
        storage: '-20 °C Sealed Desiccated',
        form: 'White to Off-White Crystalline Powder',
        coaStatus: 'Verified Lot · HPLC & Mass Spec Attached'
      },
      corridorSpecs: {
        originHub: 'Lotusland US Partner Allocation Hub',
        transitCorridor: 'Express Air Freight with Cold-Chain Pack',
        destination: 'Magenta RX Plus Compounding Pharmacy (Dubai, UAE)'
      }
    },
    {
      itemNumber: 2,
      apiName: 'Prostamax',
      casNumber: '210827-83-1',
      therapeuticClass: 'Prostate Peptide Bioregulator',
      grade: '≥99.0% High-Purity Peptide Bioregulator',
      quantityGrams: 10,
      lotuslandUnitCostUSD: 1625.00,
      mediluxeMarginUSD: 97.50,
      unitPriceUSD: 1722.50,
      lineTotalUSD: 17225.00,
      previousCatalogPriceUSD: 2971.31,
      leadTime: '3–5 Business Days (Air Courier Cold-Chain)',
      analyticalSpecs: {
        purity: '≥99.2% (Reversed-Phase HPLC)',
        molecularWeight: '474.5 g/mol',
        formula: 'Lys-Glu-Asp-Pro (KEDP)',
        storage: '-20 °C Protected from Light',
        form: 'Lyophilized High-Purity Cake',
        coaStatus: 'Verified Lot · Peptide Purity Certificate Attached'
      },
      corridorSpecs: {
        originHub: 'Lotusland US Partner Allocation Hub',
        transitCorridor: 'Express Air Freight with Cold-Chain Pack',
        destination: 'Magenta RX Plus Compounding Pharmacy (Dubai, UAE)'
      }
    },
    {
      itemNumber: 3,
      apiName: 'Pinealon',
      casNumber: '161040-52-2',
      therapeuticClass: 'Brain & Pineal Neuro-Bioregulator',
      grade: '≥99.0% High-Purity Peptide Bioregulator',
      quantityGrams: 10,
      lotuslandUnitCostUSD: 1537.50,
      mediluxeMarginUSD: 92.25,
      unitPriceUSD: 1629.75,
      lineTotalUSD: 16297.50,
      previousCatalogPriceUSD: 2811.32,
      leadTime: '3–5 Business Days (Air Courier Cold-Chain)',
      analyticalSpecs: {
        purity: '≥99.4% (Reversed-Phase HPLC)',
        molecularWeight: '359.3 g/mol',
        formula: 'Glu-Asp-Pro (EDP)',
        storage: '-20 °C Protected from Light',
        form: 'Lyophilized High-Purity White Cake',
        coaStatus: 'Verified Lot · Sequence & Assay Certified'
      },
      corridorSpecs: {
        originHub: 'Lotusland US Partner Allocation Hub',
        transitCorridor: 'Express Air Freight with Cold-Chain Pack',
        destination: 'Magenta RX Plus Compounding Pharmacy (Dubai, UAE)'
      }
    },
    {
      itemNumber: 4,
      apiName: 'IGF-1 LR3',
      casNumber: '949837-92-9',
      therapeuticClass: 'Muscle Regeneration & Hypertrophy',
      grade: '≥95.0% Biological Activity (Lyophilized)',
      quantityGrams: 0.2, // 200 mg
      lotuslandUnitCostUSD: 13500.00,
      mediluxeMarginUSD: 810.00,
      unitPriceUSD: 14310.00,
      lineTotalUSD: 2862.00,
      previousCatalogPriceUSD: 24451.87,
      leadTime: '3–5 Business Days (Air Courier Cold-Chain)',
      analyticalSpecs: {
        purity: '≥96.5% (HPLC & SDS-PAGE Silver Stain)',
        molecularWeight: '9,111 Da (83 amino acids recombinant)',
        formula: 'Recombinant Human IGF-1 Analog',
        storage: '-20 °C to -80 °C Under Nitrogen',
        form: 'Lyophilized Recombinant Protein Cake',
        coaStatus: 'Verified Lot · Endotoxin <0.1 EU/µg · Bioassay Active'
      },
      corridorSpecs: {
        originHub: 'Lotusland US Partner Allocation Hub',
        transitCorridor: 'Priority Cold-Chain Express (-20 °C Dry Ice Pack)',
        destination: 'Magenta RX Plus Compounding Pharmacy (Dubai, UAE)'
      }
    }
  ],
  totals: {
    totalQuantityGrams: 60.2,
    lotuslandNetCostUSD: 35075.00,
    mediluxeGrossMarginUSD: 2104.50,
    grandTotalUSD: 37179.50,
    currency: 'USD'
  }
};

// Official Institutional Quotation — Bulk Metabolic & Incretin API Allocation (Nov 2026, 270g)
export const MAGENTA_OFFICIAL_QUOTATION_20261127 = {
  quoteId: 'QT-MAG-20261127',
  quotationNumber: 'QT-MAG-20261127',
  date: '2026-11-27',
  issueDate: '2026-11-27',
  validUntil: '2026-12-11',
  issuer: {
    companyName: 'Mediluxe Health Solutions FZE / Atlas Health Services',
    trn: '104906198700003',
    facility: 'European & GCC Clinical Fulfillment Corridor',
    jurisdiction: 'Sharjah / Dubai, UAE',
    email: 'procurement@atlashealth-services.com',
  },
  supplier: {
    companyName: 'Lotusland Limited',
    allocationSource: 'Direct Volume Allocation (-25% Negotiated)',
  },
  client: {
    companyName: 'Magenta Pharma Medicine Trading LLC',
    trn: '100574948400003',
    facility: 'Magenta RX Plus Compounding Pharmacy',
    jurisdiction: 'Dubai, UAE',
    paymentTerms: '50% Allocation Deposit / 50% Prior to Dispatch',
  },
  commercialTerms: {
    incoterm: 'CIP Dubai / Express Cold-Chain Air Courier',
    paymentTerms: '50% Allocation Deposit / 50% Prior to Dispatch',
    marginPct: 6,
    supplierDiscountPct: 25,
    clientSavingsVsListPct: 20.5,
    clientSavingsVsListUSD: 78310.00,
    listSubtotalUSD: 382000.00,
  },
  items: [
    {
      itemNumber: 1,
      apiName: 'Adipotide (FTPP)',
      datasheetHref: '/raw/api-adipotide',
      casNumber: '859216-15-2',
      therapeuticClass: 'Adipose-Targeted Metabolic Peptide',
      grade: '≥98.5% (RP-HPLC) · Compounding Reference Grade',
      quantityGrams: 10,
      listPriceUSD: 2800.00,
      lotuslandUnitCostUSD: 2100.00,
      mediluxeMarginUSD: 126.00,
      unitPriceUSD: 2226.00,
      lineTotalUSD: 22260.00,
      previousCatalogPriceUSD: 2800.00,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
      analyticalSpecs: {
        purity: '≥98.5% (RP-HPLC)',
        molecularWeight: '2,555.14 g/mol',
        formula: 'C111H204N36O28S2',
        storage: '-20 °C Protected from Light, Desiccated',
        form: 'Lyophilized Bulk API Powder',
        coaStatus: 'Batch CoA + MS Identity + Endotoxin <0.1 EU/mg',
      },
      corridorSpecs: {
        originHub: 'Atlas GMP Allocation Hub',
        transitCorridor: 'Express Cold-Chain Air Courier (-20 °C / 2–8 °C)',
        destination: 'Magenta RX Plus Compounding Pharmacy (Dubai, UAE)',
      },
    },
    {
      itemNumber: 2,
      apiName: 'Dulaglutide',
      datasheetHref: '/raw/api-dulaglutide',
      casNumber: '923950-08-7',
      therapeuticClass: 'Long-Acting GLP-1 Receptor Agonist',
      grade: '≥98.0% (SEC-HPLC / RP-HPLC) · Endotoxin <0.1 EU/mg',
      quantityGrams: 10,
      listPriceUSD: 3400.00,
      lotuslandUnitCostUSD: 2550.00,
      mediluxeMarginUSD: 153.00,
      unitPriceUSD: 2703.00,
      lineTotalUSD: 27030.00,
      previousCatalogPriceUSD: 3400.00,
      leadTime: '5–7 Business Days (Priority Cold-Chain Express)',
      analyticalSpecs: {
        purity: '≥98.0% (SEC-HPLC / RP-HPLC)',
        molecularWeight: '59,670 Da (~59.7 kDa Homodimer)',
        formula: 'C2646H4044N704O836S18',
        storage: '-20 °C to -80 °C Protected from Light',
        form: 'Lyophilized Bulk API Powder',
        coaStatus: 'Batch CoA + SEC-HPLC + USP <85> Endotoxin Verified',
      },
      corridorSpecs: {
        originHub: 'Atlas GMP Allocation Hub',
        transitCorridor: 'Priority Cold-Chain Air Courier',
        destination: 'Magenta RX Plus Compounding Pharmacy (Dubai, UAE)',
      },
    },
    {
      itemNumber: 3,
      apiName: 'HGH Frag 176-191',
      datasheetHref: '/raw/api-hgh-frag-176-191',
      casNumber: '66004-57-7',
      therapeuticClass: 'Lipolytic hGH C-Terminal Fragment',
      grade: '≥99.0% (RP-HPLC) · USP / Ph. Eur. Grade',
      quantityGrams: 250,
      listPriceUSD: 1280.00,
      lotuslandUnitCostUSD: 960.00,
      mediluxeMarginUSD: 57.60,
      unitPriceUSD: 1017.60,
      lineTotalUSD: 254400.00,
      previousCatalogPriceUSD: 1280.00,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
      analyticalSpecs: {
        purity: '≥99.0% (RP-HPLC)',
        molecularWeight: '1,817.12 g/mol',
        formula: 'C78H125N23O23S2',
        storage: '-20 °C Protected from Light, Desiccated',
        form: 'Lyophilized Bulk API Powder',
        coaStatus: 'Batch CoA + Disulfide Integrity + MS Verified',
      },
      corridorSpecs: {
        originHub: 'Atlas GMP Allocation Hub',
        transitCorridor: 'Express Cold-Chain Air Courier',
        destination: 'Magenta RX Plus Compounding Pharmacy (Dubai, UAE)',
      },
    },
  ],
  totals: {
    totalQuantityGrams: 270,
    listSubtotalUSD: 382000.00,
    lotuslandNetCostUSD: 286500.00,
    mediluxeGrossMarginUSD: 17190.00,
    grandTotalUSD: 303690.00,
    clientSavingsVsListUSD: 78310.00,
    currency: 'USD',
  },
};

// Official Institutional Quotation — Bulk Bioregulator & Peptide API Allocation (Dec 2026, 65g)
export const MAGENTA_OFFICIAL_QUOTATION_20261224 = {
  quoteId: 'QT-MAG-20261224',
  quotationNumber: 'QT-MAG-20261224',
  date: '2026-12-24',
  issueDate: '2026-12-24',
  validUntil: '2027-01-07',
  issuer: {
    companyName: 'Mediluxe Health Solutions FZE / Atlas Health Services',
    trn: '104906198700003',
    facility: 'European & GCC Clinical Fulfillment Corridor',
    jurisdiction: 'Sharjah / Dubai, UAE',
    email: 'procurement@atlashealth-services.com',
  },
  supplier: {
    companyName: 'Lotusland Limited',
    allocationSource: 'Direct Volume Allocation (-25% Negotiated)',
  },
  client: {
    companyName: 'Magenta Pharma Medicine Trading LLC',
    contactName: 'Lynn Iglesia (Purchase Executive)',
    contactEmail: 'liglesia@magenta-investments.com',
    trn: '100574948400003',
    facility: '4903 Aspin Commercial Tower, Sheikh Zayed Road, PO Box 33233, Dubai, UAE',
    jurisdiction: 'Dubai, UAE',
    paymentTerms: '50% Allocation Deposit / 50% Prior to Dispatch',
  },
  commercialTerms: {
    incoterm: 'CIP Dubai / Express Cold-Chain Air Courier',
    paymentTerms: '50% Allocation Deposit / 50% Prior to Dispatch',
    marginPct: 6,
    supplierDiscountPct: 25,
    clientSavingsVsListPct: 20.5,
    clientSavingsVsListUSD: 40702.75,
    listSubtotalUSD: 198550.00,
  },
  items: [
    {
      itemNumber: 1,
      apiName: 'Cartalax',
      datasheetHref: '/raw/api-cartalax',
      casNumber: '161040-51-1',
      therapeuticClass: 'Khavinson Peptide Bioregulator (Cartilage)',
      grade: '≥98.5% (RP-HPLC) · Bulk API Grade',
      quantityGrams: 10,
      listPriceUSD: 2975.00,
      lotuslandUnitCostUSD: 2231.25,
      mediluxeMarginUSD: 133.875,
      unitPriceUSD: 2365.125,
      lineTotalUSD: 23651.25,
      previousCatalogPriceUSD: 2719.90,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
    },
    {
      itemNumber: 2,
      apiName: 'Thymogen (Glu-Trp)',
      datasheetHref: '/raw/api-thymogen',
      casNumber: '118428-85-6',
      therapeuticClass: 'Khavinson Peptide Bioregulator (Immune)',
      grade: '≥98.5% (RP-HPLC) · Bulk API Grade',
      quantityGrams: 10,
      listPriceUSD: 3250.00,
      lotuslandUnitCostUSD: 2437.50,
      mediluxeMarginUSD: 146.25,
      unitPriceUSD: 2583.75,
      lineTotalUSD: 25837.50,
      previousCatalogPriceUSD: 2971.31,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
    },
    {
      itemNumber: 3,
      apiName: 'Testagen',
      datasheetHref: '/raw/api-testagen',
      casNumber: 'Available on CoA',
      therapeuticClass: 'Khavinson Peptide Bioregulator (Endocrine)',
      grade: '≥98.5% (RP-HPLC) · Bulk API Grade',
      quantityGrams: 10,
      listPriceUSD: 2980.00,
      lotuslandUnitCostUSD: 2235.00,
      mediluxeMarginUSD: 134.10,
      unitPriceUSD: 2369.10,
      lineTotalUSD: 23691.00,
      previousCatalogPriceUSD: 2724.46,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
    },
    {
      itemNumber: 4,
      apiName: 'Cardiogen',
      datasheetHref: '/raw/api-cardiogen',
      casNumber: '920014-72-8',
      therapeuticClass: 'Khavinson Peptide Bioregulator (Cardiovascular)',
      grade: '≥98.5% (RP-HPLC) · Bulk API Grade',
      quantityGrams: 10,
      listPriceUSD: 3350.00,
      lotuslandUnitCostUSD: 2512.50,
      mediluxeMarginUSD: 150.75,
      unitPriceUSD: 2663.25,
      lineTotalUSD: 26632.50,
      previousCatalogPriceUSD: 3062.74,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
    },
    {
      itemNumber: 5,
      apiName: 'Thymulin',
      datasheetHref: '/raw/api-thymulin',
      casNumber: '63958-90-7',
      therapeuticClass: 'Thymic Nonapeptide Bioregulator',
      grade: '≥98.5% (RP-HPLC) · Bulk API Grade',
      quantityGrams: 10,
      listPriceUSD: 2500.00,
      lotuslandUnitCostUSD: 1875.00,
      mediluxeMarginUSD: 112.50,
      unitPriceUSD: 1987.50,
      lineTotalUSD: 19875.00,
      previousCatalogPriceUSD: 2285.63,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
    },
    {
      itemNumber: 6,
      apiName: 'PEG-MGF',
      datasheetHref: '/raw/api-peg-mgf',
      casNumber: 'Available on CoA',
      therapeuticClass: 'PEGylated Growth Factor Peptide',
      grade: '≥98.0% (RP-HPLC) · Bulk API Grade',
      quantityGrams: 5,
      listPriceUSD: 8200.00,
      lotuslandUnitCostUSD: 6150.00,
      mediluxeMarginUSD: 369.00,
      unitPriceUSD: 6519.00,
      lineTotalUSD: 32595.00,
      previousCatalogPriceUSD: 7496.85,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
    },
    {
      itemNumber: 7,
      apiName: 'SNAP-8 (Acetyl Octapeptide-3)',
      datasheetHref: '/raw/api-snap-8',
      casNumber: '868844-74-0',
      therapeuticClass: 'Cosmeceutical Neuropeptide',
      grade: '≥98.5% (RP-HPLC) · Bulk API Grade',
      quantityGrams: 10,
      listPriceUSD: 700.00,
      lotuslandUnitCostUSD: 525.00,
      mediluxeMarginUSD: 31.50,
      unitPriceUSD: 556.50,
      lineTotalUSD: 5565.00,
      previousCatalogPriceUSD: 639.97,
      leadTime: '5–7 Business Days (Insulated Cold-Chain Express)',
    },
  ],
  totals: {
    totalQuantityGrams: 65,
    listSubtotalUSD: 198550.00,
    lotuslandNetCostUSD: 148912.50,
    mediluxeGrossMarginUSD: 8934.75,
    grandTotalUSD: 157847.25,
    clientSavingsVsListUSD: 40702.75,
    currency: 'USD',
  },
};

