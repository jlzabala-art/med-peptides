import React from 'react';
import { getCoaBadgeMeta, getQuoteCoaCoverage } from '../lib/quotations/resolveQuoteCoaUrl.js';
import { Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  AtlasPdfDocument,
  AtlasPdfHeader,
  AtlasPdfSection,
  AtlasPdfTable,
  AtlasPdfCallout,
} from './AtlasPdfKit.jsx';

const styles = StyleSheet.create({
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  metaCard: {
    flex: 1,
    border: '1pt solid #dadce0',
    borderRadius: 4,
    padding: 10,
    backgroundColor: '#f8fafc',
  },
  metaLabel: {
    fontSize: 7,
    fontWeight: 'bold',
    color: '#003666',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  metaPrimary: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#0f172a',
    marginBottom: 2,
  },
  metaSub: {
    fontSize: 8,
    color: '#475569',
    lineHeight: 1.35,
  },
  totalRow: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#eff6ff',
    border: '1pt solid #bfdbfe',
    borderRadius: 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#003666',
    textTransform: 'uppercase',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#003666',
  },
});

const fmt = (n) =>
  `$${Number(n || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

/**
 * Commercial Proposal PDF — STRICTLY client-facing economic proposal only.
 * Zero internal costs, zero supplier discounts, zero commissions.
 */
export function AtlasCommercialQuoteDocument({ record, coaRecords = null }) {
  const items = Array.isArray(record?.items) ? record.items : [];
  const rows = items.map((it, idx) => {
    const coa = getCoaBadgeMeta(it, { coaRecords });
    return {
      idx: String(it.itemNumber || idx + 1),
      product: `${it.apiName || 'API'}\nCAS: ${it.casNumber || 'Available on CoA'}${coa ? `\nCoA (${coa.shortStatus}): ${coa.url}` : ''}`,
      qty: `${Number(it.quantityGrams || 0)} g`,
      unitPrice: fmt(it.unitPriceUSD),
      lineTotal: fmt(it.lineTotalUSD),
    };
  });

  const coaCoverage = getQuoteCoaCoverage(items, { coaRecords });
  const qaPendingTotal = coaCoverage.pendingCount + coaCoverage.expiringCount + coaCoverage.expiredCount;
  const terms = [
    `Supplier: ${record?.supplierName || 'Lotusland Limited'}`,
    `Incoterm: ${record?.commercialTerms?.incoterm || 'EXW (Ex-Works)'}`,
    `Payment Terms: ${record?.commercialTerms?.paymentTerms || record?.client?.paymentTerms || '100% upon PO issuance (payment against Purchase Order)'}`,
    `Validity: ${record?.validUntil || 'Subject to stock confirmation'}`,
    coaCoverage.available > 0
      ? `Quality Pack: ${coaCoverage.available}/${coaCoverage.total} batch CoAs linked (${coaCoverage.verifiedCount} verified${qaPendingTotal > 0 ? `, ${qaPendingTotal} pending manufacturer confirmation/re-issue` : ''}).`
      : 'Quality: Supplied with batch Certificate of Analysis (HPLC & MS identity).',
  ];

  return (
    <AtlasPdfDocument
      title={`Commercial Proposal ${record?.recordId || ''}`}
      subject={`Official Quotation ${record?.recordId || ''}`}
      author={record?.supplierName || 'Lotusland Limited'}
    >
      <AtlasPdfHeader
        kicker="OFFICIAL COMMERCIAL PROPOSAL"
        title={`${record?.supplierName || 'Lotusland Limited'} · ${record?.recordId || ''}`}
        subtitle={`Prepared for ${record?.client?.companyName || 'Client'} · Date: ${record?.date || ''}`}
      />

      <View style={styles.metaGrid}>
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Supplier</Text>
          <Text style={styles.metaPrimary}>{record?.supplierName || 'Lotusland Limited'}</Text>
          <Text style={styles.metaSub}>Bulk API Supply · Currency: USD</Text>
          <Text style={styles.metaSub}>Ref: {record?.recordId || ''}</Text>
        </View>
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Billed To (Client)</Text>
          <Text style={styles.metaPrimary}>
            {record?.client?.companyName || 'Magenta Pharma Medicine Trading LLC'}
          </Text>
          {record?.client?.contactName ? (
            <Text style={styles.metaSub}>Attn: {record.client.contactName}</Text>
          ) : null}
          {record?.client?.trn ? (
            <Text style={styles.metaSub}>TRN: {record.client.trn}</Text>
          ) : null}
        </View>
      </View>

      <AtlasPdfSection title={`Economic Proposal (${items.length} Line Items · ${record?.totalQuantityGrams || 0} g)`}>
        <AtlasPdfTable
          columns={[
            { key: 'idx', label: '#', flex: 0.5 },
            { key: 'product', label: 'Product & CAS', flex: 3.4 },
            { key: 'qty', label: 'Qty (g)', flex: 0.9 },
            { key: 'unitPrice', label: 'Unit Price (USD/g)', flex: 1.3 },
            { key: 'lineTotal', label: 'Line Total (USD)', flex: 1.4 },
          ]}
          rows={rows}
        />

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Grand Total (USD)</Text>
          <Text style={styles.totalValue}>{fmt(record?.grandTotalUSD)} USD</Text>
        </View>
      </AtlasPdfSection>

      <AtlasPdfCallout title="Commercial Terms & Validity" items={terms} />
    </AtlasPdfDocument>
  );
}

export default AtlasCommercialQuoteDocument;
