/**
 * @fileoverview Atlas Single Clinical Prescription Rules Engine
 *
 * ONE canonical, deterministic source of truth shared across:
 *   - `/api/ai-extract-prescription` (post-extraction enforcement)
 *   - `ImportPrescriptionModal` & `usePrescriptionExtraction`
 *   - `buildImportedPrescriptionPayload`
 *   - `pharmapolisLabelsMap` & `PharmapolisLabelSvg`
 *
 * Enforces:
 *   1. Hormonal Transdermal Creams (BHRT / Pentravan®):
 *      Always uses the complete official clinic administration instructions,
 *      copying the exact timing (morning / evening / bedtime / twice daily)
 *      and dose from the prescription.
 *   2. TrichoSol™ (Fagron):
 *      Always resolves generic titles ("Phase 1", "Part 1", "Topical Treatment")
 *      to "TrichoSol" and applies the official Fagron green-banner posology.
 *   3. Deterministic Volume / Capacity:
 *      Preserves explicit volumes (e.g. 60 mL) and calculates mathematically
 *      (daily dose × treatment days) when omitted — NEVER silently overwriting
 *      60 mL with a generic 100 mL fallback.
 */

export const TRICHOSOL_OFFICIAL_POSOLOGY =
  'Apply at night before bedtime. Leave the solution on your scalp for as long as possible. Wash your scalp the next day.';

export const HORMONAL_CREAM_STANDARD_BULLETS = [
  'Apply to clean, dry, intact, hairless skin.',
  'Recommended application sites include the inner thighs, outer thighs, lower abdomen, or flanks.',
  'Rotate application sites regularly to minimize local irritation.',
  'Allow the cream to dry completely before dressing.',
  'Avoid bathing, showering, or washing the application area for at least 2 hours after administration.',
  'Wash hands thoroughly with soap and water immediately after application.',
  'Avoid direct skin-to-skin contact with other individuals, particularly children and pregnant women, until the application site has been washed. Keep the treated area covered with clothing when possible.',
];

/**
 * Checks whether a block/label represents a TrichoSol™ scalp formulation.
 */
export function isTrichoSolFormulation(block = {}, extraCorpus = '') {
  const vehicleStr =
    typeof block?.vehicleBase === 'object'
      ? `${block.vehicleBase?.name || ''} ${block.vehicleBase?.specifications || ''}`
      : `${block?.vehicleBase || ''}`;
  const vehicleStr2 =
    typeof block?.vehicle === 'object'
      ? `${block.vehicle?.name || ''}`
      : `${block?.vehicle || ''}`;
  const itemNames = Array.isArray(block?.items)
    ? block.items.map((i) => `${i?.name || ''} ${i?.activeIngredient || ''}`).join(' ')
    : Array.isArray(block?.apis)
      ? block.apis.map((i) => `${i?.name || ''} ${i?.activeIngredient || ''}`).join(' ')
      : '';
  const corpus = [
    block?.blockType,
    block?.productTitle,
    block?.productName,
    block?.title,
    block?.treatmentType,
    block?.phaseName,
    block?.dispensingForm,
    block?.dosageForm,
    block?.formula,
    vehicleStr,
    vehicleStr2,
    itemNames,
    extraCorpus,
  ]
    .filter(Boolean)
    .join(' ');

  return /\btrichosol\b/i.test(corpus);
}

/**
 * Checks whether a block/label represents a Hormonal Transdermal Cream (BHRT / Pentravan®).
 * Excludes scalp lotions (TrichoSol/TrichoOil), vaginal pessaries, and oral capsules.
 */
