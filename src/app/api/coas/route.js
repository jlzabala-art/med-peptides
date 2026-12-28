import { NextResponse } from 'next/server';
import { listCoaRecordsServer } from '@/repositories/coaRepository.server';

export const runtime = 'nodejs';

/**
 * Lightweight public read endpoint for canonical supplier CoA metadata (`coa_records`).
 * Powers client-side React Query / RAM+localStorage caching so reissued CoAs
 * propagate immediately across B2B quotations without requiring a deploy.
 */
export async function GET() {
  try {
    const records = await listCoaRecordsServer();
    return NextResponse.json(
      { records, count: records.length },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300',
        },
      }
    );
  } catch (err) {
    console.error('[api/coas] GET error:', err);
    return NextResponse.json({ records: [], count: 0 }, { status: 200 });
  }
}
