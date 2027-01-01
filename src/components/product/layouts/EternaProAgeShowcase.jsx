'use client';

import React, { useState } from 'react';
import {
  Activity,
  Download,
  ExternalLink,
  FileText,
  Flame,
  HeartPulse,
  Shield,
  Sparkles,
  Zap,
} from 'lucide-react';

export const PROAGE_SAMPLE_PDF_URL =
  'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/public-docs/eterna/eterna-proage-sample-report.pdf';

const SCORE_BANDS = [
  { key: 'excellent', range: '≥ 70', en: 'Excellent', es: 'Excelente', color: '#0d9488', bg: '#f0fdfa', border: '#99f6e4' },
  { key: 'adequate', range: '55–69', en: 'Adequate', es: 'Adecuado', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },
  { key: 'review', range: '40–54', en: 'Under review', es: 'En revisión', color: '#b45309', bg: '#fffbeb', border: '#fde68a' },
  { key: 'priority', range: '< 40', en: 'Priority', es: 'Prioritario', color: '#c2410c', bg: '#fff7ed', border: '#fed7aa' },
];

const PROAGE_SYSTEMS = [
  {
    id: 'cardiovascular',
    icon: HeartPulse,
    color: '#c2410c',
    score: 43,
    statusEn: 'Under review',
    statusEs: 'En revisión',
    shortEn: 'Cardio',
    shortEs: 'Cardio',
    en: 'Cardiovascular',
    es: 'Cardiovascular',
    descEn: 'Measures vascular aging, arterial flexibility, and hemostatic balance across blood proteins.',
    descEs: 'Mide el envejecimiento vascular, la elasticidad arterial y el equilibrio de coagulación en sangre.',
    bars: [
      { labelEn: 'Protection vs. atherosclerosis', labelEs: 'Protección frente a aterosclerosis', val: 57 },
      { labelEn: 'Protection vs. arteriosclerosis', labelEs: 'Protección frente a arteriosclerosis', val: 64 },
      { labelEn: 'Anticoagulant protection', labelEs: 'Protección anticoagulante', val: 15 },
      { labelEn: 'Protection vs. thrombosis', labelEs: 'Protección frente a trombosis', val: 15 },
    ],
    actionEn: '150–300 min/week aerobic + strength, Mediterranean diet, limit salt/sugar/alcohol, quality sleep.',
    actionEs: '150–300 min/sem aeróbico + fuerza, dieta mediterránea, limitar sal/azúcar/alcohol y sueño de calidad.',
  },
  {
    id: 'inflammation',
    icon: Flame,
    color: '#0284c7',
    score: 57,
    statusEn: 'Adequate',
    statusEs: 'Adecuado',
    shortEn: 'Inflammation',
    shortEs: 'Inflamación',
    en: 'Inflammation',
    es: 'Inflamación',
    descEn: 'Evaluates “inflammaging” — silent chronic low-grade inflammation that accelerates tissue aging.',
    descEs: 'Evalúa el “inflammaging”: inflamación crónica silenciosa que acelera el desgaste celular.',
    bars: [
      { labelEn: 'Protection vs. chronic inflammation', labelEs: 'Protección frente a inflamación crónica', val: 57 },
    ],
    actionEn: 'Leafy greens, berries & omega-3 oily fish; 2–3 strength sessions/week; cut ultra-processed foods.',
    actionEs: 'Verduras de hoja verde, frutos rojos y omega-3; 2–3 sesiones de fuerza/sem; reducir ultraprocesados.',
  },
  {
    id: 'metabolism',
    icon: Zap,
    color: '#b45309',
    score: 54,
    statusEn: 'Under review',
    statusEs: 'En revisión',
    shortEn: 'Metabolism',
    shortEs: 'Metabolismo',
    en: 'Metabolism',
    es: 'Metabolismo',
    descEn: 'How efficiently your body converts nutrients into stable cellular energy, insulin control & recovery.',
    descEs: 'Qué tan eficiente es tu cuerpo convirtiendo nutrientes en energía estable, insulina y recuperación.',
    bars: [
      { labelEn: 'Insulin sensitivity', labelEs: 'Sensibilidad a la insulina', val: 57 },
      { labelEn: 'Sustained energy level', labelEs: 'Nivel de energía sostenida', val: 50 },
    ],
    actionEn: 'Progressive aerobic + strength blocks, protein & fiber at meals, strict sleep hygiene & hourly breaks.',
    actionEs: 'Aeróbico + fuerza progresivos, proteína y fibra en cada comida, higiene del sueño y pausas cada hora.',
  },
  {
    id: 'immunity',
    icon: Shield,
    color: '#7c3aed',
    score: 43,
    statusEn: 'Under review',
    statusEs: 'En revisión',
    shortEn: 'Immunity',
    shortEs: 'Inmunidad',
    en: 'Immunity',
    es: 'Inmunidad',
    descEn: 'Strength and balance of your immune defenses against both external agents and autoimmune drift.',
    descEs: 'Fuerza y equilibrio de tus defensas frente a agentes externos y procesos autoinmunes.',
    bars: [
      { labelEn: 'Stability vs. autoimmune disorder', labelEs: 'Estabilidad frente a autoinmunidad', val: 85 },
      { labelEn: 'Protection vs. infections', labelEs: 'Protección frente a infecciones', val: 29 },
    ],
    actionEn: 'Regular moderate exercise, vitamin D/zinc/polyphenols, consistent sleep & avoid tobacco/excess alcohol.',
    actionEs: 'Ejercicio regular moderado, vitamina D/zinc/polifenoles, sueño constante y evitar tabaco/alcohol.',
  },
  {
    id: 'molecular',
    icon: Sparkles,
    color: '#0d9488',
    score: 76,
    statusEn: 'Excellent',
    statusEs: 'Excelente',
    shortEn: 'Aging',
    shortEs: 'Molecular',
    en: 'Aging / Molecular',
    es: 'Envejecimiento / Molecular',
    descEn: 'Central cellular repair mechanisms: oxidative stress, detoxification, telomere integrity & neuroprotection.',
    descEs: 'Mecanismos centrales de reparación celular: estrés oxidativo, detoxificación, telómeros y neuroprotección.',
    bars: [
      { labelEn: 'Oxidative stress protection', labelEs: 'Protección estrés oxidativo', val: 71 },
      { labelEn: 'Toxin & pesticide resilience', labelEs: 'Defensa frente a toxinas', val: 85 },
      { labelEn: 'Telomere integrity', labelEs: 'Integridad telomérica', val: 85 },
      { labelEn: 'Neuroprotection score', labelEs: 'Score de neuroprotección', val: 64 },
    ],
    actionEn: 'Mediterranean polyphenols & omega-3, reduce domestic toxins, keep cognitive stimulation active.',
    actionEs: 'Polifenoles y omega-3 mediterráneos, reducir toxinas domésticas y mantener estimulación cognitiva.',
  },
];

