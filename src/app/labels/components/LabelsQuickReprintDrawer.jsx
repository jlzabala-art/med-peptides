'use client';

import React from 'react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import GcpSideDrawer from '@/components/ui/GcpSideDrawer';
import { formatLabelDateDmy } from '@/constants/labelDateRules';
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Layers,
  Link2,
  Printer,
  Truck,
} from '@/lib/icons';

function extractPrescribedParts(rx) {
  if (!rx || typeof rx !== 'object') return [];
  if (Array.isArray(rx.parts) && rx.parts.length > 0) return rx.parts;
  if (Array.isArray(rx.formulaParts) && rx.formulaParts.length > 0) return rx.formulaParts;
  if (Array.isArray(rx.formulas) && rx.formulas.length > 0) return rx.formulas;
  return [];
}

/**
 * LabelsQuickReprintDrawer
 * ─────────────────────────────────────────────────────────────────────────────
 * Quick lateral drawer (GcpSideDrawer) allowing operators to inspect prescription
 * parts/lot/corridor metadata and launch Zebra Delivery, A4 Batch Queue, or
 * Shipping/Customs label views directly from the worklist row.
 */
export default function LabelsQuickReprintDrawer({
  isOpen = false,
  onClose,
  row = null,
  patientPrescriptions = [],
  isEs = false,
  renderPrintStatusBadge,
  renderRefillTag,
  formatResultDate,
  buildPatientShareUrl,
  markRowShared,
  onOpenStudio,
  onAddToQueue,
}) {
  if (!row) return null;

  const cleanCode = String(row.code || row.fileNumber || row.id || '')
    .replace(/^#/, '')
    .trim();
  const patientName = row.name || row.patientName || 'Patient';
  const doctorName = row.doctorName || row.physician || row.doctor?.name || 'Clinical Team';
  const country = row.doctorCountry || row.clinicCountry || row.country || 'UAE';
  const dateLabel = formatResultDate ? formatResultDate(row.importedAt || row.createdAt || row.date) : '';
  const rowStatus = row.status || row.state || 'approved';
  const lotNumber = row.lotNumber || row.batchCode || row.lote || 'Auto GMP Lot';
  const rawBudDate = row.bud || row.expDate || row.expiryDate;
  const budDate = rawBudDate ? formatLabelDateDmy(rawBudDate) : 'Standard BUD';
  const parts = extractPrescribedParts(row);
  const patientUrl = buildPatientShareUrl ? buildPatientShareUrl(row) : '';

  const relatedRxList =
    Array.isArray(patientPrescriptions) && patientPrescriptions.length > 1
      ? patientPrescriptions
      : [row];

  const handleCopyPatientLink = () => {
    if (!patientUrl) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(patientUrl);
    }
    markRowShared?.(cleanCode);
    toast.success(isEs ? 'Enlace de paciente copiado ✓' : 'Patient guide link copied ✓');
  };

  return (
    <GcpSideDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={patientName}
      subtitle={`${doctorName} · ${country}${dateLabel ? ` · ${dateLabel}` : ''}`}
      copyId={cleanCode}
      status={rowStatus}
      size="md"
      ariaLabel={isEs ? 'Panel rápido de impresión y etiquetas' : 'Quick Reprint & Label Drawer'}
      footer={
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
            flexWrap: 'wrap',
            width: '100%',
          }}
        >
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={onClose}
            style={{ minHeight: '38px', fontSize: '0.78rem', fontWeight: 600 }}
          >
            {isEs ? 'Cerrar' : 'Close'}
          </button>
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={() => onOpenStudio?.(row.code)}
            style={{
              minHeight: '38px',
              fontSize: '0.78rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <Printer size={14} />
            <span>{isEs ? 'Abrir en Estudio de Etiquetas →' : 'Open in Label Studio →'}</span>
          </button>
        </div>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {/* Status, Refill & Corridor Audit Strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 12px',
            borderRadius: '8px',
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
          }}
        >
          {renderPrintStatusBadge?.(row.code, row.a4PrintCount)}
          {renderRefillTag?.(row)}
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.7rem',
              fontWeight: 650,
              color: '#334155',
              background: '#ffffff',
              border: '1px solid #cbd5e1',
              padding: '2px 8px',
              borderRadius: '999px',
            }}
          >
            <Globe size={11} color="#5f6368" />
            <span>{country}</span>
          </span>
        </div>

        {/* Lot & BUD GMP Metadata */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '10px',
          }}
        >
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #dadce0',
              background: '#ffffff',
            }}
          >
            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Lote GMP / Batch' : 'GMP Lot / Batch'}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 750, color: '#0f172a', marginTop: '3px', fontFamily: 'monospace' }}>
              {lotNumber}
            </div>
          </div>
          <div
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #dadce0',
              background: '#ffffff',
            }}
          >
            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Caducidad / BUD' : 'Expiry / BUD'}
            </div>
            <div style={{ fontSize: '0.84rem', fontWeight: 750, color: '#0f172a', marginTop: '3px', fontFamily: 'monospace' }}>
              {budDate}
            </div>
          </div>
        </div>

        {/* Direct Print Format Selector: Zebra vs A4 vs Shipping */}
        <section
          aria-label={isEs ? 'Acciones rápidas de impresión' : 'Quick print format selector'}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '12px',
            borderRadius: '10px',
            border: '1px solid #dadce0',
            background: '#ffffff',
          }}
        >
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs ? 'Reimpresión Rápida: Zebra vs Lote A4' : 'Quick Reprint: Zebra Thermal vs A4 Batch'}
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
              gap: '8px',
            }}
          >
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={() => onOpenStudio?.(row.code, 'backQr')}
              style={{
                minHeight: '42px',
                justifyContent: 'flex-start',
                gap: '7px',
                fontSize: '0.75rem',
                fontWeight: 650,
              }}
            >
              <Printer size={14} color="#003666" />
              <span>{isEs ? 'Zebra · Delivery' : 'Zebra · Delivery'}</span>
            </button>

            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={() => onAddToQueue?.(row.code)}
              style={{
                minHeight: '42px',
                justifyContent: 'flex-start',
                gap: '7px',
                fontSize: '0.75rem',
                fontWeight: 650,
              }}
            >
              <Layers size={14} color="#1a73e8" />
              <span>{isEs ? 'Añadir a Cola A4 (+1)' : 'Queue A4 Batch (+1)'}</span>
            </button>

            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={() => onOpenStudio?.(row.code, 'shipping')}
              style={{
                minHeight: '42px',
                justifyContent: 'flex-start',
                gap: '7px',
                fontSize: '0.75rem',
                fontWeight: 650,
              }}
            >
              <Truck size={14} color="#5f6368" />
              <span>{isEs ? 'Aduanas / Shipping' : 'Customs / Shipping'}</span>
            </button>
          </div>
        </section>

        {/* Prescribed Formulations / Parts Summary */}
        <section
          aria-label={isEs ? 'Formulaciones incluidas' : 'Prescribed formulations'}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs
              ? `Formulaciones en #${cleanCode} (${parts.length || 1})`
              : `Formulations in #${cleanCode} (${parts.length || 1})`}
          </div>

          {parts.length > 0 ? (
            parts.map((pt, idx) => (
              <div
                key={`${cleanCode}-part-${idx}`}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>
                    {pt.productTitle || pt.productName || pt.name || `Part ${idx + 1}`}
                  </div>
                  <div style={{ fontSize: '0.71rem', color: '#64748b', marginTop: '2px' }}>
                    {[pt.dispensingForm || pt.treatmentType, pt.volume, pt.posology || pt.instructions]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
                <CheckCircle2 size={14} color="#16a34a" style={{ flexShrink: 0 }} />
              </div>
            ))
          ) : (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: '8px',
                border: '1px solid #e2e8f0',
                background: '#f8fafc',
                fontSize: '0.79rem',
                fontWeight: 600,
                color: '#1e293b',
              }}
            >
              {row.title || row.treatmentTitle || (isEs ? 'Fórmula magistral estandarizada' : 'Compounded clinical prescription')}
            </div>
          )}
        </section>

        {/* Patient Multi-Rx History (if patient has multiple records) */}
        {relatedRxList.length > 1 && (
          <section
            aria-label={isEs ? 'Historial de prescripciones del paciente' : 'Patient prescription history'}
            style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}
          >
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isEs
                ? `Otras recetas de ${patientName} (${relatedRxList.length})`
                : `All prescriptions for ${patientName} (${relatedRxList.length})`}
            </div>
            {relatedRxList.slice(0, 6).map((item) => {
              const itemCode = String(item.code || item.fileNumber || item.id || '').replace(/^#/, '').trim();
              const isCurrent = itemCode.toUpperCase() === cleanCode.toUpperCase();
              return (
                <button
                  key={item.id || itemCode}
                  type="button"
                  onClick={() => onOpenStudio?.(item.code)}
                  style={{
                    padding: '7px 10px',
                    borderRadius: '7px',
                    border: isCurrent ? '1px solid #1a73e8' : '1px solid #e2e8f0',
                    background: isCurrent ? '#e8f0fe' : '#ffffff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f172a' }}>
                    #{itemCode} · {item.title || item.treatmentTitle || 'Rx'}
                  </span>
                  <ExternalLink size={12} color="#1a73e8" />
                </button>
              );
            })}
          </section>
        )}

        {/* Patient Sharing & Clinical Dossier Shortcuts */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
            paddingTop: '4px',
            borderTop: '1px solid #e2e8f0',
          }}
        >
          {patientUrl && (
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={handleCopyPatientLink}
              style={{
                minHeight: '36px',
                fontSize: '0.74rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Link2 size={13} color="#5f6368" />
              <span>{isEs ? 'Copiar Link Guía Paciente' : 'Copy Patient Guide Link'}</span>
            </button>
          )}
          <a
            href={`/rx/${encodeURIComponent(cleanCode)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="gcp-btn-secondary"
            style={{
              minHeight: '36px',
              fontSize: '0.74rem',
              fontWeight: 600,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <FileText size={13} color="#5f6368" />
            <span>{isEs ? 'Abrir Dossier /rx ↗' : 'Open Clinical Dossier ↗'}</span>
          </a>
        </div>
      </div>
    </GcpSideDrawer>
  );
}
