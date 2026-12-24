'use client';

import React from 'react';
import CopyableId from '@/components/ui/CopyableId';
import StatusBadge from '@/components/ui/StatusBadge';

/**
 * Admin-only sourcing tracker rendered inside Screen 3 (MagentaQuoteDetailClient).
 * Strictly isolated behind `canSeeCostTier` in the parent component.
 */
export default function InternalSourcingPanel({ supplierRfqs = [], onOpenPublish }) {
  if (!Array.isArray(supplierRfqs) || supplierRfqs.length === 0) return null;

  return (
    <div
      className="no-print"
      style={{
        backgroundColor: '#f8fafc',
        border: '1px dashed #cbd5e1',
        borderRadius: '8px',
        padding: '10px 14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px',
        fontSize: '0.78rem',
      }}
    >
      <div
        style={{
          fontWeight: 800,
          color: '#003666',
          fontSize: '0.72rem',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        Internal Sourcing RFQs (Admin Only)
      </div>
      {supplierRfqs.map((sq) => (
        <div
          key={sq.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            paddingTop: '4px',
            borderTop: '1px solid #e2e8f0',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <CopyableId value={sq.id} />
            <span style={{ color: '#475569' }}>{sq.supplierName || 'Supplier'}</span>
            <StatusBadge status={sq.status || 'awaiting'} />
          </div>
          {sq.status !== 'published' && (
            <button
              type="button"
              onClick={() => onOpenPublish(sq)}
              style={{
                minHeight: '30px',
                padding: '0 10px',
                borderRadius: '5px',
                border: '1px solid #dadce0',
                background: '#ffffff',
                color: '#003666',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Publish Client Quote
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
