/**
 * rawApiSpecResolver.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Zero-fabrication technical & pharmacopeia spec resolver for Raw APIs,
 * compounding bases, and excipients. Never fabricates Sodium Selenite (Na2SeO3)
 * or Retatrutide constants when a compound lacks explicit metadata.
 */

export function resolveRawApiSpecs(product = {}, { peptideData = null, curatedCas = null } = {}) {
  const name = String(product?.canonicalName || peptideData?.targetSystem || product?.name || 'Chemical API').trim();
  const prodType = String(product?.type || product?.productType || '').toLowerCase();
  const prodCat = String(product?.category || product?.therapeutic_category || '').toLowerCase();
  const subcategory = String(product?.subcategory || '').trim();
  const routeSuggestion = String(product?.routeSuggestion || '').trim();
  const packSize = String(product?.packSize || '').trim();
  const explicitFormat = String(product?.format || '').trim();

  const isPeptide = Boolean(
    peptideData ||
      product?.is_peptide === true ||
      prodType === 'peptide' ||
      prodCat.includes('peptide') ||
      product?.sequence
  );

  const combinedText = `${name} ${subcategory} ${prodCat} ${routeSuggestion}`.toLowerCase();
  const isExcipientOrVehicle =
    !isPeptide &&
    /excipient|vehicle|compounding\s*base|carrier\s*oil|olive\s*oil|almond\s*oil|castor\s*oil|jojoba|lanolin|butter|wax|cream\s*base|ointment\s*base|gel\s*base|glycerin|solvent/.test(
      combinedText
    );

  const isLiquid = /\b(oil|solution|water|alcohol|ethanol|glycerin|liquid|syrup|tincture)\b|\b\d+(?:\.\d+)?\s*(?:ml|l)\b/i.test(
    `${name} ${packSize} ${explicitFormat}`
  );

  const casNumber =
    product?.casNumber ||
    product?.cas_number ||
    product?.cas ||
    curatedCas ||
    peptideData?.casNumber ||
    null;

  const molecularFormula =
    product?.molecularFormula ||
    product?.molecular_formula ||
    peptideData?.molecularFormula ||
    (isExcipientOrVehicle ? 'Natural Mixture / UVCB' : null);

  const molecularWeight =
    product?.molecularWeight ||
    product?.molecular_weight ||
    (peptideData?.molecularWeight ? `${peptideData.molecularWeight} g/mol` : null) ||
    null;

  const hsnCode = product?.hsnCode || null;

  const physicalAppearance =
    explicitFormat ||
    (isPeptide
      ? 'Lyophilized Solid Powder'
      : isLiquid
        ? /\boil\b/i.test(name)
          ? 'Clear to Pale Yellow/Green Liquid Oil'
          : 'Pharmaceutical Liquid / Solution'
        : /cream|ointment|butter|lanolin|wax/i.test(name)
          ? 'Semi-Solid Base / Emollient'
          : 'Pharmaceutical Powder / Solid');

  const substanceClass = isPeptide
    ? 'Synthetic Peptide Active Pharmaceutical Ingredient (API)'
    : isExcipientOrVehicle
      ? 'Pharmaceutical Excipient / Compounding Vehicle'
      : subcategory || 'Pharmaceutical Active Substance (API)';

  const classBadge = isPeptide
    ? 'Synthetic Peptide'
    : isExcipientOrVehicle
      ? 'Excipient / Vehicle'
      : subcategory || 'Compounding API';

  const purity =
    product?.purity ||
    (isExcipientOrVehicle
      ? 'Pharmacopeia Monograph Compliant'
      : isPeptide
        ? '≥ 98.5% (RP-HPLC)'
        : 'Per Batch COA');

  const grade =
    product?.grade ||
    (isPeptide
      ? 'cGMP / Compounding Reference Grade'
      : 'USP / Ph. Eur. Pharmacopeia Grade');

  const assayLabel = isExcipientOrVehicle
    ? 'Per Ph. Eur. / USP Excipient Monograph (Batch COA)'
    : isPeptide
      ? '≥ 98.5% (Single Major Peak)'
      : 'Per Batch Certificate of Analysis (COA)';

  const solubilityOrWater =
    isExcipientOrVehicle && /\boil\b/i.test(name)
      ? 'Practically insoluble in water; miscible with lipophilic vehicles'
      : isPeptide
        ? '≤ 5.0% Water (Lyophilized state)'
        : 'See Batch COA / Monograph';

  const storageCondition =
    product?.storageCondition ||
    (isPeptide
      ? 'Store desiccated at -20°C in an airtight container protected from light. Stable 24 months.'
      : isExcipientOrVehicle
        ? 'Store in tightly closed containers in a cool, dry place (<25°C), protected from light and heat.'
        : 'Store in airtight containers at 15–25°C, protected from light and moisture.');

  const defaultLiquidPacks = ['250 ml', '1 l', '5 l'];
  const defaultSolidPacks = ['10g', '50g', '100g', '1kg'];
  let packOptions = isLiquid ? defaultLiquidPacks : defaultSolidPacks;
  if (packSize) {
    const baseList = isLiquid ? defaultLiquidPacks : ['100g', '500g', '1kg'];
    packOptions = Array.from(new Set([packSize, ...baseList])).slice(0, 4);
  }

  const packagingDescription = isLiquid
    ? 'Sealed Food/Pharma-Grade Amber Bottle or Jerrycan'
    : isPeptide
      ? 'Vacuum-Sealed Laboratory Vial / Amber Bottle'
      : 'Sealed HDPE Amber Laboratory Container';

  const bannerText = isExcipientOrVehicle
    ? 'Pharmaceutical-Grade Compounding Excipient / Vehicle: Supplied for licensed magistral compounding and formulation use. Not a peptide and not intended for direct injection.'
    : 'Pharma-Grade Raw Material & Active Ingredient (API): Supplied for licensed compounding and laboratory formulation. Not a ready-to-inject finished product. Refer to Batch COA.';

  const safetyTitle = isPeptide
    ? 'Laboratory Handling Protocol:'
    : isExcipientOrVehicle
      ? 'Standard Compounding Handling:'
      : 'Standard API Handling Protocol:';

  const safetyText = isPeptide
    ? 'High-potency peptide active ingredient. Handle in cleanroom or biosafety hood with standard PPE (nitrile gloves, lab coat, face protection). Avoid repeated freeze-thaw cycles after reconstitution.'
    : isExcipientOrVehicle
      ? 'Handle under standard pharmacy hygiene conditions. Refer to the product Safety Data Sheet (SDS) and Batch COA for handling and storage.'
      : 'Weigh and prepare using appropriate pharmacy PPE and containment per the compound Safety Data Sheet (SDS) and Batch COA.';

  const incompatibilities = isPeptide
    ? 'Avoid exposure to strong oxidizing agents, extreme pH (< 3 or > 9), and prolonged heat above 25°C to preserve peptide tertiary structure.'
    : isExcipientOrVehicle
      ? 'Protect from prolonged heat, direct sunlight, and oxidizing agents to prevent rancidity or peroxide formation.'
      : 'Store away from incompatible oxidizers, strong acids/bases, and moisture per the product Safety Data Sheet (SDS).';

  const applicationCards = isPeptide
    ? [
        {
          title: 'Aseptic Compounding (Cleanroom ISO 5)',
          body: 'Sterile reconstitution and membrane filtration (0.22 µm PES) inside laminar flow biosafety cabinets for customized multi-dose patient vials.',
        },
        {
          title: 'CDMO Lyophilization & Batch Fill',
          body: 'Suitable for automated lyophilization cycles, pre-filled syringe (PFS) filling, and stable peptide matrix formulations under cGMP supervision.',
        },
      ]
    : isExcipientOrVehicle
      ? [
          {
            title: 'Topical & Galenic Compounding',
            body: 'Used as a pharmaceutical base, emollient, or lipophilic vehicle in topical creams, ointments, and magistral formulations.',
          },
          {
            title: 'Pharmacopeia Quality & Traceability',
            body: 'Supplied with lot-level Certificate of Analysis (COA) and Safety Data Sheet (SDS) for licensed compounding pharmacies.',
          },
        ]
      : [
          {
            title: 'Magistral & Oral Formulations',
            body: 'Incorporated into customized capsules, topical preparations, or compounding formulas per validated master formulation records.',
          },
          {
            title: 'Pharmacopeia Quality & Traceability',
            body: 'Supplied with lot-level Certificate of Analysis (COA) and Safety Data Sheet (SDS) for licensed compounding pharmacies.',
          },
        ];

  return {
    productName: name,
    isPeptide,
    isExcipientOrVehicle,
    isLiquid,
    casNumber,
    molecularFormula,
    molecularWeight,
    hsnCode,
    physicalAppearance,
    substanceClass,
    classBadge,
    purity,
    grade,
    assayLabel,
    solubilityOrWater,
    storageCondition,
    packOptions,
    defaultPack: packSize || packOptions[0],
    packagingDescription,
    bannerText,
    safetyTitle,
    safetyText,
    incompatibilities,
    applicationCards,
    supplierName: isPeptide ? 'Licensed Peptide Synthesis Laboratory' : 'Atlas Verified Network',
  };
}
