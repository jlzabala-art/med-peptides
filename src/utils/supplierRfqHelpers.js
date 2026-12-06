/**
 * Pure domain helpers for Multi-Supplier RFQ normalization and recommendations.
 */

/**
 * Resolves the primary contact email from a Firestore supplier document.
 * @param {object} supplier
 * @returns {string}
 */
export function resolveSupplierEmail(supplier = {}) {
  const candidates = [
    supplier.email,
    supplier.contact_email,
    supplier.contactEmail,
    ...(Array.isArray(supplier.contacts) ? supplier.contacts.map((c) => c?.email) : []),
  ];
  for (const c of candidates) {
    if (typeof c === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.trim())) {
      return c.trim();
    }
  }
  return '';
}

/**
 * Resolves the primary contact person name from a Firestore supplier document.
 * @param {object} supplier
 * @returns {string}
 */
export function resolveSupplierContact(supplier = {}) {
  if (Array.isArray(supplier.contacts)) {
    const primary = supplier.contacts.find((c) => c?.isPrimary && c?.name) || supplier.contacts.find((c) => c?.name);
    if (primary?.name) return String(primary.name).trim();
  }
  return String(
    supplier.contactName ||
    supplier.contact_name ||
    supplier.contact ||
    ''
  ).trim();
}

/**
 * Normalizes a supplier Firestore document for the Multi-Supplier RFQ selector.
 */
export function normalizeSupplierRecord(docId, data = {}) {
  const categoryText = [
    data.category,
    data.type,
    ...(Array.isArray(data.categories) ? data.categories : []),
    ...(Array.isArray(data.specialties) ? data.specialties : []),
  ]
    .filter(Boolean)
    .join(' · ');

  let group = 'other';
  const lower = categoryText.toLowerCase();
  if (/pharma|wholesal|distributor|§73\.3|import\/export/.test(lower)) {
    group = 'pharma_wholesale';
  } else if (/compounding/.test(lower)) {
    group = 'compounding';
  } else if (/raw_material|raw material|api/.test(lower)) {
    group = 'api_raw';
  } else if (/peptide/.test(lower)) {
    group = 'peptides';
  } else if (/genetic|diagnostic|lab/.test(lower)) {
    group = 'diagnostics';
  }

  return {
    id: docId,
    name: data.displayName || data.companyName || data.name || docId,
    companyName: data.companyName || data.name || data.displayName || docId,
    email: resolveSupplierEmail(data),
    contactName: resolveSupplierContact(data),
    country: data.country || data.originCountry || '',
    category: data.category || data.type || 'Supplier',
    type: data.type || '',
    group,
    customerReferenceCode: data.customerReferenceCode || '',
    currency: data.currency || data.defaultCurrency || data.commercialTerms?.currency || 'EUR',
    incoterm: data.commercialTerms?.incoterm || '',
    status: data.status || 'active',
    commercialTerms: data.commercialTerms || null,
    contacts: Array.isArray(data.contacts) ? data.contacts : [],
  };
}

/**
 * Scores and suggests suppliers based on the requested items.
 * @param {Array<object>} items
 * @param {Array<object>} suppliers
 * @returns {{ recommendedIds: string[], reasonById: Record<string, string> }}
 */
export function recommendSuppliersForItems(items = [], suppliers = []) {
  const text = items
    .map((i) => `${i.name || ''} ${i.strength || ''} ${i.unit || ''} ${i.notes || ''}`)
    .join(' ')
    .toLowerCase();

  const isHospitalInjectable =
    /\b(ampoule|ampoules|iv infusion|infusion|ephedrine|cisatracurium|triamcinolone|kenacort|epinephrine|adrenaline|metoclopramide|hydrocortisone|perfalgan|paracetamol|dexamethasone|neostigmine|labetalol|konakion|succinylcholine|suxamethonium|cerebrolysin)\b/.test(
      text
    );
  const isApiOrRaw = /\b(api|raw|powder|gram|kg|hplc|lyophilized|peptide)\b/.test(text);

  const recommendedIds = [];
  const reasonById = {};

  for (const sup of suppliers) {
    if (!sup.email) continue;
    const supText = `${sup.companyName} ${sup.category} ${sup.type} ${sup.country}`.toLowerCase();

    if (isHospitalInjectable) {
      if (
        sup.group === 'pharma_wholesale' ||
        /ilapo|runge|hispaphar|free-farma|med-x-press|krebs|phi pharma/.test(supText)
      ) {
        if (!/pharmamedic/.test(supText)) {
          recommendedIds.push(sup.id);
          reasonById[sup.id] = 'EU Pharma Wholesaler / Hospital Export';
        }
      }
    } else if (isApiOrRaw) {
      if (sup.group === 'api_raw' || sup.group === 'peptides' || sup.group === 'compounding') {
        recommendedIds.push(sup.id);
        reasonById[sup.id] = sup.category || 'API & Peptide Supplier';
      }
    }
  }

  return { recommendedIds, reasonById };
}
