'use client';

import React from 'react';
import { AlertCircle } from 'lucide-react';
import {
  COMMERCIAL_LOCAL_SUPPLEMENTS,
  PRESCRIPTION_COMPARISON,
} from '@/data/genomics/clinicalNutrigenomicEngine';
import { resolvePatientMarketContext, tDna } from '@/utils/genomics/dnaPortalI18n';
import { DnaSupplementPhasesStrip } from './DnaVisualEnhancementsSuite';

/**
 * Chapter 6 · Option A: Local Retail Pharmacy Supplements (OTC)
 * Zero hardcoded city/brand assumptions; EN / ES / AR + RTL logical layout.
 */
export default function DnaLocalPharmacyOptionA({
  clinicalProfile,
  clinic = '',
  primaryRegion = '',
  language = 'en',
}) {
  const isAr = language === 'ar';
  const supplements = clinicalProfile?.commercialLocalSupplements || COMMERCIAL_LOCAL_SUPPLEMENTS;
  const market = resolvePatientMarketContext({
    clinic: clinic || clinicalProfile?.patient?.clinic,
    primaryRegion: primaryRegion || clinicalProfile?.ancestralMetabolicProfile?.primaryRegion,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* #5 — 3-Phase Dynamic Supplement Roadmap Strip */}
      {clinicalProfile && (
        <DnaSupplementPhasesStrip clinicalProfile={clinicalProfile} language={language} />
      )}
      {/* Header Banner */}
      <div className="dna-section-card" style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '20px', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '8px' }}>
          <div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {tDna(language, 'otcKicker', 'CHAPTER 6 · OPTION A · LOCAL COMMERCIAL OTC SUPPLEMENTS')}
            </span>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '6px 0 2px 0' }}>
              {tDna(language, 'otcTitle', 'Personalized Multivitamin & Retail Supplement Recommendation')}
            </h3>
          </div>
        </div>
        <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368', lineHeight: 1.55 }}>
          {isAr
            ? 'بناءً على بصمتك الجينية، يمكن شراء هذه المكملات مباشرة من الصيدليات المرخصة. تأكد من مطابقة الصيغ الكيميائية النشطة المحددة أدناه لتحقيق أعلى امتصاص.'
            : `Based on your genetic profile, these commercially available supplements can be purchased directly at ${market.pharmacyHint}. Make sure to purchase the exact active chemical forms specified below to bypass your metabolic bottlenecks.`}
        </p>
      </div>

      {/* Safety Warning (GCP Danger Callout) */}
      <div style={{ backgroundColor: '#fce8e6', border: '1px solid #fad2cf', borderInlineStart: '4px solid #ea4335', borderRadius: '6px', padding: '14px 16px' }}>
        <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#c5221f', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          <span>
            {isAr
              ? 'تنبيه هام: مساران بديلان (اختر مساراً واحداً فقط)'
              : 'IMPORTANT NUTRITION DIRECTIVE: MUTUALLY EXCLUSIVE PATHWAYS (CHOOSE ONE ONLY)'}
          </span>
        </div>
        <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.55 }}>
          {isAr ? (
            <>
              <strong>لا تجمع بين الخيار أ والخيار ب معاً.</strong> هما مساران بديلان لنفس الأهداف الجينية لتجنب الجرعات الزائدة.
            </>
          ) : (
            <>
              <strong>Do NOT combine Option A and Option B concurrently.</strong> They are alternative clinical tracks designed to resolve the same genetic targets. If taking the local commercial OTC supplements below, do not take compounded formulations to prevent micronutrient excess.
            </>
          )}
        </p>
      </div>

      {/* Dual Strategy Comparison (2 cards -> 2 cols / 1 col) */}
      <div className="gcp-odd-grid-scope">
        <div className="gcp-even-grid--2">
          <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #1a73e8', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 7px', borderRadius: '4px' }}>
                {isAr ? 'العرض الحالي' : 'CURRENT VIEW'}
              </span>
              <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 600, color: '#202124' }}>
                {PRESCRIPTION_COMPARISON.pathwayA.title}
              </h4>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#5f6368', margin: '0 0 10px 0' }}>
              {PRESCRIPTION_COMPARISON.pathwayA.subtitle}
            </p>
            <div style={{ fontSize: '0.74rem', color: '#137333', fontWeight: 600, marginBottom: '6px' }}>
              {isAr ? 'المميزات:' : 'Advantages:'}
            </div>
            <ul style={{ margin: '0 0 10px 0', paddingInlineStart: '18px', fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.5 }}>
              {PRESCRIPTION_COMPARISON.pathwayA.pros.map((pro, i) => (
                <li key={i}>{pro}</li>
              ))}
            </ul>
            <div style={{ fontSize: '0.74rem', color: '#c5221f', fontWeight: 600, marginBottom: '6px' }}>
              {isAr ? 'ملاحظات:' : 'Considerations:'}
            </div>
            <ul style={{ margin: 0, paddingInlineStart: '18px', fontSize: '0.76rem', color: '#5f6368', lineHeight: 1.5 }}>
              {PRESCRIPTION_COMPARISON.pathwayA.cons.map((con, i) => (
                <li key={i}>{con}</li>
              ))}
            </ul>
          </div>

          <div style={{ backgroundColor: '#f8f9fa', borderRadius: '8px', border: '1px solid #dadce0', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#f1f3f4', color: '#3c4043', border: '1px solid #dadce0', padding: '2px 7px', borderRadius: '4px' }}>
                {isAr ? 'بديل الخيار ب' : 'OPTION B ALTERNATIVE'}
              </span>
              <h4 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 600, color: '#202124' }}>
                {PRESCRIPTION_COMPARISON.pathwayB.title}
              </h4>
            </div>
            <p style={{ fontSize: '0.78rem', color: '#5f6368', margin: '0 0 10px 0' }}>
              {PRESCRIPTION_COMPARISON.pathwayB.subtitle}
            </p>
            <div style={{ fontSize: '0.74rem', color: '#137333', fontWeight: 600, marginBottom: '6px' }}>
              {isAr ? 'الفوائد الرئيسية:' : 'Key Wellness Benefits:'}
            </div>
            <ul style={{ margin: '0 0 10px 0', paddingInlineStart: '18px', fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.5 }}>
              {PRESCRIPTION_COMPARISON.pathwayB.pros.map((pro, i) => (
                <li key={i}>{pro}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Commercial Supplement Cards (5 items -> 3+2 symmetric Bento, zero orphans) */}
      <div className="gcp-odd-grid-scope">
        <div className="gcp-odd-grid--5">
          {supplements.map((supp, sIdx) => {
            const isEs = language === 'es';
            const title = isEs ? (supp.nutrientEs || supp.nutrientEn || supp.productName) : (supp.nutrientEn || supp.productName);
            const formText = isEs ? (supp.chemicalFormEs || supp.chemicalFormEn) : supp.chemicalFormEn;
            const avoidText = isEs ? (supp.avoidEs || supp.avoidEn) : supp.avoidEn;
            const timingText = isEs ? (supp.timingEs || supp.timingEn || supp.timing) : (supp.timingEn || supp.timing);
            const brandText = isEs ? (supp.localBrandsEs || supp.localBrandsEn || supp.recommendedBrand) : (supp.localBrandsEn || supp.recommendedBrand);
            const doseText = supp.doseDaily || supp.dose || '—';
            const badgeText = supp.priorityBadge || supp.category || `PRIORITY ${supp.priorityLevel || 1}`;
            const badgeColor = supp.priorityColor || '#1a73e8';
            const badgeBg = supp.priorityBg || '#e8f0fe';
            const badgeBorder = supp.priorityBorder || '#d2e3fc';

            return (
              <div
                key={supp.id || sIdx}
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  borderTop: `3px solid ${badgeColor}`,
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 2px rgba(60, 64, 67, 0.04)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                    <span
                      style={{
                        fontSize: '0.64rem',
                        fontWeight: 700,
                        color: badgeColor,
                        backgroundColor: badgeBg,
                        border: `1px solid ${badgeBorder}`,
                        padding: '2px 7px',
                        borderRadius: '999px',
                        textTransform: 'uppercase',
                      }}
                    >
                      {badgeText}
                    </span>
                    <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#1a73e8', fontVariantNumeric: 'tabular-nums' }}>
                      {doseText}
                    </span>
                  </div>

                  <h4 style={{ margin: '0 0 6px 0', fontSize: '0.96rem', fontWeight: 600, color: '#202124' }}>
                    {title}
                  </h4>

                  {formText && (
                    <div style={{ fontSize: '0.76rem', color: '#3c4043', marginBottom: '6px', lineHeight: 1.45 }}>
                      <strong>{isAr ? 'الصيغة النشطة:' : isEs ? 'Forma Activa:' : 'Active Form:'}</strong> {formText}
                    </div>
                  )}

                  {timingText && (
                    <div style={{ fontSize: '0.74rem', color: '#5f6368', marginBottom: '6px', lineHeight: 1.45 }}>
                      <strong>{isAr ? 'التوقيت:' : isEs ? 'Toma:' : 'Timing:'}</strong> {timingText}
                    </div>
                  )}

                  {avoidText && (
                    <div
                      style={{
                        fontSize: '0.72rem',
                        color: '#991b1b',
                        backgroundColor: '#fef2f2',
                        border: '1px solid #fecaca',
                        borderRadius: '5px',
                        padding: '5px 8px',
                        marginTop: '6px',
                        lineHeight: 1.4,
                      }}
                    >
                      <strong>{isAr ? 'تجنب:' : isEs ? 'Evitar:' : 'Avoid:'}</strong> {avoidText}
                    </div>
                  )}
                </div>

                <div style={{ borderTop: '1px solid #e8eaed', paddingTop: '8px', marginTop: '10px', fontSize: '0.72rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', color: '#5f6368' }}>
                  <span>{brandText || 'Clinical-grade OTC'}</span>
                  <span style={{ color: '#137333', fontWeight: 600 }}>
                    {isAr ? 'متوفر بالصيدليات' : isEs ? 'Disponible en Farmacia' : 'Widely Available OTC'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
