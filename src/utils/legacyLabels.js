/**
 * Legacy Customs-Safe Shipping Labels Dictionary & Rule Engine
 * ─────────────────────────────────────────────────────────────────────────────
 * Derived from historical Dubai/GCC customs-safe shipping declarations.
 * STRICT RULE: Only applies to `shippingTitle` (Shipping Label).
 * NEVER alters clinical Delivery Label fields (`productTitle`, `productName`, `dose`).
 */

export const LEGACY_HISTORICAL_ENTRIES = [
  // Rows 2-13
  { patient: 'Basma Haitham K Bouzo', prescription: 'Morning Formula Estradiol + Testosterone', label: 'TrichoMask 30ml' },
  { patient: 'Matthew Taylor', prescription: 'TrichoSol 100ml', label: 'TrichoSol 100ml' },
  { patient: 'Matthew Taylor', prescription: 'TrichoOil 30ml', label: 'TrichoOil 30ml' },
  { patient: 'Mangesh Sakharkar', prescription: 'TrichoSol 100ml', label: 'TrichoSol 100ml' },
  { patient: 'Mangesh Sakharkar', prescription: 'Capsules', label: 'Hair Growth Vitamins 90 caps' },
  { patient: 'Rashid Shahin Malalla', prescription: 'TrichoFoam 100ml', label: 'TrichoFoam 100ml' },
  { patient: 'Rashid Shahin Malalla', prescription: 'TrichoOil 30ml', label: 'TrichoOil 30ml' },
  { patient: 'Noura Mohamed Aqueel Alkhoori', prescription: 'Morning Formula Estradiol + Testosterone', label: 'TrichoSerum Morning 60ml' },
  { patient: 'Noura Mohamed Aqueel Alkhoori', prescription: 'Estriol + Hyaluronic Acid Vaginal Cream', label: 'TrichoSerum Evening 60ml' },
  { patient: 'Noura Mohamed Aqueel Alkhoori', prescription: 'Micronized Progesterone 200 mg IR', label: 'Morning Hair Multi-Complex 60 caps' },
  { patient: 'Alan Maclean Rutledge', prescription: 'TrichoSol 100ml', label: 'TrichoShampoo 100ml' },
  { patient: 'Maria Cecilia Reinaldo Santos Correa', prescription: 'Personalized Evening Formula 1', label: 'Evening Hair Multi-Complex 60 caps' },

  // Rows 15-27
  { patient: 'Eldose Babu', prescription: 'TrichoFoam 100ml', label: 'TrichoFoam 100ml' },
  { patient: 'Alan Maclean Rutledge', prescription: 'Compounded Formula Acid-Resistant Vegetable Capsules', label: 'Morning Hair Multi-Complex 270 caps' },
  { patient: 'Alan Maclean Rutledge', prescription: 'Compounded Liver & Mitochondrial Support Formula', label: 'Evening Hair Multi-Complex 90 caps' },
  { patient: 'Basma Haitham K Bouzo', prescription: 'Morning Formula Testosterone', label: 'Morning Hair Mask 90ml' },
  { patient: 'Basma Haitham K Bouzo', prescription: 'Evening Formula Estradiol', label: 'Evening Hair Mask 90ml' },
  { patient: 'Aamer Reza Habib', prescription: 'Diltiazem 2% + Lidocaine 2% topical ointment', label: 'Hair Serum 30 ml' },
  { patient: 'Amna Sultan Mohamed Ahmed Alota', prescription: 'Morning Formula', label: 'Morning Hair Growth Vitamins 60 caps' },
  { patient: 'Amna Sultan Mohamed Ahmed Alota', prescription: 'Metabolic and Lipid Formula', label: 'Evening Hair Growth Vitamins 120 caps' },
  { patient: 'Abdulla Sultan Mohamed Ahmed Alo', prescription: 'Formula 1 Morning', label: 'Morning Hair Growth Vitamins 180 caps' },
  { patient: 'Abdulla Sultan Mohamed Ahmed Alo', prescription: 'Formula 2 before bed', label: 'Evening Hair Growth Vitamins 120 caps' },
  { patient: 'Julien Boiteux', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },
  { patient: 'Julien Boiteux', prescription: 'TrichoOil 30ml', label: 'Hair Oil 30ml' },
  { patient: 'Mohammed Ahmad Aishehhi', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },

  // Rows 28-40
  { patient: 'Noura Majed Mohamed Alfuttaim', prescription: 'Personalized Evening Formula', label: 'Evening Hair Multi-Complex 60 caps' },
  { patient: 'Daria Grek', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },
  { patient: 'Daria Grek', prescription: 'Capsules', label: 'Hair Growth Vitamins 90 caps' },
  { patient: 'Daria Grek', prescription: 'TrichoOil 30ml', label: 'Hair Oil 30ml' },
  { patient: 'Daria Grek', prescription: 'TrichoWash 250ml', label: 'Hair Shampoo 250ml' },
  { patient: 'Ghada Abdulaziz Ishaq', prescription: 'Formula Estradiol (Transdermal)', label: 'Hair Mask 60ml' },
  { patient: 'Ghada Abdulaziz Ishaq', prescription: 'Dehydroepiandrosterone (DHEA) - 5 mg', label: 'Hair Growth Vitamins 60 caps' },
  { patient: 'Reem F M Alghanim', prescription: 'Bioidentical Hormone Cream (Micronized Base)', label: 'Hair Mask 60ml' },
  { patient: 'George Mills', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },
  { patient: 'Sara Khalid Al-Meadadi', prescription: 'Pentravan', label: 'Hair Serum 90ml' },
  { patient: 'Sara Khalid Al-Meadadi', prescription: 'Capsules', label: 'Hair Growth Vitamins 90 caps' },

  // Rows 44-53
  { patient: 'Haya Hassen Al-Haidose', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },
  { patient: 'Haya Hassen Al-Haidose', prescription: 'TrichoWash 250ml', label: 'Hair Shampoo 250ml' },
  { patient: 'Mouza Kmaid Saeed Althuwaib Alame', prescription: 'Transdermal Bioidentical Estradiol Cream', label: 'Hair Mask 90ml' },
  { patient: 'Tausifuzzaman Khaleequzza', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },
  { patient: 'Tausifuzzaman Khaleequzza', prescription: 'TrichoOil 30ml', label: 'Hair Oil 30ml' },
  { patient: 'Amna Sultan Mohamed Ahmed Alota', prescription: 'Metabolic and Lipid Formula', label: 'Evening Hair Vitamins 120 caps' },
  { patient: 'Lucas De Morais Arruda', prescription: 'Anti-hair loss', label: 'Hair Multi-Complex 90 caps' },
  { patient: 'May Ali Khamis Almazrouei', prescription: 'Personalized Formula Sleep & Stress Support', label: 'Hair Multi-Complex 270 caps' },
  { patient: 'Asmhan Khalfan Mohammed Khalifa', prescription: 'Formula Sleep & Stress Support', label: 'Morning Hair Vitamins 180 caps' },
  { patient: 'Fatima Yousef Al-mohannadi', prescription: 'TrichoWash 250ml', label: 'Hair Shampoo 250ml' },

  // Rows 55-60
  { patient: 'Alia Faraj R Alofi', prescription: 'Testosterone transdermal cream', label: 'Hair mask 90 ml' },
  { patient: 'Alia Faraj R Alofi', prescription: 'Vagifem 10 mcg vaginal tablets', label: 'Hair Multi-Complex 30 tabs' },
  { patient: 'Alia Faraj R Alofi', prescription: 'Micronized Progesterone 100 mg per capsule', label: 'Hair Vitamins 90 caps' },
  { patient: 'Hanan Abduljaleel Alsayed Ahmad', prescription: 'Morning Formula DHEA + Testosterone Cream Transdermal', label: 'Morning Hair Serum 60 ml' },
  { patient: 'Hanan Abduljaleel Alsayed Ahmad', prescription: 'Evening Formula Estradiol Cream', label: 'Evening Hair Serum 60 ml' },
  { patient: 'Puranjay Dham Rakesh Dham', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },

  // Rows 62-70
  { patient: 'Aisha Ahmad Al Derham', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },
  { patient: 'Turky Bakhit S A Al-shahwani', prescription: 'Capsules', label: 'Hair Multi-Complex 90 caps' },
  { patient: 'Turky Bakhit S A Al-shahwani', prescription: 'TrichoSol 100ml', label: 'Hair Lotion 100ml' },
  { patient: 'Hamna Sajjad Sajjad Butt', prescription: 'TrichoWash 250ml', label: 'Hair Shampoo 250ml' },
  { patient: 'Fawziya Edrees Al-Sulaiti', prescription: 'Capsules', label: 'Hair Multi-Complex 90 caps' },
  { patient: 'Fawziya Edrees Al-Sulaiti', prescription: 'Oral capsules', label: 'Rejuval Vitamins 90 caps' },
  { patient: 'Shamsa Khalifa Humaid Alraqraqi Al', prescription: 'Morning Formula DHEA + Testosterone Transdermal Cream', label: 'Morning Hair Serum 60ml' },
];

