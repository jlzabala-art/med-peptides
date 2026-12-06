/**
 * src/services/algoliaRecommendService.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Algolia Recommend Engine Integration (AI Recommendations & Synergies)
 *
 * Uses Algolia's Recommend API v1 REST endpoint (compatible with `algoliasearch/lite`)
 * to actively utilize the 10K/month Recommend quota across 4 models:
 *   - 'related-products'
 *   - 'bought-together'
 *   - 'trending-items'
 *   - 'looking-similar'
 *
 * Includes native `fallbackParameters` + intelligent clinical facet & replica
 * fallback (`products_popular`) while ML models accumulate conversion volume.
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { liteClient as algoliasearch } from 'algoliasearch/lite';
import logger from '../utils/logger.js';
import { checkAlgoliaQuota } from './algoliaSearch.js';

const APP_ID = (typeof process !== 'undefined'
  ? (process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || process.env.VITE_ALGOLIA_APP_ID)
  : '') || 'G722EVODUJ';
const SEARCH_KEY = (typeof process !== 'undefined'
  ? (process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY || process.env.VITE_ALGOLIA_SEARCH_KEY)
  : '') || '609364d52903d7aefa3080d0fe63db2a';

const INDEX_PRODUCTS = 'products';
const INDEX_PRODUCTS_POPULAR = 'products_popular';
const INDEX_PROTOCOLS = 'protocols';

let client = null;
function getClient() {
  if (!client && APP_ID && SEARCH_KEY) {
    try {
      client = algoliasearch(APP_ID, SEARCH_KEY);
    } catch (e) {
      logger.warn('[AlgoliaRecommend] Client init failed:', e.message);
    }
  }
  return client;
}

/**
 * Direct REST call to Algolia Recommend API (/1/indexes/[index]/recommendations).
 * Works reliably with `algoliasearch/lite`, ensuring the 10K/month Recommend
 * quota is actively utilized across all 4 models.
 */
