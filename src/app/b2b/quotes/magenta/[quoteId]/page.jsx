import React from 'react';
import MagentaQuoteDetailClient from './MagentaQuoteDetailClient';
import { getMagentaRecordById } from '../magentaQuotesData';

export async function generateMetadata({ params }) {
  const { quoteId } = await params;
  const record = getMagentaRecordById(quoteId);
  if (!record) {
    return {
      title: 'Quotation Not Found • Magenta | Atlas Health',
    };
  }
  return {
    title: `${record.recordId} • Lotusland Limited Quote for Magenta | Atlas Health`,
    description: `Official ${record.typeLabel.toLowerCase()} from ${record.supplierName} for ${record.client.companyName} (${record.date}).`,
  };
}

export default async function MagentaQuoteDetailPage({ params }) {
  const { quoteId } = await params;
  const record = getMagentaRecordById(quoteId);
  return <MagentaQuoteDetailClient record={record} requestedId={quoteId} />;
}
