'use client';

import React, { useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, Sparkles } from 'lucide-react';

/**
 * EternaPricingSection
 * ─────────────────────────────────────────────────────────────────────────────
 * Official ETERNA® B2B & B2C indicative pricing (EUR & AED), sourced directly
 * from `EternaPublicOverviewShowcase.jsx` and `Unified_Multiomic_Clinical_Pricing_Guide.pdf`.
 */
export default function EternaPricingSection({
  mode = 'b2b',
  lang = 'en',
  onRequestBeta = null,
  onSelectModule = null,
}) {
  const isEs = lang === 'es';
  const [currency, setCurrency] = useState('EUR');
  const [billing, setBilling] = useState('annual');
  const isEur = currency === 'EUR';

  const clinicTiers = [
    {
      id: 'free',
      name: isEs ? 'Free' : 'Free',
      badge: isEs ? 'Individual' : 'Solo',
      price: isEur ? '€0' : 'AED 0',
      period: isEs ? '/ mes' : '/ mo',
      desc: isEs ? 'Para profesionales independientes que empiezan.' : 'Entry-level orchestration for solo practitioners.',
      features: isEs
        ? ['Panel multiómico y fichas individuales', 'Agenda y mensajería básica', 'Hasta 5 clientes de prueba']
        : ['Multiomic dashboard & patient profiles', 'Basic calendar & messaging', 'Up to 5 trial clients'],
      highlight: false,
    },
    {
      id: 'starter',
      name: 'Starter',
      badge: isEs ? 'Más Popular' : 'Most Popular',
      price: billing === 'annual' ? (isEur ? '€39' : 'AED 250') : (isEur ? '€49' : 'AED 320'),
      period: billing === 'annual'
        ? (isEs ? '/ mes (anual)' : '/ mo (annual)')
        : (isEs ? '/ mes' : '/ mo'),
      desc: isEs ? 'Optimización de consulta con branding propio.' : 'Practice optimization with custom branding.',
      features: isEs
        ? ['Hasta 50 pacientes activos', 'Pre-interpretación IA (100/mes)', 'Logo y paleta de colores propios']
        : ['Up to 50 active patients', 'AI file pre-interpretation (100/mo)', 'Custom logo & brand colors'],
      highlight: true,
    },
    {
      id: 'growth',
      name: 'Growth',
      badge: isEs ? 'Escala Clínica' : 'Clinic Scale',
      price: billing === 'annual' ? (isEur ? '€199' : 'AED 1,300') : (isEur ? '€249' : 'AED 1,600'),
      period: billing === 'annual'
        ? (isEs ? '/ mes (anual)' : '/ mo (annual)')
        : (isEs ? '/ mes' : '/ mo'),
      desc: isEs ? 'Marca blanca completa para clínicas con equipo.' : 'Full white-label scalability for multi-clinician teams.',
      features: isEs
        ? ['5 profesionales · 250 pacientes activos', 'Agente IA clínico ilimitado', 'Permisos por rol (Médico/Coach/Nutrición)']
        : ['5 clinicians · 250 active patients', 'Unlimited AI clinical briefing agent', 'Role-based permissions'],
      highlight: false,
    },
  ];

  const addons = [
    { label: isEs ? '+50 pacientes activos' : '+50 active patients', price: isEur ? (isEs ? '€29 / mes' : '€29 / mo') : (isEs ? 'AED 200 / mes' : 'AED 200 / mo') },
    { label: isEs ? '+5 pacientes / +5 GB' : '+5 patients / +5 GB pack', price: isEur ? (isEs ? '€10 / mes' : '€10 / mo') : (isEs ? 'AED 70 / mes' : 'AED 70 / mo') },
    { label: isEs ? 'Profesional adicional' : 'Extra clinician seat', price: isEur ? (isEs ? '€38 / mes' : '€38 / mo') : (isEs ? 'AED 250 / mes' : 'AED 250 / mo') },
    { label: isEs ? 'Sede / clínica adicional' : 'Extra clinic location', price: isEur ? (isEs ? '€99 / mes' : '€99 / mo') : (isEs ? 'AED 650 / mes' : 'AED 650 / mo') },
  ];

  const b2cItems = [
    {
      id: 'dna',
      mod: 'dna',
      varId: 'gen-age',
      tag: isEs ? 'UNA VEZ EN LA VIDA' : 'ONE-TIME TEST',
      title: isEs ? 'GEN age · Genetics 360' : 'GEN age · Genetics 360',
      price: isEur ? '€199' : 'AED 1,300',
      period: isEs ? 'pago único' : 'one-time',
      desc: isEs ? 'Mapa genético en saliva (~700k variantes, >200 rasgos de bienestar).' : 'Saliva DNA baseline (~700k variants, >200 wellness traits).',
      highlight: true,
    },
    {
      id: 'agescan-35',
      mod: 'agescan',
      varId: '35',
      tag: isEs ? 'ANALÍTICA BASE' : 'BLOOD BASELINE',
      title: 'AgeScan Basic (35)',
      price: isEur ? '€54' : 'AED 360',
      period: isEs ? 'por panel' : 'per draw',
      desc: isEs ? '35 biomarcadores metabólicos, hematología, hígado, riñón e hierro.' : '35 core metabolic, hematology, hepatic, renal & iron markers.',
      highlight: false,
    },
    {
      id: 'agescan-48',
      mod: 'agescan',
      varId: '48',
      tag: isEs ? 'PANEL AVANZADO' : 'ADVANCED PANEL',
      title: 'AgeScan Advanced (48)',
      price: isEur ? '€217' : 'AED 1,450',
      period: isEs ? 'por panel' : 'per draw',
      desc: isEs ? '48 biomarcadores completos incluyendo ApoB, Lp(a), hormonas y HbA1c.' : '48 complete biomarkers including ApoB, Lp(a), hormones & HbA1c.',
      highlight: false,
    },
    {
      id: 'app',
      mod: 'rings',
      varId: null,
      tag: isEs ? 'MONITORIZACIÓN 24/7' : '24/7 MONITORING',
      title: isEs ? 'App ETERNA® + Sync Wearables' : 'ETERNA® App + Wearable Sync',
      price: isEur ? '€5.90' : 'AED 40',
      period: isEs ? `/ mes (${isEur ? '€59/año' : 'AED 400/año'})` : `/ mo (${isEur ? '€59/yr' : 'AED 400/yr'})`,
      desc: isEs ? 'Seguimiento continuo HRV, sueño y 8 wearables compatibles.' : 'Continuous HRV, sleep & 8 compatible wearable streams.',
      highlight: false,
    },
  ];

  return (
    <section
      aria-label={mode === 'b2b' ? (isEs ? 'Tarifas B2B para clínicas' : 'B2B clinic pricing') : (isEs ? 'Precios individuales B2C' : 'Individual B2C pricing')}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {mode === 'b2b' ? <Building2 size={16} color="#0284c7" /> : <Sparkles size={16} color="#0284c7" />}
            <strong style={{ fontSize: '0.96rem', color: '#003666' }}>
              {mode === 'b2b'
                ? (isEs ? 'Planes y Tarifas para Clínicas (B2B)' : 'B2B Clinic Platform Pricing')
                : (isEs ? 'Precios Orientativos (Individual · B2C)' : 'Indicative Pricing (Individual · B2C)')}
            </strong>
          </div>
          <span style={{ fontSize: '0.76rem', color: '#5f6368' }}>
            {mode === 'b2b'
              ? (isEs ? 'Beta Clínica gratuita hasta el 31 de enero de 2027. Tarifas post-beta:' : 'Free Clinic Beta active until 31 January 2027. Standard post-beta tiers:')
              : (isEs ? 'Pago transparente por prueba o suscripción anual. Tasas de laboratorio regional según país.' : 'Transparent per-test pricing or annual monitoring. Regional lab rates may apply.')}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
          {mode === 'b2b' && (
            <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '999px', padding: '2px', border: '1px solid #e2e8f0' }}>
              {[
                { id: 'annual', en: 'Annual', es: 'Anual' },
                { id: 'monthly', en: 'Monthly', es: 'Mensual' },
              ].map((b) => {
                const act = billing === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBilling(b.id)}
                    style={{
                      border: 'none',
                      borderRadius: '999px',
                      padding: '4px 10px',
                      fontSize: '0.7rem',
                      fontWeight: act ? 750 : 600,
                      backgroundColor: act ? '#003666' : 'transparent',
                      color: act ? '#ffffff' : '#475569',
                      cursor: 'pointer',
                    }}
                  >
                    {isEs ? b.es : b.en}
                  </button>
                );
              })}
            </div>
          )}
          <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '999px', padding: '2px', border: '1px solid #e2e8f0' }}>
            {['EUR', 'AED'].map((c) => {
              const act = currency === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  style={{
                    border: 'none',
                    borderRadius: '999px',
                    padding: '4px 10px',
                    fontSize: '0.7rem',
                    fontWeight: act ? 750 : 600,
                    backgroundColor: act ? '#0284c7' : 'transparent',
                    color: act ? '#ffffff' : '#475569',
                    cursor: 'pointer',
                  }}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {mode === 'b2b' ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
            {clinicTiers.map((tier) => (
              <div
                key={tier.id}
                style={{
                  backgroundColor: tier.highlight ? '#f0f9ff' : '#f8fafc',
                  border: tier.highlight ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '14px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <strong style={{ fontSize: '0.92rem', color: '#003666' }}>{tier.name}</strong>
                    <span style={{ fontSize: '0.62rem', fontWeight: 800, color: tier.highlight ? '#0369a1' : '#475569', backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '999px', padding: '1px 7px' }}>
                      {tier.badge}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.35rem', fontWeight: 850, color: '#0f172a' }}>{tier.price}</span>
                    <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>{tier.period}</span>
                  </div>
                  <span style={{ fontSize: '0.74rem', color: '#475569', lineHeight: 1.4 }}>{tier.desc}</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', marginTop: '4px' }}>
                    {tier.features.map((f) => (
                      <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.74rem', color: '#334155' }}>
                        <CheckCircle2 size={13} color="#15803d" style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {onRequestBeta && (
                  <button
                    type="button"
                    onClick={onRequestBeta}
                    style={{
                      width: '100%',
                      minHeight: '34px',
                      borderRadius: '8px',
                      border: tier.highlight ? 'none' : '1px solid #cbd5e1',
                      backgroundColor: tier.highlight ? '#003666' : '#ffffff',
                      color: tier.highlight ? '#ffffff' : '#003666',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {isEs ? 'Probar Beta Gratis' : 'Start Free Beta'}
                  </button>
                )}
              </div>
            ))}
          </div>

          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              {isEs ? 'Ampliaciones opcionales (Add-ons)' : 'Optional Scalability Add-ons'}
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '6px' }}>
              {addons.map((a) => (
                <div key={a.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '7px', padding: '6px 9px', fontSize: '0.74rem' }}>
                  <span style={{ color: '#334155', fontWeight: 500 }}>{a.label}</span>
                  <strong style={{ color: '#003666', whiteSpace: 'nowrap' }}>{a.price}</strong>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
          {b2cItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectModule && onSelectModule(item.mod, item.varId)}
              style={{
                textAlign: 'left',
                backgroundColor: item.highlight ? '#f0f9ff' : '#f8fafc',
                border: item.highlight ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '12px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div>
                <span style={{ fontSize: '0.6rem', fontWeight: 800, color: '#0369a1', letterSpacing: '0.04em' }}>{item.tag}</span>
                <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{item.title}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.22rem', fontWeight: 850, color: '#003666' }}>{item.price}</span>
                  <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 600 }}>{item.period}</span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.73rem', color: '#475569', lineHeight: 1.4 }}>{item.desc}</p>
              </div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.72rem', fontWeight: 700, color: '#003666' }}>
                {isEs ? 'Ver detalle' : 'View details'} <ArrowRight size={12} />
              </span>
            </button>
          ))}
        </div>
      )}

      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
        {isEs
          ? 'Precios orientativos de la guía oficial ETERNA® (sin IVA / sujetos a tasas regionales). ProAge™, Microbiota y Anillos bajo presupuesto.'
          : 'Indicative pricing from the official ETERNA® Pricing Guide (excl. VAT / regional lab rates). ProAge™, Microbiota & Smart Rings quoted on request.'}
      </div>
    </section>
  );
}