export function isHormonalTransdermalCream(block = {}, extraCorpus = '') {
  const vehicleStr =
    typeof block?.vehicleBase === 'object'
      ? `${block.vehicleBase?.name || ''} ${block.vehicleBase?.specifications || ''}`
      : `${block?.vehicleBase || ''}`;
  const vehicleStr2 =
    typeof block?.vehicle === 'object'
      ? `${block.vehicle?.name || ''}`
      : `${block?.vehicle || ''}`;
  const itemNames = Array.isArray(block?.items)
    ? block.items.map((i) => `${i?.name || ''} ${i?.activeIngredient || ''}`).join(' ')
    : Array.isArray(block?.apis)
      ? block.apis.map((i) => `${i?.name || ''} ${i?.activeIngredient || ''}`).join(' ')
      : '';

  const corpus = [
    block?.blockType,
    block?.productTitle,
    block?.productName,
    block?.title,
    block?.treatmentProgram,
    block?.treatmentType,
    block?.phaseName,
    block?.dispensingForm,
    block?.dosageForm,
    block?.formula,
    block?.posology,
    block?.directions,
    vehicleStr,
    vehicleStr2,
    itemNames,
    extraCorpus,
  ]
    .filter(Boolean)
    .join(' ');

  if (/\b(trichosol|trichooil|trichofoam|trichowash|scalp|shampoo|vaginal|pessar|ovule|suppositor|capsule|c[aá]psula|oral\s+capsule|injectable|subcutaneous)\b/i.test(corpus)) {
    return false;
  }

  const hasHormoneSignal =
    /\b(bhrt|bioidentical|hormone|testosterone|dhea|estradiol|estriol|progesterone|pregnenolone|pentravan)\b/i.test(corpus);
  const hasCreamOrTransdermalSignal =
    /\b(cream|crema|transdermal|pentravan|topi-?pump|topiclick|gel|emulsion|d\+t)\b/i.test(corpus);

  return hasHormoneSignal && hasCreamOrTransdermalSignal;
}

/**
 * Extracts timing phrase ("in the morning", "in the evening", "at bedtime", etc.)
 * directly from the prescription block so it is NEVER lost or invented.
 */
export function extractApplicationTiming(block = {}, fallbackCorpus = '') {
  const explicitTimeOfDay = String(block?.timeOfDay || '').trim().toLowerCase();
  const text = [
    block?.posology,
    block?.directions,
    block?.instructions,
    block?.phaseName,
    block?.treatmentType,
    block?.title,
    block?.productName,
    fallbackCorpus,
  ]
    .filter(Boolean)
    .join(' ');

  if (/\b(twice\s+daily|morning\s+and\s+evening|am\s*(?:&|and)\s*pm|2\s*times\s*daily)\b/i.test(text) || explicitTimeOfDay === 'twice_daily') {
    return { frequencyPhrase: 'twice daily (morning and evening)', timeOfDay: 'twice_daily' };
  }
  if (/\b(at\s+bedtime|before\s+bed(?:time)?|before\s+sleep|al\s+acostarse)\b/i.test(text) || explicitTimeOfDay === 'bedtime') {
    return { frequencyPhrase: 'once daily at bedtime', timeOfDay: 'bedtime' };
  }
  if (/\b(in\s+the\s+evening|evening|night(?:ly)?|at\s+night|pm\b|por\s+la\s+noche|por\s+la\s+tarde|afternoon)\b/i.test(text) || explicitTimeOfDay === 'evening') {
    return { frequencyPhrase: 'once daily in the evening', timeOfDay: 'evening' };
  }
  if (/\b(in\s+the\s+morning|morning|am\b|por\s+la\s+ma[ñn]ana)\b/i.test(text) || explicitTimeOfDay === 'morning') {
    return { frequencyPhrase: 'once daily in the morning', timeOfDay: 'morning' };
  }
  if (/\b(midday|noon|al\s+mediod[ií]a)\b/i.test(text) || explicitTimeOfDay === 'midday') {
    return { frequencyPhrase: 'once daily at midday', timeOfDay: 'midday' };
  }
  return { frequencyPhrase: 'once daily as prescribed', timeOfDay: 'unspecified' };
}

/**
 * Builds the complete, canonical BHRT hormonal cream administration instructions,
 * copying the exact dose and timing (morning / evening / bedtime) from the prescription.
 */
