/**
 * functions/src/lib/algoliaSerializers.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Single Canonical Serializer & Allow-List Sanitizer for ALL Algolia Indices.
 *
 * Guarantees:
 * 1. Identical record schemas between real-time triggers and nightly reconciliation.
 * 2. Strict financial privacy: NEVER exports supplierCost, margin, markup,
 *    wholesaleCost, zoho_item_id, or internalNotes to Algolia.
 * 3. Always preserves `isActive`, `status`, `slug`, `canonicalKey`, `canonicalName`,
 *    `image`, `tags`, `dosages`, `formats`, `inStock`, and FDA regulatory facets
 *    so catalog filters never hide updated products.
 * 4. Zero hardcoded ALGOLIA_ADMIN_KEY (always read from environment / Secret Manager).
 * ─────────────────────────────────────────────────────────────────────────────
 */

const { algoliasearch } = require('algoliasearch');

const CANONICAL_INDICES = {
  products: 'products',
  protocols: 'protocols',
  prescriptions: 'prescriptions',
  patients: 'atlas_patients',
  users: 'atlas_users',
  orders: 'orders',
  suppliers: 'atlas_suppliers',
  clinics: 'atlas_clinics',
  physicians: 'atlas_physicians',
  rfqs: 'atlas_rfqs',
  leads: 'atlas_leads',
  studies: 'clinical_studies',
  webContent: 'atlas_web_content',
};

let _cachedClient = null;
function getAlgoliaAdminClient() {
  const appId = process.env.ALGOLIA_APP_ID || process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'G722EVODUJ';
  const adminKey = process.env.ALGOLIA_ADMIN_KEY;
  if (!appId || !adminKey) {
    console.warn('[algoliaSerializers] Missing ALGOLIA_APP_ID or ALGOLIA_ADMIN_KEY in environment.');
    return null;
  }
  if (!_cachedClient) {
    _cachedClient = algoliasearch(appId, adminKey);
  }
  return _cachedClient;
}

function toTimestamp(val) {
  if (!val) return Date.now();
  if (typeof val === 'number' && !Number.isNaN(val)) return val;
  if (typeof val.toDate === 'function') return val.toDate().getTime();
  if (typeof val._seconds === 'number') return val._seconds * 1000;
  if (typeof val.seconds === 'number') return val.seconds * 1000;
  if (val instanceof Date) return val.getTime();
  const parsed = new Date(val).getTime();
  return Number.isNaN(parsed) ? Date.now() : parsed;
}

