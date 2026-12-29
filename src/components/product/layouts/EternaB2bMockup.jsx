'use client';

import React from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Dna,
  Droplets,
  FlaskConical,
  Moon,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';

/**
 * EternaB2bMockup
 * ─────────────────────────────────────────────────────────────────────────────
 * Razor-sharp, light-mode Google Cloud UX interactive preview of the 7 ETERNA®
 * B2B clinic portal screens (fictitious sample data, EN/ES parity).
 *
 * Zero bitmap blur, zero raw <table> elements (Golden Rule #3), crisp contrast
 * on desktop, Retina 2x, 4K and mobile viewports.
 */

const SAMPLE_CLIENTS = [
  { id: 'LM', name: 'Laura Méndez', metaEn: '41 · Bio age 38', metaEs: '41 años · Edad bio 38', status: 'optimal', noteEn: 'Sleep +8% · Vitamin D ↑', noteEs: 'Sueño +8% · Vitamina D ↑' },
  { id: 'CR', name: 'Carlos Ruiz', metaEn: '52 · Bio age 54', metaEs: '52 años · Edad bio 54', status: 'attention', noteEn: 'ApoB flagged · Review labs', noteEs: 'ApoB en aviso · Revisar analítica' },
  { id: 'AG', name: 'Ana García', metaEn: '36 · Bio age 34', metaEs: '36 años · Edad bio 34', status: 'optimal', noteEn: 'CGM 94% time-in-range', noteEs: 'CGM 94% tiempo en rango' },
  { id: 'DT', name: 'David Torres', metaEn: '47 · Bio age 48', metaEs: '47 años · Edad bio 48', status: 'info', noteEn: 'New gut report ready', noteEs: 'Nuevo informe microbiota listo' },
];

const SAMPLE_LABS = [
  { nameEn: '25-hydroxy vitamin D', nameEs: '25-hidroxi vitamina D', value: '24 ng/mL', delta: '+6', status: 'attention', targetEn: 'Optimal 40–60', targetEs: 'Óptimo 40–60' },
  { nameEn: 'Serum iron', nameEs: 'Hierro sérico', value: '92 µg/dL', delta: '=', status: 'optimal', targetEn: 'Optimal 70–130', targetEs: 'Óptimo 70–130' },
  { nameEn: 'Glycated haemoglobin (HbA1c)', nameEs: 'Hemoglobina glicada (HbA1c)', value: '5.2 %', delta: '-0.1', status: 'optimal', targetEn: 'Optimal < 5.4%', targetEs: 'Óptimo < 5,4%' },
  { nameEn: 'LDL cholesterol', nameEs: 'Colesterol LDL', value: '128 mg/dL', delta: '-9', status: 'attention', targetEn: 'Optimal < 100', targetEs: 'Óptimo < 100' },
];

const SAMPLE_GENETICS = [
  { gene: 'FADS1', topicEn: 'Plant Omega-3 conversion', topicEs: 'Conversión Omega-3 vegetal', badgeEn: 'Low efficiency', badgeEs: 'Baja eficiencia', status: 'attention' },
  { gene: 'ACTN3', topicEn: 'Muscle fiber profile', topicEs: 'Perfil fibra muscular', badgeEn: 'Balanced power', badgeEs: 'Fuerza equilibrada', status: 'optimal' },
  { gene: 'CYP1A2', topicEn: 'Caffeine metabolism', topicEs: 'Metabolismo cafeína', badgeEn: 'Slow metabolizer', badgeEs: 'Metabolizador lento', status: 'attention' },
  { gene: 'APOE', topicEn: 'Lipid & wellness response', topicEs: 'Respuesta lipídica bienestar', badgeEn: 'Standard guidance', badgeEs: 'Pauta estándar', status: 'info' },
];

const SAMPLE_PLANS = [
  { titleEn: 'Dinner before 21:00', titleEs: 'Cenar antes de las 21:00', catEn: 'NUTRITION', catEs: 'NUTRICIÓN', done: true },
  { titleEn: 'Morning daylight right after waking', titleEs: 'Luz natural nada más levantarte', catEn: 'SLEEP', catEs: 'SUEÑO', done: true },
  { titleEn: 'Oily fish twice a week', titleEs: 'Pescado azul dos veces por semana', catEn: 'NUTRITION', catEs: 'NUTRICIÓN', done: true },
  { titleEn: 'Strength training three days a week', titleEs: 'Fuerza tres días por semana', catEn: 'EXERCISE', catEs: 'EJERCICIO', done: false },
];

