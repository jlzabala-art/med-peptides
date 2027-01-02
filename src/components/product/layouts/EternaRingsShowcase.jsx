'use client';

import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  BatteryCharging,
  CheckCircle2,
  Droplets,
  HeartPulse,
  Mic,
  Moon,
  Package,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import './EternaShowcases.css';

const RING_MODELS = {
  mic: {
    id: 'mic',
    name: 'ETERNAi Smart Ring',
    shortLabel: 'ETERNAi (Mic + Voice)',
    shortLabelEs: 'ETERNAi (Mic + Voz)',
    statusEn: 'Pre-order · max 6 mo',
    statusEs: 'Preventa · máx. 6 meses',
    taglineEn: 'One-press button & microphone for voice notes straight to the ETERNA app.',
    taglineEs: 'Botón táctil y micrófono integrados para dictar notas de voz a la app ETERNA.',
    finishesEn: 'Silver / Black / Gold',
    finishesEs: 'Plata / Negro / Oro',
    chargerEn: 'Dedicated charging case (~1h)',
    chargerEs: 'Estuche de carga (~1 h)',
    profileEn: 'Button + Mic integrated',
    profileEs: 'Botón + Micrófono integrado',
    metricsEn: 'Sleep, HR, SpO2, VO2max & Bio-Age',
    metricsEs: 'Sueño, Pulso, SpO2, VO2máx y Edad Bio',
  },
  health: {
    id: 'health',
    name: 'ETERNA® Health Ring',
    shortLabel: 'Health Ring (No Mic)',
    shortLabelEs: 'Health Ring (Sin mic)',
    statusEn: 'In stock',
    statusEs: 'En stock',
    taglineEn: 'Ultra-light screen-free ring (7 mm · ~5 g) built for effortless 24/7 tracking.',
    taglineEs: 'Anillo ultraligero sin pantalla (7 mm · ~5 g) pensado para llevarlo 24/7 sin notarlo.',
    finishesEn: 'Steel + Resin',
    finishesEs: 'Acero + Resina',
    chargerEn: 'Included charger (~1h)',
    chargerEs: 'Cargador incluido (~1 h)',
    profileEn: '7 mm / ~5 g · no mic',
    profileEs: '7 mm / ~5 g · sin mic',
    metricsEn: 'Sleep stages, Pulse, SpO2 & Steps',
    metricsEs: 'Fases de sueño, Pulso, SpO2 y Pasos',
  },
};

/**
 * EternaRingsShowcase
 * ─────────────────────────────────────────────────────────────────────────────
 * Visual, easy-to-understand Google Cloud UX showcase for `/eterna?module=rings`.
 * Uses only verified specs from `eternadx.com` & `eternaRegistry.js`.
 */
