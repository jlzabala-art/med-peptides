'use client';

import React from 'react';
import { Edit3, Eye } from '@/lib/icons';

/**
 * LabelsStepSelector
 * ─────────────────────────────────────────────────────────────────────────────
 * Step 1 guided selector for Labels Studio: explicitly prompts the operator to
 * choose between Delivery Label (Client/Clinic) and Shipping Label (Customs-Safe)
 * right after importing or creating a prescription, alongside an unmistakable
 * Edit / Preview toggle.
 */
export default function LabelsStepSelector({
  isEs = false,
  fulfillmentMode = 'internal',
  activeVariant = 'backQr',
  hideShippingLabel = false,
  showPrintSettings = false,
  isEditing = false,
  canEdit = true,
  isDirty = false,
  dimensions = { widthMm: 75, heightMm: 45 },
  onSelectDelivery,
  onSelectShipping,
  onSelectExternalSupplier,
  onToggleEdit,
  onToggleSettings,
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
        padding: '6px 12px',
        background: '#f8fafc',
        border: '1px solid #dadce0',
        borderRadius: '8px',
        marginBottom: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <span
          style={{
            fontSize: '0.66rem',
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            padding: '2px 7px',
            borderRadius: '999px',
            background: '#003666',
            color: '#ffffff',
          }}
        >
          {isEs ? 'Etiqueta' : 'Label'}
        </span>

        <div style={{ display: 'inline-flex', alignItems: 'center', background: '#e2e8f0', borderRadius: '6px', padding: '2px', gap: '2px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={onSelectDelivery}
            style={{
              padding: '4px 10px',
              borderRadius: '5px',
              border: 'none',
              background: fulfillmentMode !== 'external_supplier' && activeVariant !== 'shipping' ? '#ffffff' : 'transparent',
              color: fulfillmentMode !== 'external_supplier' && activeVariant !== 'shipping' ? '#1a73e8' : '#475569',
              fontSize: '0.74rem',
              fontWeight: fulfillmentMode !== 'external_supplier' && activeVariant !== 'shipping' ? 750 : 600,
              boxShadow: fulfillmentMode !== 'external_supplier' && activeVariant !== 'shipping' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            {isEs ? '1. Delivery Label (Clínica)' : '1. Delivery Label (Client)'}
          </button>
          {!hideShippingLabel && (
            <button
              type="button"
              onClick={onSelectShipping}
              style={{
                padding: '4px 10px',
                borderRadius: '5px',
                border: 'none',
                background: fulfillmentMode !== 'external_supplier' && activeVariant === 'shipping' ? '#ffffff' : 'transparent',
                color: fulfillmentMode !== 'external_supplier' && activeVariant === 'shipping' ? '#1a73e8' : '#475569',
                fontSize: '0.74rem',
                fontWeight: fulfillmentMode !== 'external_supplier' && activeVariant === 'shipping' ? 750 : 600,
                boxShadow: fulfillmentMode !== 'external_supplier' && activeVariant === 'shipping' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isEs ? '2. Shipping (Aduanas)' : '2. Shipping (Customs)'}
            </button>
          )}
          {onSelectExternalSupplier && (
            <button
              type="button"
              onClick={onSelectExternalSupplier}
              style={{
                padding: '4px 10px',
                borderRadius: '5px',
                border: 'none',
                background: fulfillmentMode === 'external_supplier' ? '#ffffff' : 'transparent',
                color: fulfillmentMode === 'external_supplier' ? '#6b21a8' : '#475569',
                fontSize: '0.74rem',
                fontWeight: fulfillmentMode === 'external_supplier' ? 750 : 600,
                boxShadow: fulfillmentMode === 'external_supplier' ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {isEs ? '3. BioBlend / Partner QR' : '3. BioBlend / Partner QR'}
            </button>
          )}
        </div>
      </div>

      {fulfillmentMode !== 'external_supplier' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {canEdit && onToggleEdit && (
            <button
              type="button"
              data-testid="step-toggle-edit-btn"
              onClick={() => onToggleEdit(!isEditing)}
              className={`gcp-label-card-edit-btn ${isEditing ? 'is-active' : ''}`}
              style={{ minHeight: '32px', padding: '4px 11px', fontSize: '0.73rem' }}
            >
              {isEditing ? <Eye size={13} /> : <Edit3 size={13} />}
              <span>
                {isEditing
                  ? (isEs ? 'Ocultar Editor' : 'Hide Editor')
                  : (isEs ? 'Editar Etiqueta' : 'Edit Label')}
              </span>
              {isDirty && (
                <span style={{ fontSize: '0.68rem', marginLeft: '2px' }} title={isEs ? 'Cambios sin guardar' : 'Unsaved changes'}>●</span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSettings}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              minHeight: '32px',
              borderRadius: '6px',
              border: showPrintSettings ? '1px solid #1a73e8' : '1px solid #dadce0',
              background: showPrintSettings ? '#e8f0fe' : '#ffffff',
              color: showPrintSettings ? '#1a73e8' : '#3c4043',
              fontSize: '0.72rem',
              fontWeight: 650,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            <span>⚙ {isEs ? 'Ajustes' : 'Settings'}</span>
            <span style={{ fontSize: '0.66rem', color: '#64748b' }}>
              ({dimensions.widthMm}×{dimensions.heightMm} mm)
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
