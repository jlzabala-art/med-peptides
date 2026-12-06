'use client';

import React, { useState } from 'react';
import { X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

/**
 * Dynamically loaded Asymmetric 2-QR Modal
 * Owns qrcode.react so initial mobile bundle stays light.
 */
export default function DnaQrModal({
  isOpen,
  onClose,
  patientName,
  sampleCode,
  patientPortalUrl,
  copilotUrl = '',
  canAccessNutritionist,
  nutritionistPortalUrl,
  language = 'en',
}) {
  const [copiedQrType, setCopiedQrType] = useState(null);

  if (!isOpen) return null;

  const isAr = language === 'ar';
  const isEs = language === 'es';
  const cardCount = 1 + (copilotUrl ? 1 : 0) + (canAccessNutritionist && nutritionistPortalUrl ? 1 : 0);

  const handleCopySpecificUrl = (type, url) => {
    if (typeof window !== 'undefined' && url) {
      navigator.clipboard.writeText(url);
      setCopiedQrType(type);
      setTimeout(() => setCopiedQrType(null), 2200);
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 110,
        padding: '1rem',
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          maxWidth: cardCount >= 3 ? '920px' : cardCount === 2 ? '680px' : '380px',
          width: '100%',
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: '20px',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.22)',
          border: '1px solid #e2e8f0',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', gap: '8px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.0rem', fontWeight: 600, color: '#202124' }}>
              {isAr
                ? canAccessNutritionist
                  ? 'رموز QR لبوابة المريض والأخصائي'
                  : 'رمز QR الخاص ببوابتك الجينية'
                : canAccessNutritionist
                  ? 'Portal QR Codes · Patient & Nutritionist'
                  : 'My Personal DNA Portal QR'}
            </h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#5f6368' }}>
              {patientName} · <span className="dna-bidi-ltr">#{sampleCode}</span>
            </p>
          </div>
          <button
            type="button"
            aria-label="Close QR modal"
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
              color: '#5f6368',
              minWidth: '44px',
              minHeight: '44px',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '50%',
            }}
          >
            <X size={18} />
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns:
              cardCount > 1 ? 'repeat(auto-fit, minmax(240px, 1fr))' : '1fr',
            gap: '16px',
          }}
        >
          {/* Patient QR (Always visible) */}
          <div style={{ border: '1px solid #dadce0', borderRadius: '8px', padding: '16px', backgroundColor: '#ffffff', textAlign: 'center' }}>
            <span style={{ display: 'inline-block', fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', backgroundColor: '#e8f0fe', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', marginBottom: '10px', textTransform: 'uppercase' }}>
              {isAr ? 'رمز المريض · العرض العملي فقط' : 'Patient QR · Practical View Only'}
            </span>
            <div style={{ backgroundColor: '#ffffff', padding: '12px', borderRadius: '8px', display: 'inline-block', border: '1px solid #e8eaed', marginBottom: '10px' }}>
              <QRCodeSVG value={patientPortalUrl} size={156} level="M" includeMargin={false} />
            </div>
            <p style={{ fontSize: '0.72rem', color: '#5f6368', margin: '0 0 10px 0', lineHeight: 1.45 }}>
              {isAr
                ? 'للمشاركة مع المريض. يعرض خطة الوجبات وإشارة الطعام الضوئية والملف المبسط فقط.'
                : 'Share with the patient. Shows meal plan, food traffic lights & simple PDF only (no SNPs or lab annexes).'}
            </p>
            <button
              type="button"
              onClick={() => handleCopySpecificUrl('patient', patientPortalUrl)}
              className="gcp-btn-primary"
              style={{ width: '100%', minHeight: '42px', justifyContent: 'center', fontSize: '0.74rem' }}
            >
              {copiedQrType === 'patient'
                ? isAr ? 'تم نسخ رابط المريض' : 'Patient Link Copied'
                : isAr ? 'نسخ رابط المريض' : 'Copy Patient Link'}
            </button>
          </div>

          {/* Direct Atlas DNA AI Copilot QR (Standalone Scanner Only) */}
          {copilotUrl && (
            <div style={{ border: '1px solid #d2e3fc', borderRadius: '8px', padding: '16px', backgroundColor: '#ffffff', textAlign: 'center' }}>
              <span style={{ display: 'inline-block', fontSize: '0.66rem', fontWeight: 700, color: '#137333', backgroundColor: '#e6f4ea', border: '1px solid #ceead6', padding: '2px 8px', borderRadius: '4px', marginBottom: '10px', textTransform: 'uppercase' }}>
                {isAr
                  ? 'ماسح Atlas AI المباشر فقط'
                  : isEs
                    ? 'Solo Escáner Atlas AI (Directo)'
                    : 'Atlas DNA AI Scanner Only'}
              </span>
              <div style={{ backgroundColor: '#ffffff', padding: '12px', borderRadius: '8px', display: 'inline-block', border: '1px solid #e8eaed', marginBottom: '10px' }}>
                <QRCodeSVG value={copilotUrl} size={156} level="M" includeMargin={false} />
              </div>
              <p style={{ fontSize: '0.72rem', color: '#5f6368', margin: '0 0 10px 0', lineHeight: 1.45 }}>
                {isAr
                  ? 'يفتح الماسح الجيني والذكاء الاصطناعي فقط بدون بقية البوابة — مثالي للسوبرماركت والمطاعم.'
                  : isEs
                    ? 'Abre únicamente el Escáner Atlas AI (sin el resto del portal) — ideal para móvil y supermercado.'
                    : 'Opens Atlas DNA Copilot directly with zero portal clutter — ideal for daily supermarket & dining use.'}
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <button
                  type="button"
                  onClick={() => handleCopySpecificUrl('copilot', copilotUrl)}
                  className="gcp-btn-primary"
                  style={{ width: '100%', minHeight: '40px', justifyContent: 'center', fontSize: '0.74rem' }}
                >
                  {copiedQrType === 'copilot'
                    ? isAr ? 'تم نسخ رابط الماسح' : isEs ? 'Enlace Atlas AI copiado' : 'Atlas AI Link Copied'
                    : isAr ? 'نسخ رابط Atlas AI' : isEs ? 'Copiar enlace Atlas AI' : 'Copy Atlas AI Link'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const msg = isAr
                      ? `رابط ماسح التغذية الجيني Atlas AI:\n${copilotUrl}`
                      : isEs
                        ? `Tu acceso directo al Escáner Nutricional Atlas ADN:\n${copilotUrl}`
                        : `Your direct Atlas DNA Nutrition Scanner link:\n${copilotUrl}`;
                    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                  }}
                  className="gcp-btn-secondary"
                  style={{ width: '100%', minHeight: '38px', justifyContent: 'center', fontSize: '0.73rem' }}
                >
                  {isAr ? 'إرسال عبر واتساب' : isEs ? 'Enviar por WhatsApp' : 'Send via WhatsApp'}
                </button>
              </div>
            </div>
          )}

          {/* Nutritionist QR (ONLY visible when authorized) */}
          {canAccessNutritionist && nutritionistPortalUrl && (
            <div style={{ border: '1px solid #dadce0', borderRadius: '8px', padding: '16px', backgroundColor: '#ffffff', textAlign: 'center' }}>
              <span style={{ display: 'inline-block', fontSize: '0.66rem', fontWeight: 700, color: '#3c4043', backgroundColor: '#f1f3f4', border: '1px solid #dadce0', padding: '2px 8px', borderRadius: '4px', marginBottom: '10px', textTransform: 'uppercase' }}>
                {isAr ? 'رمز أخصائي التغذية · كامل المتغيرات' : 'Nutritionist QR · Full SNPs + Preview'}
              </span>
              <div style={{ backgroundColor: '#ffffff', padding: '12px', borderRadius: '8px', display: 'inline-block', border: '1px solid #e8eaed', marginBottom: '10px' }}>
                <QRCodeSVG value={nutritionistPortalUrl} size={156} level="M" includeMargin={false} />
              </div>
              <p style={{ fontSize: '0.72rem', color: '#5f6368', margin: '0 0 10px 0', lineHeight: 1.45 }}>
                {isAr
                  ? 'للاستخدام المتخصص. يفتح تفاصيل SNPs كاملة والملف المدمج.'
                  : 'For specialist use. Unlocks full SNPs/rsIDs, merged clinical PDF & Patient Preview toggle.'}
              </p>
              <button
                type="button"
                onClick={() => handleCopySpecificUrl('nutritionist', nutritionistPortalUrl)}
                className="gcp-btn-secondary"
                style={{ width: '100%', minHeight: '42px', justifyContent: 'center', fontSize: '0.74rem' }}
              >
                {copiedQrType === 'nutritionist'
                  ? isAr ? 'تم نسخ رابط الأخصائي' : 'Nutritionist Link Copied'
                  : isAr ? 'نسخ رابط الأخصائي' : 'Copy Nutritionist Link'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
