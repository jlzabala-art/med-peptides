import React from 'react';
import { Text, View, StyleSheet } from '@react-pdf/renderer';
import {
  AtlasPdfDocument,
  AtlasPdfHeader,
  AtlasPdfSection,
  AtlasPdfTable,
  AtlasPdfCallout,
} from './AtlasPdfKit.jsx';
import { getQuoteCoaCoverage } from '../lib/quotations/resolveQuoteCoaUrl.js';

const styles = StyleSheet.create({
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  statBox: {
    flex: 1,
    border: '1pt solid #dadce0',
    borderRadius: 4,
    padding: 8,
    backgroundColor: '#f8fafc',
  },
  statLabel: {
    fontSize: 6.5,
    fontWeight: 'bold',
    color: '#64748b',
    textTransform: 'uppercase',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#003666',
  },
  disclaimer: {
    marginTop: 12,
    padding: 8,
    borderRadius: 4,
    backgroundColor: '#f1f5f9',
    border: '1pt solid #cbd5e1',
  },
  disclaimerText: {
    fontSize: 7.2,
    color: '#475569',
    lineHeight: 1.35,
  },
});

/**
 * QA Documentation Index & Review Summary (Atlas / Supplier Package Cover).
 * Explicitly separate from third-party manufacturer CoAs — original lab PDFs
 * are bundled unaltered alongside this index.
 */
export function AtlasCoaQaIndexDocument({ record, generatedDate }) {
  const items = Array.isArray(record?.items) ? record.items : [];
  const coverage = getQuoteCoaCoverage(items);
  const dateLabel = generatedDate || new Date().toISOString().slice(0, 10);

  const rows = items.map((it, idx) => {
    const entry = coverage.itemsWithCoa.find((e) => e.item === it);
    const meta = entry?.meta || null;
    return {
      idx: String(it.itemNumber || idx + 1),
      product: `${it.apiName || 'API'}\nCAS: ${it.casNumber || 'On CoA'}`,
      batch: meta?.batchNumber || 'Pending',
      dates: meta
        ? `Mfg: ${meta.mfgDate || '—'}\nAnl: ${meta.analysisDate || '—'}\nRetest: ${meta.retestDate || '—'}`
        : '—',
      purity: meta?.purityPct ? `${meta.purityPct}% HPLC` : '—',
      status: meta ? meta.shortStatus : 'Pending',
    };
  });

  const findingBullets = coverage.flaggedItems.map(
    (f) => `${f.name} (Batch ${f.batchNumber}) — ${f.shortStatus}: ${f.note}`
  );

  return (
    <AtlasPdfDocument
      title={`QA Documentation Index ${record?.recordId || ''}`}
      subject={`Certificate of Analysis QA Index — ${record?.recordId || ''}`}
      author="Atlas Health Services · Quality Assurance"
    >
      <AtlasPdfHeader
        eyebrow="QUALITY ASSURANCE DOCUMENTATION INDEX"
        title={`QA Pack · ${record?.recordId || ''}`}
        subtitle={`Prepared ${dateLabel} · Supplier: ${record?.supplierName || 'Lotusland Limited'} · Unaltered Manufacturer CoAs Included`}
      />

      <View style={styles.summaryRow}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>CoA Coverage</Text>
          <Text style={styles.statValue}>{`${coverage.available}/${coverage.total} (${coverage.percent}%)`}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Verified Lots</Text>
          <Text style={[styles.statValue, { color: '#166534' }]}>{String(coverage.verifiedCount)}</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>Pending Re-issue / Confirm</Text>
          <Text style={[styles.statValue, { color: coverage.pendingCount > 0 ? '#b45309' : '#003666' }]}>
            {String(coverage.pendingCount + coverage.expiringCount + coverage.expiredCount)}
          </Text>
        </View>
      </View>

      <AtlasPdfSection title={`Batch CoA Verification Matrix (${items.length} Line Items)`}>
        <AtlasPdfTable
          columns={[
            { key: 'idx', label: '#', flex: 0.45 },
            { key: 'product', label: 'API & CAS', flex: 2.3 },
            { key: 'batch', label: 'Batch No.', flex: 1.5 },
            { key: 'dates', label: 'Mfg / Analysis / Re-test', flex: 2.0 },
            { key: 'purity', label: 'Purity', flex: 1.1 },
            { key: 'status', label: 'QA Status', flex: 1.2 },
          ]}
          rows={rows}
        />
      </AtlasPdfSection>

      {findingBullets.length > 0 ? (
        <AtlasPdfCallout
          title="Open QA Findings & Manufacturer Re-issue Requests"
          items={findingBullets}
        />
      ) : (
        <AtlasPdfCallout
          title="QA Verification Result"
          items={['All linked Certificates of Analysis passed automated date, sequence, and HPLC purity checks.']}
        />
      )}

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          Integrity Notice: This QA Documentation Index is an internal/commercial cover sheet generated to track batch CoA
          availability and typographical review items. Original manufacturer Certificates of Analysis are enclosed strictly
          unaltered. Final lot release remains subject to the issuing laboratory&apos;s QMS-approved CoA documentation.
        </Text>
      </View>
    </AtlasPdfDocument>
  );
}

export default AtlasCoaQaIndexDocument;