function StatusPill({ status, isEs }) {
  const styles = {
    optimal: { bg: '#dcfce7', color: '#15803d', border: '#bbf7d0', en: 'Optimal', es: 'Óptimo' },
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

function MiniSleepChart({ isEs }) {
  const stages = [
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

function MiniActivityChart({ isEs }) {
  const days = [
    { d: isEs ? 'L' : 'M', val: 68 },
    { d: isEs ? 'M' : 'T', val: 45 },
    { d: isEs ? 'X' : 'W', val: 88 },
    { d: isEs ? 'J' : 'T', val: 54 },
    { d: isEs ? 'V' : 'F', val: 92 },
    { d: isEs ? 'S' : 'S', val: 76 },
    { d: isEs ? 'D' : 'S', val: 61 },
  ];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', alignItems: 'end', height: '84px', padding: '10px 8px 4px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
        {days.map((item, idx) => (
          <div key={`${item.d}-${idx}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: '4px' }}>
            <div style={{ width: '100%', maxWidth: '28px', height: `${Math.round(item.val * 0.62)}px`, borderRadius: '4px 4px 2px 2px', backgroundColor: item.val >= 75 ? '#003666' : '#60a5fa' }} />
            <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#475569' }}>{item.d}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function MiniGlucoseChart({ isEs }) {
  return (
    <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', fontSize: '0.68rem', color: '#475569', fontWeight: 600 }}>
        <span>{isEs ? 'Rango objetivo (70–140 mg/dL)' : 'Target range (70–140 mg/dL)'}</span>
        <span style={{ color: '#15803d', fontWeight: 800 }}>92% TIR</span>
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
          points="0,50 28,46 56,52 84,30 112,22 140,42 168,48 196,26 224,38 252,46 280,34 308,42 336,49 360,45"
        />
        <circle cx="112" cy="22" r="4" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
        <circle cx="280" cy="34" r="3.5" fill="#003666" stroke="#ffffff" strokeWidth="1.5" />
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

  const pad = compact ? '10px 12px' : '14px 16px';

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
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span style={{ fontSize: compact ? '0.72rem' : '0.78rem', fontWeight: 800, letterSpacing: '0.02em', whiteSpace: 'nowrap' }}>
            ETERNA® <span style={{ fontWeight: 500, opacity: 0.85 }}>{isEs ? 'Portal Clínico' : 'Clinic Portal'}</span>
          </span>
        </div>
        <span style={{ fontSize: '0.62rem', fontWeight: 700, backgroundColor: 'rgba(255,255,255,0.16)', border: '1px solid rgba(255,255,255,0.28)', borderRadius: '999px', padding: '1px 7px', whiteSpace: 'nowrap' }}>
          {isEs ? 'Datos ficticios' : 'Sample data'}
        </span>
      </div>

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
            {SAMPLE_CLIENTS.map((c) => (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '9px 11px',
                  backgroundColor: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  flexWrap: 'wrap',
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
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div style={{ padding: pad, display: 'flex', flexDirection: 'column', gap: compact ? '8px' : '11px' }}>
          {/* Patient Summary Bar */}
          {!compact && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingBottom: '8px', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '34px', height: '34px', borderRadius: '50%', backgroundColor: '#e8f0fe', color: '#003666', fontSize: '0.78rem', fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  LM
                </div>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f172a', lineHeight: 1.2 }}>Laura Méndez</div>
                  <div style={{ fontSize: '0.72rem', color: '#475569' }}>
                    {isEs ? '41 años · edad biológica 38' : '41 · biological age 38'}
                  </div>
                </div>
              </div>
              <StatusPill status="optimal" isEs={isEs} />
            </div>
          )}

          {/* Inner Portal Tabs */}
          {!compact && (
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
            </div>
          )}

          {stepId === 'labs' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Analítica avanzada · vs. anterior' : 'Advanced blood test · vs. previous'}
              </div>
              {SAMPLE_LABS.map((lab) => (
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
                  { label: isEs ? 'Duración' : 'Duration', val: '7h 30m', sub: '+22m' },
                  { label: 'HRV', val: '68 ms', sub: '+6 ms' },
                  { label: isEs ? 'Eficiencia' : 'Efficiency', val: '91%', sub: isEs ? 'Óptimo' : 'Optimal' },
                ].map((k) => (
                  <div key={k.label} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: compact ? '6px 8px' : '8px 10px' }}>
                    <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>{k.label}</div>
                    <div style={{ fontSize: compact ? '0.88rem' : '1rem', fontWeight: 800, color: '#003666' }}>{k.val}</div>
                    <div style={{ fontSize: '0.64rem', color: '#15803d', fontWeight: 700 }}>{k.sub}</div>
                  </div>
                ))}
              </div>
              <MiniSleepChart isEs={isEs} />
            </div>
          )}

          {stepId === 'activity' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                {[
                  { label: isEs ? 'Pasos/día' : 'Steps/day', val: '9,420', up: true },
                  { label: isEs ? 'Zona 2' : 'Zone 2', val: '185m', up: true },
                  { label: isEs ? 'Carga' : 'Load', val: isEs ? 'Equilibrada' : 'Balanced', up: false },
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
              <MiniActivityChart isEs={isEs} />
            </div>
          )}

          {stepId === 'glucose' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
                {[
                  { label: isEs ? 'Media CGM' : 'Avg CGM', val: '96 mg/dL', down: false },
                  { label: isEs ? 'En rango' : 'Time in range', val: '92%', down: false },
                  { label: isEs ? 'Variabilidad' : 'Variability', val: '14%', down: true },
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
              <MiniGlucoseChart isEs={isEs} />
            </div>
          )}

          {stepId === 'plans' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Pautas activas · Sincronizadas con la app del paciente' : 'Active plans · Synced directly to patient app'}
              </div>
              {SAMPLE_PLANS.map((p) => (
                <div key={p.titleEn} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', padding: '9px 11px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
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

          {!compact && (
            <div style={{ fontSize: '0.68rem', color: '#64748b', paddingTop: '2px' }}>
              {stepId === 'plans'
                ? (isEs ? 'Llegan al instante a la app del paciente.' : 'Delivered instantly to the client app.')
                : (isEs ? 'Vista de demostración con datos ficticios · Tema claro Google Cloud UX.' : 'Interactive demo view with fictitious data · Light Google Cloud UX theme.')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