function ProAgeRadarSvg({ isEs, activeId, onSelect }) {
  const cx = 210;
  const cy = 180;
  const maxR = 116;
  const pt = (i, v) => {
    const a = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
    const r = (v / 100) * maxR;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const poly = (v) => PROAGE_SYSTEMS.map((_, i) => pt(i, v).join(',')).join(' ');

  // Concentric semantic zones painted back-to-front (100 -> 70 -> 55 -> 40)
  const zoneRings = [
    { value: 100, fill: 'rgba(13, 148, 136, 0.06)', stroke: '#cbd5e1', strokeWidth: 1 },
    { value: 70, fill: 'rgba(2, 132, 199, 0.05)', stroke: '#0d9488', strokeWidth: 1.25, dash: '4 3' },
    { value: 55, fill: 'rgba(245, 158, 11, 0.05)', stroke: '#e2e8f0', strokeWidth: 1 },
    { value: 40, fill: 'rgba(194, 65, 12, 0.06)', stroke: '#e2e8f0', strokeWidth: 1 },
  ];

  // Label anchor tweaks per vertex so nothing clips or crowds
  const labelOffsets = [
    { anchor: 'middle', dy: -8, radius: 130 },   // top (Cardio)
    { anchor: 'start', dy: 0, radius: 120 },     // top-right (Inflammation)
    { anchor: 'start', dy: 6, radius: 124 },     // bottom-right (Metabolism)
    { anchor: 'end', dy: 6, radius: 124 },       // bottom-left (Immunity)
    { anchor: 'end', dy: 0, radius: 120 },       // top-left (Aging)
  ];

  return (
    <svg
      viewBox="0 0 420 356"
      style={{ width: '100%', maxWidth: '460px', height: 'auto', display: 'block', margin: '0 auto' }}
      role="img"
      aria-label={isEs ? 'Gráfico radar interactivo ProAge 5 áreas' : 'ProAge interactive 5-area proteomic radar'}
    >
      {zoneRings.map((z) => (
        <polygon
          key={z.value}
          points={poly(z.value)}
          fill={z.fill}
          stroke={z.stroke}
          strokeWidth={z.strokeWidth}
          strokeDasharray={z.dash || undefined}
        />
      ))}
      <polygon points={poly(20)} fill="none" stroke="#e2e8f0" strokeWidth="0.9" />
      <polygon points={poly(85)} fill="none" stroke="#e2e8f0" strokeWidth="0.9" />

      {PROAGE_SYSTEMS.map((_, i) => {
        const [x, y] = pt(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#cbd5e1" strokeWidth="1" />;
      })}

      {/* Subtle scale markers along top axis */}
      {[40, 70, 100].map((v) => {
        const [tx, ty] = pt(0, v);
        return (
          <text
            key={v}
            x={tx + 6}
            y={ty + 3}
            fontSize="8.5"
            fontWeight={v === 70 ? '700' : '600'}
            fill={v === 70 ? '#0f766e' : '#64748b'}
          >
            {v}
          </text>
        );
      })}

      {/* Score area */}
      <polygon
        points={PROAGE_SYSTEMS.map((s, i) => pt(i, s.score).join(',')).join(' ')}
        fill="rgba(13, 148, 136, 0.22)"
        stroke="#0d9488"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />

      {/* Active spoke highlight */}
      {PROAGE_SYSTEMS.map((s, i) => {
        if (s.id !== activeId) return null;
        const [dx, dy] = pt(i, s.score);
        return (
          <line
            key={`spoke-${s.id}`}
            x1={cx}
            y1={cy}
            x2={dx}
            y2={dy}
            stroke={s.color}
            strokeWidth="2.2"
            strokeOpacity="0.55"
          />
        );
      })}

      {/* Interactive nodes & labels */}
      {PROAGE_SYSTEMS.map((s, i) => {
        const [dx, dy] = pt(i, s.score);
        const cfg = labelOffsets[i];
        const [lx, ly] = pt(i, cfg.radius);
        const isActive = s.id === activeId;
        return (
          <g
            key={s.id}
            style={{ cursor: 'pointer', outline: 'none' }}
            role="button"
            tabIndex={0}
            aria-label={`${isEs ? s.es : s.en}: ${s.score}/100`}
            onClick={() => onSelect(s.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect(s.id);
              }
            }}
          >
            {isActive && (
              <circle cx={dx} cy={dy} r="12" fill={s.color} fillOpacity="0.18" />
            )}
            <circle
              cx={dx}
              cy={dy}
              r={isActive ? '6.5' : '4.5'}
              fill={isActive ? s.color : '#003666'}
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={lx}
              y={ly + cfg.dy - 5}
              textAnchor={cfg.anchor}
              fontSize="12"
              fontWeight={isActive ? '800' : '700'}
              fill={isActive ? s.color : '#0f172a'}
            >
              {isEs ? s.shortEs : s.shortEn}
            </text>
            <text
              x={lx}
              y={ly + cfg.dy + 10}
              textAnchor={cfg.anchor}
              fontSize="11"
              fontWeight="800"
              fill={isActive ? s.color : '#0f766e'}
            >
              {s.score}/100
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function BioAgeComparisonBar({ isEs }) {
  // Visual replica of PDF p.2: Biological 50.83 vs Chronological 54.08 on 0–100 scale
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
      <div style={{ position: 'relative', height: '10px', borderRadius: '999px', background: 'linear-gradient(90deg, #0d9488 0%, #38bdf8 48%, #f59e0b 78%, #ea580c 100%)' }}>
        <span title="Biological Age: 50y 10m" style={{ position: 'absolute', left: '50.8%', top: '-3px', width: '4px', height: '16px', borderRadius: '2px', backgroundColor: '#003666', boxShadow: '0 0 0 1.5px #ffffff' }} />
        <span title="Chronological Age: 54y 1m" style={{ position: 'absolute', left: '54.1%', top: '-2px', width: '2px', height: '14px', backgroundColor: '#64748b' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: '#475569' }}>
        <span>0</span>
        <span style={{ color: '#0f766e', fontWeight: 700 }}>{isEs ? '−3a 3m más joven' : '−3y 3m younger'}</span>
        <span>100</span>
      </div>
    </div>
  );
}

function PercentileCurveSvg() {
  return (
    <svg viewBox="0 0 180 34" style={{ width: '100%', maxWidth: '160px', height: '26px', display: 'block', marginTop: '4px' }} aria-hidden="true">
      <defs>
        <linearGradient id="pctGrad" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="88%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <path d="M0,30 C35,28 55,6 90,6 C125,6 145,28 180,30 L180,34 L0,34 Z" fill="url(#pctGrad)" opacity="0.28" />
      <path d="M0,30 C35,28 55,6 90,6 C125,6 145,28 180,30" fill="none" stroke="#0284c7" strokeWidth="1.8" />
      <line x1="154" y1="4" x2="154" y2="32" stroke="#003666" strokeWidth="2" />
      <circle cx="154" cy="24" r="3" fill="#003666" />
    </svg>
  );
}

/**
 * EternaProAgeShowcase
 * ─────────────────────────────────────────────────────────────────────────────
 * Visual, buyer-friendly showcase for ProAge™ Biological Age Report grounded
 * in the real 12-page `Biological Age Report (ProAge)` PDF hosted in Storage.
 */
export default function EternaProAgeShowcase({ lang = 'en' }) {
  const isEs = lang === 'es';
  const [selectedId, setSelectedId] = useState('cardiovascular');
  const active = PROAGE_SYSTEMS.find((s) => s.id === selectedId) || PROAGE_SYSTEMS[0];

  const roadmap = isEs
    ? [
        { num: '1', title: 'Prioriza el sistema clave', desc: 'Aplica las pautas del área en revisión.' },
        { num: '2', title: 'Protege tus células', desc: 'Oxidación, telómeros y descanso profundo.' },
        { num: '3', title: 'Seguimiento en la App', desc: 'Conecta tu reloj o anillo a diario.' },
        { num: '4', title: 'Repite en 6–12 meses', desc: 'Valida con datos reales tu mejora.' },
      ]
    : [
        { num: '1', title: 'Start with priority area', desc: 'Apply targeted actions where wear starts.' },
        { num: '2', title: 'Protect cellular repair', desc: 'Oxidative stress, telomeres & deep sleep.' },
        { num: '3', title: 'Track daily in the App', desc: 'Link your watch or ring continuously.' },
        { num: '4', title: 'Retest in 6–12 months', desc: 'Prove real biological age progress.' },
      ];

  return (
    <section
      aria-label={isEs ? 'Vista visual del informe ProAge' : 'ProAge visual report showcase'}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <style>{`
        .proage-kpi-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
        }
        .proage-main-split {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
          gap: 14px;
          align-items: stretch;
        }
        .proage-system-strip {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 7px;
        }
        .proage-pdf-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 38px;
          padding: 0 14px;
          border-radius: 8px;
          background-color: #003666;
          color: #ffffff;
          font-size: 0.78rem;
          font-weight: 700;
          text-decoration: none;
          white-space: nowrap;
        }
        @media (max-width: 960px) {
          .proage-main-split {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 768px) {
          .proage-system-strip {
            grid-template-columns: repeat(5, minmax(122px, 1fr));
            overflow-x: auto;
            -webkit-overflow-scrolling: touch;
            padding-bottom: 4px;
          }
          .proage-pdf-btn {
            width: 100%;
          }
        }
        @media (max-width: 640px) {
          .proage-kpi-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>

      {/* Header + 12-page PDF CTA */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '580px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', fontWeight: 800, color: '#0f766e', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            <Activity size={13} />
            {isEs ? 'QUÉ INCLUYE TU INFORME REAL · PROAGE™' : 'INSIDE YOUR REAL REPORT · PROAGE™'}
          </span>
          <h2 style={{ margin: 0, fontSize: '1.06rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? 'Tu edad biológica real y velocidad de envejecimiento en 5 sistemas' : 'Your true biological age & aging pace across 5 systems'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.45 }}>
            {isEs
              ? 'Proteómica avanzada calibrada con el reloj epigenético de referencia GrimAge (>1.000 proteínas). Descubre si tu cuerpo envejece más rápido o más lento que tu edad real y qué cambiar en los próximos 6–12 meses.'
              : 'Advanced blood proteomics calibrated with the reference GrimAge epigenetic clock (>1,000 proteins). See whether your body is aging slower or faster than the calendar — and retest in 6–12 months to prove progress.'}
          </p>
        </div>

        <a href={PROAGE_SAMPLE_PDF_URL} target="_blank" rel="noopener noreferrer" className="proage-pdf-btn">
          <FileText size={14} />
          <span>{isEs ? 'Ver informe real (PDF · 12 págs)' : 'View Sample Report (PDF · 12p)'}</span>
          <ExternalLink size={12} />
        </a>
      </div>

      {/* Headline Sample Result Cards (visual replica of PDF p.2 — 2x2 on mobile!) */}
      <div className="proage-kpi-grid">
        <div style={{ backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '10px', padding: '10px 12px' }}>
          <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#0f766e', textTransform: 'uppercase' }}>
            {isEs ? 'Edad Biológica (ejemplo)' : 'Biological Age (sample)'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.02rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
            {isEs ? '50a 10m vs 54a 1m' : '50y 10m vs 54y 1m'}
          </strong>
          <BioAgeComparisonBar isEs={isEs} />
        </div>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px' }}>
          <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
            {isEs ? 'Velocidad envejecimiento' : 'Rate of Aging'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.02rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
            ≤0.95 / 1.05 / &gt;1.05
          </strong>
          <span style={{ fontSize: '0.68rem', color: '#475569' }}>
            {isEs ? 'Lenta · Normal · Acelerada' : 'Slow · Normal · Fast'}
          </span>
        </div>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px' }}>
          <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
            {isEs ? 'Percentil Eternal' : 'Percentile Eternal'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.02rem', fontWeight: 850, color: '#0284c7', marginTop: '2px' }}>
            {isEs ? 'Percentil 88' : '88th Percentile'}
          </strong>
          <PercentileCurveSvg />
        </div>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px' }}>
          <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
            {isEs ? 'Base científica' : 'Scientific basis'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.02rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
            GrimAge · &gt;1,000
          </strong>
          <span style={{ fontSize: '0.68rem', color: '#475569' }}>
            {isEs ? 'Proteínas · repetir 6–12m' : 'Proteins · retest 6–12 mo'}
          </span>
        </div>
      </div>

      {/* Single Unified 5-System Selector Strip */}
      <div
        role="tablist"
        aria-label={isEs ? 'Sistemas ProAge' : 'ProAge systems'}
        className="proage-system-strip"
      >
        {PROAGE_SYSTEMS.map((s) => {
          const Icon = s.icon;
          const isSel = s.id === active.id;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isSel}
              onClick={() => setSelectedId(s.id)}
              style={{
                textAlign: 'left',
                padding: '9px 11px',
                borderRadius: '10px',
                border: isSel ? `1.5px solid ${s.color}` : '1px solid #e2e8f0',
                backgroundColor: isSel ? '#f0f9ff' : '#f8fafc',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
                minHeight: '48px',
                transition: 'border-color 140ms ease, background-color 140ms ease',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.74rem', fontWeight: isSel ? 800 : 700, color: '#0f172a', whiteSpace: 'nowrap' }}>
                  <Icon size={13} color={s.color} />
                  {isEs ? s.shortEs : s.shortEn}
                </span>
                <strong style={{ fontSize: '0.76rem', color: s.color }}>{s.score}</strong>
              </div>
              <div style={{ height: '6px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                <div style={{ width: `${s.score}%`, height: '100%', backgroundColor: s.color, borderRadius: '999px' }} />
              </div>
            </button>
          );
        })}
      </div>

      {/* 2-Column Split: Large Hero Radar + Live System Detail */}
      <div className="proage-main-split">
        <div
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
            <div>
              <strong style={{ display: 'block', fontSize: '0.88rem', color: '#003666' }}>
                {isEs ? 'Tu salud en 5 áreas (toca un eje)' : 'Your health in 5 areas (tap any axis)'}
              </strong>
              <span style={{ fontSize: '0.7rem', color: '#64748b' }}>
                {isEs ? 'Línea discontinua = objetivo Excelente (≥ 70)' : 'Dashed ring = Excellent target (≥ 70)'}
              </span>
            </div>
            <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 9px' }}>
              PDF p.4
            </span>
          </div>

          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px 0' }}>
            <ProAgeRadarSvg isEs={isEs} activeId={active.id} onSelect={setSelectedId} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(105px, 1fr))', gap: '6px' }}>
            {SCORE_BANDS.map((b) => (
              <div
                key={b.key}
                style={{
                  backgroundColor: b.bg,
                  border: `1px solid ${b.border}`,
                  borderRadius: '6px',
                  padding: '5px 7px',
                  fontSize: '0.66rem',
                  color: b.color,
                  fontWeight: 700,
                  textAlign: 'center',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{isEs ? b.es : b.en}</span> <span style={{ opacity: 0.85 }}>({b.range})</span>
              </div>
            ))}
          </div>
        </div>

        <div
          role="tabpanel"
          style={{
            backgroundColor: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
            <div>
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: active.color, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Sistema seleccionado' : 'Selected system'}
              </span>
              <strong style={{ display: 'block', fontSize: '1.08rem', color: '#003666', marginTop: '1px' }}>
                {isEs ? active.es : active.en}
              </strong>
            </div>
            <span
              style={{
                fontSize: '0.72rem',
                fontWeight: 800,
                color: active.score >= 70 ? '#0f766e' : active.score >= 55 ? '#0369a1' : '#b45309',
                backgroundColor: active.score >= 70 ? '#ccfbf1' : active.score >= 55 ? '#e0f2fe' : '#fef3c7',
                borderRadius: '999px',
                padding: '4px 10px',
              }}
            >
              {active.score}/100 · {isEs ? active.statusEs : active.statusEn}
            </span>
          </div>

          <p style={{ margin: 0, fontSize: '0.78rem', color: '#334155', lineHeight: 1.48 }}>
            {isEs ? active.descEs : active.descEn}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '4px 0' }}>
            {active.bars.map((b) => {
              const barColor = b.val >= 70 ? '#0d9488' : b.val >= 45 ? '#0284c7' : '#f59e0b';
              return (
                <div key={b.labelEn} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem' }}>
                    <span style={{ color: '#1e293b', fontWeight: 600 }}>{isEs ? b.labelEs : b.labelEn}</span>
                    <strong style={{ color: barColor }}>{b.val}/100</strong>
                  </div>
                  <div style={{ height: '10px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                    <div style={{ width: `${b.val}%`, height: '100%', borderRadius: '999px', backgroundColor: barColor }} />
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ marginTop: 'auto', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '8px', padding: '10px 12px', fontSize: '0.74rem', color: '#115e59', lineHeight: 1.42 }}>
            <strong>{isEs ? 'Acción práctica: ' : 'Practical action: '}</strong>
            {isEs ? active.actionEs : active.actionEn}
          </div>
        </div>
      </div>

      {/* 4-Step "From Snapshot to Evolution" Roadmap (PDF p.11) */}
      <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <strong style={{ fontSize: '0.8rem', color: '#003666' }}>
          {isEs ? 'De la foto a la evolución (plan de 4 pasos del informe)' : 'From snapshot to evolution (4-step plan in the PDF)'}
        </strong>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
          {roadmap.map((r) => (
            <div key={r.num} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px', display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
              <span style={{ width: '20px', height: '20px', borderRadius: '999px', backgroundColor: '#003666', color: '#ffffff', fontSize: '0.68rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                {r.num}
              </span>
              <div>
                <strong style={{ display: 'block', fontSize: '0.73rem', color: '#0f172a' }}>{r.title}</strong>
                <span style={{ fontSize: '0.68rem', color: '#64748b', lineHeight: 1.3 }}>{r.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Validation + PDF Link */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', padding: '9px 12px', borderRadius: '8px', backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', fontSize: '0.72rem', color: '#0c4a6e' }}>
        <span>
          <strong>{isEs ? 'Validación médica (18+):' : 'Medical validation (18+):'}</strong>{' '}
          {isEs
            ? 'Informe firmado por Dr. Alberto Melón Fernández (Colegio Oficial de Médicos de Asturias). Orientado a prevención, no es diagnóstico.'
            : 'Signed by Dr. Alberto Melón Fernández (Official College of Physicians of Asturias). Informational wellness only, not a diagnosis.'}
        </span>
        <a
          href={PROAGE_SAMPLE_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 800, color: '#003666', textDecoration: 'underline' }}
        >
          <Download size={12} />
          <span>{isEs ? 'Descargar PDF ProAge (12 págs)' : 'Download ProAge PDF (12p)'}</span>
        </a>
      </div>
    </section>
  );
}
