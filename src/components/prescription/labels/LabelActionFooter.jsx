'use client';

import React from 'react';
import { Download, Check, Database, Printer, Share2, ExternalLink, Edit3, RotateCcw, Eye, Truck } from '@/lib/icons';
import StatusBadge from '@/components/ui/StatusBadge';

/**
 * LabelActionFooter
 * ─────────────────────────────────────────────────────────────────────────────
 * Sticky production output footer for Labels Studio:
 *  - Shows current Part, StatusBadge, Version, and dirty state.
 *  - Always exposes a clear "Editar" toggle when viewing (never leaving users searching).
 *  - Consolidates production exports (PDF / PNG / ZIP / ZPL / Markdown) and Share.
 */
export default function LabelActionFooter({
  isEs = false,
  selectedProductIdx = 0,
  currentItem = {},
  labelsCount = 1,
  activeVariant = 'backQr',
  exportFormat = 'pdf',
  dimensions = { widthMm: 75, heightMm: 45 },
  dpi = 300,
  isEditing = false,
  canEdit = true,
  isDirty = false,
  isGeneratingPdf = false,
  isGeneratingPng = false,
  isGeneratingZip = false,
  isSavingToFirebase = false,
  firebaseSaveSuccess = false,
  saveSecurity = { canSave: false, reason: '' },
  dateValidation = { valid: true },
  hideBottomShare = false,
  showShareMenu = false,
  setShowShareMenu,
  copiedShareLink = false,
  copiedLink = false,
  copiedZpl = false,
  onEnterEdit,
  onViewDeliveryDraft,
  onViewShipping,
  onCreateRefill,
  onSave,
  onDownloadMarkdown,
  onDownloadPdf,
  onDownloadAllPdf,
  onDownloadZipPackage,
  onDownloadPng,
  onDownloadZpl,
  onShareEditor,
  onCopyLink,
  onShareWhatsApp,
  onCopyZpl,
}) {
  const dateErrTitle = !dateValidation.valid ? (isEs ? dateValidation.messageEs : dateValidation.messageEn) : undefined;

  return (
    <div className="gcp-labels-sticky-footer">
      {/* Desktop Single-Line Specs */}
      <div className="gcp-footer-desktop-specs" style={{ minWidth: 0, flex: '0 1 auto', overflow: 'hidden', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span
          style={{
            background: '#e8f0fe',
            color: '#1a73e8',
            padding: '3px 10px',
            borderRadius: '4px',
            fontSize: '0.76rem',
            fontWeight: 700,
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
          }}
        >
          {isEs ? `Parte ${selectedProductIdx + 1}` : `Part ${selectedProductIdx + 1}`}
        </span>
        <StatusBadge status={currentItem.approvalStatus || 'draft'} />
        <span style={{ fontSize: '0.72rem', color: '#5f6368', fontWeight: 600 }}>
          v{currentItem.version || 1}
        </span>
        {isDirty && (
          <span className="gcp-dirty-pill">
            <span>●</span>
            <span>{isEs ? 'Sin guardar' : 'Unsaved'}</span>
          </span>
        )}
      </div>

      {/* Mobile Part Badge */}
      <div className="gcp-footer-mobile-specs" style={{ display: 'none' }}>
        <span
          style={{
            background: '#e8f0fe',
            color: '#1a73e8',
            padding: '2px 8px',
            borderRadius: '4px',
            fontSize: '0.72rem',
            fontWeight: 700,
            letterSpacing: '0.02em',
            whiteSpace: 'nowrap',
          }}
        >
          {isEs ? `Parte ${selectedProductIdx + 1}` : `Part ${selectedProductIdx + 1}`}
        </span>
      </div>

      {/* Action Buttons Group */}
      <div className="gcp-footer-actions-wrap" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0, flexWrap: 'nowrap' }}>
        {/* Quick-access single-task buttons when Editing (Katarzyna UX) */}
        {isEditing && onViewDeliveryDraft && (
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={onViewDeliveryDraft}
            style={{ fontWeight: 700 }}
          >
            <Eye size={14} />
            <span>{isEs ? 'Ver Draft Etiqueta' : 'View Label Draft'}</span>
          </button>
        )}
        {isEditing && onViewShipping && (
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={onViewShipping}
            style={{ fontWeight: 700 }}
          >
            <Truck size={14} />
            <span>{isEs ? 'Editar Shipping Label' : 'Edit Shipping Label'}</span>
          </button>
        )}

        {/* Clear Create Refill Entry Point */}
        {onCreateRefill && (
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={onCreateRefill}
            style={{
              color: '#0f766e',
              borderColor: '#0d9488',
              background: '#f0fdfa',
              fontWeight: 700,
            }}
          >
            <RotateCcw size={14} />
            <span>{isEs ? 'Crear Refill' : 'Create Refill'}</span>
          </button>
        )}

        {/* Clear Edit Entry Point when in Preview Mode */}
        {!isEditing && canEdit && (
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={onEnterEdit}
            style={{
              color: '#1a73e8',
              borderColor: '#1a73e8',
              background: '#ffffff',
              fontWeight: 700,
            }}
          >
            <Edit3 size={14} />
            <span>{isEs ? 'Editar Etiqueta' : 'Edit Label'}</span>
          </button>
        )}

        {/* Primary Action: Download based on selected format */}
        {exportFormat === 'md' ? (
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={onDownloadMarkdown}
            style={{ background: '#1a73e8' }}
          >
            <Download size={15} />
            <span>{isEs ? 'Descargar Markdown (.md)' : 'Download Markdown (.md)'}</span>
          </button>
        ) : exportFormat === 'pdf' ? (
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={onDownloadPdf}
            disabled={isGeneratingPdf || !dateValidation.valid}
            title={dateErrTitle}
            style={{
              cursor: !dateValidation.valid ? 'not-allowed' : (isGeneratingPdf ? 'wait' : 'pointer'),
              opacity: !dateValidation.valid ? 0.45 : (isGeneratingPdf ? 0.75 : 1),
            }}
          >
            <Download size={15} />
            <span>
              {isGeneratingPdf
                ? (isEs ? 'Generando PDF...' : 'Creating PDF...')
                : (isEs ? `Descargar PDF (${dimensions.widthMm}×${dimensions.heightMm}mm)` : `Download PDF (${dimensions.widthMm}×${dimensions.heightMm}mm)`)}
            </span>
          </button>
        ) : exportFormat === 'pdf_all' ? (
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={() => onDownloadAllPdf('individual')}
            disabled={isGeneratingPdf || !dateValidation.valid}
            title={dateErrTitle}
            style={{
              cursor: !dateValidation.valid ? 'not-allowed' : (isGeneratingPdf ? 'wait' : 'pointer'),
              opacity: !dateValidation.valid ? 0.45 : (isGeneratingPdf ? 0.75 : 1),
            }}
          >
            <Download size={15} />
            <span>
              {isGeneratingPdf
                ? (isEs ? 'Generando PDF...' : 'Creating PDF...')
                : (isEs ? `Descargar Todas (${labelsCount})` : `Download All (${labelsCount})`)}
            </span>
          </button>
        ) : exportFormat === 'zip' ? (
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={onDownloadZipPackage}
            disabled={isGeneratingZip || !dateValidation.valid}
            title={dateErrTitle}
            style={{
              cursor: !dateValidation.valid ? 'not-allowed' : (isGeneratingZip ? 'wait' : 'pointer'),
              opacity: !dateValidation.valid ? 0.45 : (isGeneratingZip ? 0.75 : 1),
            }}
          >
            <Download size={15} />
            <span>
              {isGeneratingZip
                ? (isEs ? 'Empaquetando ZIP...' : 'Packaging ZIP...')
                : (isEs ? `Descargar ZIP (${labelsCount}×2)` : `Download ZIP (${labelsCount}×2)`)}
            </span>
          </button>
        ) : exportFormat === 'pdf_a4' ? (
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={() => onDownloadAllPdf('a4_sheet')}
            disabled={isGeneratingPdf || !dateValidation.valid}
            title={dateErrTitle}
            style={{
              cursor: !dateValidation.valid ? 'not-allowed' : (isGeneratingPdf ? 'wait' : 'pointer'),
              opacity: !dateValidation.valid ? 0.45 : (isGeneratingPdf ? 0.75 : 1),
            }}
          >
            <Download size={15} />
            <span>
              {isGeneratingPdf
                ? (isEs ? 'Generando Hoja A4...' : 'Creating A4 Sheet...')
                : (isEs ? 'Descargar Hoja A4 (10/Hoja)' : 'Download A4 Sheet (10-Up)')}
            </span>
          </button>
        ) : (
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={onDownloadPng}
            disabled={isGeneratingPng || !dateValidation.valid}
            title={dateErrTitle}
            style={{
              cursor: !dateValidation.valid ? 'not-allowed' : (isGeneratingPng ? 'wait' : 'pointer'),
              opacity: !dateValidation.valid ? 0.45 : (isGeneratingPng ? 0.75 : 1),
            }}
          >
            <Download size={15} />
            <span>
              {isGeneratingPng
                ? (isEs ? `Generando ${dpi} DPI...` : `Rendering ${dpi} DPI...`)
                : (isEs
                    ? `Descargar PNG · ${activeVariant === 'shipping' ? 'Shipping' : 'Delivery'} (${dpi} DPI)`
                    : `Download PNG · ${activeVariant === 'shipping' ? 'Shipping' : 'Delivery'} (${dpi} DPI)`)}
            </span>
          </button>
        )}

        {/* Save Action mirror in footer when editing or dirty */}
        {(isEditing || isDirty) && (
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={() => {
              if (!saveSecurity.canSave || !dateValidation.valid) return;
              onSave();
            }}
            disabled={!saveSecurity.canSave || !dateValidation.valid}
            aria-disabled={!saveSecurity.canSave || !dateValidation.valid}
            title={dateErrTitle || saveSecurity.reason}
            style={{
              background: firebaseSaveSuccess && !isDirty ? '#e6f4ea' : '#ffffff',
              color: firebaseSaveSuccess && !isDirty ? '#137333' : ((!saveSecurity.canSave || !dateValidation.valid) ? '#94a3b8' : '#1a73e8'),
              border: firebaseSaveSuccess && !isDirty ? '1px solid #137333' : ((!saveSecurity.canSave || !dateValidation.valid) ? '1px solid #cbd5e1' : '1px solid #1a73e8'),
              fontWeight: 600,
              opacity: (!saveSecurity.canSave || !dateValidation.valid) && !isSavingToFirebase && !firebaseSaveSuccess ? 0.45 : 1,
              cursor: (!saveSecurity.canSave || !dateValidation.valid) ? 'not-allowed' : 'pointer',
            }}
          >
            {firebaseSaveSuccess && !isDirty ? <Check size={14} color="#137333" /> : <Database size={14} />}
            <span>
              {firebaseSaveSuccess && !isDirty
                ? (isEs ? 'Guardado ✓' : 'Saved ✓')
                : (isSavingToFirebase ? (isEs ? 'Guardando...' : 'Saving...') : (isEs ? 'Guardar' : 'Save'))}
            </span>
          </button>
        )}

        {/* Direct Zebra ZPL II Thermal Printer Export */}
        <button
          type="button"
          className="gcp-btn-secondary"
          onClick={onDownloadZpl}
          disabled={!dateValidation.valid}
          title={dateErrTitle || (isEs ? 'Descargar código nativo Zebra ZPL II para impresoras térmicas' : 'Download native Zebra ZPL II code for thermal printers')}
          style={{
            color: !dateValidation.valid ? '#94a3b8' : '#1e293b',
            background: '#ffffff',
            borderColor: '#cbd5e1',
            fontWeight: 600,
            opacity: !dateValidation.valid ? 0.45 : 1,
            cursor: !dateValidation.valid ? 'not-allowed' : 'pointer',
          }}
        >
          <Printer size={14} />
          <span>ZPL (Zebra)</span>
        </button>

        {/* Unified Single Share Action */}
        {!hideBottomShare && (
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="gcp-btn-secondary"
              onClick={() => setShowShareMenu((prev) => !prev)}
              style={{
                color: (copiedShareLink || copiedLink || copiedZpl) ? '#137333' : '#3c4043',
                background: (copiedShareLink || copiedLink || copiedZpl) ? '#e6f4ea' : '#ffffff',
                borderColor: (copiedShareLink || copiedLink || copiedZpl) ? '#ceead6' : '#dadce0',
                fontWeight: 600,
              }}
              title={isEs ? 'Compartir editor, enlace QR del paciente o WhatsApp' : 'Share editor, patient QR link or WhatsApp'}
            >
              {(copiedShareLink || copiedLink || copiedZpl) ? <Check size={14} color="#137333" /> : <Share2 size={14} />}
              <span>{(copiedShareLink || copiedLink || copiedZpl) ? (isEs ? 'Copiado ✓' : 'Copied ✓') : (isEs ? 'Compartir' : 'Share')}</span>
            </button>

            {showShareMenu && (
              <div
                style={{
                  position: 'absolute',
                  bottom: 'calc(100% + 8px)',
                  right: 0,
                  background: '#ffffff',
                  border: '1px solid #dadce0',
                  borderRadius: '8px',
                  boxShadow: '0 6px 20px rgba(0,0,0,0.15)',
                  minWidth: '240px',
                  padding: '6px',
                  zIndex: 1000,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onShareEditor();
                    setShowShareMenu(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#1a73e8',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <Share2 size={14} />
                  <span>{isEs ? 'Copiar Enlace del Editor (Studio)' : 'Copy Studio Editor Link'}</span>
                </button>

                {currentItem.targetRxUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      onCopyLink();
                      setShowShareMenu(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '8px 10px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: '#334155',
                      background: 'transparent',
                      border: 'none',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      textAlign: 'left',
                      width: '100%',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  >
                    <ExternalLink size={14} />
                    <span>{isEs ? 'Copiar Enlace QR del Paciente' : 'Copy Patient QR Link'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onShareWhatsApp();
                    setShowShareMenu(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#047857',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#ecfdf5'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <span style={{ fontSize: '14px' }}>💬</span>
                  <span>{isEs ? 'Compartir por WhatsApp' : 'Share via WhatsApp'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCopyZpl();
                    setShowShareMenu(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 10px',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    color: '#334155',
                    background: 'transparent',
                    border: 'none',
                    borderRadius: '6px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    width: '100%',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                >
                  <Printer size={14} />
                  <span>{isEs ? 'Copiar Código Zebra (ZPL II)' : 'Copy Zebra ZPL II Code'}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