export function buildHormonalCreamDirections(block = {}, { usePumpUnit = false, fallbackCorpus = '' } = {}) {
  const posText = String(block?.posology || block?.directions || block?.instructions || '').trim();
  const { frequencyPhrase } = extractApplicationTiming(block, fallbackCorpus);

  // Extract dose (e.g. "1 mL", "0.5 mL", "2 pumps") from prescription text
  const doseMatch = posText.match(/\b(\d+(?:[.,]\d+)?)\s*(m[lL]|pumps?|clicks?|g)\b/i);
  let dosePhrase = usePumpUnit ? '1 pump' : '1 mL';
  if (doseMatch) {
    const val = parseFloat(String(doseMatch[1]).replace(',', '.'));
    const unitRaw = doseMatch[2].toLowerCase();
    if (Number.isFinite(val) && val > 0) {
      if (usePumpUnit && unitRaw === 'ml') {
        dosePhrase = val === 1 ? '1 pump' : `${val} pumps`;
      } else if (unitRaw === 'ml') {
        dosePhrase = `${val} mL`;
      } else if (unitRaw.startsWith('pump')) {
        dosePhrase = val === 1 ? '1 pump' : `${val} pumps`;
      } else {
        dosePhrase = `${val} ${doseMatch[2]}`;
      }
    }
  }

  const firstLine = `Apply ${dosePhrase} topically ${frequencyPhrase}.`;
  return [firstLine, ...HORMONAL_CREAM_STANDARD_BULLETS].join(' ');
}

/**
 * Parses treatment duration in days from explicit `treatmentDays` or text like "2 months", "60 days", "8 weeks".
 */
export function parseDurationDays(block = {}, parentDoc = {}) {
  const explicitDays = Number(block?.treatmentDays || block?.packaging?.supplyDays || parentDoc?.treatmentDays);
  if (Number.isFinite(explicitDays) && explicitDays > 0) return explicitDays;

  const durStr = String(block?.duration || parentDoc?.duration || '').trim();
  if (!durStr) return null;

  const monthsMatch = durStr.match(/(\d+(?:[.,]\d+)?)\s*(?:months?|mes(?:es)?)/i);
  if (monthsMatch) {
    const m = parseFloat(monthsMatch[1].replace(',', '.'));
    if (Number.isFinite(m) && m > 0) return Math.round(m * 30);
  }
  const weeksMatch = durStr.match(/(\d+(?:[.,]\d+)?)\s*(?:weeks?|semanas?)/i);
  if (weeksMatch) {
    const w = parseFloat(weeksMatch[1].replace(',', '.'));
    if (Number.isFinite(w) && w > 0) return Math.round(w * 7);
  }
  const daysMatch = durStr.match(/(\d+)\s*(?:days?|d[ií]as?)/i);
  if (daysMatch) {
    const d = parseInt(daysMatch[1], 10);
    if (Number.isFinite(d) && d > 0) return d;
  }
  return null;
}

/**
 * Deterministically resolves packaging volume/capacity without EVER silently
 * overwriting a valid extracted volume (like "60 mL") with a generic "100 mL".
 */
