'use client';

import React from 'react';
import { Sparkles, Tag, Utensils, Camera, FileText, Zap, Refrigerator, Smartphone, ShieldCheck } from 'lucide-react';
import { tDna } from '@/utils/genomics/dnaPortalI18n';

/**
 * High-discoverability, clutter-free "Atlas AI Nutrition Scanner" Strip.
 * Features ONE unmistakable 1-tap primary action ("What should I eat NOW?")
 * plus 4 clean mode shortcuts, Fridge Photo, Waiter Card & Mobile Shortcut.
 */
export default function DnaNutritionScannerStrip({
  language = 'en',
  compact = false,
  onLaunchScanner,
  onOpenWaiterCard,
  onInstallShortcut,
}) {
  const isEs = language === 'es';
  const isAr = language === 'ar';

  const eatNowLabel = isEs
    ? '¿Qué como AHORA?'
    : isAr
      ? 'ماذا آكل الآن؟'
      : 'What should I eat NOW?';

  const fridgeLabel = isEs
    ? 'Foto de mi Nevera'
    : isAr
      ? 'صورة الثلاجة'
      : 'Fridge Photo';

  const waiterLabel = isEs
    ? 'Tarjeta Camarero'
    : isAr
      ? 'بطاقة النادل'
      : 'Waiter Card';

  const installLabel = isEs
    ? 'Fijar en mi Móvil'
    : isAr
      ? 'تثبيت على الهاتف'
      : 'Add to Phone';

  const buttons = [
    {
      mode: 'product_label',
      Icon: Tag,
      label: tDna(language, 'scanModeProduct', isEs ? 'Etiqueta / Producto' : isAr ? 'ملصق منتج' : 'Product Label'),
      hint: isEs ? 'Foto · Barras · A vs B' : isAr ? 'صورة · باركود · A/B' : 'Photo · Barcode · A vs B',
    },
    {
      mode: 'restaurant_menu',
      Icon: Utensils,
      label: tDna(language, 'scanModeMenu', isEs ? 'Menú Restaurante' : isAr ? 'قائمة المطعم' : 'Restaurant Menu'),
      hint: isEs ? '4 fotos · Enlace QR' : isAr ? '4 صور · رابط QR' : '4 photos · QR Link',
    },
    {
      mode: 'dish_photo',
      Icon: Camera,
      label: tDna(language, 'scanModeDish', isEs ? 'Foto de Plato' : isAr ? 'صورة طبق' : 'Dish Photo'),
      hint: isEs ? 'Hora real · Orden 1-2-3' : isAr ? 'توقيت مباشر · 1-2-3' : 'Live clock · 1-2-3',
    },
    {
      mode: 'text_ingredients',
      Icon: FileText,
      label: tDna(language, 'scanModeText', isEs ? 'Texto o Voz' : isAr ? 'نص أو صوت' : 'Text or Voice'),
      hint: isEs ? 'Pegar · Micrófono' : isAr ? 'لصق · ميكروفون' : 'Paste · Voice mic',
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
          gap: '8px',
          boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: '170px' }}>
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
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#202124' }}>
            {tDna(language, 'scannerTitle', 'Check Any Food, Menu or Product Against Your DNA')}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={() => onLaunchScanner?.('auto', { action: 'eat_now' })}
            className="gcp-btn-primary"
            style={{ minHeight: '38px', padding: '6px 12px', fontSize: '0.74rem' }}
          >
            <Zap size={13} />
            <span>{eatNowLabel}</span>
          </button>
          {buttons.slice(0, 2).map((b) => {
            const BtnIcon = b.Icon;
            return (
              <button
                key={b.mode}
                type="button"
                onClick={() => onLaunchScanner?.(b.mode)}
                className="gcp-btn-secondary"
                style={{ minHeight: '38px', padding: '6px 10px', fontSize: '0.73rem' }}
              >
                <BtnIcon size={13} />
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
      {/* Top Header + Single Clear Primary CTA ("What should I eat NOW?") */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', marginBottom: '12px' }}>
        <div style={{ minWidth: 0, flex: '1 1 240px' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
            <Sparkles size={13} />
            <span>{tDna(language, 'scannerBadge', 'ATLAS AI NUTRITION COPILOT')}</span>
          </div>
          <div style={{ fontSize: '0.96rem', fontWeight: 700, color: '#202124', marginTop: '2px' }}>
            {tDna(language, 'scannerTitle', 'Check Any Food, Menu or Product Against Your DNA')}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => onLaunchScanner?.('auto', { action: 'eat_now' })}
            className="gcp-btn-primary"
            style={{ minHeight: '42px', padding: '8px 14px', fontSize: '0.78rem' }}
          >
            <Zap size={15} />
            <span>{eatNowLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => onLaunchScanner?.('dish_photo', { action: 'fridge_scan' })}
            className="gcp-btn-secondary"
            style={{ minHeight: '42px', padding: '8px 11px', fontSize: '0.75rem' }}
          >
            <Refrigerator size={14} />
            <span>{fridgeLabel}</span>
          </button>

          {onOpenWaiterCard && (
            <button
              type="button"
              onClick={onOpenWaiterCard}
              className="gcp-btn-secondary"
              style={{ minHeight: '42px', padding: '8px 11px', fontSize: '0.75rem' }}
            >
              <ShieldCheck size={14} />
              <span>{waiterLabel}</span>
            </button>
          )}

          {onInstallShortcut && (
            <button
              type="button"
              onClick={onInstallShortcut}
              className="gcp-btn-secondary"
              style={{ minHeight: '42px', padding: '8px 10px', fontSize: '0.73rem' }}
            >
              <Smartphone size={14} />
              <span>{installLabel}</span>
            </button>
          )}
        </div>
      </div>

      {/* 4 Clean Scan Mode Tiles */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '8px' }}>
        {buttons.map((b) => {
          const BtnIcon = b.Icon;
          return (
            <button
              key={b.mode}
              type="button"
              onClick={() => onLaunchScanner?.(b.mode)}
              className="gcp-btn-secondary"
              style={{
                minHeight: '54px',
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
