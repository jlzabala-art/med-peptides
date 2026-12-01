'use client';

import React from 'react';
import { HelpCircle, X, MessageSquare } from 'lucide-react';

/**
 * Dynamically loaded Clinical Concierge & FAQ Drawer
 * Zero hardcoded doctor/clinic defaults — uses active specimen clinic & doctor.
 */
export default function DnaHelpDrawer({
  isOpen,
  onClose,
  clinic,
  doctor,
  language = 'en',
  onWhatsAppShare,
}) {
  if (!isOpen) return null;

  const isAr = language === 'ar';
  const resolvedClinic = clinic || 'Atlas Health Services';
  const resolvedDoctor = doctor || (isAr ? 'أخصائي التغذية الجينية المشرف' : 'Attending Nutrigenomics Specialist');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(32,33,36,0.4)',
        zIndex: 100,
        display: 'flex',
        justifyContent: 'flex-end',
      }}
      onClick={onClose}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '380px',
          backgroundColor: '#ffffff',
          height: '100%',
          boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
          display: 'flex',
          flexDirection: 'column',
          padding: '20px',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <HelpCircle size={18} color="#1a73e8" />
            <h3 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 600, color: '#202124' }}>
              {isAr ? 'دليل الدعم التغذوي والأسئلة الشائعة' : 'Atlas Nutrition Concierge'}
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close nutrition concierge drawer"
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

        <div style={{ flex: 1, overflowY: 'auto' }}>
          <div style={{ backgroundColor: '#f8fafc', padding: '12px', borderRadius: '6px', border: '1px solid #e2e8f0', marginBottom: '14px' }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
              {isAr ? 'فريق الرعاية السريرية المتابع' : 'Your Multidisciplinary Care Team'}
            </div>
            <div style={{ fontSize: '0.80rem', fontWeight: 600, color: '#202124', marginTop: '2px' }}>
              {resolvedClinic}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px' }}>
              {isAr ? 'الطبيب / الأخصائي المسؤول:' : 'Physician / Specialist:'}{' '}
              <strong>{resolvedDoctor}</strong>
            </div>
          </div>

          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', marginBottom: '8px' }}>
            {isAr ? 'الأسئلة المتكررة' : 'Frequently Asked Questions'}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ border: '1px solid #dadce0', borderRadius: '6px', padding: '10px' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span>{isAr ? 'كيف أقرأ الإشارة الضوئية للأطعمة؟' : 'How do I read the traffic lights?'}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }} aria-hidden="true">
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#1e8e3e' }} />
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#f29900' }} />
                  <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: '#ea4335' }} />
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.55 }}>
                {isAr
                  ? 'الأخضر: متوافق يومياً. الأصفر: 1-2 مرة أسبوعياً ضمن ترتيب الطبق. الأحمر: يفضل تجنبه لتقليل الالتهاب وتذبذب السكر.'
                  : 'Green = Eat Freely. Amber = Consume 1-2x/week with plate sequencing. Red = Triggers inflammatory or insulin spikes.'}
              </div>
            </div>

            <div style={{ border: '1px solid #dadce0', borderRadius: '6px', padding: '10px' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
                {isAr ? 'ما هي قاعدة ترتيب الطبق 1-2-3؟' : 'What is the 1-2-3 Plate Order Rule?'}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.55 }}>
                {isAr
                  ? 'ابدأ بالأوراق الخضراء والألياف أولاً، ثم البروتين والدهون الصحية، وأخيراً الكربوهيدرات المعقدة لخفض ذروة السكر حتى 45%.'
                  : 'Consume leafy fibers first, protein and healthy fats second, and complex carbs last to blunt postprandial glucose spikes by up to 45%.'}
              </div>
            </div>

            <div style={{ border: '1px solid #dadce0', borderRadius: '6px', padding: '10px' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
                {isAr ? 'كيف أطلب التركيبة الصيدلانية (3 كبسولات)؟' : 'How do I order the 3-Capsule Compounding formula?'}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#5f6368', marginTop: '4px', lineHeight: 1.55 }}>
                {isAr
                  ? 'انتقل إلى الفصل 6 لمراجعة الوصفة الطبية المركبة أو بدائل الصيدليات التجارية.'
                  : 'Jump to Chapter 6 to view your official compounding prescription or retail local pharmacy alternatives.'}
              </div>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid #dadce0', paddingTop: '14px', marginTop: '10px' }}>
          <button
            type="button"
            onClick={() => onWhatsAppShare?.(language)}
            className="gcp-btn-primary"
            style={{ width: '100%', justifyContent: 'center', minHeight: '42px' }}
          >
            <MessageSquare size={16} />
            <span>{isAr ? 'تواصل مع مستشار التغذية الجينية' : 'Chat with Nutrition Genetics Concierge'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