export default function EternaRingsShowcase({
  lang = 'en',
  initialVariant = 'mic',
  onSelectVariant = null,
  onOpenPricing = null,
  onOpenAi = null,
}) {
  const isEs = lang === 'es';
  const [variant, setVariant] = useState(initialVariant === 'health' ? 'health' : 'mic');
  const active = RING_MODELS[variant] || RING_MODELS.mic;

  const switchVariant = (next) => {
    setVariant(next);
    onSelectVariant?.(next);
  };

  const kpis = [
    { label: isEs ? 'Batería' : 'Battery', value: isEs ? '4+ días' : '4+ days', sub: isEs ? 'Por carga' : 'Per charge' },
    { label: isEs ? 'Carga rápida' : 'Fast charge', value: '~1 h', sub: variant === 'mic' ? (isEs ? 'Estuche carga' : 'Charging case') : (isEs ? 'Cargador incl.' : 'Charger incl.') },
    { label: isEs ? 'Resistencia' : 'Protection', value: 'IP68', sub: '5 ATM' },
    { label: isEs ? 'App incluida' : 'App included', value: '12 mo', sub: 'Eterna Pro' },
  ];

  const metrics = [
    {
      icon: Moon,
      title: isEs ? 'Sueño y recuperación' : 'Sleep & recovery',
      desc: isEs ? 'Profundo, ligero, REM y despertares cada noche.' : 'Deep, light, REM stages & awakenings every night.',
    },
    {
      icon: HeartPulse,
      title: isEs ? 'Pulso y SpO2 24/7' : '24/7 HR & SpO2',
      desc: isEs ? 'Frecuencia cardíaca en reposo y saturación de oxígeno día y noche.' : 'Resting heart rate and blood oxygen tracked day & night.',
    },
    {
      icon: Activity,
      title: isEs ? 'Actividad y VO2máx' : 'Activity & VO2max',
      desc: isEs ? 'Pasos diarios, modos de entreno y edad biológica estimada (ETERNAi).' : 'Daily steps, workouts & estimated bio-age (ETERNAi).',
    },
  ];

  const steps = [
    {
      num: '1',
      icon: Package,
      title: isEs ? 'Recibe tu kit de tallas' : 'Receive sizing kit',
      desc: isEs ? 'Prueba las tallas en casa durante unos días para un ajuste perfecto.' : 'Test ring sizes comfortably at home for a precise fit.',
    },
    {
      num: '2',
      icon: CheckCircle2,
      title: isEs ? 'Confirma talla y acabado' : 'Confirm size & finish',
      desc: isEs ? 'Elige tu acabado y recibe tu anillo con estuche o cargador incluido.' : 'Pick your finish and receive your ring with charger included.',
    },
    {
      num: '3',
      icon: Smartphone,
      title: isEs ? 'Conecta con la app ETERNA' : 'Pair with ETERNA app',
      desc: isEs ? 'Sincroniza en iOS/Android con 12 meses de Eterna Pro incluidos.' : 'Sync on iOS/Android with 12 months of Eterna Pro included.',
    },
  ];

  const compareRows = [
    {
      label: isEs ? 'Botón y micrófono' : 'Button & microphone',
      mic: isEs ? 'Sí (notas de voz)' : 'Yes (voice notes)',
      health: isEs ? 'No' : 'No',
    },
    {
      label: isEs ? 'Perfil / peso' : 'Profile / weight',
      mic: isEs ? 'Con mic integrado' : 'Integrated mic',
      health: '7 mm · ~5 g',
    },
    {
      label: isEs ? 'Acabados / material' : 'Finishes / material',
      mic: isEs ? 'Plata / Negro / Oro' : 'Silver / Black / Gold',
      health: isEs ? 'Acero + Resina' : 'Steel + Resin',
    },
    {
      label: isEs ? 'Carga (~1 hora)' : 'Charging (~1 hour)',
      mic: isEs ? 'Estuche de carga' : 'Charging case',
      health: isEs ? 'Cargador incluido' : 'Included charger',
    },
    {
      label: isEs ? 'Disponibilidad' : 'Availability',
      mic: isEs ? 'Preventa (máx. 6 m)' : 'Pre-order (max 6 mo)',
      health: isEs ? 'En stock ahora' : 'In stock now',
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      {/* Visual Hero + Model Switcher */}
      <section
        className="eterna-showcase-card"
        aria-label={isEs ? 'Anillos inteligentes ETERNA' : 'ETERNA smart rings overview'}
        style={{ borderTop: '3px solid #003666' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: '1 1 260px', minWidth: 0 }}>
            <img
              src="/images/products/eterna/eterna-icon-smart-rings.webp"
              alt={active.name}
              width={64}
              height={64}
              style={{ width: 64, height: 64, objectFit: 'contain', borderRadius: '12px', border: '1px solid #dadce0', backgroundColor: '#ffffff', flexShrink: 0 }}
            />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: 0 }}>
              <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#003666', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                {isEs ? 'Hardware ETERNA® · 18+ Bienestar' : 'ETERNA® Hardware · 18+ Wellness'}
              </span>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 850, color: '#0f172a', lineHeight: 1.2 }}>
                {active.name}
              </h2>
              <span style={{ fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.4 }}>
                {isEs ? active.taglineEs : active.taglineEn}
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
              backgroundColor: variant === 'health' ? '#f0fdf4' : '#f8fafc',
              fontSize: '0.68rem',
              fontWeight: 700,
              color: variant === 'health' ? '#15803d' : '#3c4043',
              whiteSpace: 'nowrap',
            }}
          >
            <ShieldCheck size={13} color={variant === 'health' ? '#15803d' : '#003666'} />
            {isEs ? active.statusEs : active.statusEn}
          </span>
        </div>

        {/* Clean 2-Model Segmented Switcher */}
        <div className="eterna-grid-2" style={{ gap: '8px' }}>
          {Object.values(RING_MODELS).map((m) => {
            const act = variant === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => switchVariant(m.id)}
                style={{
                  minHeight: '44px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: act ? '1.5px solid #003666' : '1px solid #dadce0',
                  backgroundColor: act ? '#003666' : '#ffffff',
                  color: act ? '#ffffff' : '#3c4043',
                  fontSize: '0.8rem',
                  fontWeight: 750,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  touchAction: 'manipulation',
                }}
              >
                {m.id === 'mic' ? <Mic size={14} /> : <HeartPulse size={14} />}
                <span>{isEs ? m.shortLabelEs : m.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* 4 Key KPIs */}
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

      {/* Voice Note Flow (only on ETERNAi Ring with Mic) */}
      {variant === 'mic' && (
        <section
          className="eterna-showcase-card"
          aria-label={isEs ? 'Cómo funciona el botón y micrófono' : 'How the voice button works'}
          style={{ backgroundColor: '#f8fafc' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <strong style={{ fontSize: '0.88rem', color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <Mic size={15} color="#003666" />
              {isEs ? 'Así de fácil: pulsa y dicta en 5 segundos' : 'Simple flow: press and speak in 5 seconds'}
            </strong>
            <span style={{ fontSize: '0.68rem', color: '#5f6368' }}>
              {isEs ? 'Sin sacar el móvil' : 'Phone-free capture'}
            </span>
          </div>
          <div className="eterna-grid-3">
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#003666' }}>1 · {isEs ? 'PULSA' : 'PRESS'}</span>
              <span style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.4 }}>
                {isEs ? 'Mantén el botón lateral del anillo y habla con naturalidad.' : 'Hold the tactile ring button and speak naturally.'}
              </span>
            </div>
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#003666' }}>2 · {isEs ? 'EJEMPLO DE VOZ' : 'VOICE EXAMPLE'}</span>
              <span style={{ fontSize: '0.76rem', color: '#334155', fontStyle: 'italic', lineHeight: 1.4 }}>
                {isEs ? '“Dormí bien pero me noto cargado tras entrenar tarde.”' : '“Slept well, feeling tight after a late workout.”'}
              </span>
            </div>
            <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderLeft: '3px solid #003666', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#003666' }}>3 · {isEs ? 'EN TU APP' : 'IN YOUR APP'}</span>
              <span style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.4 }}>
                {isEs ? 'Guardado automáticamente junto a tu sueño, pulso y hábitos.' : 'Logged automatically beside your sleep, HR & habits.'}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* 3 Core 24/7 Metrics */}
      <div className="eterna-grid-3">
        {metrics.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.title}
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
                <span style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: '#f1f5f9', color: '#003666', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={15} />
                </span>
                <strong style={{ fontSize: '0.84rem', color: '#0f172a' }}>{m.title}</strong>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#5f6368', lineHeight: 1.42 }}>{m.desc}</span>
            </div>
          );
        })}
      </div>

      {/* Clear Side-by-Side Spec Comparison */}
      <section className="eterna-showcase-card" aria-label={isEs ? 'Comparativa rápida de modelos' : 'Quick model comparison'}>
        <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>
          {isEs ? 'Comparativa rápida: ETERNAi vs Health Ring' : 'Quick compare: ETERNAi vs Health Ring'}
        </strong>
        <div style={{ display: 'flex', flexDirection: 'column', border: '1px solid #dadce0', borderRadius: '10px', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr 1fr', backgroundColor: '#f8fafc', borderBottom: '1px solid #dadce0', padding: '8px 10px', fontSize: '0.7rem', fontWeight: 800, color: '#3c4043' }}>
            <span>{isEs ? 'Característica' : 'Feature'}</span>
            <span style={{ color: variant === 'mic' ? '#003666' : '#3c4043' }}>ETERNAi</span>
            <span style={{ color: variant === 'health' ? '#003666' : '#3c4043' }}>Health Ring</span>
          </div>
          {compareRows.map((row, idx) => (
            <div
              key={row.label}
              style={{
                display: 'grid',
                gridTemplateColumns: '1.15fr 1fr 1fr',
                padding: '8px 10px',
                fontSize: '0.74rem',
                color: '#334155',
                borderBottom: idx < compareRows.length - 1 ? '1px solid #e2e8f0' : 'none',
                gap: '6px',
                alignItems: 'center',
              }}
            >
              <strong style={{ fontSize: '0.73rem', color: '#0f172a' }}>{row.label}</strong>
              <span>{row.mic}</span>
              <span>{row.health}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 3-Step Sizing & Setup Flow */}
      <div className="eterna-grid-3">
        {steps.map((s) => {
          const Icon = s.icon;
          return (
            <div
              key={s.num}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #dadce0',
                borderRadius: '12px',
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <strong style={{ fontSize: '0.82rem', color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Icon size={14} color="#003666" />
                {s.num}. {s.title}
              </strong>
              <span style={{ fontSize: '0.73rem', color: '#5f6368', lineHeight: 1.4 }}>{s.desc}</span>
            </div>
          );
        })}
      </div>

      {/* Bottom CTAs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.73rem', color: '#5f6368' }}>
          <BatteryCharging size={14} color="#003666" />
          <Droplets size={13} color="#003666" />
          {isEs ? 'IP68 / 5 ATM · Carga ~1 h · 18+ bienestar informativo' : 'IP68 / 5 ATM · ~1h charge · 18+ wellness only'}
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
