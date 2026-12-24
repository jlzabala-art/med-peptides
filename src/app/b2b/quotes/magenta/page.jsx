import React from 'react';
import { redirect } from 'next/navigation';
import MagentaQuotationClient from './MagentaQuotationClient';
import { getMagentaRecordById } from './magentaQuotesData';

export const metadata = {
  title: 'Lotusland Limited Quotations & Price History • Magenta | Atlas Health',
  description:
    'Summary ledger of Lotusland Limited quotations and historical bulk API purchases for Magenta Pharma Medicine Trading LLC.',
};

export default async function MagentaQuotesOverviewPage({ searchParams }) {
  const params = await searchParams;
  const legacyQuoteId = typeof params?.quote === 'string' ? params.quote.trim() : '';
  if (legacyQuoteId && getMagentaRecordById(legacyQuoteId)) {
    redirect(`/b2b/quotes/magenta/${encodeURIComponent(legacyQuoteId)}`);
  }
  return <MagentaQuotationClient />;
}
