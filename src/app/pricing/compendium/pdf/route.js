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

    const activeVols = [
      includePeptides ? 'peptides' : null,
      includePens ? 'pens' : null,
      includePellets ? 'pellets' : null,
    ].filter(Boolean);
    const isSingleVol = activeVols.length === 1;
    const volTitleEs = { peptides: 'Péptidos 10R (Vol. I)', pens: 'Plumas 3 mL (Vol. II)', pellets: 'Pellets Hormonales EU GMP (Vol. III)' };
    const volTitleEn = { peptides: '10R Peptides (Vol. I)', pens: '3 mL Pens (Vol. II)', pellets: 'EU GMP Hormone Pellets (Vol. III)' };
    const volSlugMap = { peptides: 'Vol1_Peptides', pens: 'Vol2_Pens', pellets: 'Vol3_Pellets' };

    const userAgent = request.headers.get('user-agent') || '';
    const isSocialCrawler =
      searchParams.get('preview') === '1' ||
      (/whatsapp|facebookexternalhit|facebot|telegrambot|twitterbot|linkedinbot|slackbot|discordbot|applebot/i.test(userAgent) &&
        searchParams.get('raw') !== '1');

    if (isSocialCrawler) {
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://www.atlashealth-services.com';
      const selfUrl = `${baseUrl}/pricing/compendium/pdf?lang=${lang}&currency=${currency}&pricing=${includePricing ? '1' : '0'}${volumesParam ? `&volumes=${encodeURIComponent(volumesParam)}` : ''}${recipientName ? `&to=${encodeURIComponent(recipientName)}` : ''}`;
      const ogImageUrl = `${baseUrl}/api/og?topic=compendium&lang=${lang}&cur=${currency}${recipientName ? `&to=${encodeURIComponent(recipientName)}` : ''}`;

      const scopeEs = activeVols.map((v) => volTitleEs[v]).join(' + ');
      const scopeEn = activeVols.map((v) => volTitleEn[v]).join(' + ');

      const ogTitle = isEs
        ? recipientName
          ? `${isSingleVol ? scopeEs : `Compendio Clínico Atlas`} (PDF) para ${recipientName}${includePricing ? ` · Tarifas EXW (${currency})` : ''}`
          : isSingleVol
            ? `Formulario Clínico Atlas 2026 (PDF) · ${scopeEs}${includePricing ? ` (${currency})` : ''}`
            : `Vademécum Clínico Atlas 2026 (PDF) · ${scopeEs}${includePricing ? ` (${currency})` : ''}`
        : recipientName
          ? `${isSingleVol ? scopeEn : 'Atlas Clinical Compendium'} (PDF) for ${recipientName}${includePricing ? ` · EXW Fees (${currency})` : ''}`
          : isSingleVol
            ? `Atlas Clinical Formulary 2026 (PDF) · ${scopeEn}${includePricing ? ` (${currency})` : ''}`
            : `Atlas Clinical Compendium 2026 (PDF) · ${scopeEn}${includePricing ? ` (${currency})` : ''}`;

      const ogDesc = isEs
        ? `Descarga directa del dossier clínico en PDF: ${scopeEs}. Pureza ≥99% RP-HPLC · Esterilidad SAL 10^-6 · COA por lote (${includePricing ? `Tarifa ${currency}` : 'Edición Científica'}).`
        : `Direct PDF clinical dossier download: ${scopeEn}. ≥99% RP-HPLC purity · Sterility SAL 10^-6 · Batch COA (${includePricing ? `${currency} EXW Schedule` : 'Scientific Edition'}).`;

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
    const scopeTag = activeVols.length === 3
      ? (isEs ? 'Compendio_Clinico_3en1' : 'Master_Clinical_Compendium')
      : activeVols.map((v) => volSlugMap[v]).join('_');
    const filename = `Atlas_Health_${scopeTag}${cleanRecSlug}_${includePricing ? currency : 'SCI'}.pdf`;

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
