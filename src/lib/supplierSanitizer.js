const SUPPLIER_TEXT_REGEX = /\b(lotusland(\s+limited)?|lotus\s*land|pharmapolis(\s+compounding\s+pharmacy)?(\s+bulgaria)?|np\s*labs?|dn\s*labs?|fagron|bioblend|ilapo|internationale\s+ludwigs[- ]arzneimittel)\b/gi;

function isNpLabsSupplierHint(value) {
  const s = String(value || '').toLowerCase().trim();
  if (!s) return false;
  return (
    s.includes('nplab') ||
    s.includes('np-lab') ||
    s.includes('np lab') ||
    s === 'npl'
  );
}

/**
 * Returns true if a product record belongs exclusively to NP LABS (inactive supplier).
 * Used to exclude NP LABS from public pellet pricing, public product pages, and PDFs,
 * while keeping `nplabPelletsRegistry.js` intact for internal price comparison benchmarks.
 */
export function isNpLabsExclusiveRecord(product) {
  if (!product || typeof product !== 'object') return false;
  const id = String(product.id || '').toLowerCase().trim();
  const slug = String(product.slug || '').toLowerCase().trim();
  const sku = String(product.sku || '').toLowerCase().trim();

  if (id.startsWith('nplab-') || slug.startsWith('nplab-') || sku.startsWith('sku-nplab-')) {
    return true;
  }

  if (
    isNpLabsSupplierHint(product.supplierId) ||
    isNpLabsSupplierHint(product.supplier) ||
    isNpLabsSupplierHint(product.supplierName) ||
    isNpLabsSupplierHint(product.brand) ||
    isNpLabsSupplierHint(product.manufacturer)
  ) {
    return true;
  }

  const supplierIds = Array.isArray(product.supplierIds) ? product.supplierIds.filter(Boolean) : [];
  if (supplierIds.length > 0 && supplierIds.every((s) => isNpLabsSupplierHint(s))) {
    return true;
  }

  const suppliers = Array.isArray(product.suppliers) ? product.suppliers.filter(Boolean) : [];
  if (suppliers.length > 0 && suppliers.every((s) => isNpLabsSupplierHint(s))) {
    return true;
  }

  return false;
}

/**
 * Removes NP LABS variants, supplierOffers, and supplierIds from a multi-supplier product
 * before rendering it in public pricing, public product pages, or PDFs.
 */
export function stripNpLabsFromProduct(product) {
  if (!product || typeof product !== 'object') return product;
  const next = { ...product };

  if (Array.isArray(next.variants)) {
    next.variants = next.variants.filter((v) => {
      if (!v || typeof v !== 'object') return true;
      const vid = String(v.id || '').toLowerCase();
      const vsku = String(v.sku || '').toLowerCase();
      if (vid.startsWith('nplab-') || vsku.startsWith('sku-nplab-')) return false;
      if (isNpLabsSupplierHint(v.supplierId) || isNpLabsSupplierHint(v.supplier) || isNpLabsSupplierHint(v.supplierName)) {
        return false;
      }
      return true;
    });
  }

  if (Array.isArray(next.supplierOffers)) {
    next.supplierOffers = next.supplierOffers.filter((offer) => {
      if (!offer || typeof offer !== 'object') return true;
      return !isNpLabsSupplierHint(offer.supplierId) && !isNpLabsSupplierHint(offer.supplierName) && !isNpLabsSupplierHint(offer.supplier);
    });
  }

  if (Array.isArray(next.supplierIds)) {
    next.supplierIds = next.supplierIds.filter((s) => !isNpLabsSupplierHint(s));
  }
  if (Array.isArray(next.suppliers)) {
    next.suppliers = next.suppliers.filter((s) => !isNpLabsSupplierHint(s));
  }

  return next;
}

export function filterActivePublicPellets(products = []) {
  if (!Array.isArray(products)) return [];
  return products
    .filter((p) => p && !isNpLabsExclusiveRecord(p))
    .map((p) => stripNpLabsFromProduct(p));
}

