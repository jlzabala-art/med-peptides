'use client';

import React from 'react';
import { getCoaBadgeMeta } from '@/lib/quotations/resolveQuoteCoaUrl';
import { fmtUsd } from '../magentaQuotesData';

/**
 * Compact executive mobile card for Magenta quotation line items (~96px tall vs ~220px default).
 * Eliminates empty grid holes and wasted index header strips on narrow mobile screens.
 */
export default function QuoteLineMobileCard({ row, coaRecords = null }) {
  if (!row) return null;

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '5px',
        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
      }}
    >
      {/* Row 1: # + Name on left, Line Total on right */}
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', minWidth: 0 }}>
          <span style={{ fontFamily: 'monospace', fontSize: '0.74rem', fontWeight: 700, color: '#64748b', flexShrink: 0 }}>
            #{row.itemNumber}
          </span>
          <span style={{ fontWeight: 800, fontSize: '0.92rem', color: '#003666', lineHeight: 1.25 }}>
            {row.apiName}
          </span>
        </div>
        <span style={{ fontWeight: 850, fontSize: '0.94rem', color: '#003666', whiteSpace: 'nowrap', flexShrink: 0 }}>
          {fmtUsd(row.lineTotalUSD)}
        </span>
      </div>

      {/* Row 2: CAS + Grade + compact category pill */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.70rem', color: '#64748b', lineHeight: 1.25 }}>
            CAS: {row.casNumber || 'Available on CoA'} · {row.grade || 'Bulk API'}
          </span>
          <span
            style={{
              color: '#166534',
              fontWeight: 700,
              border: '1px solid #bbf7d0',
              backgroundColor: '#f0fdf4',
              borderRadius: '4px',
              padding: '1px 6px',
              fontSize: '0.66rem',
              whiteSpace: 'nowrap',
            }}
          >
            In Stock
          </span>
          {(() => {
            const coa = getCoaBadgeMeta(row, { coaRecords });
            if (!coa) return null;
            return (
              <a
                href={coa.url}
                target="_blank"
                rel="noopener noreferrer"
                title={coa.qaNote || `Batch ${coa.batchNumber || '—'} · Retest ${coa.retestDate || '—'}`}
                style={{
                  color: coa.tone.color,
                  fontWeight: 700,
                  textDecoration: 'none',
                  border: `1px solid ${coa.tone.border}`,
                  backgroundColor: coa.tone.bg,
                  borderRadius: '4px',
                  padding: '1px 6px',
                  fontSize: '0.66rem',
                  whiteSpace: 'nowrap',
                }}
              >
                {coa.label}
              </a>
            );
          })()}
        </div>
        {row.therapeuticClass ? (
          <span
            style={{
              fontSize: '0.66rem',
              fontWeight: 700,
              color: '#003666',
              backgroundColor: '#eff6ff',
              borderRadius: '999px',
              padding: '2px 7px',
              lineHeight: 1.25,
              whiteSpace: 'nowrap',
            }}
          >
            {row.therapeuticClass}
          </span>
        ) : null}
      </div>

      {/* Row 3: Qty on left, Unit Price on right */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '4px',
          borderTop: '1px solid #f1f5f9',
          fontSize: '0.78rem',
        }}
      >
        <span style={{ fontWeight: 700, color: '#334155' }}>
          Qty: {row.quantityGrams} g
        </span>
        <span style={{ fontWeight: 750, color: '#166534' }}>
          {fmtUsd(row.unitPriceUSD)} <span style={{ fontWeight: 600, fontSize: '0.70rem', color: '#64748b' }}>/ g</span>
        </span>
      </div>
    </div>
  );
}
