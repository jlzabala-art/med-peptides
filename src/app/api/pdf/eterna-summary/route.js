import React from 'react';
import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { renderReactPdfBuffer } from '@/pdf/index.js';
import { AtlasEternaSummaryDocument } from '@/pdf/AtlasEternaSummaryDocument';

export const runtime = 'nodejs';

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const lang = searchParams.get('lang') === 'es' ? 'es' : 'en';
    const targetUrl = 'https://www.atlashealth-services.com/eterna';

    const qrDataUrl = await QRCode.toDataURL(targetUrl, {
      margin: 1,
      width: 220,
      color: { dark: '#003666', light: '#ffffff' },
    }).catch(() => null);

    const buffer = await renderReactPdfBuffer(
      <AtlasEternaSummaryDocument lang={lang} qrDataUrl={qrDataUrl} />
    );

    const filename = lang === 'es' ? 'ETERNA_Resumen_1_Pagina.pdf' : 'ETERNA_1Page_Summary.pdf';
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="${filename}"`,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err) {
    console.error('[api/pdf/eterna-summary] Error generating PDF:', err);
    return NextResponse.json({ error: 'Failed to generate ETERNA summary PDF' }, { status: 500 });
  }
}
