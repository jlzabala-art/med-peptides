'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import DataTable from '@/components/ui/DataTable';
import { FX_RATES_FROM_EUR } from '@/constants/fxRates';
import { ETERNA_B2B_TIERS } from '@/constants/eternaPlans';

/**
 * EternaPricingSection
 * ─────────────────────────────────────────────────────────────────────────────
 * Official ETERNA® B2B pricing tiers + Apple-style interactive B2C configurator
 * (EUR, USD & AED), grounded strictly in `Unified_Multiomic_Clinical_Pricing_Guide.pdf`,
 * Firestore `products/eternadx-bio-age-organ-pro` (`unit_price: €1,500`), and
 * `FX_RATES_FROM_EUR.USD` (`src/constants/fxRates.js`).
 */
export default function EternaPricingSection({
  mode = 'b2b',
  lang = 'en',
  initialCurrency = 'EUR',
  onRequestBeta = null,
  onInspectItem = null,
}) {
  const isEs = lang === 'es';
  const normalizedInitCurrency = ['EUR', 'USD', 'AED'].includes(String(initialCurrency || '').toUpperCase())
    ? String(initialCurrency).toUpperCase()
    : 'EUR';
  const [currency, setCurrency] = useState(normalizedInitCurrency);
  const [billing, setBilling] = useState('annual');
  const usdRate = FX_RATES_FROM_EUR.USD || 1.087;
  const toUsd = (eur, decimals = 0) => {
    const val = eur * usdRate;
    return decimals > 0 ? Number(val.toFixed(decimals)) : Math.round(val);
  };

  // Apple-style B2C configurator state (GEN age + Annual Subscription pre-selected)
  const [b2cMode, setB2cMode] = useState('custom'); // 'custom' | '360'
  const [includeGen, setIncludeGen] = useState(true);
  const [bloodTier, setBloodTier] = useState('none'); // 'none' | 'basic' | 'advanced'
  const [subPlan, setSubPlan] = useState('annual'); // 'none' | 'annual' | 'monthly'
  const [includeProAge, setIncludeProAge] = useState(false);
  const [includeMicrobiota, setIncludeMicrobiota] = useState(false);
  const [includeRing, setIncludeRing] = useState(false);

  const fmt = (eur, aed, decimals = 0) => {
    if (currency === 'EUR') return `€${eur.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    if (currency === 'USD') return `$${toUsd(eur, decimals).toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
    return `AED ${aed.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`;
  };

  const yrUnit = isEs ? '/ año' : '/ yr';
  const moUnit = isEs ? '/ mes' : '/ mo';

  const inspect = (target, varId = null) => {
    if (typeof onInspectItem === 'function') onInspectItem(target, varId);
  };

  const renderDetailLink = (target, varId = null, label = null) => {
    if (!onInspectItem) return null;
    return (
      <span
        role="link"
        tabIndex={0}
        onClick={(e) => {
          e.stopPropagation();
          inspect(target, varId);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            inspect(target, varId);
          }
        }}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '3px',
          fontSize: '0.70rem',
          fontWeight: 700,
          color: '#0284c7',
          cursor: 'pointer',
          width: 'fit-content',
          marginTop: '2px',
          textDecoration: 'underline',
          textUnderlineOffset: '2px',
        }}
      >
        <span>{label || (isEs ? 'Ver detalles' : 'View details')}</span>
        <ArrowRight size={11} />
      </span>
    );
  };

  // B2C totals (exact verified EUR/AED figures; USD via canonical FX_RATES_FROM_EUR.USD)
  let oneTimeEur = 0;
  let oneTimeAed = 0;
  const includedItems = [];
  const summaryLines = [];

  if (includeGen) {
    oneTimeEur += 199;
    oneTimeAed += 1300;
    includedItems.push({ target: 'dna', varId: 'gen-age', text: isEs ? 'Mapa genético fijo (~700k variantes · saliva 1 vez)' : 'Lifetime DNA baseline (~700k variants · 1 saliva kit)' });
    summaryLines.push(`GEN age (DNA): ${fmt(199, 1300)}`);
  }
  if (bloodTier === 'basic') {
    oneTimeEur += 54;
    oneTimeAed += 360;
    includedItems.push({ target: 'agescan', varId: '35', text: isEs ? 'AgeScan Basic: 35 biomarcadores en sangre' : 'AgeScan Basic: 35 core blood biomarkers' });
    summaryLines.push(`AgeScan Basic (35): +${fmt(54, 360)}`);
  } else if (bloodTier === 'advanced') {
    oneTimeEur += 217;
    oneTimeAed += 1450;
    includedItems.push({ target: 'agescan', varId: '48', text: isEs ? 'AgeScan Advanced: 48 marcadores (+ApoB, Lp(a), hormonas)' : 'AgeScan Advanced: 48 markers (+ApoB, Lp(a), hormones)' });
    summaryLines.push(`AgeScan Advanced (48): +${fmt(217, 1450)}`);
  }
  if (includeProAge) {
    oneTimeEur += 1500;
    includedItems.push({ target: 'proage', varId: null, text: isEs ? 'ProAge™: edad biológica y proteómica (5 órganos)' : 'ProAge™: biological age & proteomics (5 organs)' });
    const proLabel = currency === 'EUR' ? '€1,500' : currency === 'USD' ? `$${toUsd(1500).toLocaleString('en-US')}` : `€1,500 (${isEs ? 'tarifa EUR base' : 'EUR base rate'})`;
    summaryLines.push(`ProAge™ (Bio Age): +${proLabel}`);
  }
  if (includeMicrobiota) {
    includedItems.push({ target: 'microbiota', varId: null, text: isEs ? 'Microbiota intestinal (especie a especie · bajo presupuesto)' : 'Gut microbiota (species-level · quoted on request)' });
    summaryLines.push(isEs ? 'Microbiota Intestinal: Bajo presupuesto' : 'Gut Microbiota: Quoted on request');
  }
  if (includeRing) {
    includedItems.push({ target: 'rings', varId: null, text: isEs ? 'Smart Ring ETERNAi / Health (bajo presupuesto)' : 'ETERNAi / Health Smart Ring (quoted on request)' });
    summaryLines.push(isEs ? 'Smart Ring: Bajo presupuesto' : 'Smart Ring: Quoted on request');
  }

  let subLabel = isEs ? 'Sin suscripción' : 'No subscription';
  let subPriceText = fmt(0, 0);
  if (subPlan === 'annual') {
    subLabel = isEs ? 'App + 8 Wearables (Anual)' : 'App + 8 Wearables (Annual)';
    subPriceText = `${fmt(59, 400)} ${yrUnit}`;
    includedItems.push({ target: 'app', varId: null, text: isEs ? 'App ETERNA® + sync 8 wearables + tendencias HRV/sueño' : 'ETERNA® App + 8 wearable sync + HRV/sleep trends' });
    summaryLines.push(`${subLabel}: ${subPriceText}`);
  } else if (subPlan === 'monthly') {
    subLabel = isEs ? 'App + 8 Wearables (Mensual)' : 'App + 8 Wearables (Monthly)';
    const moVal = currency === 'EUR' ? '€5.90' : currency === 'USD' ? `$${toUsd(5.9, 2).toFixed(2)}` : 'AED 40';
    subPriceText = `${moVal} ${moUnit}`;
    includedItems.push({ target: 'app', varId: null, text: isEs ? 'App ETERNA® + sync 8 wearables (flexible mes a mes)' : 'ETERNA® App + 8 wearable sync (month-to-month)' });
    summaryLines.push(`${subLabel}: ${subPriceText}`);
  }

  const oneTimeLabel = currency === 'EUR'
    ? `€${oneTimeEur.toLocaleString('en-US')}`
    : currency === 'USD'
      ? `$${toUsd(oneTimeEur).toLocaleString('en-US')}`
      : (includeProAge
          ? `AED ${oneTimeAed.toLocaleString('en-US')} + €1,500`
          : `AED ${oneTimeAed.toLocaleString('en-US')}`);

  const buildSummaryText = () => {
    const header = isEs ? `Mi configuración ETERNA® (${currency}):` : `My ETERNA® configuration (${currency}):`;
    const totalLine = isEs
      ? `Total pago único: ${oneTimeLabel} | Suscripción: ${subPriceText}`
      : `One-time total: ${oneTimeLabel} | Subscription: ${subPriceText}`;
    return `${header}\n${summaryLines.map((l) => `• ${l}`).join('\n')}\n\n${totalLine}`;
  };

  const clinicTiers = [
    {
      id: ETERNA_B2B_TIERS.free.id,
      name: 'Free',
      badge: isEs ? 'Individual' : 'Solo',
      price: fmt(ETERNA_B2B_TIERS.free.eurMo, ETERNA_B2B_TIERS.free.aedMo),
      period: moUnit,
      desc: isEs ? 'Para profesionales independientes que empiezan.' : 'Entry-level orchestration for solo practitioners.',
      ctaLabel: isEs ? 'Empezar Free Beta' : 'Start Free Beta',
      features: isEs
        ? ['Panel multiómico y fichas individuales', 'Agenda y mensajería básica', 'Hasta 5 clientes de prueba']
        : ['Multiomic dashboard & patient profiles', 'Basic calendar & messaging', 'Up to 5 trial clients'],
      highlight: false,
    },
    {
      id: ETERNA_B2B_TIERS.starter.id,
      name: ETERNA_B2B_TIERS.starter.label,
      badge: isEs ? 'Recomendado' : 'Recommended',
      price: billing === 'annual'
        ? fmt(ETERNA_B2B_TIERS.starter.eurMo, ETERNA_B2B_TIERS.starter.aedMo)
        : fmt(ETERNA_B2B_TIERS.starter.eurMoMonthly, ETERNA_B2B_TIERS.starter.aedMoMonthly),
      period: billing === 'annual' ? (isEs ? '/ mes (anual)' : '/ mo (annual)') : moUnit,
      desc: isEs ? 'Optimización de consulta con branding propio.' : 'Practice optimization with custom branding.',
      ctaLabel: isEs ? 'Activar Starter Beta' : 'Start Starter Beta',
      features: isEs
        ? ['Hasta 50 pacientes activos', 'Pre-interpretación IA (100/mes)', 'Logo y paleta de colores propios']
        : ['Up to 50 active patients', 'AI file pre-interpretation (100/mo)', 'Custom logo & brand colors'],
      highlight: true,
    },
    {
      id: ETERNA_B2B_TIERS.growth.id,
      name: ETERNA_B2B_TIERS.growth.label,
      badge: isEs ? 'Escala Clínica' : 'Clinic Scale',
      price: billing === 'annual'
        ? fmt(ETERNA_B2B_TIERS.growth.eurMo, ETERNA_B2B_TIERS.growth.aedMo)
        : fmt(ETERNA_B2B_TIERS.growth.eurMoMonthly, ETERNA_B2B_TIERS.growth.aedMoMonthly),
      period: billing === 'annual' ? (isEs ? '/ mes (anual)' : '/ mo (annual)') : moUnit,
      desc: isEs ? 'Marca blanca completa para clínicas con equipo.' : 'Full white-label scalability for multi-clinician teams.',
      ctaLabel: isEs ? 'Contactar Ventas (Beta)' : 'Contact Sales (Beta)',
      features: isEs
        ? ['5 profesionales · 250 pacientes activos', 'Agente IA clínico ilimitado', 'Permisos por rol (Médico/Coach/Nutrición)']
        : ['5 clinicians · 250 active patients', 'Unlimited AI clinical briefing agent', 'Role-based permissions'],
      highlight: false,
    },
  ];

  const addons = [
    { label: isEs ? '+50 pacientes activos' : '+50 active patients', price: `${fmt(29, 200)} ${moUnit}` },
    { label: isEs ? '+5 pacientes / +5 GB' : '+5 patients / +5 GB pack', price: `${fmt(10, 70)} ${moUnit}` },
    { label: isEs ? 'Profesional adicional' : 'Extra clinician seat', price: `${fmt(38, 250)} ${moUnit}` },
    { label: isEs ? 'Sede / clínica adicional' : 'Extra clinic location', price: `${fmt(99, 650)} ${moUnit}` },
  ];

  const optionCardStyle = (active) => ({
    width: '100%',
    textAlign: 'left',
    backgroundColor: active ? '#f0f9ff' : '#ffffff',
    border: active ? '1.5px solid #0284c7' : '1px solid #e2e8f0',
    borderRadius: '10px',
    padding: '10px 12px',
    cursor: 'pointer',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
  });

  return (
    <section
      aria-label={mode === 'b2b' ? (isEs ? 'Tarifas B2B para clínicas' : 'B2B clinic pricing') : (isEs ? 'Configurador ETERNA B2C' : 'ETERNA B2C configurator')}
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
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {mode === 'b2b' ? <Building2 size={16} color="#0284c7" /> : <Sparkles size={16} color="#0284c7" />}
            <strong style={{ fontSize: '0.98rem', color: '#003666' }}>
              {mode === 'b2b'
                ? (isEs ? 'Planes y Tarifas para Clínicas (B2B)' : 'B2B Clinic Platform Pricing')
                : (isEs ? 'Configura tu plan ETERNA® (Paso a paso)' : 'Configure your ETERNA® plan')}
            </strong>
          </div>
          <span style={{ fontSize: '0.76rem', color: '#5f6368' }}>
            {mode === 'b2b'
              ? (isEs ? 'Beta Clínica gratuita hasta el 31 de enero de 2027. Tarifas estándar post-beta:' : 'Free Clinic Beta active until 31 January 2027. Standard post-beta tiers:')
              : (isEs ? 'Empieza con GEN age (ADN) y la suscripción anual recomendada. Cambia cualquier opción y mira qué obtienes.' : 'Start with GEN age (DNA) and the recommended annual subscription. Customize any option to see what you get.')}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {mode === 'b2b' && (
            <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '999px', padding: '2px', border: '1px solid #dadce0' }}>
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
                      minHeight: '36px',
                      padding: '4px 12px',
                      fontSize: '0.72rem',
                      fontWeight: act ? 750 : 600,
                      backgroundColor: act ? '#003666' : 'transparent',
                      color: act ? '#ffffff' : '#5f6368',
                      cursor: 'pointer',
                      touchAction: 'manipulation',
                    }}
                  >
                    {isEs ? b.es : b.en}
                  </button>
                );
              })}
            </div>
          )}
          <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '999px', padding: '2px', border: '1px solid #dadce0' }}>
            {['EUR', 'USD', 'AED'].map((c) => {
              const act = currency === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  style={{
                    border: 'none',
                    borderRadius: '999px',
                    minHeight: '36px',
                    padding: '4px 12px',
                    fontSize: '0.72rem',
                    fontWeight: act ? 750 : 600,
                    backgroundColor: act ? '#003666' : 'transparent',
                    color: act ? '#ffffff' : '#5f6368',
                    cursor: 'pointer',
                    touchAction: 'manipulation',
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
          <div className="eterna-b2b-pricing-grid">
            {clinicTiers.map((tier) => (
              <div
                key={tier.id}
                className={`eterna-b2b-tier-card${tier.highlight ? ' eterna-b2b-tier-card--recommended' : ''}${tier.id === 'growth' ? ' eterna-b2b-tier-card--scale' : ''}`}
              >
                <div className="eterna-b2b-tier-body" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                    <strong style={{ fontSize: '0.94rem', color: '#0f172a' }}>{tier.name}</strong>
                    <span style={{ fontSize: '0.64rem', fontWeight: 700, color: tier.highlight ? '#003666' : '#5f6368', backgroundColor: tier.highlight ? '#f1f5f9' : '#f8fafc', border: '1px solid #dadce0', borderRadius: '999px', padding: '2px 8px' }}>
                      {tier.badge}
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.4rem', fontWeight: 850, color: '#0f172a' }}>{tier.price}</span>
                    <span style={{ fontSize: '0.72rem', color: '#5f6368', fontWeight: 600 }}>{tier.period}</span>
                  </div>
                  <span style={{ fontSize: '0.75rem', color: '#5f6368', lineHeight: 1.4 }}>{tier.desc}</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', marginTop: '4px' }}>
                    {tier.features.map((f) => (
                      <div key={f} style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.75rem', color: '#334155' }}>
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
                    className={`eterna-b2b-tier-cta ${tier.highlight ? 'gcp-btn-primary' : 'gcp-btn-secondary'}`}
                    style={{
                      width: '100%',
                      minHeight: '44px',
                      borderRadius: '8px',
                      border: tier.highlight ? 'none' : '1px solid #dadce0',
                      backgroundColor: tier.highlight ? '#003666' : '#ffffff',
                      color: tier.highlight ? '#ffffff' : '#3c4043',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {tier.ctaLabel}
                  </button>
                )}
              </div>
            ))}
          </div>

          <details className="eterna-faq-item" style={{ backgroundColor: '#f8fafc', border: '1px solid #dadce0', borderRadius: '10px', padding: '10px 12px' }}>
            <summary style={{ fontSize: '0.76rem', fontWeight: 750, color: '#3c4043', cursor: 'pointer', listStyle: 'none', minHeight: '28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>{isEs ? 'Ampliaciones opcionales (Add-ons)' : 'Optional Scalability Add-ons'}</span>
              <span style={{ fontSize: '0.7rem', color: '#5f6368' }}>{isEs ? 'Ver tarifas ▾' : 'View rates ▾'}</span>
            </summary>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '6px', marginTop: '10px' }}>
              {addons.map((a) => (
                <div key={a.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '7px', padding: '6px 9px', fontSize: '0.74rem' }}>
                  <span style={{ color: '#334155', fontWeight: 500 }}>{a.label}</span>
                  <strong style={{ color: '#003666', whiteSpace: 'nowrap' }}>{a.price}</strong>
                </div>
              ))}
            </div>
          </details>

          {/* Official B2B Feature Matrix (from ETERNA Clinics PDF) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <strong style={{ fontSize: '0.86rem', color: '#003666' }}>
                {isEs ? 'Comparativa completa de funciones (Feature Matrix)' : 'Full B2B Feature Matrix'}
              </strong>
              <a
                href="https://app.eternadx.com"
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '6px 11px',
                  borderRadius: '7px',
                  border: '1px solid #0284c7',
                  backgroundColor: '#f0f9ff',
                  color: '#003666',
                  fontSize: '0.74rem',
                  fontWeight: 750,
                  textDecoration: 'none',
                }}
              >
                <span>{isEs ? 'Abrir Portal Live ETERNA' : 'Open Live ETERNA Portal'}</span>
                <ExternalLink size={12} />
              </a>
            </div>
            <DataTable
              pageSize={10}
              searchable={false}
              showPagination={false}
              data={[
                { id: 'profiles', feat: isEs ? 'Perfiles individuales de paciente' : 'Individual Patient Profiles', free: '✓', starter: '✓', growth: '✓' },
                { id: 'multi', feat: isEs ? 'Multiómica (ADN, Sangre, Wearables)' : 'Multiomics (DNA, Blood, Wearables)', free: '✓', starter: '✓', growth: '✓' },
                { id: 'ai_pre', feat: isEs ? 'Pre-interpretación IA de archivos' : 'AI File Pre-Interpretation', free: '—', starter: '100 / mo', growth: isEs ? 'Ilimitado' : 'Unlimited' },
                { id: 'brand', feat: isEs ? 'Branding propio / Marca blanca' : 'Own Branding / White-label', free: '—', starter: isEs ? 'Logo y color' : 'Logo & Color', growth: isEs ? 'Marca blanca total' : 'Full White-label' },
                { id: 'ref', feat: isEs ? 'Programa de referidos' : 'Referral Program', free: '—', starter: '✓', growth: '✓' },
                { id: 'roles', feat: isEs ? 'Roles y permisos de equipo' : 'Team Roles & Permissions', free: '—', starter: isEs ? 'Add-on opcional' : 'Optional Add-on', growth: '✓' },
                { id: 'agent', feat: isEs ? 'Agente IA (sugerencias / briefings)' : 'AI Agent (Suggestions / Briefings)', free: '—', starter: '—', growth: '✓' },
                { id: 'mkt', feat: isEs ? 'Listado en Marketplace profesional' : 'Professional Marketplace Listing', free: '—', starter: '✓', growth: '✓' },
                { id: 'sup', feat: isEs ? 'Soporte' : 'Support', free: isEs ? 'Centro ayuda' : 'Help Center', starter: 'Email (40h)', growth: '24h + Chat' },
              ]}
              columns={[
                { key: 'feat', header: isEs ? 'Función' : 'Feature', label: isEs ? 'Función' : 'Feature', width: '40%', render: (v) => <strong style={{ fontSize: '0.76rem', color: '#0f172a' }}>{v}</strong> },
                { key: 'free', header: 'Free', label: 'Free', width: '18%', align: 'center', render: (v) => <span style={{ fontSize: '0.74rem', color: v === '—' ? '#94a3b8' : '#15803d', fontWeight: v === '✓' ? 800 : 500 }}>{v}</span> },
                { key: 'starter', header: 'Starter', label: 'Starter', width: '21%', align: 'center', render: (v) => <span style={{ fontSize: '0.74rem', color: v === '—' ? '#94a3b8' : '#0369a1', fontWeight: v === '✓' ? 800 : 600 }}>{v}</span> },
                { key: 'growth', header: 'Growth', label: 'Growth', width: '21%', align: 'center', render: (v) => <span style={{ fontSize: '0.74rem', color: '#003666', fontWeight: 750 }}>{v}</span> },
              ]}
            />
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {/* B2C Mode Switcher: Build my own vs ETERNAi 360 All-in-One Year */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', backgroundColor: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '4px', width: 'fit-content' }}>
            {[
              { id: 'custom', en: 'Build my own plan', es: 'Configurar a medida' },
              { id: '360', en: 'ETERNAi 360 (All-in-One Year)', es: 'ETERNAi 360 (Todo en 1 año)' },
            ].map((tab) => {
              const act = b2cMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setB2cMode(tab.id)}
                  style={{
                    border: 'none',
                    borderRadius: '7px',
                    padding: '6px 12px',
                    fontSize: '0.76rem',
                    fontWeight: act ? 800 : 600,
                    backgroundColor: act ? '#003666' : 'transparent',
                    color: act ? '#ffffff' : '#475569',
                    cursor: 'pointer',
                  }}
                >
                  {isEs ? tab.es : tab.en}
                </button>
              );
            })}
          </div>

          {b2cMode === '360' ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px', alignItems: 'start' }}>
              <div style={{ backgroundColor: '#f0f9ff', border: '1.5px solid #0284c7', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#ffffff', border: '1px solid #7dd3fc', borderRadius: '999px', padding: '2px 8px' }}>
                      {isEs ? 'PROGRAMA ANUAL COMPLETO' : 'ALL-IN-ONE 1-YEAR PROGRAM'}
                    </span>
                    <h3 style={{ margin: '6px 0 2px', fontSize: '1.08rem', fontWeight: 850, color: '#003666' }}>
                      ETERNAi 360 — 12 {isEs ? 'Meses Guiados' : 'Guided Months'}
                    </h3>
                    <span style={{ fontSize: '0.76rem', color: '#475569' }}>
                      {isEs
                        ? 'Todo tu mapa de longevidad unido: hardware, ADN, analíticas x2, microbiota x2 y 4 revisiones.'
                        : 'Your complete longevity stack in one guided program: ring, DNA, blood x2, gut x2 & 4 reviews.'}
                    </span>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong style={{ display: 'block', fontSize: '1.1rem', color: '#003666' }}>
                      {isEs ? 'Bajo presupuesto' : 'Quoted on request'}
                    </strong>
                    <span style={{ fontSize: '0.68rem', color: '#0f766e', fontWeight: 700 }}>
                      {isEs ? 'Ahorro vs compra suelta' : 'Bundled 1-year quote'}
                    </span>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '7px' }}>
                  {[
                    { target: 'rings', text: isEs ? '1× Anillo ETERNAi (micrófono y voz)' : '1× ETERNAi Smart Ring (voice mic)' },
                    { target: 'app', text: isEs ? '12 meses App ETERNA® Pro (8 wearables)' : '12 mos ETERNA® App Pro (8 wearables)' },
                    { target: 'dna', varId: 'gen-age', text: isEs ? '1× GEN age ADN (~700k variantes)' : '1× GEN age DNA (~700k variants)' },
                    { target: 'agescan', varId: '48', text: isEs ? '2× AgeScan Advanced (Mes 0 y Mes 6)' : '2× AgeScan Advanced (Mo 0 & Mo 6)' },
                    { target: 'microbiota', text: isEs ? '2× Microbiota intestinal (Mes 0 y Mes 12)' : '2× Gut Microbiota (Mo 0 & Mo 12)' },
                    { target: '360', text: isEs ? '4× Revisiones trimestrales guiadas' : '4× Quarterly guided reviews' },
                  ].map((item) => (
                    <div key={item.text} style={{ backgroundColor: '#ffffff', border: '1px solid #bae6fd', borderRadius: '8px', padding: '8px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', fontSize: '0.74rem', color: '#0f172a' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                        <CheckCircle2 size={13} color="#15803d" style={{ flexShrink: 0 }} />
                        {item.text}
                      </span>
                      {onInspectItem && (
                        <button
                          type="button"
                          onClick={() => inspect(item.target, item.varId || null)}
                          style={{ border: 'none', background: 'transparent', color: '#0284c7', fontSize: '0.67rem', fontWeight: 700, cursor: 'pointer', padding: 0, textDecoration: 'underline', flexShrink: 0 }}
                        >
                          {isEs ? 'Ver' : 'View'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <strong style={{ fontSize: '0.9rem', color: '#003666' }}>
                  {isEs ? 'Comparativa rápida vs compra suelta' : 'Quick comparison vs à la carte'}
                </strong>
                <div style={{ fontSize: '0.75rem', color: '#334155', lineHeight: 1.45, display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <span>• <strong>{isEs ? 'Valor parcial conocido:' : 'Known standalone components:'}</strong> {fmt(199 + 217 * 2 + 59, 1300 + 1450 * 2 + 400)}</span>
                  <span style={{ fontSize: '0.69rem', color: '#64748b' }}>
                    {isEs
                      ? '(GEN age + 2× AgeScan 48 + 12m App — sin contar aún el Anillo ETERNAi, las 2 Microbiotas ni las 4 revisiones trimestrales).'
                      : '(GEN age + 2× AgeScan 48 + 12m App — before adding ETERNAi Ring, 2× Microbiota & 4 quarterly reviews).'}
                  </span>
                </div>
                {onRequestBeta && (
                  <button
                    type="button"
                    onClick={onRequestBeta}
                    style={{ width: '100%', minHeight: '40px', borderRadius: '8px', border: 'none', backgroundColor: '#003666', color: '#ffffff', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                  >
                    <span>{isEs ? 'Solicitar presupuesto ETERNAi 360' : 'Request ETERNAi 360 Quote'}</span>
                    <ArrowRight size={14} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    const msg = isEs
                      ? `Me interesa el programa anual ETERNAi 360 (12 meses): Anillo ETERNAi + App 12m + GEN age + 2x AgeScan 48 + 2x Microbiota + 4 revisiones. Divisa preferida: ${currency}.`
                      : `I am interested in the ETERNAi 360 1-year guided program: ETERNAi Ring + 12m App + GEN age + 2x AgeScan 48 + 2x Microbiota + 4 reviews. Preferred currency: ${currency}.`;
                    try {
                      await navigator.clipboard.writeText(msg);
                      toast.success(isEs ? 'Resumen 360 copiado para WhatsApp' : '360 summary copied for WhatsApp');
                    } catch {
                      toast.error(isEs ? 'No se pudo copiar' : 'Could not copy');
                    }
                  }}
                  style={{ width: '100%', minHeight: '36px', borderRadius: '8px', border: '1px solid #cbd5e1', backgroundColor: '#ffffff', color: '#003666', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                >
                  <MessageCircle size={14} />
                  {isEs ? 'Copiar resumen 360 para WhatsApp' : 'Copy 360 summary for WhatsApp'}
                </button>
              </div>
            </div>
          ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px', alignItems: 'start' }}>
          {/* LEFT: 4-step Apple-style configurator */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Step 1: Base DNA */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? '1. Base recomendada (por defecto)' : '1. Recommended base (default)'}
              </div>
              <button type="button" onClick={() => setIncludeGen((v) => !v)} style={optionCardStyle(includeGen)}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <CheckCircle2 size={15} color={includeGen ? '#0284c7' : '#cbd5e1'} />
                    GEN age (DNA)
                  </span>
                  <span style={{ fontSize: '0.84rem', fontWeight: 800, color: '#003666' }}>{fmt(199, 1300)}</span>
                </div>
                <span style={{ fontSize: '0.74rem', color: '#475569', lineHeight: 1.4 }}>
                  {isEs
                    ? 'Qué obtienes: kit de saliva en casa (1 vez en la vida), ~700k variantes y mapa fijo de nutrición, deporte y longevidad.'
                    : 'What you get: 1-time saliva kit at home, ~700k variants & your lifetime nutrition, fitness and longevity blueprint.'}
                </span>
                {renderDetailLink('dna', 'gen-age')}
              </button>
            </div>

            {/* Step 2: Optional blood snapshot */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? '2. Analítica de sangre (opcional)' : '2. Blood snapshot (optional)'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {[
                  { id: 'none', target: null, varId: null, title: isEs ? 'Sin analítica ahora' : 'No blood panel now', price: `+${fmt(0, 0)}`, desc: isEs ? 'Empieza solo con ADN y añade sangre más adelante.' : 'Start with DNA only and add bloodwork anytime.' },
                  { id: 'basic', target: 'agescan', varId: '35', title: 'AgeScan Basic (35)', price: `+${fmt(54, 360)}`, desc: isEs ? 'Qué obtienes: 35 marcadores base (hematología, hígado, riñón, hierro y glucosa).' : 'What you get: 35 core markers (hematology, liver, kidney, iron & glucose).' },
                  { id: 'advanced', target: 'agescan', varId: '48', title: 'AgeScan Advanced (48)', price: `+${fmt(217, 1450)}`, desc: isEs ? 'Qué obtienes: los 48 marcadores completos (+ApoB, Lp(a), hormonas y HbA1c).' : 'What you get: all 48 complete markers (+ApoB, Lp(a), hormones & HbA1c).' },
                ].map((opt) => (
                  <button key={opt.id} type="button" onClick={() => setBloodTier(opt.id)} style={optionCardStyle(bloodTier === opt.id)}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{opt.title}</strong>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#003666' }}>{opt.price}</span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#475569' }}>{opt.desc}</span>
                    {opt.target && renderDetailLink(opt.target, opt.varId)}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3: Subscription (Recommended!) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? '3. Suscripción al servicio (recomendada)' : '3. Service subscription (recommended)'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {[
                  {
                    id: 'annual',
                    target: 'app',
                    linkLabel: isEs ? 'Ver App y Wearables' : 'View App & Wearables',
                    title: isEs ? 'App + 8 Wearables — Anual' : 'App + 8 Wearables — Annual',
                    badge: isEs ? 'RECOMENDADO' : 'RECOMMENDED',
                    price: `${fmt(59, 400)} ${yrUnit}`,
                    desc: isEs ? 'Qué obtienes: tendencias HRV/sueño 24/7, alertas y pautas actualizadas (ahorras 2 meses).' : 'What you get: 24/7 HRV/sleep trends, alerts & updated plans (save 2 months).',
                  },
                  {
                    id: 'monthly',
                    target: 'app',
                    linkLabel: isEs ? 'Ver App y Wearables' : 'View App & Wearables',
                    title: isEs ? 'App + 8 Wearables — Mensual' : 'App + 8 Wearables — Monthly',
                    badge: null,
                    price: `${currency === 'EUR' ? '€5.90' : currency === 'USD' ? `$${toUsd(5.9, 2).toFixed(2)}` : 'AED 40'} ${moUnit}`,
                    desc: isEs ? 'Qué obtienes: exactamente lo mismo con pago flexible mes a mes.' : 'What you get: exact same app & sync with flexible month-to-month billing.',
                  },
                  {
                    id: 'none',
                    target: null,
                    linkLabel: null,
                    title: isEs ? 'Sin suscripción' : 'No subscription',
                    badge: null,
                    price: fmt(0, 0),
                    desc: isEs ? 'Solo recibirás los resultados estáticos de tus pruebas.' : 'You receive static test results without continuous wearable tracking.',
                  },
                ].map((opt) => (
                  <button key={opt.id} type="button" onClick={() => setSubPlan(opt.id)} style={optionCardStyle(subPlan === opt.id)}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{opt.title}</strong>
                        {opt.badge && (
                          <span style={{ fontSize: '0.58rem', fontWeight: 800, color: '#15803d', backgroundColor: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '999px', padding: '1px 6px' }}>
                            {opt.badge}
                          </span>
                        )}
                      </span>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#003666' }}>{opt.price}</span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#475569' }}>{opt.desc}</span>
                    {opt.target && renderDetailLink(opt.target, null, opt.linkLabel)}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 4: Advanced optional add-ons */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? '4. Extras avanzados (opcionales)' : '4. Advanced add-ons (optional)'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {[
                  {
                    active: includeProAge,
                    toggle: () => setIncludeProAge((v) => !v),
                    target: 'proage',
                    title: isEs ? 'ProAge™ (Edad Biológica por Órgano)' : 'ProAge™ (Organ Biological Age)',
                    price: currency === 'EUR' ? '+€1,500' : currency === 'USD' ? `+$${toUsd(1500).toLocaleString('en-US')}` : '+€1,500',
                    desc: isEs ? 'Qué obtienes: 5 relojes proteómicos en sangre (precio base EUR).' : 'What you get: 5 serum proteomic organ clocks (EUR base price).',
                  },
                  {
                    active: includeMicrobiota,
                    toggle: () => setIncludeMicrobiota((v) => !v),
                    target: 'microbiota',
                    title: isEs ? 'Microbiota Intestinal' : 'Gut Microbiota Test',
                    price: isEs ? 'Bajo presupuesto' : 'Quoted',
                    desc: isEs ? 'Qué obtienes: perfil de especies intestinales desde casa.' : 'What you get: species-level gut profile from home.',
                  },
                  {
                    active: includeRing,
                    toggle: () => setIncludeRing((v) => !v),
                    target: 'rings',
                    title: isEs ? 'Smart Ring (ETERNAi / Health)' : 'Smart Ring (ETERNAi / Health)',
                    price: isEs ? 'Bajo presupuesto' : 'Quoted',
                    desc: isEs ? 'Qué obtienes: anillo ligero 24/7 para sueño, HRV y SpO2.' : 'What you get: slim 24/7 ring for sleep, HRV & SpO2.',
                  },
                ].map((opt) => (
                  <button key={opt.title} type="button" onClick={opt.toggle} style={optionCardStyle(opt.active)}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <span style={{ fontSize: '0.82rem', fontWeight: 750, color: '#0f172a', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <CheckCircle2 size={14} color={opt.active ? '#0284c7' : '#cbd5e1'} />
                        {opt.title}
                      </span>
                      <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#003666' }}>{opt.price}</span>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#475569' }}>{opt.desc}</span>
                    {renderDetailLink(opt.target, null)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Sticky live summary */}
          <div
            style={{
              backgroundColor: '#f8fafc',
              border: '1.5px solid #0284c7',
              borderRadius: '12px',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              position: 'sticky',
              top: '76px',
            }}
          >
            <strong style={{ fontSize: '0.94rem', color: '#003666' }}>
              {isEs ? 'Tu resumen (desglose en vivo)' : 'Your summary (live breakdown)'}
            </strong>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingBottom: '10px', borderBottom: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#334155' }}>
                <span>{isEs ? 'Pago único (tests)' : 'One-time (tests)'}</span>
                <strong style={{ fontSize: '1.08rem', color: '#003666' }}>{oneTimeLabel}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#334155' }}>
                <span>{subLabel}</span>
                <strong style={{ fontSize: '0.95rem', color: '#0f766e' }}>{subPriceText}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
              <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {isEs ? 'Lo que obtienes con tu plan' : 'What you get with this plan'}
              </span>
              {includedItems.length > 0 ? includedItems.map((item) => (
                <div key={item.text} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '6px', fontSize: '0.75rem', color: '#1e293b', lineHeight: 1.4 }}>
                  <span style={{ display: 'flex', alignItems: 'flex-start', gap: '6px' }}>
                    <CheckCircle2 size={13} color="#15803d" style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>{item.text}</span>
                  </span>
                  {onInspectItem && (
                    <button
                      type="button"
                      onClick={() => inspect(item.target, item.varId)}
                      style={{ border: 'none', background: 'transparent', color: '#0284c7', fontSize: '0.68rem', fontWeight: 700, cursor: 'pointer', flexShrink: 0, padding: 0, textDecoration: 'underline' }}
                    >
                      {isEs ? 'Detalles' : 'Details'}
                    </button>
                  )}
                </div>
              )) : (
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  {isEs ? 'Selecciona al menos una opción a la izquierda.' : 'Select at least one option on the left.'}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '6px' }}>
              {onRequestBeta && (
                <button
                  type="button"
                  onClick={onRequestBeta}
                  style={{
                    width: '100%',
                    minHeight: '40px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#003666',
                    color: '#ffffff',
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                  }}
                >
                  <span>{isEs ? 'Solicitar esta configuración' : 'Request this configuration'}</span>
                  <ArrowRight size={14} />
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(buildSummaryText());
                    toast.success(isEs ? 'Resumen copiado para WhatsApp' : 'Summary copied for WhatsApp');
                  } catch {
                    toast.error(isEs ? 'No se pudo copiar' : 'Could not copy summary');
                  }
                }}
                style={{
                  width: '100%',
                  minHeight: '36px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  backgroundColor: '#ffffff',
                  color: '#003666',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                }}
              >
                <MessageCircle size={14} />
                {isEs ? 'Copiar resumen para WhatsApp' : 'Copy summary for WhatsApp'}
              </button>
            </div>
          </div>
        </div>
          )}
        </div>
      )}

      <div style={{ fontSize: '0.68rem', color: '#64748b' }}>
        {currency === 'USD'
          ? (isEs
              ? `Precios orientativos en USD (ref. 1 EUR = ${usdRate} USD · sin IVA / sujeto a tasas regionales). ProAge™ usa base €1,500.`
              : `Indicative USD pricing (ref. 1 EUR = ${usdRate} USD · excl. VAT / regional lab rates). ProAge™ reflects base €1,500 rate.`)
          : (isEs
              ? 'Precios orientativos (sin IVA / sujetos a tasas de laboratorio regional). ProAge™ usa precio base EUR (€1,500).'
              : 'Indicative pricing (excl. VAT / regional lab rates). ProAge™ reflects base EUR rate (€1,500).')}
      </div>
    </section>
  );
}
