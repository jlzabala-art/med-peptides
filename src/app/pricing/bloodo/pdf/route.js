import { NextResponse } from 'next/server';
import { loadBloodoDossierData } from '@/lib/pdf/loadBloodoDossierData';
import { buildSchedulePdfBlob } from '@/lib/pdf/schedulePdfBuilder';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const escapeHtml = (v) =>
  String(v || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/**
 * GET /pricing/bloodo/pdf
 * Direct shareable Bloodo™ DBS / NAD+ Test PDF dossier built from the exact same
 * Firestore SSOT as /pricing/bloodo and /p/bloodo-nad-level-test.
 *
 * Query params:
 *   ?lang=en|es (default: en)
 *   ?currency=EUR|USD|AED (default: EUR)
 *   ?pricing=1|0 (default: 0 for scientific/practitioner share, 1 for fee schedule)
 *   ?sku=bloodo-nad-level-test (optional single-product dossier filter)
 */
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const isEs = String(searchParams.get('lang') || 'en').toLowerCase() === 'es';
    const lang = isEs ? 'es' : 'en';
    const rawCur = String(searchParams.get('currency') || 'EUR').toUpperCase();
    const currency = ['EUR', 'USD', 'AED'].includes(rawCur) ? rawCur : 'EUR';
    const includePricing = !['0', 'false'].includes(String(searchParams.get('pricing') || '0').toLowerCase());
    const skuFilter = String(searchParams.get('sku') || '').trim();

    const ua = request.headers.get('user-agent') || '';
    const isCrawler =
      searchParams.get('preview') === '1' ||
      (/whatsapp|facebookexternalhit|facebot|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|applebot/i.test(ua) &&
        searchParams.get('raw') !== '1');

    if (isCrawler) {
      const base = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
      const title = skuFilter.includes('nad')
        ? isEs
          ? 'Dossier Técnico Bloodo™ NAD+ Level Test (PDF)'
          : 'Bloodo™ NAD+ Level Test — Technical Dossier (PDF)'
        : isEs
          ? 'Portfolio Bloodo™ Biomarcadores Capilares DBS (PDF)'
          : 'Bloodo™ Capillary Biomarkers (DBS) Portfolio (PDF)';
      const desc = isEs
        ? 'Análisis cuantitativo por gota de sangre seca (DBS) · LC-MS/MS · Resultados en 48–72h · Sin venopunción.'
        : 'Quantitative Dried Blood Spot (DBS) testing · LC-MS/MS · 48–72h turnaround · Ambient sample stability.';
      const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8" /><title>${escapeHtml(title)}</title><meta name="description" content="${escapeHtml(desc)}" /><meta property="og:title" content="${escapeHtml(title)}" /><meta property="og:description" content="${escapeHtml(desc)}" /><meta property="og:url" content="${escapeHtml(`${base}/pricing/bloodo/pdf`)}" /></head><body><p>${escapeHtml(title)}</p></body></html>`;
      return new NextResponse(html, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    }

    const items = await loadBloodoDossierData({ currency, skuFilter });
    const head = includePricing
      ? [
          'SKU',
          isEs ? 'Kit / Biomarcador' : 'Kit / Biomarker',
          isEs ? 'Metodología' : 'Methodology',
          isEs ? 'Plazo' : 'Turnaround',
          `Wholesale (${currency})`,
          `Clinic (${currency})`,
        ]
      : [
          'SKU',
          isEs ? 'Kit / Biomarcador' : 'Kit / Biomarker',
          isEs ? 'Metodología' : 'Methodology',
          isEs ? 'Plazo' : 'Turnaround',
          isEs ? 'Estabilidad' : 'Sample Stability',
        ];

    const fmt = (n) => (Number(n) > 0 ? `${currency} ${Number(n).toFixed(2)}` : isEs ? 'Bajo Pedido' : 'On Request');
    const body = items.map((it) =>
      includePricing
        ? [it.sku, it.name, it.methodology, it.turnaround, fmt(it.wholesalePrice), fmt(it.clinicPrice)]
        : [it.sku, it.name, it.methodology, it.turnaround, isEs ? '14 días ambiente (DBS)' : '14 days ambient (DBS)']
    );

    const blob = await buildSchedulePdfBlob({
      title: skuFilter.includes('nad')
        ? 'BLOODO™ NAD+ LEVEL TEST — TECHNICAL DOSSIER'
        : 'BLOODO™ CAPILLARY BIOMARKERS (DBS) PORTFOLIO',
      subtitle: includePricing
        ? `Wholesale & Clinic Schedule (${currency}) · LC-MS/MS Dried Blood Spot`
        : 'Non-Diagnostic Wellness & Longevity Biomarker Dossier · LC-MS/MS Dried Blood Spot',
      documentRef: skuFilter.includes('nad') ? 'DOC-BLOODO-NAD-2026' : 'DOC-BLOODO-DBS-2026',
      currency: includePricing ? currency : '',
      tierLabel: includePricing ? `Institutional Schedule (${currency})` : 'Technical Specification Dossier',
      isGuest: !includePricing,
      head,
      body,
      orientation: 'landscape',
    });

    const buf = Buffer.from(await blob.arrayBuffer());
    const filename = skuFilter.includes('nad')
      ? `Bloodo_NAD_Level_Test_Dossier_${lang.toUpperCase()}.pdf`
      : `Bloodo_DBS_Portfolio_${lang.toUpperCase()}.pdf`;

    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    });
  } catch (err) {
    console.error('[pricing/bloodo/pdf] Error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
