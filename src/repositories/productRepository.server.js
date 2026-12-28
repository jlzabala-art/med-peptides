/**
 * productRepository.server.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Server-Side Isomorphic Product Repository for Next.js Server Components and API Routes.
 * Executes queries directly via Firebase Admin SDK (`adminDb`).
 * Applies identical canonical normalization, schema derive, zero-trust sanitization
 * and variant extraction.
 */

import { adminDb } from '@/lib/firebaseAdmin';
import { serializeFirestoreData } from '@/lib/serializeFirestore';
import { normalizeProduct } from './mappers';
import { filterProductVariantsStrictly } from '@/utils/strictFilterEngine';
import { processProductVariants } from '@/utils/productVariantProcessing';
import { sanitizePublicProduct } from './publicDataSanitizer';
import { deriveCanonicalIdentity } from '@/utils/canonicalProductRegistry';
import { isNpLabsExclusiveRecord, stripNpLabsFromProduct } from '@/lib/supplierSanitizer';
import { getClinicalSupplementBySlug } from '@/data/clinicalSupplementsRegistry';
import { getTeletestProductBySlug } from '@/data/teletestRegistry';
import { getLotuslandPeptideBySlug } from '@/data/lotuslandPeptidesRegistry';
import { getMcgProductBySlug } from '@/data/mcgInciRegistry';
import { getNormaProductBySlug } from '@/data/normaHellasRegistry';
import { getPharmapolisPelletBySlug } from '@/data/pharmapolisPelletsRegistry';
import { getTelstarEquipmentBySlug } from '@/data/telstarLyophilizersRegistry';

