'use client';

import React from 'react';
import { CheckCircle2, AlertTriangle, Loader2, FileText, XCircle } from 'lucide-react';

const STATUS_BADGE = {
  extracting: { bg: '#eff6ff', border: '#93c5fd', color: '#1d4ed8', label: 'Scanning' },
  queued: { bg: '#f8fafc', border: '#cbd5e1', color: '#475569', label: 'Queued' },
  ready: { bg: '#f0fdf4', border: '#86efac', color: '#15803d', label: 'Ready' },
  duplicate: { bg: '#fffbeb', border: '#fcd34d', color: '#b45309', label: 'Exact Hash Match' },
  imported: { bg: '#dcfce7', border: '#22c55e', color: '#166534', label: 'Imported' },
  error: { bg: '#fef2f2', border: '#fca5a5', color: '#b91c1c', label: 'Failed' },
};

/**
 * BatchImportQueueBar
 * ─────────────────────────────────────────────────────────────────────────────
 * Compact horizontal queue strip displayed when multiple Rx PDFs/images are
 * dropped together, enabling continuous review and confirmation.
 */
export default function BatchImportQueueBar({
  items = [],
  activeIndex = 0,
  onSelect,
}) {
  if (!Array.isArray(items) || items.length <= 1) return null;

  const readyCount = items.filter((i) => i.status === 'ready').length;
  const dupCount = items.filter((i) => i.status === 'duplicate').length;
  const importedCount = items.filter((i) => i.status === 'imported').length;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '10px 12px',
        background: '#f8fafc',
        border: '1px solid #cbd5e1',
        borderRadius: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0f172a' }}>
          Batch Import Queue ({items.length} files)
        </div>
        <div style={{ display: 'flex', gap: '8px', fontSize: '0.70rem', fontWeight: 700, flexWrap: 'wrap' }}>
          <span style={{ color: '#15803d' }}>{readyCount} ready</span>
          {dupCount > 0 && <span style={{ color: '#b45309' }}>· {dupCount} duplicate</span>}
          <span style={{ color: '#1d4ed8' }}>· {importedCount} imported</span>
          <span style={{ color: '#64748b' }}>· Tip: Ctrl/Cmd+Enter confirms &amp; advances</span>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', paddingBottom: '2px' }}>
        {items.map((item, idx) => {
          const st = STATUS_BADGE[item.status] || STATUS_BADGE.queued;
          const isActive = idx === activeIndex;
          return (
            <button
              key={item.id || idx}
              type="button"
              onClick={() => onSelect?.(idx)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 10px',
                borderRadius: '8px',
                border: isActive ? '2px solid #1a73e8' : `1px solid ${st.border}`,
                background: isActive ? '#e8f0fe' : st.bg,
                color: isActive ? '#174ea6' : st.color,
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {item.status === 'extracting' && <Loader2 size={12} className="spin" />}
              {item.status === 'ready' && <FileText size={12} />}
              {item.status === 'duplicate' && <AlertTriangle size={12} />}
              {item.status === 'imported' && <CheckCircle2 size={12} />}
              {item.status === 'error' && <XCircle size={12} />}
              <span style={{ maxWidth: '150px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {idx + 1}. {item.fileName}
              </span>
              <span style={{ fontSize: '0.64rem', opacity: 0.85 }}>({st.label})</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
