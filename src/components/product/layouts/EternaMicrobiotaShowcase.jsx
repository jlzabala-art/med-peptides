'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Dna,
  Droplets,
  Home,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import './EternaShowcases.css';

const TAXA_DATA = [
  {
    id: 'akkermansia',
    name: 'Akkermansia',
    latin: 'A. muciniphila',
    domainEn: 'Mucosal Barrier',
    domainEs: 'Barrera mucosa',
    score: 78,
    statusEn: 'Balanced',
    statusEs: 'Equilibrada',
    color: '#003666',
    roleEn: 'Supports gut lining integrity and metabolic resilience.',
    roleEs: 'Apoya la integridad de la barrera intestinal y el metabolismo.',
    tipEn: 'Polyphenols (berries, green tea) and prebiotic fiber nourish this genus.',
    tipEs: 'Los polifenoles (frutos rojos, té verde) y la fibra prebiótica la nutren.',
  },
  {
    id: 'bifido',
    name: 'Bifidobacterium',
    latin: 'Bifidobacterium spp.',
    domainEn: 'Immune Support',
    domainEs: 'Defensa inmune',
    score: 64,
    statusEn: 'Moderate',
    statusEs: 'Moderada',
    color: '#0284c7',
    roleEn: 'Ferments dietary fiber and helps maintain a calm intestinal environment.',
    roleEs: 'Fermenta fibra alimentaria y mantiene un entorno intestinal equilibrado.',
    tipEn: 'Fermented foods (kefir, yogurt) and resistant starches support growth.',
    tipEs: 'Alimentos fermentados (kéfir, yogur) y almidón resistente favorecen su crecimiento.',
  },
  {
    id: 'faecali',
    name: 'Faecalibacterium',
    latin: 'F. prausnitzii',
    domainEn: 'Energy & Butyrate',
    domainEs: 'Energía y butirato',
    score: 82,
    statusEn: 'Optimal',
    statusEs: 'Óptima',
    color: '#0d9488',
    roleEn: 'Key butyrate producer linked to colonocyte fuel and recovery balance.',
    roleEs: 'Productora clave de butirato, energía celular y equilibrio inflamatorio.',
    tipEn: 'Oats, legumes, and diverse plant foods fuel butyrate synthesis.',
    tipEs: 'Avena, legumbres y vegetales variados impulsan la síntesis de butirato.',
  },
  {
    id: 'bacteroides',
    name: 'Bacteroides',
    latin: 'Bacteroides spp.',
    domainEn: 'Nutrient Processing',
    domainEs: 'Digestión y nutrientes',
    score: 58,
    statusEn: 'Moderate',
    statusEs: 'Moderada',
    color: '#475569',
    roleEn: 'Breaks down complex carbohydrates and helps regulate energy extraction.',
    roleEs: 'Descompone carbohidratos complejos y ayuda a regular el aprovechamiento energético.',
    tipEn: 'A balanced protein-to-fiber ratio keeps Bacteroides well proportioned.',
    tipEs: 'Una relación equilibrada entre proteína y fibra mantiene su proporción.',
  },
  {
    id: 'prevotella',
    name: 'Prevotella',
    latin: 'Prevotella spp.',
    domainEn: 'Plant Fiber Axis',
    domainEs: 'Eje fibra vegetal',
    score: 46,
    statusEn: 'Watch',
    statusEs: 'En revisión',
    color: '#d97706',
    roleEn: 'Often abundant in high-fiber, plant-rich dietary patterns.',
    roleEs: 'Habitualmente más presente en dietas ricas en fibra y vegetales.',
    tipEn: 'Aiming for 30+ different plant foods per week supports diversity.',
    tipEs: 'Incluir más de 30 vegetales distintos por semana potencia la diversidad.',
  },
];

