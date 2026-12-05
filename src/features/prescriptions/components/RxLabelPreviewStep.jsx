'use client';

import React from 'react';
import PharmapolisLabelSvg from '@/components/prescription/PharmapolisLabelSvg';
import {
  buildCanonicalLabelData,
  isHormonalTransdermalCream,
  shouldMaskHormoneIngredientsForDestination,
} from '@/lib/clinical/prescriptionRulesEngine';

/**
 * RxLabelPreviewStep
 * ─────────────────────────────────────────────────────────────────────────────
 * Modular live 75 mm × 45 mm regulatory label preview for `ImportPrescriptionModal`.
 * Uses `buildCanonicalLabelData` (the single source of truth shared with `/labels`)
 * so the preview is guaranteed pixel-for-pixel identical to Labels Studio.
 */
export default function RxLabelPreviewStep({
  reviewData,
  previewBlockIdx = 0,
  onSelectBlock,
}) {
  const blocks = Array.isArray(reviewData?.blocks) ? reviewData.blocks : [];
  const currentBlock = blocks[previewBlockIdx] || blocks[0] || {};
  const canonicalLabelData = buildCanonicalLabelData({
    reviewData,
    block: currentBlock,
  });

  const isHormone = isHormonalTransdermalCream(currentBlock);
  const isMasked = shouldMaskHormoneIngredientsForDestination(canonicalLabelData);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Multi-formula selector tabs */}
      {blocks.length > 1 && (
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }}>
          {blocks.map((b, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectBlock?.(idx)}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '0.78rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: previewBlockIdx === idx ? '1px solid #0284c7' : '1px solid #cbd5e1',
                background: previewBlockIdx === idx ? '#e0f2fe' : '#ffffff',
                color: previewBlockIdx === idx ? '#0369a1' : '#475569',
                whiteSpace: 'nowrap',
              }}
            >
              Formula {idx + 1}: {b.treatmentType || `Formula ${idx + 1}`}
            </button>
          ))}
        </div>
      )}

      {/* Regulatory GCC Hormone Indicator */}
      {isHormone && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
            padding: '8px 12px',
            borderRadius: '8px',
            background: isMasked ? '#fffbeb' : '#f0fdf4',
            border: `1px solid ${isMasked ? '#fcd34d' : '#86efac'}`,
            color: isMasked ? '#92400e' : '#166534',
            fontSize: '0.76rem',
            fontWeight: 600,
          }}
        >
          <span>
            {isMasked
              ? `Destination: ${canonicalLabelData.destinationCountry} — GCC Hormone Rule active: displaying General Formula on label.`
              : `Destination: ${canonicalLabelData.destinationCountry} — Displaying full hormone active ingredients on label.`}
          </span>
          <span style={{ fontWeight: 700 }}>
            {canonicalLabelData.volume}
          </span>
        </div>
      )}

      {/* SVG Container Mockup */}
      <div
        style={{
          background: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '24px 16px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <div
          style={{
            maxWidth: '460px',
            width: '100%',
            background: '#ffffff',
            borderRadius: '8px',
            padding: '12px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            border: '1px solid #cbd5e1',
          }}
        >
          <PharmapolisLabelSvg
            labelData={canonicalLabelData}
            variant="backQr"
            widthMm={75}
            heightMm={45}
          />
        </div>

        <div style={{ fontSize: '0.75rem', color: '#64748b', textAlign: 'center', maxWidth: '420px', lineHeight: 1.4 }}>
          Real-time regulatory label preview (75 mm × 45 mm) powered by the unified Labels Studio contract — identical to the printed label.
        </div>
      </div>
    </div>
  );
}
