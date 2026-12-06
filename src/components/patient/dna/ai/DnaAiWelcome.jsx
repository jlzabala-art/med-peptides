'use client';

import React from 'react';
import {
  Camera,
  Zap,
  Refrigerator,
  Link2,
  ScanBarcode,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';

/**
 * Clean, low-friction Welcome Screen for Atlas DNA Copilot.
 * Replaces the old 21-control grid with:
 *   1) 1 Primary Hero CTA (Scan Photo or Label)
 *   2) 3 Quick Action Chips (Eat right now, Fridge photo, Menu/QR link) + EAN
 *   3) 2 Contextual Quick Prompts
 */
export default function DnaAiWelcome({
  copy,
  patientName,
  clockInfo,
  quickPrompts = [],
  isStandalone = false,
  onScanPhoto,
  onEatNow,
  onFridgePhoto,
  onOpenMenuUrl,
  onOpenBarcode,
  onSelectPrompt,
}) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isStandalone ? 'center' : 'stretch',
        justifyContent: 'center',
        padding: isStandalone ? '24px 8px 16px' : '12px 4px',
        gap: '18px',
        margin: 'auto 0',
      }}
    >
      {/* Hero Identity */}
      <div
        style={{
          textAlign: 'center',
          maxWidth: '460px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <div
          style={{
            width: '48px',
            height: '48px',
            borderRadius: '14px',
            background: 'linear-gradient(135deg, #e8f0fe 0%, #d2e3fc 100%)',
            color: '#1a73e8',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 2px 8px rgba(26, 115, 232, 0.12)',
          }}
        >
          <Sparkles size={22} />
        </div>

        <h2
          style={{
            margin: 0,
            fontSize: isStandalone ? '1.35rem' : '1.08rem',
            fontWeight: 700,
            color: '#202124',
            letterSpacing: '-0.01em',
            lineHeight: 1.25,
          }}
        >
          {copy.welcomeTitle}
        </h2>

        <p
          style={{
            margin: 0,
            fontSize: '0.82rem',
            color: '#5f6368',
            lineHeight: 1.5,
          }}
        >
          {copy.welcomeSubtitle}
        </p>

        {(patientName || clockInfo?.shortTime) && (
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '2px',
              padding: '4px 10px',
              borderRadius: '999px',
              backgroundColor: '#f1f3f4',
              fontSize: '0.72rem',
              color: '#3c4043',
              fontWeight: 500,
            }}
          >
            {patientName && <span>{patientName}</span>}
            {patientName && clockInfo?.shortTime && <span style={{ opacity: 0.45 }}>·</span>}
            {clockInfo?.shortTime && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: '#137333', fontWeight: 600 }}>
                <Clock size={12} />
                <span>
                  {clockInfo.shortTime} · {copy.liveClockActive}
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Single Primary Hero CTA + 4 Clean Secondary Chips */}
      <div
        style={{
          width: '100%',
          maxWidth: '480px',
          margin: '0 auto',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <button
          type="button"
          onClick={onScanPhoto}
          className="gcp-btn-primary"
          style={{
            width: '100%',
            minHeight: '48px',
            borderRadius: '12px',
            justifyContent: 'center',
            fontSize: '0.9rem',
            fontWeight: 600,
            gap: '8px',
            boxShadow: '0 2px 10px rgba(0, 54, 102, 0.16)',
          }}
        >
          <Camera size={18} />
          <span>{copy.heroScanCta}</span>
        </button>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
            gap: '8px',
          }}
        >
          <button
            type="button"
            onClick={onEatNow}
            className="gcp-btn-secondary"
            style={{
              minHeight: '44px',
              borderRadius: '10px',
              justifyContent: 'center',
              fontSize: '0.79rem',
              fontWeight: 600,
              gap: '6px',
              backgroundColor: '#ffffff',
            }}
          >
            <Zap size={15} color="#1a73e8" />
            <span>{copy.chipEatNow}</span>
          </button>

          <button
            type="button"
            onClick={onFridgePhoto}
            className="gcp-btn-secondary"
            style={{
              minHeight: '44px',
              borderRadius: '10px',
              justifyContent: 'center',
              fontSize: '0.79rem',
              fontWeight: 600,
              gap: '6px',
              backgroundColor: '#ffffff',
            }}
          >
            <Refrigerator size={15} color="#5f6368" />
            <span>{copy.chipFridge}</span>
          </button>

          <button
            type="button"
            onClick={onOpenBarcode}
            className="gcp-btn-secondary"
            style={{
              minHeight: '44px',
              borderRadius: '10px',
              justifyContent: 'center',
              fontSize: '0.79rem',
              fontWeight: 600,
              gap: '6px',
              backgroundColor: '#ffffff',
            }}
          >
            <ScanBarcode size={15} color="#5f6368" />
            <span>{copy.chipBarcode}</span>
          </button>

          <button
            type="button"
            onClick={onOpenMenuUrl}
            className="gcp-btn-secondary"
            style={{
              minHeight: '44px',
              borderRadius: '10px',
              justifyContent: 'center',
              fontSize: '0.79rem',
              fontWeight: 600,
              gap: '6px',
              backgroundColor: '#ffffff',
            }}
          >
            <Link2 size={15} color="#5f6368" />
            <span>{copy.chipMenuQr}</span>
          </button>
        </div>
      </div>

      {/* 2 Subtle Quick Prompts */}
      {quickPrompts.length > 0 && (
        <div
          style={{
            width: '100%',
            maxWidth: '480px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div
            style={{
              fontSize: '0.70rem',
              fontWeight: 600,
              color: '#5f6368',
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              paddingInline: '2px',
            }}
          >
            {copy.quickQuestionsTitle}
          </div>
          {quickPrompts.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectPrompt?.(q)}
              style={{
                textAlign: 'start',
                padding: '10px 12px',
                minHeight: '44px',
                borderRadius: '10px',
                border: '1px solid #e8eaed',
                backgroundColor: '#ffffff',
                color: '#202124',
                fontSize: '0.8rem',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <span>{q}</span>
              <ArrowRight size={14} color="#5f6368" className="dna-rtl-flip" style={{ flexShrink: 0 }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
