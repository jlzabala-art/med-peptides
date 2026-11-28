import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

/**
 * GET /api/goals-coverage
 *
 * Devuelve la cobertura de goalIds[] en productos y variantes.
 * Lee desde `_meta/goals_coverage` — 1 sola lectura Firestore.
 */

// RAM cache — 5 minutos
let _cache = null;
let _cacheTs = 0;
const TTL_MS = 5 * 60 * 1000;

export const GET = withApiHandler(
  async ({ searchParams, db }) => {
    const forceRefresh = searchParams.get('refresh') === '1';

    if (!forceRefresh && _cache && Date.now() - _cacheTs < TTL_MS) {
      return NextResponse.json(_cache, {
        headers: {
          'X-Cache': 'HIT-RAM',
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=1200',
        },
      });
    }

    const metaDoc = await db.collection('_meta').doc('goals_coverage').get();

    if (!metaDoc.exists) {
      return NextResponse.json(
        { error: '_meta/goals_coverage not found. Run: node scripts/seed_meta_docs.mjs goals' },
        { status: 404 }
      );
    }

    const data = metaDoc.data();
    const result = {
      productsTotal: data.productsTotal ?? 0,
      variantsTotal: data.variantsTotal ?? 0,
      productsWithoutGoals: data.productsWithoutGoals ?? 0,
      variantsWithoutGoals: data.variantsWithoutGoals ?? 0,
      nonCanonicalValues: data.nonCanonicalValues ?? [],
      byGoal: data.byGoal ?? {},
      updatedAt: data.updatedAt?.toDate?.()?.toISOString() ?? null,
    };

    _cache = result;
    _cacheTs = Date.now();

    return NextResponse.json(result, {
      headers: {
        'X-Cache': 'HIT-FIRESTORE',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=1200',
      },
    });
  },
  { requireDb: true }
);
