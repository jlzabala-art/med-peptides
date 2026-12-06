/**
 * Algolia Search Service
 *
 * Wraps the Algolia client with quota-saving measures, in-memory TTL caching,
 * predictive Query Suggestions, clinical intent banners, sorting replicas, and
 * multi-index federated search across all Atlas Health entities.
 */
import { liteClient as algoliasearch } from 'algoliasearch/lite';
import logger from '../utils/logger.js';
import { expandClinicalQuery } from '../data/algoliaMedicalSynonyms.js';

const APP_ID = (typeof process !== 'undefined' ? (process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || process.env.VITE_ALGOLIA_APP_ID) : '') || 'G722EVODUJ';
const SEARCH_KEY = (typeof process !== 'undefined' ? (process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY || process.env.VITE_ALGOLIA_SEARCH_KEY) : '') || '609364d52903d7aefa3080d0fe63db2a';

let client = null;
function getClient() {
  if (!client) {
    if (APP_ID && SEARCH_KEY) {
      try {
        client = algoliasearch(APP_ID, SEARCH_KEY);
      } catch (e) {
        logger.warn('[AlgoliaSearch] Failed to initialize client:', e.message);
      }
    }
  }
  return client;
}

// ── In-memory Query Cache (5 min TTL) ─────────────────────────────────────────
const memoryCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function getCached(key) {
  const item = memoryCache.get(key);
  if (!item) return null;
  if (Date.now() - item.ts > CACHE_TTL_MS) {
    memoryCache.delete(key);
    return null;
  }
  return item.data;
}

function setCached(key, data) {
  if (memoryCache.size > 180) {
    const firstKey = memoryCache.keys().next().value;
    memoryCache.delete(firstKey);
  }
  memoryCache.set(key, { data, ts: Date.now() });
}

// ── Monthly Usage Tracker ─────────────────────────────────────────────────────
const USAGE_KEY = 'algolia_monthly_usage';
const FREE_TIER_LIMIT = 10000;
const WARNING_THRESHOLD = 0.80;

function getMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getUsage() {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(USAGE_KEY) : null;
    if (!raw) return { month: getMonthKey(), count: 0 };
    const parsed = JSON.parse(raw);
    if (parsed.month !== getMonthKey()) {
      return { month: getMonthKey(), count: 0 };
    }
    return parsed;
  } catch {
    return { month: getMonthKey(), count: 0 };
  }
}

function incrementUsage() {
  const usage = getUsage();
  usage.count += 1;
  try {
    if (typeof window !== 'undefined') {
      localStorage.setItem(USAGE_KEY, JSON.stringify(usage));
    }
  } catch { /* ignore */ }
  return usage;
}

export function checkAlgoliaQuota() {
  const usage = getUsage();
  return {
    allowed: usage.count < FREE_TIER_LIMIT,
    count: usage.count,
    limit: FREE_TIER_LIMIT,
    percentage: Math.round((usage.count / FREE_TIER_LIMIT) * 100),
    warning: usage.count >= FREE_TIER_LIMIT * WARNING_THRESHOLD,
  };
}

/**
 * Resolves a contextual Clinical Merchandising Banner from Algolia Rules `userData`
 * or deterministic clinical intent matching (works on every Algolia tier).
 */
export function resolveClinicalIntentBanner(query = '', algoliaUserData = null) {
  if (Array.isArray(algoliaUserData) && algoliaUserData.length > 0) {
    const first = algoliaUserData.find((u) => u && u.title && u.ctaHref);
    if (first) return first;
  }
  const q = String(query || '').toLowerCase().trim();
  if (q.length < 3) return null;

  if (/\b(weight\s*loss|fat\s*loss|adelgazar|perdida\s*de\s*peso|glp-?1|ozempic|wegovy|mounjaro|zepbound)\b/.test(q)) {
    return {
      bannerType: 'clinical_protocol_cta',
      title: 'Metabolic & Incretin Clinical Protocols',
      subtitle: 'Review dosing calculators, titration schedules, and clinical monographs for GLP-1/GIP therapies.',
      ctaLabel: 'Open Protocol Finder',
      ctaHref: '/protocol-finder?goal=metabolic',
    };
  }
  if (/\b(tendon|ligament|injury|lesion|wolverine|tissue\s*repair|gut\s*heal)\b/.test(q)) {
    return {
      bannerType: 'clinical_protocol_cta',
      title: 'Soft-Tissue & Recovery Monotherapy Guidance',
      subtitle: 'Explore HHS 503A single-API clinical protocols for BPC-157, TB-500 & KPV.',
      ctaLabel: 'Explore Recovery Protocols',
      ctaHref: '/protocol-finder?goal=recovery',
    };
  }
  if (/\b(longevity|longevidad|anti-?aging|antienvejecimiento|telomer|mitochondr)\b/.test(q)) {
    return {
      bannerType: 'clinical_protocol_cta',
      title: 'Cellular Longevity & Mitochondrial Protocols',
      subtitle: 'Peer-reviewed protocols combining NAD+, Epitalon, MOTS-c, and SS-31.',
      ctaLabel: 'View Longevity Protocols',
      ctaHref: '/protocol-finder?goal=longevity',
    };
  }
  return null;
}

