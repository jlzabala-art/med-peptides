'use client';

import React from 'react';
import { User, ShoppingBag, Utensils, Pill, X } from 'lucide-react';
import { tDna } from '@/utils/genomics/dnaPortalI18n';

/**
 * 4-Step Executive Patient Roadmap
 * Symmetric 4-column GCP grid on desktop (>=1100px), 1-row swipe carousel on mobile,
 * EN / ES / AR + RTL support. Zero OS emoji icons.
 */
export default function DnaReportRoadmap({ onSelectSection, onSetFoodViewMode, onDismiss, language = 'en' }) {
  const isAr = language === 'ar';
  const steps = isAr
    ? [
        {
          step: 'الجزء 1',
          title: 'حمضك النووي بلغة واضحة',
          desc: 'أولويات جسمك الخمس (الشهية، الطاقة، السكر، هضم الألبان والنوم) بشرح مبسط بدون مصطلحات معقدة.',
          shareWith: 'لك (قراءة دقيقتين)',
          ShareIcon: User,
          dots: null,
          onClick: () => {
            onSelectSection?.('priorities');
            if (typeof document !== 'undefined') {
              setTimeout(() => document.getElementById('dna-axes-section')?.scrollIntoView({ behavior: 'smooth' }), 60);
            }
          },
        },
        {
          step: 'الجزء 2',
          title: 'قائمة الطعام (17 عائلة)',
          desc: 'تصنيف 116 صنفاً إلى: تناول بحرية، حصة محددة (1-2 مرة أسبوعياً)، وتجنب.',
          shareWith: 'السوبرماركت / المطبخ',
          ShareIcon: ShoppingBag,
          dots: ['#16a34a', '#d97706', '#dc2626'],
          onClick: () => {
            onSelectSection?.('foods');
            onSetFoodViewMode?.('fagron_matrix');
          },
        },
        {
          step: 'الجزء 3',
          title: 'خطة 7 أيام وروتين 24 ساعة',
          desc: 'إفطار وغداء وسناك وعشاء طوال الأسبوع مع قاعدة ترتيب الطبق 1-2-3 (خضار ← بروتين ← نشويات).',
          shareWith: 'الشيف / العائلة / المنزل',
          ShareIcon: Utensils,
          dots: null,
          onClick: () => {
            onSelectSection?.('mealplan');
          },
        },
        {
          step: 'الجزء 4',
          title: '3 كبسولات يومية وطلب الصيدلية',
          desc: 'مكملاتك الدقيقة مجمعة في 3 كبسولات مركبة أو بدائل الصيدلية المحلية.',
          shareWith: 'الطبيب أو الصيدلية',
          ShareIcon: Pill,
          dots: null,
          onClick: () => {
            onSelectSection?.('prescription');
          },
        },
      ]
    : [
        {
          step: 'PART 1',
          title: 'Your DNA in Plain Language',
          desc: 'Your 5 body priorities (appetite, energy, blood sugar, dairy digestion & sleep) explained without medical jargon.',
          shareWith: 'For You (2-min read)',
          ShareIcon: User,
          dots: null,
          onClick: () => {
            onSelectSection?.('priorities');
            if (typeof document !== 'undefined') {
              setTimeout(() => document.getElementById('dna-axes-section')?.scrollIntoView({ behavior: 'smooth' }), 60);
            }
          },
        },
        {
          step: 'PART 2',
          title: 'Complete Food List (17 Families)',
          desc: 'All 116 foods classified into Eat Freely, Normal Portion (1-2x/wk), and Avoid across CARBO+, PROTEIN+, LIPID+, and EXTRAS.',
          shareWith: 'Supermarket / Kitchen',
          ShareIcon: ShoppingBag,
          dots: ['#16a34a', '#d97706', '#dc2626'],
          onClick: () => {
            onSelectSection?.('mealplan');
            onSetFoodViewMode?.('fagron_matrix');
            if (typeof document !== 'undefined') {
              setTimeout(() => document.getElementById('fagron-food-matrix-section')?.scrollIntoView({ behavior: 'smooth' }), 60);
            }
          },
        },
        {
          step: 'PART 3',
          title: '7-Day Meal Plan & 24h Routine',
          desc: 'Breakfast, lunch, snack, and dinner for the whole week + the 1-2-3 plate order rule (Vegetables -> Protein -> Carbs).',
          shareWith: 'Catering / Chef / Family',
          ShareIcon: Utensils,
          dots: null,
          onClick: () => {
            onSelectSection?.('mealplan');
            if (typeof document !== 'undefined') {
              setTimeout(() => document.getElementById('weekly-menu-section')?.scrollIntoView({ behavior: 'smooth' }), 60);
            }
          },
        },
        {
          step: 'PART 4',
          title: '3 Daily Capsules & Pharmacy Order',
          desc: 'Your key nutrients grouped into 3 simple decision packs + ready-to-dispense local or compounded pharmacy order.',
          shareWith: 'Doctor or Pharmacy',
          ShareIcon: Pill,
          dots: null,
          onClick: () => {
            onSelectSection?.('prescription');
          },
        },
      ];

  return (
    <div
      className="dna-section-card"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        border: '1px solid #dadce0',
        padding: '14px 18px',
        marginBottom: '1rem',
        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
        <div>
          <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {tDna(language, 'roadmapKicker', '15-SECOND EXECUTIVE ROADMAP')}
          </span>
          <h2 style={{ fontSize: '1.0rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {tDna(language, 'roadmapTitle', 'Guide Structure & Who to Share Each Section With')}
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <span className="dna-roadmap-hint" style={{ fontSize: '0.70rem', color: '#5f6368', backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', padding: '3px 8px', borderRadius: '4px', fontWeight: 500 }}>
            {isAr ? 'اضغط للانتقال للقسم' : 'Click any card to jump to section'}
          </span>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss roadmap"
              style={{
                border: '1px solid #dadce0',
                backgroundColor: '#ffffff',
                color: '#5f6368',
                padding: '6px 10px',
                minHeight: '36px',
                borderRadius: '4px',
                fontSize: '0.72rem',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              <X size={13} />
              <span>{isAr ? 'إخفاء' : 'Dismiss'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="dna-roadmap-grid">
        {steps.map((item, idx) => {
          const ShareIcon = item.ShareIcon;
          return (
            <button
              type="button"
              key={idx}
              onClick={item.onClick}
              className="dna-roadmap-card"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', marginBottom: '8px', width: '100%' }}>
                <span style={{ fontSize: '0.64rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 6px', borderRadius: '4px', flexShrink: 0 }}>
                  {item.step}
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '0.64rem',
                    fontWeight: 600,
                    backgroundColor: '#f8f9fa',
                    color: '#3c4043',
                    border: '1px solid #e8eaed',
                    padding: '2px 6px',
                    borderRadius: '4px',
                    minWidth: 0,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <ShareIcon size={11} color="#5f6368" style={{ flexShrink: 0 }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.shareWith}</span>
                </span>
              </div>
              <div style={{ fontSize: '0.82rem', fontWeight: 600, color: '#202124', marginBottom: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', width: '100%' }}>
                <span>{item.title}</span>
                {item.dots && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', flexShrink: 0 }} aria-hidden="true">
                    {item.dots.map((clr) => (
                      <span key={clr} style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: clr }} />
                    ))}
                  </span>
                )}
              </div>
              <p style={{ margin: 0, fontSize: '0.73rem', color: '#5f6368', lineHeight: 1.45 }}>
                {item.desc}
              </p>
            </button>
          );
        })}
      </div>

      <style jsx>{`
        .dna-roadmap-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }
        .dna-roadmap-card {
          background-color: #ffffff;
          border: 1px solid #dadce0;
          border-radius: 6px;
          padding: 12px;
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          text-align: start;
          transition: border-color 0.14s ease, box-shadow 0.14s ease;
          box-shadow: 0 1px 2px rgba(60, 64, 67, 0.04);
          font-family: inherit;
        }
        .dna-roadmap-card:hover {
          border-color: #1a73e8;
          box-shadow: 0 2px 6px rgba(60, 64, 67, 0.12);
        }
        @media (max-width: 1120px) {
          .dna-roadmap-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 767px) {
          .dna-roadmap-grid {
            display: flex;
            overflow-x: auto;
            gap: 10px;
            scroll-snap-type: x mandatory;
            -webkit-overflow-scrolling: touch;
            scrollbar-width: none;
            padding-bottom: 4px;
          }
          .dna-roadmap-grid::-webkit-scrollbar {
            display: none;
          }
          .dna-roadmap-card {
            flex: 0 0 78%;
            min-width: 235px;
            max-width: 280px;
            scroll-snap-align: start;
            min-height: 44px;
          }
        }
        @media (max-width: 640px) {
          .dna-roadmap-hint {
            display: none;
          }
        }
      `}</style>
    </div>
  );
}
