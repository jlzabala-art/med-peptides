'use client';

import React from 'react';
import { Target, Zap, ShieldCheck, TrendingDown } from 'lucide-react';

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
          fontWeight: 800,
          color: '#0f172a',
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
export default function DnaPrioritiesSection({ clinicalProfile, patientName, sampleCode, audienceMode = 'patient' }) {
  if (!clinicalProfile) return null;
  const isNutritionist = audienceMode === 'nutritionist';
  const ancestry = clinicalProfile.ancestralMetabolicProfile || {};
  const topAxes = (clinicalProfile.fiveClinicalAxes || []).slice(0, 3);
  const dietProfile = clinicalProfile.dietEffectivenessProfile || null;
  const reboundProfile = clinicalProfile.weightReboundProfile || null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Executive 60-Second Ancestry × Nutrition Bridge (Calm GCP Clinical White Surface) */}
      <div
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          borderTop: '3px solid #0d9488',
          padding: '16px 20px',
          color: '#202124',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          <div>
            <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              ANCESTRY × NUTRITION BRIDGE · 60-SECOND SUMMARY
            </span>
            <h3 style={{ fontSize: '1.08rem', fontWeight: 600, margin: '2px 0 0 0', color: '#202124' }}>
              {patientName ? `${patientName}'s Combined DNA Story` : 'Your Combined DNA Story'}
            </h3>
          </div>
          <span
            style={{
              fontSize: '0.70rem',
              fontWeight: 600,
              backgroundColor: isNutritionist ? '#f0fdfa' : '#f8f9fa',
              color: isNutritionist ? '#0f766e' : '#3c4043',
              border: `1px solid ${isNutritionist ? '#99f6e4' : '#dadce0'}`,
              padding: '3px 10px',
              borderRadius: '999px'
            }}
          >
            {isNutritionist ? 'Nutritionist Mode · Full Biomarkers' : 'Patient Mode · Practical Actions'}
          </span>
        </div>

        {/* 2-Step Methodology Explainer (Why Ancestry First -> Then Nutrition) */}
        <div
          style={{
            backgroundColor: '#f8f9fa',
            border: '1px solid #e8eaed',
            borderLeft: '3px solid #1a73e8',
            borderRadius: '6px',
            padding: '9px 12px',
            marginBottom: '12px',
            fontSize: '0.75rem',
            lineHeight: 1.48,
            color: '#3c4043'
          }}
        >
          <strong style={{ color: '#1a73e8' }}>
            {isNutritionist
              ? '2-Step Methodology (Ancestry → Nutrition): '
              : 'Why we test Ancestry first, then Nutrition: '}
          </strong>
          {isNutritionist
            ? 'Step 1 (Ancestry & Haplogroups) sets the evolutionary dietary baseline (A2 dairy tolerance, solar Vitamin D demand, oxidative heritage). Step 2 (Nutrition DNA) calibrates individual SNPs on top of that baseline for precision meal and supplement planning.'
            : 'Your genes remember where your ancestors thrived. Testing Ancestry first shows the foods your body evolved to digest best; testing Nutrition second fine-tunes your exact daily vitamins, carbs, and fats so your plan fits both your biology and your food culture.'}
        </div>

        <div className="dna-story-grid">
          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e8eaed', borderRadius: '6px', padding: '11px 12px' }}>
            <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0f766e', textTransform: 'uppercase', marginBottom: '4px' }}>
              1. Ancestral Origin → Adaptation
            </div>
            <div style={{ fontSize: '0.76rem', lineHeight: 1.45, color: '#3c4043' }}>
              {ancestry.clinicalSynthesisEn || 'Combines your ancestral metabolic heritage with your active nutritional traits to personalize carbs, fats, and micronutrients.'}
            </div>
          </div>

          {topAxes.slice(0, 2).map((ax, idx) => (
            <div key={ax.id || idx} style={{ backgroundColor: '#f8fafc', border: '1px solid #e8eaed', borderRadius: '6px', padding: '11px 12px' }}>
              <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', marginBottom: '4px' }}>
                {idx + 2}. Priority: {ax.titleEn}
              </div>
              <div style={{ fontSize: '0.76rem', lineHeight: 1.45, color: '#3c4043' }}>
                {ax.proteinTargetEn || ax.clinicalFindingEn}
              </div>
            </div>
          ))}
        </div>

        <style jsx>{`
          .dna-story-grid {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 10px;
          }
          @media (max-width: 900px) {
            .dna-story-grid {
              grid-template-columns: minmax(0, 1fr);
            }
          }
        `}</style>
      </div>

      {/* Recommended Diet Effectiveness & Weight Rebound Profile (100% 24Genomics Genotypes) */}
      {(dietProfile || reboundProfile) && (
        <div
          id="dna-diet-rebound-section"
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
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isNutritionist ? '24GENOMICS NUTRITIONAL EFFICACY & REBOUND MODEL' : 'YOUR BEST DIET STRATEGY & WEIGHT MAINTENANCE'}
              </span>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
                Genetic Diet Effectiveness (%) & Weight Rebound Risk
              </h3>
            </div>
            <span style={{ fontSize: '0.70rem', fontWeight: 650, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', padding: '4px 10px', borderRadius: '999px' }}>
              24Genomics Nutrition 2.0 Genotypes
            </span>
          </div>

          {dietProfile?.recommendedDiet && (
            <div
              style={{
                background: 'linear-gradient(135deg, #f0fdf4 0%, #f0fdfa 100%)',
                border: '1px solid #86efac',
                borderLeft: '4px solid #16a34a',
                borderRadius: '8px',
                padding: '14px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ flex: '1 1 280px' }}>
                <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#15803d', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '3px' }}>
                  Recommended Nutritional Plan
                </div>
                <div style={{ fontSize: '1.0rem', fontWeight: 700, color: '#14532d', marginBottom: '4px' }}>
                  {dietProfile.recommendedDiet.headline}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#166534', lineHeight: 1.45 }}>
                  {isNutritionist
                    ? dietProfile.recommendedDiet.rationaleClinical
                    : dietProfile.recommendedDiet.rationalePatient}
                </div>
              </div>
              {dietProfile.recommendedDiet.avoidedDiet && (
                <div
                  style={{
                    backgroundColor: '#ffffff',
                    border: `1px solid ${dietProfile.recommendedDiet.avoidedDiet.border}`,
                    borderRadius: '8px',
                    padding: '8px 12px',
                    minWidth: '175px',
                  }}
                >
                  <div style={{ fontSize: '0.65rem', fontWeight: 750, color: dietProfile.recommendedDiet.avoidedDiet.color, textTransform: 'uppercase' }}>
                    Lowest Genetic Match
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 750, color: '#0f172a', marginTop: '2px' }}>
                    {dietProfile.recommendedDiet.avoidedDiet.shortTitle} ({dietProfile.recommendedDiet.avoidedDiet.scorePercent}%)
                  </div>
                </div>
              )}
            </div>
          )}

          {dietProfile?.diets && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(215px, 1fr))', gap: '12px' }}>
              {dietProfile.diets.map((diet) => (
                <div
                  key={diet.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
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
                      <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.25 }}>
                        {diet.title}
                      </div>
                      <span
                        style={{
                          display: 'inline-block',
                          marginTop: '5px',
                          fontSize: '0.66rem',
                          fontWeight: 750,
                          color: diet.color,
                          backgroundColor: diet.bg,
                          border: `1px solid ${diet.border}`,
                          padding: '2px 7px',
                          borderRadius: '999px',
                        }}
                      >
                        {diet.tierLabel}
                      </span>
                    </div>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.45 }}>
                    {isNutritionist ? diet.clinicalRationale : diet.patientSummary}
                  </p>

                  {isNutritionist && Array.isArray(diet.markers) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', paddingTop: '6px', borderTop: '1px solid #f1f5f9' }}>
                      {diet.markers.map((mk) => (
                        <span
                          key={mk.gene}
                          style={{
                            fontSize: '0.64rem',
                            fontFamily: 'monospace',
                            fontWeight: 600,
                            padding: '1px 5px',
                            borderRadius: '4px',
                            backgroundColor: '#f8fafc',
                            border: '1px solid #e2e8f0',
                            color: '#475569',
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
          )}

          {reboundProfile && (
            <div
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderLeft: `4px solid ${reboundProfile.color}`,
                borderRadius: '8px',
                padding: '16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '16px',
                alignItems: 'center',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <DonutGauge percent={reboundProfile.riskPercent} color={reboundProfile.color} size={82} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                      <TrendingDown size={14} color={reboundProfile.color} />
                      <span style={{ fontSize: '0.68rem', fontWeight: 750, color: '#64748b', textTransform: 'uppercase' }}>
                        Weight Rebound Predisposition
                      </span>
                    </div>
                    <div style={{ fontSize: '1.02rem', fontWeight: 750, color: '#0f172a', marginTop: '2px' }}>
                      {reboundProfile.tierLabel} ({reboundProfile.riskPercent}%)
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#475569', marginTop: '4px', lineHeight: 1.45 }}>
                      {isNutritionist ? reboundProfile.summaryClinical : reboundProfile.summaryPatient}
                    </div>
                  </div>
                </div>

                {/* 4-Tier Scale Meter */}
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px', marginBottom: '4px' }}>
                    {[
                      { key: 'low', label: 'Low', color: '#16a34a' },
                      { key: 'medium_low', label: 'Moderate', color: '#0d9488' },
                      { key: 'medium_high', label: 'Elevated', color: '#d97706' },
                      { key: 'high', label: 'High', color: '#dc2626' },
                    ].map((seg) => {
                      const active = reboundProfile.tier === seg.key;
                      return (
                        <div key={seg.key} style={{ textAlign: 'center' }}>
                          <div
                            style={{
                              height: active ? '8px' : '5px',
                              borderRadius: '4px',
                              backgroundColor: active ? seg.color : '#e2e8f0',
                              transition: 'all 0.2s ease',
                            }}
                          />
                          <div style={{ fontSize: '0.62rem', fontWeight: active ? 800 : 500, color: active ? seg.color : '#94a3b8', marginTop: '3px' }}>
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
                          fontWeight: 650,
                          padding: '2px 6px',
                          borderRadius: '4px',
                          backgroundColor: '#ffffff',
                          border: `1px solid ${drv.impactLevel === 'elevated' ? reboundProfile.border : '#e2e8f0'}`,
                          color: drv.impactLevel === 'elevated' ? reboundProfile.color : '#475569',
                        }}
                      >
                        {drv.gene} ({drv.genotype})
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px 14px' }}>
                <div style={{ fontSize: '0.70rem', fontWeight: 750, color: '#0f766e', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
                  4-Step Anti-Rebound Maintenance Protocol
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  {reboundProfile.antiReboundProtocol?.map((step, idx) => (
                    <div key={step.title} style={{ fontSize: '0.74rem', lineHeight: 1.4, color: '#334155' }}>
                      <strong style={{ color: '#0f172a' }}>{idx + 1}. {step.title}:</strong> {step.detail}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.4 }}>
            {dietProfile?.methodologyNote || 'Derived exclusively from 24Genomics Nutrition 2.0 genotypes.'}
          </div>
        </div>
      )}

      {/* 5 Genomic Axes Cards */}
      <div
        id="dna-axes-section"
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
              {isNutritionist ? 'CHAPTER 1 · NUTRITIONIST INTELLIGENCE' : 'CHAPTER 1 · YOUR PERSONALIZED PRIORITIES'}
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
              The 5 Key Body Priorities
            </h3>
          </div>
          <span style={{ fontSize: '0.72rem', color: '#137333', backgroundColor: '#e6f4ea', padding: '4px 10px', borderRadius: '4px', border: '1px solid #ceead6', fontWeight: 600 }}>
            {isNutritionist ? '5 Nutritionist Axes · CE-IVD SNPs' : '5 Daily Priorities · Plain English'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '12px' }}>
          {clinicalProfile.fiveClinicalAxes?.map((axis) => {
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
                  borderLeft: `4px solid ${gcpAccent}`,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 1px 2px rgba(60,64,67,0.04)',
                  transition: 'all 0.15s ease'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 600, color: '#202124' }}>
                      Axis {axis.number} · {axis.titleEn}
                    </span>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 700,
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
                    <div style={{ fontSize: '0.70rem', color: '#5f6368', fontFamily: 'monospace', marginBottom: '8px' }}>
                      Genes / SNPs: {axis.keyGenes}
                    </div>
                  )}
                  <p style={{ margin: '0 0 10px 0', fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                    {axis.clinicalFindingEn}
                  </p>
                  {/* Visual Score Bar */}
                  <div style={{ marginBottom: '10px' }}>
                    <div style={{ height: '6px', width: '100%', backgroundColor: '#f1f5f9', borderRadius: '999px', overflow: 'hidden' }}>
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
                  {axis.proteinTargetEn && (
                    <div style={{ fontSize: '0.74rem', color: '#137333', backgroundColor: '#e6f4ea', borderLeft: '3px solid #1e8e3e', padding: '6px 10px', borderRadius: '0 4px 4px 0' }}>
                      <strong>Target:</strong> {axis.proteinTargetEn}
                    </div>
                  )}
                  {axis.emotionalEatingProtocolEn && (
                    <div style={{ fontSize: '0.74rem', color: '#7a3e00', backgroundColor: '#fef7e0', borderLeft: '3px solid #f29900', padding: '6px 10px', borderRadius: '0 4px 4px 0', lineHeight: 1.45 }}>
                      <strong>Dopamine Swaps:</strong> {axis.emotionalEatingProtocolEn}
                    </div>
                  )}
                  {axis.criticalWarningEn && (
                    <div style={{ fontSize: '0.74rem', color: '#c5221f', backgroundColor: '#fce8e6', borderLeft: '3px solid #ea4335', padding: '6px 10px', borderRadius: '0 4px 4px 0', fontWeight: 600, lineHeight: 1.45 }}>
                      ⚠️ {axis.criticalWarningEn}
                    </div>
                  )}
                  {axis.criticalToxicityAlertEn && (
                    <div style={{ fontSize: '0.74rem', color: '#c5221f', backgroundColor: '#fce8e6', borderLeft: '3px solid #ea4335', padding: '6px 10px', borderRadius: '0 4px 4px 0', fontWeight: 600, lineHeight: 1.45 }}>
                      🚫 {axis.criticalToxicityAlertEn}
                    </div>
                  )}
                  {axis.caffeineCutoffEn && (
                    <div style={{ fontSize: '0.74rem', color: '#7a3e00', backgroundColor: '#fef7e0', borderLeft: '3px solid #f29900', padding: '6px 10px', borderRadius: '0 4px 4px 0', lineHeight: 1.45 }}>
                      ☕ {axis.caffeineCutoffEn}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* The 3-Step Genetic Plate Sequencing Protocol */}
      {clinicalProfile.plateSequencing && (
        <div
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            padding: '20px',
            boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, backgroundColor: '#e8f0fe', color: '#1a73e8', border: '1px solid #d2e3fc', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
              BIOCHEMICAL EATING ORDER
            </span>
            <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#137333' }}>
              ✓ Blunts glucose spikes by up to 45%
            </span>
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 6px 0' }}>
            {clinicalProfile.plateSequencing.titleEn}
          </h3>
          <p style={{ margin: '0 0 14px 0', fontSize: '0.80rem', color: '#5f6368', lineHeight: 1.5 }}>
            {clinicalProfile.plateSequencing.impactEn}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
            {clinicalProfile.plateSequencing.steps?.map((st) => (
              <div key={st.step} style={{ backgroundColor: '#f0fdfa', border: '1px solid #5eead4', borderRadius: '10px', padding: '1.25rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ width: '24px', height: '24px', borderRadius: '50%', backgroundColor: '#0d9488', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.78rem', fontWeight: 850 }}>
                    {st.step}
                  </span>
                  <strong style={{ fontSize: '0.88rem', color: '#0f766e' }}>{st.titleEn}</strong>
                </div>
                <p style={{ margin: '0 0 8px 0', fontSize: '0.80rem', color: '#134e4a', lineHeight: 1.5 }}>
                  <strong>Examples:</strong> {st.examplesEn}
                </p>
                <div style={{ fontSize: '0.74rem', color: '#0f766e', borderTop: '1px solid #ccfbf1', paddingTop: '6px' }}>
                  <em>Biochemical rationale:</em> {st.rationaleEn}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
