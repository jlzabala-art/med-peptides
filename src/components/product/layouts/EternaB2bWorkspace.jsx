'use client';

import React, { useEffect, useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from 'lucide-react';
import EternaB2bMockup from './EternaB2bMockup';

/**
 * EternaB2bWorkspace
 * ─────────────────────────────────────────────────────────────────────────────
 * Full-width, intuitive B2B clinic portal walkthrough with:
 *   - Wide desktop preview (maxWidth 1080px, no cramped 720px box)
 *   - Single crisp header bar (Step X / 7, Expand button)
 *   - Touch-friendly 44px Prev / Next controls
 *   - Accessible Radix Dialog for fullscreen zoom (Escape + focus trap)
 *   - Direct CTA bridge to the B2B Plan Estimator / Free Beta (€0)
 */
export default function EternaB2bWorkspace({
  lang = 'en',
  steps = [],
  b2bStep = 0,
  setB2bStep,
  currentStep,
  stepCopy,
  isZoomOpen = false,
  setIsZoomOpen,
  onOpenPricing,
}) {
  const isEs = lang === 'es';
  const totalSteps = steps.length || 7;
  const isFirst = b2bStep === 0;
  const isLast = b2bStep === totalSteps - 1;
  const chipRefs = useRef([]);

  useEffect(() => {
    const activeChip = chipRefs.current[b2bStep];
    if (activeChip && typeof activeChip.scrollIntoView === 'function') {
      activeChip.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [b2bStep]);

  const progressPct = Math.round(((b2bStep + 1) / totalSteps) * 100);

  const handleSelectStepId = (id) => {
    const idx = steps.findIndex((s) => s.id === id);
    if (idx >= 0) setB2bStep(idx);
  };

  return (
    <div style={{ width: '100%', maxWidth: '1080px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Unified compact top bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: '4px 10px',
              borderRadius: '999px',
              backgroundColor: '#e0f2fe',
              color: '#0369a1',
              fontSize: '0.72rem',
              fontWeight: 800,
            }}
          >
            {isEs ? `Paso ${b2bStep + 1} de ${totalSteps}` : `Step ${b2bStep + 1} of ${totalSteps}`}
          </span>
          <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>{stepCopy.title}</strong>
        </div>

        <Dialog.Root open={isZoomOpen} onOpenChange={setIsZoomOpen}>
          <Dialog.Trigger asChild>
            <button
              type="button"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                minHeight: '38px',
                padding: '0 12px',
                borderRadius: '999px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                color: '#003666',
                fontSize: '0.74rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Maximize2 size={13} />
              {isEs ? 'Pantalla completa' : 'Full screen'}
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 1200,
                backgroundColor: 'rgba(15, 23, 42, 0.72)',
              }}
            />
            <Dialog.Content
              style={{
                position: 'fixed',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 1201,
                width: 'min(1080px, calc(100vw - 24px))',
                maxHeight: '92vh',
                overflowY: 'auto',
                backgroundColor: '#f8fafc',
                borderRadius: '14px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
                boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                <Dialog.Title style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#003666' }}>
                  {stepCopy.title}
                </Dialog.Title>
                <Dialog.Close asChild>
                  <button
                    type="button"
                    aria-label={isEs ? 'Cerrar vista ampliada' : 'Close expanded view'}
                    style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={18} />
                  </button>
                </Dialog.Close>
              </div>
              <EternaB2bMockup
                stepId={currentStep.id}
                lang={lang}
                onSelectStep={handleSelectStepId}
              />
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>

      {/* Numbered quick-jump stepper + progress bar */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div
          role="tablist"
          aria-label={isEs ? 'Pasos de la demo B2B' : 'B2B demo steps'}
          style={{
            display: 'flex',
            gap: '6px',
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: 'none',
            padding: '2px 2px 4px 2px',
          }}
        >
          {steps.map((s, idx) => {
            const active = idx === b2bStep;
            const label = isEs ? (s.labelEs || s.label || s.id) : (s.labelEn || s.label || s.id);
            return (
              <button
                key={s.id}
                ref={(el) => {
                  chipRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setB2bStep(idx)}
                style={{
                  flex: '0 0 auto',
                  minHeight: '36px',
                  padding: '0 11px',
                  borderRadius: '999px',
                  border: active ? '1px solid #003666' : '1px solid #cbd5e1',
                  backgroundColor: active ? '#003666' : '#ffffff',
                  color: active ? '#ffffff' : '#334155',
                  fontSize: '0.73rem',
                  fontWeight: active ? 750 : 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <span style={{ opacity: active ? 0.85 : 0.6 }}>{idx + 1}.</span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>
        <div
          aria-hidden="true"
          style={{
            width: '100%',
            height: '4px',
            borderRadius: '999px',
            backgroundColor: '#e2e8f0',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${progressPct}%`,
              height: '100%',
              backgroundColor: '#0d9488',
              borderRadius: '999px',
              transition: 'width 220ms ease',
            }}
          />
        </div>
      </div>

      {/* Wide interactive dashboard mockup */}
      <div style={{ width: '100%' }}>
        <EternaB2bMockup
          stepId={currentStep.id}
          lang={lang}
          onSelectStep={handleSelectStepId}
        />
      </div>

      {/* Bottom explanation + 44px Prev/Next + direct conversion CTA */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingTop: '4px',
        }}
      >
        <span style={{ fontSize: '0.8rem', color: '#475569', lineHeight: 1.45, flex: '1 1 260px' }}>
          {stepCopy.desc}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={isFirst}
            onClick={() => setB2bStep((s) => Math.max(0, s - 1))}
            className="gcp-btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '0 14px',
              fontSize: '0.8rem',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              backgroundColor: isFirst ? '#f1f5f9' : '#ffffff',
              color: isFirst ? '#94a3b8' : '#1e293b',
              cursor: isFirst ? 'not-allowed' : 'pointer',
              minHeight: '44px',
            }}
          >
            <ChevronLeft size={16} />
            {isEs ? 'Anterior' : 'Prev'}
          </button>
          <button
            type="button"
            disabled={isLast}
            onClick={() => setB2bStep((s) => Math.min(totalSteps - 1, s + 1))}
            className="gcp-btn-primary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '0 14px',
              fontSize: '0.8rem',
              fontWeight: 700,
              borderRadius: '8px',
              border: 'none',
              backgroundColor: isLast ? '#94a3b8' : '#003666',
              color: '#ffffff',
              cursor: isLast ? 'not-allowed' : 'pointer',
              minHeight: '44px',
            }}
          >
            {isEs ? 'Siguiente' : 'Next'}
            <ChevronRight size={16} />
          </button>
          {onOpenPricing && (
            <button
              type="button"
              onClick={onOpenPricing}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                padding: '0 14px',
                fontSize: '0.8rem',
                fontWeight: 750,
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#0d9488',
                color: '#ffffff',
                cursor: 'pointer',
                minHeight: '44px',
                whiteSpace: 'nowrap',
              }}
            >
              <span>{isEs ? 'Estimar plan · Beta €0' : 'Estimate plan · Free Beta'}</span>
              <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
