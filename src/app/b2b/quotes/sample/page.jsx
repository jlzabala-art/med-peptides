import React from 'react';
import MagentaQuoteDetailClient from '@/app/b2b/quotes/magenta/[quoteId]/MagentaQuoteDetailClient';
import { SAMPLE_QUOTE_RECORD } from '@/lib/quotations/sampleQuoteRecord';

export const revalidate = 300;

export const metadata = {
  title: 'Sample Commercial Proposal • Bulk Peptide APIs | Atlas Health',
  description:
    'Anonymized preview showing how Atlas Health presents bulk API commercial proposals, batch CoA verification badges, and QA Pack documentation.',
};

export default function SampleQuoteProposalPage() {
  return (
    <MagentaQuoteDetailClient
      record={SAMPLE_QUOTE_RECORD}
      requestedId={SAMPLE_QUOTE_RECORD.recordId}
    />
  );
}
