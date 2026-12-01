'use client';

import React from 'react';
import { Sparkles, Tag, Utensils, Camera, FileText } from 'lucide-react';
import { tDna } from '@/utils/genomics/dnaPortalI18n';

/**
 * High-discoverability "Atlas AI Nutrition Scanner" Strip.
 * Shown prominently in Chapter 1 and in compact bar form in Chapters 3, 4 & 5
 * so patients immediately know they can scan product labels, restaurant menus,
 * dish photos, or pasted food text against their DNA report.
 */
export default function DnaNutritionScannerStrip({
  language = 'en',
  compact = false,
  onLaunchScanner,
}) {
  const buttons = [
    {
      mode: 'product_label',
      Icon: Tag,
      label: tDna(language, 'scanModeProduct', 'Product Label'),
      hint: tDna(language, 'scanModeProductHint', 'Ingredients & facts'),
    },
    {
      mode: 'restaurant_menu',
      Icon: Utensils,
      label: tDna(language, 'scanModeMenu', 'Restaurant Menu'),
      hint: tDna(language, 'scanModeMenuHint', 'Photo or screenshot'),
    },
    {
      mode: 'dish_photo',
      Icon: Camera,
      label: tDna(language, 'scanModeDish', 'Dish Photo'),
      hint: tDna(language, 'scanModeDishHint', 'Meal & 1-2-3 check'),
    },
    {
      mode: 'text_ingredients',
      Icon: FileText,
      label: tDna(language, 'scanModeText', 'Paste Food Text'),
      hint: tDna(language, 'scanModeTextHint', 'Recipe or delivery'),
    },
  ];

  if (compact) {
    return (
      <div
        className="dna-section-card"
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderInlineStart: '4px solid #1a73e8',
          borderRadius: '8px',
          padding: '10px 14px',
          marginBottom: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '180px' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: '#e8f0fe',
              color: '#1a73e8',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Sparkles size={15} />
          </div>
          <div>
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
              {tDna(language, 'scannerBadge', 'ATLAS AI NUTRITION SCANNER')}
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
              {tDna(language, 'scannerTitle', 'Check Any Food, Menu or Product Against Your DNA')}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', flex: '1 1 320px', justifyContent: 'flex-end' }}>
          {buttons.map((b) => {
            const BtnIcon = b.Icon;
            return (
              <button
                key={b.mode}
                type="button"
                onClick={() => onLaunchScanner?.(b.mode)}
                className="gcp-btn-secondary"
                style={{
                  minHeight: '40px',
                  padding: '6px 11px',
                  fontSize: '0.74rem',
                  fontWeight: 600,
                }}
              >
                <BtnIcon size={14} />
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      className="dna-section-card"
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderInlineStart: '4px solid #1a73e8',
        borderRadius: '8px',
        padding: '14px 16px',
        marginBottom: '1rem',
        boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
        <div style={{ minWidth: 0, flex: '1 1 260px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            <Sparkles size={13} />
            <span>{tDna(language, 'scannerBadge', 'ATLAS AI NUTRITION SCANNER')}</span>
          </div>
          <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#202124', marginTop: '3px' }}>
            {tDna(language, 'scannerTitle', 'Check Any Food, Menu or Product Against Your DNA')}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#5f6368', marginTop: '2px', lineHeight: 1.45 }}>
            {tDna(
              language,
              'scannerSubtitle',
              'Snap a supermarket label, upload a restaurant menu screenshot, photograph a dish, or paste ingredients to get an instant DNA verdict.'
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
        {buttons.map((b) => {
          const BtnIcon = b.Icon;
          return (
            <button
              key={b.mode}
              type="button"
              onClick={() => onLaunchScanner?.(b.mode)}
              className="gcp-btn-secondary"
              style={{
                minHeight: '52px',
                padding: '8px 12px',
                borderRadius: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: '9px',
                textAlign: 'start',
                backgroundColor: '#f8f9fa',
              }}
            >
              <div
                style={{
                  width: '30px',
                  height: '30px',
                  borderRadius: '6px',
                  backgroundColor: '#e8f0fe',
                  color: '#1a73e8',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <BtnIcon size={15} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.77rem', fontWeight: 700, color: '#202124', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {b.label}
                </div>
                <div style={{ fontSize: '0.67rem', color: '#5f6368', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {b.hint}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
