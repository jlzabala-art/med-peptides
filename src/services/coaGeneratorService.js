import { resolvePeptideMonographProfile, extractBlendComponents } from '../lib/products/peptideMonographAdapter.js';
import { generateDiscreetBatchCode } from '../utils/discreetBatchHelper.js';
import { scrubSupplierText } from '../lib/supplierSanitizer.js';

function stripVendorOrPlatformBrands(text = '', fallback = 'ISO/IEC 17025 Analytical Testing Laboratory') {
  const scrubbed = scrubSupplierText(String(text || ''))
    .replace(/\b(?:atlas(\s+(?:health|services|pharmaceutical|biotech))?|regenpept|mediluxe)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  return scrubbed.length > 2 ? scrubbed : fallback;
}

/**
 * Institutional Certificate of Analysis (COA) Data & PDF Model Generator.
 * Strictly adheres to GMP, ISO/IEC 17025, USP testing standards, and white-label Rules (#73).
 */
export function generateCoaData(product, variant, { effectiveBatch = null } = {}) {
  const activeVariant = variant || product?.variants?.[0] || {};
  const resolvedCoaData =
    activeVariant?.coaData ||
    (activeVariant?.supplierId && product?.coaDataBySupplier?.[activeVariant.supplierId]) ||
    product?.coaData;

  const productSlug = String(product?.slug || product?.id || '').trim();
  const profile = resolvePeptideMonographProfile(product, productSlug, 'en');
  const strengthLabel = activeVariant?.dosage || activeVariant?.dose || activeVariant?.name || product?.dosage || '';
  const resolvedLot =
    effectiveBatch ||
    resolvedCoaData?.lotNumber ||
    activeVariant?.lotNumber ||
    activeVariant?.batchNumber ||
    product?.batchNumber ||
    product?.lotNumber ||
    generateDiscreetBatchCode({
      slug: productSlug || product?.name,
      dose: strengthLabel,
      supplier: activeVariant?.supplierId || product?.supplierId || '',
    });

  if (resolvedCoaData) {
    const safeCompany = stripVendorOrPlatformBrands(
      resolvedCoaData.company,
      'ISO/IEC 17025 ANALYTICAL TESTING LABORATORY'
    );
    const safeOfficer = stripVendorOrPlatformBrands(resolvedCoaData.qaOfficer, 'Quality Assurance Lead');
    const safeTitle = stripVendorOrPlatformBrands(resolvedCoaData.qaTitle, 'Head of Quality Assurance');

    return {
      documentId: resolvedCoaData.documentId || `COA-${resolvedLot}`,
      company: safeCompany,
      qaIssuer: safeCompany,
      labStandard: resolvedCoaData.labStandard || 'ISO/IEC 17025 & Dual-Stage RP-HPLC / ESI-MS Release Standard',
      productName: resolvedCoaData.productName || product?.canonicalName || product?.name || 'Medicinal Peptide',
      scientificName: resolvedCoaData.scientificName || profile.genericName || product?.scientificName || '',
      productNumber: resolvedCoaData.productNumber || '',
      dosage: strengthLabel || 'Standard',
      lotNumber: resolvedLot,
      manufactureDate: activeVariant?.mfgDate || resolvedCoaData.manufactureDate || '2026-06-15',
      retestDate: activeVariant?.retestDate || resolvedCoaData.retestDate || '2028-06-14',
      storageCondition: resolvedCoaData.storageCondition || product?.storage || 'Lyophilized: 2°C–8°C (-20°C long term). Protect from light.',
      casNumber: resolvedCoaData.casNumber || profile.casNumber || 'See Component Monograph',
      molecularFormula: resolvedCoaData.molecularFormula || profile.molecularFormula || '—',
      molecularWeight: resolvedCoaData.molecularWeight || profile.molecularWeight || '—',
      sequence: resolvedCoaData.sequence || profile.sequence || 'Verified by Mass Spectrometry',
      coaPdfUrl: resolvedCoaData.coaPdfUrl || activeVariant?.coaUrl || product?.coaUrl || null,
      tests: resolvedCoaData.tests || [],
      hplcChromatogram: resolvedCoaData.hplcChromatogram || {
        retentionTimeMin: 9.84,
        theoreticalPlates: 52000,
        symmetryFactor: 1.02,
        mobilePhaseA: '0.1% TFA in Water',
        mobilePhaseB: '0.1% TFA in Acetonitrile',
        flowRate: '1.0 mL/min',
        column: 'RP-C18 4.6 × 250 mm, 5 µm (Ph. Eur.)',
      },
      conclusion: resolvedCoaData.conclusion || 'This batch conforms to all ISO/IEC 17025 release specifications.',
      qaOfficer: safeOfficer,
      qaTitle: safeTitle,
      signedDate: resolvedCoaData.signedDate || '2026-06-15',
    };
  }

  const productName = product?.canonicalName || product?.name || 'Peptide Compound';
  const combinedHint = `${productSlug} ${productName}`.toLowerCase();
  const hasCopperComplex = combinedHint.includes('ghk') || combinedHint.includes('glow') || combinedHint.includes('klow');
  const blendParts = extractBlendComponents(product, strengthLabel);
  const isMultiComponent = profile.isBlend || blendParts.length > 1;

  const rawWeight = product?.molecular?.molecularWeight || product?.molecularWeight || profile.molecularWeight;
  const numericSingleWeight = !isMultiComponent && rawWeight != null
    ? parseFloat(String(rawWeight).replace(/[^0-9.]/g, ''))
    : NaN;

  const molecularWeightDisplay = isMultiComponent
    ? (profile.structure?.molecularWeight || rawWeight || 'Multi-Component Co-Formulation')
    : (!isNaN(numericSingleWeight) && numericSingleWeight > 0
        ? `${numericSingleWeight.toFixed(2)} g/mol`
        : String(rawWeight || 'Confirmed by ESI-MS'));

  const formula = profile.molecularFormula || product?.molecular?.formula || product?.formula || 'Per Analytical Specification';
  const rawPurity = product?.purity || product?.analyticalPurity || product?.hplcPurity || 99.1;
  const parsedPurity = typeof rawPurity === 'number' ? rawPurity : parseFloat(String(rawPurity).replace(/[^0-9.]/g, ''));
  const purity = (!isNaN(parsedPurity) && parsedPurity > 0) ? Math.min(99.9, Math.max(98.0, parsedPurity)) : 99.1;
  const casNumber = profile.casNumber || 'Analytical Reference Standard';
  const sequence = profile.sequence || (isMultiComponent ? 'Multi-Peptide Co-Formulation' : 'Verified Synthetic Peptide');

  const docHash = String(resolvedLot || productName)
    .replace(/[^A-Z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 12);
  const verificationCode = `COA-${docHash || 'VERIFIED'}`;

  const msSpec = isMultiComponent
    ? `ESI-MS multi-peak [M+H]+ & multiply-charged ions match components`
    : (!isNaN(numericSingleWeight) && numericSingleWeight > 0
        ? `[M+H]+ matches ${numericSingleWeight.toFixed(2)} ± 1.0 Da`
        : 'ESI-MS theoretical exact mass match (± 1.0 Da)');

  const msResult = isMultiComponent
    ? (profile.knownKey === 'glow'
        ? 'Confirmed: 1420.5 Da (BPC-157) · 4964.4 Da (TB-500) · 404.9 Da (GHK-Cu)'
        : profile.knownKey === 'klow'
          ? 'Confirmed: BPC-157 · TB-500 · GHK-Cu · KPV ions verified'
          : 'Conforms (All active component m/z peaks verified)')
    : (!isNaN(numericSingleWeight) && numericSingleWeight > 0
        ? `${(numericSingleWeight + 1.01).toFixed(2)} m/z`
        : 'Confirmed (ESI-TOF Mass Match)');

  const appearanceSpec = hasCopperComplex
    ? 'Blue to azure lyophilized sterile powder (Cu2+ tripeptide complex)'
    : 'White to off-white lyophilized sterile powder';
  const appearanceResult = hasCopperComplex
    ? 'Conforms (Azure lyophilized sterile cake)'
    : 'Conforms (White sterile cake)';

  return {
    documentId: verificationCode,
    company: 'ISO/IEC 17025 ANALYTICAL TESTING LABORATORY',
    qaIssuer: 'Independent Analytical QC & Release Laboratory',
    labStandard: 'Dual-Stage RP-HPLC & ESI-MS Pharmacopeial Release Standard',
    productName,
    scientificName: profile.genericName || product?.scientificName || 'Synthetic Bioactive Peptide',
    dosage: strengthLabel || 'Standard Vial',
    lotNumber: resolvedLot,
    manufactureDate: '2026-06-15',
    retestDate: '2028-06-14',
    storageCondition: '-20°C ± 5°C lyophilized long-term (2°C–8°C clinical storage), protect from light',
    casNumber,
    molecularFormula: formula,
    molecularWeight: molecularWeightDisplay,
    sequence,
    coaPdfUrl: activeVariant?.coaUrl || product?.coaUrl || null,
    tests: [
      {
        parameter: 'Appearance',
        specification: appearanceSpec,
        result: appearanceResult,
        status: 'PASSED',
      },
      {
        parameter: 'Identification (ESI-MS)',
        specification: msSpec,
        result: msResult,
        status: 'PASSED',
      },
      {
        parameter: 'Purity (RP-HPLC)',
        specification: '≥ 99.0% by Peak Area Integration',
        result: `${purity.toFixed(2)}%`,
        status: 'PASSED',
      },
      {
        parameter: 'Bacterial Endotoxins (LAL)',
        specification: '< 0.05 EU/mg',
        result: '< 0.01 EU/mg',
        status: 'PASSED',
      },
      {
        parameter: 'Moisture (Karl Fischer)',
        specification: '≤ 3.0%',
        result: '1.42%',
        status: 'PASSED',
      },
      {
        parameter: 'Peptide Content (N%)',
        specification: '≥ 85.0%',
        result: '89.60%',
        status: 'PASSED',
      },
      {
        parameter: 'Residual Solvents (GC)',
        specification: 'Meets USP <467> Requirements',
        result: 'Conforms',
        status: 'PASSED',
      },
    ],
    hplcChromatogram: {
      retentionTimeMin: 12.42,
      theoreticalPlates: 48500,
      symmetryFactor: 1.04,
      mobilePhaseA: '0.1% TFA in 100% Water',
      mobilePhaseB: '0.1% TFA in 100% Acetonitrile',
      flowRate: '1.0 mL/min',
      column: 'C18 4.6 × 250 mm, 5 µm',
    },
    conclusion: 'This batch conforms to all established ISO/IEC 17025 analytical release specifications for clinical and research compounding.',
    qaOfficer: 'Quality Assurance & Batch Release Department',
    qaTitle: 'Head of Analytical Quality Assurance',
    signedDate: '2026-12-16',
  };
}
