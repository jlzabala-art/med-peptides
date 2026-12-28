import React from 'react';
import MagentaQuoteDetailClient from './MagentaQuoteDetailClient';
import { getMagentaRecordById } from '../magentaQuotesData';
import { getPublishedClientQuotationByIdServer } from '@/repositories/quotationRepository.server';
import { buildAtlasSocialMetadata } from '@/lib/social/socialMetadataBuilder';

export const revalidate = 300;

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
    return buildAtlasSocialMetadata({
      title: 'Quotation Not Found',
      description: 'No commercial quotation matches this reference.',
      canonicalPath: `/b2b/quotes/magenta/${encodeURIComponent(quoteId || '')}`,
      type: 'website',
      imageTopic: 'peptides',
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
    imageTopic: 'peptides',
    imageAlt: `${record.recordId} Commercial Quotation — ${record.supplierName}`,
    indexable: false,
    follow: false,
    alternateLanguages: false,
  });
}

export default async function MagentaQuoteDetailPage({ params }) {
  const { quoteId } = await params;
  const record = await resolveMagentaRecord(quoteId);
  return <MagentaQuoteDetailClient record={record} requestedId={quoteId} />;
}
