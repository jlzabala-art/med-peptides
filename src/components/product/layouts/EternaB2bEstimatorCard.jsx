'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Building2, Check, CheckCircle2, Link2, Mail, MessageCircle } from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import { FX_RATES_FROM_EUR } from '@/constants/fxRates';
import { ETERNA_B2B_TIERS } from '@/constants/eternaPlans';
import './EternaShowcases.css';

const VALID_CURRENCIES = ['EUR', 'USD', 'AED'];
const VALID_PATIENTS = ['1-25', '26-100', '100-300', '300+'];
const VALID_SEATS = ['1-2', '3-5', '6+'];
const VALID_TIERS = ['auto', 'free', 'starter', 'growth'];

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
    VALID_CURRENCIES.includes(String(initialCurrency || '').toUpperCase())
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
  const [hydratedFromUrl, setHydratedFromUrl] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  // Hydrate estimator state from URL query params (enables shareable UAE/AED links)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const cur = (params.get('cur') || '').toUpperCase();
    const pts = params.get('pts') || '';
    const st = params.get('seats') || '';
    const tr = (params.get('tier') || '').toLowerCase();
    const kitsParam = params.get('kits');

    if (VALID_CURRENCIES.includes(cur)) setCurrency(cur);
    if (VALID_PATIENTS.includes(pts)) setPatients(pts);
    if (VALID_SEATS.includes(st)) setSeats(st);
    if (VALID_TIERS.includes(tr)) setSelectedTier(tr);
    if (kitsParam !== null) {
      const list = kitsParam.split(',').map((k) => k.trim().toLowerCase()).filter(Boolean);
      setStarterKits({
        gen: list.includes('gen'),
        proage: list.includes('proage'),
        agescan: list.includes('agescan'),
      });
    }
    setHydratedFromUrl(true);
  }, []);

  // Keep URL query params synced after hydration (preserving audience/view/module)
  useEffect(() => {
    if (!hydratedFromUrl || typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('cur', currency);
    url.searchParams.set('pts', patients);
    url.searchParams.set('seats', seats);
    if (selectedTier !== 'auto') url.searchParams.set('tier', selectedTier);
    else url.searchParams.delete('tier');
    const activeKits = Object.entries(starterKits).filter(([, v]) => v).map(([k]) => k);
    if (activeKits.length > 0) url.searchParams.set('kits', activeKits.join(','));
    else url.searchParams.delete('kits');
    safeReplaceState(url.toString());
  }, [hydratedFromUrl, currency, patients, seats, selectedTier, starterKits]);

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
  const emailSubject = isEs
    ? `Propuesta B2B ETERNA® — ${tierObj.label} (${patients} pac.)`
    : `ETERNA® B2B Clinic Proposal — ${tierObj.label} (${patients} pts)`;
  const mailtoUrl = `mailto:info@atlashealth-services.com?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(summaryText)}`;

  const handleCopyEstimateLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success(isEs ? 'Enlace de estimación copiado ✓' : 'Estimate link copied ✓');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error(isEs ? 'No se pudo copiar el enlace' : 'Could not copy link');
    }
  };

  return (
    <section
      className="eterna-b2b-est-card"
      aria-label={isEs ? 'Configurador rápido de plan B2B' : 'Quick B2B clinic plan configurator'}
      style={{
        backgroundColor: '#f8fafc',
        border: '1.5px solid #bae6fd',
        borderRadius: '14px',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div className="eterna-b2b-est-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
          <Building2 size={15} color="#003666" style={{ flexShrink: 0 }} />
          <strong style={{ fontSize: '0.9rem', color: '#003666', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {isEs ? 'Configura tu plan (B2B)' : 'Configure clinic plan (B2B)'}
          </strong>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'nowrap' }}>
          <button
            type="button"
            onClick={handleCopyEstimateLink}
            aria-label={isEs ? 'Copiar enlace de estimación' : 'Copy estimate link'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              minHeight: '34px',
              padding: '0 10px',
              borderRadius: '999px',
              border: '1px solid #cbd5e1',
              backgroundColor: copiedLink ? '#f0fdf4' : '#ffffff',
              color: copiedLink ? '#15803d' : '#334155',
              fontSize: '0.7rem',
              fontWeight: 700,
              cursor: 'pointer',
              touchAction: 'manipulation',
              whiteSpace: 'nowrap',
            }}
          >
            {copiedLink ? <Check size={12} /> : <Link2 size={12} />}
            <span className="eterna-hide-xs">{copiedLink ? (isEs ? 'Copiado' : 'Copied') : (isEs ? 'Copiar enlace' : 'Copy link')}</span>
            <span className="eterna-show-xs">{copiedLink ? '✓' : 'Link'}</span>
          </button>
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
                    minHeight: '30px',
                    padding: '2px 9px',
                    fontSize: '0.68rem',
                    fontWeight: act ? 750 : 600,
                    backgroundColor: act ? '#003666' : 'transparent',
                    color: act ? '#ffffff' : '#475569',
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

      <div className="eterna-b2b-est-grid">
        {/* Step 1: Volume & Seats */}
        <div className="eterna-b2b-est-box" style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: 750, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs ? '1. Tamaño de clínica' : '1. Clinic size'}
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#334155', fontWeight: 600, marginBottom: '4px' }}>
              {isEs ? 'Pacientes activos / mes' : 'Active patients / month'}
            </div>
            <div className="eterna-b2b-est-patients">
              {['1-25', '26-100', '100-300', '300+'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setPatients(opt)}
                  style={{
                    minHeight: '38px',
                    padding: '4px 6px',
                    borderRadius: '7px',
                    border: patients === opt ? '1px solid #003666' : '1px solid #cbd5e1',
                    backgroundColor: patients === opt ? '#003666' : '#ffffff',
                    color: patients === opt ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
                    fontWeight: 650,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.72rem', color: '#334155', fontWeight: 600, marginBottom: '4px' }}>
              {isEs ? 'Profesionales / usuarios' : 'Clinicians / seats'}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '6px' }}>
              {['1-2', '3-5', '6+'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSeats(opt)}
                  style={{
                    minHeight: '38px',
                    padding: '4px 8px',
                    borderRadius: '7px',
                    border: seats === opt ? '1px solid #003666' : '1px solid #cbd5e1',
                    backgroundColor: seats === opt ? '#003666' : '#ffffff',
                    color: seats === opt ? '#ffffff' : '#334155',
                    fontSize: '0.72rem',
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
        <div className="eterna-b2b-est-box" style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ fontSize: '0.68rem', fontWeight: 750, color: '#475569', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs ? '2. Nivel y kits iniciales' : '2. Tier & starter kits'}
          </div>
          <div className="eterna-b2b-est-tiers">
            {Object.values(tiers).map((t) => {
              const act = activeTier === t.id;
              const isRec = recommendedTier === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTier(t.id)}
                  className="eterna-b2b-est-tier-btn"
                  style={{
                    border: act ? '1.5px solid #003666' : '1px solid #dadce0',
                    backgroundColor: act ? '#003666' : '#ffffff',
                    color: act ? '#ffffff' : '#3c4043',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.76rem', fontWeight: act ? 800 : 650, color: act ? '#ffffff' : '#0f172a' }}>
                    {act && <CheckCircle2 size={12} color="#ffffff" style={{ flexShrink: 0 }} />}
                    <span>{t.label}</span>
                    {isRec && (
                      <span className="eterna-b2b-est-rec" style={{ fontSize: '0.56rem', fontWeight: 800, color: act ? '#003666' : '#0369a1', backgroundColor: act ? '#ffffff' : '#e0f2fe', padding: '1px 5px', borderRadius: '999px' }}>
                        {isEs ? 'Rec.' : 'Rec.'}
                      </span>
                    )}
                  </span>
                  <span style={{ fontSize: '0.76rem', fontWeight: 800, color: act ? '#e0f2fe' : '#003666', whiteSpace: 'nowrap' }}>
                    {fmtMo(t.eurMo)}/mo
                  </span>
                </button>
              );
            })}
          </div>
          <div className="eterna-b2b-est-kits">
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
                    minHeight: '38px',
                    padding: '4px 6px',
                    borderRadius: '999px',
                    border: on ? '1.5px solid #003666' : '1px solid #dadce0',
                    backgroundColor: on ? '#f1f5f9' : '#ffffff',
                    color: on ? '#003666' : '#3c4043',
                    fontSize: '0.71rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    touchAction: 'manipulation',
                    whiteSpace: 'nowrap',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {on ? '✓ ' : '+ '}{k.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 3: Summary & Proposal CTA */}
        <div className="eterna-b2b-est-summary">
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

          <div className="eterna-b2b-est-actions">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRequestProposal?.({ tier: activeTier, patients, seats, kits: selectedKitLabels })}
              style={{
                minHeight: '44px',
                padding: '0 16px',
                borderRadius: '8px',
                backgroundColor: '#ffffff',
                color: '#00274c',
                fontSize: '0.8rem',
                fontWeight: 800,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                whiteSpace: 'nowrap',
              }}
            >
              <MessageCircle size={15} />
              <span>{isEs ? 'Pedir propuesta B2B' : 'Request B2B Proposal'}</span>
            </a>
            <a
              href={mailtoUrl}
              onClick={() => onRequestProposal?.({ tier: activeTier, patients, seats, kits: selectedKitLabels, channel: 'email' })}
              style={{
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '8px',
                border: '1px solid rgba(255,255,255,0.42)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#ffffff',
                fontSize: '0.78rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                whiteSpace: 'nowrap',
              }}
            >
              <Mail size={14} />
              <span>{isEs ? 'Enviar por email' : 'Send by email'}</span>
            </a>
            {typeof onOpenDemo === 'function' && (
              <button
                type="button"
                onClick={onOpenDemo}
                style={{
                  minHeight: '44px',
                  padding: '0 14px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.38)',
                  backgroundColor: 'transparent',
                  color: '#ffffff',
                  fontSize: '0.78rem',
                  fontWeight: 650,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px',
                  whiteSpace: 'nowrap',
                }}
              >
                <span>{isEs ? 'Ver demo B2B' : 'Open B2B Demo'}</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
