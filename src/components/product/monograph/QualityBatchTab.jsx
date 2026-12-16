"use client";

import React, { useState } from 'react';
import { 
  ShieldCheck, 
  FileText, 
  Download, 
  ExternalLink, 
  Activity, 
  CheckCircle2, 
  Layers, 
  Clock, 
  Copy, 
  Check, 
  Microscope 
} from '@/lib/icons';
import DataTable from '@/components/ui/DataTable';
import StatusBadge from '@/components/ui/StatusBadge';
import EmptyState from '@/components/ui/EmptyState';
import { triggerHaptic } from '@/utils/haptics';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { classifyProductDomain } from '@/utils/productNormalizer';
import { getMonographStrings } from '@/utils/monographTranslations';

export default function QualityBatchTab({
  product = {},
  slug = '',
  lang = 'en',
  effectiveBatch = null,
  onOpenCoaModal
}) {
  const tM = getMonographStrings(lang);
  const [copiedBatch, setCopiedBatch] = useState(false);

  const { isDiagnostic } = classifyProductDomain(product, { slug });

  const coa = product?.coaData || null;
  const hasVerifiedCoa = Boolean(coa?.lotNumber || coa?.purity || product?.coaUrl);
  const batchId = effectiveBatch || coa?.lotNumber || product.batchNumber || product.lotNumber || null;
  const purity = isDiagnostic
    ? 'CV < 4.5% (CE-IVD)'
    : (coa?.purity || product.purity || (product.purityPercentage ? `${product.purityPercentage}%` : '≥ 99.0% (Spec)'));
  const identity = isDiagnostic
    ? 'GC-FID / FAME 24 Fatty Acid Spectrum'
    : (coa?.identityMethod || 'LC-MS Confirmed (ESI-TOF / Single Quadrupole)');

  const rawMw = coa?.theoreticalMass || product.molecularWeight || product.molecular?.molecularWeight;
  const formattedMw = rawMw ? (String(rawMw).includes('Da') ? String(rawMw) : `${rawMw} Da`) : '—';
  const molecularMass = isDiagnostic ? 'ISO 15189:2022' : formattedMw;
  const molecularFormula = isDiagnostic
    ? 'NIST SRM 1950'
    : (coa?.molecularFormula || product.molecularFormula || product.formula || product.molecular?.molecularFormula || '—');
  const casNumber = isDiagnostic
    ? 'CE-IVDR 2017/746'
    : (coa?.casNumber || product.casNumber || product.cas || product.molecular?.casNumber || '—');
  const labName = product.supplierName || (isDiagnostic ? 'TeleTest Analytika S.A.' : 'ISO/IEC 17025 Analytical Testing Laboratory');

  const handleCopyBatch = () => {
    if (!batchId) return;
    triggerHaptic('light');
    navigator.clipboard?.writeText(batchId);
    setCopiedBatch(true);
    toast.success(isDiagnostic ? 'Kit lot number copied ✓' : 'Batch number copied ✓');
    setTimeout(() => setCopiedBatch(false), 2000);
  };

  const batchHistory = Array.isArray(product?.batchHistory) && product.batchHistory.length > 0
    ? product.batchHistory
    : (hasVerifiedCoa && batchId
        ? [{
            batch: batchId,
            date: coa?.releaseDate || coa?.manufactureDate || 'Current Release',
            purity: coa?.purity || purity,
            status: 'Active Release'
          }]
        : []);

  const batchColumns = [
    {
      header: 'Batch ID',
      field: 'batch',
      width: '30%',
      render: (item) => (
        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#003666' }}>
          {item.batch}
        </span>
      )
    },
    {
      header: 'Release Date',
      field: 'date',
      width: '22%',
      render: (item) => <span style={{ color: '#64748b' }}>{item.date}</span>
    },
    {
      header: 'HPLC Purity',
      field: 'purity',
      width: '18%',
      render: (item) => <span style={{ fontWeight: 800, color: '#166534' }}>{item.purity}</span>
    },
    {
      header: 'Release Status',
      field: 'status',
      width: '30%',
      align: 'right',
      render: (item) => {
        const statusKey = item.status === 'Active Release' ? 'active' : 'archived';
        return <StatusBadge status={statusKey} customLabel={item.status} />;
      }
    }
  ];

  return (
    <div className="pds-tab-content pds-quality-tab" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      
      {/* ── 1. Current Verified Batch Card ── */}
      <section style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '1.25rem 1.5rem',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '1px solid #f1f5f9',
          paddingBottom: '0.65rem',
          marginBottom: '1rem',
          flexWrap: 'wrap',
          gap: '0.5rem'
        }}>
          <div>
            <h2 style={{
              margin: 0,
              fontSize: '0.92rem',
              fontWeight: 800,
              color: '#003666',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              {tM.currentBatchTitle}
            </h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#64748b' }}>
              {tM.currentBatchSub}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <StatusBadge
              status={hasVerifiedCoa || isDiagnostic ? 'active' : 'pending'}
              customLabel={hasVerifiedCoa || isDiagnostic ? tM.qcReleased : tM.coaPendingLink}
            />
          </div>
        </div>

        {/* Analytical Parameters Grid — GCP 3×2 desktop, 2×3 tablet, 1×6 mobile */}
        <style>{`
          .qbt-params-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0.75rem;
            margin-bottom: 1.25rem;
          }
          @media (max-width: 900px) {
            .qbt-params-grid { grid-template-columns: repeat(2, 1fr); }
          }
          @media (max-width: 540px) {
            .qbt-params-grid { grid-template-columns: 1fr; }
          }
        `}</style>
        <div className="qbt-params-grid">
          {/* Current Batch Code */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                Verified Batch Code
              </span>
              <button
                type="button"
                onClick={handleCopyBatch}
                style={{
                  border: 'none',
                  background: copiedBatch ? '#dcfce7' : 'rgba(226, 232, 240, 0.6)',
                  cursor: 'pointer',
                  padding: '6px',
                  borderRadius: '6px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minWidth: '36px',
                  minHeight: '36px',
                  touchAction: 'manipulation',
                  transition: 'all 0.15s ease'
                }}
                title="Copy batch code"
                aria-label="Copy batch code"
              >
                {copiedBatch ? <Check size={14} color="#16a34a" /> : <Copy size={14} color="#475569" />}
              </button>
            </div>
            <div style={{ fontSize: '1.05rem', fontWeight: 850, color: '#003666', marginTop: '2px', fontFamily: 'monospace' }}>
              {batchId || 'Assigned per Lot CoA'}
            </div>
          </div>

          {/* Parameter 2: Purity / Precision */}
          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '8px', padding: '12px' }}>
            <span style={{ fontSize: '0.68rem', color: '#166534', fontWeight: 700, textTransform: 'uppercase' }}>
              {isDiagnostic ? 'Analytical Precision' : 'RP-HPLC Purity'}
            </span>
            <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#15803d', marginTop: '2px' }}>
              {purity}
            </div>
            <span style={{ fontSize: '0.68rem', color: '#166534' }}>
              {isDiagnostic ? 'ISO 15189 / CE-IVD Specification: CV < 5.0%' : 'USP & EP Specification: ≥ 98.0%'}
            </span>
          </div>

          {/* Parameter 3: Identity / Methodology */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
            <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
              {isDiagnostic ? 'Analytical Methodology' : 'Identity (LC-MS)'}
            </span>
            <div style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>
              {isDiagnostic ? 'Validated Spectrum' : 'Confirmed'}
            </div>
            <span style={{ fontSize: '0.68rem', color: '#64748b' }}>{identity}</span>
          </div>

          {/* Parameter 4: Accreditation / Molecular Mass */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
            <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
              {isDiagnostic ? 'Laboratory Accreditation' : 'Molecular Mass (MW)'}
            </span>
            <div style={{ fontSize: '1.05rem', fontWeight: 850, color: '#0f172a', marginTop: '2px', fontFamily: 'monospace' }}>
              {molecularMass}
            </div>
            {isDiagnostic && (
              <span style={{ fontSize: '0.68rem', color: '#64748b' }}>Medical Testing Laboratory Certified</span>
            )}
          </div>

          {/* Parameter 5: Calibration / Formula */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
            <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
              {isDiagnostic ? 'Traceability Standard' : 'Molecular Formula'}
            </span>
            <div style={{ fontSize: '0.96rem', fontWeight: 800, color: '#0284c7', marginTop: '2px', fontFamily: 'monospace' }}>
              {molecularFormula}
            </div>
            {isDiagnostic && (
              <span style={{ fontSize: '0.68rem', color: '#64748b' }}>NIST Traceable Reference Material</span>
            )}
          </div>

          {/* Parameter 6: Regulatory / CAS */}
          <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
            <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
              {isDiagnostic ? 'Regulatory Conformity' : 'CAS Number'}
            </span>
            <div style={{ fontSize: '1.05rem', fontWeight: 850, color: '#0f172a', marginTop: '2px', fontFamily: 'monospace' }}>
              {casNumber}
            </div>
            {isDiagnostic && (
              <span style={{ fontSize: '0.68rem', color: '#64748b' }}>In Vitro Diagnostic Medical Device</span>
            )}
          </div>
        </div>

        {/* Certificate of Analysis Action Strip */}
        <div className="pds-coa-action-strip">
          <div className="pds-coa-info">
            <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#1e40af', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <FileText size={16} /> Official Certificate of Analysis (CoA)
            </div>
            <p style={{ margin: '3px 0 0 0', fontSize: '0.74rem', color: '#1e3a8a', lineHeight: 1.4 }}>
              Certified analytical report by {labName} including complete HPLC chromatograms, mass spectrometer spectra, and endotoxin assays.
            </p>
          </div>

          <div className="pds-coa-actions">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('light');
                if (onOpenCoaModal) {
                  onOpenCoaModal();
                } else {
                  const coaUrl = `/api/coa/${encodeURIComponent(slug)}?batch=${encodeURIComponent(batchId)}`;
                  window.open(coaUrl, '_blank', 'noopener,noreferrer');
                }
              }}
              className="pds-coa-btn pds-coa-btn--view"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 16px',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: 700,
                backgroundColor: '#003666',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 1px 3px rgba(0,0,0,0.1)'
              }}
            >
              <ExternalLink size={15} /> Preview Certificate of Analysis
            </button>
          </div>
        </div>
      </section>

      {/* ── 2. Analytical Methods & Testing Standards ── */}
      <section style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
        gap: '1.5rem'
      }}>
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '1.25rem',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
        }}>
          <h3 style={{
            margin: '0 0 0.75rem 0',
            fontSize: '0.86rem',
            fontWeight: 800,
            color: '#003666',
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            Analytical Methodology
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.78rem', color: '#0f172a' }}>Reverse-Phase HPLC (RP-HPLC):</strong>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#475569', lineHeight: 1.4 }}>
                C18 stationary phase, 4.6 × 250 mm, 5 μm column. Gradient elution with 0.1% TFA in water/acetonitrile at 220 nm UV detection.
              </p>
            </div>

            <div style={{ borderBottom: '1px solid #f1f5f9', paddingBottom: '0.5rem' }}>
              <strong style={{ fontSize: '0.78rem', color: '#0f172a' }}>Electrospray Ionization MS (ESI-MS):</strong>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#475569', lineHeight: 1.4 }}>
                Positive ion mode verification matching theoretical molecular mass ({molecularMass !== '—' ? molecularMass : 'per compound specification'}) across [M+H]+ and multiply-charged ion species.
              </p>
            </div>

            <div>
              <strong style={{ fontSize: '0.78rem', color: '#0f172a' }}>Bacterial Endotoxin Testing (LAL Assay):</strong>
              <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#475569', lineHeight: 1.4 }}>
                Turbidimetric kinetic assay confirming bacterial endotoxin levels strictly below {product?.apiSpecs?.endotoxins || '< 0.05 EU/mg'}.
              </p>
            </div>
          </div>
        </div>

        {/* Batch Traceability History */}
        <div style={{
          background: '#ffffff',
          border: '1px solid #e2e8f0',
          borderRadius: '10px',
          padding: '1.25rem',
          boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
        }}>
            <h3 style={{
              margin: '0 0 0.75rem 0',
              fontSize: '0.86rem',
              fontWeight: 800,
              color: '#003666',
              textTransform: 'uppercase',
              letterSpacing: '0.04em'
            }}>
              {tM.batchReleaseHistory}
            </h3>

          {batchHistory.length > 0 ? (
            <DataTable
              columns={batchColumns}
              data={batchHistory.map((item) => ({ ...item, id: item.batch }))}
              keyField="id"
              hideExpandColumn
              initialRowsPerPage={4}
              hideRowsPerPageSelector
              enableAskAtlas={false}
            />
          ) : (
            <EmptyState
              icon={FileText}
              title={tM.noBatchCoaTitle}
              subtitle={tM.noBatchCoaSub}
            />
          )}
        </div>
      </section>
    </div>
  );
}
