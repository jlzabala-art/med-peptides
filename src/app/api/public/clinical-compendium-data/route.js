import { NextResponse } from 'next/server';
import { loadCompendiumDatasets } from '@/lib/pdf/loadCompendiumDatasets';

export const dynamic = 'force-dynamic';

/**
 * GET /api/public/clinical-compendium-data
 * Returns sanitized public product datasets for all 3 Clinical Formulary volumes
 * (Vol. I Peptides, Vol. II Pre-Filled Pens, Vol. III EU GMP Pellets).
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const currency = String(searchParams.get('currency') || 'USD').toUpperCase();
    const isEs = String(searchParams.get('lang') || '').toLowerCase() === 'es';
    const data = await loadCompendiumDatasets({ currency, isEs });

    return NextResponse.json(
      { ok: true, ...data },
      { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } }
    );
  } catch (err) {
    console.error('[clinical-compendium-data] Error:', err);
    return NextResponse.json({ ok: false, error: 'Failed to load compendium data' }, { status: 500 });
  }
}
