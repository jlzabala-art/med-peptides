'use client';

import React from 'react';
import {
  Activity,
  ArrowDown,
  ArrowRight,
  Brain,
  Building2,
  Calendar,
  Check,
  Dna,
  Droplets,
  Microscope,
  Minus,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';

/**
 * EternaEcosystemInfographics
 * ─────────────────────────────────────────────────────────────────────────────
 * Atlas-style visual infographics for `/eterna` (minimal text, zero duplication):
 *   - 'stats'    : 4-metric KPI strip (Function Health style)
 *   - 'flow'     : 3-step visual data flow diagram
 *   - 'map'      : Interactive 4-Layer Architecture Map
 *   - 'compare'  : Single unified comparison + included matrix (DataTable)
 *   - 'timeline' : 12-Month Longevity Journey (shown only on ETERNAi 360)
 */
export default function EternaEcosystemInfographics({
  lang = 'en',
  activeModuleId = 'dna',
  onSelectModule = null,
  section = 'all', // 'all' | 'stats' | 'flow' | 'map' | 'compare' | 'timeline'
}) {
  const isEs = lang === 'es';
  const showStats = section === 'all' || section === 'stats';
  const showFlow = section === 'all' || section === 'flow';
  const showBeforeAfter = section === 'all' || section === 'beforeAfter';
  const showProfiles = section === 'all' || section === 'profiles';
  const showMap = section === 'all' || section === 'map';
  const showCompare = section === 'all' || section === 'compare';
  const showTimeline = section === 'all' || section === 'timeline';

  const pick = (modId, varId = null) => {
    if (typeof onSelectModule === 'function') {
      onSelectModule(modId, varId);
    }
  };

  const layers = [
    {
      num: '01',
      title: isEs ? 'BASE FIJA · 1 VEZ EN LA VIDA' : 'FIXED BASELINE · ONCE IN A LIFETIME',
      accent: '#7c3aed',
      bg: '#f5f3ff',
      border: '#ddd6fe',
      nodes: [
        { id: 'dna', varId: 'gen-age', icon: Dna, label: 'GEN age (DNA)', sub: isEs ? 'Saliva · ~700k variantes · .TXT' : 'Saliva · ~700k variants · .TXT' },
        { id: 'dna', varId: 'exome', icon: Microscope, label: isEs ? 'Exoma Completo (B2B)' : 'Whole Exome (B2B)', sub: isEs ? 'Regiones codificantes' : 'Coding DNA regions' },
      ],
    },
    {
      num: '02',
      title: isEs ? 'FOTOS DINÁMICAS · CADA 6–12 MESES' : 'DYNAMIC SNAPSHOTS · EVERY 6–12 MONTHS',
      accent: '#0284c7',
      bg: '#f0f9ff',
      border: '#bae6fd',
      nodes: [
        { id: 'proage', icon: Activity, label: 'ProAge™ (Bio Age)', sub: isEs ? '5 sistemas proteómicos' : '5 proteomic organ clocks' },
        { id: 'agescan', varId: '48', icon: Droplets, label: 'AgeScan (35 / 48)', sub: isEs ? 'Sangre · Unilabs / Lab Marín' : 'Blood · Unilabs / Lab Marín' },
        { id: 'microbiota', icon: Sparkles, label: isEs ? 'Microbiota Intestinal' : 'Gut Microbiota', sub: isEs ? 'Heces · especie a especie' : 'Stool · species-level' },
      ],
    },
    {
      num: '03',
      title: isEs ? 'TELEMETRÍA DIARIA · 24/7' : 'DAILY TELEMETRY · 24/7',
      accent: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
      nodes: [
        { id: 'rings', varId: 'mic', icon: Smartphone, label: isEs ? 'Anillo ETERNAi (c/mic)' : 'ETERNAi Ring (Mic)', sub: isEs ? 'Voz + sueño + pulso + SpO2' : 'Voice + sleep + HR + SpO2' },
        { id: 'rings', varId: 'health', icon: Smartphone, label: isEs ? 'Anillo Salud (s/mic)' : 'Health Ring (No Mic)', sub: isEs ? 'Ligero 7 mm · en stock' : 'Slim 7 mm · in stock' },
        { id: 'b2b', icon: Activity, label: isEs ? '8 Wearables Compatibles' : '8 Wearable Streams', sub: 'Garmin · Oura · Fitbit · Apple · Dexcom' },
      ],
    },
    {
      num: '04',
      title: isEs ? 'INTELIGENCIA Y SEGUIMIENTO' : 'INTELLIGENCE & CARE LAYER',
      accent: '#003666',
      bg: '#eff6ff',
      border: '#bfdbfe',
      nodes: [
        { id: '360', icon: Brain, label: 'ETERNA App + Eternity AI', sub: isEs ? 'Notas de voz, alertas y hábitos' : 'Voice notes, trends & guidance' },
        { id: 'b2b', icon: Building2, label: isEs ? 'Panel B2B Marca Blanca' : 'White-Label B2B Dashboard', sub: isEs ? 'Beta gratis hasta 31 ene 2027' : 'Beta free until 31 Jan 2027' },
      ],
    },
  ];

  const keyStats = [
    { value: '~700k', label: isEs ? 'Variantes ADN' : 'DNA Variants', sub: isEs ? '1 vez · Saliva' : 'Once · Saliva', icon: Dna, color: '#7c3aed', bg: '#f5f3ff' },
    { value: '48', label: isEs ? 'Biomarcadores' : 'Blood Markers', sub: isEs ? 'Panel AgeScan' : 'AgeScan Panel', icon: Droplets, color: '#0284c7', bg: '#f0f9ff' },
    { value: '8+', label: isEs ? 'Wearables' : 'Wearables', sub: isEs ? 'Anillos y relojes' : 'Rings & Watches', icon: Smartphone, color: '#0d9488', bg: '#f0fdfa' },
    { value: 'GDPR', label: isEs ? 'Flujo Anónimo' : 'EU Anonymous', sub: isEs ? 'Bienestar 18+' : '18+ Wellness', icon: ShieldCheck, color: '#003666', bg: '#eff6ff' },
  ];

  const flowSteps = [
    {
      num: '1',
      icon: Dna,
      color: '#7c3aed',
      bg: '#f5f3ff',
      title: isEs ? 'Muestra o Sync' : 'Kit or Wearable Sync',
      sub: isEs ? 'En casa o lab UE' : 'Home kit, lab, or watch',
    },
    {
      num: '2',
      icon: Brain,
      color: '#0284c7',
      bg: '#f0f9ff',
      title: isEs ? 'Análisis + IA' : 'EU Lab + Eternity AI',
      sub: isEs ? 'Código seudonimizado' : 'Pseudonymized code',
    },
    {
      num: '3',
      icon: TrendingUp,
      color: '#0d9488',
      bg: '#f0fdfa',
      title: isEs ? 'Tendencias Claras' : 'Clear Trends',
      sub: isEs ? 'Panel web y móvil' : 'Web & mobile app',
    },
  ];

  const comparisonRows = [
    {
      id: 'dna',
      modality: 'GEN age (DNA)',
      question: isEs ? 'Predisposición fija' : 'Fixed baseline',
      meta: isEs ? 'Saliva · 1 vez' : 'Saliva · Once',
      dna: true,
      blood: false,
      micro: false,
      ring: false,
      app: true,
      coach: false,
      color: '#7c3aed',
    },
    {
      id: 'proage',
      modality: 'ProAge™',
      question: isEs ? 'Ritmo de envejecimiento' : 'Aging pace',
      meta: isEs ? 'Sangre · 6–12m' : 'Blood · 6–12m',
      dna: false,
      blood: true,
      micro: false,
      ring: false,
      app: true,
      coach: false,
      color: '#0284c7',
    },
    {
      id: 'agescan',
      modality: 'AgeScan 35 / 48',
      question: isEs ? 'Analítica actual' : 'Today’s labs',
      meta: isEs ? 'Sangre · 3–6m' : 'Blood · 3–6m',
      dna: false,
      blood: true,
      micro: false,
      ring: false,
      app: true,
      coach: false,
      color: '#0284c7',
    },
    {
      id: 'microbiota',
      modality: isEs ? 'Microbiota' : 'Gut Microbiota',
      question: isEs ? 'Balance intestinal' : 'Gut species',
      meta: isEs ? 'Heces · Anual' : 'Stool · Yearly',
      dna: false,
      blood: false,
      micro: true,
      ring: false,
      app: true,
      coach: false,
      color: '#0d9488',
    },
    {
      id: 'rings',
      modality: isEs ? 'Anillos ETERNA' : 'Smart Rings',
      question: isEs ? 'Sueño y pulso' : 'Sleep & pulse',
      meta: isEs ? 'Wearable · 24/7' : 'Ring · 24/7',
      dna: false,
      blood: false,
      micro: false,
      ring: true,
      app: true,
      coach: false,
      color: '#003666',
    },
    {
      id: '360',
      modality: 'ETERNAi 360',
      question: isEs ? 'Todo en 1 año' : 'All-in-one year',
      meta: isEs ? 'Anual · 4 rev.' : '1 yr · 4 reviews',
      dna: true,
      blood: true,
      micro: true,
      ring: true,
      app: true,
      coach: true,
      color: '#003666',
    },
  ];

  const boolCell = (val) => (
    <span style={{ display: 'inline-flex', justifyContent: 'center', width: '100%' }}>
      {val ? <Check size={15} color="#16a34a" strokeWidth={2.8} /> : <Minus size={13} color="#cbd5e1" />}
    </span>
  );

  const comparisonColumns = [
    {
      key: 'modality',
      header: isEs ? 'Modalidad' : 'Modality',
      label: isEs ? 'Modalidad' : 'Modality',
      width: '21%',
      render: (val, row) => (
        <button
          type="button"
          onClick={() => pick(row.id, row.id === 'agescan' ? '48' : null)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            color: row.color,
            fontWeight: 800,
            fontSize: '0.82rem',
            cursor: 'pointer',
            textAlign: 'left',
            textDecoration: 'underline',
            textUnderlineOffset: '2px',
          }}
        >
          {val}
        </button>
      ),
    },
    {
      key: 'question',
      header: isEs ? 'Enfoque' : 'Focus',
      label: isEs ? 'Enfoque' : 'Focus',
      width: '19%',
      render: (val) => <span style={{ color: '#0f172a', fontWeight: 650, fontSize: '0.78rem' }}>{val}</span>,
    },
    {
      key: 'meta',
      header: isEs ? 'Muestra · Ritmo' : 'Sample · Cadence',
      label: isEs ? 'Muestra · Ritmo' : 'Sample · Cadence',
      width: '16%',
      render: (val) => <span style={{ color: '#475569', fontSize: '0.75rem', fontWeight: 600 }}>{val}</span>,
    },
    { key: 'dna', header: isEs ? 'ADN' : 'DNA', label: isEs ? 'ADN' : 'DNA', width: '7%', align: 'center', render: boolCell },
    { key: 'blood', header: isEs ? 'Sangre' : 'Lab', label: isEs ? 'Sangre' : 'Lab', width: '7%', align: 'center', render: boolCell },
    { key: 'micro', header: isEs ? 'Micro' : 'Gut', label: isEs ? 'Micro' : 'Gut', width: '7%', align: 'center', render: boolCell },
    { key: 'ring', header: isEs ? 'Anillo' : 'Ring', label: isEs ? 'Anillo' : 'Ring', width: '7%', align: 'center', render: boolCell },
    { key: 'app', header: 'App', label: 'App', width: '7%', align: 'center', render: boolCell },
    { key: 'coach', header: isEs ? 'Rev.' : 'Plan', label: isEs ? 'Rev.' : 'Plan', width: '9%', align: 'center', render: boolCell },
  ];

  const timeline = [
    { month: isEs ? 'Mes 0' : 'Month 0', title: isEs ? 'Baseline Completo' : 'Full Baseline', detail: isEs ? 'ADN + AgeScan Adv #1 + Microbiota #1 + Anillo' : 'DNA + AgeScan Adv #1 + Microbiota #1 + Ring', color: '#7c3aed' },
    { month: isEs ? 'Mes 3' : 'Month 3', title: isEs ? 'Revisión #1' : 'Review #1', detail: isEs ? 'Sueño, pulso, recuperación y hábitos' : 'Sleep, HR, recovery & habit adjustments', color: '#0d9488' },
    { month: isEs ? 'Mes 6' : 'Month 6', title: isEs ? 'AgeScan Adv #2' : 'AgeScan Adv #2', detail: isEs ? '48 biomarcadores + comparativa evolución + Rev. #2' : '48-marker blood delta + Review #2', color: '#0284c7' },
    { month: isEs ? 'Mes 9' : 'Month 9', title: isEs ? 'Revisión #3' : 'Review #3', detail: isEs ? 'Optimización de rutina y tendencias 24/7' : 'Protocol refinement & 24/7 trends', color: '#0d9488' },
    { month: isEs ? 'Mes 12' : 'Month 12', title: isEs ? 'Microbiota #2' : 'Microbiota #2', detail: isEs ? 'Balance anual especie a especie + Rev. #4' : 'Year-end species delta + Review #4', color: '#003666' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <style>{`
        .eterna-kpi-strip {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }
        .eterna-flow-strip {
          display: grid;
          grid-template-columns: 1fr auto 1fr auto 1fr;
          gap: 8px;
          align-items: center;
        }
        .eterna-ba-grid {
          display: grid;
          grid-template-columns: 1fr auto 1fr;
          gap: 12px;
          align-items: stretch;
        }
        .eterna-profiles-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 780px) {
          .eterna-kpi-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
          .eterna-flow-strip,
          .eterna-ba-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .eterna-profiles-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .eterna-flow-arrow {
            transform: rotate(90deg);
            justify-self: center;
          }
        }
      `}</style>

      {/* 0A. 4-Metric Visual KPI Strip */}
      {showStats && (
        <section className="eterna-kpi-strip">
          {keyStats.map((stat) => (
            <div
              key={stat.label}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderRadius: '10px',
                padding: '12px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '9px',
                  backgroundColor: stat.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <stat.icon size={18} color={stat.color} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '1.12rem', fontWeight: 850, color: '#003666', lineHeight: 1.05 }}>{stat.value}</div>
                <div style={{ fontSize: '0.73rem', fontWeight: 700, color: '#334155', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{stat.label}</div>
                <div style={{ fontSize: '0.67rem', color: '#64748b' }}>{stat.sub}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* 0B. 3-Step Visual Data Flow Infographic */}
      {showFlow && (
        <section
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '10px',
            padding: '14px 16px',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
            {isEs ? 'Cómo funciona en 3 pasos' : 'How it works in 3 steps'}
          </div>
          <div className="eterna-flow-strip">
            {flowSteps.map((step, idx) => (
              <React.Fragment key={step.num}>
                <div
                  style={{
                    backgroundColor: step.bg,
                    border: `1px solid ${step.color}30`,
                    borderRadius: '9px',
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                >
                  <div
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '999px',
                      backgroundColor: step.color,
                      color: '#ffffff',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <step.icon size={15} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>{step.title}</div>
                    <div style={{ fontSize: '0.71rem', color: '#475569', marginTop: '2px' }}>{step.sub}</div>
                  </div>
                </div>
                {idx < flowSteps.length - 1 && (
                  <ArrowRight className="eterna-flow-arrow" size={16} color="#94a3b8" />
                )}
              </React.Fragment>
            ))}
          </div>
        </section>
      )}

      {/* 0C. Visual "Before vs. With ETERNA®" Graphic */}
      {showBeforeAfter && (
        <section
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '10px',
            padding: '14px 16px',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
            {isEs ? 'Por qué existe ETERNA®' : 'Why ETERNA® Exists'}
          </div>
          {!isEs ? (
            <div style={{ borderRadius: '9px', overflow: 'hidden', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
              <img
                src="/images/products/eterna/eterna-before-after_en.jpg"
                alt="Before vs With ETERNA Wellness Hub"
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>
          ) : (
            <div className="eterna-ba-grid">
            <div style={{ backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '9px', padding: '12px' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#b91c1c', marginBottom: '8px', textTransform: 'uppercase' }}>
                {isEs ? 'Antes (4 islas sueltas)' : 'Before (4 disconnected apps)'}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                {[
                  isEs ? 'PDF sangre en email' : 'Lab PDF in email',
                  isEs ? 'App del reloj aparte' : 'Separate watch app',
                  isEs ? 'ADN olvidado' : 'Forgotten DNA file',
                  isEs ? 'Microbiota suelta' : 'Standalone gut PDF',
                ].map((label) => (
                  <div key={label} style={{ backgroundColor: '#ffffff', border: '1px dashed #fca5a5', borderRadius: '6px', padding: '7px 8px', fontSize: '0.72rem', color: '#7f1d1d', fontWeight: 600, textAlign: 'center' }}>
                    {label}
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ArrowRight className="eterna-flow-arrow" size={20} color="#0284c7" />
            </div>

            <div style={{ backgroundColor: '#f0fdfa', border: '1.5px solid #5eead4', borderRadius: '9px', padding: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '6px' }}>
              <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0f766e', textTransform: 'uppercase' }}>
                {isEs ? 'Con ETERNA® (1 panel vivo)' : 'With ETERNA® (1 live hub)'}
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#003666', lineHeight: 1.25 }}>
                {isEs ? 'Todo conectado + resumen diario claro' : 'Everything connected + 1 daily summary'}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '2px' }}>
                {['DNA', 'AgeScan', 'ProAge™', 'Microbiota', 'Wearables'].map((tag) => (
                  <span key={tag} style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0f766e', backgroundColor: '#ccfbf1', borderRadius: '999px', padding: '2px 8px' }}>
                    {tag}
                  </span>
                ))}
              </div>
            </div>
            </div>
          )}
        </section>
      )}

      {/* 0D. Visual 3-Profile Selector ("Where Are You Today?") */}
      {showProfiles && (
        <section
          style={{
            backgroundColor: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '10px',
            padding: '14px 16px',
          }}
        >
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
            {isEs ? '¿En qué momento estás? (Elige tu perfil)' : 'Pick Your Profile'}
          </div>
          <div className="eterna-profiles-grid">
            {[
              {
                id: 'dna',
                varId: 'gen-age',
                color: '#7c3aed',
                bg: '#f5f3ff',
                badge: isEs ? 'EMPEZAR SUAVE' : 'START LIGHT',
                title: isEs ? 'Solo curiosidad' : 'Curious Baseline',
                chips: isEs ? ['Tu reloj actual', 'GEN age'] : ['Current watch', 'GEN age'],
              },
              {
                id: 'agescan',
                varId: '48',
                color: '#0284c7',
                bg: '#f0f9ff',
                badge: isEs ? 'MÁS POPULAR' : 'MOST POPULAR',
                title: isEs ? 'Optimizar hábitos' : 'Optimize Habits',
                chips: isEs ? ['AgeScan 48', 'Anillo + App'] : ['AgeScan 48', 'Ring + App'],
              },
              {
                id: '360',
                varId: null,
                color: '#003666',
                bg: '#eff6ff',
                badge: isEs ? 'COMPLETO / B2B' : 'FULL YEAR / B2B',
                title: isEs ? 'Año guiado 360' : 'Guided Full Year',
                chips: isEs ? ['Todo incluido', '4 revisiones'] : ['All-in-one', '4 reviews'],
              },
            ].map((prof) => (
              <button
                key={prof.title}
                type="button"
                onClick={() => pick(prof.id, prof.varId)}
                style={{
                  textAlign: 'left',
                  backgroundColor: prof.bg,
                  border: `1px solid ${prof.color}35`,
                  borderTop: `3px solid ${prof.color}`,
                  borderRadius: '9px',
                  padding: '12px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <span style={{ fontSize: '0.64rem', fontWeight: 800, color: prof.color, letterSpacing: '0.05em' }}>
                  {prof.badge}
                </span>
                <span style={{ fontSize: '0.92rem', fontWeight: 800, color: '#0f172a' }}>{prof.title}</span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '2px' }}>
                  {prof.chips.map((c) => (
                    <span key={c} style={{ fontSize: '0.68rem', fontWeight: 650, color: '#334155', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '999px', padding: '2px 8px' }}>
                      {c}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 1. Interactive 4-Layer Architecture Map */}
      {showMap && (
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '10px',
          padding: '1.15rem 1.3rem',
        }}
      >
        <div style={{ marginBottom: '10px' }}>
          <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
            {isEs
              ? 'Mapa Visual del Ecosistema (4 Capas)'
              : 'Ecosystem Map (4 Layers)'}
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#64748b' }}>
            {isEs ? 'Pulsa cualquier bloque para abrir su ficha.' : 'Tap any block to open its module.'}
          </p>
        </div>

        {/* Original bilingual 4-layer infographic */}
        <div style={{ borderRadius: '9px', overflow: 'hidden', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc', marginBottom: '12px' }}>
          <img
            src={isEs ? '/images/products/eterna/eterna-map-4layers_es.jpg' : '/images/products/eterna/eterna-map-4layers_en.jpg'}
            alt={isEs ? 'Mapa visual de 4 capas ETERNA' : 'ETERNA 4-Layer Ecosystem Map'}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {layers.map((layer, idx) => (
            <React.Fragment key={layer.num}>
              <div
                style={{
                  backgroundColor: layer.bg,
                  border: `1px solid ${layer.border}`,
                  borderLeft: `4px solid ${layer.accent}`,
                  borderRadius: '8px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.68rem', fontWeight: 800, color: layer.accent, letterSpacing: '0.04em' }}>
                  <span>{layer.num}</span>
                  <span>·</span>
                  <span>{layer.title}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '8px' }}>
                  {layer.nodes.map((node) => {
                    const isActive = activeModuleId === node.id;
                    return (
                      <button
                        key={`${layer.num}-${node.label}`}
                        type="button"
                        onClick={() => pick(node.id, node.varId || null)}
                        style={{
                          textAlign: 'left',
                          backgroundColor: '#ffffff',
                          border: isActive ? `1.5px solid ${layer.accent}` : '1px solid #e2e8f0',
                          borderRadius: '7px',
                          padding: '9px 11px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          boxShadow: isActive ? '0 2px 6px rgba(0,54,102,0.10)' : '0 1px 2px rgba(15,23,42,0.03)',
                        }}
                      >
                        <node.icon size={15} color={layer.accent} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 750, color: '#0f172a', lineHeight: 1.25 }}>{node.label}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px', lineHeight: 1.3 }}>{node.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              {idx < layers.length - 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', color: '#94a3b8' }}>
                  <ArrowDown size={15} />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>
      )}

      {/* 2. Single Unified Comparison + Included Matrix (Atlas DataTable) */}
      {showCompare && (
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '10px',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? 'Comparativa Rápida y Qué Incluye' : 'Compare Options at a Glance'}
          </h2>
          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
            {isEs ? 'Pulsa una opción para ver su detalle' : 'Click any option to open details'}
          </span>
        </div>
        <DataTable
          data={comparisonRows}
          columns={comparisonColumns}
          keyField="id"
          emptyMessage="No modalities available."
        />
      </section>
      )}

      {/* 3. 12-Month Longevity Journey Timeline */}
      {showTimeline && (
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '10px',
          padding: '1.15rem 1.3rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Calendar size={16} color="#003666" />
          <h2 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? 'Hoja de Ruta Anual (12 Meses)' : '12-Month Longevity Timeline'}
          </h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
          {timeline.map((step) => (
            <div
              key={step.month}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderTop: `3px solid ${step.color}`,
                borderRadius: '8px',
                padding: '10px 12px',
              }}
            >
              <div style={{ fontSize: '0.70rem', fontWeight: 800, color: step.color, textTransform: 'uppercase' }}>
                {step.month}
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 750, color: '#0f172a', marginTop: '3px' }}>
                {step.title}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                {step.detail}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
}
