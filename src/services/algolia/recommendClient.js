/**
 * src/services/algolia/recommendClient.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Lightweight Algolia Recommend + Insights client for B2C (/discover) & /blog.
 * Uses public Search-Only API key (zero admin credentials in client bundle).
 */
import { searchClient } from './client';
import { algoliaConfig } from './config';

const APP_ID =
  (typeof process !== 'undefined'
    ? process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || process.env.VITE_ALGOLIA_APP_ID
    : '') || 'G722EVODUJ';

const SEARCH_KEY =
  (typeof process !== 'undefined'
    ? process.env.NEXT_PUBLIC_ALGOLIA_SEARCH_KEY || process.env.VITE_ALGOLIA_SEARCH_KEY
    : '') || '609364d52903d7aefa3080d0fe63db2a';

/**
 * Fetch Algolia Recommend results (related-products / looking-similar),
 * gracefully falling back to Algolia Search if Insights events are still warming up.
 */
export async function fetchAlgoliaRecommendations({
  indexName = algoliaConfig.indices.webContent || 'atlas_web_content',
  objectID = '',
  model = 'related-products',
  maxRecommendations = 3,
  fallbackQuery = '',
} = {}) {
  if (!APP_ID || !SEARCH_KEY) return [];

  let hits = [];

  if (objectID) {
    try {
      const res = await fetch(`https://${APP_ID}-dsn.algolia.net/1/indexes/*/recommendations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Algolia-Application-Id': APP_ID,
          'X-Algolia-API-Key': SEARCH_KEY,
        },
        body: JSON.stringify({
          requests: [
            {
              indexName,
              objectID,
              model,
              threshold: 20,
              maxRecommendations,
            },
          ],
        }),
      });
      if (res.ok) {
        const data = await res.json();
        hits = Array.isArray(data?.results?.[0]?.hits) ? data.results[0].hits : [];
      }
    } catch {
      hits = [];
    }
  }

  // Fallback to Algolia Search if Recommend returns < maxRecommendations
  if (hits.length < maxRecommendations && searchClient) {
    try {
      const searchRes = await searchClient.search({
        requests: [
          {
            indexName,
            query: fallbackQuery || '',
            hitsPerPage: maxRecommendations + 2,
          },
        ],
      });
      const extra = Array.isArray(searchRes?.results?.[0]?.hits)
        ? searchRes.results[0].hits
        : [];
      const seen = new Set(hits.map((h) => h.objectID));
      for (const h of extra) {
        if (h.objectID === objectID || seen.has(h.objectID)) continue;
        seen.add(h.objectID);
        hits.push(h);
        if (hits.length >= maxRecommendations) break;
      }
    } catch {
      // Ignore fallback search failure
    }
  }

  return hits.slice(0, maxRecommendations);
}

/**
 * Fire-and-forget Algolia Insights view/click event so Recommend models train automatically.
 */
export function sendAlgoliaInsightsEvent({
  eventType = 'view',
  eventName = 'Content Viewed',
  index = algoliaConfig.indices.webContent || 'atlas_web_content',
  objectIDs = [],
  userToken = 'guest-visitor',
} = {}) {
  if (typeof window === 'undefined' || !APP_ID || !SEARCH_KEY || !objectIDs.length) return;
  try {
    fetch('https://insights.algolia.io/1/events', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Algolia-Application-Id': APP_ID,
        'X-Algolia-API-Key': SEARCH_KEY,
      },
      body: JSON.stringify({
        events: [
          {
            eventType,
            eventName,
            index,
            userToken,
            objectIDs: objectIDs.slice(0, 20),
            timestamp: Date.now(),
          },
        ],
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking
  }
}