async function fetchAlgoliaRecommendRest(requests = []) {
  if (!APP_ID || !SEARCH_KEY || !Array.isArray(requests) || requests.length === 0) return null;
  try {
    const res = await fetch(`https://${APP_ID}-dsn.algolia.net/1/indexes/*/recommendations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Algolia-Application-Id': APP_ID,
        'X-Algolia-API-Key': SEARCH_KEY,
      },
      body: JSON.stringify({ requests }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function callRecommend(requests = []) {
  const c = getClient();
  if (c && typeof c.getRecommendations === 'function') {
    return c.getRecommendations({ requests });
  }
  return fetchAlgoliaRecommendRest(requests);
}

// ── In-Memory LRU/TTL Cache (5 min TTL) ───────────────────────────────────────
const recommendCache = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000;

function getCached(key) {
  const item = recommendCache.get(key);
  if (!item) return null;
  if (Date.now() - item.ts > CACHE_TTL_MS) {
    recommendCache.delete(key);
    return null;
  }
  return item.data;
}

function setCached(key, data) {
  if (recommendCache.size > 180) {
    const firstKey = recommendCache.keys().next().value;
    recommendCache.delete(firstKey);
  }
  recommendCache.set(key, { data, ts: Date.now() });
}

function normalizeCategoryFacet(cat = '') {
  if (!cat) return '';
  const c = String(cat).toLowerCase().trim();
  if (c.startsWith('peptide')) return 'peptide';
  if (c.startsWith('supplement')) return 'supplement';
  if (c.startsWith('raw') || c.includes('material')) return 'raw_material';
  if (c.includes('diagnostic')) return 'diagnostic';
  if (c.includes('skincare')) return 'skincare';
  if (c.includes('weight')) return 'weight_loss';
  return c;
}

function deduplicateHits(hits = [], excludeId = '', maxItems = 4) {
  const currentNormId = String(excludeId || '').toLowerCase();
  const seenNames = new Set();
  const uniqueHits = [];

  for (const hit of hits) {
    const hitId = String(hit.objectID || hit.id || hit.productId || '').toLowerCase();
    const hitName = (hit.canonicalName || hit.name || hit.productName || '').trim();
    const normNameKey = hitName.toLowerCase().replace(/[^a-z0-9]/g, '');

    if (currentNormId && (hitId === currentNormId || currentNormId.includes(hitId) || hitId.includes(currentNormId))) {
      continue;
    }
    if (!normNameKey || seenNames.has(normNameKey)) {
      continue;
    }

    seenNames.add(normNameKey);
    uniqueHits.push(hit);
    if (uniqueHits.length >= maxItems) break;
  }
  return uniqueHits;
}

/**
 * Fetches related products using Algolia Recommend ('related-products')
 * with native fallbackParameters + clinical facet fallback.
 */
export async function getRelatedProducts({
  objectID,
  category = '',
  goals = [],
  goal = '',
  inStockOnly = false,
  maxRecommendations = 4,
}) {
  const normalizedGoals = Array.isArray(goals) && goals.length > 0
    ? goals
    : (goal ? [goal] : []);

  const cacheKey = `rel:${objectID}:${category}:${normalizedGoals.join(',')}:${inStockOnly ? 1 : 0}:${maxRecommendations}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const quota = checkAlgoliaQuota();
  if (!quota.allowed) {
    logger.warn(`[AlgoliaRecommend] Monthly quota reached (${quota.count}/${quota.limit}). Skipping.`);
    return [];
  }

  const c = getClient();
  if (!c) return [];

  try {
    if (objectID) {
      const reqPayload = [
        {
          indexName: INDEX_PRODUCTS,
          model: 'related-products',
          objectID: String(objectID),
          maxRecommendations: maxRecommendations + 2,
          threshold: 10,
          queryParameters: {
            distinct: 1,
            ...(inStockOnly ? { filters: 'isActive:true AND inStock:true' } : { filters: 'isActive:true' }),
          },
          fallbackParameters: {
            distinct: 1,
            ...(category ? { facetFilters: [`category:${category}`] } : {}),
            ...(inStockOnly ? { filters: 'isActive:true AND inStock:true' } : { filters: 'isActive:true' }),
          },
        },
      ];
      const response = await callRecommend(reqPayload);
      const hits = response?.results?.[0]?.hits || [];
      if (hits.length > 0) {
        const result = deduplicateHits(hits, objectID, maxRecommendations);
        if (result.length > 0) {
          setCached(cacheKey, result);
          return result;
        }
      }
    }
  } catch (err) {
    console.debug('[AlgoliaRecommend] ML related-products cold start, applying search fallback:', err.message);
  }

  // Fallback: Query Algolia using goals / category
  try {
    const normCategory = normalizeCategoryFacet(category);
    const baseFilter = inStockOnly ? 'isActive:true AND inStock:true' : 'isActive:true';
    let hits = [];

    if (normalizedGoals.length > 0) {
      const cleanGoalQuery = normalizedGoals
        .map((g) => String(g).replace(/[_-]/g, ' '))
        .slice(0, 2)
        .join(' ');

      const searchRequest = {
        indexName: INDEX_PRODUCTS,
        query: cleanGoalQuery,
        hitsPerPage: maxRecommendations * 3,
        distinct: 1,
        filters: baseFilter,
        clickAnalytics: true,
      };
      if (normCategory) searchRequest.facetFilters = [`category:${normCategory}`];

      const searchRes = await c.search({ requests: [searchRequest] });
      hits = searchRes.results?.[0]?.hits || [];
    }

    if (hits.length === 0) {
      const fallbackRequest = {
        indexName: INDEX_PRODUCTS,
        query: normCategory === 'peptide' ? 'peptide' : (normCategory || ''),
        hitsPerPage: maxRecommendations * 4,
        distinct: 1,
        filters: baseFilter,
        clickAnalytics: true,
      };
      if (normCategory) fallbackRequest.facetFilters = [`category:${normCategory}`];

      const fallbackRes = await c.search({ requests: [fallbackRequest] });
      hits = fallbackRes.results?.[0]?.hits || [];
    }

    if (hits.length === 0) {
      const broadRes = await c.search({
        requests: [
          {
            indexName: INDEX_PRODUCTS,
            query: '',
            hitsPerPage: maxRecommendations * 4,
            distinct: 1,
            filters: baseFilter,
          },
        ],
      });
      hits = broadRes.results?.[0]?.hits || [];
    }

    const uniqueHits = deduplicateHits(hits, objectID, maxRecommendations);
    setCached(cacheKey, uniqueHits);
    return uniqueHits;
  } catch (fallbackErr) {
    logger.warn('[AlgoliaRecommend] Fallback search error:', fallbackErr.message);
  }

  return [];
}

/**
 * Fetches complementary / synergic products (Frequently Prescribed Together).
 * Actively invokes Algolia Recommend 'bought-together' via REST + fallback.
 */
export async function getFrequentlyPrescribedTogether({
  objectID,
  category = '',
  goals = [],
  maxRecommendations = 3,
}) {
  const cacheKey = `fbt:${objectID}:${category}:${maxRecommendations}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const c = getClient();
  if (!c) return [];

  try {
    if (objectID) {
      const response = await callRecommend([
        {
          indexName: INDEX_PRODUCTS,
          model: 'bought-together',
          objectID: String(objectID),
          maxRecommendations: maxRecommendations + 2,
          threshold: 10,
          queryParameters: {
            distinct: 1,
            filters: 'isActive:true',
          },
        },
      ]);
      const hits = response?.results?.[0]?.hits || [];
      if (hits.length > 0) {
        const filtered = deduplicateHits(hits, objectID, maxRecommendations);
        if (filtered.length > 0) {
          setCached(cacheKey, filtered);
          return filtered;
        }
      }
    }
  } catch {
    console.debug('[AlgoliaRecommend] Bought-together ML unavailable, falling back to related-products');
  }

  const result = await getRelatedProducts({ objectID, category, goals, maxRecommendations });
  setCached(cacheKey, result);
  return result;
}

/**
 * Fetches clinically similar IN-STOCK alternatives (ideal when viewing an
 * out-of-stock product or comparing substitute formulations).
 */
export async function getInStockAlternatives({
  objectID,
  category = '',
  goals = [],
  maxRecommendations = 3,
}) {
  const cacheKey = `alt:${objectID}:${category}:${maxRecommendations}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  try {
    if (objectID) {
      const response = await callRecommend([
        {
          indexName: INDEX_PRODUCTS,
          model: 'looking-similar',
          objectID: String(objectID),
          maxRecommendations: maxRecommendations + 2,
          threshold: 10,
          queryParameters: {
            distinct: 1,
            filters: 'isActive:true AND inStock:true',
          },
        },
      ]);
      const hits = response?.results?.[0]?.hits || [];
      if (hits.length > 0) {
        const filtered = deduplicateHits(hits, objectID, maxRecommendations);
        if (filtered.length > 0) {
          setCached(cacheKey, filtered);
          return filtered;
        }
      }
    }
  } catch {
    // non-fatal, fallback below
  }

  const result = await getRelatedProducts({
    objectID,
    category,
    goals,
    inStockOnly: true,
    maxRecommendations,
  });
  setCached(cacheKey, result);
  return result;
}

/**
 * Fetches related protocols based on clinical goals.
 */
export async function getRelatedProtocols({
  protocolId,
  goals = [],
  category = '',
  maxRecommendations = 3,
}) {
  const cacheKey = `proto:${protocolId}:${(goals || []).join(',')}:${category}:${maxRecommendations}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const c = getClient();
  if (!c) return [];

  try {
    const query = Array.isArray(goals) && goals.length > 0 ? goals.slice(0, 3).join(' ') : (category || '');
    const searchRes = await c.search({
      requests: [
        {
          indexName: INDEX_PROTOCOLS,
          query,
          hitsPerPage: maxRecommendations + 2,
          clickAnalytics: true,
        },
      ],
    });

    const hits = searchRes.results?.[0]?.hits || [];
    const filtered = hits
      .filter((h) => (h.objectID || h.id || h.protocol_id) !== protocolId)
      .slice(0, maxRecommendations);
    setCached(cacheKey, filtered);
    return filtered;
  } catch (err) {
    logger.warn('[AlgoliaRecommend] getRelatedProtocols error:', err.message);
  }
  return [];
}

/**
 * Fetches Trending Items from Algolia Recommend ('trending-items' model),
 * falling back cleanly to the `products_popular` replica when warming up.
 */
export async function getTrendingItems({
  indexName = INDEX_PRODUCTS,
  facetName = '',
  facetValue = '',
  maxRecommendations = 4,
} = {}) {
  const cacheKey = `trending:${indexName}:${facetName}:${facetValue}:${maxRecommendations}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const req = {
    indexName,
    model: 'trending-items',
    maxRecommendations: maxRecommendations + 2,
    threshold: 0,
    queryParameters: {
      distinct: 1,
      filters: 'isActive:true',
    },
  };
  if (facetName && facetValue) {
    req.facetName = facetName;
    req.facetValue = facetValue;
  }

  try {
    const res = await callRecommend([req]);
    const hits = res?.results?.[0]?.hits || [];
    if (hits.length > 0) {
      const unique = deduplicateHits(hits, '', maxRecommendations);
      if (unique.length > 0) {
        setCached(cacheKey, unique);
        return unique;
      }
    }
  } catch {
    // non-fatal, fallback to popular replica
  }

  // Fallback to `products_popular` replica so UI always shows high-signal formulations
  const c = getClient();
  if (c && indexName === INDEX_PRODUCTS) {
    try {
      const popReq = {
        indexName: INDEX_PRODUCTS_POPULAR,
        query: '',
        hitsPerPage: maxRecommendations * 2,
        distinct: 1,
        filters: 'isActive:true',
      };
      if (facetName && facetValue) {
        popReq.facetFilters = [`${facetName}:${facetValue}`];
      }
      const popRes = await c.search({ requests: [popReq] });
      const hits = deduplicateHits(popRes?.results?.[0]?.hits || [], '', maxRecommendations);
      if (hits.length > 0) {
        setCached(cacheKey, hits);
        return hits;
      }
    } catch {
      // non-fatal
    }
  }

  return [];
}