const PUBLIC_PRODUCT_RAM_CACHE = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes (Golden Rule #2)

export function invalidatePublicProductCache(slug) {
  if (!slug) {
    PUBLIC_PRODUCT_RAM_CACHE.clear();
    return;
  }
  const s = decodeURIComponent(slug).toLowerCase().trim();
  for (const key of PUBLIC_PRODUCT_RAM_CACHE.keys()) {
    if (key.startsWith(s)) PUBLIC_PRODUCT_RAM_CACHE.delete(key);
  }
}

function matchVariantSupplier(v, targetFilter) {
  if (!targetFilter) return false;
  const normalize = (s) =>
    String(s || '')
      .toLowerCase()
      .replace(/^supplier[-_]/, '')
      .replace(/[-_\s]+/g, '');
  const cleanTarget = normalize(targetFilter);
  if (!cleanTarget) return false;

  const suppId = normalize(v.supplierId);
  const suppName = normalize(v.supplierName);
  const supp = normalize(v.supplier);

  return (
    suppId === cleanTarget ||
    suppName === cleanTarget ||
    supp === cleanTarget ||
    (suppId && cleanTarget && (suppId.includes(cleanTarget) || cleanTarget.includes(suppId))) ||
    (suppName && cleanTarget && (suppName.includes(cleanTarget) || cleanTarget.includes(suppName))) ||
    (supp && cleanTarget && (supp.includes(cleanTarget) || cleanTarget.includes(supp)))
  );
}

/**
 * Pure helper to merge a live Firestore TeleTest document with canonical English
 * clinical specs from `teletestRegistry.js` while keeping live commercial fields
 * (`price`, `status`, `inStock`, `variants`) and stashing Firestore Spanish copy under `.es`.
 */
export function enrichTeletestProduct(dbDoc, fallbackSlug = '') {
  if (!dbDoc) return null;
  const reg = getTeletestProductBySlug(dbDoc.id) || getTeletestProductBySlug(dbDoc.slug) || getTeletestProductBySlug(fallbackSlug);
  if (!reg) return dbDoc;
  return {
    ...dbDoc,
    ...reg,
    id: dbDoc.id || reg.id,
    slug: dbDoc.slug || fallbackSlug || reg.slug || dbDoc.id,
    price: dbDoc.price ?? reg.price,
    status: dbDoc.status || reg.status,
    inStock: dbDoc.inStock ?? reg.inStock,
    variants: Array.isArray(dbDoc.variants) && dbDoc.variants.length > 0 ? dbDoc.variants : reg.variants,
    es: {
      ...(reg.es || {}),
      ...(dbDoc.name ? { name: dbDoc.name, title: dbDoc.title || dbDoc.name } : {}),
      ...(dbDoc.shortDescription ? { shortDescription: dbDoc.shortDescription } : {}),
      ...(dbDoc.description ? { description: dbDoc.description } : {}),
    },
  };
}

function resolveStaticRegistryFallback(target) {
  const pelletProduct = getPharmapolisPelletBySlug(target);
  if (pelletProduct) {
    const sanitized = sanitizePublicProduct(pelletProduct, pelletProduct.variants || []);
    const processedHierarchy = processProductVariants(sanitized.variants || pelletProduct.variants || []);
    return {
      ...pelletProduct,
      ...sanitized,
      isSingleSupplierLocked: true,
      availableSuppliers: [{ id: 'supplier-atlas-eu-gmp', name: 'EU GMP Certified Network', isPen: false, isSpray: false }],
      activeSupplierId: 'supplier-atlas-eu-gmp',
      processedHierarchy,
    };
  }

  const teletestProduct = getTeletestProductBySlug(target);
  if (teletestProduct) {
    const sanitized = sanitizePublicProduct(teletestProduct, teletestProduct.variants || []);
    const processedHierarchy = processProductVariants(sanitized.variants || teletestProduct.variants || []);
    return {
      ...teletestProduct,
      ...sanitized,
      isSingleSupplierLocked: true,
      availableSuppliers: [{ id: 'supplier-teletest', name: 'TeleTest Analytika', isPen: false, isSpray: false }],
      activeSupplierId: 'supplier-teletest',
      processedHierarchy,
    };
  }

  const supplement = getClinicalSupplementBySlug(target);
  if (supplement) {
    const sanitized = sanitizePublicProduct(supplement, supplement.variants || []);
    const processedHierarchy = processProductVariants(sanitized.variants || supplement.variants || []);
    return {
      ...supplement,
      ...sanitized,
      isSingleSupplierLocked: true,
      availableSuppliers: [{ id: 'supplier-atlas-eu-gmp', name: 'EU GMP Certified Network', isPen: false, isSpray: false }],
      activeSupplierId: 'supplier-atlas-eu-gmp',
      processedHierarchy,
    };
  }

  const lotusPeptide = getLotuslandPeptideBySlug(target);
  if (lotusPeptide) {
    const sanitized = sanitizePublicProduct(lotusPeptide, lotusPeptide.variants || []);
    const processedHierarchy = processProductVariants(sanitized.variants || lotusPeptide.variants || []);
    return {
      ...lotusPeptide,
      ...sanitized,
      isSingleSupplierLocked: true,
      availableSuppliers: [{ id: 'supplier-lotusland', name: 'European Lyophilization Hub', isPen: false, isSpray: false }],
      activeSupplierId: 'supplier-lotusland',
      processedHierarchy,
    };
  }

  const mcgProduct = getMcgProductBySlug(target);
  if (mcgProduct) {
    const sanitized = sanitizePublicProduct(mcgProduct, mcgProduct.variants || []);
    const processedHierarchy = processProductVariants(sanitized.variants || mcgProduct.variants || []);
    return {
      ...mcgProduct,
      ...sanitized,
      isSingleSupplierLocked: true,
      availableSuppliers: [{ id: 'supplier-mcg', name: 'MCG Cosmetics', isPen: false, isSpray: true }],
      activeSupplierId: 'supplier-mcg',
      processedHierarchy,
    };
  }

  const normaProduct = getNormaProductBySlug(target);
  if (normaProduct) {
    const sanitized = sanitizePublicProduct(normaProduct, normaProduct.variants || []);
    const processedHierarchy = processProductVariants(sanitized.variants || []);
    return {
      ...sanitized,
      priceVisibility: 'registered_doctors_only',
      requiresDoctorAuthForPricing: true,
      isProfessional: true,
      requiresPrescription: true,
      professional_use_only: true,
      atcCode: normaProduct.atcCode,
      coaData: normaProduct.coaData,
      composition: normaProduct.composition,
      indications: normaProduct.indications,
      contraindications: normaProduct.contraindications,
      posology: normaProduct.posology,
      pharmacokinetics: normaProduct.pharmacokinetics,
      isSingleSupplierLocked: true,
      availableSuppliers: [{ id: 'supplier-norma-hellas', name: 'NORMA HELLAS S.A.', isPen: false, isSpray: false }],
      activeSupplierId: 'supplier-norma-hellas',
      processedHierarchy,
    };
  }

  const telstarProduct = getTelstarEquipmentBySlug(target);
  if (telstarProduct) {
    const sanitized = sanitizePublicProduct(telstarProduct, telstarProduct.variants || []);
    const processedHierarchy = processProductVariants(sanitized.variants || telstarProduct.variants || []);
    return {
      ...telstarProduct,
      ...sanitized,
      equipmentSpecs: telstarProduct.equipmentSpecs,
      isSingleSupplierLocked: true,
      availableSuppliers: [{ id: 'supplier-syntegon-telstar', name: 'Telstar — A Syntegon Company', isPen: false, isSpray: false }],
      activeSupplierId: 'supplier-syntegon-telstar',
      processedHierarchy,
    };
  }

  return null;
}

export const productRepositoryServer = {
  /**
   * Fetch a single product by ID or slug on the server
   */
  async getProduct(productId) {
    if (!productId || !adminDb) return null;
    try {
      const docRef = adminDb.collection('products').doc(productId);
      const snap = await docRef.get();
      if (!snap.exists) return null;

      const pData = { id: snap.id, ...snap.data() };

      // Load variants subcollection if available
      const vSnap = await docRef.collection('variants').get();
      if (!vSnap.empty) {
        pData.variants = vSnap.docs.map((vd) => ({ id: vd.id, ...vd.data() }));
      }

      return normalizeProduct(pData, pData.id);
    } catch (err) {
      console.error(`[productRepositoryServer.getProduct] Error fetching ${productId}:`, err);
      return null;
    }
  },

  /**
   * Resolves a public product monograph by slug/ID/canonical alias with Layer-1 RAM caching,
   * NP-Labs exclusion, variant supplier filtering, and zero-trust sanitization.
   */
  async getPublicProductBySlug(slug, { supplierFilter = null } = {}) {
    if (!adminDb || !slug) return null;
    const target = decodeURIComponent(slug).toLowerCase().trim();
    const cacheKey = `${target}::${supplierFilter || 'all'}`;

    const cached = PUBLIC_PRODUCT_RAM_CACHE.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data;
    }

    let doc = null;

    const byId = await adminDb.collection('products').doc(target).get().catch(() => null);
    if (byId?.exists && byId.data().status !== 'archived' && byId.data().status !== 'hidden') {
      doc = byId;
    }

    if (!doc) {
      const canonicalIdent = deriveCanonicalIdentity({ id: target, name: target });
      if (canonicalIdent.isRecognized && canonicalIdent.canonicalKey && canonicalIdent.canonicalKey !== target) {
        const canonicalDoc = await adminDb.collection('products').doc(canonicalIdent.canonicalKey).get().catch(() => null);
        if (canonicalDoc?.exists && canonicalDoc.data().status !== 'archived' && canonicalDoc.data().status !== 'hidden') {
          doc = canonicalDoc;
        }
      }
    }

    if (!doc) {
      const bySlug = await adminDb.collection('products').where('slug', '==', target).limit(1).get().catch(() => null);
      if (bySlug && !bySlug.empty) doc = bySlug.docs[0];
    }

    if (!doc) {
      const byPrefix = await adminDb
        .collection('products')
        .where('slug', '>=', target)
        .where('slug', '<=', target + '\uf8ff')
        .limit(1)
        .get()
        .catch(() => null);
      if (byPrefix && !byPrefix.empty) doc = byPrefix.docs[0];
    }

    if (!doc) {
      const staticFallback = resolveStaticRegistryFallback(target);
      if (staticFallback) {
        PUBLIC_PRODUCT_RAM_CACHE.set(cacheKey, {
          data: staticFallback,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
      }
      return staticFallback;
    }

    let raw = { id: doc.id, ...doc.data() };
    raw.slug = raw.slug || doc.id || slug;

    // Enrich TeleTest products from canonical English registry (fixes SSR <title>/OG metadata too)
    if (
      String(raw.id || '').startsWith('teletest-') ||
      String(target || '').startsWith('teletest-') ||
      raw.supplierId === 'supplier-teletest'
    ) {
      raw = enrichTeletestProduct(raw, target);
    }

    if (raw.status === 'hidden' || raw.status === 'archived') {
      const fallbackTarget = raw.redirectSlug || raw.canonicalKey;
      if (fallbackTarget && fallbackTarget !== target) {
        return this.getPublicProductBySlug(fallbackTarget, { supplierFilter });
      }
      return null;
    }

    const rawType = (raw.type || raw.product_type || raw.primaryType || '').toLowerCase();
    const rawCategory = (raw.category || raw.categoryId || raw.therapeutic_category || '').toLowerCase();
    const isPelletRecord =
      rawType === 'pellet' || raw.isPellet === true || raw.is_pellet === true || rawCategory.includes('pellet');
    if (isPelletRecord && isNpLabsExclusiveRecord(raw)) {
      return null;
    }
    if (isPelletRecord) {
      raw = stripNpLabsFromProduct(raw);
    }

    const isTelstarEquipment =
      rawType === 'lab_equipment' || rawCategory === 'equipment' || target.startsWith('telstar-');
    const isNonPeptide =
      !isTelstarEquipment &&
      (rawType === 'device' || rawType === 'supply' || rawCategory.includes('device') || rawCategory.includes('syringe'));
    if (isNonPeptide) return null;

    let rawVariants = Array.isArray(raw.variants) && raw.variants.length > 0 ? raw.variants : null;
    if (!rawVariants) {
      const varSnap = await doc.ref.collection('variants').get().catch(() => null);
      rawVariants = (varSnap?.docs || []).map((v) => ({ id: v.id, ...v.data() }));
    }
    if (isPelletRecord && Array.isArray(rawVariants)) {
      rawVariants = stripNpLabsFromProduct({ variants: rawVariants }).variants || [];
    }

    const allAvailableSuppliers = [];
    const seenSupplierKeys = new Set();
    for (const v of rawVariants || []) {
      const sId = v.supplierId || '';
      if (!sId) continue;
      const cleanId = sId.startsWith('supplier-') ? sId : `supplier-${sId}`;
      if (!seenSupplierKeys.has(cleanId)) {
        seenSupplierKeys.add(cleanId);
        const isMagenta = cleanId.includes('magenta');
        const isLotusland = cleanId.includes('lotus');
        const sName =
          v.supplierName || (isMagenta ? 'Magenta' : isLotusland ? 'European Lyophilization Hub' : cleanId);
        const pStr = String(v.presentation || '').toLowerCase();
        allAvailableSuppliers.push({
          id: cleanId,
          name: sName,
          isPen: isMagenta || pStr.includes('pen') || pStr.includes('cartridge'),
          isSpray: pStr.includes('spray') || pStr.includes('nasal'),
        });
      }
    }

    const isDiagnosticProduct = Boolean(
      raw.category === 'diagnostic_test' ||
        raw.category === 'diagnostic_tests' ||
        raw.productType === 'diagnostic' ||
        raw.type === 'diagnostic' ||
        (raw.id && (raw.id.startsWith('bloodo-') || raw.id.startsWith('teletest-') || raw.id.endsWith('-test'))) ||
        raw.supplierId === 'supplier-bloodo' ||
        raw.supplierId === 'supplier-teletest'
    );

    const hasLotusland =
      !isDiagnosticProduct &&
      (rawVariants || []).some((v) => matchVariantSupplier(v, 'supplier-lotusland') || matchVariantSupplier(v, 'lotusland'));
    const inherentSupplier = isDiagnosticProduct
      ? raw.supplierId ||
        (rawVariants && rawVariants[0]?.supplierId) ||
        (raw.id?.startsWith('teletest-') ? 'supplier-teletest' : 'supplier-bloodo')
      : hasLotusland && (!supplierFilter || supplierFilter.toLowerCase() === 'all')
        ? 'supplier-lotusland'
        : raw.supplierId || (rawVariants && rawVariants[0]?.supplierId) || (rawVariants && rawVariants[0]?.supplier);

    const targetSupplier = isDiagnosticProduct
      ? inherentSupplier
      : supplierFilter && supplierFilter.toLowerCase() !== 'all'
        ? supplierFilter
        : inherentSupplier && !String(inherentSupplier).toLowerCase().includes('unknown')
          ? inherentSupplier
          : 'supplier-lotusland';

    let filtered = (rawVariants || []).filter((v) => matchVariantSupplier(v, targetSupplier));
    if (filtered.length === 0 && (targetSupplier === 'unknown_supplier' || targetSupplier.includes('unknown') || isDiagnosticProduct)) {
      filtered = rawVariants || [];
    }

    if (filtered.length > 0) {
      rawVariants = filtered;
      const matchedSupp =
        filtered[0].supplierName || filtered[0].supplier || raw.supplierName || raw.supplier || targetSupplier;
      const matchedSuppId =
        filtered[0].supplierId ||
        raw.supplierId ||
        (targetSupplier.startsWith('supplier-') ? targetSupplier : `supplier-${targetSupplier}`);
      raw.supplierName = matchedSupp;
      raw.supplier = matchedSupp;
      raw.supplierId = matchedSuppId;
      raw.suppliers = [matchedSuppId];
      raw.supplierIds = [matchedSuppId];
      raw.isSingleSupplierLocked = true;
    } else {
      const fallbackSupp =
        raw.supplierName ||
        raw.supplier ||
        (rawVariants && rawVariants[0]?.supplierName) ||
        (rawVariants && rawVariants[0]?.supplier) ||
        (isDiagnosticProduct ? 'Bloodo UAB' : null);
      const fallbackSuppId =
        raw.supplierId || (rawVariants && rawVariants[0]?.supplierId) || (isDiagnosticProduct ? 'supplier-bloodo' : null);
      if (fallbackSupp && fallbackSuppId) {
        raw.supplierName = fallbackSupp;
        raw.supplier = fallbackSupp;
        raw.supplierId = fallbackSuppId;
        raw.suppliers = [fallbackSuppId];
        raw.supplierIds = [fallbackSuppId];
        raw.isSingleSupplierLocked = true;
      } else {
        raw.isSingleSupplierLocked = false;
        raw.supplierName = 'Certified Clinical Laboratories';
        raw.supplier = 'Multi-Source';
      }
    }

    const sanitized = sanitizePublicProduct(raw, rawVariants);
    const processedHierarchy = processProductVariants(sanitized.variants || []);

    const result = {
      ...sanitized,
      ...(raw.coaData ? { coaData: raw.coaData } : {}),
      isSingleSupplierLocked: Boolean(raw.isSingleSupplierLocked),
      availableSuppliers: allAvailableSuppliers,
      activeSupplierId: raw.supplierId || targetSupplier,
      processedHierarchy,
    };

    PUBLIC_PRODUCT_RAM_CACHE.set(cacheKey, {
      data: result,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return result;
  },

  /**
   * Fetches compact sibling products in the same brand or category (Golden Rule #1 bounded limit).
   */
  async getCollectionSiblings({ brand = null, category = null, currentSlug = '', currentId = '', maxLimit = 12 } = {}) {
    if (!adminDb) return [];
    const filterField = brand ? 'brand' : category ? 'category' : null;
    const filterValue = brand || category || null;
    if (!filterField || !filterValue) return [];

    try {
      const safeLimit = Math.min(Math.max(Number(maxLimit) || 12, 1), 30);
      const sibSnap = await adminDb
        .collection('products')
        .where(filterField, '==', filterValue)
        .limit(safeLimit)
        .get();

      const currentSlugNorm = String(currentSlug || '').toLowerCase().trim();
      const seenSlugs = new Set();
      const siblings = [];

      sibSnap.forEach((docSnap) => {
        const d = docSnap.data();
        const s = String(d.slug || docSnap.id || '').trim();
        const sNorm = s.toLowerCase();
        if (!s || seenSlugs.has(sNorm)) return;
        seenSlugs.add(sNorm);
        siblings.push({
          slug: s,
          name: d.name || d.title || s,
          shortMeta: d.dosage || d.volume || d.packSize || d.subcategory || '',
          imageUrl: d.imageUrl || d.image || null,
          isCurrent: sNorm === currentSlugNorm || docSnap.id === currentId,
        });
      });
      return siblings;
    } catch {
      return [];
    }
  },

  /**
   * Query products with strict supplier, category and status filters on the server
   */
  async getProducts({
    supplierId = null,
    catalogueFilter = null,
    category = 'all',
    status = ['active', 'published', 'out of stock'],
    limitCount = 100,
  } = {}) {
    if (!adminDb) return [];
    try {
      let query = adminDb.collection('products');

      if (status && status.length > 0) {
        query = query.where('status', 'in', Array.isArray(status) ? status : [status]);
      }

      if (supplierId && supplierId !== 'all') {
        const canonicalSupplierId = supplierId.startsWith('supplier-') ? supplierId : `supplier-${supplierId}`;
        query = query.where('supplierIds', 'array-contains', canonicalSupplierId);
      }

      if (limitCount && limitCount > 0) {
        query = query.limit(limitCount);
      }

      let snapshot;
      try {
        snapshot = await query.get();
      } catch {
        snapshot = await adminDb
          .collection('products')
          .where('status', 'in', ['active', 'published', 'out of stock'])
          .limit(limitCount)
          .get();
      }

      const resolved = await Promise.all(
        snapshot.docs.map(async (doc) => {
          const pData = { id: doc.id, ...doc.data() };

          if (!Array.isArray(pData.variants) || pData.variants.length === 0) {
            const vSnap = await doc.ref.collection('variants').limit(50).get();
            if (!vSnap.empty) {
              pData.variants = vSnap.docs.map((vd) => ({ id: vd.id, ...vd.data() }));
            }
          }

          const filteredVariants = filterProductVariantsStrictly(pData, {
            supplierId,
            catalogueFilter,
            categoryFilter: category !== 'all' ? category : null,
          });

          if (supplierId || catalogueFilter || category !== 'all') {
            if (filteredVariants.length > 0) {
              return {
                ...normalizeProduct(pData, pData.id),
                variants: filteredVariants,
              };
            }
            return null;
          }
          return normalizeProduct(pData, pData.id);
        })
      );

      return resolved.filter(Boolean);
    } catch (err) {
      console.error('[productRepositoryServer.getProducts] Error executing query:', err);
      return [];
    }
  },

  /**
   * Bounded server query for products belonging to a specific supplier (Golden Rule #1).
   * Eliminates full-collection scans on SSR collection routes.
   */
  async listProductsBySupplierServer(supplierId, { limitCount = 50 } = {}) {
    if (!adminDb || !supplierId) return [];
    const safeLimit = Math.min(Math.max(Number(limitCount) || 50, 1), 150);
    const sid = String(supplierId);
    try {
      const [byArraySnap, bySingleSnap] = await Promise.all([
        adminDb.collection('products').where('supplierIds', 'array-contains', sid).limit(safeLimit).get().catch(() => ({ docs: [] })),
        adminDb.collection('products').where('supplierId', '==', sid).limit(safeLimit).get().catch(() => ({ docs: [] })),
      ]);
      const byId = new Map();
      for (const d of [...byArraySnap.docs, ...bySingleSnap.docs]) {
        if (!byId.has(d.id)) {
          byId.set(d.id, serializeFirestoreData({ id: d.id, ...d.data() }));
        }
      }
      return Array.from(byId.values())
        .filter((d) => d.status !== 'archived' && d.status !== 'hidden' && d.isActive !== false);
    } catch (err) {
      console.warn('[productRepositoryServer.listProductsBySupplierServer] Warning:', err.message);
      return [];
    }
  },
};
