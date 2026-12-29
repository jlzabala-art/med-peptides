'use client';

import React, { useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Dna,
  Droplets,
  FileText,
  FlaskConical,
  Info,
  Moon,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';

/**
 * EternaB2bMockup
 * ─────────────────────────────────────────────────────────────────────────────
 * Razor-sharp, light-mode Google Cloud UX interactive preview of the 7 ETERNA®
 * B2B clinic portal screens — enriched with real concepts from Panel Eterna:
 *   - 2 selectable demo patients (Laura Méndez · Optimal / Carlos Ruiz · Monitor)
 *   - 3 role lenses (Physician / Coach / Nutrition Coach)
 *   - 4 patient header KPIs (SCORE · Bio Age · Archetype Match · Alerts)
 *   - 1-line "What you're seeing" tour hint per tab
 *   - Direct Genetics → Supplement bridge (FADS1/2 → Omega-3)
 *   - 2 report presets footer (Executive Summary 1p · Preventive Clinical)
 *
 * Zero bitmap blur, zero raw <table> elements (Golden Rule #3), EN/ES parity.
 */

const DEMO_PATIENTS = {
  laura: {
    id: 'LM',
    name: 'Laura Méndez',
    metaEn: '41 · Bio age 38',
    metaEs: '41 años · Edad bio 38',
    status: 'optimal',
    score: 84,
    bioAge: '38',
    bioDelta: '-3y',
    archetypeEn: '92% Longevity',
    archetypeEs: '92% Longevidad',
    alertsCount: 0,
    lensNotes: {
      physician: { en: 'Stable markers · Next preventive draw in 6 months.', es: 'Marcadores estables · Próxima analítica preventiva en 6 meses.' },
      coach: { en: 'High recovery (HRV +6 ms) · Ready for progressive strength load.', es: 'Alta recuperación (HRV +6 ms) · Lista para progresión de fuerza.' },
      nutrition: { en: 'Vitamin D +6 vs prior · Keep direct Omega-3 (FADS1/2).', es: 'Vitamina D +6 vs previo · Mantener Omega-3 directo (FADS1/2).' },
    },
    labs: [
      { nameEn: '25-hydroxy vitamin D', nameEs: '25-hidroxi vitamina D', value: '24 ng/mL', delta: '+6', status: 'attention', targetEn: 'Optimal 40–60', targetEs: 'Óptimo 40–60' },
      { nameEn: 'Serum iron', nameEs: 'Hierro sérico', value: '92 µg/dL', delta: '=', status: 'optimal', targetEn: 'Optimal 70–130', targetEs: 'Óptimo 70–130' },
      { nameEn: 'Glycated haemoglobin (HbA1c)', nameEs: 'Hemoglobina glicada (HbA1c)', value: '5.2 %', delta: '-0.1', status: 'optimal', targetEn: 'Optimal < 5.4%', targetEs: 'Óptimo < 5,4%' },
      { nameEn: 'LDL cholesterol', nameEs: 'Colesterol LDL', value: '128 mg/dL', delta: '-9', status: 'attention', targetEn: 'Optimal < 100', targetEs: 'Óptimo < 100' },
    ],
    sleep: { duration: '7h 30m', durDelta: '+22m', hrv: '68 ms', hrvDelta: '+6 ms', eff: '91%', effNoteEn: 'Optimal', effNoteEs: 'Óptimo' },
    activity: { steps: '9,420', z2: '185m', loadEn: 'Balanced', loadEs: 'Equilibrada', bars: [68, 45, 88, 54, 92, 76, 61] },
    glucose: { avg: '96 mg/dL', tir: '92%', cv: '14%', pts: '0,50 28,46 56,52 84,30 112,22 140,42 168,48 196,26 224,38 252,46 280,34 308,42 336,49 360,45' },
  },
  carlos: {
    id: 'CR',
    name: 'Carlos Ruiz',
    metaEn: '52 · Bio age 54',
    metaEs: '52 años · Edad bio 54',
    status: 'attention',
    score: 68,
    bioAge: '54',
    bioDelta: '+2y',
    archetypeEn: '78% Cardio-Metab.',
    archetypeEs: '78% Cardio-Metab.',
    alertsCount: 2,
    lensNotes: {
      physician: { en: 'ApoB & hs-CRP flagged · Review lipids & sleep stress plan.', es: 'ApoB y PCR-us en aviso · Revisar lípidos y plan de sueño/estrés.' },
      coach: { en: 'Low HRV trend (-9 ms) · Prioritize Zone 2 & evening wind-down.', es: 'HRV a la baja (-9 ms) · Priorizar Zona 2 y rutina nocturna.' },
      nutrition: { en: 'High post-dinner glucose spikes · Earlier dinner & fiber pairing.', es: 'Picos de glucosa tras la cena · Adelantar cena y sumar fibra.' },
    },
    labs: [
      { nameEn: 'Apolipoprotein B (ApoB)', nameEs: 'Apolipoproteína B (ApoB)', value: '118 mg/dL', delta: '+11', status: 'attention', targetEn: 'Optimal < 80', targetEs: 'Óptimo < 80' },
      { nameEn: 'High-sensitivity CRP', nameEs: 'PCR ultrasensible', value: '2.4 mg/L', delta: '+0.6', status: 'attention', targetEn: 'Optimal < 1.0', targetEs: 'Óptimo < 1,0' },
      { nameEn: 'Glycated haemoglobin (HbA1c)', nameEs: 'Hemoglobina glicada (HbA1c)', value: '5.7 %', delta: '+0.2', status: 'attention', targetEn: 'Optimal < 5.4%', targetEs: 'Óptimo < 5,4%' },
      { nameEn: '25-hydroxy vitamin D', nameEs: '25-hidroxi vitamina D', value: '42 ng/mL', delta: '+4', status: 'optimal', targetEn: 'Optimal 40–60', targetEs: 'Óptimo 40–60' },
    ],
    sleep: { duration: '6h 12m', durDelta: '-38m', hrv: '41 ms', hrvDelta: '-9 ms', eff: '79%', effNoteEn: 'Monitor', effNoteEs: 'Revisar' },
    activity: { steps: '5,810', z2: '75m', loadEn: 'Low', loadEs: 'Baja', bars: [42, 30, 58, 35, 62, 48, 38] },
    glucose: { avg: '108 mg/dL', tir: '79%', cv: '23%', pts: '0,44 28,40 56,48 84,18 112,12 140,36 168,46 196,14 224,28 252,40 280,16 308,32 336,44 360,39' },
  },
};

const SAMPLE_CLIENTS = [
  { id: 'LM', key: 'laura', name: 'Laura Méndez', metaEn: '41 · Bio age 38', metaEs: '41 años · Edad bio 38', status: 'optimal', noteEn: 'Sleep +8% · Vitamin D ↑', noteEs: 'Sueño +8% · Vitamina D ↑' },
  { id: 'CR', key: 'carlos', name: 'Carlos Ruiz', metaEn: '52 · Bio age 54', metaEs: '52 años · Edad bio 54', status: 'attention', noteEn: 'ApoB flagged · Review labs', noteEs: 'ApoB en aviso · Revisar analítica' },
  { id: 'AG', key: null, name: 'Ana García', metaEn: '36 · Bio age 34', metaEs: '36 años · Edad bio 34', status: 'optimal', noteEn: 'CGM 94% time-in-range', noteEs: 'CGM 94% tiempo en rango' },
  { id: 'DT', key: null, name: 'David Torres', metaEn: '47 · Bio age 48', metaEs: '47 años · Edad bio 48', status: 'info', noteEn: 'New gut report ready', noteEs: 'Nuevo informe microbiota listo' },
];

const SAMPLE_GENETICS = [
  { gene: 'FADS1/2', topicEn: 'Plant Omega-3 conversion', topicEs: 'Conversión Omega-3 vegetal', badgeEn: 'Low efficiency', badgeEs: 'Baja eficiencia', status: 'attention' },
  { gene: 'ACTN3', topicEn: 'Muscle fiber profile', topicEs: 'Perfil fibra muscular', badgeEn: 'Balanced power', badgeEs: 'Fuerza equilibrada', status: 'optimal' },
  { gene: 'CYP1A2', topicEn: 'Caffeine metabolism', topicEs: 'Metabolismo cafeína', badgeEn: 'Slow metabolizer', badgeEs: 'Metabolizador lento', status: 'attention' },
  { gene: 'APOE', topicEn: 'Lipid & wellness response', topicEs: 'Respuesta lipídica bienestar', badgeEn: 'Standard guidance', badgeEs: 'Pauta estándar', status: 'info' },
];

const SAMPLE_PLANS = [
  { titleEn: 'Direct Omega-3 supplementation (FADS1/2 link)', titleEs: 'Suplementación Omega-3 directo (vínculo FADS1/2)', catEn: 'NUTRITION', catEs: 'NUTRICIÓN', done: true },
  { titleEn: 'Dinner before 21:00', titleEs: 'Cenar antes de las 21:00', catEn: 'NUTRITION', catEs: 'NUTRICIÓN', done: true },
  { titleEn: 'Morning daylight right after waking', titleEs: 'Luz natural nada más levantarte', catEn: 'SLEEP', catEs: 'SUEÑO', done: true },
  { titleEn: 'Strength training three days a week', titleEs: 'Fuerza tres días por semana', catEn: 'EXERCISE', catEs: 'EJERCICIO', done: false },
];

const STEP_HINTS = {
  clients: {
    en: 'Click Laura or Carlos to see how the dashboard flags priority alerts automatically.',
    es: 'Pulsa en Laura o Carlos para ver cómo el panel prioriza alertas automáticamente.',
  },
  genetics: {
    en: 'One-time DNA baseline linked directly to personalized nutrition & supplement plans.',
    es: 'Base genética permanente vinculada directamente a pautas de nutrición y suplementación.',
  },
  labs: {
    en: 'Compares each marker against optimal wellness targets and the previous blood draw.',
    es: 'Compara cada valor frente al rango óptimo y su variación respecto al control previo.',
  },
  sleep: {
    en: 'Nightly stages and HRV synced automatically from Oura, Apple Health, Garmin or Ring.',
    es: 'Fases nocturnas y HRV sincronizados automáticamente desde Oura, Apple, Garmin o Anillo.',
  },
  activity: {
    en: 'Weekly movement consistency, Zone 2 minutes and training load at a glance.',
    es: 'Constancia semanal, minutos en Zona 2 y carga de entrenamiento de un vistazo.',
  },
  glucose: {
    en: 'Continuous glucose trends, time-in-range and post-meal peaks in one view.',
    es: 'Tendencias de glucosa continua, tiempo en rango y picos posprandiales en una vista.',
  },
  plans: {
    en: 'One click pushes these structured habits straight to the patient mobile app.',
    es: 'Un clic envía estas pautas estructuradas directamente a la app del paciente.',
  },
};

const ROLE_LENSES = [
  { id: 'physician', en: 'Physician', es: 'Médico' },
  { id: 'coach', en: 'Coach', es: 'Coach' },
  { id: 'nutrition', en: 'Nutrition Coach', es: 'Coach Nutricional' },
];

function StatusPill({ status, isEs }) {
  const styles = {
    optimal: { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0', en: 'Stable', es: 'Estable' },
    attention: { bg: '#fef3c7', color: '#b45309', border: '#fde68a', en: 'Monitor', es: 'Seguimiento' },
    info: { bg: '#e0f2fe', color: '#0369a1', border: '#bae6fd', en: 'New', es: 'Nuevo' },
  };
  const s = styles[status] || styles.info;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '0.68rem',
        fontWeight: 700,
        backgroundColor: s.bg,
        color: s.color,
        border: `1px solid ${s.border}`,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: s.color }} />
      {isEs ? s.es : s.en}
    </span>
  );
}