export function resolveDeterministicVolume(block = {}, parentDoc = {}) {
  const candidates = [
    block?.volume,
    block?.netVolume,
    block?.netContent,
    block?.size,
    block?.packaging?.volume,
    block?.vehicleBase?.volume,
    block?.vehicle?.volume,
  ]
    .map((v) => String(v || '').trim())
    .filter((v) => v && !/^(?:n\/a|none|null|undefined|-|tbd)$/i.test(v));

  if (candidates.length > 0) {
    // Normalize casing like "60ml" -> "60 mL"
    return candidates[0].replace(/(\d+)\s*ml\b/gi, '$1 mL');
  }

  const days = parseDurationDays(block, parentDoc);
  const posText = String(block?.posology || block?.directions || block?.instructions || '').trim();
  const isHormonal = isHormonalTransdermalCream(block);
  const isTrichoSol = isTrichoSolFormulation(block);
  const formCorpus = `${block?.dispensingForm || ''} ${block?.dosageForm || ''} ${block?.treatmentType || ''} ${posText}`.toLowerCase();
  const isOral = /\b(capsule|c[aá]psula|tablet|oral)\b/i.test(formCorpus) && !isHormonal && !isTrichoSol;
  const isPomade = /\b(pomade|pomada|ointment|ung[uü]ento)\b/i.test(formCorpus);
  const isTrichoOil = /\btrichooil\b/i.test(formCorpus);
  const isTrichoWash = /\b(trichowash|shampoo)\b/i.test(formCorpus);

  // Mathematical calculation: dailyDose × durationDays (e.g., 1 mL/day × 60 days = 60 mL)
  if (days && days > 0) {
    if (isOral) {
      const dailyCaps = Number(block?.dailyDoses) || 1;
      return `${Math.round(dailyCaps * days)} Capsules`;
    }
    if (isHormonal || /\bm[lL]\b/i.test(posText)) {
      const mlMatch = posText.match(/\b(\d+(?:[.,]\d+)?)\s*m[lL]\b/i);
      const doseMl = mlMatch ? parseFloat(mlMatch[1].replace(',', '.')) : 1;
      const dailyFreq = Number(block?.dailyDoses) || (/\btwice\s+daily\b/i.test(posText) ? 2 : 1);
      const totalMl = Math.round(doseMl * dailyFreq * days);
      if (Number.isFinite(totalMl) && totalMl > 0) {
        return `${totalMl} mL`;
      }
    }
  }

  // Galenic-specific fallback ONLY when neither explicit volume nor duration is present
  if (isTrichoWash) return '250 mL';
  if (isTrichoOil) return '30 mL';
  if (isTrichoSol) return '100 mL';
  if (isPomade) return '30 g';
  if (isHormonal) return '60 mL';
  if (isOral) return '60 Capsules';

  const parentVol = String(parentDoc?.volume || '').trim();
  if (parentVol) return parentVol.replace(/(\d+)\s*ml\b/gi, '$1 mL');
  return '100 mL';
}

/**
 * Resolves generic titles ("Phase 1", "Part 1", "Formula 1", "Topical Treatment")
 * to the canonical galenic vehicle name (e.g. "TrichoSol", "TrichoOil", "TrichoFoam", "TrichoWash").
 */
export function resolveCanonicalProductTitle(rawTitle = '', vehicleSearchCorpus = '') {
  const cleaned = String(rawTitle || '')
    .replace(/\b(?:part|parte)\s*\d+(?:\s*(?:\/|of|de)\s*\d+)?\s*(?:·|:|-|\|)?\s*/gi, '')
    .replace(/\s*\((?:recommended|recomendad[oa])[^)]*\)/gi, '')
    .replace(/\bhygrocaps?\b/gi, 'Capsules')
    .replace(/\(\s*capsules?\s*\)/gi, '')
    .trim();

  const matchedTrichoVehicle = String(vehicleSearchCorpus || '').match(
    /\b(TrichoSol|TrichoOil|TrichoFoam|TrichoWash|TrichoSerum|TrichoCond)\b/i
  );

  const isGenericPhaseOrFormulaTitle =
    !cleaned ||
    /^(?:phase|fase|part|parte|formula|f[óo]rmula|block|bloque)\s*\d*(?:\s*[:\-·]\s*(?:compounded\s+protocol|clinical\s+protocol|topical\s+treatment|magistral\s+formulation)?)?$/i.test(cleaned);

  const isGenericTopicalTitle =
    isGenericPhaseOrFormulaTitle ||
    /^(?:topical|scalp)(?:\s+(?:treatment|follicular|precision|therapy|care|and|hygiene|solution|wash|foam|serum|oil|lotion))+(?:\s*\([^)]*\))?$/i.test(cleaned) ||
    /^(?:tratamiento\s+t[óo]pico|lavado\s+t[óo]pico)$/i.test(cleaned);

  const isGenericOralTitle = /^(?:oral\s+treatment|tratamiento\s+oral)$/i.test(cleaned);

  const isTrichoWashProduct =
    /trichowash/i.test(cleaned) ||
    (isGenericTopicalTitle && /^trichowash$/i.test(matchedTrichoVehicle?.[1] || ''));

  if (isTrichoWashProduct) return 'TrichoWash Shampoo 250ml';
  if (isGenericTopicalTitle && matchedTrichoVehicle) {
    // Normalize canonical capitalization (TrichoSol, TrichoOil, etc.)
    const vLower = matchedTrichoVehicle[1].toLowerCase();
    const canonicalMap = {
      trichosol: 'TrichoSol',
      trichooil: 'TrichoOil',
      trichofoam: 'TrichoFoam',
      trichowash: 'TrichoWash',
      trichoserum: 'TrichoSerum',
      trichocond: 'TrichoCond',
    };
    return canonicalMap[vLower] || matchedTrichoVehicle[1];
  }
  if (isGenericOralTitle) return 'Oral Capsules';
  return cleaned || 'Compounded Pharmaceutical Protocol';
}

