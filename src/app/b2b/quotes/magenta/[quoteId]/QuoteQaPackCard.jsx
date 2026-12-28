'use client';

import React from 'react';
import { Download, FileText } from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';
import { getQuoteCoaCoverage } from '@/lib/quotations/resolveQuoteCoaUrl';

/**
 * Reusable Quality & Compliance Documentation (QA Pack) card for B2B quotations.
 * Displays batch CoA coverage, links to the generated QA Index PDF and full ZIP
 * bundle (unaltered manufacturer CoAs), and lists any open QA re-issue items.
 */
export default function QuoteQaPackCard({ recordId, items = [], coaRecords = null }) {
  const coaCov = getQuoteCoaCoverage(items, { coaRecords });
  if (coaCov.available === 0) return null;

  const pendingTotal = coaCov.pendingCount + coaCov.expiringCount + coaCov.expiredCount;

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        border: '1px solid #dadce0',
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.82rem',
              fontWeight: 800,
              color: '#003666',
              textTransform: 'uppercase',
              letterSpacing: '0.03em',
            }}
          >
            Quality &amp; Compliance Documentation (QA Pack)
          </span>
          <StatusBadge
            status={coaCov.allVerified ? 'approved' : 'pending'}
            label={`${coaCov.available}/${coaCov.total} CoAs · ${coaCov.verifiedCount} Verified${
              pendingTotal > 0 ? ` · ${pendingTotal} Pending QA` : ''
            }`}
          />
        </div>
        <div className="no-print" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <a
            href={`/api/quotations/${encodeURIComponent(recordId)}/qa-pack?format=index`}
            target="_blank"
            rel="noopener noreferrer"
            className="gcp-btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '36px',
              padding: '0 10px',
              fontSize: '0.78rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <FileText size={14} />
            <span>QA Index (PDF)</span>
          </a>
          <a
            href={`/api/quotations/${encodeURIComponent(recordId)}/qa-pack`}
            download
            className="gcp-btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '36px',
              padding: '0 10px',
              fontSize: '0.78rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <Download size={14} />
            <span>Download All CoAs (ZIP)</span>
          </a>
        </div>
      </div>

      {coaCov.flaggedItems.length > 0 && (
        <div
          style={{
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '6px',
            padding: '10px 12px',
            fontSize: '0.76rem',
            color: '#92400e',
          }}
        >
          <div style={{ fontWeight: 700, marginBottom: '4px' }}>
            Open Manufacturer Confirmation / Re-issue Items
          </div>
          <ul style={{ margin: 0, paddingLeft: '16px', display: 'flex', flexDirection: 'column', gap: '3px' }}>
            {coaCov.flaggedItems.map((f) => (
              <li key={`${f.name}-${f.batchNumber}`}>
                <strong>{f.name}</strong> (Batch <code>{f.batchNumber}</code>): {f.note}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