function MiniSleepChart({ isEs, attention = false }) {
  const stages = attention
    ? [
        { labelEn: 'Deep', labelEs: 'Profundo', pct: 13, hrs: '48m', color: '#003666' },
        { labelEn: 'REM', labelEs: 'REM', pct: 16, hrs: '1h 00m', color: '#0284c7' },
        { labelEn: 'Light', labelEs: 'Ligero', pct: 58, hrs: '3h 36m', color: '#60a5fa' },
        { labelEn: 'Awake', labelEs: 'Despierto', pct: 13, hrs: '48m', color: '#f59e0b' },
      ]
    : [
        { labelEn: 'Deep', labelEs: 'Profundo', pct: 22, hrs: '1h 39m', color: '#003666' },
        { labelEn: 'REM', labelEs: 'REM', pct: 24, hrs: '1h 48m', color: '#0284c7' },
        { labelEn: 'Light', labelEs: 'Ligero', pct: 48, hrs: '3h 36m', color: '#60a5fa' },
        { labelEn: 'Awake', labelEs: 'Despierto', pct: 6, hrs: '27m', color: '#f59e0b' },
      ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'flex', height: '14px', borderRadius: '999px', overflow: 'hidden', border: '1px solid #cbd5e1' }}>
        {stages.map((st) => (
          <div key={st.labelEn} style={{ width: `${st.pct}%`, backgroundColor: st.color }} />
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(95px, 1fr))', gap: '6px' }}>
        {stages.map((st) => (
          <div key={st.labelEn} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>
              <span style={{ width: '7px', height: '7px', borderRadius: '50%', backgroundColor: st.color }} />
              {isEs ? st.labelEs : st.labelEn}
            </div>
            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f172a', marginTop: '1px' }}>{st.hrs}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniActivityChart({ isEs, bars }) {
  const labels = isEs ? ['L', 'M', 'X', 'J', 'V', 'S', 'D'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', alignItems: 'end', height: '84px', padding: '10px 8px 4px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
      {bars.map((val, idx) => (
        <div key={`${labels[idx]}-${idx}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: '4px' }}>
          <div style={{ width: '100%', maxWidth: '28px', height: `${Math.round(val * 0.62)}px`, borderRadius: '4px 4px 2px 2px', backgroundColor: val >= 75 ? '#003666' : '#60a5fa' }} />
          <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#475569' }}>{labels[idx]}</span>
        </div>
      ))}
    </div>
  );
}

function MiniGlucoseChart({ isEs, pts, tir }) {
  return (
    <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>
        <span>{isEs ? 'Rango objetivo (70–140 mg/dL)' : 'Target range (70–140 mg/dL)'}</span>
        <span style={{ color: tir === '92%' ? '#15803d' : '#b45309', fontWeight: 800 }}>{tir} TIR</span>
      </div>
      <svg viewBox="0 0 360 88" width="100%" height="78" role="img" aria-label={isEs ? 'Curva de glucosa continua' : 'Continuous glucose curve'}>
        <rect x="0" y="18" width="360" height="46" rx="4" fill="#dcfce7" opacity="0.65" />
        <line x1="0" y1="18" x2="360" y2="18" stroke="#86efac" strokeDasharray="4 4" strokeWidth="1" />
        <line x1="0" y1="64" x2="360" y2="64" stroke="#86efac" strokeDasharray="4 4" strokeWidth="1" />
        <polyline
          fill="none"
          stroke="#0284c7"
          strokeWidth="2.6"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={pts}
        />
      </svg>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.64rem', color: '#64748b', marginTop: '2px' }}>
        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
      </div>
    </div>
  );
}

const TABS = [
  { id: 'genetics', en: 'Genetics', es: 'Genética', Icon: Dna },
  { id: 'labs', en: 'Labs', es: 'Analíticas', Icon: FlaskConical },
  { id: 'sleep', en: 'Sleep', es: 'Sueño', Icon: Moon },
  { id: 'activity', en: 'Activity', es: 'Actividad', Icon: Activity },
  { id: 'glucose', en: 'Glucose', es: 'Glucosa', Icon: Droplets },
  { id: 'plans', en: 'Plans', es: 'Pautas', Icon: CheckCircle2 },
];

export default function EternaB2bMockup({
  stepId = 'clients',
  lang = 'en',
  compact = false,
  onSelectStep = null,
}) {
  const isEs = lang === 'es';
  const [patientKey, setPatientKey] = useState('laura');
  const [roleLens, setRoleLens] = useState('physician');
  const patient = DEMO_PATIENTS[patientKey] || DEMO_PATIENTS.laura;
  const pad = compact ? '10px 12px' : '14px 16px';
  const hint = STEP_HINTS[stepId] || STEP_HINTS.clients;

  return (
    <div
      style={{
        width: '100%',
        backgroundColor: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '12px',
        overflow: 'hidden',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        color: '#0f172a',
        fontFamily: 'inherit',
      }}
    >
      {/* Top Bar (Google Cloud Console style) */}
      <div
        style={{
          backgroundColor: '#003666',
          color: '#ffffff',
          padding: compact ? '7px 11px' : '9px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span style={{ fontSize: compact ? '0.72rem' : '0.78rem', fontWeight: 800, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
            ETERNA® <span style={{ fontWeight: 500, opacity: 0.85 }}>{isEs ? 'Portal Clínico' : 'Clinic Portal'}</span>
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {!compact && (
            <div style={{ display: 'inline-flex', backgroundColor: 'rgba(255,255,255,0.12)', borderRadius: '999px', padding: '2px' }}>
              {ROLE_LENSES.map((r) => {
                const active = roleLens === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleLens(r.id)}
                    style={{
                      border: 'none',
                      cursor: 'pointer',
                      borderRadius: '999px',
                      padding: '2px 8px',
                      fontSize: '0.62rem',
                      fontWeight: active ? 800 : 600,
                      backgroundColor: active ? '#ffffff' : 'transparent',
                      color: active ? '#003666' : 'rgba(255,255,255,0.9)',
                    }}
                  >
                    {isEs ? r.es : r.en}
                  </button>
                );
              })}
            </div>
          )}
          <span style={{ fontSize: '0.62rem', fontWeight: 700, backgroundColor: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.28)', borderRadius: '999px', padding: '1px 7px', whiteSpace: 'nowrap' }}>
            {isEs ? 'Datos ficticios' : 'Sample data'}
          </span>
        </div>
      </div>

      {/* 1-Line Tour Hint */}
      {!compact && (
        <div
          style={{
            backgroundColor: '#f0f9ff',
            borderBottom: '1px solid #bae6fd',
            padding: '6px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.72rem',
            color: '#0369a1',
            fontWeight: 600,
          }}
        >
          <Info size={13} style={{ flexShrink: 0 }} />
          <span>{isEs ? hint.es : hint.en}</span>
        </div>
      )}

      {/* Patient / Roster Header */}
      {stepId === 'clients' ? (
        <div style={{ padding: pad, display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <Users size={16} color="#0284c7" />
              <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>
                {isEs ? 'Clientes y Alertas Matinales (4 activos)' : 'Clients & Morning Alerts (4 active)'}
              </strong>
            </div>
            <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#b45309', backgroundColor: '#fef3c7', border: '1px solid #fde68a', borderRadius: '999px', padding: '2px 8px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <AlertCircle size={12} />
              {isEs ? '1 alerta hoy' : '1 alert today'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            {SAMPLE_CLIENTS.map((c) => {
              const clickable = Boolean(c.key);
              const selected = c.key === patientKey;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={!clickable}
                  onClick={() => {
                    if (!c.key) return;
                    setPatientKey(c.key);
                    if (onSelectStep) onSelectStep('labs');
                  }}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    padding: '9px 11px',
                    backgroundColor: selected ? '#f0f9ff' : '#f8fafc',
                    border: selected ? '1px solid #0284c7' : '1px solid #e2e8f0',
                    borderRadius: '8px',
                    flexWrap: 'wrap',
                    cursor: clickable ? 'pointer' : 'default',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                    <div style={{ width: '30px', height: '30px', borderRadius: '50%', backgroundColor: '#e8f0fe', color: '#003666', fontSize: '0.72rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {c.id}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.82rem', fontWeight: 750, color: '#0f172a' }}>{c.name}</div>
                      <div style={{ fontSize: '0.7rem', color: '#475569' }}>{isEs ? c.metaEs : c.metaEn}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.72rem', color: '#334155', fontWeight: 500 }}>{isEs ? c.noteEs : c.noteEn}</span>
                    <StatusPill status={c.status} isEs={isEs} />
                    {clickable && <ArrowRight size={13} color="#0284c7" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div style={{ padding: pad, display: 'flex', flexDirection: 'column', gap: compact ? '8px' : '11px' }}>
          {/* Patient Switcher + Header KPI Strip (from Panel Eterna) */}
          {!compact && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingBottom: '8px', borderBottom: '1px solid #e2e8f0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ width: '34px', height: '34px', borderRadius: '50%', backgroundColor: '#e8f0fe', color: '#003666', fontSize: '0.78rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {patient.id}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>{patient.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#475569' }}>{isEs ? patient.metaEs : patient.metaEn}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '999px', padding: '2px', border: '1px solid #e2e8f0' }}>
                    {[
                      { k: 'laura', label: 'Laura' },
                      { k: 'carlos', label: 'Carlos' },
                    ].map((p) => {
                      const act = patientKey === p.k;
                      return (
                        <button
                          key={p.k}
                          type="button"
                          onClick={() => setPatientKey(p.k)}
                          style={{
                            border: 'none',
                            cursor: 'pointer',
                            borderRadius: '999px',
                            padding: '2px 9px',
                            fontSize: '0.68rem',
                            fontWeight: act ? 800 : 600,
                            backgroundColor: act ? '#003666' : 'transparent',
                            color: act ? '#ffffff' : '#475569',
                          }}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  <StatusPill status={patient.status} isEs={isEs} />
                </div>
              </div>

              {/* 4 Panel Eterna Patient KPIs */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(115px, 1fr))', gap: '6px' }}>
                {[
                  { label: 'SCORE', val: `${patient.score}/100`, color: patient.status === 'optimal' ? '#15803d' : '#b45309' },
                  { label: isEs ? 'EDAD BIO' : 'BIO AGE', val: `${patient.bioAge} (${patient.bioDelta})`, color: '#003666' },
                  { label: isEs ? 'ARQUETIPO' : 'ARCHETYPE', val: isEs ? patient.archetypeEs : patient.archetypeEn, color: '#0284c7' },
                  { label: isEs ? 'ALERTAS' : 'ALERTS', val: patient.alertsCount === 0 ? (isEs ? 'Ninguna' : 'None') : String(patient.alertsCount), color: patient.alertsCount === 0 ? '#15803d' : '#b45309' },
                ].map((k) => (
                  <div key={k.label} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 9px' }}>
                    <div style={{ fontSize: '0.6rem', fontWeight: 800, color: '#64748b', letterSpacing: '0.04em' }}>{k.label}</div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 800, color: k.color, marginTop: '1px' }}>{k.val}</div>
                  </div>
                ))}
              </div>

              {/* Role-lens summary note */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#f8fafc', borderLeft: '3px solid #0284c7', borderRadius: '0 6px 6px 0', padding: '6px 10px', fontSize: '0.73rem', color: '#334155' }}>
                <Sparkles size={13} color="#0284c7" style={{ flexShrink: 0 }} />
                <span>
                  <strong style={{ color: '#003666' }}>
                    {isEs ? ROLE_LENSES.find((r) => r.id === roleLens)?.es : ROLE_LENSES.find((r) => r.id === roleLens)?.en}:
                  </strong>{' '}
                  {isEs ? patient.lensNotes[roleLens].es : patient.lensNotes[roleLens].en}
                </span>
              </div>

              {/* Inner Portal Tabs */}
              <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '2px', WebkitOverflowScrolling: 'touch' }}>
                {TABS.map(({ id, en, es, Icon }) => {
                  const active = stepId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onSelectStep && onSelectStep(id)}
                      style={{
                        flexShrink: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '5px',
                        padding: '5px 10px',
                        borderRadius: '7px',
                        fontSize: '0.72rem',
                        fontWeight: active ? 700 : 500,
                        border: active ? '1px solid #003666' : '1px solid #e2e8f0',
                        backgroundColor: active ? '#e8f0fe' : '#f8fafc',
                        color: active ? '#003666' : '#475569',
                        cursor: onSelectStep ? 'pointer' : 'default',
                      }}
                    >
                      <Icon size={12} />
                      {isEs ? es : en}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* Tab Content */}
          {stepId === 'genetics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Variantes clave de bienestar · Base permanente' : 'Key wellness variants · Lifetime baseline'}
              </div>
              {SAMPLE_GENETICS.map((g) => (
                <div key={g.gene} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '8px 11px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.72rem', fontWeight: 800, color: '#003666', backgroundColor: '#e8f0fe', borderRadius: '6px', padding: '2px 7px', fontFamily: 'monospace' }}>{g.gene}</span>
                    <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#0f172a' }}>{isEs ? g.topicEs : g.topicEn}</span>
                  </div>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: g.status === 'optimal' ? '#15803d' : g.status === 'attention' ? '#b45309' : '#0369a1' }}>
                    {isEs ? g.badgeEs : g.badgeEn}
                  </span>
                </div>
              ))}
              <div style={{ marginTop: '2px', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '7px 10px', fontSize: '0.72rem', color: '#92400e', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <span>
                  <strong>FADS1/2 →</strong>{' '}
                  {isEs ? 'Baja conversión vegetal → sugerencia de Omega-3 directo en Pautas.' : 'Low plant conversion → direct Omega-3 suggested in Plans.'}
                </span>
                {onSelectStep && (
                  <button
                    type="button"
                    onClick={() => onSelectStep('plans')}
                    style={{ border: 'none', background: 'transparent', color: '#003666', fontWeight: 800, fontSize: '0.7rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px', padding: 0 }}
                  >
                    {isEs ? 'Ver Pauta' : 'View Plan'} <ArrowRight size={12} />
                  </button>
                )}
              </div>
            </div>
          )}

          {stepId === 'labs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Analítica avanzada · vs. anterior' : 'Advanced blood test · vs. previous'}
              </div>
              {patient.labs.map((lab) => (
                <div key={lab.nameEn} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '8px 11px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0f172a' }}>{isEs ? lab.nameEs : lab.nameEn}</div>
                    <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{isEs ? lab.targetEs : lab.targetEn}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f172a' }}>{lab.value}</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: lab.status === 'optimal' ? '#15803d' : '#b45309', minWidth: '30px', textAlign: 'right' }}>{lab.delta}</span>
                    <StatusPill status={lab.status} isEs={isEs} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {stepId === 'sleep' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                {[
                  { label: isEs ? 'Duración' : 'Duration', val: patient.sleep.duration, sub: patient.sleep.durDelta },
                  { label: 'HRV', val: patient.sleep.hrv, sub: patient.sleep.hrvDelta },
                  { label: isEs ? 'Eficiencia' : 'Efficiency', val: patient.sleep.eff, sub: isEs ? patient.sleep.effNoteEs : patient.sleep.effNoteEn },
                ].map((k) => (
                  <div key={k.label} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: compact ? '6px 8px' : '8px 10px' }}>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
                    <div style={{ fontSize: compact ? '0.88rem' : '1rem', fontWeight: 800, color: '#003666' }}>{k.val}</div>
                    <div style={{ fontSize: '0.64rem', color: patient.status === 'optimal' ? '#15803d' : '#b45309', fontWeight: 700 }}>{k.sub}</div>
                  </div>
                ))}
              </div>
              <MiniSleepChart isEs={isEs} attention={patient.status !== 'optimal'} />
            </div>
          )}

          {stepId === 'activity' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                {[
                  { label: isEs ? 'Pasos/día' : 'Steps/day', val: patient.activity.steps, up: patient.status === 'optimal' },
                  { label: isEs ? 'Zona 2' : 'Zone 2', val: patient.activity.z2, up: patient.status === 'optimal' },
                  { label: isEs ? 'Carga' : 'Load', val: isEs ? patient.activity.loadEs : patient.activity.loadEn, up: false },
                ].map((k) => (
                  <div key={k.label} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: compact ? '6px 8px' : '8px 10px' }}>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
                    <div style={{ fontSize: compact ? '0.84rem' : '0.96rem', fontWeight: 800, color: '#003666', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>{k.val}</span>
                      {k.up ? <TrendingUp size={12} color="#15803d" /> : null}
                    </div>
                  </div>
                ))}
              </div>
              <MiniActivityChart isEs={isEs} bars={patient.activity.bars} />
            </div>
          )}

          {stepId === 'glucose' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                {[
                  { label: isEs ? 'Media CGM' : 'Avg CGM', val: patient.glucose.avg, down: false },
                  { label: isEs ? 'En rango' : 'Time in range', val: patient.glucose.tir, down: false },
                  { label: isEs ? 'Variabilidad' : 'Variability', val: patient.glucose.cv, down: patient.status === 'optimal' },
                ].map((k) => (
                  <div key={k.label} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: compact ? '6px 8px' : '8px 10px' }}>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
                    <div style={{ fontSize: compact ? '0.84rem' : '0.96rem', fontWeight: 800, color: '#003666', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <span>{k.val}</span>
                      {k.down ? <TrendingDown size={12} color="#15803d" /> : null}
                    </div>
                  </div>
                ))}
              </div>
              <MiniGlucoseChart isEs={isEs} pts={patient.glucose.pts} tir={patient.glucose.tir} />
            </div>
          )}

          {stepId === 'plans' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Pautas activas · Sincronizadas con la app del paciente' : 'Active plans · Synced directly to patient app'}
              </div>
              {SAMPLE_PLANS.map((p) => (
                <div key={p.titleEn} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '9px 11px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    <CheckCircle2 size={15} color={p.done ? '#15803d' : '#94a3b8'} style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '0.8rem', fontWeight: 650, color: '#0f172a' }}>{isEs ? p.titleEs : p.titleEn}</span>
                  </div>
                  <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#e0f2fe', borderRadius: '999px', padding: '2px 7px', flexShrink: 0 }}>
                    {isEs ? p.catEs : p.catEn}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Export Report Presets Footer (from Panel Eterna) */}
          {!compact && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', paddingTop: '8px', borderTop: '1px solid #e2e8f0', fontSize: '0.68rem', color: '#475569' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexWrap: 'wrap' }}>
                <FileText size={12} color="#003666" />
                <strong style={{ color: '#003666' }}>{isEs ? 'Informes listos:' : 'Ready reports:'}</strong>
                <span style={{ backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '999px', padding: '1px 7px', fontWeight: 600 }}>
                  {isEs ? 'Resumen Ejecutivo (1 pág.)' : 'Executive Summary (1p)'}
                </span>
                <span style={{ backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '999px', padding: '1px 7px', fontWeight: 600 }}>
                  {isEs ? 'Informe Clínico Preventivo' : 'Preventive Clinical Report'}
                </span>
              </div>
              <span style={{ color: '#64748b' }}>
                {isEs ? 'Datos ficticios · Google Cloud UX' : 'Fictitious data · Google Cloud UX'}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