/**
 * Predictive Query Suggestions (from `products_query_suggestions` index).
 */
export async function searchQuerySuggestions(query = '', hitsPerPage = 6) {
  const currentClient = getClient();
  if (!currentClient) return [];

  const clean = String(query || '').trim();
  const cacheKey = `qs:${clean.toLowerCase()}:${hitsPerPage}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const res = await currentClient.search({
      requests: [
        {
          indexName: 'products_query_suggestions',
          query: clean,
          hitsPerPage,
        },
      ],
    });
    const hits = res.results?.[0]?.hits || [];
    setCached(cacheKey, hits);
    return hits;
  } catch {
    return [];
  }
}

/**
 * Multi-index Algolia search (products + protocols) with optional replica sorting
 * and contextual clinical intent banner.
 */
export async function searchAlgolia(
  query,
  { distinct = true, hitsPerPage = 15, facetFilters, filters, sortBy = 'relevance' } = {}
) {
  const currentClient = getClient();
  if (!currentClient) {
    return { products: [], protocols: [], source: 'disabled' };
  }

  if (!query || query.trim().length < 2) {
    return { products: [], protocols: [], source: 'skipped' };
  }

  const indexMap = {
    relevance: 'products',
    price_asc: 'products_price_asc',
    price_desc: 'products_price_desc',
    popular: 'products_popular',
  };
  const productIndex = indexMap[sortBy] || 'products';

  const rawClean = query.trim();
  const cleanQuery = expandClinicalQuery(rawClean);
  const facetKey = Array.isArray(facetFilters) ? facetFilters.join(',') : (facetFilters || '');
  const filterKey = filters || '';
  const cacheKey = `basic:${productIndex}:${rawClean.toLowerCase()}:${distinct ? 1 : 0}:${hitsPerPage}:${facetKey}:${filterKey}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const quota = checkAlgoliaQuota();
  if (!quota.allowed) {
    logger.warn(`[AlgoliaSearch] Monthly free tier limit reached (${quota.count}/${quota.limit}). Blocking search.`);
    return { products: [], protocols: [], source: 'quota_exceeded' };
  }

  try {
    const productReq = {
      indexName: productIndex,
      query: cleanQuery,
      hitsPerPage,
      distinct: distinct ? 1 : 0,
      clickAnalytics: true,
      removeWordsIfNoResults: 'allOptional',
    };
    if (facetFilters) productReq.facetFilters = facetFilters;
    if (filters) productReq.filters = filters;

    const protocolReq = {
      indexName: 'protocols',
      query: cleanQuery,
      hitsPerPage: 6,
      clickAnalytics: true,
      removeWordsIfNoResults: 'allOptional',
    };

    const results = await currentClient.search({
      requests: [productReq, protocolReq],
    });

    incrementUsage();

    const firstRes = results.results[0] || {};
    const data = {
      products: firstRes.hits || [],
      protocols: results.results[1]?.hits || [],
      queryID: firstRes.queryID,
      nbHits: firstRes.nbHits ?? 0,
      intentBanner: resolveClinicalIntentBanner(rawClean, firstRes.userData),
      source: 'algolia',
      usage: { count: quota.count + 1, limit: FREE_TIER_LIMIT },
    };

    setCached(cacheKey, data);
    return data;
  } catch (error) {
    logger.warn('[AlgoliaSearch] Search failed, suppressed to avoid Next.js overlay:', error.message || error);
    return { products: [], protocols: [], source: 'error' };
  }
}

/**
 * Dedicated ultra-fast single-index Algolia search for products & datasheets.
 */
