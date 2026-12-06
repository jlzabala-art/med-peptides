'use client';

import React, { useState } from 'react';
import { X, Utensils, ShieldCheck, CheckCircle2, Ban } from 'lucide-react';
import { isRtlLanguage } from '@/utils/genomics/dnaPortalI18n';

const WAITER_COPY = {
  en: {
    kicker: 'DINING CARD · SHOW TO WAITER / CHEF',
    title: 'My Dietary Preferences',
    subtitle: 'Thank you for helping me prepare my meal safely:',
    oilRule: 'Please cook with Extra Virgin Olive Oil (or butter/ghee) — NO sunflower, corn, soybean, or canola seed oils.',
    dairyRule: 'No cow milk, cream, or heavy creamy sauces (goat/sheep cheese or olive oil dressing on the side is great).',
    orderRule: 'Please serve a small green starter salad or vegetables first, before the main plate.',
    sugarRule: 'No sweet glazes, sugary marinades, or deep-fried batters.',
    noteHeading: 'Specific Dish Request',
    close: 'Close Card',
  },
  es: {
    kicker: 'TARJETA DE RESTAURANTE · MOSTRAR AL CAMARERO / CHEF',
    title: 'Mis Preferencias Alimentarias',
    subtitle: 'Muchas gracias por ayudarme a preparar mi plato:',
    oilRule: 'Por favor, cocinar con Aceite de Oliva Virgen Extra — SIN aceite de girasol, maíz, soja ni colza.',
    dairyRule: 'Sin leche de vaca, nata ni salsas cremosas (queso de cabra/oveja o aliño de aceite de oliva aparte, perfecto).',
    orderRule: 'Por favor, servir primero una pequeña ensalada verde o verduras antes del plato principal.',
    sugarRule: 'Sin glaseados dulces, salsas azucaradas ni rebozados fritos.',
    noteHeading: 'Indicación para este plato',
    close: 'Cerrar Tarjeta',
  },
  ar: {
    kicker: 'بطاقة المطعم · أظهرها للنادل أو الشيف',
    title: 'تفضيلاتي الغذائية الخاصة',
    subtitle: 'شكراً جزيلاً لمساعدتي في تحضير وجبتي بشكل صحي:',
    oilRule: 'يرجى الطهي بزيت الزيتون البكر الممتاز فقط — بدون زيوت دوار الشمس أو الذرة أو الصويا أو الكانولا.',
    dairyRule: 'بدون حليب بقري أو كريمة طبخ أو صلصات دسمة (زيت الزيتون أو جبن الماعز على الجانب ممتاز).',
    orderRule: 'يرجى تقديم سلطة خضراء صغيرة أو خضار أولاً قبل الطبق الرئيسي.',
    sugarRule: 'بدون صلصات محلاة بالسكر أو مقليات بالبقسماط.',
    noteHeading: 'ملاحظة خاصة لهذا الطبق',
    close: 'إغلاق البطاقة',
  },
};

/**
 * Fullscreen high-contrast "Show to Waiter" Dining Card (EN / ES / AR).
 * Lets patients show clear, respectful cooking instructions at any restaurant in 1 tap.
 */
export default function DnaWaiterCardModal({
  isOpen,
  onClose,
  initialLanguage = 'en',
  customNote = '',
  dislikes = [],
  dairyRestricted = true,
}) {
  const [cardLang, setCardLang] = useState(initialLanguage || 'en');

  if (!isOpen) return null;

  const copy = WAITER_COPY[cardLang] || WAITER_COPY.en;
  const rtl = isRtlLanguage(cardLang);

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      className={rtl ? 'dna-rtl-root' : undefined}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 160,
        backgroundColor: 'rgba(15, 23, 42, 0.72)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '520px',
          maxHeight: '92vh',
          overflowY: 'auto',
          backgroundColor: '#ffffff',
          borderRadius: '16px',
          border: '2px solid #1a73e8',
          boxShadow: '0 20px 50px rgba(0,0,0,0.35)',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* Top bar: Language Switcher for Restaurant + Close */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', gap: '4px', backgroundColor: '#f1f3f4', padding: '3px', borderRadius: '8px' }}>
            {[
              { id: 'en', label: 'EN' },
              { id: 'es', label: 'ES' },
              { id: 'ar', label: 'عربي' },
            ].map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setCardLang(l.id)}
                style={{
                  minWidth: '42px',
                  minHeight: '34px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: cardLang === l.id ? '#1a73e8' : 'transparent',
                  color: cardLang === l.id ? '#ffffff' : '#3c4043',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {l.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-label={copy.close}
            onClick={onClose}
            style={{
              minWidth: '44px',
              minHeight: '44px',
              borderRadius: '50%',
              border: '1px solid #dadce0',
              backgroundColor: '#f8f9fa',
              color: '#202124',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Heading */}
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', fontWeight: 800, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            <Utensils size={14} />
            <span>{copy.kicker}</span>
          </div>
          <h2 style={{ margin: '4px 0 4px 0', fontSize: '1.45rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>
            {copy.title}
          </h2>
          <p style={{ margin: 0, fontSize: '0.92rem', color: '#475569' }}>{copy.subtitle}</p>
        </div>

        {/* Giant High-Contrast Rules */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#e6f4ea', border: '1px solid #a8dab5' }}>
            <CheckCircle2 size={22} color="#137333" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span style={{ fontSize: '1.02rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{copy.oilRule}</span>
          </div>

          {dairyRestricted && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#fce8e6', border: '1px solid #f6aea9' }}>
              <Ban size={22} color="#c5221f" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span style={{ fontSize: '1.02rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{copy.dairyRule}</span>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#e8f0fe', border: '1px solid #aecbfa' }}>
            <ShieldCheck size={22} color="#1a73e8" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span style={{ fontSize: '1.02rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{copy.orderRule}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#fef7e0', border: '1px solid #fde293' }}>
            <Ban size={22} color="#b06000" style={{ flexShrink: 0, marginTop: '2px' }} />
            <span style={{ fontSize: '1.02rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.4 }}>{copy.sugarRule}</span>
          </div>
        </div>

        {/* Dislikes if saved */}
        {Array.isArray(dislikes) && dislikes.length > 0 && (
          <div style={{ padding: '10px 14px', borderRadius: '10px', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', fontSize: '0.92rem', color: '#0f172a' }}>
            <strong>{cardLang === 'es' ? 'Evitar también:' : cardLang === 'ar' ? 'تجنب أيضاً:' : 'Also avoid:'}</strong>{' '}
            {dislikes.join(', ')}
          </div>
        )}

        {/* Specific dish swap note */}
        {customNote && (
          <div style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#1d4ed8', marginBottom: '4px' }}>
              {copy.noteHeading}
            </div>
            <div style={{ fontSize: '1rem', fontWeight: 600, color: '#0f172a', lineHeight: 1.45, whiteSpace: 'pre-wrap' }}>
              {customNote}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="gcp-btn-primary"
          style={{ width: '100%', minHeight: '46px', justifyContent: 'center', fontSize: '0.9rem' }}
        >
          {copy.close}
        </button>
      </div>
    </div>
  );
}
