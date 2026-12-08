'use client';

import React, { useState } from 'react';
import { ExternalLink, RotateCw, ZoomIn, ZoomOut, ShieldCheck, FileText } from 'lucide-react';

/**
 * OriginalRxSplitViewer
 * ─────────────────────────────────────────────────────────────────────────────
 * Side-by-side auditor viewer for original uploaded prescription PDFs / photos.
 * Provides zoom & 90° rotation controls for handwritten / rotated captures.
 */
export default function OriginalRxSplitViewer({
  fileUrl,
  fileType = '',
  fileName = '',
  sha256 = null,
}) {
  const [zoomPct, setZoomPct] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(0);

  if (!fileUrl) return null;

  const isPdf = String(fileType).toLowerCase().includes('pdf') || String(fileName).toLowerCase().endsWith('.pdf');

  return (
    <div
      style={{
        border: '1px solid #cbd5e1',
        borderRadius: '10px',
        background: '#f8fafc',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: '380px',
      }}
    >
      {/* Toolbar */}
      <div
        style={{
          padding: '8px 10px',
          background: '#e2e8f0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
          flexWrap: 'wrap',
          borderBottom: '1px solid #cbd5e1',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
          <FileText size={14} color="#0f172a" />
          <span
            style={{
              fontSize: '0.74rem',
              fontWeight: 700,
              color: '#0f172a',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: '210px',
            }}
            title={fileName || 'Original Document'}
          >
            {fileName || 'Original Source Rx'}
          </span>
          {sha256 && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '0.65rem',
                fontWeight: 700,
                fontFamily: 'monospace',
                background: '#dcfce7',
                color: '#166534',
                border: '1px solid #86efac',
                padding: '1px 6px',
                borderRadius: '4px',
              }}
              title={`SHA-256: ${sha256}`}
            >
              <ShieldCheck size={10} />
              {sha256.slice(0, 8)}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {!isPdf && (
            <>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.max(75, z - 25))}
                title="Zoom out"
                style={{
                  padding: '4px 6px',
                  borderRadius: '5px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <ZoomOut size={13} />
              </button>
              <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#334155', minWidth: '36px', textAlign: 'center' }}>
                {zoomPct}%
              </span>
              <button
                type="button"
                onClick={() => setZoomPct((z) => Math.min(200, z + 25))}
                title="Zoom in"
                style={{
                  padding: '4px 6px',
                  borderRadius: '5px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <ZoomIn size={13} />
              </button>
              <button
                type="button"
                onClick={() => setRotationDeg((r) => (r + 90) % 360)}
                title="Rotate 90°"
                style={{
                  padding: '4px 6px',
                  borderRadius: '5px',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                <RotateCw size={13} />
              </button>
            </>
          )}

          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 8px',
              borderRadius: '5px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#1d4ed8',
              fontSize: '0.70rem',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <ExternalLink size={12} />
            <span>Open</span>
          </a>
        </div>
      </div>

      {/* Document Viewport */}
      {isPdf ? (
        <iframe
          src={fileUrl}
          title="Original Prescription PDF"
          style={{
            width: '100%',
            flex: 1,
            minHeight: '420px',
            border: 'none',
            background: '#ffffff',
          }}
        />
      ) : (
        <div
          style={{
            flex: 1,
            minHeight: '420px',
            maxHeight: '640px',
            overflow: 'auto',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'flex-start',
            padding: '12px',
            background: '#0f172a',
          }}
        >
          <img
            src={fileUrl}
            alt="Original Uploaded Prescription"
            style={{
              width: `${zoomPct}%`,
              maxWidth: 'none',
              objectFit: 'contain',
              borderRadius: '6px',
              transform: `rotate(${rotationDeg}deg)`,
              transition: 'transform 0.2s ease, width 0.15s ease',
            }}
          />
        </div>
      )}
    </div>
  );
}
