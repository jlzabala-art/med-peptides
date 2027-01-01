'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRight, Building2, CheckCircle2, MessageCircle } from 'lucide-react';
import { FX_RATES_FROM_EUR } from '@/constants/fxRates';
import { ETERNA_B2B_TIERS } from '@/constants/eternaPlans';

/**
 * EternaB2bEstimatorCard
 * ─────────────────────────────────────────────────────────────────────────────
 * Compact interactive B2B clinic plan estimator mounted above the official
 * B2B pricing matrix (`Free €0 / Starter €39 / Growth €199`). Uses only
 * verified tier prices from `EternaPricingSection` (zero invented pricing).
 */
export default function EternaB2bEstimatorCard({
  lang = 'en',
  initialCurrency = 'EUR',
  onOpenDemo = null,
  onRequestProposal = null,
}) {
  const isEs = lang === 'es';
  const [currency, setCurrency] = useState(
    ['EUR', 'USD', 'AED'].includes(String(initialCurrency || '').toUpperCase())
      ? String(initialCurrency).toUpperCase()
      : 'EUR'
  );
  const [patients, setPatients] = useState('26-100'); // '1-25' | '26-100' | '100-300' | '300+'
  const [seats, setSeats] = useState('1-2'); // '1-2' | '3-5' | '6+'
  const [selectedTier, setSelectedTier] = useState('auto'); // 'auto' | 'free' | 'starter' | 'growth'
  const [starterKits, setStarterKits] = useState({
    gen: true,
    proage: false,
    agescan: false,
  });

  const usdRate = FX_RATES_FROM_EUR.USD || 1.087;
  const aedRate = FX_RATES_FROM_EUR.AED || 3.99;

  const recommendedTier = useMemo(() => {
    if (patients === '100-300' || patients === '300+' || seats === '6+') return 'growth';
    if (patients === '26-100' || seats === '3-5') return 'starter';
    return 'free';
  }, [patients, seats]);

  const activeTier = selectedTier === 'auto' ? recommendedTier : selectedTier;

  const tiers = {
    free: {
      id: ETERNA_B2B_TIERS.free.id,
      label: ETERNA_B2B_TIERS.free.label,
      eurMo: ETERNA_B2B_TIERS.free.eurMo,
      note: isEs ? ETERNA_B2B_TIERS.free.noteEs : ETERNA_B2B_TIERS.free.noteEn,
    },
    starter: {
      id: ETERNA_B2B_TIERS.starter.id,
      label: ETERNA_B2B_TIERS.starter.label,
      eurMo: ETERNA_B2B_TIERS.starter.eurMo,
      note: isEs ? ETERNA_B2B_TIERS.starter.noteEs : ETERNA_B2B_TIERS.starter.noteEn,
    },
    growth: {
      id: ETERNA_B2B_TIERS.growth.id,
      label: ETERNA_B2B_TIERS.growth.label,
      eurMo: ETERNA_B2B_TIERS.growth.eurMo,
      note: isEs ? ETERNA_B2B_TIERS.growth.noteEs : ETERNA_B2B_TIERS.growth.noteEn,
    },
  };

  const fmtMo = (eur) => {
    if (eur === 0) return currency === 'AED' ? 'AED 0' : currency === 'USD' ? '$0' : '€0';
    if (currency === 'USD') return `$${Math.round(eur * usdRate)}`;
    if (currency === 'AED') return `AED ${Math.round(eur * aedRate)}`;
    return `€${eur}`;
  };

  const tierObj = tiers[activeTier] || tiers.starter;

  const selectedKitLabels = [
    starterKits.gen ? 'GEN age (DNA)' : null,
    starterKits.proage ? 'ProAge™' : null,
    starterKits.agescan ? 'AgeScan' : null,
  ].filter(Boolean);

  const summaryText = isEs
    ? `Hola Atlas Health, quiero una propuesta B2B de ETERNA®:\n• Pacientes activos/mes: ${patients}\n• Profesionales: ${seats}\n• Plan seleccionado: ${tierObj.label} (${fmtMo(tierObj.eurMo)}/mes post-beta · Beta €0 hasta 31 ene 2027)\n• Kits iniciales: ${selectedKitLabels.length ? selectedKitLabels.join(', ') : 'Solo software'}`
    : `Hi Atlas Health, I would like a B2B ETERNA® clinic proposal:\n• Active patients/month: ${patients}\n• Clinicians/seats: ${seats}\n• Selected tier: ${tierObj.label} (${fmtMo(tierObj.eurMo)}/mo post-beta · Free Beta €0 until 31 Jan 2027)\n• Starter kits: ${selectedKitLabels.length ? selectedKitLabels.join(', ') : 'Software only'}`;

  const whatsappUrl = `https://wa.me/34644462171?text=${encodeURIComponent(summaryText)}`;

  return (
    <section
      aria-label={isEs ? 'Configurador rápido de plan B2B' : 'Quick B2B clinic plan configurator'}
      style={{
        backgroundColor: '#f8fafc',
        border: '1.5px solid #bae6fd',
        borderRadius: '14px',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Building2 size={16} color="#003666" />
          <strong style={{ fontSize: '0.94rem', color: '#003666' }}>
            {isEs ? 'Configura tu plan de clínica (B2B)' : 'Configure your clinic plan (B2B)'}
          </strong>
        </div>
        <div style={{ display: 'inline-flex', backgroundColor: '#ffffff', borderRadius: '999px', padding: '2px', border: '1px solid #cbd5e1' }}>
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
                  padding: '3px 9px',
                  fontSize: '0.68rem',
                  fontWeight: act ? 750 : 600,
                  backgroundColor: act ? '#003666' : 'transparent',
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '14px',
          alignItems: 'start',
        }}
      >
        {/* Step 1: Volume & Seats */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 750, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs ? '1. Tamaño de clínica' : '1. Clinic size'}
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: '#334155', fontWeight: 600, marginBottom: '5px' }}>
              {isEs ? 'Pacientes activos / mes' : 'Active patients / month'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {['1-25', '26-100', '100-300', '300+'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPatients(opt)}
                  style={{
                    padding: '4px 9px',
                    borderRadius: '7px',
                    border: patients === opt ? '1px solid #003666' : '1px solid #cbd5e1',
                    backgroundColor: patients === opt ? '#003666' : '#ffffff',
                    color: patients === opt ? '#ffffff' : '#334155',
                    fontSize: '0.74rem',
                    fontWeight: 650,
                    cursor: 'pointer',
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.74rem', color: '#334155', fontWeight: 600, marginBottom: '5px' }}>
              {isEs ? 'Profesionales / usuarios' : 'Clinicians / seats'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {['1-2', '3-5', '6+'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSeats(opt)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '7px',
                    border: seats === opt ? '1px solid #003666' : '1px solid #cbd5e1',
                    backgroundColor: seats === opt ? '#003666' : '#ffffff',
                    color: seats === opt ? '#ffffff' : '#334155',
                    fontSize: '0.74rem',
                    fontWeight: 650,
                    cursor: 'pointer',
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Step 2: Tier & Starter Kits */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 750, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs ? '2. Nivel y kits iniciales' : '2. Tier & starter kits'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {Object.values(tiers).map((t) => {
              const act = activeTier === t.id;
              const isRec = recommendedTier === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTier(t.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: act ? '1.5px solid #003666' : '1px solid #e2e8f0',
                    backgroundColor: act ? '#eff6ff' : '#ffffff',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: act ? 800 : 650, color: '#0f172a' }}>
                    {act && <CheckCircle2 size={13} color="#003666" />}
                    <span>{t.label}</span>
                    {isRec && (
                      <span style={{ fontSize: '0.58rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#e0f2fe', padding: '1px 5px', borderRadius: '999px' }}>
                        {isEs ? 'Sugerido' : 'Suggested'}
                      </span>
                    )}
                  </span>
                  <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#003666' }}>
                    {fmtMo(t.eurMo)}/mo
                  </span>
                </button>
              );
            })}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', paddingTop: '2px' }}>
            {[
              { key: 'gen', label: 'GEN age' },
              { key: 'proage', label: 'ProAge™' },
              { key: 'agescan', label: 'AgeScan' },
            ].map((k) => {
              const on = Boolean(starterKits[k.key]);
              return (
                <button
                  key={k.key}
                  type="button"
                  onClick={() => setStarterKits((prev) => ({ ...prev, [k.key]: !prev[k.key] }))}
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    border: on ? '1px solid #0d9488' : '1px solid #cbd5e1',
                    backgroundColor: on ? '#f0fdfa' : '#ffffff',
                    color: on ? '#0f766e' : '#475569',
                    fontSize: '0.71rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {on ? '✓ ' : '+ '}{k.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Summary & Proposal CTA */}
        <div
          style={{
            backgroundColor: '#00274c',
            color: '#ffffff',
            borderRadius: '10px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span style={{ fontSize: '0.66rem', fontWeight: 800, color: '#5eead4', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {isEs ? 'Estimación mensual' : 'Monthly estimate'}
            </span>
            <div style={{ fontSize: '1.45rem', fontWeight: 850, lineHeight: 1.1 }}>
              {fmtMo(tierObj.eurMo)}
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'rgba(255,255,255,0.75)' }}> / mo</span>
            </div>
            <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.85)' }}>
              {tierObj.label} · {patients} {isEs ? 'pac.' : 'pts'} · {seats} {isEs ? 'usuarios' : 'seats'}
            </span>
            <span style={{ fontSize: '0.68rem', color: '#99f6e4', marginTop: '2px' }}>
              {isEs ? 'Free Beta €0 activa hasta el 31 ene 2027' : 'Free Beta €0 active until 31 Jan 2027'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRequestProposal?.({ tier: activeTier, patients, seats, kits: selectedKitLabels })}
              style={{
                minHeight: '38px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                color: '#00274c',
                fontSize: '0.78rem',
                fontWeight: 800,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
              }}
            >
              <MessageCircle size={14} />
              <span>{isEs ? 'Pedir propuesta B2B' : 'Request B2B Proposal'}</span>
            </a>
            {typeof onOpenDemo === 'function' && (
              <button
                type="button"
                onClick={onOpenDemo}
                style={{
                  minHeight: '34px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.32)',
                  backgroundColor: 'transparent',
                  color: '#ffffff',
                  fontSize: '0.74rem',
                  fontWeight: 650,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                }}
              >
                <span>{isEs ? 'Ver demo B2B (7 pasos)' : 'Open B2B Demo (7 steps)'}</span>
                <ArrowRight size={13} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
