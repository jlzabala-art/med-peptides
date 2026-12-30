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

const PROAGE_SYSTEMS = [
  {
    id: 'cardiovascular',
    icon: HeartPulse,
    color: '#c2410c',
    score: 43,
    statusEn: 'Under review',
    statusEs: 'En revisión',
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

function ProAgeRadarSvg({ isEs }) {
  const cx = 130;
  const cy = 112;
  const maxR = 72;
  const axes = [
    { label: isEs ? 'Cardio' : 'Cardio', val: 43 },
    { label: isEs ? 'Inflamación' : 'Inflammation', val: 57 },
    { label: isEs ? 'Metabolismo' : 'Metabolism', val: 54 },
    { label: isEs ? 'Inmunidad' : 'Immunity', val: 43 },
    { label: isEs ? 'Molecular' : 'Aging', val: 76 },
  ];
  const pt = (i, v) => {
    const a = (-Math.PI / 2) + (i * 2 * Math.PI) / 5;
    const r = (v / 100) * maxR;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  };
  const poly = (v) => axes.map((_, i) => pt(i, v).join(',')).join(' ');

  return (
    <svg viewBox="0 0 260 226" style={{ width: '100%', maxWidth: '240px', height: 'auto', display: 'block', margin: '0 auto' }} role="img" aria-label={isEs ? 'Gráfico radar ProAge 5 áreas' : 'ProAge 5-area proteomic radar'}>
      {[20, 40, 60, 80, 100].map((r) => (
        <polygon key={r} points={poly(r)} fill="none" stroke="#e2e8f0" strokeWidth="1" />
      ))}
      {axes.map((_, i) => {
        const [x, y] = pt(i, 100);
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#e2e8f0" strokeWidth="1" />;
      })}
      <polygon points={axes.map((s, i) => pt(i, s.val).join(',')).join(' ')} fill="rgba(13, 148, 136, 0.20)" stroke="#0d9488" strokeWidth="2" />
      {axes.map((s, i) => {
        const [dx, dy] = pt(i, s.val);
        const [lx, ly] = pt(i, 127);
        return (
          <g key={s.label}>
            <circle cx={dx} cy={dy} r="3.5" fill="#003666" />
            <text x={lx} y={ly - 4} textAnchor="middle" fontSize="9.8" fontWeight="700" fill="#0f172a">{s.label}</text>
            <text x={lx} y={ly + 8} textAnchor="middle" fontSize="9.5" fontWeight="800" fill="#0d9488">{s.val}/100</text>
          </g>
        );
      })}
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
      {/* Header + 12-page PDF CTA */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', maxWidth: '560px' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', fontWeight: 800, color: '#0f766e', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            <Activity size={13} />
            {isEs ? 'QUÉ INCLUYE TU INFORME REAL · PROAGE™' : 'INSIDE YOUR REAL REPORT · PROAGE™'}
          </span>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? 'Tu edad biológica real y velocidad de envejecimiento en 5 sistemas' : 'Your true biological age & aging pace across 5 systems'}
          </h2>
          <p style={{ margin: 0, fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.45 }}>
            {isEs
              ? 'Proteómica avanzada calibrada con el reloj epigenético de referencia GrimAge (>1.000 proteínas). Descubre si tu cuerpo envejece más rápido o más lento que tu edad real y qué cambiar en los próximos 6–12 meses.'
              : 'Advanced blood proteomics calibrated with the reference GrimAge epigenetic clock (>1,000 proteins). See whether your body is aging slower or faster than the calendar — and retest in 6–12 months to prove progress.'}
          </p>
        </div>

        <a
          href={PROAGE_SAMPLE_PDF_URL}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            minHeight: '38px',
            padding: '0 14px',
            borderRadius: '8px',
            backgroundColor: '#003666',
            color: '#ffffff',
            fontSize: '0.78rem',
            fontWeight: 700,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          <FileText size={14} />
          <span>{isEs ? 'Ver informe real (PDF · 12 págs)' : 'View Sample Report (PDF · 12p)'}</span>
          <ExternalLink size={12} />
        </a>
      </div>

      {/* Headline Sample Result Cards (matches PDF p.2!) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px' }}>
        <div style={{ backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '10px', padding: '11px 12px' }}>
          <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#0f766e', textTransform: 'uppercase' }}>
            {isEs ? 'Edad Biológica (ejemplo)' : 'Biological Age (sample)'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.15rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
            {isEs ? '50a 10m vs 54a 1m' : '50y 10m vs 54y 1m'}
          </strong>
          <span style={{ fontSize: '0.70rem', color: '#0f766e', fontWeight: 700 }}>
            {isEs ? '3 años y 3 meses más joven' : '3 yrs 3 mos younger'}
          </span>
        </div>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '11px 12px' }}>
          <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
            {isEs ? 'Velocidad de envejecimiento' : 'Rate of Aging'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.15rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
            ≤0.95 / 1.05 / &gt;1.05
          </strong>
          <span style={{ fontSize: '0.70rem', color: '#475569' }}>
            {isEs ? 'Lenta · Normal · Acelerada' : 'Slow · Normal · Fast'}
          </span>
        </div>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '11px 12px' }}>
          <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
            {isEs ? 'Percentil Eternal' : 'Percentile Eternal'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.15rem', fontWeight: 850, color: '#0284c7', marginTop: '2px' }}>
            {isEs ? 'Percentil 88' : '88th Percentile'}
          </strong>
          <span style={{ fontSize: '0.70rem', color: '#475569' }}>
            {isEs ? 'Comparado con tu edad y sexo' : 'Vs. same age & sex cohort'}
          </span>
        </div>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '11px 12px' }}>
          <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
            {isEs ? 'Base científica' : 'Scientific basis'}
          </span>
          <strong style={{ display: 'block', fontSize: '1.15rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
            GrimAge · &gt;1,000
          </strong>
          <span style={{ fontSize: '0.70rem', color: '#475569' }}>
            {isEs ? 'Proteínas · repetir 6–12 meses' : 'Proteins · retest every 6–12 mo'}
          </span>
        </div>
      </div>

      {/* Radar + Interactive 5-System Explorer */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px', alignItems: 'start' }}>
        <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
            <strong style={{ fontSize: '0.78rem', color: '#003666' }}>
              {isEs ? 'Tu salud en 5 áreas (ejemplo)' : 'Your health in 5 areas (sample)'}
            </strong>
            <span style={{ fontSize: '0.62rem', fontWeight: 700, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '1px 7px' }}>
              PDF p.4
            </span>
          </div>
          <ProAgeRadarSvg isEs={isEs} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div role="tablist" aria-label={isEs ? 'Sistemas ProAge' : 'ProAge systems'} style={{ display: 'flex', flexWrap: 'nowrap', overflowX: 'auto', WebkitOverflowScrolling: 'touch', gap: '6px', paddingBottom: '2px' }}>
            {PROAGE_SYSTEMS.map((s) => {
              const Icon = s.icon;
              const isSelected = s.id === active.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedId(s.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '6px 10px',
                    borderRadius: '999px',
                    border: isSelected ? `1.5px solid ${s.color}` : '1px solid #cbd5e1',
                    backgroundColor: isSelected ? '#f0f9ff' : '#ffffff',
                    color: isSelected ? '#003666' : '#334155',
                    fontSize: '0.73rem',
                    fontWeight: isSelected ? 800 : 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={13} color={s.color} />
                  <span>{isEs ? s.es : s.en}</span>
                </button>
              );
            })}
          </div>

          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '9px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
              <strong style={{ fontSize: '0.9rem', color: '#003666' }}>{isEs ? active.es : active.en}</strong>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: active.score >= 70 ? '#0f766e' : active.score >= 55 ? '#0369a1' : '#b45309', backgroundColor: active.score >= 70 ? '#ccfbf1' : active.score >= 55 ? '#e0f2fe' : '#fef3c7', borderRadius: '999px', padding: '2px 8px' }}>
                {active.score}/100 · {isEs ? active.statusEs : active.statusEn}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.74rem', color: '#334155', lineHeight: 1.4 }}>{isEs ? active.descEs : active.descEn}</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {active.bars.map((b) => {
                const barColor = b.val >= 70 ? '#0d9488' : b.val >= 45 ? '#0284c7' : '#f59e0b';
                return (
                  <div key={b.labelEn} style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem' }}>
                      <span style={{ color: '#1e293b', fontWeight: 600 }}>{isEs ? b.labelEs : b.labelEn}</span>
                      <strong style={{ color: barColor }}>{b.val}/100</strong>
                    </div>
                    <div style={{ height: '9px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                      <div style={{ width: `${b.val}%`, height: '100%', borderRadius: '999px', backgroundColor: barColor }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '7px', padding: '7px 9px', fontSize: '0.71rem', color: '#115e59', lineHeight: 1.35 }}>
              <strong>{isEs ? 'Acción práctica: ' : 'Practical action: '}</strong>
              {isEs ? active.actionEs : active.actionEn}
            </div>
          </div>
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
