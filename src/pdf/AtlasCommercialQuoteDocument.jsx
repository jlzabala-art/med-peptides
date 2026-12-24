import React from 'react';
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
export function AtlasCommercialQuoteDocument({ record }) {
  const items = Array.isArray(record?.items) ? record.items : [];
  const rows = items.map((it, idx) => [
    String(it.itemNumber || idx + 1),
    `${it.apiName || 'API'}\nCAS: ${it.casNumber || 'Available on CoA'}`,
    `${Number(it.quantityGrams || 0)} g`,
    fmt(it.unitPriceUSD),
    fmt(it.lineTotalUSD),
  ]);

  const terms = [
    `Supplier: ${record?.supplierName || 'Lotusland Limited'}`,
    `Incoterm / Delivery: ${record?.commercialTerms?.incoterm || 'CIP Dubai / Express Cold-Chain Air Courier'}`,
    `Payment Terms: ${record?.client?.paymentTerms || '50% Allocation Deposit / 50% Prior to Dispatch'}`,
    `Validity: ${record?.validUntil || 'Subject to stock confirmation'}`,
    'Quality: Supplied with batch Certificate of Analysis (HPLC & MS identity).',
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
            { label: '#', width: '7%', align: 'center' },
            { label: 'Product & CAS', width: '43%', align: 'left' },
            { label: 'Qty (g)', width: '13%', align: 'right' },
            { label: 'Unit Price (USD/g)', width: '18%', align: 'right' },
            { label: 'Line Total (USD)', width: '19%', align: 'right' },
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
