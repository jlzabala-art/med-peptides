'use client';

import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Info,
  Cpu,
  Sparkles,
  Scale,
  Droplets,
  HeartPulse,
  Wheat,
  Activity,
  Dumbbell,
  Shield,
  Ban,
} from 'lucide-react';

const DOMAIN_ICONS = {
  weight_morphology: Scale,
  fat_metabolism: Droplets,
  lipid_metabolism: HeartPulse,
  carbohydrate_metabolism: Wheat,
  glucose_metabolism: Activity,
  exercise_efficacy: Dumbbell,
  cellular_defense: Shield,
  intolerances: Ban,
};

function MiniDonutGauge({ percent = 50, color = '#1a73e8', size = 46 }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)));
  const sw = 5;
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - clamped / 100);
  const c = size / 2;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={c} cy={c} r={r} fill="none" stroke="#e2e8f0" strokeWidth={sw} />
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={sw}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${c} ${c})`}
        />
      </svg>
      <div
        className="dna-bidi-ltr"
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '0.66rem',
          fontWeight: 800,
          color: '#202124',
        }}
      >
        {clamped}%
      </div>
    </div>
  );
}

function MetabolicRadarSvg({ domains = [], language = 'en' }) {
  if (!domains || domains.length < 3) return null;
  const isAr = language === 'ar';
  const isEs = language === 'es';
  const size = 280;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 88;
  const n = domains.length;
  const angleFor = (idx) => -Math.PI / 2 + (idx * 2 * Math.PI) / n;

  const shortLabel = (d) => {
    const raw = isAr ? d.titleAr : isEs ? (d.titleEs || d.title) : d.title;
    return String(raw || '').split(' ')[0].slice(0, 14);
  };

  const ringLevels = [25, 50, 75, 100];
  const dataPoints = domains.map((d, idx) => {
    const a = angleFor(idx);
    const r = (Math.max(8, Math.min(100, d.scorePercent || 0)) / 100) * maxR;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), color: d.color, score: d.scorePercent };
  });
  const polyStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '16px', backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', borderRadius: '8px', padding: '12px 16px' }}>
      <svg width="260" height="250" viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: '100%', height: 'auto', flexShrink: 0 }}>
        {ringLevels.map((lvl) => {
          const r = (lvl / 100) * maxR;
          const pts = domains
            .map((_, idx) => {
              const a = angleFor(idx);
              return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
            })
            .join(' ');
          return <polygon key={lvl} points={pts} fill="none" stroke="#dadce0" strokeWidth={lvl === 50 ? 1.1 : 0.7} strokeDasharray={lvl === 50 ? '3 2' : undefined} />;
        })}
        {domains.map((d, idx) => {
          const a = angleFor(idx);
          const x2 = cx + maxR * Math.cos(a);
          const y2 = cy + maxR * Math.sin(a);
          const lx = cx + (maxR + 24) * Math.cos(a);
          const ly = cy + (maxR + 18) * Math.sin(a);
          return (
            <g key={d.id}>
              <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#dadce0" strokeWidth="0.7" />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="8.8"
                fontWeight="700"
                fill="#3c4043"
              >
                {shortLabel(d)}
              </text>
            </g>
          );
        })}
        <polygon points={polyStr} fill="rgba(26, 115, 232, 0.16)" stroke="#1a73e8" strokeWidth="2" />
        {dataPoints.map((pt, i) => (
          <circle key={i} cx={pt.x} cy={pt.y} r="4.2" fill={pt.color} stroke="#ffffff" strokeWidth="1.5" />
        ))}
      </svg>

      <div style={{ flex: '1 1 220px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase' }}>
          {isAr ? 'خريطة الرادار الأيضي (8 محاور)' : isEs ? 'Radar Metabólico de 8 Ejes (24Genomics)' : '8-Axis Metabolic Radar Shape (24Genomics)'}
        </div>
        <div style={{ fontSize: '0.74rem', color: '#3c4043', lineHeight: 1.5 }}>
          {isAr
            ? 'كلما اتجهت النقطة نحو الخارج (أخضر ≥70%) زادت قوتك الوراثية؛ النقاط القريبة من المركز (برتقالي/أحمر <50%) هي مناطق الأولوية القصوى.'
            : isEs
            ? 'Cuanto más hacia el exterior (verde ≥70%), mayor es tu ventaja genética; los vértices cercanos al centro (ámbar/rojo <50%) señalan tus prioridades de acción.'
            : 'Points closer to the outer ring (green >=70%) reflect genetic strengths; vertices nearer the center (amber/red <50%) highlight your highest-leverage priorities.'}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px', fontSize: '0.66rem', fontWeight: 600 }}>
          <span style={{ color: '#137333' }}>● {isAr ? 'مواتٍ ≥70%' : isEs ? 'Favorable ≥70%' : 'Favorable >=70%'}</span>
          <span style={{ color: '#0d9488' }}>● {isAr ? 'متوازن 50-69%' : isEs ? 'Equilibrado 50-69%' : 'Balanced 50-69%'}</span>
          <span style={{ color: '#d97706' }}>● {isAr ? 'انتباه 35-49%' : isEs ? 'Atención 35-49%' : 'Attention 35-49%'}</span>
          <span style={{ color: '#c5221f' }}>● {isAr ? 'أولوية <35%' : isEs ? 'Prioridad <35%' : 'Priority <35%'}</span>
        </div>
      </div>
    </div>
  );
}

const COVERAGE_META = {
  direct: { label: '24G DIRECT', color: '#137333', bg: '#e6f4ea', border: '#ceead6' },
  gsa24_raw: { label: 'GSA-24 RAW', color: '#174ea6', bg: '#e8f0fe', border: '#d2e3fc' },
  proxy: { label: '24G PROXY', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' },
  not_in_pdf: { label: 'PENDING GSA-24 RAW', color: '#5f6368', bg: '#f1f3f4', border: '#dadce0' },
};

/**
 * Interactive 24Genomics 8-Domain Genetic Results Overview
 * (Domain 9 — 5-Diet Effectiveness — renders in the dedicated Diet & Rebound block above).
 * Strictly powered by 24Genomics Nutrition 2.0 PDF genotypes with seamless GSA-24 RAW auto-upgrade.
 */
export default function DnaGeneticOverviewSection({
  clinicalProfile,
  audienceMode = 'patient',
  language = 'en',
}) {
  const overview = clinicalProfile?.nutrigenOverview24g;
  const isNutritionist = audienceMode === 'nutritionist';
  const isAr = language === 'ar';
  const isEs = language === 'es';

  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'attention' | 'favorable'
  const [expandedIds, setExpandedIds] = useState(() => new Set(['weight_morphology', 'lipid_metabolism', 'glucose_metabolism', 'intolerances']));

  if (!overview || !Array.isArray(overview.overviewDomains) || overview.overviewDomains.length === 0) {
    return null;
  }

  const toggleDomain = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const expandAll = () => {
    setExpandedIds(new Set(overview.overviewDomains.map((d) => d.id)));
  };

  const collapseAll = () => {
    setExpandedIds(new Set());
  };

  const filteredDomains = overview.overviewDomains.filter((d) => {
    if (filterMode === 'attention') return d.scorePercent < 50;
    if (filterMode === 'favorable') return d.scorePercent >= 70;
    return true;
  });

  const gsa = overview.gsa24Readiness || {};

  return (
    <div
      id="dna-genetic-overview-section"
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
      {/* Header Row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isAr
              ? 'نظرة شاملة على النتائج الجينية · 24Genomics Nutrition 2.0'
              : isEs
              ? 'RESUMEN DE RESULTADOS GENÉTICOS · 8 DOMINIOS 24GENOMICS'
              : '24GENOMICS GENETIC RESULTS OVERVIEW · 8 METABOLIC & INTOLERANCE DOMAINS'}
          </span>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr
              ? 'ملف الاستعدادات الأيضية والدهون والجلوكوز والتحمل الغذائي'
              : isEs
              ? 'Perfil Completo de Peso, Lípidos, Glucosa, Ejercicio e Intolerancias'
              : 'Complete Metabolic, Lipid, Glucose, Exercise & Intolerance Profile'}
          </h3>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '0.68rem',
              fontWeight: 600,
              color: gsa.hasRawData ? '#174ea6' : '#3c4043',
              backgroundColor: gsa.hasRawData ? '#e8f0fe' : '#f1f3f4',
              border: `1px solid ${gsa.hasRawData ? '#d2e3fc' : '#dadce0'}`,
              padding: '4px 10px',
              borderRadius: '999px',
            }}
          >
            <Cpu size={12} />
            {isAr
              ? overview.dataSourceLabelAr
              : isEs
              ? (overview.dataSourceLabelEs || overview.dataSourceLabel)
              : overview.dataSourceLabel}
          </span>
        </div>
      </div>

      {/* Filter & Expand Controls Bar (Monochrome GCP Buttons) */}
      <div className="dna-ov-controls" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {[
            {
              id: 'all',
              label: isAr
                ? `الكل (${overview.overviewDomains.length})`
                : isEs
                ? `Todos (${overview.overviewDomains.length})`
                : `All Domains (${overview.overviewDomains.length})`,
            },
            {
              id: 'attention',
              label: isAr
                ? 'أولويات تحتاج عناية'
                : isEs
                ? 'Prioridad (<50%)'
                : 'Priority Focus (<50%)',
            },
            {
              id: 'favorable',
              label: isAr
                ? 'مواتٍ وراثياً'
                : isEs
                ? 'Favorable (>=70%)'
                : 'Favorable (>=70%)',
            },
          ].map((tab) => {
            const active = filterMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className="dna-ov-touch-btn"
                onClick={() => setFilterMode(tab.id)}
                style={{
                  fontSize: '0.72rem',
                  fontWeight: active ? 600 : 500,
                  padding: '6px 12px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? '#1a73e8' : '#dadce0'}`,
                  backgroundColor: active ? '#e8f0fe' : '#ffffff',
                  color: active ? '#174ea6' : '#3c4043',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="dna-ov-touch-btn"
            onClick={expandAll}
            style={{
              fontSize: '0.70rem',
              fontWeight: 500,
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #dadce0',
              backgroundColor: '#ffffff',
              color: '#5f6368',
              cursor: 'pointer',
            }}
          >
            {isAr ? 'توسيع الكل' : isEs ? 'Expandir todo' : 'Expand All'}
          </button>
          <button
            type="button"
            className="dna-ov-touch-btn"
            onClick={collapseAll}
            style={{
              fontSize: '0.70rem',
              fontWeight: 500,
              padding: '6px 10px',
              borderRadius: '6px',
              border: '1px solid #dadce0',
              backgroundColor: '#ffffff',
              color: '#5f6368',
              cursor: 'pointer',
            }}
          >
            {isAr ? 'طي الكل' : isEs ? 'Contraer todo' : 'Collapse All'}
          </button>
        </div>
      </div>

      {/* 8-Axis Metabolic Radar Chart (#3) */}
      <MetabolicRadarSvg domains={overview.overviewDomains} language={language} />

      {/* 8-Domain Grid (1 col mobile -> 2 cols laptop/desktop) */}
      <div className="dna-ov-grid">
        {filteredDomains.map((dom) => {
          const isOpen = expandedIds.has(dom.id);
          const visibleSubTraits = (dom.subTraits || []).filter((st) => isNutritionist || !st.notTested);
          const domTierLabel = isAr ? dom.tierLabelAr : isEs ? (dom.tierLabelEs || dom.tierLabel) : dom.tierLabel;
          const domSummary = isAr
            ? (dom.summaryPatientAr || dom.summaryPatient)
            : isEs
            ? (isNutritionist ? (dom.summaryClinicalEs || dom.summaryPatientEs || dom.summaryClinical) : (dom.summaryPatientEs || dom.summaryPatient))
            : (isNutritionist ? dom.summaryClinical : dom.summaryPatient);
          const DomIcon = DOMAIN_ICONS[dom.id] || Activity;

          return (
            <div
              key={dom.id}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderInlineStart: `4px solid ${dom.color}`,
                borderRadius: '8px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                minWidth: 0,
              }}
            >
              {/* Domain Card Header (clickable accordion trigger with Circular DonutGauge + Icon) */}
              <button
                type="button"
                onClick={() => toggleDomain(dom.id)}
                style={{
                  width: '100%',
                  minHeight: '44px',
                  textAlign: 'start',
                  backgroundColor: '#f8f9fa',
                  border: 'none',
                  borderBottom: isOpen ? '1px solid #e8eaed' : 'none',
                  padding: '12px 14px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flex: '1 1 190px' }}>
                    <MiniDonutGauge percent={dom.scorePercent} color={dom.color} size={46} />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginBottom: '2px' }}>
                        <DomIcon size={13} color={dom.color} style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
                          {isAr ? `المجال ${dom.number}` : isEs ? `Dominio ${dom.number}` : `Domain ${dom.number}`}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.90rem', fontWeight: 600, color: '#202124', lineHeight: 1.25, display: 'block' }}>
                        {isAr ? dom.titleAr : isEs ? (dom.titleEs || dom.title) : dom.title}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                    <span
                      style={{
                        fontSize: '0.64rem',
                        fontWeight: 700,
                        color: dom.color,
                        backgroundColor: dom.bg,
                        border: `1px solid ${dom.border}`,
                        padding: '2px 8px',
                        borderRadius: '999px',
                      }}
                    >
                      {domTierLabel}
                    </span>
                    {isOpen ? <ChevronUp size={15} color="#5f6368" /> : <ChevronDown size={15} color="#5f6368" />}
                  </div>
                </div>

                <div style={{ fontSize: '0.74rem', color: '#5f6368', lineHeight: 1.45 }}>
                  {domSummary}
                </div>

                {/* #2 Scientific Evidence Level + Genetics vs Lifestyle Weight Strip */}
                {(dom.evidenceLabel || dom.geneticsWeightPct) && (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', paddingTop: '4px', borderTop: '1px dashed #e2e8f0', width: '100%' }}>
                    <span
                      style={{
                        fontSize: '0.61rem',
                        fontWeight: 700,
                        color: dom.evidenceTier === 'high' ? '#137333' : '#174ea6',
                        backgroundColor: dom.evidenceTier === 'high' ? '#e6f4ea' : '#e8f0fe',
                        border: `1px solid ${dom.evidenceTier === 'high' ? '#ceead6' : '#d2e3fc'}`,
                        padding: '1px 6px',
                        borderRadius: '4px',
                      }}
                    >
                      {isAr ? (dom.evidenceLabelAr || dom.evidenceLabel) : isEs ? (dom.evidenceLabelEs || dom.evidenceLabel) : dom.evidenceLabel}
                    </span>
                    <span style={{ fontSize: '0.62rem', fontWeight: 600, color: '#5f6368' }}>
                      {isAr
                        ? `التأثير: ~${dom.geneticsWeightPct || 30}% جينات · ~${dom.lifestyleWeightPct || 70}% عاداتك`
                        : isEs
                        ? `Peso: ~${dom.geneticsWeightPct || 30}% Genética · ~${dom.lifestyleWeightPct || 70}% Hábitos`
                        : `Impact: ~${dom.geneticsWeightPct || 30}% Genetics · ~${dom.lifestyleWeightPct || 70}% Lifestyle`}
                    </span>
                  </div>
                )}
              </button>

              {/* Expanded Sub-Traits List */}
              {isOpen && (
                <div style={{ padding: '10px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {visibleSubTraits.map((st) => {
                    const cov = COVERAGE_META[st.coverage] || COVERAGE_META.direct;
                    const stLabel = isAr ? (st.labelAr || st.label) : isEs ? (st.labelEs || st.label) : st.label;
                    const stTier = isAr ? (st.tierLabelAr || st.tierLabel) : isEs ? (st.tierLabelEs || st.tierLabel) : st.tierLabel;
                    const stNote = isAr
                      ? (st.patientNoteAr || st.patientNote)
                      : isEs
                      ? (isNutritionist ? (st.clinicalNoteEs || st.patientNoteEs || st.clinicalNote) : (st.patientNoteEs || st.patientNote))
                      : (isNutritionist ? st.clinicalNote : st.patientNote);
                    const stDisclaimer = isAr
                      ? (st.clinicalDisclaimerAr || st.clinicalDisclaimer)
                      : isEs
                      ? (st.clinicalDisclaimerEs || st.clinicalDisclaimer)
                      : st.clinicalDisclaimer;
                    return (
                      <div
                        key={st.id}
                        style={{
                          padding: '8px 10px',
                          borderRadius: '6px',
                          backgroundColor: st.notTested ? '#f8f9fa' : '#ffffff',
                          border: `1px solid ${st.notTested ? '#e8eaed' : '#eceff1'}`,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '4px',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '7px', minWidth: 0, flexWrap: 'wrap' }}>
                            <span
                              style={{
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: st.color,
                                flexShrink: 0,
                              }}
                            />
                            <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#202124' }}>
                              {stLabel}
                            </span>
                            {st.is24gBonus && (
                              <span
                                style={{
                                  fontSize: '0.58rem',
                                  fontWeight: 700,
                                  color: '#174ea6',
                                  backgroundColor: '#e8f0fe',
                                  border: '1px solid #d2e3fc',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                }}
                              >
                                24G BONUS
                              </span>
                            )}
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0, flexWrap: 'wrap' }}>
                            {isNutritionist && (
                              <span
                                style={{
                                  fontSize: '0.58rem',
                                  fontWeight: 700,
                                  color: cov.color,
                                  backgroundColor: cov.bg,
                                  border: `1px solid ${cov.border}`,
                                  padding: '1px 6px',
                                  borderRadius: '4px',
                                }}
                              >
                                {cov.label}
                              </span>
                            )}
                            <span
                              className="dna-bidi-ltr"
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                fontVariantNumeric: 'tabular-nums',
                                color: st.color,
                              }}
                            >
                              {st.notTested
                                ? (isAr ? 'بانتظار RAW' : isEs ? 'Pendiente RAW' : 'Not in PDF')
                                : `${st.scorePercent}% · ${stTier}`}
                            </span>
                          </div>
                        </div>

                        <div style={{ fontSize: '0.72rem', color: '#3c4043', lineHeight: 1.45, paddingInlineStart: '15px' }}>
                          {stNote}
                        </div>

                        {stDisclaimer && (
                          <div
                            style={{
                              marginTop: '2px',
                              marginInlineStart: '15px',
                              padding: '5px 8px',
                              borderRadius: '4px',
                              backgroundColor: '#fffbeb',
                              border: '1px solid #fde68a',
                              fontSize: '0.68rem',
                              color: '#92400e',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '5px',
                            }}
                          >
                            <Info size={12} style={{ marginTop: '1px', flexShrink: 0 }} />
                            <span>{stDisclaimer}</span>
                          </div>
                        )}

                        {isNutritionist && Array.isArray(st.markers) && st.markers.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', paddingInlineStart: '15px', marginTop: '2px' }}>
                            {st.markers.map((mk, i) => (
                              <span
                                key={`${st.id}-mk-${i}`}
                                className="dna-bidi-ltr"
                                style={{
                                  fontSize: '0.62rem',
                                  fontFamily: 'monospace',
                                  fontWeight: 600,
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  backgroundColor: '#f8f9fa',
                                  border: '1px solid #dadce0',
                                  color: '#3c4043',
                                }}
                              >
                                {mk}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Transparency & Illumina GSA-24 RAW Readiness Footer */}
      <div
        style={{
          backgroundColor: '#f8f9fa',
          border: '1px solid #e8eaed',
          borderInlineStart: '3px solid #1a73e8',
          borderRadius: '6px',
          padding: '11px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
          fontSize: '0.72rem',
          color: '#3c4043',
          lineHeight: 1.5,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700, color: '#202124' }}>
          {gsa.hasRawData ? <ShieldCheck size={14} color="#1e8e3e" /> : <Sparkles size={14} color="#1a73e8" />}
          <span>
            {isAr
              ? (gsa.hasRawData
                  ? `24Genomics Nutrition 2.0 + ملف RAW GSA-24 نشط (${gsa.detectedRsIdCount} rsID)`
                  : 'مصدر البيانات الحصري: 24Genomics Nutrition 2.0 · جاهز للترقية بملف RAW GSA-24')
              : isEs
              ? (gsa.hasRawData
                  ? `24Genomics Nutrition 2.0 + Illumina GSA-24 RAW Activo (${gsa.detectedRsIdCount} rsIDs)`
                  : '100% 24Genomics Nutrition 2.0 · Arquitectura Lista para Actualización RAW Illumina GSA-24')
              : gsa.hasRawData
              ? `24Genomics Nutrition 2.0 + Illumina GSA-24 RAW Active (${gsa.detectedRsIdCount} rsIDs)`
              : '100% 24Genomics Nutrition 2.0 · Architecture Ready for Illumina GSA-24 RAW Upgrade'}
          </span>
        </div>
        <div>
          {isAr
            ? 'جميع النتائج الأيضية والدهون والجلوكوز والتمارين والدفاع الخلوي والتحمل الغذائي أعلاه مستخلصة حصرياً من بياناتك الوراثية في 24Genomics Nutrition 2.0 دون استخدام أي بيانات خارجية.'
            : isEs
            ? (isNutritionist
                ? `Cada puntuación y gen procede estrictamente de datos 24Genomics. ${
                    gsa.hasRawData
                      ? `RAW GSA-24 desbloqueado: ${(gsa.unlockedCapabilities || []).join(', ')}.`
                      : `Auto-desbloqueo al adjuntar RAW GSA-24: ${(gsa.pendingCapabilities || []).join(' · ')}.`
                  }`
                : 'Todas las puntuaciones de metabolismo, lípidos, glucosa, ejercicio, defensa celular e intolerancias proceden exclusivamente de tu panel de ADN 24Genomics Nutrition 2.0.')
            : isNutritionist
            ? `Every score and gene above comes strictly from 24Genomics data. ${
                gsa.hasRawData
                  ? `GSA-24 RAW unlocked: ${(gsa.unlockedCapabilities || []).join(', ')}.`
                  : `Pending GSA-24 RAW auto-upgrade: ${(gsa.pendingCapabilities || []).join(' · ')}.`
              }`
            : 'All metabolic, lipid, glucose, exercise, cellular defense, and intolerance scores above come exclusively from your 24Genomics Nutrition 2.0 DNA panel.'}
        </div>
      </div>

      <style jsx>{`
        .dna-ov-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 820px) {
          .dna-ov-grid {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 640px) {
          .dna-ov-touch-btn {
            min-height: 40px;
            padding: 8px 12px !important;
          }
        }
      `}</style>
    </div>
  );
}