export function scrubSupplierText(val) {
  if (typeof val !== 'string') return val;
  return val
    .replace(/\s*·\s*(Lotusland|Lotus\s*Land|Pharmapolis|NP\s*Labs?|DN\s*Labs?|Fagron|BioBlend|ilapo|Internationale\s+Ludwigs[- ]Arzneimittel)[^·]*/gi, '')
    .replace(SUPPLIER_TEXT_REGEX, 'EU GMP Facility')
    .replace(/\(\s*Bulgaria\s*\)/gi, '(EU)')
    .replace(/\b(Bulgaria|Plovdiv|Sofia)\b/gi, 'Europe')
    .replace(/pharmapolis\.bg|pharmapolisplovdiv@gmail\.com/gi, 'atlashealth-services.com')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function scrubSku(sku) {
  if (typeof sku !== 'string') return sku;
  return sku
    .replace(/^SKU-PHARM-/i, 'SKU-EU-')
    .replace(/^SKU-NPLAB-/i, 'SKU-EU-')
    .replace(/^SKU-DN-/i, 'SKU-AT-');
}

/**
 * Zero-Trust server/client sanitizer for public catalog & pricing payloads.
 * When `isAdmin` is false, strips all supplier identifiers, wholesale cost fields,
 * country-of-origin hints, and supplier SKU prefixes from the serialized payload.
 */
export function sanitizePublicProductForViewer(product, { isAdmin = false } = {}) {
  if (!product || typeof product !== 'object') return product;

  if (isAdmin) {
    return {
      ...product,
      adminSupplierLabel:
        product.supplierName ||
        product.supplier ||
        product.manufacturer ||
        product.brand ||
        null,
    };
  }

  const sanitized = { ...product };
  delete sanitized.supplier;
  delete sanitized.supplierName;
  delete sanitized.supplierId;
  delete sanitized.manufacturer;
  delete sanitized.vendor;
  delete sanitized.vendorName;
  delete sanitized.originCountry;
  delete sanitized.supplierOffers;
  delete sanitized.availableSuppliers;
  delete sanitized.activeSupplierId;
  delete sanitized.activeSupplierName;
  delete sanitized.dispensingPharmacy;
  delete sanitized.supplierSku;
  delete sanitized.supplierRef;
  delete sanitized.costPriceEur;
  delete sanitized.pharmapolisPrice;
  delete sanitized.nplabPrice;
  delete sanitized.adminSupplierLabel;

  if (sanitized.sku) sanitized.sku = scrubSku(sanitized.sku);
  if (sanitized.name) sanitized.name = scrubSupplierText(sanitized.name);
  if (sanitized.canonicalName) sanitized.canonicalName = scrubSupplierText(sanitized.canonicalName);
  if (sanitized.commercialName) sanitized.commercialName = scrubSupplierText(sanitized.commercialName);
  if (sanitized.displayName) sanitized.displayName = scrubSupplierText(sanitized.displayName);
  if (sanitized.brand) sanitized.brand = scrubSupplierText(sanitized.brand);
  if (sanitized.provenance) sanitized.provenance = scrubSupplierText(sanitized.provenance);
  if (sanitized.laboratory) sanitized.laboratory = scrubSupplierText(sanitized.laboratory);
  if (sanitized.shortDescription) sanitized.shortDescription = scrubSupplierText(sanitized.shortDescription);
  if (sanitized.description) sanitized.description = scrubSupplierText(sanitized.description);
  if (sanitized.clinicalFocus) sanitized.clinicalFocus = scrubSupplierText(sanitized.clinicalFocus);
  if (sanitized.stockStatus) sanitized.stockStatus = scrubSupplierText(sanitized.stockStatus);

  const scrubVariantObject = (v) => {
    if (!v || typeof v !== 'object') return v;
    const cv = { ...v };
    delete cv.supplier;
    delete cv.supplierName;
    delete cv.supplierId;
    delete cv.supplierSku;
    delete cv.netTransferPriceEur;
    delete cv.distributorDiscountPct;
    if (cv.sku) cv.sku = scrubSku(cv.sku);
    if (cv.name) cv.name = scrubSupplierText(cv.name);
    if (typeof cv.id === 'string' && /lotusland|pharmapolis|nplab/i.test(cv.id)) {
      cv.id = cv.id.replace(/^(lotusland|pharmapolis|nplab)[-_]?/i, 'atlas-');
    }
    if (cv.pricing && typeof cv.pricing === 'object') {
      const vp = { ...cv.pricing };
      delete vp.master;
      delete vp.costPriceEur;
      delete vp.supplierCost;
      cv.pricing = vp;
    }
    return cv;
  };

  if (Array.isArray(sanitized.variants)) {
    sanitized.variants = sanitized.variants.map(scrubVariantObject);
  }

  if (sanitized.processedHierarchy && typeof sanitized.processedHierarchy === 'object') {
    const ph = { ...sanitized.processedHierarchy };
    const supplierTextCheck = new RegExp(SUPPLIER_TEXT_REGEX.source, 'i');
    const supplierIdMap = new Map();

    if (Array.isArray(ph.suppliers)) {
      ph.suppliers = ph.suppliers.map((s, idx) => {
        if (!s || typeof s !== 'object') return scrubSupplierText(s);
        const cs = { ...s };
        if (typeof cs.id === 'string' && supplierTextCheck.test(cs.id)) {
          const maskedId = `supplier-eu-gmp-${idx + 1}`;
          supplierIdMap.set(cs.id, maskedId);
          cs.id = maskedId;
        }
        if (typeof cs.name === 'string') {
          cs.name = supplierTextCheck.test(cs.name)
            ? 'Atlas Verified Network'
            : scrubSupplierText(cs.name);
        }
        if (typeof cs.label === 'string') cs.label = scrubSupplierText(cs.label);
        if (typeof cs.displayName === 'string') cs.displayName = scrubSupplierText(cs.displayName);
        delete cs.supplierSku;
        delete cs.originCountry;
        return cs;
      });
    }

    if (ph.variantIndex && typeof ph.variantIndex === 'object') {
      const cleanIndex = {};
      for (const [rawKey, rawVal] of Object.entries(ph.variantIndex)) {
        let cleanKey = rawKey;
        for (const [oldId, newId] of supplierIdMap.entries()) {
          if (cleanKey.includes(oldId)) {
            cleanKey = cleanKey.split(oldId).join(newId);
          }
        }
        if (supplierTextCheck.test(cleanKey)) {
          cleanKey = cleanKey.replace(SUPPLIER_TEXT_REGEX, 'eu-gmp');
        }
        cleanIndex[cleanKey] = scrubVariantObject(rawVal);
      }
      ph.variantIndex = cleanIndex;
    }

    delete ph.availableSuppliers;
    delete ph.defaultSupplierId;
    delete ph.activeSupplierId;
    sanitized.processedHierarchy = ph;
  }

  if (sanitized.pricing && typeof sanitized.pricing === 'object') {
    const cleanPricing = { ...sanitized.pricing };
    delete cleanPricing.costPriceEur;
    delete cleanPricing.supplierCost;
    delete cleanPricing.master;
    sanitized.pricing = cleanPricing;
  }

  if (sanitized.equipmentSpecs && typeof sanitized.equipmentSpecs === 'object') {
    const scrubEquipmentItem = (it) => {
      if (!it || typeof it !== 'object') return it;
      const copy = { ...it };
      delete copy.netTransferPriceEur;
      delete copy.distributorDiscountPct;
      delete copy.master;
      return copy;
    };
    const specs = { ...sanitized.equipmentSpecs };
    delete specs.netTransferPriceEur;
    delete specs.distributorDiscountPct;
    if (specs.commercialTerms) {
      const ct = { ...specs.commercialTerms };
      delete ct.standardDiscountPct;
      delete ct.sparesDiscountPct;
      delete ct.chillerDiscountPct;
      specs.commercialTerms = ct;
    }
    for (const key of ['vacuumPumps', 'chambersAndManifolds', 'factoryOptions', 'associatedServices', 'labwareConsumables', 'sparePartKits']) {
      if (Array.isArray(specs[key])) {
        specs[key] = specs[key].map(scrubEquipmentItem);
      }
    }
    sanitized.equipmentSpecs = specs;
  }

  return sanitized;
}
