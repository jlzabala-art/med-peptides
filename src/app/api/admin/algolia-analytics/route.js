import { NextResponse } from 'next/server';
import { algoliasearch } from 'algoliasearch';
import { isAdminServerSession } from '@/lib/serverAdminAuth';
import { adminDb } from '@/lib/firebaseAdmin';

const APP_ID = process.env.NEXT_PUBLIC_ALGOLIA_APP_ID || 'G722EVODUJ';
const ADMIN_KEY = process.env.ALGOLIA_ADMIN_KEY;

async function fetchAlgoliaAnalyticsEndpoint(path) {
  if (!APP_ID || !ADMIN_KEY) return null;
  try {
    const res = await fetch(`https://analytics.algolia.com/2/${path}`, {
      headers: {
        'X-Algolia-Application-Id': APP_ID,
        'X-Algolia-API-Key': ADMIN_KEY,
      },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

/**
 * GET /api/admin/algolia-analytics
 * Returns REAL Algolia indices stats, Firestore nightly sync health (`_meta/algolia_sync_health`),
 * and Algolia Analytics API v2 top queries & zero-result queries (NO mock data).
 */
export async function GET() {
  const isAdmin = await isAdminServerSession();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Admin authentication required' }, { status: 403 });
  }
  if (!ADMIN_KEY) {
    return NextResponse.json({ error: 'ALGOLIA_ADMIN_KEY not configured' }, { status: 500 });
  }

  try {
    const client = algoliasearch(APP_ID, ADMIN_KEY);

    const endDate = new Date().toISOString().slice(0, 10);
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

    const [indicesRes, healthDoc, topSearchesRes, noResultsRes, searchCountRes, synonymsRes] = await Promise.all([
      client.listIndices().catch(() => ({ items: [] })),
      adminDb ? adminDb.collection('_meta').doc('algolia_sync_health').get().catch(() => null) : Promise.resolve(null),
      fetchAlgoliaAnalyticsEndpoint(`searches?index=products&startDate=${startDate}&endDate=${endDate}&limit=8&clickAnalytics=true`),
      fetchAlgoliaAnalyticsEndpoint(`searches/noResults?index=products&startDate=${startDate}&endDate=${endDate}&limit=8`),
      fetchAlgoliaAnalyticsEndpoint(`searches/count?index=products&startDate=${startDate}&endDate=${endDate}`),
      client.searchSynonyms({ indexName: 'products', searchSynonymsParams: { hitsPerPage: 100 } }).catch(() => ({ nbHits: 0 })),
    ]);

    const indices = (indicesRes?.items || [])
      .map((i) => ({
        name: i.name,
        entries: i.entries || 0,
        updatedAt: i.updatedAt || null,
        dataSize: i.dataSize || 0,
      }))
      .sort((a, b) => b.entries - a.entries);

    const totalRecords = indices.reduce((sum, i) => sum + (i.entries || 0), 0);
    const syncHealth = healthDoc?.exists ? healthDoc.data() : null;

    const topQueries = Array.isArray(topSearchesRes?.searches)
      ? topSearchesRes.searches
          .filter((s) => s.search && s.search.trim().length > 0)
          .slice(0, 6)
          .map((s) => ({
            query: s.search,
            count: s.count || 0,
            ctr: s.clickThroughRate != null ? `${Math.round(s.clickThroughRate * 100)}%` : '—',
            conversions: s.conversionCount || 0,
          }))
      : [];

    const noResultQueries = Array.isArray(noResultsRes?.searches)
      ? noResultsRes.searches
          .filter((s) => s.search && s.search.trim().length > 0)
          .slice(0, 6)
          .map((s) => ({
            query: s.search,
            count: s.count || 0,
          }))
      : [];

    return NextResponse.json({
      success: true,
      appId: APP_ID,
      totalRecords,
      recordsLimit: 1000000,
      indices,
      synonymsCount: synonymsRes?.nbHits || 0,
      syncHealth: syncHealth
        ? {
            lastRunIso: syncHealth.lastRunIso || null,
            status: syncHealth.status || 'unknown',
            durationMs: syncHealth.durationMs || 0,
            totalRecords: syncHealth.totalRecords || 0,
          }
        : null,
      analytics: {
        available: Boolean(topSearchesRes || searchCountRes),
        searchCount30d: searchCountRes?.count ?? null,
        searchLimit: 10000,
        topQueries,
        noResultQueries,
        period: { startDate, endDate },
      },
    });
  } catch (err) {
    console.error('[/api/admin/algolia-analytics] GET Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

/**
 * POST /api/admin/algolia-analytics
 * Admin 1-click operations:
 * - { action: 'add_synonym', query, target } -> Adds synonym to `products` + `protocols`
 */
export async function POST(request) {
  const isAdmin = await isAdminServerSession();
  if (!isAdmin) {
    return NextResponse.json({ error: 'Admin authentication required' }, { status: 403 });
  }
  if (!ADMIN_KEY) {
    return NextResponse.json({ error: 'ALGOLIA_ADMIN_KEY not configured' }, { status: 500 });
  }

  try {
    const body = await request.json();
    const { action, query, target } = body;
    const client = algoliasearch(APP_ID, ADMIN_KEY);

    if (action === 'add_synonym') {
      const q = String(query || '').trim().toLowerCase();
      const t = String(target || '').trim().toLowerCase();
      if (!q || !t) {
        return NextResponse.json({ error: 'Both query and target are required' }, { status: 400 });
      }
      const objectID = `syn-custom-${q.replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`;
      const synonymHit = {
        objectID,
        type: 'oneWaySynonym',
        input: q,
        synonyms: [t],
      };

      await Promise.all([
        client.saveSynonym({ indexName: 'products', objectID, synonymHit, forwardToReplicas: true }),
        client.saveSynonym({ indexName: 'protocols', objectID, synonymHit }),
      ]);

      return NextResponse.json({ success: true, objectID, query: q, target: t });
    }

    return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
  } catch (err) {
    console.error('[/api/admin/algolia-analytics] POST Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
