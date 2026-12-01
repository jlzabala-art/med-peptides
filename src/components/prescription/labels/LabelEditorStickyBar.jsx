'use client';

import React from 'react';
import { Check, Database, RotateCcw, ChevronRight } from '@/lib/icons';

/**
 * LabelEditorStickyBar
 * ─────────────────────────────────────────────────────────────────────────────
 * Sticky action bar pinned to the bottom of the Label Editor panel.
 * Keeps Save (⌘S), Discard, Save & Next Part, and Save All Parts always visible
 * without scrolling — fulfilling Golden Rules #5, #9, #23, #25, and #27.
 */
export default function LabelEditorStickyBar({
  isEs = false,
  isDirty = false,
  isSaving = false,
  isBatchSaving = false,
  saveSuccess = false,
  canSave = true,
  dateValid = true,
  disabledReason = '',
  labelsCount = 1,
  selectedProductIdx = 0,
  dirtyPartsCount = 0,
  onDiscard,
  onSave,
  onSaveAndNext,
  onSaveAllParts,
}) {
  const saveBlocked = !canSave || !dateValid || isSaving || isBatchSaving;
  const hasNextPart = labelsCount > 1 && selectedProductIdx < labelsCount - 1;
  const showSaveAll = labelsCount > 1 && dirtyPartsCount > 1;

  return (
    <div className="gcp-editor-sticky-bar" data-testid="editor-sticky-bar">
      {/* Left: Live Dirty / Saved Status + Discard */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        {isDirty ? (
          <span className="gcp-dirty-pill">
            <span>●</span>
            <span>{isEs ? 'Cambios sin guardar' : 'Unsaved changes'}</span>
          </span>
        ) : saveSuccess ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '3px 9px',
              borderRadius: '999px',
              background: '#e6f4ea',
              border: '1px solid #ceead6',
              color: '#137333',
              fontSize: '0.70rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
            }}
          >
            <Check size={12} />
            <span>{isEs ? 'Guardado en receta' : 'Saved to prescription'}</span>
          </span>
        ) : (
          <span style={{ fontSize: '0.70rem', color: '#5f6368', fontWeight: 500 }}>
            {isEs ? 'Atajo: ⌘S / Ctrl+S para guardar' : 'Shortcut: ⌘S / Ctrl+S to save'}
          </span>
        )}

        {isDirty && (
          <button
            type="button"
            className="gcp-btn-secondary"
            disabled={isSaving || isBatchSaving}
            onClick={onDiscard}
            style={{
              minHeight: '34px',
              padding: '4px 10px',
              fontSize: '0.74rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
            title={isEs ? 'Descartar cambios de esta parte' : 'Discard unsaved edits for this part'}
          >
            <RotateCcw size={13} />
            <span>{isEs ? 'Descartar' : 'Discard'}</span>
          </button>
        )}
      </div>

      {/* Right: Primary Save + Multi-part Save & Next / Save All */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginLeft: 'auto' }}>
        {showSaveAll && (
          <button
            type="button"
            className="gcp-btn-secondary"
            disabled={saveBlocked}
            onClick={onSaveAllParts}
            title={disabledReason || (isEs ? `Guardar las ${dirtyPartsCount} partes modificadas` : `Save all ${dirtyPartsCount} modified parts`)}
            style={{
              minHeight: '36px',
              padding: '5px 12px',
              fontSize: '0.75rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              opacity: saveBlocked ? 0.5 : 1,
              cursor: saveBlocked ? 'not-allowed' : 'pointer',
            }}
          >
            <Database size={13} />
            <span>
              {isBatchSaving
                ? (isEs ? 'Guardando todas...' : 'Saving all...')
                : (isEs ? `Guardar Todas (${dirtyPartsCount})` : `Save All (${dirtyPartsCount})`)}
            </span>
          </button>
        )}

        <button
          type="button"
          data-testid="editor-save-btn"
          className={isDirty ? 'gcp-btn-primary' : 'gcp-btn-secondary'}
          disabled={saveBlocked}
          onClick={onSave}
          title={disabledReason || (isEs ? 'Guardar cambios en la receta (⌘S)' : 'Save changes to prescription (⌘S)')}
          style={{
            minHeight: '36px',
            padding: '5px 14px',
            fontSize: '0.76rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            opacity: saveBlocked && !saveSuccess ? 0.5 : 1,
            cursor: saveBlocked ? 'not-allowed' : 'pointer',
          }}
        >
          {saveSuccess && !isDirty ? <Check size={14} /> : <Database size={14} />}
          <span>
            {isSaving
              ? (isEs ? 'Guardando...' : 'Saving...')
              : saveSuccess && !isDirty
                ? (isEs ? 'Guardado ✓' : 'Saved ✓')
                : (isEs ? 'Guardar (⌘S)' : 'Save (⌘S)')}
          </span>
        </button>

        {hasNextPart && (
          <button
            type="button"
            className="gcp-btn-secondary"
            disabled={saveBlocked}
            onClick={onSaveAndNext}
            title={isEs ? `Guardar Parte ${selectedProductIdx + 1} y pasar a Parte ${selectedProductIdx + 2}` : `Save Part ${selectedProductIdx + 1} and open Part ${selectedProductIdx + 2}`}
            style={{
              minHeight: '36px',
              padding: '5px 12px',
              fontSize: '0.75rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              opacity: saveBlocked ? 0.5 : 1,
              cursor: saveBlocked ? 'not-allowed' : 'pointer',
            }}
          >
            <span>{isEs ? `Guardar y Parte ${selectedProductIdx + 2}` : `Save & Part ${selectedProductIdx + 2}`}</span>
            <ChevronRight size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