function slugifyKey(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function normalizeText(str = '', maxLen = 500) {
  if (!str) return '';
  return String(str).replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function inferFdaFlags(name = '', existing = {}) {
  const lower = String(name || '').toLowerCase();
  const hhs503a = ['bpc-157', 'bpc157', 'tb-500', 'tb500', 'kpv', 'mots-c', 'motsc', 'semax', 'epitalon', 'epithalon', 'dsip', 'emideltide'];
  const fdaApproved = ['semaglutide', 'tirzepatide', 'liraglutide', 'tesamorelin', 'sermorelin', 'pt-141', 'bremelanotide', 'gonadorelin', 'hcg', 'oxytocin'];

  const is503a = existing.isFda503aRecommended !== undefined
    ? Boolean(existing.isFda503aRecommended)
    : hhs503a.some((k) => lower.includes(k));

  const isApproved = existing.isFdaApproved !== undefined
    ? Boolean(existing.isFdaApproved)
    : fdaApproved.some((k) => lower.includes(k));

  const status = existing.fdaStatus
    || (isApproved ? 'fda_approved' : (is503a ? 'hhs_503a_enforcement_discretion' : 'research_analytical_standard'));

  const badgeLabel = existing.fdaStatusLabel
    || (isApproved ? 'FDA Approved' : (is503a ? 'HHS 503A Discretion' : 'Research Standard'));

  return {
    fdaStatus: status,
    fdaStatusLabel: badgeLabel,
    isFda503aRecommended: is503a,
    isFdaApproved: isApproved,
    fdaCategory: existing.fdaCategory || (isApproved ? 'approved' : is503a ? '503a' : 'research'),
  };
}

/**
 * Products Serializer (strict allow-list — ZERO sensitive cost/margin fields)
 */
function serializeProduct(id, record = {}, subVariants = null) {
  const targetId = String(id || record.id || record.objectID);
  const name = normalizeText(record.name || record.title || record.canonicalName || '', 180);
  const canonicalName = normalizeText(record.canonicalName || name, 180);
  const slug = String(record.slug || slugifyKey(canonicalName || name || targetId));
  const canonicalKey = String(record.canonicalKey || slugifyKey(canonicalName || name || targetId));

  const embeddedVariants = Array.isArray(record.variants) ? record.variants : [];
  const variants = Array.isArray(subVariants) && subVariants.length > 0 ? subVariants : embeddedVariants;

  const dosagesSet = new Set();
  const formatsSet = new Set();
  const suppliersSet = new Set();
  let totalStock = Number(record.stock ?? record.inventory ?? 0) || 0;
  let minPrice = Number(record.price || record.priceUSD || 0) || 0;
  let maxPrice = minPrice;
  let hasCoa = Boolean(record.hasCoa || record.coaUrl);
  let hasGmp = Boolean(record.hasGmp);

  if (record.supplier) suppliersSet.add(String(record.supplier).trim());
  if (record.supplierName) suppliersSet.add(String(record.supplierName).trim());

  if (variants.length > 0) {
    let variantStockSum = 0;
    const prices = [];
    variants.forEach((v) => {
      if (!v || v.isArchived || v.status === 'archived') return;
      const d = v.dosage || v.dose || v.strength;
      if (d) dosagesSet.add(String(d).trim());
      const f = v.format || v.presentation || v.form;
      if (f) formatsSet.add(String(f).trim());
      const sup = v.supplierName || v.supplier;
      if (sup) suppliersSet.add(String(sup).trim());
      const s = Number(v.stock ?? v.inventory ?? 0);
      if (!Number.isNaN(s) && s > 0) variantStockSum += s;
      const p = Number(v.priceUSD || v.price || v.pricePatient || 0);
      if (!Number.isNaN(p) && p > 0) prices.push(p);
      if (v.hasCoa || v.coaUrl) hasCoa = true;
      if (v.hasGmp) hasGmp = true;
    });
    if (variantStockSum > 0) totalStock = variantStockSum;
    if (prices.length > 0) {
      minPrice = Math.min(...prices);
      maxPrice = Math.max(...prices);
    }
  }

  const rawStatus = String(record.status || (record.isActive === false ? 'hidden' : 'published')).toLowerCase().trim();
  const isPublished = record.isPublished !== undefined
    ? Boolean(record.isPublished)
    : !['draft', 'archived', 'hidden', 'inactive', 'deleted'].includes(rawStatus);
  const isActive = record.isActive !== undefined
    ? Boolean(record.isActive)
    : !['archived', 'inactive', 'deleted', 'hidden'].includes(rawStatus);

  const goals = Array.isArray(record.goals) ? record.goals.filter(Boolean).map(String) : [];
  const canonicalGoals = Array.isArray(record.canonicalGoals) ? record.canonicalGoals.filter(Boolean).map(String) : [];
  const tags = Array.isArray(record.tags) ? record.tags.filter(Boolean).map(String) : [];
  const allGoals = [...new Set(
    [...goals, ...canonicalGoals, ...tags, record.category]
      .filter(Boolean)
      .map((g) => String(g).toLowerCase().replace(/_/g, '-').trim())
  )];

  const fda = inferFdaFlags(canonicalName || name, record);
  const primaryImage = record.image || record.imageUrl || record.thumbnail || (Array.isArray(record.images) ? record.images[0] : '') || '';

  return {
    objectID: targetId,
    id: targetId,
    slug,
    name,
    title: name,
    canonicalName,
    canonicalKey,
    subtitle: normalizeText(record.subtitle || record.shortDescription || record.tagline || '', 220),
    description: normalizeText(record.description || record.clinicalOverview || record.summary || '', 600),
    image: typeof primaryImage === 'string' ? primaryImage : '',
    category: normalizeText(record.category || record.categoryName || '', 80),
    categoryId: normalizeText(record.categoryId || slugifyKey(record.category || ''), 80),
    productType: normalizeText(record.productType || record.type || 'peptide', 60),
    brand: normalizeText(record.brand || record.manufacturer || '', 80),
    vendor: normalizeText(record.vendor || '', 80),
    sku: normalizeText(record.sku || '', 80),
    supplier: normalizeText(record.supplier || record.supplierName || Array.from(suppliersSet)[0] || '', 100),
    supplierName: normalizeText(record.supplierName || record.supplier || Array.from(suppliersSet)[0] || '', 100),
    suppliers: Array.from(suppliersSet).slice(0, 10),
    goals,
    canonicalGoals,
    tags,
    searchableGoals: allGoals,
    dosages: Array.from(dosagesSet).slice(0, 15),
    formats: Array.from(formatsSet).slice(0, 10),
    variantsCount: variants.length || Number(record.variantsCount || 1),
    stock: totalStock,
    inStock: totalStock > 0 || rawStatus === 'published',
    price: minPrice,
    priceMin: minPrice,
    priceMax: maxPrice,
    hasCoa,
    hasGmp,
    status: rawStatus,
    isActive,
    isPublished,
    isFeatured: Boolean(record.isFeatured || record.featured),
    protocolCount: Number(record.protocolCount || 0),
    prescriptionCount: Number(record.prescriptionCount || record.usageCount || 0),
    ...fda,
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Protocols Serializer
 */
function serializeProtocol(id, record = {}) {
  const targetId = String(id || record.id || record.objectID);
  const title = normalizeText(record.title || record.name || '', 180);
  const items = Array.isArray(record.items) ? record.items : (Array.isArray(record.products) ? record.products : []);
  const itemNames = items
    .map((it) => it?.name || it?.productName || it?.peptideName || (typeof it === 'string' ? it : ''))
    .filter(Boolean)
    .slice(0, 20);

  return {
    objectID: targetId,
    id: targetId,
    slug: String(record.slug || slugifyKey(title || targetId)),
    title,
    name: title,
    subtitle: normalizeText(record.subtitle || record.indication || '', 220),
    description: normalizeText(record.description || record.clinicalSummary || '', 600),
    category: normalizeText(record.category || record.category_main || 'longevity', 80),
    categoryId: normalizeText(record.categoryId || record.category || record.category_main || 'longevity', 80),
    primary_goal: normalizeText(record.primary_goal || record.primaryGoal || '', 80),
    goals: Array.isArray(record.goals) ? record.goals.filter(Boolean).map(String) : [],
    tags: Array.isArray(record.tags) ? record.tags.filter(Boolean).map(String) : [],
    evidence_level: normalizeText(record.evidence_level || record.evidenceLevel || 'clinical', 40),
    itemNames,
    itemCount: items.length,
    durationWeeks: Number(record.durationWeeks || record.duration_weeks || 0),
    status: String(record.status || 'active').toLowerCase().trim(),
    isCustomTemplate: Boolean(record.isCustomTemplate),
    isFeatured: Boolean(record.isFeatured),
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Prescriptions Serializer (Unified across triggers, API, and cron)
 */
function serializePrescription(id, record = {}) {
  const targetId = String(id || record.id || record.objectID);
  const rawLines = Array.isArray(record.items) && record.items.length > 0
    ? record.items
    : (Array.isArray(record.prescriptionLines) ? record.prescriptionLines : []);

  const productNames = rawLines
    .map((i) => i.name || i.productName || i.product_title || i.title || i.activeIngredient)
    .filter(Boolean);

  const slimItems = rawLines.slice(0, 30).map((i) => ({
    name: normalizeText(i.name || i.productName || i.product_title || i.title || '', 80),
    dosage: normalizeText(i.dosage || i.dose || '', 40),
    quantity: Number(i.quantity || i.qty || 1),
    partTitle: i.partTitle ? normalizeText(i.partTitle, 60) : undefined,
    activeIngredient: i.activeIngredient ? normalizeText(i.activeIngredient, 100) : undefined,
    formulationIndex: i.formulationIndex != null ? Number(i.formulationIndex) : undefined,
    isVehicleOrBase: i.isVehicleOrBase != null ? Boolean(i.isVehicleOrBase) : undefined,
    formulationBlock: i.formulationBlock ? normalizeText(i.formulationBlock, 60) : undefined,
  }));

  const rawParts = Array.isArray(record.parts) ? record.parts : [];
  const slimParts = rawParts.slice(0, 10).map((p) => ({
    partTitle: p.partTitle ? normalizeText(p.partTitle, 60) : undefined,
    phaseNumber: p.phaseNumber != null ? Number(p.phaseNumber) : undefined,
    volume: p.volume ? normalizeText(p.volume, 30) : undefined,
    dosageForm: p.dosageForm ? normalizeText(p.dosageForm, 60) : undefined,
    routeTag: p.routeTag ? normalizeText(p.routeTag, 40) : undefined,
  }));

  const code = record.prescriptionCode || record.prescriptionNumber || record.code || record.fileNumber || `RX-${targetId.slice(0, 6).toUpperCase()}`;
  const rawDate = record.prescriptionDate || record.date || record.dateIssued || '';
  const createdTs = toTimestamp(record.createdAt || record.importedAt || record.dateIssued);

  let dateFormatted = record.dateFormatted || '';
  if (!dateFormatted) {
    const dt = new Date(createdTs);
    if (!Number.isNaN(dt.getTime())) {
      dateFormatted = dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
  }

  const partsCount = Number(
    record.partsCount
    || (rawParts.length > 0 ? rawParts.length : 0)
    || (Array.isArray(record.formulationBlocks) ? record.formulationBlocks.length : 0)
    || record.totalParts
    || 1
  );

  return {
    objectID: targetId,
    id: targetId,
    code,
    rxCode: record.rxCode || code,
    prescriptionCode: code,
    prescriptionNumber: record.prescriptionNumber || code,
    fileNumber: record.fileNumber || code,
    patientName: normalizeText(record.patientName || record.patient?.name || record.patientFullName || '', 120),
    patientId: String(record.patientId || record.patient?.id || ''),
    doctorName: normalizeText(record.doctorName || record.doctor?.name || record.treatingDoctor?.name || '', 120),
    doctorId: String(record.doctorId || record.physicianId || record.doctor?.id || ''),
    clinicName: normalizeText(record.clinicName || record.clinic?.name || (typeof record.clinic === 'string' ? record.clinic : ''), 120),
    clinicId: String(record.clinicId || record.doctor?.clinicId || ''),
    status: String(record.status || record.state || 'pending').toLowerCase().trim(),
    dispensingForm: normalizeText(record.dispensingForm || record.dosageForm || '', 60),
    batchCode: normalizeText(record.batchCode || record.dispensingBatch || '', 60),
    dispensingBatch: normalizeText(record.dispensingBatch || record.batchCode || '', 60),
    expDate: normalizeText(record.expDate || record.expiryDate || '', 40),
    isPrinted: Boolean(record.isPrinted || record.printedAt || Number(record.a4PrintCount || record.printCount || 0) > 0),
    a4PrintCount: Number(record.a4PrintCount || record.printCount || 0),
    date: rawDate || dateFormatted,
    prescriptionDate: rawDate,
    dateIssued: record.dateIssued || rawDate || '',
    dateFormatted,
    rxGroupId: String(record.rxGroupId || record.sessionId || ''),
    sessionId: String(record.sessionId || record.rxGroupId || ''),
    partNumber: record.partNumber || null,
    totalParts: record.totalParts || partsCount,
    partsCount,
    isMultiPart: Boolean(record.isMultiPart || partsCount > 1),
    items: slimItems,
    parts: slimParts.length > 0 ? slimParts : undefined,
    searchableItems: productNames.slice(0, 30),
    itemCount: rawLines.length,
    testType: normalizeText(record.testType || '', 80),
    testName: normalizeText(record.testName || record.fagronDetails?.testName || '', 100),
    treatmentProgram: normalizeText(record.treatmentProgram || record.program || '', 100),
    treatmentTitle: normalizeText(record.treatmentTitle || record.title || record.treatmentType || '', 120),
    total: Number(record.total || record.amount || 0),
    source: normalizeText(record.source || 'portal', 40),
    createdAt_ts: createdTs,
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Patients Serializer
 */
function serializePatient(id, record = {}, enrichment = {}) {
  const targetId = String(id || record.id || record.objectID);
  const name = normalizeText(record.name || record.fullName || `${record.firstName || ''} ${record.lastName || ''}`, 120) || 'Patient';

  const doctorIds = new Set(Array.isArray(record.doctorIds) ? record.doctorIds : []);
  if (record.physicianId) doctorIds.add(record.physicianId);
  if (record.doctorId) doctorIds.add(record.doctorId);
  if (Array.isArray(enrichment.doctorIds)) enrichment.doctorIds.forEach((d) => doctorIds.add(d));

  const docIdsArr = Array.from(doctorIds).filter(Boolean);
  const primaryDoctorId = record.physicianId || record.doctorId || docIdsArr[0] || '';

  const clinicIds = new Set(Array.isArray(record.clinicIds) ? record.clinicIds : []);
  if (record.clinicId) clinicIds.add(record.clinicId);
  if (enrichment.clinicId) clinicIds.add(enrichment.clinicId);

  const resolvedDoctorName = normalizeText(record.physician || record.doctorName || enrichment.doctorName || '', 120);
  const resolvedClinicName = normalizeText(record.clinic || record.clinicName || enrichment.clinicName || '', 120);

  return {
    objectID: targetId,
    id: targetId,
    name,
    fullName: name,
    email: normalizeText(record.email || '', 120),
    phone: normalizeText(record.phone || record.phoneNumber || record.mobile || '', 50),
    status: String(record.status || 'active').toLowerCase().trim(),
    country: normalizeText(record.country || 'AE', 40),
    physician: resolvedDoctorName,
    doctorName: resolvedDoctorName,
    physicianId: primaryDoctorId,
    doctorId: primaryDoctorId,
    doctorIds: docIdsArr,
    clinic: resolvedClinicName,
    clinicName: resolvedClinicName,
    clinicId: Array.from(clinicIds)[0] || '',
    clinicIds: Array.from(clinicIds).filter(Boolean),
    prescriptionCount: Number(enrichment.prescriptionCount ?? record.prescriptionCount ?? 0),
    prescribedProductCategories: Array.from(new Set([...(record.prescribedProductCategories || []), ...(enrichment.categories || [])])).slice(0, 20),
    prescribingDoctorNames: Array.from(new Set([...(record.prescribingDoctorNames || []), ...(enrichment.doctorNames || []), resolvedDoctorName].filter(Boolean))).slice(0, 10),
    createdAt_ts: toTimestamp(record.createdAt),
    lastActivityDate: toTimestamp(record.lastActivityDate || record.updatedAt || record.createdAt),
  };
}

/**
 * Users Serializer
 */
function serializeUser(id, record = {}) {
  const targetId = String(id || record.id || record.objectID);
  const role = String(record.role || (Array.isArray(record.roles) && record.roles[0]) || 'user').toLowerCase().trim();
  const roles = Array.isArray(record.roles) && record.roles.length > 0
    ? record.roles.map((r) => String(r).toLowerCase().trim())
    : [role];
  const isApproved = record.approved === true
    || (record.approved !== false && (record.status === 'active' || record.professionalStatus === 'approved'));
  const channel = record.pricingChannel || record.priceTier || record.pricingTier
    || (role === 'wholesaler' || role === 'wholeseller' ? 'wholesale' : (role === 'doctor' || role === 'clinic' ? 'clinic' : 'retail'));

  const name = normalizeText(
    record.name || record.fullName || record.displayName || `${record.firstName || ''} ${record.lastName || ''}`,
    120
  ) || record.email || 'User';

  return {
    objectID: targetId,
    id: targetId,
    name,
    displayName: normalizeText(record.displayName || record.fullName || name, 120),
    email: normalizeText(record.email || '', 120),
    phone: normalizeText(record.phone || record.mobile || record.phoneNumber || '', 50),
    role,
    roles,
    status: String(record.status || (isApproved ? 'active' : 'pending')).toLowerCase().trim(),
    approved: isApproved,
    companyName: normalizeText(record.companyName || record.institution || record.clinicName || '', 120),
    institution: normalizeText(record.institution || record.companyName || record.clinicName || '', 120),
    country: normalizeText(record.country || record.shippingCountry || '', 60),
    city: normalizeText(record.city || record.shippingCity || '', 60),
    pricingChannel: String(channel),
    priceTier: String(channel),
    clinicId: String(record.clinicId || ''),
    clinicIds: Array.isArray(record.clinicIds) ? record.clinicIds : (record.clinicId ? [record.clinicId] : []),
    zohoContactId: String(record.zohoContactId || ''),
    createdAt_ts: toTimestamp(record.createdAt || record.updatedAt),
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Orders Serializer
 */
function serializeOrder(id, record = {}) {
  const targetId = String(id || record.id || record.objectID);
  const items = Array.isArray(record.items) ? record.items : [];
  const itemNames = items.map((i) => i.productName || i.name || i.title).filter(Boolean).slice(0, 25);

  return {
    objectID: targetId,
    id: targetId,
    orderId: String(record.orderId || record.code || targetId),
    code: String(record.code || record.orderId || `ORD-${targetId.slice(0, 6).toUpperCase()}`),
    customerName: normalizeText(record.customerName || record.clientName || record.patientName || record.customer?.name || '', 120),
    customerEmail: normalizeText(record.customerEmail || record.customer?.email || '', 120),
    doctorId: String(record.doctorId || record.supervisingPhysicianId || record.cartOwnership?.supervisingPhysicianId || ''),
    doctorName: normalizeText(record.doctorName || '', 120),
    wholesalerId: String(record.wholesalerId || ''),
    wholesalerName: normalizeText(record.wholesalerName || '', 120),
    prescriptionId: String(record.prescriptionId || record.metadata?.prescriptionId || ''),
    status: String(record.status || 'processing').toLowerCase().trim(),
    currency: String(record.currency || 'USD').toUpperCase(),
    total: Number(record.grandTotal || record.total || record.amount || 0),
    itemCount: items.length,
    itemNames,
    country: normalizeText(record.country || record.shippingCountry || '', 60),
    createdAt_ts: toTimestamp(record.createdAt),
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Suppliers Serializer -> `atlas_suppliers`
 */
function serializeSupplier(id, record = {}) {
  const targetId = String(id || record.id || record.objectID);
  return {
    objectID: targetId,
    id: targetId,
    name: normalizeText(record.name || record.companyName || '', 120),
    companyName: normalizeText(record.companyName || record.name || '', 120),
    displayName: normalizeText(record.displayName || record.name || record.companyName || '', 120),
    country: normalizeText(record.country || record.originCountry || '', 60),
    category: normalizeText(record.category || (Array.isArray(record.categories) ? record.categories[0] : '') || '', 80),
    categories: Array.isArray(record.categories) ? record.categories.slice(0, 10) : [],
    status: String(record.status || record.statusB2B || 'active').toLowerCase().trim(),
    statusB2B: String(record.statusB2B || record.status || 'active').toLowerCase().trim(),
    email: normalizeText(record.email || '', 120),
    website: normalizeText(record.website || '', 180),
    productsSupplied: Number(record.productsSupplied || 0),
    variantsSupplied: Number(record.variantsSupplied || 0),
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Clinics Serializer -> `atlas_clinics`
 */
function serializeClinic(id, record = {}) {
  const targetId = String(id || record.id || record.objectID);
  return {
    objectID: targetId,
    id: targetId,
    name: normalizeText(record.name || record.clinicName || '', 140),
    country: normalizeText(record.country || '', 60),
    city: normalizeText(record.city || '', 60),
    email: normalizeText(record.email || record.contactEmail || '', 120),
    phone: normalizeText(record.phone || '', 50),
    status: String(record.status || 'active').toLowerCase().trim(),
    specialty: normalizeText(record.specialty || '', 80),
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Physicians Serializer -> `atlas_physicians`
 */
function serializePhysician(id, record = {}) {
  const targetId = String(id || record.id || record.objectID);
  const name = normalizeText(record.name || record.fullName || record.displayName || `${record.firstName || ''} ${record.lastName || ''}`, 120) || 'Physician';
  return {
    objectID: targetId,
    id: targetId,
    name,
    email: normalizeText(record.email || '', 120),
    phone: normalizeText(record.phone || record.mobile || '', 50),
    clinicName: normalizeText(record.clinicName || record.clinic || record.institution || '', 120),
    clinicId: String(record.clinicId || ''),
    specialty: normalizeText(record.specialty || '', 80),
    country: normalizeText(record.country || '', 60),
    status: String(record.status || record.professionalStatus || 'active').toLowerCase().trim(),
    patientCount: Number(record.patientCount || 0),
    prescriptionCount: Number(record.prescriptionCount || 0),
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Quotations / RFQs Serializer -> `atlas_rfqs`
 */
function serializeRfq(id, record = {}, sourceCollection = 'quotations') {
  const targetId = String(id || record.id || record.objectID);
  const items = Array.isArray(record.items) ? record.items : [];
  return {
    objectID: targetId,
    id: targetId,
    code: String(record.quoteNumber || record.rfqCode || record.code || `RFQ-${targetId.slice(0, 6).toUpperCase()}`),
    title: normalizeText(record.title || record.subject || record.clientName || record.supplierName || '', 140),
    clientName: normalizeText(record.clientName || record.customerName || record.clinicName || '', 120),
    supplierName: normalizeText(record.supplierName || '', 120),
    status: String(record.status || 'pending').toLowerCase().trim(),
    sourceCollection,
    itemNames: items.map((i) => i.name || i.productName).filter(Boolean).slice(0, 20),
    itemCount: items.length,
    total: Number(record.total || record.grandTotal || 0),
    currency: String(record.currency || 'USD').toUpperCase(),
    createdAt_ts: toTimestamp(record.createdAt),
    updatedAt_ts: toTimestamp(record.updatedAt || record.createdAt),
  };
}

/**
 * Institutional Inquiries / Leads Serializer -> `atlas_leads`
 */
function serializeLead(id, record = {}, sourceCollection = 'institutional_inquiries') {
  const targetId = String(id || record.id || record.objectID);
  return {
    objectID: targetId,
    id: targetId,
    name: normalizeText(record.name || record.contactName || record.fullName || '', 120),
    email: normalizeText(record.email || '', 120),
    company: normalizeText(record.company || record.organization || record.clinicName || record.institution || '', 140),
    country: normalizeText(record.country || '', 60),
    interest: normalizeText(record.interest || record.productName || record.subject || '', 160),
    message: normalizeText(record.message || record.notes || '', 400),
    status: String(record.status || 'new').toLowerCase().trim(),
    sourceCollection,
    leadScore: Number(record.leadScore || record.score || 0),
    createdAt_ts: toTimestamp(record.createdAt),
  };
}

/**
 * Clinical Studies / PubMed Cache Serializer -> `clinical_studies`
 */
function serializeClinicalStudy(id, record = {}) {
  const targetId = String(id || record.pmid || record.id || record.objectID);
  return {
    objectID: targetId,
    id: targetId,
    pmid: String(record.pmid || targetId),
    title: normalizeText(record.title || '', 260),
    abstract: normalizeText(record.abstract || record.summary || '', 800),
    peptide: normalizeText(record.peptide || record.compound || record.query || '', 100),
    journal: normalizeText(record.journal || '', 120),
    year: Number(record.year || 0) || null,
    url: normalizeText(record.url || (record.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${record.pmid}/` : ''), 200),
    updatedAt_ts: toTimestamp(record.updatedAt || record.cachedAt || record.createdAt),
  };
}

module.exports = {
  CANONICAL_INDICES,
  getAlgoliaAdminClient,
  toTimestamp,
  slugifyKey,
  serializeProduct,
  serializeProtocol,
  serializePrescription,
  serializePatient,
  serializeUser,
  serializeOrder,
  serializeSupplier,
  serializeClinic,
  serializePhysician,
  serializeRfq,
  serializeLead,
  serializeClinicalStudy,
};