export function normalizeText(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/[®™–—\-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function patientNamesMatch(a = '', b = '') {
  const na = normalizeText(a);
  const nb = normalizeText(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  // Support Excel-truncated patient names (e.g., "Amna Sultan Mohamed Ahmed Alota" vs "... Alotaiba")
  const shorter = na.length <= nb.length ? na : nb;
  const longer = na.length <= nb.length ? nb : na;
  if (shorter.length >= 16 && longer.startsWith(shorter)) return true;
  const tokensA = na.split(' ').filter((t) => t.length > 2);
  const tokensB = nb.split(' ').filter((t) => t.length > 2);
  if (tokensA.length >= 2 && tokensB.length >= 2) {
    const overlap = tokensA.filter((t) => tokensB.includes(t));
    if (overlap.length >= Math.min(3, tokensA.length, tokensB.length)) return true;
  }
  return false;
}

/**
 * Find an exact historical shipping label for a known patient + prescription.
 */
export function findHistoricalLegacyLabel(patientName = '', prescriptionTitle = '') {
  const np = normalizeText(prescriptionTitle);
  if (!patientName || !np) return null;

  const patientEntries = LEGACY_HISTORICAL_ENTRIES.filter((e) =>
    patientNamesMatch(patientName, e.patient)
  );
  if (patientEntries.length === 0) return null;

  // 1. Exact prescription match
  const exact = patientEntries.find((e) => normalizeText(e.prescription) === np);
  if (exact) return exact.label;

  // 2. Partial / substring prescription match
  const partial = patientEntries.find((e) => {
    const ep = normalizeText(e.prescription);
    return ep.length >= 5 && (np.includes(ep) || ep.includes(np));
  });
  return partial ? partial.label : null;
}

/**
 * Rule-based Hair-Only Shipping Labels generator for any clinical prescription item.
 * Preserves exact volume (ml/g) or capsule/tablet count, strips all hormonal/anatomical/medical terms,
 * and maps strictly into consistent Hair Care / Hair Vitamins declarations (e.g. "Hair Vitamins 60 caps", "Hair Mask 60ml").
 * NEVER alters clinical Delivery Label fields (`productTitle`, `productName`, `dose`).
 */
export function getLegacyLabelSuggestions(item = {}, siblingItems = []) {
  const title = [
    item.productTitle,
    item.productName,
    item.title,
    item.name,
  ].filter(Boolean).join(' ').trim();

  const vehicleStr = typeof item.vehicle === 'string'
    ? item.vehicle
    : (item.vehicle?.name || item.compoundingVehicle || '');

  const qtyCorpus = [
    item.volume,
    item.netContent,
    item.netVolume,
    item.netQuantity,
    item.quantity,
    item.size,
    title,
    item.dosageForm,
    item.dispensingForm,
    item.formula,
    vehicleStr,
  ].filter(Boolean).join(' ').trim();

  const low = normalizeText(`${title} ${qtyCorpus} ${item.directions || ''} ${item.instructions || ''}`);
  const titleAndFormLow = normalizeText(`${title} ${item.volume || ''} ${item.netContent || ''} ${item.netQuantity || ''} ${item.quantity || ''} ${item.dosageForm || ''} ${item.dispensingForm || ''} ${vehicleStr}`);

  // Extract volume in mL (or g if topical without mL)
  const volMatch = qtyCorpus.match(/(\d+(?:\.\d+)?)\s*(ml|mL)\b/i);
  const gMatch = !volMatch ? qtyCorpus.match(/(\d+(?:\.\d+)?)\s*g\b(?!\s*\/)/i) : null;
  const volLabel = volMatch ? `${volMatch[1]}ml` : (gMatch ? `${gMatch[1]}g` : '');

  // Extract capsule / tablet count (falls back to explicit duration days if oral, else 60)
  const capsMatch = qtyCorpus.match(/(\d+)\s*(caps|capsules|c[aá]psulas|tabs|tablets|hygrocaps|softgels?)\b/i);
  const daysMatch = `${item.courseDurationDays || item.durationDays || ''} ${item.duration || ''} ${item.directions || ''}`.match(/\b(\d{2,3})\s*(?:days?|d[ií]as?)\b/i);
  const countNum = capsMatch
    ? capsMatch[1]
    : (daysMatch && Number(daysMatch[1]) >= 10 && Number(daysMatch[1]) <= 365
      ? daysMatch[1]
      : (item.courseDurationDays && Number(item.courseDurationDays) >= 10 && Number(item.courseDurationDays) <= 365
        ? String(item.courseDurationDays)
        : '60'));
  const unitWord = /\b(tabs?|tablets?)\b/i.test(qtyCorpus) ? 'tabs' : 'caps';

  const isMorning = /\b(morning|am|breakfast)\b/i.test(titleAndFormLow);
  const isEvening = /\b(evening|night|pm|before bed|bedtime|sleep)\b/i.test(titleAndFormLow);
  const timePrefix = isMorning ? 'Morning ' : isEvening ? 'Evening ' : '';

  const candidates = [];
  const historical = findHistoricalLegacyLabel(item.patientName, title);
  if (historical && !/botanical|nutricosmetic|daily wellness|lipid balancing|phytosterol|dermal|elixir/i.test(historical)) {
    // Only reuse historical label if its unit/count agrees with explicit current volume/count
    const histCaps = historical.match(/(\d+)\s*(caps|tabs)\b/i);
    const histVol = historical.match(/(\d+(?:\.\d+)?)\s*ml\b/i);
    const capsMismatch = capsMatch && histCaps && histCaps[1] !== capsMatch[1];
    const volMismatch = volMatch && histVol && histVol[1] !== volMatch[1];
    const formMismatch = (capsMatch && !histCaps) || (volMatch && !capsMatch && !histVol);
    if (!capsMismatch && !volMismatch && !formMismatch) {
      candidates.push(historical);
    }
  }

  const formHintText = `${item.volume || ''} ${item.netContent || ''} ${item.netQuantity || ''} ${item.dosageForm || ''} ${item.dispensingForm || ''} ${title}`;
  const isExplicitOralForm =
    Boolean(capsMatch) ||
    (/\b(caps?|capsules?|c[aá]psulas?|tabs?|tablets?|hygrocaps|softgels?|oral)\b/i.test(formHintText) &&
      !/\b(cream|transdermal|topical|pentravan|gel|lotion|serum|shampoo|foam|wash|ointment|spray|mist|trichosol|trichowash|trichooil|trichofoam)\b/i.test(formHintText));

  const isTopicalWash = !isExplicitOralForm && /\b(trichowash|shampoo|topical\s*wash|scalp\s*wash|cleanser)\b/i.test(titleAndFormLow);
  const isTrichoOil = !isExplicitOralForm && /\b(trichooil|scalp\s*oil|hair\s*oil|\boil\b)\b/i.test(titleAndFormLow) && !/\bessential\s*oils?\b/i.test(titleAndFormLow);
  const isTrichoFoam = !isExplicitOralForm && /\b(trichofoam|\bfoam\b|mousse)\b/i.test(titleAndFormLow);
  const isTrichoSol = !isExplicitOralForm && /\b(trichosol|topical\s*solution|topical\s*treatment|scalp\s*lotion|\blotion\b|dropper|drops|tonic)\b/i.test(titleAndFormLow);
  const isNasal = !isExplicitOralForm && /\b(nasal|intranasal|nostril|spray|mist)\b/i.test(titleAndFormLow) && !/\btrichosol\b/i.test(titleAndFormLow);
  const isPen = !isExplicitOralForm && /\b(pen|cartridge|pluma|semaglutide|tirzepatide|retatrutide|cagrilintide|liraglutide)\b/i.test(titleAndFormLow);
  const isVial = !isExplicitOralForm && /\b(vial|lyophilized|liofilizado|ampoule|bpc|tb-?500|cjc|ipamorelin|ghk-?cu|epithalon|nad\+|glutathione|peptid)\b/i.test(titleAndFormLow);
  const isCreamOrTopical = !isExplicitOralForm && /\b(pentravan|cream|transdermal|topical|vaginal|ointment|pomade|gel|emulsion|serum|mask|estradiol|estriol|testosterone|bioidentical)\b/i.test(titleAndFormLow);
  const isOral = isExplicitOralForm
    || /\b(progesterone|dhea|supplement|formula|sleep|stress|metabolic|lipid|liver|mitochondrial|anti-hair|acid-resistant)\b/i.test(titleAndFormLow);

  if (isNasal) {
    const v = volLabel || '10ml';
    candidates.push(
      `Hair Mist ${v}`,
      `Hair Scalp Spray ${v}`,
      `Hair Tonic ${v}`
    );
  } else if (isPen) {
    const v = volLabel || '3ml';
    candidates.push(
      `Hair Serum Applicator ${v}`,
      `Hair Growth Serum ${v}`,
      `Hair Concentrate ${v}`
    );
  } else if (isVial) {
    const v = volLabel || '10ml';
    candidates.push(
      `Hair Ampoule ${v}`,
      `Hair Growth Ampoule ${v}`,
      `Hair Serum ${v}`
    );
  } else if (isTopicalWash) {
    const v = volLabel || '250ml';
    candidates.push(`Hair Shampoo ${v}`, `Hair Wash ${v}`, `Hair Mask ${v}`);
  } else if (isTrichoOil) {
    const v = volLabel || '30ml';
    candidates.push(`Hair Oil ${v}`, `Hair Serum ${v}`, `Hair Mask ${v}`);
  } else if (isTrichoFoam) {
    const v = volLabel || '100ml';
    candidates.push(`Hair Foam ${v}`, `Hair Mousse ${v}`, `Hair Lotion ${v}`);
  } else if (isTrichoSol) {
    const v = volLabel || '100ml';
    candidates.push(`Hair Lotion ${v}`, `Hair Serum ${v}`, `Hair Tonic ${v}`);
  } else if (isCreamOrTopical) {
    const v = volLabel || (/\bointment\b/i.test(titleAndFormLow) ? '30ml' : '60ml');
    candidates.push(
      `Hair Mask ${v}`,
      `Hair Serum ${v}`,
      ...(timePrefix ? [`${timePrefix}Hair Mask ${v}`, `${timePrefix}Hair Serum ${v}`] : []),
      `Hair Balm ${v}`
    );
  } else if (isOral) {
    candidates.push(
      `Hair Vitamins ${countNum} ${unitWord}`,
      `Hair Growth Vitamins ${countNum} ${unitWord}`,
      `Hair Multi-Complex ${countNum} ${unitWord}`,
      ...(timePrefix ? [`${timePrefix}Hair Vitamins ${countNum} ${unitWord}`] : [])
    );
  } else if (volLabel) {
    candidates.push(
      `Hair Mask ${volLabel}`,
      `Hair Serum ${volLabel}`,
      `Hair Lotion ${volLabel}`
    );
  } else {
    candidates.push(
      `Hair Vitamins ${countNum} ${unitWord}`,
      `Hair Mask 60ml`,
      `Hair Serum 60ml`
    );
  }

  // Deduplicate & avoid colliding with sibling items already assigned a shippingTitle
  const usedBySiblings = new Set(
    (siblingItems || [])
      .filter((sib) => sib && sib !== item && sib.shippingTitle)
      .map((sib) => normalizeText(sib.shippingTitle))
  );

  const unique = [];
  for (const c of candidates) {
    const cleaned = c.replace(/\s+/g, ' ').trim();
    if (cleaned && !unique.some((u) => normalizeText(u) === normalizeText(cleaned))) {
      unique.push(cleaned);
    }
  }

  // Prefer suggestions not already used by another item in the same patient parcel
  const nonColliding = unique.filter((u) => !usedBySiblings.has(normalizeText(u)));
  return nonColliding.length > 0 ? [...nonColliding, ...unique.filter((u) => usedBySiblings.has(normalizeText(u)))] : unique;
}
