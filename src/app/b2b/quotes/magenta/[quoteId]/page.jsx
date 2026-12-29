import React from 'react';
import MagentaQuoteDetailClient from './MagentaQuoteDetailClient';
import { getMagentaRecordById } from '../magentaQuotesData';
import { resolveQuoteRecordServer } from '@/repositories/quotationRepository.server';
import { listCoaRecordsServer } from '@/repositories/coaRepository.server';
import { buildAtlasSocialMetadata } from '@/lib/social/socialMetadataBuilder';

export const revalidate = 300;

async function resolveMagentaRecord(quoteId) {
  return resolveQuoteRecordServer(quoteId, { fallbackRecord: getMagentaRecordById(quoteId) });
}

export async function generateMetadata({ params }) {
  const { quoteId } = await params;
  const record = await resolveMagentaRecord(quoteId);
  if (!record) {
    return buildAtlasSocialMetadata({
      title: 'Quotation Not Found',
      description: 'No commercial quotation matches this reference.',
      canonicalPath: `/b2b/quotes/magenta/${encodeURIComponent(quoteId || '')}`,
      type: 'website',
      imageUrl: 'https://www.atlashealth-services.com/images/b2b-quote-preview.jpg',
      indexable: false,
      follow: false,
      alternateLanguages: false,
    });
  }
  const itemCount = Array.isArray(record.items) ? record.items.length : 0;
  return buildAtlasSocialMetadata({
    title: `${record.recordId} — ${record.supplierName} Quotation`,
    description: `Official ${itemCount}-item bulk peptide API quotation (${record.totalQuantityGrams || 0} g) from ${record.supplierName} with batch CoAs, QA index & 1-click approval.`,
    canonicalPath: `/b2b/quotes/magenta/${encodeURIComponent(record.recordId)}`,
    type: 'website',
    imageUrl: 'https://www.atlashealth-services.com/images/b2b-quote-preview.jpg',
    imageAlt: `${record.recordId} Commercial Quotation — ${record.supplierName}`,
    indexable: false,
    follow: false,
    alternateLanguages: false,
  });
}

export default async function MagentaQuoteDetailPage({ params }) {
  const { quoteId } = await params;
  const [record, coaRecords] = await Promise.all([
    resolveMagentaRecord(quoteId),
    listCoaRecordsServer().catch(() => []),
  ]);
  return <MagentaQuoteDetailClient record={record} requestedId={quoteId} coaRecords={coaRecords} />;
}