export async function searchAlgoliaProducts(query, { hitsPerPage = 40, supplier = null, distinct = true, sortBy = 'relevance' } = {}) {
  const currentClient = getClient();
  if (!currentClient) return [];

  const indexMap = {
    relevance: 'products',
    price_asc: 'products_price_asc',
    price_desc: 'products_price_desc',
    popular: 'products_popular',
  };
  const productIndex = indexMap[sortBy] || 'products';

  const rawClean = (query || '').trim();
  const cleanQuery = rawClean.length >= 2 ? expandClinicalQuery(rawClean) : rawClean;
  const cacheKey = `products_fast:${productIndex}:${rawClean.toLowerCase()}:${supplier || 'all'}:${hitsPerPage}:${distinct ? 1 : 0}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const quota = checkAlgoliaQuota();
  if (!quota.allowed) return [];

  try {
    const productReq = {
      indexName: productIndex,
      query: cleanQuery,
      hitsPerPage,
      distinct: distinct ? 1 : 0,
      clickAnalytics: true,
      removeWordsIfNoResults: 'allOptional',
    };
    if (supplier) {
      productReq.filters = `supplierName:"${supplier}" OR supplier:"${supplier}"`;
    }

    const results = await currentClient.search({ requests: [productReq] });
    incrementUsage();
    const hits = results.results[0]?.hits || [];
    setCached(cacheKey, hits);
    return hits;
  } catch (err) {
    logger.warn('[AlgoliaSearch] Direct products search error:', err.message || err);
    return [];
  }
}

/**
 * Federated Algolia search across all platform entities (products, protocols,
 * patients, users, prescriptions, orders, suppliers, clinics, studies, webContent).
 */
export async function searchAlgoliaFederated(
  query,
  indices = ['products', 'protocols', 'atlas_patients', 'atlas_users', 'prescriptions'],
  hitsPerPage = 4,
  { distinct = true, includeCancelled = false, filtersByIndex = {} } = {}
) {
  const currentClient = getClient();
  if (!currentClient || !query || query.trim().length < 2) {
    return {
      products: [],
      protocols: [],
      patients: [],
      prescriptions: [],
      clinics: [],
      users: [],
      orders: [],
      suppliers: [],
      studies: [],
      webContent: [],
      intentBanner: null,
    };
  }

  // Normalize legacy 'suppliers' index name transparently
  const normalizedIndices = indices.map((idx) => (idx === 'suppliers' ? 'atlas_suppliers' : idx));

  const rawClean = query.trim();
  const cleanQuery = expandClinicalQuery(rawClean);
  const filterKey = JSON.stringify(filtersByIndex);
  const cacheKey = `federated:${rawClean.toLowerCase()}:${normalizedIndices.join(',')}:${distinct ? 1 : 0}:${includeCancelled ? 1 : 0}:${filterKey}:${hitsPerPage}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    const requests = normalizedIndices.map((idx) => {
      const idxFilter = filtersByIndex[idx] || (idx === 'prescriptions' && !includeCancelled ? 'NOT status:cancelled' : undefined);
      return {
        indexName: idx,
        query: cleanQuery,
        hitsPerPage,
        ...(idx === 'products' ? { distinct: distinct ? 1 : 0 } : {}),
        ...(idxFilter ? { filters: idxFilter } : {}),
        clickAnalytics: true,
        removeWordsIfNoResults: 'allOptional',
      };
    });

    const results = await currentClient.search({ requests });
    incrementUsage();

    const resMap = {};
    const queryIdMap = {};
    let productUserData = null;
    normalizedIndices.forEach((idx, i) => {
      resMap[idx] = results.results[i]?.hits || [];
      if (results.results[i]?.queryID) queryIdMap[idx] = results.results[i].queryID;
      if (idx === 'products' && results.results[i]?.userData) {
        productUserData = results.results[i].userData;
      }
    });

    const data = {
      products: resMap.products || [],
      protocols: resMap.protocols || [],
      patients: resMap.atlas_patients || resMap.patients || [],
      users: resMap.atlas_users || resMap.users || [],
      prescriptions: resMap.prescriptions || [],
      orders: resMap.orders || [],
      suppliers: resMap.atlas_suppliers || resMap.suppliers || [],
      clinics: resMap.atlas_clinics || resMap.clinics || [],
      studies: resMap.clinical_studies || [],
      webContent: resMap.atlas_web_content || [],
      queryID: queryIdMap.products || results.results[0]?.queryID,
      queryIdByIndex: queryIdMap,
      intentBanner: resolveClinicalIntentBanner(rawClean, productUserData),
      source: 'algolia',
    };

    setCached(cacheKey, data);
    return data;
  } catch {
    return {
      products: [],
      protocols: [],
      patients: [],
      prescriptions: [],
      clinics: [],
      users: [],
      orders: [],
      suppliers: [],
      studies: [],
      webContent: [],
      intentBanner: resolveClinicalIntentBanner(rawClean),
    };
  }
}
