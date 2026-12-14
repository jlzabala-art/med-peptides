import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import { AtlasClinicalBriefDocument } from '@/pdf/AtlasPdfKit';

export const runtime = 'nodejs';

export async function POST(req) {
  try {
    const payload = await req.json();
    const {
      title = 'Clinical Brief',
      category = 'Clinical Research',
      publishDate = '',
      excerpt = '',
      takeaways = [],
      body = [],
      documentCode = '',
      filename = 'atlas-clinical-brief.pdf',
    } = payload || {};

    const docEl = React.createElement(AtlasClinicalBriefDocument, {
      title: String(title),
      category: String(category),
      publishDate: String(publishDate),
      excerpt: String(excerpt),
      takeaways: Array.isArray(takeaways) ? takeaways : [],
      body: Array.isArray(body) ? body : [],
      documentCode: String(documentCode),
    });

    const pdfBuffer = await renderToBuffer(docEl);
    const safeFilename = String(filename).replace(/[^a-zA-Z0-9._-]/g, '_') || 'atlas-clinical-brief.pdf';

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeFilename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[/api/pdf/clinical-brief] Error generating PDF:', err);
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Failed to generate clinical brief PDF' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
