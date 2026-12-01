'use client';

import React from 'react';
import { TrendingDown, AlertTriangle, Ban, Coffee } from 'lucide-react';
import { tDna } from '@/utils/genomics/dnaPortalI18n';
import {
  translateDietTitleAr,
  translateTierLabelAr,
  AR_PLATE_STEPS,
} from '@/data/genomics/i18n/arClinicalCatalog';

function DonutGauge({ percent = 0, color = '#16a34a', size = 76 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - clamped / 100);
  const center = size / 2;

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: size >= 80 ? '1.1rem' : '0.96rem',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          color: '#202124',
        }}
      >
        {clamped}%
      </div>
    </div>
  );
}

/**
 * Chapter 1: Your DNA in Plain Language (5 Key Body Priorities + 24Genomics Diet & Rebound Matrix)
 * Luxury MedTech UI with calm clinical cards, distinct priority badges, and the 3-step biochemical eating order.
 */
export default function DnaPrioritiesSection({
  clinicalProfile,
  patientName,
  audienceMode = 'patient',
  language = 'en',
  arData = null,
}) {
  if (!clinicalProfile) return null;
  const isNutritionist = audienceMode === 'nutritionist';
  const isAr = language === 'ar';
  const ancestry = clinicalProfile.ancestralMetabolicProfile || {};
  const topAxes = (clinicalProfile.fiveClinicalAxes || []).slice(0, 3);
  const dietProfile = clinicalProfile.dietEffectivenessProfile || null;
  const reboundProfile = clinicalProfile.weightReboundProfile || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Executive 60-Second Ancestry × Nutrition Bridge (Calm GCP Clinical White Surface) */}
      <div
        className="dna-section-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '16px 20px',
          color: '#202124',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          <div>
            <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {isAr ? 'ملخص الجينات والأصول · نظرة في 60 ثانية' : 'ANCESTRY × NUTRITION BRIDGE · 60-SECOND SUMMARY'}
            </span>
            <h3 style={{ fontSize: '1.08rem', fontWeight: 600, margin: '2px 0 0 0', color: '#202124' }}>
              {isAr
                ? `قصتك الجينية المدمجة${patientName ? ` · ${patientName}` : ''}`
                : patientName ? `${patientName}'s Combined DNA Story` : 'Your Combined DNA Story'}
            </h3>
          </div>
          <span
            style={{
              fontSize: '0.70rem',
              fontWeight: 600,
              backgroundColor: isNutritionist ? '#e8f0fe' : '#f1f3f4',
              color: isNutritionist ? '#174ea6' : '#3c4043',
              border: `1px solid ${isNutritionist ? '#d2e3fc' : '#dadce0'}`,
              padding: '3px 10px',
              borderRadius: '999px'
            }}
          >
            {isAr
              ? (isNutritionist ? 'وضع الأخصائي · جميع المؤشرات' : 'وضع المريض · خطوات عملية')
              : (isNutritionist ? 'Nutritionist Mode · Full Biomarkers' : 'Patient Mode · Practical Actions')}
          </span>
        </div>

        {/* 2-Step Methodology Explainer (Why Ancestry First -> Then Nutrition) */}
        <div
          style={{
            backgroundColor: '#f8f9fa',
            border: '1px solid #e8eaed',
            borderInlineStart: '3px solid #1a73e8',
            borderRadius: '6px',
            padding: '9px 12px',
            marginBottom: '12px',
            fontSize: '0.75rem',
            lineHeight: 1.55,
            color: '#3c4043'
          }}
        >
          <strong style={{ color: '#1a73e8' }}>
            {isAr
              ? 'لماذا نحلل الأصول أولاً ثم التغذية: '
              : isNutritionist
                ? '2-Step Methodology (Ancestry → Nutrition): '
                : 'Why we test Ancestry first, then Nutrition: '}
          </strong>
          {isAr
            ? 'تحفظ جيناتك طبيعة البيئة التي تأقلم معها أسلافك، ثم تضبط تحاليل التغذية احتياجاتك الدقيقة من الفيتامينات والكربوهيدرات والدهون.'
            : isNutritionist
              ? 'Step 1 (Ancestry & Haplogroups) sets the evolutionary dietary baseline (A2 dairy tolerance, solar Vitamin D demand, oxidative heritage). Step 2 (Nutrition DNA) calibrates individual SNPs on top of that baseline for precision meal and supplement planning.'
              : 'Your genes remember where your ancestors thrived. Testing Ancestry first shows the foods your body evolved to digest best; testing Nutrition second fine-tunes your exact daily vitamins, carbs, and fats so your plan fits both your biology and your food culture.'}
        </div>

        <div className="gcp-odd-grid-scope">
          <div className="gcp-odd-grid--3">
            <div style={{ backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', borderRadius: '6px', padding: '11px 12px' }}>
              <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', marginBottom: '4px' }}>
                {isAr ? '1. الأصول الجينية ← التكيف الأيضي' : '1. Ancestral Origin → Adaptation'}
              </div>
              <div style={{ fontSize: '0.76rem', lineHeight: 1.5, color: '#3c4043' }}>
                {isAr
                  ? (arData?.clinicalSynthesisAr || ancestry.clinicalSynthesisEn)
                  : (ancestry.clinicalSynthesisEn || 'Combines your ancestral metabolic heritage with your active nutritional traits to personalize carbs, fats, and micronutrients.')}
              </div>
            </div>

            {topAxes.slice(0, 2).map((ax, idx) => {
              const arAx = isAr ? arData?.axes?.find((a) => a.id === ax.id) : null;
              return (
              <div key={ax.id || idx} style={{ backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', borderRadius: '6px', padding: '11px 12px' }}>
                <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {isAr ? `${idx + 2}. الأولوية: ${arAx?.titleAr || ax.titleEn}` : `${idx + 2}. Priority: ${ax.titleEn}`}
                </div>
                <div style={{ fontSize: '0.76rem', lineHeight: 1.5, color: '#3c4043' }}>
                  {isAr ? (arAx?.targetAr || arAx?.clinicalFindingAr || ax.proteinTargetEn || ax.clinicalFindingEn) : (ax.proteinTargetEn || ax.clinicalFindingEn)}
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recommended Diet Effectiveness & Weight Rebound Profile (100% 24Genomics Genotypes) */}
      {(dietProfile || reboundProfile) && (
        <div
          id="dna-diet-rebound-section"
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {tDna(language, 'dietKicker', isNutritionist ? '24GENOMICS NUTRITIONAL EFFICACY & REBOUND MODEL' : 'YOUR BEST DIET STRATEGY & WEIGHT MAINTENANCE')}
              </span>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
                {tDna(language, 'dietTitle', 'Genetic Diet Effectiveness (%) & Weight Rebound Risk')}
              </h3>
            </div>
            <span style={{ fontSize: '0.70rem', fontWeight: 600, color: '#3c4043', backgroundColor: '#f1f3f4', border: '1px solid #dadce0', padding: '4px 10px', borderRadius: '999px' }}>
              24Genomics Nutrition 2.0
            </span>
          </div>

          {dietProfile?.recommendedDiet && (
            <div
              style={{
                backgroundColor: '#e6f4ea',
                border: '1px solid #ceead6',
                borderInlineStart: '4px solid #1e8e3e',
                borderRadius: '6px',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 280px' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#137333', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' }}>
                  {isAr ? 'الخطة الغذائية الأنسب لجيناتك' : 'Recommended Nutritional Plan'}
                </div>
                <div style={{ fontSize: '1.0rem', fontWeight: 600, color: '#202124', marginBottom: '4px' }}>
                  {isAr
                    ? translateDietTitleAr(dietProfile.recommendedDiet.id, dietProfile.recommendedDiet.headline)
                    : dietProfile.recommendedDiet.headline}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                  {isAr
                    ? (arData?.recommendedDietRationaleAr || dietProfile.recommendedDiet.rationalePatient)
                    : isNutritionist
                      ? dietProfile.recommendedDiet.rationaleClinical
                      : dietProfile.recommendedDiet.rationalePatient}
                </div>
              </div>
              {dietProfile.recommendedDiet.avoidedDiet && (
                <div
                  className="dna-avoided-diet-box"
                  style={{
                    backgroundColor: '#ffffff',
                    border: `1px solid ${dietProfile.recommendedDiet.avoidedDiet.border}`,
                    borderRadius: '6px',
                    padding: '8px 12px',
                    minWidth: '175px',
                  }}
                >
                  <div style={{ fontSize: '0.65rem', fontWeight: 700, color: dietProfile.recommendedDiet.avoidedDiet.color, textTransform: 'uppercase' }}>
                    {isAr ? 'أقل تطابقاً وراثياً' : 'Lowest Genetic Match'}
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: '#202124', marginTop: '2px' }}>
                    {isAr
                      ? translateDietTitleAr(dietProfile.recommendedDiet.avoidedDiet.id, dietProfile.recommendedDiet.avoidedDiet.shortTitle)
                      : dietProfile.recommendedDiet.avoidedDiet.shortTitle}{' '}
                    <span className="dna-bidi-ltr">({dietProfile.recommendedDiet.avoidedDiet.scorePercent}%)</span>
                  </div>
                </div>
              )}
            </div>
          )}

          {dietProfile?.diets && (
            <div className="dna-even-grid-scope">
              <div className="dna-even-grid-4">
                {dietProfile.diets.map((diet) => (
                  <div
                    key={diet.id}
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #dadce0',
                      borderTop: `3px solid ${diet.color}`,
                      borderRadius: '8px',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '10px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <DonutGauge percent={diet.scorePercent} color={diet.color} size={72} />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ fontSize: '0.88rem', fontWeight: 600, color: '#202124', lineHeight: 1.25 }}>
                          {isAr ? translateDietTitleAr(diet.id, diet.title) : diet.title}
                        </div>
                        <span
                          style={{
                            display: 'inline-block',
                            marginTop: '5px',
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            color: diet.color,
                            backgroundColor: diet.bg,
                            border: `1px solid ${diet.border}`,
                            padding: '2px 7px',
                            borderRadius: '999px',
                          }}
                        >
                          {isAr ? translateTierLabelAr(diet.tierLabel) : diet.tierLabel}
                        </span>
                      </div>
                    </div>

                    <p style={{ margin: 0, fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.45 }}>
                      {isNutritionist ? diet.clinicalRationale : diet.patientSummary}
                    </p>

                    {isNutritionist && Array.isArray(diet.markers) && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', paddingTop: '6px', borderTop: '1px solid #e8eaed' }}>
                        {diet.markers.map((mk) => (
                          <span
                            key={mk.gene}
                            style={{
                              fontSize: '0.64rem',
                              fontFamily: 'monospace',
                              fontWeight: 600,
                              padding: '1px 5px',
                              borderRadius: '4px',
                              backgroundColor: '#f8f9fa',
                              border: '1px solid #dadce0',
                              color: '#3c4043',
                            }}
                          >
                            {mk.gene} {mk.genotype}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <style jsx>{`
                .dna-even-grid-scope {
                  container-type: inline-size;
                  width: 100%;
                  min-width: 0;
                }
                .dna-even-grid-4 {
                  display: grid;
                  grid-template-columns: repeat(4, minmax(0, 1fr));
                  gap: 12px;
                }
                @container (max-width: 960px) {
                  .dna-even-grid-4 {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                  }
                }
                @container (max-width: 540px) {
                  .dna-even-grid-4 {
                    grid-template-columns: minmax(0, 1fr);
                  }
                }
                @media (max-width: 640px) {
                  .dna-avoided-diet-box {
                    width: 100%;
                    min-width: 0 !important;
                  }
                }
              `}</style>
            </div>
          )}

          {reboundProfile && (
            <div
              style={{
                backgroundColor: '#f8f9fa',
                border: '1px solid #dadce0',
                borderInlineStart: `4px solid ${reboundProfile.color}`,
                borderRadius: '8px',
                padding: '16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
                gap: '16px',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
                  <DonutGauge percent={reboundProfile.riskPercent} color={reboundProfile.color} size={82} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <TrendingDown size={14} color={reboundProfile.color} />
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
                        {isAr ? 'الاستعداد الوراثي لاستعادة الوزن' : 'Weight Rebound Predisposition'}
                      </span>
                    </div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 600, fontVariantNumeric: 'tabular-nums', color: '#202124', marginTop: '2px' }}>
                      {isAr ? translateTierLabelAr(reboundProfile.tierLabel) : reboundProfile.tierLabel}{' '}
                      <span className="dna-bidi-ltr">({reboundProfile.riskPercent}%)</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#3c4043', marginTop: '4px', lineHeight: 1.5 }}>
                      {isAr
                        ? (arData?.reboundSummaryAr || reboundProfile.summaryPatient)
                        : isNutritionist
                          ? reboundProfile.summaryClinical
                          : reboundProfile.summaryPatient}
                    </div>
                  </div>
                </div>

                {/* 4-Tier Scale Meter */}
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', marginBottom: '4px' }}>
                    {[
                      { key: 'low', label: 'Low', color: '#1e8e3e' },
                      { key: 'medium_low', label: 'Moderate', color: '#1a73e8' },
                      { key: 'medium_high', label: 'Elevated', color: '#f29900' },
                      { key: 'high', label: 'High', color: '#ea4335' },
                    ].map((seg) => {
                      const active = reboundProfile.tier === seg.key;
                      return (
                        <div key={seg.key} style={{ textAlign: 'center' }}>
                          <div
                            style={{
                              height: active ? '8px' : '5px',
                              borderRadius: '4px',
                              backgroundColor: active ? seg.color : '#dadce0',
                              transition: 'all 0.2s ease',
                            }}
                          />
                          <div style={{ fontSize: '0.62rem', fontWeight: active ? 700 : 500, color: active ? seg.color : '#80868b', marginTop: '3px' }}>
                            {seg.label}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {isNutritionist && Array.isArray(reboundProfile.drivers) && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {reboundProfile.drivers.slice(0, 4).map((drv) => (
                      <span
                        key={drv.gene}
                        style={{
                          fontSize: '0.65rem',
                          fontFamily: 'monospace',
                          fontWeight: 600,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          backgroundColor: '#ffffff',
                          border: `1px solid ${drv.impactLevel === 'elevated' ? reboundProfile.border : '#dadce0'}`,
                          color: drv.impactLevel === 'elevated' ? reboundProfile.color : '#3c4043',
                        }}
                      >
                        {drv.gene} ({drv.genotype})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                  4-Step Anti-Rebound Maintenance Protocol
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {reboundProfile.antiReboundProtocol?.map((step, idx) => (
                    <div key={step.title} style={{ fontSize: '0.74rem', lineHeight: 1.4, color: '#3c4043' }}>
                      <strong style={{ color: '#202124' }}>{idx + 1}. {step.title}:</strong> {step.detail}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div style={{ fontSize: '0.68rem', color: '#5f6368', lineHeight: 1.4 }}>
            {dietProfile?.methodologyNote || 'Derived exclusively from 24Genomics Nutrition 2.0 genotypes.'}
          </div>
        </div>
      )}

      {/* 5 Genomic Axes Cards */}
      <div
        id="dna-axes-section"
        className="dna-section-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '20px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {tDna(language, 'prioritiesKicker', isNutritionist ? 'CHAPTER 1 · NUTRITIONIST INTELLIGENCE' : 'CHAPTER 1 · YOUR PERSONALIZED PRIORITIES')}
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
              {tDna(language, 'prioritiesTitle', 'The 5 Key Body Priorities')}
            </h3>
          </div>
          <span style={{ fontSize: '0.72rem', color: '#137333', backgroundColor: '#e6f4ea', padding: '4px 10px', borderRadius: '4px', border: '1px solid #ceead6', fontWeight: 600 }}>
            {isAr
              ? (isNutritionist ? '5 محاور أخصائي التغذية · SNPs' : '5 أولويات يومية · شرح مبسط')
              : (isNutritionist ? '5 Nutritionist Axes · CE-IVD SNPs' : '5 Daily Priorities · Plain English')}
          </span>
        </div>

        <div className="gcp-odd-grid-scope">
          <div className="gcp-odd-grid--5">
            {clinicalProfile.fiveClinicalAxes?.map((axis) => {
              const arAxis = isAr ? arData?.axes?.find((a) => a.id === axis.id) : null;
              const isHigh = axis.riskLevel.includes('HIGH') || axis.riskLevel.includes('SAFETY') || axis.riskLevel.includes('ACTIONABLE');
              const isMod = axis.riskLevel.includes('MODERATE');
              const gcpAccent = isHigh ? '#ea4335' : isMod ? '#f29900' : '#1e8e3e';
              const gcpBadgeBg = isHigh ? '#fce8e6' : isMod ? '#fef7e0' : '#e6f4ea';
              const gcpBadgeColor = isHigh ? '#c5221f' : isMod ? '#b06000' : '#137333';
              const gcpBadgeBorder = isHigh ? '#fad2cf' : isMod ? '#fde293' : '#ceead6';

              return (
                <div
                  key={axis.id}
                  style={{
                    backgroundColor: '#ffffff',
                    padding: '16px',
                    borderRadius: '6px',
                    border: '1px solid #dadce0',
                    borderInlineStart: `4px solid ${gcpAccent}`,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
                        {isAr ? `المحور ${axis.number} · ${arAxis?.titleAr || axis.titleEn}` : `Axis ${axis.number} · ${axis.titleEn}`}
                      </span>
                      <span
                        className="dna-bidi-ltr"
                        style={{
                          fontSize: '0.66rem',
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                          color: gcpBadgeColor,
                          backgroundColor: gcpBadgeBg,
                          border: `1px solid ${gcpBadgeBorder}`,
                          padding: '2px 7px',
                          borderRadius: '4px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {axis.riskLevel} ({axis.score}/100)
                      </span>
                    </div>
                    {isNutritionist && (
                      <div className="dna-bidi-ltr" style={{ fontSize: '0.70rem', color: '#5f6368', fontFamily: 'monospace', marginBottom: '8px' }}>
                        Genes / SNPs: {axis.keyGenes}
                      </div>
                    )}
                    <p style={{ margin: '0 0 10px 0', fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.55 }}>
                      {arAxis?.clinicalFindingAr || axis.clinicalFindingEn}
                    </p>
                    {/* Visual Score Bar */}
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ height: '6px', width: '100%', backgroundColor: '#e8eaed', borderRadius: '999px', overflow: 'hidden' }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${Math.min(100, Math.max(15, Number(axis.score || 60)))}%`,
                            backgroundColor: gcpAccent,
                            borderRadius: '999px',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid #f1f3f4', paddingTop: '10px', marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {(arAxis?.targetAr || axis.proteinTargetEn) && (
                      <div style={{ fontSize: '0.74rem', color: '#137333', backgroundColor: '#e6f4ea', borderInlineStart: '3px solid #1e8e3e', padding: '6px 10px', borderRadius: '4px' }}>
                        <strong>{isAr ? 'الهدف:' : 'Target:'}</strong> {arAxis?.targetAr || axis.proteinTargetEn}
                      </div>
                    )}
                    {axis.emotionalEatingProtocolEn && (
                      <div style={{ fontSize: '0.74rem', color: '#b06000', backgroundColor: '#fef7e0', borderInlineStart: '3px solid #f29900', padding: '6px 10px', borderRadius: '4px', lineHeight: 1.45 }}>
                        <strong>{isAr ? 'بدائل الدوبامين:' : 'Dopamine Swaps:'}</strong> {axis.emotionalEatingProtocolEn}
                      </div>
                    )}
                    {axis.criticalWarningEn && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.74rem', color: '#c5221f', backgroundColor: '#fce8e6', borderInlineStart: '3px solid #ea4335', padding: '6px 10px', borderRadius: '4px', fontWeight: 600, lineHeight: 1.45 }}>
                        <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{arAxis?.warningAr || axis.criticalWarningEn}</span>
                      </div>
                    )}
                    {axis.criticalToxicityAlertEn && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.74rem', color: '#c5221f', backgroundColor: '#fce8e6', borderInlineStart: '3px solid #ea4335', padding: '6px 10px', borderRadius: '4px', fontWeight: 600, lineHeight: 1.45 }}>
                        <Ban size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{axis.criticalToxicityAlertEn}</span>
                      </div>
                    )}
                    {axis.caffeineCutoffEn && (
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.74rem', color: '#b06000', backgroundColor: '#fef7e0', borderInlineStart: '3px solid #f29900', padding: '6px 10px', borderRadius: '4px', lineHeight: 1.45 }}>
                        <Coffee size={13} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{arAxis?.warningAr || axis.caffeineCutoffEn}</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* The 3-Step Genetic Plate Sequencing Protocol (GCP Linear Stepper List - Rule #70) */}
      {clinicalProfile.plateSequencing && (
        <div
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
              {isAr ? 'ترتيب الطبق الكيميائي الحيوي' : 'BIOCHEMICAL EATING ORDER'}
            </span>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#137333' }}>
              {isAr ? 'يخفض ارتفاع السكر بعد الأكل حتى 45%' : 'Blunts glucose spikes by up to 45%'}
            </span>
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 6px 0' }}>
            {isAr ? 'قاعدة ترتيب الطبق 1-2-3' : clinicalProfile.plateSequencing.titleEn}
          </h3>
          <p style={{ margin: '0 0 14px 0', fontSize: '0.80rem', color: '#5f6368', lineHeight: 1.5 }}>
            {isAr
              ? 'تناول مكونات وجبتك بهذا الترتيب الدقيق للتحكم في الإنسولين والشبع.'
              : clinicalProfile.plateSequencing.impactEn}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid #dadce0', borderRadius: '6px', overflow: 'hidden' }}>
            {clinicalProfile.plateSequencing.steps?.map((st, idx, arr) => {
              const arStep = isAr ? AR_PLATE_STEPS.find((s) => s.step === st.step) : null;
              return (
              <div
                key={st.step}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '14px',
                  padding: '12px 16px',
                  backgroundColor: '#ffffff',
                  borderBottom: idx < arr.length - 1 ? '1px solid #e8eaed' : 'none',
                }}
              >
                <span
                  className="dna-bidi-ltr"
                  style={{
                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    fontVariantNumeric: 'tabular-nums',
                    color: '#1a73e8',
                    backgroundColor: '#e8f0fe',
                    border: '1px solid #d2e3fc',
                    borderRadius: '4px',
                    padding: '3px 8px',
                    flexShrink: 0,
                    marginTop: '1px',
                  }}
                >
                  0{st.step}
                </span>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 600, color: '#202124', marginBottom: '3px' }}>
                    {arStep?.titleAr || st.titleEn}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5, marginBottom: '4px' }}>
                    <strong>{isAr ? 'أمثلة:' : 'Examples:'}</strong> {arStep?.examplesAr || st.examplesEn}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#5f6368', lineHeight: 1.45 }}>
                    <em>{isAr ? 'الفائدة الحيوية:' : 'Biochemical rationale:'}</em> {arStep?.rationaleAr || st.rationaleEn}
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
