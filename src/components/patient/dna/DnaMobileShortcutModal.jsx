'use client';

import React, { useState } from 'react';
import { X, Smartphone, Share, PlusSquare, Check, Copy, Download } from 'lucide-react';
import { isRtlLanguage } from '@/utils/genomics/dnaPortalI18n';

/**
 * 1-Tap Mobile Home-Screen Shortcut Modal
 * Lets patients pin their personal DNA Scanner (`?sample=XXX&openScanner=1`)
 * right to their iPhone or Android home screen for 1-second access in supermarkets.
 */
export default function DnaMobileShortcutModal({
  isOpen,
  onClose,
  directScannerUrl = '',
  deferredInstallPrompt = null,
  onTriggerNativeInstall,
  language = 'en',
}) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const isEs = language === 'es';
  const isAr = language === 'ar';
  const rtl = isRtlLanguage(language);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(directScannerUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* ignore */ }
  };

  return (
    <div
      dir={rtl ? 'rtl' : 'ltr'}
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 160,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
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
          maxWidth: '430px',
          backgroundColor: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #dadce0',
          boxShadow: '0 20px 44px rgba(0,0,0,0.28)',
          padding: '18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{ width: '34px', height: '34px', borderRadius: '8px', backgroundColor: '#e8f0fe', color: '#1a73e8', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
              <Smartphone size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700, color: '#202124' }}>
                {isEs ? 'Fijar Escáner ADN en tu Móvil' : isAr ? 'تثبيت الماسح الجيني على هاتفك' : 'Pin DNA Scanner to Your Phone'}
              </div>
              <div style={{ fontSize: '0.70rem', color: '#5f6368' }}>
                {isEs ? 'Ábrelo en 1 toque en el supermercado o restaurante' : isAr ? 'افتحه بلمسة واحدة في السوبرماركت أو المطعم' : 'Open in 1 tap at the supermarket or restaurant'}
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            style={{ minWidth: '40px', minHeight: '40px', borderRadius: '50%', border: 'none', backgroundColor: '#f8f9fa', color: '#5f6368', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Android / Chrome Native 1-Tap Install */}
        {deferredInstallPrompt && onTriggerNativeInstall && (
          <button
            type="button"
            onClick={onTriggerNativeInstall}
            className="gcp-btn-primary"
            style={{ width: '100%', minHeight: '46px', justifyContent: 'center', fontSize: '0.84rem' }}
          >
            <Download size={16} />
            <span>{isEs ? 'Instalar Acceso Directo Ahora (1 clic)' : isAr ? 'تثبيت الاختصار الآن' : 'Install Shortcut Now (1 Tap)'}</span>
          </button>
        )}

        {/* iPhone / Safari & Universal 2-Step Guide */}
        <div style={{ backgroundColor: '#f8f9fa', borderRadius: '10px', border: '1px solid #e8eaed', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
            {isEs ? 'iPhone (Safari) / Android (Chrome) — 2 pasos' : isAr ? 'آيفون (سفاري) / أندرويد — خطوتان فقط' : 'iPhone (Safari) / Android (Chrome) — 2 Quick Steps'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#202124' }}>
            <Share size={15} color="#1a73e8" style={{ flexShrink: 0 }} />
            <span>
              <strong>1.</strong>{' '}
              {isEs ? 'Pulsa el botón Compartir (o menú ⋮ en Chrome).' : isAr ? 'اضغط زر المشاركة (أو قائمة ⋮ في كروم).' : 'Tap the Share icon in Safari (or ⋮ menu in Chrome).'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', color: '#202124' }}>
            <PlusSquare size={15} color="#1a73e8" style={{ flexShrink: 0 }} />
            <span>
              <strong>2.</strong>{' '}
              {isEs ? 'Elige «Añadir a pantalla de inicio» — quedará como una app.' : isAr ? 'اختر "إضافة إلى الشاشة الرئيسية" — سيعمل كتطبيق.' : 'Tap "Add to Home Screen" — it launches straight into your scanner.'}
            </span>
          </div>
        </div>

        {/* Copy Direct Auto-Launch Scanner Link */}
        <button
          type="button"
          onClick={handleCopy}
          className="gcp-btn-secondary"
          style={{ width: '100%', minHeight: '42px', justifyContent: 'center', fontSize: '0.76rem' }}
        >
          {copied ? <Check size={14} color="#137333" /> : <Copy size={14} />}
          <span>
            {copied
              ? isEs ? '¡Enlace directo del escáner copiado!' : isAr ? 'تم نسخ الرابط المباشر!' : 'Direct Scanner Link Copied!'
              : isEs ? 'Copiar enlace directo al Escáner' : isAr ? 'نسخ رابط الماسح المباشر' : 'Copy Direct Scanner Link'}
          </span>
        </button>
      </div>
    </div>
  );
}
