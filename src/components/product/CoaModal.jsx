"use client";

import React from 'react';
import { generateCoaData } from '@/services/coaGeneratorService';
import { ShieldCheck, FileText, Printer, CheckCircle2 } from '@/lib/icons';
import DataTable from '@/components/ui/DataTable';
import StatusBadge from '@/components/ui/StatusBadge';
import {
  GcpDialog,
  GcpDialogContent,
  GcpDialogHeader,
  GcpDialogTitle,
  GcpDialogDescription,
  GcpDialogBody,
} from '@/components/ui/primitives';

/**
 * CoaModal
 * ─────────────────────────────────────────────────────────────────────────────
 * Institutional Certificate of Analysis (COA) Viewer & Printable Document.
 * Fully responsive on Mobile and Laptop with clean Vanilla CSS / print styles.
 */
export default function CoaModal({ product, variant, effectiveBatch = null, isOpen, onClose }) {
  if (!isOpen) return null;

  const coa = generateCoaData(product, variant, { effectiveBatch });

  // Dynamic file title for browser "Save as PDF" / Print dialog
  const sanitize = (s) => String(s || '').trim().replace(/[^a-zA-Z0-9_-]/g, '_').replace(/_+/g, '_');
  const prodClean = sanitize(coa?.productName || product?.canonicalName || product?.name || 'Peptide');
  const doseClean = sanitize(coa?.dosage || variant?.dosage || variant?.name || '');
  const lotClean = sanitize(coa?.lotNumber || 'LOT');
  const docClean = sanitize(coa?.documentId || '');
  const downloadFileName = `COA_${prodClean}${doseClean ? `_${doseClean}` : ''}_${lotClean}${docClean ? `_${docClean}` : ''}`;

  const handlePrint = () => {
    const originalTitle = document.title;
    document.title = downloadFileName;
    window.print();
    setTimeout(() => {
      document.title = originalTitle;
    }, 1500);
  };

  return (
    <GcpDialog open={isOpen} onOpenChange={(open) => !open && onClose?.()}>
      <GcpDialogContent
        size="lg"
        data-print-modal="true"
        style={{ maxWidth: '840px', maxHeight: '92vh', padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
      >
        <GcpDialogHeader
          data-print-hide="true"
          style={{
            backgroundColor: '#f8fafc',
            color: '#0f172a',
            borderBottom: '1px solid #dadce0',
            padding: '12px 48px 12px 20px',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', width: '100%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={18} color="#003666" />
              <div>
                <GcpDialogTitle style={{ color: '#0f172a', fontSize: '0.92rem', fontWeight: 700, margin: 0 }}>
                  Certificate of Analysis (COA) Preview
                </GcpDialogTitle>
                <GcpDialogDescription style={{ color: '#475569', fontSize: '0.72rem', margin: 0 }}>
                  {coa.productName} · Lot {coa.lotNumber}
                </GcpDialogDescription>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {coa.coaPdfUrl && (
                <a
                  href={coa.coaPdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="gcp-btn-secondary"
                  style={{ padding: '5px 10px', fontSize: '0.76rem', textDecoration: 'none', width: 'auto' }}
                  title="Open Original Lab Certificate of Analysis PDF"
                >
                  <FileText size={14} />
                  <span>Original Lab PDF ↗</span>
                </a>
              )}
              <button
                type="button"
                onClick={handlePrint}
                className="gcp-btn-secondary"
                style={{ padding: '5px 12px', fontSize: '0.76rem', width: 'auto' }}
              >
                <Printer size={14} />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </GcpDialogHeader>

        <GcpDialogBody
          id="printable-coa-document"
          style={{
            padding: '24px',
            overflowY: 'auto',
            fontSize: '12px',
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          }}
          data-print-body="true"
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderBottom: '2px solid #0f172a',
              paddingBottom: '16px',
              gap: '12px',
              marginBottom: '20px'
            }}
          >
            <div>
              <h1 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#0f172a', margin: 0, textTransform: 'uppercase', letterSpacing: '-0.02em' }}>
                {coa.company}
              </h1>
              <p style={{ fontSize: '11px', color: '#64748b', margin: '4px 0 0 0', fontWeight: 600 }}>
                Analytical Chemistry & Quality Release Laboratory • {coa.labStandard}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ padding: '3px 8px', borderRadius: '4px', backgroundColor: '#0f172a', color: '#ffffff', fontFamily: 'monospace', fontWeight: 800, fontSize: '11px' }}>
                {coa.documentId}
              </span>
              <div style={{ fontSize: '10px', color: '#64748b', marginTop: '4px', fontFamily: 'monospace' }}>
                Date: {coa.signedDate}
              </div>
            </div>
          </div>

          {/* Product Meta Grid */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
              gap: '10px',
              padding: '12px 16px',
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              marginBottom: '20px'
            }}
          >
            <div>
              <span style={{ fontSize: '9px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>Product Name</span>
              <strong style={{ fontSize: '13px', color: '#0f172a' }}>{coa.productName}</strong>
            </div>
            <div>
              <span style={{ fontSize: '9px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>Batch / Lot #</span>
              <strong style={{ fontSize: '13px', color: '#003666', fontFamily: 'monospace' }}>{coa.lotNumber}</strong>
            </div>
            <div>
              <span style={{ fontSize: '9px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>Molecular Mass</span>
              <span style={{ fontSize: '12px', color: '#334155', fontFamily: 'monospace', fontWeight: 700 }}>{coa.molecularWeight}</span>
            </div>
            <div>
              <span style={{ fontSize: '9px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>CAS Registry</span>
              <span style={{ fontSize: '12px', color: '#334155', fontFamily: 'monospace', fontWeight: 700 }}>{coa.casNumber}</span>
            </div>
            <div>
              <span style={{ fontSize: '9px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>Mfg. / Re-Test Date</span>
              <span style={{ fontSize: '11px', color: '#334155', fontFamily: 'monospace', fontWeight: 700 }}>
                {coa.manufactureDate} → {coa.retestDate}
              </span>
            </div>
            {coa.productNumber && (
              <div>
                <span style={{ fontSize: '9px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>Product No.</span>
                <span style={{ fontSize: '12px', color: '#334155', fontFamily: 'monospace', fontWeight: 700 }}>#{coa.productNumber}</span>
              </div>
            )}
          </div>

          {/* Analytical Release Specifications */}
          <div style={{ marginBottom: '24px' }}>
            <h2 style={{ fontSize: '12px', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'flex', alignItems: 'center', gap: '6px', margin: '0 0 10px 0' }}>
              <ShieldCheck size={16} color="#0d9488" />
              <span>Release Test Results & Specifications</span>
            </h2>

            <DataTable
              columns={[
                { key: 'parameter', header: 'Test Parameter', width: '28%', render: (val) => <strong style={{ color: '#0f172a' }}>{val}</strong> },
                { key: 'specification', header: 'Release Specification', width: '28%', render: (val) => <span style={{ color: '#475569', fontFamily: 'monospace', fontSize: '10px' }}>{val}</span> },
                { key: 'result', header: 'Observed Result', width: '26%', render: (val) => <strong style={{ fontFamily: 'monospace', color: '#0f172a' }}>{val}</strong> },
                {
                  key: 'status',
                  header: 'Status',
                  align: 'right',
                  width: '18%',
                  render: (val) => (
                    <StatusBadge status="active" customLabel={val} />
                  ),
                },
              ]}
              data={coa.tests.map((t, idx) => ({ ...t, id: `coa-${idx}` }))}
              pagination={false}
              enableAskAtlas={false}
            />
          </div>

          {/* Conclusion & Quality Seal */}
          <div
            style={{
              paddingTop: '16px',
              borderTop: '1px solid #e2e8f0',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '16px'
            }}
          >
            <div style={{ flex: 1, minWidth: '220px' }}>
              <span style={{ fontSize: '9px', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', display: 'block' }}>Quality Disposition</span>
              <p style={{ color: '#334155', fontSize: '11px', margin: '4px 0', lineHeight: 1.4, fontWeight: 500 }}>
                {coa.conclusion}
              </p>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#15803d', fontWeight: 800, fontSize: '11px', marginTop: '6px' }}>
                <CheckCircle2 size={14} />
                <span>Dual-Stage RP-HPLC Release Verified</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontWeight: 800, fontSize: '11px', color: '#003666', display: 'block', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {coa.qaIssuer || coa.company || 'ISO/IEC 17025 Analytical Testing Laboratory'}
                </span>
                <span style={{ fontWeight: 700, fontSize: '11px', color: '#0f172a', display: 'block' }}>
                  {coa.qaTitle}
                </span>
                <span style={{ fontSize: '10px', color: '#64748b', display: 'block' }}>
                  {coa.qaOfficer}
                </span>
              </div>
              <div
                style={{
                  padding: '8px 12px',
                  border: '2px solid #003666',
                  borderRadius: '8px',
                  backgroundColor: '#f8fafc',
                  textAlign: 'center'
                }}
              >
                <div style={{ fontSize: '8px', fontFamily: 'monospace', fontWeight: 900, textTransform: 'uppercase', color: '#003666' }}>QA SEAL</div>
                <div style={{ fontSize: '10px', fontWeight: 900, color: '#0d9488', margin: '2px 0' }}>[VERIFIED]</div>
                <div style={{ fontSize: '7px', fontFamily: 'monospace', color: '#64748b' }}>{coa.signedDate}</div>
              </div>
            </div>
          </div>
        </GcpDialogBody>
      </GcpDialogContent>
    </GcpDialog>
  );
}
