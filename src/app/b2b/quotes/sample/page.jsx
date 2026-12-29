import React from 'react';
import MagentaQuoteDetailClient from '@/app/b2b/quotes/magenta/[quoteId]/MagentaQuoteDetailClient';
import { SAMPLE_QUOTE_RECORD } from '@/lib/quotations/sampleQuoteRecord';
import { listCoaRecordsServer } from '@/repositories/coaRepository.server';
import { buildAtlasSocialMetadata } from '@/lib/social/socialMetadataBuilder';

export const revalidate = 300;

export const metadata = buildAtlasSocialMetadata({
  title: 'Sample Bulk API Commercial Proposal',
  description:
    'Interactive B2B proposal preview featuring verified batch CoA status badges, QA Pack (PDF & ZIP), and 1-click approval workflow.',
  canonicalPath: '/b2b/quotes/sample',
  type: 'website',
  imageUrl: 'https://www.atlashealth-services.com/images/b2b-quote-preview.jpg',
  imageAlt: 'Atlas Health Sample Bulk API Commercial Proposal',
  indexable: false,
  follow: false,
  alternateLanguages: false,
});

export default async function SampleQuoteProposalPage() {
  const coaRecords = await listCoaRecordsServer().catch(() => []);
  return (
    <MagentaQuoteDetailClient
      record={SAMPLE_QUOTE_RECORD}
      requestedId={SAMPLE_QUOTE_RECORD.recordId}
      coaRecords={coaRecords}
    />
  );
}
