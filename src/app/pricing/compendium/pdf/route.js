import { NextResponse } from 'next/server';
import { loadCompendiumDatasets } from '@/lib/pdf/loadCompendiumDatasets';
import { buildAtlasClinicalCompendiumPdfBlob } from '@/lib/pdf/atlasClinicalCompendiumPdf';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /pricing/compendium/pdf
 * Direct shareable PDF URL streaming the unified 3-in-1 Master Clinical Compendium
 * (Vol. I 10R Peptides + Vol. II 3 mL Pens & Bundles + Vol. III EU GMP Hormone Pellets).
 *
 * Also serves bilingual OpenGraph / Twitter metadata HTML to social link-preview crawlers
 * (WhatsApp, LinkedIn, Telegram, etc.) while streaming application/pdf directly to humans.
 *
 * Query params:
 *   ?lang=es|en (default: es)
 *   ?currency=EUR|USD|AED (default: EUR)
 *   ?pricing=1|0 (default: 1 — Wholeseller +15%+15% schedule; 0 = Scientific Dossier)
 *   ?download=1 (optional attachment download instead of inline browser preview)
 *   ?to=Clinic+Name (optional personalization banner on cover & OG preview)
 */
const escapeHtmlAttr = (val) =>
  String(val || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const langParam = String(searchParams.get('lang') || 'es').toLowerCase();
    const isEs = langParam === 'es';
    const lang = isEs ? 'es' : 'en';
    const rawCur = String(searchParams.get('currency') || searchParams.get('cur') || 'EUR').toUpperCase();
    const currency = ['USD', 'EUR', 'AED'].includes(rawCur) ? rawCur : 'EUR';

    const pricingParam = String(searchParams.get('pricing') || '1').toLowerCase();
    const includePricing = pricingParam !== '0' && pricingParam !== 'false';
    const isDownload = searchParams.get('download') === '1';
    const recipientName = String(searchParams.get('to') || '').trim().slice(0, 80);
    const volumesParam = String(searchParams.get('volumes') || '').trim().toLowerCase();
    const volumeSet = volumesParam
      ? new Set(volumesParam.split(',').map((v) => v.trim()).filter(Boolean))
      : null;
    const includePeptides = !volumeSet || volumeSet.has('peptides') || volumeSet.has('all');
    const includePens = !volumeSet || volumeSet.has('pens') || volumeSet.has('all');
    const includePellets = !volumeSet || volumeSet.has('pellets') || volumeSet.has('all');

    const userAgent = request.headers.get('user-agent') || '';
    const isSocialCrawler =
      searchParams.get('preview') === '1' ||
      (/whatsapp|facebookexternalhit|facebot|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|applebot/i.test(userAgent) &&
        searchParams.get('raw') !== '1');

    if (isSocialCrawler) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
      const selfUrl = `${baseUrl}/pricing/compendium/pdf?lang=${lang}&currency=${currency}&pricing=${includePricing ? '1' : '0'}${recipientName ? `&to=${encodeURIComponent(recipientName)}` : ''}`;
      const ogImageUrl = `${baseUrl}/api/og?topic=compendium&lang=${lang}&cur=${currency}${recipientName ? `&to=${encodeURIComponent(recipientName)}` : ''}`;

      const ogTitle = isEs
        ? recipientName
          ? `Compendio Clínico Atlas (PDF) para ${recipientName} · Tarifas EXW (${currency})`
          : `Vademécum Clínico Atlas 2026 (PDF) · Péptidos, Plumas 3 mL y Pellets (${currency})`
        : recipientName
          ? `Atlas Clinical Compendium (PDF) for ${recipientName} · EXW Fees (${currency})`
          : `Atlas Clinical Compendium 2026 (PDF) · Peptides, 3 mL Pens & Pellets (${currency})`;

      const ogDesc = isEs
        ? `Descarga directa del dossier maestro en PDF (21 págs.): Péptidos 10R, 25 plumas multidosis 3 mL + 6 bundles terapéuticos y pellets hormonales EU GMP. Pureza ≥99% RP-HPLC · COA por lote (${includePricing ? `Tarifa ${currency}` : 'Edición Científica'}).`
        : `Direct 21-page master PDF dossier: 10R lyophilized peptides, 25 multi-dose 3 mL pens + 6 therapeutic bundles, and EU GMP hormone pellets. ≥99% RP-HPLC purity · Batch COA (${includePricing ? `${currency} EXW Schedule` : 'Scientific Edition'}).`;

      const html = `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlAttr(ogTitle)}</title>
  <meta name="description" content="${escapeHtmlAttr(ogDesc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="Atlas Health Services" />
  <meta property="og:locale" content="${isEs ? 'es_ES' : 'en_US'}" />
  <meta property="og:url" content="${escapeHtmlAttr(selfUrl)}" />
  <meta property="og:title" content="${escapeHtmlAttr(ogTitle)}" />
  <meta property="og:description" content="${escapeHtmlAttr(ogDesc)}" />
  <meta property="og:image" content="${escapeHtmlAttr(ogImageUrl)}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtmlAttr(ogTitle)}" />
  <meta name="twitter:description" content="${escapeHtmlAttr(ogDesc)}" />
  <meta name="twitter:image" content="${escapeHtmlAttr(ogImageUrl)}" />
</head>
<body>
  <p>${escapeHtmlAttr(ogTitle)}</p>
</body>
</html>`;

      return new NextResponse(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        },
      });
    }

    const { peptides, pens, pellets } = await loadCompendiumDatasets({ currency, isEs });

    const blob = await buildAtlasClinicalCompendiumPdfBlob({
      peptides,
      pens,
      pellets,
      includePeptides,
      includePens,
      includePellets,
      includePricing,
      recipientName,
      currency,
      isEs,
    });

    const pdfBuffer = Buffer.from(await blob.arrayBuffer());
    const cleanRecSlug = recipientName
      ? `_${recipientName.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 24)}`
      : '';
    const filename = isEs
      ? `Atlas_Health_Compendio_Clinico_3en1${cleanRecSlug}_${includePricing ? currency : 'SCI'}.pdf`
      : `Atlas_Health_Master_Clinical_Compendium${cleanRecSlug}_${includePricing ? currency : 'SCI'}.pdf`;

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${isDownload ? 'attachment' : 'inline'}; filename="${filename}"`,
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    console.error('[pricing/compendium/pdf] Error:', err);
    return NextResponse.json(
      { ok: false, error: 'Failed to generate compendium PDF' },
      { status: 500 }
    );
  }
}
