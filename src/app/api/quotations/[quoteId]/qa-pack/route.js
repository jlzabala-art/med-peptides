import React from 'react';
import { NextResponse } from 'next/server';
import JSZip from 'jszip';
import { renderReactPdfBuffer } from '@/pdf/index.js';
import { AtlasCoaQaIndexDocument } from '@/pdf/AtlasCoaQaIndexDocument';
import { SAMPLE_QUOTE_RECORD } from '@/lib/quotations/sampleQuoteRecord';
import { resolveQuoteRecordServer } from '@/repositories/quotationRepository.server';
import { listCoaRecordsServer } from '@/repositories/coaRepository.server';
import { getMagentaRecordById } from '@/app/b2b/quotes/magenta/magentaQuotesData';
import { ALLOWED_COA_HOSTS, getQuoteCoaCoverage } from '@/lib/quotations/resolveQuoteCoaUrl';

export const runtime = 'nodejs';

function safeSlug(str) {
  return String(str || 'item')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'item';
}

function isAllowedCoaUrl(urlStr) {
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'https:' && ALLOWED_COA_HOSTS.includes(parsed.hostname);
  } catch {
    return false;
  }
}

async function resolveQuoteRecord(quoteId) {
  return resolveQuoteRecordServer(quoteId, {
    fallbackRecord: getMagentaRecordById(quoteId),
    sampleRecord: SAMPLE_QUOTE_RECORD,
  });
}

export async function GET(req, context) {
  try {
    const params = await context?.params;
    const quoteId = decodeURIComponent(String(params?.quoteId || '')).trim();
    if (!quoteId) {
      return NextResponse.json({ error: 'Missing quoteId' }, { status: 400 });
    }

    const [record, coaRecords] = await Promise.all([
      resolveQuoteRecord(quoteId),
      listCoaRecordsServer().catch(() => []),
    ]);
    if (!record) {
      return NextResponse.json({ error: 'Quotation not found' }, { status: 404 });
    }
    const enrichedItems = (Array.isArray(record.items) ? record.items : []).map((it) => {
      if (it?.coaUrl && it?.coaBatch) return it;
      const hay = `${it?.apiName || ''} ${it?.name || ''} ${it?.casNumber || ''}`.toLowerCase();
      const match = coaRecords.find((c) => Array.isArray(c.terms) && c.terms.some((t) => hay.includes(t)));
      if (!match) return it;
      return {
        ...it,
        coaUrl: it.coaUrl || match.url,
        coaBatch: it.coaBatch || match.batchNumber,
        coaMfgDate: it.coaMfgDate || match.mfgDate,
        coaAnalysisDate: it.coaAnalysisDate || match.analysisDate,
        coaRetestDate: it.coaRetestDate || match.retestDate,
        coaPurityPct: it.coaPurityPct ?? match.purityPct,
        coaSequence: it.coaSequence || match.sequence,
        coaStatus: it.coaStatus || match.qaStatus,
        coaQaNote: it.coaQaNote || match.qaNote,
      };
    });
    const hydratedRecord = { ...record, items: enrichedItems };

    const url = new URL(req.url);
    const format = url.searchParams.get('format') || 'zip';
    const indexPdfBuffer = await renderReactPdfBuffer(
      <AtlasCoaQaIndexDocument record={hydratedRecord} />
    );

    if (format === 'index' || format === 'pdf') {
      return new NextResponse(indexPdfBuffer, {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `inline; filename="QA_Index_${safeSlug(record.recordId)}.pdf"`,
          'Cache-Control': 'private, max-age=300',
        },
      });
    }

    const zip = new JSZip();
    zip.file(`00_QA_Index_${safeSlug(record.recordId)}.pdf`, indexPdfBuffer);

    const coverage = getQuoteCoaCoverage(record.items);
    const fetchedResults = await Promise.allSettled(
      coverage.itemsWithCoa.map(async (entry, idx) => {
        if (!isAllowedCoaUrl(entry.coaUrl)) {
          return null;
        }
        const res = await fetch(entry.coaUrl, {
          signal: AbortSignal.timeout(12_000),
        });
        if (!res.ok) return null;
        const arrBuf = await res.arrayBuffer();
        const num = String(idx + 1).padStart(2, '0');
        const name = safeSlug(entry.item?.apiName || entry.item?.name || `API_${num}`);
        return { filename: `${num}_${name}_CoA.pdf`, data: arrBuf };
      })
    );

    for (const r of fetchedResults) {
      if (r.status === 'fulfilled' && r.value) {
        zip.file(r.value.filename, r.value.data);
      }
    }

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
    return new NextResponse(zipBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${safeSlug(record.recordId)}-QA-Pack.zip"`,
        'Cache-Control': 'private, max-age=300',
      },
    });
  } catch (err) {
    console.error('[qa-pack] error:', err);
    return NextResponse.json({ error: 'Could not generate QA Pack' }, { status: 500 });
  }
}