export const GENERAL_HORMONE_FORMULA_LABEL = 'Personalized Compounded Active Formula';

export const DESTINATION_COUNTRY_OPTIONS = [
  { value: 'UAE', labelEn: 'UAE', labelEs: 'UAE (Emiratos)', masksHormones: false },
  { value: 'Kuwait', labelEn: 'Kuwait', labelEs: 'Kuwait', masksHormones: true },
  { value: 'KSA', labelEn: 'KSA (Saudi Arabia)', labelEs: 'KSA (Arabia Saudí)', masksHormones: true },
  { value: 'Other', labelEn: 'Other / EU / Intl', labelEs: 'Otro / UE / Intl', masksHormones: false },
];

/**
 * Infers canonical destination country ('UAE' | 'Kuwait' | 'KSA' | 'Other')
 * from prescription, patient, clinic, or code metadata.
 */
export function detectDestinationCountry(data = {}) {
  if (!data || typeof data !== 'object') return 'UAE';
  const explicit = String(data.destinationCountry || data.shippingCountry || data.patientCountry || '').trim().toLowerCase();
  if (explicit === 'kuwait' || explicit === 'kw') return 'Kuwait';
  if (explicit === 'ksa' || explicit === 'saudi' || explicit === 'saudi arabia') return 'KSA';
  if (explicit === 'uae' || explicit === 'united arab emirates') return 'UAE';
  if (explicit === 'other') return 'Other';

  const corpus = [
    data.destinationCountry,
    data.shippingCountry,
    data.patientCountry,
    data.country,
    data.patient?.country,
    data.patient?.address,
    data.shippingAddress,
    data.clinicCountry,
    data.doctorCountry,
    data.clinicAddress,
    data.doctor?.clinicAddress,
    data.code,
    data.rxCode,
    data.fileNumber,
    data.prescriptionNumber,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (/\b(kuwait|kuwait\s+city|kw)\b/i.test(corpus) || /(?:^|[-_#])kw(?:[-_]|$)/i.test(corpus)) return 'Kuwait';
  if (/\b(ksa|saudi|saudi\s+arabia|riyadh|jeddah|dammam|khobar)\b/i.test(corpus) || /(?:^|[-_#])ksa(?:[-_]|$)/i.test(corpus)) return 'KSA';
  if (/\b(uae|united\s+arab\s+emirates|dubai|abu\s+dhabi|sharjah|ajman|dhcc|difc)\b/i.test(corpus)) return 'UAE';
  return 'UAE';
}

/**
 * Single canonical constructor for `<PharmapolisLabelSvg labelData={...} />`.
 * Shared across ImportPrescriptionModal preview, Labels Studio, and exports so
 * every screen renders pixel-for-pixel identical label data.
 */
export function buildCanonicalLabelData({ reviewData = {}, block = {}, rx = null } = {}) {
  const src = rx || reviewData || {};
  const b = block || {};
  const rawItems = Array.isArray(b.items) ? b.items : Array.isArray(b.apis) ? b.apis : [];
  const apis = rawItems
    .filter((it) => it && !it.isVehicleOrBase && !it.isVehicle && it.itemType !== 'vehicle_base' && String(it.name || it.activeIngredient || '').trim())
    .map((it) => ({
      name: it.name || it.activeIngredient || '',
      dose: it.dose || it.dosage || it.strength || '',
      dosage: it.dose || it.dosage || it.strength || '',
      isVehicleOrBase: false,
    }));

  const vehicleObj = rawItems.find((it) => it && (it.isVehicleOrBase || it.isVehicle || it.itemType === 'vehicle_base'));
  const vehicle =
    (typeof b.vehicle === 'object' ? b.vehicle?.name : b.vehicle) ||
    (typeof b.vehicleBase === 'object' ? b.vehicleBase?.name : b.vehicleBase) ||
    vehicleObj?.name ||
    b.dispensingForm ||
    '';

  const code = src.protocolNumber || src.code || src.rxCode || src.fileNumber || 'RX-PENDING';
  const cleanCodeSuffix = String(code).replace(/^#/, '').slice(-6).toUpperCase();
  const resolvedCountry = detectDestinationCountry({
    destinationCountry: src.destinationCountry,
    country: src.country || src.extractedData?.patient?.address || src.extractedData?.doctor?.clinicAddress,
    clinicAddress: src.clinicAddress || src.extractedData?.doctor?.clinicAddress,
    code,
  });

  const resolvedTitle = resolveCanonicalProductTitle(
    b.productTitle || b.productName || b.treatmentType || b.phaseName || 'Compounded Pharmaceutical Formula',
    `${vehicle} ${b.dispensingForm || ''} ${b.dosageForm || ''}`
  );

  return {
    patientName: src.patientName || src.patient?.name || '',
    code,
    fileNumber: src.protocolNumber || src.fileNumber || code,
    productName: resolvedTitle,
    productTitle: resolvedTitle,
    dosageForm: b.dispensingForm || b.dosageForm || '',
    apis,
    vehicle,
    directions: b.posology || b.directions || b.instructions || 'Use as clinically directed by prescribing physician.',
    doctorName: src.doctorName || src.doctor?.name || '',
    doctorLicense: src.doctorLicense || src.doctor?.license || '',
    clinicName: src.clinicName || src.clinic || '',
    showClinicOnLabel: Boolean(src.clinicName || src.clinic),
    country: resolvedCountry,
    destinationCountry: resolvedCountry,
    clinicAddress: src.clinicAddress || src.extractedData?.doctor?.clinicAddress || '',
    prodDate: src.mfgDate || src.prescriptionDate || new Date().toISOString().split('T')[0],
    batchCode: code && code !== 'RX-PENDING' ? `PHARM-2026-${cleanCodeSuffix}` : 'PHARM-2026-PENDING',
    volume: resolveDeterministicVolume(b, src),
  };
}

/**
 * Determines whether a hormone label must display the general formula
 * ("Personalized Compounded Active Formula") instead of listing individual
 * hormone active ingredients.
 *
 * Regulatory / GCC rule:
 *  - UAE patients: hormone ingredients MAY be listed explicitly.
 *  - Kuwait & KSA (Saudi Arabia) patients: MUST display the general formula.
 */
export function shouldMaskHormoneIngredientsForDestination(data = {}) {
  if (!data || typeof data !== 'object') return false;
  if (data.maskHormoneIngredients === true) return true;
  if (data.maskHormoneIngredients === false) return false;

  const itemNames = Array.isArray(data.apis)
    ? data.apis.map((i) => `${i?.name || ''} ${i?.activeIngredient || ''}`).join(' ')
    : Array.isArray(data.items)
      ? data.items.map((i) => `${i?.name || ''} ${i?.activeIngredient || ''}`).join(' ')
      : '';
  const hormoneCorpus = [
    data.productTitle,
    data.productName,
    data.treatmentType,
    data.formula,
    data.dosageForm,
    data.dispensingForm,
    typeof data.vehicle === 'object' ? data.vehicle?.name : data.vehicle,
    itemNames,
  ]
    .filter(Boolean)
    .join(' ');

  const isHormoneFormula =
    isHormonalTransdermalCream(data, hormoneCorpus) ||
    (/\b(testosterone|dhea|estradiol|estriol|progesterone|pregnenolone|bhrt|bioidentical\s+hormone)\b/i.test(hormoneCorpus) &&
      !/\b(trichosol|trichooil|trichofoam|trichowash|scalp|hair)\b/i.test(hormoneCorpus));

  if (!isHormoneFormula) return false;

  const destinationCorpus = [
    data.destinationCountry,
    data.shippingCountry,
    data.patientCountry,
    data.country,
    data.patient?.country,
    data.patient?.address,
    data.shippingAddress,
    data.clinicCountry,
    data.doctorCountry,
    data.clinicAddress,
    data.code,
    data.rxCode,
    data.fileNumber,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (!destinationCorpus) return false;

  // Kuwait & KSA (Saudi Arabia) require the general formula for hormones
  const isKuwaitOrKsa =
    /\b(kuwait|kuwait\s+city|kw|ksa|saudi|saudi\s+arabia|riyadh|jeddah|dammam|khobar)\b/i.test(destinationCorpus) ||
    /(?:^|[-_#])(ksa|kw)(?:[-_]|$)/i.test(destinationCorpus);

  if (isKuwaitOrKsa) return true;

  // UAE allows listing individual hormone ingredients
  return false;
}

/**
 * Applies all deterministic clinical rules to a raw extracted prescription object
 * returned by `/api/ai-extract-prescription`.
 * Preserves all existing clinical fields while enforcing BHRT instructions,
 * TrichoSol title & Fagron posology, and exact volume calculation.
 */
export function applyClinicalPrescriptionRules(extractedData) {
  if (!extractedData || typeof extractedData !== 'object') return extractedData;

  const blocks = Array.isArray(extractedData.formulationBlocks)
    ? extractedData.formulationBlocks
    : [];

  if (blocks.length === 0) return extractedData;

  const updatedBlocks = blocks.map((block) => {
    if (!block || typeof block !== 'object') return block;

    const vehicleCorpus = [
      typeof block.vehicleBase === 'object' ? block.vehicleBase?.name : block.vehicleBase,
      typeof block.vehicle === 'object' ? block.vehicle?.name : block.vehicle,
      block.dispensingForm,
      block.treatmentType,
      block.phaseName,
      ...(Array.isArray(block.items) ? block.items.map((i) => i?.name || '') : []),
    ]
      .filter(Boolean)
      .join(' ');

    const resolvedVolume = resolveDeterministicVolume(block, extractedData);
    const nextBlock = {
      ...block,
      volume: resolvedVolume,
      packaging: {
        ...(block.packaging && typeof block.packaging === 'object' ? block.packaging : {}),
        volume: resolvedVolume,
      },
    };

    // 1. Official TrichoSol™ (Fagron) rules
    if (isTrichoSolFormulation(nextBlock, vehicleCorpus)) {
      nextBlock.treatmentType = resolveCanonicalProductTitle(
        nextBlock.treatmentType || nextBlock.phaseName || '',
        `${vehicleCorpus} TrichoSol`
      );
      nextBlock.posology = TRICHOSOL_OFFICIAL_POSOLOGY;
      return nextBlock;
    }

    // 2. Official Hormonal Transdermal Cream (BHRT / Pentravan®) rules
    if (isHormonalTransdermalCream(nextBlock, vehicleCorpus)) {
      const { timeOfDay } = extractApplicationTiming(nextBlock, extractedData.clinicalNotes || '');
      if (timeOfDay && timeOfDay !== 'unspecified') {
        nextBlock.timeOfDay = timeOfDay;
      }
      nextBlock.posology = buildHormonalCreamDirections(nextBlock, {
        usePumpUnit: false,
        fallbackCorpus: `${extractedData.diagnosis || ''} ${extractedData.clinicalNotes || ''}`,
      });
      return nextBlock;
    }

    return nextBlock;
  });

  return {
    ...extractedData,
    formulationBlocks: updatedBlocks,
  };
}
