'use client';

import React from 'react';
import { Edit3, Check } from '@/lib/icons';
import PharmapolisLabelSvg from '../PharmapolisLabelSvg';
import { getLegacyLabelSuggestions } from '@/utils/legacyLabels';

/**
 * LabelsPreviewColumn
 * ─────────────────────────────────────────────────────────────────────────────
 * Authoritative live preview column for Labels Studio (both Modal and Standalone).
 *
 * Key UX guarantees:
 *  - Explicit, high-contrast "Editar Delivery" / "Editar Shipping" buttons directly
 *    on each card header (no hidden toggles or false "Click to edit" badges).
 *  - Clicking any card or quick-jump pill immediately opens the editor focused on
 *    that exact variant and field.
 *  - 1-click inline Hair-only Shipping Name selector + explicit Save button right on
 *    the Shipping card for fast post-import review.
 */
export default function LabelsPreviewColumn({
  isEditing = false,
  isEs = false,
  activeVariant = 'backQr',
  hideShippingLabel = false,
  shippingSameAsDelivery = false,
  zoomLevel = 'fit',
  setZoomLevel,
  dimensions = { widthMm: 75, heightMm: 45 },
  currentItem = {},
  labels = [],
  selectedProductIdx = 0,
  colorMode = 'monochrome',
  showCutGuides = false,
  boldPosology = true,
  svgContainerRef,
  legibilityBadge = null,
  canEdit = true,
  canSave = true,
  isSaving = false,
  isDirty = false,
  onEditDelivery,
  onEditShipping,
  onQuickShippingTitleChange,
  onQuickSave,
}) {
  const labelsCount = labels.length || 1;
  const isDeliverySelected = activeVariant !== 'shipping';
  const deliveryVariant = activeVariant === 'shipping' ? 'backQr' : activeVariant;
  const isShippingSelected = activeVariant === 'shipping';

  const isEditingDelivery = isEditing && isDeliverySelected;
  const isEditingShipping = isEditing && isShippingSelected;

  const hairSuggestions = getLegacyLabelSuggestions(currentItem, labels);
  const defaultShippingTitle = hairSuggestions[0] || 'Hair Vitamins 60 caps';
  const activeShippingTitle = currentItem.shippingTitle || defaultShippingTitle;
  const isPresetShipping = hairSuggestions.includes(activeShippingTitle);

  const previewBoxStyle = {
    width: '100%',
    borderRadius: '8px',
    border: '1px solid #e2e8f0',
    overflow: 'auto',
    background: '#ffffff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: zoomLevel === 'fit' ? 'center' : 'flex-start',
    padding: zoomLevel === 'fit' ? '8px' : '16px',
    maxHeight: zoomLevel === 'fit' ? 'clamp(260px, 44vh, 380px)' : '460px',
    boxSizing: 'border-box',
  };

  const innerFrameStyle = {
    width: zoomLevel === 'fit'
      ? 'auto'
      : zoomLevel === 1
        ? '380px'
        : zoomLevel === 1.5
          ? '620px'
          : '860px',
    height: zoomLevel === 'fit' ? '100%' : 'auto',
    maxWidth: zoomLevel === 'fit' ? '100%' : 'none',
    maxHeight: zoomLevel === 'fit' ? 'clamp(160px, 26vh, 225px)' : 'none',
    aspectRatio: `${dimensions.widthMm} / ${dimensions.heightMm}`,
    flexShrink: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: zoomLevel === 'fit' ? '0' : '0 auto',
  };

  const labelPayload = {
    ...currentItem,
    shippingTitle: activeShippingTitle,
    partLabel: currentItem.partLabel || (labelsCount > 1 ? `Part ${(selectedProductIdx || 0) + 1} of ${labelsCount}` : ''),
    partIndex: selectedProductIdx || 0,
    totalParts: labelsCount,
  };

  const quickJumpFields = [
    { key: 'productTitle', label: isEs ? 'Título' : 'Title' },
    { key: 'clinic', label: isEs ? 'Doctor / Clínica' : 'Doctor / Clinic' },
    { key: 'apis', label: isEs ? 'Activos' : 'Ingredients' },
    { key: 'directions', label: isEs ? 'Posología' : 'Directions' },
  ];

  return (
    <div
      className={isEditing ? 'gcp-split-preview-col' : undefined}
      style={{
        width: '100%',
        maxWidth: '960px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        flexShrink: 0,
        boxSizing: 'border-box',
      }}
    >
      {/* Top Preview Strip: Title + Legibility Pill + Zoom Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px', flexWrap: 'wrap', gap: '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#3c4043', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs ? 'Vistas Previas en Vivo' : 'Live Label Previews'}
          </span>
          {legibilityBadge}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ fontSize: '0.68rem', color: '#5f6368', textTransform: 'uppercase', fontWeight: 600, marginRight: '2px' }}>
            Zoom:
          </span>
          <div style={{ display: 'inline-flex', background: '#f1f3f4', padding: '2px', borderRadius: '4px', gap: '2px' }}>
            {[
              { id: 'fit', label: isEs ? 'Ajustar' : 'Fit' },
              { id: 1, label: '100%' },
              { id: 1.5, label: '150%' },
              { id: 2, label: '200%' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setZoomLevel(opt.id)}
                style={{
                  padding: '3px 8px',
                  borderRadius: '3px',
                  border: 'none',
                  background: zoomLevel === opt.id ? '#ffffff' : 'transparent',
                  color: zoomLevel === opt.id ? '#1a73e8' : '#5f6368',
                  fontSize: '0.70rem',
                  fontWeight: zoomLevel === opt.id ? 700 : 500,
                  boxShadow: zoomLevel === opt.id ? '0 1px 2px rgba(60,64,67,0.15)' : 'none',
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Card 1: Delivery Label (Clinical / Client) — Single-Task Screen ── */}
      {!isShippingSelected && (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          borderRadius: '10px',
          padding: '12px',
          border: isDeliverySelected ? '2px solid #1a73e8' : '1px solid #dadce0',
          background: isDeliverySelected ? '#f8fbff' : '#ffffff',
          boxShadow: isDeliverySelected
            ? '0 4px 14px rgba(26, 115, 232, 0.14)'
            : '0 1px 3px rgba(60, 64, 67, 0.06)',
          transition: 'all 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 800, color: isDeliverySelected ? '#1a73e8' : '#202124', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              {isEs ? '1. Delivery Label (Clínica)' : '1. Delivery Label (Client)'}
            </span>
          </div>
          {canEdit && (
            <button
              type="button"
              data-testid="edit-delivery-btn"
              onClick={() => onEditDelivery?.()}
              className={`gcp-label-card-edit-btn ${isEditingDelivery ? 'is-active' : ''}`}
            >
              {isEditingDelivery ? <Check size={14} /> : <Edit3 size={14} />}
              <span>
                {isEditingDelivery
                  ? (isEs ? 'Editando Delivery' : 'Editing Delivery')
                  : (isEs ? 'Editar Delivery' : 'Edit Delivery')}
              </span>
            </button>
          )}
        </div>

        {/* Clickable SVG frame (opens Delivery editor directly on click) */}
        <div
          ref={isDeliverySelected ? svgContainerRef : undefined}
          role="button"
          tabIndex={0}
          onClick={() => onEditDelivery?.()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onEditDelivery?.();
            }
          }}
          title={isEs ? 'Pulsa para editar la etiqueta Delivery' : 'Click to edit Delivery label'}
          style={{ ...previewBoxStyle, cursor: canEdit ? 'pointer' : 'default' }}
        >
          <div style={innerFrameStyle}>
            <PharmapolisLabelSvg
              labelData={labelPayload}
              variant={deliveryVariant}
              widthMm={dimensions.widthMm}
              heightMm={dimensions.heightMm}
              colorMode={colorMode}
              showCutGuides={showCutGuides}
              boldPosology={boldPosology}
            />
          </div>
        </div>

        {/* Quick-jump section pills: click any field name to open editor and focus it directly */}
        {canEdit && (
          <div className="gcp-quick-jump-strip">
            <span style={{ fontSize: '0.67rem', color: '#5f6368', fontWeight: 600, marginRight: '2px' }}>
              {isEs ? 'Editar rápido:' : 'Quick edit:'}
            </span>
            {quickJumpFields.map((f) => (
              <button
                key={f.key}
                type="button"
                className="gcp-quick-jump-pill"
                onClick={() => onEditDelivery?.(f.key)}
              >
                <Edit3 size={10} />
                <span>{f.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
      )}

      {/* ── Card 2: Shipping Label (Customs / Hair-Only) — Single-Task Screen ── */}
      {isShippingSelected && !hideShippingLabel && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            borderRadius: '10px',
            padding: '12px',
            border: isShippingSelected ? '2px solid #1a73e8' : '1px solid #dadce0',
            background: isShippingSelected ? '#f8fbff' : '#ffffff',
            boxShadow: isShippingSelected
              ? '0 4px 14px rgba(26, 115, 232, 0.14)'
              : '0 1px 3px rgba(60, 64, 67, 0.06)',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.76rem', fontWeight: 800, color: isShippingSelected ? '#1a73e8' : '#202124', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              {isEs ? '2. Shipping Label (Aduanas · Hair)' : '2. Shipping Label (Customs · Hair)'}
            </span>
            {canEdit && (
              <button
                type="button"
                data-testid="edit-shipping-btn"
                onClick={() => onEditShipping?.()}
                className={`gcp-label-card-edit-btn ${isEditingShipping ? 'is-active' : ''}`}
              >
                {isEditingShipping ? <Check size={14} /> : <Edit3 size={14} />}
                <span>
                  {isEditingShipping
                    ? (isEs ? 'Editando Shipping' : 'Editing Shipping')
                    : (isEs ? 'Editar Shipping' : 'Edit Shipping')}
                </span>
              </button>
            )}
          </div>

          {/* 1-Click Inline Hair Shipping Selector + Explicit Save (Golden Rule #5) */}
          {canEdit && !shippingSameAsDelivery && (
            <div className="gcp-shipping-quick-bar">
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#475569', whiteSpace: 'nowrap' }}>
                {isEs ? 'Nombre Shipping:' : 'Shipping Name:'}
              </span>
              <select
                aria-label={isEs ? 'Nombre rápido de Shipping (Hair)' : 'Quick Shipping Name (Hair)'}
                className="gcp-shipping-quick-select"
                value={isPresetShipping ? activeShippingTitle : '__custom__'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__custom__') {
                    onEditShipping?.('shippingTitle');
                  } else {
                    onQuickShippingTitleChange?.(val);
                  }
                }}
              >
                {hairSuggestions.map((s, idx) => (
                  <option key={`quick-hair-${s}`} value={s}>
                    {idx === 0 ? `${s} (${isEs ? 'Defecto' : 'Default'})` : s}
                  </option>
                ))}
                {!isPresetShipping && activeShippingTitle && (
                  <option value="__custom__">{activeShippingTitle} ({isEs ? 'Personalizado' : 'Custom'})</option>
                )}
                {isPresetShipping && (
                  <option value="__custom__">{isEs ? 'Personalizado…' : 'Custom…'}</option>
                )}
              </select>
              {canSave && isDirty && (
                <button
                  type="button"
                  className="gcp-shipping-quick-save"
                  disabled={isSaving}
                  onClick={() => onQuickSave?.()}
                  title={isEs ? 'Guardar cambio en la receta' : 'Save change to prescription'}
                >
                  <Check size={13} />
                  <span>{isSaving ? (isEs ? 'Guardando...' : 'Saving...') : (isEs ? 'Guardar' : 'Save')}</span>
                </button>
              )}
            </div>
          )}

          <div
            ref={isShippingSelected ? svgContainerRef : undefined}
            role="button"
            tabIndex={0}
            onClick={() => onEditShipping?.()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onEditShipping?.();
              }
            }}
            title={isEs ? 'Pulsa para editar la etiqueta Shipping' : 'Click to edit Shipping label'}
            style={{ ...previewBoxStyle, cursor: canEdit ? 'pointer' : 'default' }}
          >
            <div style={innerFrameStyle}>
              <PharmapolisLabelSvg
                labelData={labelPayload}
                variant={shippingSameAsDelivery ? 'backQr' : 'shipping'}
                widthMm={dimensions.widthMm}
                heightMm={dimensions.heightMm}
                colorMode={colorMode}
                showCutGuides={isShippingSelected ? showCutGuides : false}
                boldPosology={boldPosology}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
