import { NextResponse } from 'next/server';
import { catalogSummaryRepo } from '@/repositories/catalogSummaryRepository.server';
import { sanitizeForClient } from '../../../../utils/sanitizeForClient';
import { searchAlgolia } from '../../../../services/algoliaSearch';
import { getClinicalSynonyms } from '../../../../data/algoliaMedicalSynonyms';

// ── In-Memory Server RAM Cache (L1 Cache: 0ms response) ───────────────────────
const catalogSummaryCache = new Map();
const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes TTL

/**
 * Busts the server-side catalog summary cache.
 */
export function invalidateCatalogSummaryCache() {
  catalogSummaryCache.clear();
}

// Utility: split array into chunks of size n (Firestore 'in' supports max 30)
function chunk(arr, n) {
  const result = [];
  for (let i = 0; i < arr.length; i += n) result.push(arr.slice(i, i + n));
  return result;
}

export async function buildCatalogSummary(searchParams) {
  if (!catalogSummaryRepo.isReady()) throw new Error('Database unavailable.');

  // 1. Check L1 Server Cache
  const forceRefresh = searchParams.get('fresh') === 'true' || Boolean(searchParams.get('_t'));
  const cacheKey = Array.from(searchParams.entries())
    .filter(([k]) => k !== '_t' && k !== 'fresh')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('&');

  if (!forceRefresh && catalogSummaryCache.has(cacheKey)) {
    const cached = catalogSummaryCache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return { payload: cached.payload, ttl: cached.ttl };
    }
    catalogSummaryCache.delete(cacheKey);
  }

  try {
    const limitParam        = parseInt(searchParams.get('limit') || '50', 10);
    const offsetParam       = parseInt(searchParams.get('offset') || '0', 10);
    const qParam            = (searchParams.get('q') || '').trim();
    const timeframeParam    = (searchParams.get('timeframe') || '').trim().toLowerCase();
    const includeInactive   = searchParams.get('includeInactive') === 'true';

    const parseMulti = (key) => {
      const val = searchParams.get(key);
      if (!val || val === 'all') return [];
      return val.split(',').map(s => s.trim()).filter(Boolean);
    };

    const catParams           = parseMulti('category');
    const subcatParams        = parseMulti('subcategory');
    const goalParams          = parseMulti('goals');
    const formatParams        = parseMulti('formatId');
    const presentationParams  = parseMulti('presentation');
    const supplierParams      = parseMulti('supplier');
    const pTypeParams         = parseMulti('productType');
    const statusParams        = parseMulti('status');
    const tagParams           = Array.from(new Set([...parseMulti('tag'), ...parseMulti('tags'), ...parseMulti('program')]));
    const priorityParams      = parseMulti('priority');
    const availabilityParam   = searchParams.get('availability') || '';

    const hasSupplierFilter     = supplierParams.length > 0;
    const isStatusDefault = statusParams.length === 0 || (statusParams.length === 1 && statusParams[0] === 'active');
    const hasStatusFilter = statusParams.length > 0 && !isStatusDefault;
    const hasTimeframeFilter = Boolean(timeframeParam);
    const hasTagFilter = tagParams.length > 0;
    const hasPriorityFilter = priorityParams.length > 0;
    const hasPresentationFilter = presentationParams.length > 0;

    const hasActiveFilters =
      catParams.length > 0 || subcatParams.length > 0 || goalParams.length > 0 ||
      presentationParams.length > 0 || formatParams.length > 0 ||
      supplierParams.length > 0 || qParam.length > 0 || availabilityParam.length > 0 ||
      pTypeParams.length > 0 || hasStatusFilter || hasTimeframeFilter ||
      hasTagFilter || hasPriorityFilter;

    let metaFacets = null;
    const productsList = []; // Array of { id, ref, data }
    const variantsByProduct = {};

    // Algolia Search (supports medical synonyms e.g. Ozempic -> Semaglutide, Mounjaro -> Tirzepatide)
    let algoliaMatchedIds = null;
    if (qParam.length >= 2) {
      try {
        const algoliaRes = await searchAlgolia(qParam);
        if (algoliaRes && Array.isArray(algoliaRes.products) && algoliaRes.products.length > 0) {
          const term = qParam.toLowerCase();
          const clinicalSynonyms = getClinicalSynonyms(term);
          const expandedTerms = [term, ...clinicalSynonyms];

          // Filter out false-positive typo tolerance matches while preserving clinical synonym expansions
          const validProducts = algoliaRes.products.filter(p => {
            const hr = p._highlightResult || {};
            const pName = (p.name || '').toLowerCase();
            const pSlug = (p.slug || '').toLowerCase();
            const tags = Array.isArray(p.tags) ? p.tags.map(t => typeof t === 'string' ? t.toLowerCase() : String(t.value || '').toLowerCase()) : [];
            const pTokens = Array.isArray(p.searchTokens) ? p.searchTokens.map(t => String(t).toLowerCase()) : [];
            const pCategory = (p.category || '').toLowerCase();
            const pGoals = Array.isArray(p.goals) ? p.goals.map(g => String(g).toLowerCase()) : [];

            // 1. Check direct match against product fields or expanded clinical terms
            if (expandedTerms.some(st => 
              pName.includes(st) || 
              pSlug.includes(st) || 
              pCategory.includes(st) ||
              tags.some(t => t.includes(st) || st.includes(t)) ||
              pTokens.some(tok => tok.includes(st)) ||
              pGoals.some(g => g.includes(st) || st.includes(g))
            )) {
              return true;
            }

            // 2. Accept if name, supplier, or sku had an explicit match in Algolia
            if (hr.name && hr.name.matchLevel !== 'none') {
              if (hr.name.matchLevel === 'full' || hr.name.fullyHighlighted) return true;
              if (expandedTerms.some(st => (hr.name.value || '').toLowerCase().includes(st))) return true;
              if (Array.isArray(hr.name.matchedWords) && hr.name.matchedWords.length > 0) return true;
            }
            if (hr.supplier && hr.supplier.matchLevel !== 'none') return true;
            if (hr.sku && hr.sku.matchLevel !== 'none') return true;

            return false;
          });

          algoliaMatchedIds = new Set(
            validProducts.flatMap(p => [p.objectID, p.id, p.productId, p.slug, p.canonicalKey].filter(Boolean).map(s => String(s).toLowerCase()))
          );
        }
      } catch (e) {
        console.warn('[CatalogSummary] Algolia search error, fallback to db text match:', e.message);
      }
    }

    // ── 2. FETCH CATALOG FACETS (L1 Metadata read) ───────────────────────────
    try {
      const metaDoc = await catalogSummaryRepo.meta().doc('catalog_facets').get();
      if (metaDoc.exists) metaFacets = metaDoc.data();
    } catch (err) {
      console.warn('catalog_facets metaDoc read note:', err.message);
    }

    const useOptimizedPaging = !hasActiveFilters && Boolean(metaFacets?.totals?.activeProducts);

    // ── 3. FETCH CATALOG PRODUCTS (Strict Limit & Embedded-First Variants) ───
    const fetchLimit = useOptimizedPaging ? (offsetParam + limitParam) : 1000;

    let productsSnap;
    try {
      productsSnap = await catalogSummaryRepo.products()
        .orderBy('updatedAt', 'desc')
        .limit(fetchLimit)
        .get()
        .catch(() => catalogSummaryRepo.products().limit(fetchLimit).get());
    } catch (e) {
      productsSnap = await catalogSummaryRepo.products().limit(fetchLimit).get();
    }

    productsSnap.forEach(doc => {
      productsList.push({ id: doc.id, ref: doc.ref, data: doc.data() });
    });

    // Hydrate any products matched by Algolia that might have been missing from the initial batch
    if (algoliaMatchedIds && algoliaMatchedIds.size > 0) {
      const existingIds = new Set(productsList.map(p => p.id.toLowerCase()));
      const missingIds = Array.from(algoliaMatchedIds).filter(id => !existingIds.has(id));
      if (missingIds.length > 0) {
        const fetchedMissing = await Promise.all(
          missingIds.slice(0, 30).map(async (mid) => {
            try {
              const dSnap = await catalogSummaryRepo.products().doc(mid).get();
              if (dSnap.exists) return { id: dSnap.id, ref: dSnap.ref, data: dSnap.data() };
              const sSnap = await catalogSummaryRepo.products().where('slug', '==', mid).limit(1).get();
              if (!sSnap.empty) return { id: sSnap.docs[0].id, ref: sSnap.docs[0].ref, data: sSnap.docs[0].data() };
            } catch {
              // ignore fetch failure for missing product
            }
          })
        );
        fetchedMissing.filter(Boolean).forEach(p => {
          if (!existingIds.has(p.id.toLowerCase())) {
            existingIds.add(p.id.toLowerCase());
            productsList.push(p);
          }
        });
      }
    }

    // Helper to format variant metrics
    const formatVariant = (v = {}, fallbackId) => {
      let doseValue = parseFloat(v.dosage || v.dose || 0);
      if (isNaN(doseValue) || doseValue <= 0) doseValue = 1;
      const basePrice = v.unit_price ?? v.price;
      const kitPrice = v.cost_tiers?.cost_10 ?? v.price_per_kit_10;
      const pricePerMg = basePrice != null ? (basePrice / doseValue) : null;
      const kitPricePerMg = kitPrice != null ? (kitPrice / (doseValue * 10)) : null;

      return {
        id: v.id || fallbackId,
        pricePerMg,
        kitPricePerMg,
        ...v,
        supplierId: v.supplierId || v.supplier || null
      };
    };

    // Fast O(1) embedded variants resolution; create synthetic variant from product data if missing
    productsList.forEach(p => {
      const pData = p.data || {};
      if (pData.variants && Array.isArray(pData.variants) && pData.variants.length > 0) {
        variantsByProduct[p.id] = pData.variants.map((v, idx) => formatVariant(v, `v_${idx}`));
      } else {
        // Fast fallback: avoid N+1 subcollection queries by synthesizing a single variant from top-level attributes
        variantsByProduct[p.id] = [
          formatVariant({
            id: `${p.id}_v0`,
            name: pData.presentation || pData.name || 'Standard',
            presentation: pData.presentation || '',
            dose: pData.dose || pData.dosage || '',
            price: Number(pData.price || 0),
            retailPrice: Number(pData.retailPrice || pData.price || 0),
            sku: pData.sku || '',
            format: pData.format || '',
            supplierId: pData.supplierId || pData.supplier || null,
            supplierName: pData.supplierName || pData.supplier || ''
          }, `v_0`)
        ];
      }
    });

    // ── 6. AGGREGATE INTO CANONICAL PRODUCT GROUPS ───────────────────────────
    const groupsMap        = new Map();
    const kpiCategorySet     = new Set();
    const kpiSupplierSet     = new Set();
    const kpiSupplierNameMap = new Map();
    let kpiTotalCanonical  = 0;
    let kpiTotalVariants   = 0;
    let kpiApiProducts     = 0;
    let kpiApiVariants     = 0;
    let kpiFinishedProducts = 0;
    let kpiFinishedVariants = 0;
    const kpiFormatCounts    = { vial: 0, pen: 0, spray: 0, oral: 0, topical: 0 };

    productsList.forEach(item => {
      const data  = item.data;
      const docId = item.id;
      const cName = data.canonicalName || data.name || docId;

      const rawStatus = (data.status || '').toLowerCase();
      const isInactive = (['inactive', 'archived', 'draft'].includes(rawStatus)) || data.isActive === false;
      const computedStatus = (rawStatus === 'published' ? 'active' : rawStatus) || (isInactive ? 'archived' : 'active');

      // Search term filter (case-insensitive substring match with tags/aliases/programs/suppliers/clinical goals)
      if (qParam.length > 0) {
        const term = qParam.toLowerCase();
        const docId = item.id.toLowerCase();
        const pName = (data.name || '').toLowerCase();
        const cName = (data.canonicalName || '').toLowerCase();
        const dName = (data.displayName || '').toLowerCase();
        const pSlug = (data.slug || '').toLowerCase();
        const pSku  = (data.sku || '').toLowerCase();
        const pCas  = (data.casNumber || data.molecular?.casNumber || '').toLowerCase();
        const pDesc = (data.description || '').toLowerCase();
        const pCategory = (data.category || data.categoryId || '').toLowerCase();
        const pSubcategory = (data.subcategory || '').toLowerCase();
        const pGoals = (Array.isArray(data.goals) ? data.goals : []).map(g => String(g).toLowerCase());
        const pIndications = (Array.isArray(data.clinicalIndications) ? data.clinicalIndications : []).map(i => String(i).toLowerCase());
        const pTokens = Array.isArray(data.searchTokens) ? data.searchTokens.map(t => String(t).toLowerCase()) : [];
        const pTags = Array.isArray(data.tags) ? data.tags.map(t => String(t).toLowerCase()) : [];
        const pAliases = Array.isArray(data.searchAliases) ? data.searchAliases.map(a => String(a).toLowerCase()) : [];
        const pPrograms = Array.isArray(data.programs) ? data.programs : [];
        const pProgNames = pPrograms.map(p => (p.name || '').toLowerCase());
        const pProgSlugs = pPrograms.map(p => (p.slug || p.id || '').toLowerCase());
        const pSuppliers = Array.isArray(data.suppliers) ? data.suppliers.map(s => String(s).toLowerCase()) : [];
        const pSupplierIds = Array.isArray(data.supplierIds) ? data.supplierIds.map(s => String(s).toLowerCase()) : [];
        const pSupplierId = (data.supplierId || '').toLowerCase();
        const pSupplierName = (data.supplierName || '').toLowerCase();

        const matchesSupplier = 
          pSupplierId.includes(term) ||
          pSupplierName.includes(term) ||
          pSuppliers.some(s => s.includes(term)) ||
          pSupplierIds.some(s => s.includes(term));

        const clinicalSynonyms = getClinicalSynonyms(term);
        const searchTerms = [term, ...clinicalSynonyms];

        const matchesSearch = 
          (algoliaMatchedIds && (
            algoliaMatchedIds.has(docId) || 
            algoliaMatchedIds.has(pSlug) || 
            algoliaMatchedIds.has(cName) || 
            algoliaMatchedIds.has(pName)
          )) ||
          searchTerms.some(st => (
            docId.includes(st) ||
            pName.includes(st) ||
            cName.includes(st) ||
            dName.includes(st) ||
            pSlug.includes(st) ||
            pSku.includes(st) ||
            pCas.includes(st) ||
            pCategory.includes(st) ||
            pSubcategory.includes(st) ||
            pDesc.includes(st) ||
            pGoals.some(g => g.includes(st) || st.includes(g)) ||
            pIndications.some(i => i.includes(st) || st.includes(i)) ||
            pTokens.some(t => t.includes(st)) ||
            pTags.some(t => t.includes(st)) ||
            pAliases.some(a => a.includes(st)) ||
            pProgNames.some(pn => pn.includes(st)) ||
            pProgSlugs.some(ps => ps.includes(st))
          )) ||
          matchesSupplier;

        if (!matchesSearch) return;
      }

      // Status Filter
      if (statusParams.length > 0) {
        const matchesStatus = statusParams.some(sp => {
          const normSp = sp === 'published' ? 'active' : sp;
          return normSp === computedStatus || normSp === rawStatus || (normSp === 'active' && (rawStatus === 'active' || rawStatus === 'published' || !rawStatus));
        });
        if (!matchesStatus) return;
      } else {
        if (!includeInactive && isInactive) return;
      }

      // Tag & Program filter (supports ANY vs ALL matching)
      if (hasTagFilter) {
        const tagMode = (searchParams.get('tagMode') || searchParams.get('match') || 'any').toLowerCase();
        const pTags = (Array.isArray(data.tags) ? data.tags : []).map(t => String(t).toLowerCase());
        const pPrograms = Array.isArray(data.programs) ? data.programs : [];
        const pProgSlugs = pPrograms.map(p => String(p.slug || p.id || '').toLowerCase());
        const pProgNames = pPrograms.map(p => String(p.name || '').toLowerCase());

        const checkMatch = (tp) => {
          const cleanTp = String(tp).toLowerCase();
          return pTags.includes(cleanTp) || 
                 pProgSlugs.includes(cleanTp) || 
                 pProgNames.includes(cleanTp) ||
                 pTags.some(t => t.includes(cleanTp)) ||
                 pProgSlugs.some(s => s.includes(cleanTp)) ||
                 pProgNames.some(n => n.includes(cleanTp));
        };

        const matchesTag = tagMode === 'all' 
          ? tagParams.every(checkMatch)
          : tagParams.some(checkMatch);

        if (!matchesTag) return;
      }

      // Priority filter (Association-based)
      if (hasPriorityFilter) {
        const pPrograms = Array.isArray(data.programs) ? data.programs : [];
        const matchesPriority = priorityParams.some(pri => {
          if (pri === 'all') return true;
          const cleanPri = String(pri).toUpperCase();
          return pPrograms.some(prog => {
            if (hasTagFilter) {
              const progSlug = String(prog.slug || prog.id || '').toLowerCase();
              const progName = String(prog.name || '').toLowerCase();
              const matchesProg = tagParams.some(tp => {
                const cleanTp = String(tp).toLowerCase();
                return progSlug.includes(cleanTp) || progName.includes(cleanTp) || cleanTp.includes(progSlug);
              });
              if (!matchesProg) return false;
            }
            return String(prog.priority || '').toUpperCase() === cleanPri;
          });
        });
        if (!matchesPriority) return;
      }

      // Category filter (supports singular/plural e.g. peptide/peptides)
      if (catParams.length > 0) {
        const itemCat = (data.categoryId || data.category || '').toLowerCase();
        const matchesCat = catParams.some(c => {
          const cLow = c.toLowerCase();
          return itemCat === cLow ||
                 itemCat === cLow.replace(/s$/, '') ||
                 itemCat + 's' === cLow;
        });
        if (!matchesCat) return;
      }

      // ProductType filter (supports availableTypes[], primaryType, and dual/bulk API formats)
      if (pTypeParams.length > 0) {
        const rawTypes = Array.isArray(data.availableTypes) && data.availableTypes.length > 0
          ? data.availableTypes
          : [data.primaryType || data.productType || data.type || 'finished_product'];

        const normType = (t) => {
          const low = String(t || '').toLowerCase();
          if (['raw_api', 'api_raw_material', 'bulk_api', 'api_peptide', 'api_peptides'].includes(low)) return 'raw_material';
          return low;
        };

        const productAvailableTypes = rawTypes.map(normType);
        if (data.primaryType === 'dual' || data.productType === 'dual' || data.isHybrid) {
          productAvailableTypes.push('finished_product', 'raw_material');
        }

        const cat = String(data.category || data.categoryId || '').toLowerCase();
        if (cat === 'raw_material' || cat === 'api_raw_materials' || cat === 'api_peptide') {
          productAvailableTypes.push('raw_material');
        }

        if (data.format === 'bulk_api') {
          productAvailableTypes.push('raw_material');
        }

        const matchesPType = pTypeParams.some(pt => {
          const normPt = normType(pt);
          if (normPt === 'multi_type' || normPt === 'dual') {
            return productAvailableTypes.length >= 2 || data.isHybrid || data.productType === 'dual' || data.primaryType === 'dual';
          }
          if (normPt === 'raw_material') {
            return productAvailableTypes.includes('raw_material') ||
              (Array.isArray(variantsByProduct[docId]) && variantsByProduct[docId].some(v => v.format === 'bulk_api' || v.type === 'raw_material' || v.type === 'raw_api' || String(v.presentation || '').toLowerCase().includes('api')));
          }
          return productAvailableTypes.includes(normPt) || productAvailableTypes.includes(pt);
        });
        if (!matchesPType) return;
      }

      // Subcategory filter
      if (subcatParams.length > 0) {
        if (!data.subcategoryId || !subcatParams.includes(data.subcategoryId)) return;
      }

      let productVariants = variantsByProduct[docId] || [];
      if (!includeInactive) {
        productVariants = productVariants.filter(v =>
          v.isActive !== false && !['inactive', 'archived', 'draft'].includes(v.status)
        );
      }

      // Supplier filter (supports supplier- prefix and clean name matching)
      if (hasSupplierFilter) {
        const itemSuppliers = [
          data.supplierId,
          data.supplier,
          ...(Array.isArray(data.supplierIds) ? data.supplierIds : []),
          ...(Array.isArray(data.suppliers) ? data.suppliers : []).flatMap(s => typeof s === 'object' && s !== null ? [s.id, s.name] : [s]),
          ...productVariants.map(v => v.supplierId || v.supplier)
        ].filter(Boolean).map(s => String(s).toLowerCase().replace(/^supplier-/, ''));

        const matchedSupplier = supplierParams.some(sp => {
          const cleanSp = String(sp).toLowerCase().replace(/^supplier-/, '');
          return itemSuppliers.some(is => is.includes(cleanSp) || cleanSp.includes(is));
        });

        if (!matchedSupplier) return;

        if (productVariants.length > 0) {
          const filteredVars = productVariants.filter(v => {
            const vSup = String(v.supplierId || v.supplier || '').toLowerCase().replace(/^supplier-/, '');
            return supplierParams.some(sp => {
              const cleanSp = String(sp).toLowerCase().replace(/^supplier-/, '');
              return vSup && (vSup.includes(cleanSp) || cleanSp.includes(vSup));
            });
          });
          if (filteredVars.length > 0) {
            productVariants = filteredVars;
          }
        }
      }

      // Presentation filter
      if (hasPresentationFilter) {
        productVariants = productVariants.filter(v => {
          const pres = v.presentation || v.format || '';
          if (!pres) return false; // Skip variants with no presentation (better to exclude than misclassify)
          return presentationParams.includes(pres.toLowerCase()) || presentationParams.includes(pres);
        });
      }

      // Goals filter
      if (goalParams.length > 0) {
        const productGoals = data.goalIds || data.goals || [];
        if (!goalParams.some(g => productGoals.includes(g))) return;
      }

      // Allow products with subcollection variants (variantsCount > 0) even when
      // the embedded array is empty — they will show the correct count from variantsCount.
      const effectiveVariantCount = productVariants.length || (data.variantsCount || 0) || (Array.isArray(data.variants) ? data.variants.length : 0);
      if (effectiveVariantCount === 0 && !includeInactive && !qParam) return;

      let minPrice = Infinity, maxPrice = 0, totalStock = null;
      const suppliers = new Map();

      productVariants.forEach(v => {
        const pres = (v.presentation || '').toLowerCase();
        const cat = (data.category || '').toLowerCase();
        const isDiagnosticOrService = cat === 'diagnostic' || cat === 'service' || cat === 'genetic_test' || cat === 'diagnostic_test';

        if (pres === 'pen' || pres === 'cartridge') {
          kpiFormatCounts.pen++;
        } else if (pres === 'nasal_spray' || pres === 'spray') {
          kpiFormatCounts.spray++;
        } else if (pres === 'capsule' || pres === 'tablet') {
          kpiFormatCounts.oral++;
        } else if (pres === 'cream' || pres === 'bottle') {
          kpiFormatCounts.topical++;
        } else if (pres === 'kit' || pres === 'dna_test' || pres === 'blood_test' || isDiagnosticOrService) {
          kpiFormatCounts.kit = (kpiFormatCounts.kit || 0) + 1;
        } else if (pres === 'digital') {
          kpiFormatCounts.digital = (kpiFormatCounts.digital || 0) + 1;
        } else {
          kpiFormatCounts.vial++;
        }

        const stock = typeof v.stock === 'number' ? v.stock : (parseInt(v.stock, 10) || null);
        if (stock !== null) { totalStock = (totalStock ?? 0) + stock; }

        const price = typeof v.unit_price === 'number'
          ? v.unit_price : (typeof v.price === 'number' ? v.price : parseFloat(v.price));
        if (!isNaN(price) && price > 0) {
          if (price < minPrice) minPrice = price;
          if (price > maxPrice) maxPrice = price;
        }

        const sId = v.supplierId;
        if (sId && !suppliers.has(sId)) {
          const kitVal      = v.cost_tiers?.cost_10 ?? v.price_per_kit_10;
          const kitPriceRaw = typeof kitVal === 'number' ? kitVal : parseFloat(kitVal);
          suppliers.set(sId, {
            id: sId,
            name: v.supplierName || v.supplier || 'Unknown',
            price: !isNaN(price) ? price : null,
            kitPrice: !isNaN(kitPriceRaw) ? kitPriceRaw : null,
            stock
          });
        }
      });

      // Ingest canonical supplier IDs directly from product document metadata
      const rawDocSuppliers = [
        ...(Array.isArray(data.supplierIds) ? data.supplierIds : []),
        ...(Array.isArray(data.suppliers) ? data.suppliers : []),
        data.supplierId
      ].filter(Boolean);

      rawDocSuppliers.forEach(item => {
        const sId = typeof item === 'string' ? item : item?.id;
        // Strict guard: ensure sId is a valid supplier identifier (never a human name with spaces)
        if (sId && typeof sId === 'string' && !sId.includes(' ') && !suppliers.has(sId)) {
          const sName = typeof item === 'object' && item?.name
            ? item.name
            : (data.supplierName || (sId.startsWith('supplier-') ? sId.replace(/^supplier-/, '').toUpperCase() : sId));
          suppliers.set(sId, {
            id: sId,
            name: sName,
            price: null,
            kitPrice: null,
            stock: null
          });
        }
      });

      // Single fallback only if no supplier could be resolved anywhere
      if (suppliers.size === 0 && (data.supplierId || data.supplierName || data.supplier)) {
        const sId = data.supplierId || 'supplier-unknown';
        const sName = data.supplierName || data.supplier || 'Unknown Supplier';
        suppliers.set(sId, {
          id: sId,
          name: sName,
          price: null,
          kitPrice: null,
          stock: null
        });
      }

      kpiTotalCanonical++;
      kpiTotalVariants += productVariants.length;

      let hasApiVar = false;
      let hasFinVar = false;

      productVariants.forEach(v => {
        const pStr = String(v.presentation || v.presentationName || v.format || '').toLowerCase();
        const isVarApi = v.type === 'raw_material' || 
                         v.productType === 'raw_material' || 
                         v.format === 'bulk_api' || 
                         pStr.includes('bulk') || 
                         pStr.includes('api') || 
                         pStr.includes('powder') || 
                         v.unit === 'g' || 
                         v.unitOfMeasure === 'g';

        if (isVarApi) {
          hasApiVar = true;
          kpiApiVariants++;
        } else {
          hasFinVar = true;
          kpiFinishedVariants++;
        }
      });

      if (productVariants.length === 0) {
        const isApiDoc = data.primaryType === 'raw_material' || 
                         data.primaryType === 'api_raw_material' || 
                         data.productType === 'raw_material' || 
                         data.productType === 'api_raw_material' || 
                         (data.category && String(data.category).toLowerCase().includes('raw'));
        if (isApiDoc) {
          kpiApiProducts++;
        } else {
          kpiFinishedProducts++;
        }
      } else {
        if (hasApiVar || data.availableTypes?.includes('raw_material')) {
          kpiApiProducts++;
        }
        if (hasFinVar || data.availableTypes?.includes('finished_product') || (!hasApiVar && !hasFinVar)) {
          kpiFinishedProducts++;
        }
      }

      if (data.category) kpiCategorySet.add(data.category);
      suppliers.forEach((sv, sid) => {
        kpiSupplierSet.add(sid);
        if (!kpiSupplierNameMap.has(sid)) {
          kpiSupplierNameMap.set(sid, sv.name || sid);
        }
      });

      const key = cName.trim().toLowerCase();
      const pCount = typeof data.protocolCount === 'number' ? data.protocolCount : 0;
      const rxCount = typeof data.prescriptionCount === 'number' ? data.prescriptionCount : 0;

      if (groupsMap.has(key)) {
        const ex = groupsMap.get(key);
        const existingIds = new Set(ex.variants.map(v => v.id));
        productVariants.forEach(v => { if (!existingIds.has(v.id)) ex.variants.push(v); });
        suppliers.forEach((sv, sid) => { if (!ex._supplierMap.has(sid)) ex._supplierMap.set(sid, sv); });
        if (minPrice !== Infinity) ex.minPrice = ex.minPrice === null ? minPrice : Math.min(ex.minPrice, minPrice);
        ex.maxPrice  = Math.max(ex.maxPrice, maxPrice);
        if (totalStock !== null) ex.totalStock = (ex.totalStock ?? 0) + totalStock;
        ex.protocolCount += pCount;
        ex.prescriptionCount += rxCount;
        if (!ex.molecular && data.molecular) ex.molecular = data.molecular;
        if (!ex.apiSpecs && data.apiSpecs) ex.apiSpecs = data.apiSpecs;
        if (!ex.scientificData && data.scientificData) ex.scientificData = data.scientificData;
        if (!ex.molecularWeight && (data.molecularWeight || data.scientificData?.molecularWeight)) ex.molecularWeight = data.molecularWeight || data.scientificData?.molecularWeight;
        if (!ex.casNumber && (data.casNumber || data.scientificData?.casNumber)) ex.casNumber = data.casNumber || data.scientificData?.casNumber;
        if (!ex.pubchemCid && (data.pubchemCid || data.scientificData?.pubchemCid)) ex.pubchemCid = data.pubchemCid || data.scientificData?.pubchemCid;
        if (!ex.hasCOA && (data.hasCOA || data.coaUrl)) { 
          ex.hasCOA = true; 
          if (data.coaUrl && String(data.coaUrl).startsWith('http')) ex.coaUrl = data.coaUrl; 
        }
      } else {
        groupsMap.set(key, {
          ...data,
          id: docId, name: cName, canonicalName: cName,
          canonicalId: data.canonicalId || docId,
          category: data.category || '',
          goalIds:  Array.isArray(data.goalIds) ? data.goalIds : (Array.isArray(data.goals) ? data.goals : []),
          description: data.description || '',
          imageUrl: data.imageUrl || null,
          molecular: data.molecular || null,
          apiSpecs: data.apiSpecs || null,
          scientificData: data.scientificData || null,
          molecularWeight: data.molecularWeight || data.scientificData?.molecularWeight || null,
          casNumber: data.casNumber || data.scientificData?.casNumber || null,
          pubchemCid: data.pubchemCid || data.scientificData?.pubchemCid || null,
          aiDescription: data.aiDescription || data.summary || null,
          purity: data.purity || null,
          primaryGoal: data.primaryGoal || data.goal || null,
          hasCOA: data.hasCOA || Boolean(data.coaUrl),
          coaUrl: data.coaUrl || null,
          _supplierMap: suppliers,
          minPrice: minPrice === Infinity ? null : minPrice,
          maxPrice, totalStock,
          variants: productVariants,
          // variantsCount from Firestore doc is the authoritative count when
          // variants live in a subcollection (not embedded).
          variantsCount: productVariants.length > 0 ? productVariants.length : (data.variantsCount || 0),
          protocolCount: pCount, prescriptionCount: rxCount, isActive: true
        });
      }
    });

    const groups = Array.from(groupsMap.values()).map(g => {
      const supplierList = Array.from(g._supplierMap.values());
      const supplierIdsList = Array.from(g._supplierMap.keys());
      const out = { 
        ...g, 
        suppliers: supplierList,
        supplierIds: supplierIdsList,
        supplierCount: supplierIdsList.length
      };
      delete out._supplierMap;
      return out;
    });

    let results = groups;

    if (formatParams.length > 0 && !hasPresentationFilter) {
      results = results.filter(p =>
        p.variants.some(v =>
          formatParams.includes(v.presentation) ||
          formatParams.includes(v.formatId) ||
          formatParams.includes(v.format)
        )
      );
    }

    if (availabilityParam === 'in_stock') {
      results = results.filter(p => p.totalStock > 0);
    } else if (availabilityParam === 'out_of_stock') {
      results = results.filter(p => !p.totalStock || p.totalStock <= 0);
    }

    results.sort((a, b) => a.canonicalName.localeCompare(b.canonicalName));

    const goalFacetMap         = new Map(); 
    const categoryFacetMap     = new Map(); 
    const presentationFacetMap = new Map(); 
    const supplierFacetMap     = new Map(); 
    const productTypeFacetMap  = new Map();

    if (hasActiveFilters || !metaFacets) {
      for (const g of results) {
        const pType = g.productType || (g.isApiPlaceholder ? 'api_raw_material' : 'finished_product');
        productTypeFacetMap.set(pType, (productTypeFacetMap.get(pType) || 0) + 1);

        const goalIds = Array.isArray(g.goalIds) ? g.goalIds : [];
        for (const goalId of goalIds) {
          goalFacetMap.set(goalId, (goalFacetMap.get(goalId) || 0) + 1);
        }
        if (g.category) {
          categoryFacetMap.set(g.category, (categoryFacetMap.get(g.category) || 0) + 1);
        }
        const gSuppliers = new Set();
        for (const v of (g.variants || [])) {
          const pres = v.presentation || 'vial';
          if (pres) presentationFacetMap.set(pres, (presentationFacetMap.get(pres) || 0) + 1);
          if (v.supplierId || v.supplier) {
            gSuppliers.add(v.supplierId || v.supplier);
          }
        }
        for (const sid of gSuppliers) {
          supplierFacetMap.set(sid, (supplierFacetMap.get(sid) || 0) + 1);
        }
      }
    } else {
      (metaFacets.goals || []).forEach(f => goalFacetMap.set(f.value, f.count));
      (metaFacets.categories || []).forEach(f => categoryFacetMap.set(f.value, f.count));
      (metaFacets.formats || []).forEach(f => presentationFacetMap.set(f.value, f.count));
      (metaFacets.suppliers || []).forEach(f => supplierFacetMap.set(f.value, f.count));
      if (metaFacets.productTypes) {
        (metaFacets.productTypes || []).forEach(f => productTypeFacetMap.set(f.value, f.count));
      }
    }

    // ── Apply timeframe filter on results if specified ────────────────────
    if (hasTimeframeFilter) {
      const now = new Date();
      const todayDateStr = now.toISOString().split('T')[0];
      const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 0, 0, 0)).getTime();
      const ms7d = 7 * 24 * 60 * 60 * 1000;
      const ms30d = 30 * 24 * 60 * 60 * 1000;

      results = results.filter(row => {
        const qDateStr = typeof row.supplierPricing?.lastQuotationDate === 'string' ? row.supplierPricing.lastQuotationDate : (row.lastQuotationDate || '');
        const updatedTime = new Date(row.updatedAt || row.createdAt || 0).getTime();
        const createdTime = new Date(row.createdAt || 0).getTime();

        if (timeframeParam === 'today') {
          if (qDateStr === todayDateStr) return true;
          if (updatedTime >= startOfToday) return true;
          if (createdTime >= startOfToday) return true;
          return false;
        } else if (timeframeParam === '7d') {
          return (now.getTime() - updatedTime) <= ms7d || (now.getTime() - createdTime) <= ms7d;
        } else if (timeframeParam === '30d') {
          return (now.getTime() - updatedTime) <= ms30d || (now.getTime() - createdTime) <= ms30d;
        }
        return true;
      });
    }

    // ── Sort results: if search query present, relevance first; else most recently updated / quoted first ──
    if (qParam && qParam.trim()) {
      const qLower = qParam.trim().toLowerCase();
      const getRelevance = (item) => {
        const cName = (item.canonicalName || '').toLowerCase();
        const pName = (item.name || '').toLowerCase();
        const slug = (item.canonicalSlug || item.slug || '').toLowerCase();
        const docId = (item.id || '').toLowerCase();

        if (cName === qLower || slug === qLower || pName === qLower || docId === qLower) return 100;
        if (cName.startsWith(qLower) || slug.startsWith(qLower) || pName.startsWith(qLower)) return 80;
        if (cName.includes(qLower) || slug.includes(qLower) || pName.includes(qLower)) return 50;
        return 10;
      };

      results.sort((a, b) => {
        const scoreA = getRelevance(a);
        const scoreB = getRelevance(b);
        if (scoreA !== scoreB) return scoreB - scoreA;
        const timeA = new Date(a.updatedAt || a.supplierPricing?.lastQuotationDate || a.createdAt || 0).getTime();
        const timeB = new Date(b.updatedAt || b.supplierPricing?.lastQuotationDate || b.createdAt || 0).getTime();
        if (timeA !== timeB) return timeB - timeA;
        return (a.canonicalName || '').localeCompare(b.canonicalName || '');
      });
    } else {
      results.sort((a, b) => {
        const timeA = new Date(a.updatedAt || a.supplierPricing?.lastQuotationDate || a.createdAt || 0).getTime();
        const timeB = new Date(b.updatedAt || b.supplierPricing?.lastQuotationDate || b.createdAt || 0).getTime();
        if (timeA !== timeB) return timeB - timeA;
        return (a.canonicalName || '').localeCompare(b.canonicalName || '');
      });
    }

    const ttl = hasActiveFilters ? 15 : 60;
    const rawSlice = results.slice(offsetParam, offsetParam + limitParam);
    const payloadItems = rawSlice.map(item => {
      // Omit heavy internal document blobs not needed by the catalog table or drawer
      const {
        ocrContent,
        rawPdfText,
        coaBase64,
        vectorEmbedding,
        embedding,
        rawOcr,
        ...rest
      } = item;
      return rest;
    });
    const totalGroups = useOptimizedPaging 
      ? (metaFacets?.totals?.activeProducts || metaFacets?.totals?.products || results.length)
      : results.length;
    const hasMore = (offsetParam + limitParam) < totalGroups;

    const payload = {
      items:       payloadItems,
      totalGroups: totalGroups,
      hasMore:     hasMore,
      kpis: {
        totalProducts:    hasActiveFilters || !metaFacets ? kpiTotalCanonical : (metaFacets.totals?.activeProducts || kpiTotalCanonical),
        totalVariants:    hasActiveFilters || !metaFacets ? kpiTotalVariants : (metaFacets.totals?.variants || kpiTotalVariants),
        apisProducts:     kpiApiProducts,
        apisVariants:     kpiApiVariants,
        finishedProducts: kpiFinishedProducts,
        finishedVariants: kpiFinishedVariants,
        activeSuppliers:  hasSupplierFilter ? supplierParams.length : (hasActiveFilters || !metaFacets ? kpiSupplierSet.size : (metaFacets.suppliers?.length || kpiSupplierSet.size)),
        activeCategories: hasActiveFilters || !metaFacets ? kpiCategorySet.size : (metaFacets.categories?.length || kpiCategorySet.size),
        productTypeFacets: Object.fromEntries(productTypeFacetMap),
        formatCounts: hasActiveFilters || !metaFacets ? kpiFormatCounts : (() => {
          const fmts = metaFacets.formats || [];
          const fc = { vial: 0, pen: 0, spray: 0, oral: 0, topical: 0 };
          for (const f of fmts) {
            const id = f.value || '';
            if (id === 'vial' || id === 'kit' || id === 'bundle' || id === 'box') fc.vial += (f.count || 0);
            else if (id === 'pen' || id === 'cartridge') fc.pen += (f.count || 0);
            else if (id === 'nasal_spray' || id === 'sublingual_drops') fc.spray += (f.count || 0);
            else if (id === 'capsule' || id === 'tablet') fc.oral += (f.count || 0);
            else if (id === 'cream' || id === 'bottle') fc.topical += (f.count || 0);
            else fc.vial += (f.count || 0);
          }
          return fc;
        })(),
        categoryList:     hasActiveFilters || !metaFacets ? Array.from(kpiCategorySet).sort() : (metaFacets.categories || []).map(c => c.value).sort(),
        supplierList:     hasActiveFilters || !metaFacets ? Array.from(kpiSupplierNameMap.values()).sort() : (metaFacets.suppliers || []).map(s => s.name).sort(),
        goalFacets:         Object.fromEntries(goalFacetMap),
        categoryFacets:     Object.fromEntries(categoryFacetMap),
        presentationFacets: Object.fromEntries(presentationFacetMap),
        supplierFacets:     Object.fromEntries(supplierFacetMap),
        genomicsMetrics:    metaFacets?.genomics || null,
      },
    };

    // Ensure payload is 100% plain serializable JSON (no Firestore Timestamp class instances)
    const cleanPayload = sanitizeForClient(payload);

    // Store into L1 in-memory server cache
    if (catalogSummaryCache.size > 200) {
      const firstKey = catalogSummaryCache.keys().next().value;
      catalogSummaryCache.delete(firstKey);
    }
    catalogSummaryCache.set(cacheKey, { payload: cleanPayload, ttl, timestamp: Date.now() });

    return { payload: cleanPayload, ttl };

  } catch (error) {
    console.error('buildCatalogSummary error:', error);
    throw error;
  }
}

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const { payload, ttl } = await buildCatalogSummary(searchParams);
    
    return NextResponse.json(payload, {
      headers: {
        'Cache-Control': `public, s-maxage=${ttl}, stale-while-revalidate=${ttl * 4}`,
      },
    });
  } catch (error) {
    const isConnectionError = error.message?.includes('Connection') || error.code === 'UNAVAILABLE';
    return NextResponse.json(
      { error: isConnectionError ? 'Database connection failed. Please retry.' : error.message },
      { status: isConnectionError ? 503 : 500 }
    );
  }
}
