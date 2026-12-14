/**
 * src/app/api/ultraman/apis/route.js
 * 
 * Official API endpoint for Ultraman / UltraPerson APIs (European EU GMP Facility).
 */

import { NextResponse } from 'next/server';
import { getUltramanApis } from '@/repositories/ultramanApiRepository';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

export const GET = withApiHandler(async ({ searchParams }) => {
  const query = (searchParams.get('q') || '').toLowerCase().trim();
  const priority = searchParams.get('priority');
  const forceRefresh = searchParams.get('refresh') === 'true';

  let apis = await getUltramanApis({ forceRefresh });

  if (query) {
    apis = apis.filter(
      (item) =>
        (item.name || '').toLowerCase().includes(query) ||
        (item.spec || '').toLowerCase().includes(query) ||
        (item.id || '').toLowerCase().includes(query)
    );
  }

  if (priority) {
    apis = apis.filter((item) => item.priority === priority);
  }

  return NextResponse.json(
    {
      success: true,
      total: apis.length,
      supplier: {
        id: 'eu-gmp-facility',
        name: 'European EU GMP Compounding Facility',
        hub: 'European Union (EU GMP)',
      },
      data: apis,
    },
    { status: 200 }
  );
});