function DiversityGauge({ score = 74, label }) {
  const radius = 52;
  const stroke = 10;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: '132px', height: '132px', flexShrink: 0, margin: '0 auto' }}>
      <svg width="132" height="132" viewBox="0 0 132 132" role="img" aria-label={`${label}: ${score}/100`}>
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="#e2e8f0"
          strokeWidth={stroke}
        />
        <circle
          cx="66"
          cy="66"
          r={radius}
          fill="none"
          stroke="#003666"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform="rotate(-90 66 66)"
        />
      </svg>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
        }}
      >
        <strong style={{ fontSize: '1.55rem', fontWeight: 850, color: '#0f172a', lineHeight: 1 }}>
          {score}
        </strong>
        <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', marginTop: '3px', letterSpacing: '0.03em' }}>
          / 100
        </span>
      </div>
    </div>
  );
}

/**
 * EternaMicrobiotaShowcase
 * ─────────────────────────────────────────────────────────────────────────────
 * Visual, intuitive, Google Cloud UX showcase for `/eterna?module=microbiota`.
 * Uses only verified specs from `eternaRegistry.js` and clearly labels the
 * interactive diversity gauge & bacterial bars as an illustrative sample.
 */
export default function EternaMicrobiotaShowcase({
  lang = 'en',
  onOpenPricing = null,
  onOpenAi = null,
  onSelectModule = null,
}) {
  const isEs = lang === 'es';
  const [selectedId, setSelectedId] = useState(TAXA_DATA[0].id);
  const activeTaxon = TAXA_DATA.find((t) => t.id === selectedId) || TAXA_DATA[0];

  const kpis = [
    { label: isEs ? 'Muestra' : 'Sample', value: isEs ? 'Heces en casa' : 'At-home stool', sub: isEs ? 'Código anónimo' : 'Anonymous ID' },
    { label: isEs ? 'Profundidad' : 'Depth', value: isEs ? 'Especie a especie' : 'Species-level', sub: isEs ? 'ADN bacteriano' : 'Bacterial DNA' },
    { label: isEs ? 'Plazo' : 'Turnaround', value: isEs ? '6–8 semanas' : '6–8 weeks', sub: isEs ? 'Tras recepción' : 'After lab receipt' },
    { label: isEs ? 'Privacidad' : 'Privacy', value: 'EU GDPR', sub: isEs ? 'Seudonimizado' : 'Pseudonymized' },
  ];

  const steps = [
    {
      num: '1',
      icon: Home,
      title: isEs ? 'Kit en casa (sin nombres)' : 'At-home anonymous kit',
      desc: isEs
        ? 'Recoge tu muestra en minutos y envíala identificada solo con un código alfanumérico.'
        : 'Collect your sample in minutes and ship it labeled only with an anonymous code.',
    },
    {
      num: '2',
      icon: Dna,
      title: isEs ? 'Secuenciación especie a especie' : 'Species-level sequencing',
      desc: isEs
        ? 'El laboratorio analiza la diversidad y abundancia relativa de tus bacterias intestinales.'
        : 'The partner lab sequences gut bacterial DNA diversity and relative abundance.',
    },
    {
      num: '3',
      icon: Sparkles,
      title: isEs ? 'Hábitos accionables en tu app' : 'Actionable app insights',
      desc: isEs
        ? 'Consulta tu perfil de diversidad junto a nutrición, fibra y tu seguimiento en ETERNA®.'
        : 'Explore your diversity profile alongside nutrition, fiber & your ETERNA® timeline.',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Visual Hero Card */}
      <section
        className="eterna-showcase-card"
        aria-label={isEs ? 'Vista visual de Microbiota Intestinal' : 'Gut Microbiota visual overview'}
        style={{ borderTop: '3px solid #003666' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 260px', minWidth: 0 }}>
            <img
              src="/images/products/eterna/eterna-icon-microbiota.webp"
              alt={isEs ? 'Microbiota intestinal ETERNA' : 'ETERNA Gut Microbiota'}
              width={64}
              height={64}
              style={{ width: 64, height: 64, objectFit: 'contain', borderRadius: '12px', border: '1px solid #dadce0', backgroundColor: '#ffffff', flexShrink: 0 }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
              <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#003666', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {isEs ? 'Bienestar preventivo 18+ · Código anónimo' : '18+ Preventive Wellness · Anonymous ID'}
              </span>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 850, color: '#0f172a', lineHeight: 1.2 }}>
                {isEs ? 'Tu ecosistema intestinal, especie a especie' : 'Your gut ecosystem, species by species'}
              </h2>
              <span style={{ fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.4 }}>
                {isEs
                  ? 'Visualiza tu diversidad microbiana y las familias clave vinculadas a digestión, barrera intestinal e inmunidad.'
                  : 'See your microbial diversity and key bacterial taxa linked to digestion, gut barrier & immune balance.'}
              </span>
            </div>
          </div>

          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              padding: '4px 10px',
              borderRadius: '999px',
              border: '1px solid #dadce0',
              backgroundColor: '#f8fafc',
              fontSize: '0.68rem',
              fontWeight: 700,
              color: '#3c4043',
              whiteSpace: 'nowrap',
            }}
          >
            <ShieldCheck size={13} color="#003666" />
            {isEs ? 'Ejemplo ilustrativo' : 'Illustrative sample'}
          </span>
        </div>

        {/* 4 KPI Strip */}
        <div className="eterna-grid-4">
          {kpis.map((k) => (
            <div
              key={k.label}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #dadce0',
                borderRadius: '10px',
                padding: '10px 12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '2px',
              }}
            >
              <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {k.label}
              </span>
              <strong style={{ fontSize: '0.9rem', fontWeight: 850, color: '#0f172a' }}>{k.value}</strong>
              <span style={{ fontSize: '0.68rem', color: '#64748b' }}>{k.sub}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Split: Diversity Gauge + 5 Key Bacterial Taxa */}
      <section className="eterna-showcase-card" aria-label={isEs ? 'Explorador visual de bacterias clave' : 'Interactive key taxa explorer'}>
        <div className="eterna-main-split">
          {/* Left: Diversity Ring + Active Taxon Card */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              border: '1px solid #dadce0',
              borderRadius: '12px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <strong style={{ fontSize: '0.86rem', color: '#0f172a' }}>
                {isEs ? 'Índice de diversidad (muestra)' : 'Diversity index (sample)'}
              </strong>
              <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 8px' }}>
                {isEs ? 'Alta diversidad' : 'High diversity'}
              </span>
            </div>

            <DiversityGauge score={74} label={isEs ? 'Índice de diversidad' : 'Diversity index'} />

            <div
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderLeft: `3px solid ${activeTaxon.color}`,
                borderRadius: '10px',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ fontSize: '0.9rem', color: '#0f172a' }}>{activeTaxon.name}</strong>
                  <span style={{ fontSize: '0.7rem', color: '#5f6368', fontStyle: 'italic', marginLeft: '6px' }}>{activeTaxon.latin}</span>
                </div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: activeTaxon.color }}>
                  {activeTaxon.score}/100 · {isEs ? activeTaxon.statusEs : activeTaxon.statusEn}
                </span>
              </div>
              <span style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.4 }}>
                {isEs ? activeTaxon.roleEs : activeTaxon.roleEn}
              </span>
              <span style={{ fontSize: '0.72rem', color: '#5f6368', lineHeight: 1.38 }}>
                <strong>{isEs ? 'Hábito clave:' : 'Lifestyle note:'}</strong> {isEs ? activeTaxon.tipEs : activeTaxon.tipEn}
              </span>
            </div>
          </div>

          {/* Right: Interactive 5-Taxa Abundance Bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', justifyContent: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
              <strong style={{ fontSize: '0.86rem', color: '#0f172a' }}>
                {isEs ? '5 bacterias clave (pulsa para explorar)' : '5 key taxa (tap to explore)'}
              </strong>
              <span style={{ fontSize: '0.68rem', color: '#5f6368' }}>
                {isEs ? 'Datos de ejemplo' : 'Sample data'}
              </span>
            </div>
            {TAXA_DATA.map((taxon) => {
              const active = taxon.id === selectedId;
              return (
                <button
                  key={taxon.id}
                  type="button"
                  onClick={() => setSelectedId(taxon.id)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: active ? '1.5px solid #003666' : '1px solid #dadce0',
                    backgroundColor: active ? '#f8fafc' : '#ffffff',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    minHeight: '54px',
                    touchAction: 'manipulation',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                      <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{taxon.name}</strong>
                      <span style={{ fontSize: '0.68rem', color: '#5f6368' }}>
                        {isEs ? taxon.domainEs : taxon.domainEn}
                      </span>
                    </span>
                    <span style={{ fontSize: '0.76rem', fontWeight: 800, color: active ? '#003666' : '#3c4043', whiteSpace: 'nowrap' }}>
                      {taxon.score}/100
                    </span>
                  </div>
                  <div style={{ width: '100%', height: '6px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${taxon.score}%`,
                        height: '100%',
                        borderRadius: '999px',
                        backgroundColor: active ? '#003666' : taxon.color,
                        transition: 'width 200ms ease',
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3-Step Visual Journey */}
      <div className="eterna-grid-3">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.num}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    backgroundColor: '#f1f5f9',
                    color: '#003666',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={15} />
                </span>
                <strong style={{ fontSize: '0.84rem', color: '#0f172a' }}>
                  {s.num}. {s.title}
                </strong>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#5f6368', lineHeight: 1.42 }}>{s.desc}</span>
            </div>
          );
        })}
      </div>

      {/* Ecosystem Complement Cards */}
      <div className="eterna-grid-2">
        <button
          type="button"
          onClick={() => onSelectModule?.('dna')}
          style={{
            textAlign: 'left',
            backgroundColor: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            padding: '12px 14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            minHeight: '62px',
            touchAction: 'manipulation',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <Dna size={18} color="#003666" style={{ flexShrink: 0 }} />
            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>
                {isEs ? 'Combina con GEN age (ADN fijo)' : 'Pair with GEN age (Fixed DNA)'}
              </strong>
              <span style={{ fontSize: '0.72rem', color: '#5f6368' }}>
                {isEs ? 'Tu mapa genético de por vida (~700K SNPs).' : 'Your lifetime genetic baseline (~700K SNPs).'}
              </span>
            </span>
          </span>
          <ArrowRight size={15} color="#5f6368" style={{ flexShrink: 0 }} />
        </button>

        <button
          type="button"
          onClick={() => onSelectModule?.('agescan')}
          style={{
            textAlign: 'left',
            backgroundColor: '#ffffff',
            border: '1px solid #dadce0',
            borderRadius: '12px',
            padding: '12px 14px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            minHeight: '62px',
            touchAction: 'manipulation',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
            <Droplets size={18} color="#003666" style={{ flexShrink: 0 }} />
            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>
                {isEs ? 'Combina con AgeScan (Sangre)' : 'Pair with AgeScan (Blood Labs)'}
              </strong>
              <span style={{ fontSize: '0.72rem', color: '#5f6368' }}>
                {isEs ? '35 o 48 biomarcadores actuales.' : '35 or 48 current blood biomarkers.'}
              </span>
            </span>
          </span>
          <ArrowRight size={15} color="#5f6368" style={{ flexShrink: 0 }} />
        </button>
      </div>

      {/* Bottom Action Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', paddingTop: '2px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', color: '#5f6368' }}>
          <CheckCircle2 size={14} color="#0d9488" />
          {isEs ? 'Solo bienestar informativo (18+). No diagnóstico médico.' : 'Informational wellness only (18+). Not a medical diagnosis.'}
        </span>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {onOpenAi && (
            <button
              type="button"
              onClick={onOpenAi}
              className="gcp-btn-secondary"
              style={{ minHeight: '44px', padding: '0 14px', borderRadius: '8px', border: '1px solid #dadce0', backgroundColor: '#ffffff', color: '#3c4043', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', touchAction: 'manipulation' }}
            >
              <Sparkles size={14} />
              {isEs ? 'Preguntar a Atlas AI' : 'Ask Atlas AI'}
            </button>
          )}
          {onOpenPricing && (
            <button
              type="button"
              onClick={onOpenPricing}
              className="gcp-btn-primary"
              style={{ minHeight: '44px', padding: '0 16px', borderRadius: '8px', border: 'none', backgroundColor: '#003666', color: '#ffffff', fontSize: '0.78rem', fontWeight: 750, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', touchAction: 'manipulation' }}
            >
              {isEs ? 'Configurar plan' : 'Configure plan'}
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
