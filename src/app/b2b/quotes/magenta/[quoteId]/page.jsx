import React from 'react';
import MagentaQuoteDetailClient from './MagentaQuoteDetailClient';
import { getMagentaRecordById } from '../magentaQuotesData';
import { getPublishedClientQuotationByIdServer } from '@/repositories/quotationRepository.server';

export const dynamic = 'force-dynamic';

async function resolveMagentaRecord(quoteId) {
  const fsQuote = await getPublishedClientQuotationByIdServer(quoteId);
  const fallback = getMagentaRecordById(quoteId);
  if (!fsQuote) return fallback;
  if (fallback) {
    return { ...fallback, status: fsQuote.status || fallback.status, grandTotalUSD: fsQuote.grandTotalUSD ?? fallback.grandTotalUSD };
  }
  return {
    recordId: fsQuote.quotationNumber || fsQuote.id,
    recordType: 'active_quote',
    typeLabel: 'Active Quote',
    status: fsQuote.status || 'published',
    date: String(fsQuote.publishedAt || fsQuote.updatedAt || '').slice(0, 10),
    supplierName: fsQuote.supplierName || 'Lotusland Limited',
    totalQuantityGrams: Number(fsQuote.totalQuantityGrams || 0),
    grandTotalUSD: Number(fsQuote.grandTotalUSD || 0),
    client: {
      companyName: 'Magenta Pharma Medicine Trading LLC',
      contactName: 'Lynn Iglesia',
      contactEmail: 'liglesia@magenta-investments.com',
      paymentTerms: '100% upon PO issuance (payment against Purchase Order)',
    },
    items: Array.isArray(fsQuote.items) ? fsQuote.items : [],
  };
}

export async function generateMetadata({ params }) {
  const { quoteId } = await params;
  const record = await resolveMagentaRecord(quoteId);
  if (!record) {
    return { title: 'Quotation Not Found • Magenta | Atlas Health' };
  }
  return {
    title: `${record.recordId} • Lotusland Limited Quote for Magenta | Atlas Health`,
    description: `Official ${record.typeLabel.toLowerCase()} from ${record.supplierName} for ${record.client.companyName} (${record.date}).`,
  };
}

export default async function MagentaQuoteDetailPage({ params }) {
  const { quoteId } = await params;
  const record = await resolveMagentaRecord(quoteId);
  return <MagentaQuoteDetailClient record={record} requestedId={quoteId} />;
}
