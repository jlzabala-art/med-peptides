'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Dna,
  FlaskConical,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import PublicInstitutionalInquiryDrawer from '@/components/shared/PublicInstitutionalInquiryDrawer';
import CopyableId from '@/components/ui/CopyableId';
import StatusBadge from '@/components/ui/StatusBadge';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import {
  ETERNA_AGESCAN_BIOMARKERS,
  ETERNA_CATALOG,
  ETERNA_HUB_MODULES,
  ETERNA_LEGAL_ENTITY,
} from '@/data/eternaRegistry';
import EternaEcosystemInfographics from './EternaEcosystemInfographics';

/**
 * EternaEcosystemHub
 * ─────────────────────────────────────────────────────────────────────────────
 * Single unified product experience for ETERNA Diagnostics® at `/eterna`.
 * Organizes all 10 normalized catalog items into 7 linked module tabs with
 * sub-variant toggles (AgeScan 35/48, Rings Mic/Health, DNA GEN age/Exome).
 *
 * Repository SSOT priority: live Firestore `products` records (passed from
 * `productRepository.server.js`) take precedence over `eternaRegistry.js`.
 */
export default function EternaEcosystemHub({
  initialModule = 'dna',
  initialVariant = null,
  liveProducts = [],
}) {
  const { lang } = useSyncedLanguage();
  const isEs = lang === 'es';
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  const safeInitialMod = ETERNA_HUB_MODULES.some((m) => m.id === initialModule)
    ? initialModule
    : 'dna';
  const [activeModuleId, setActiveModuleId] = useState(safeInitialMod);
  const [selectedVariants, setSelectedVariants] = useState(() => {
    const defaults = {};
    for (const m of ETERNA_HUB_MODULES) {
      if (m.variants.length > 0) {
        defaults[m.id] =
          m.id === safeInitialMod && initialVariant && m.variants.some((v) => v.id === initialVariant)
            ? initialVariant
            : m.variants[0].id;
      }
    }
    return defaults;
  });

  // Index live Firestore products by slug/id for O(1) SSOT lookup
  const liveBySlug = useMemo(() => {
    const map = new Map();
    for (const p of Array.isArray(liveProducts) ? liveProducts : []) {
      if (p?.slug) map.set(p.slug, p);
      if (p?.id) map.set(p.id, p);
    }
    return map;
  }, [liveProducts]);

  const activeModule = useMemo(
    () => ETERNA_HUB_MODULES.find((m) => m.id === activeModuleId) || ETERNA_HUB_MODULES[0],
    [activeModuleId]
  );

  const activeVariantId = activeModule.variants.length > 0
    ? (selectedVariants[activeModule.id] || activeModule.variants[0].id)
    : null;

  const activeSlug = useMemo(() => {
    if (activeModule.variants.length > 0) {
      const hit = activeModule.variants.find((v) => v.id === activeVariantId);
      return hit?.slug || activeModule.defaultSlug;
    }
    return activeModule.defaultSlug;
  }, [activeModule, activeVariantId]);

  const fallbackEntry = useMemo(
    () => ETERNA_CATALOG.find((c) => c.slug === activeSlug) || ETERNA_CATALOG[0],
    [activeSlug]
  );
  const liveDoc = liveBySlug.get(activeSlug) || null;

  // Merge: Firestore live doc ALWAYS wins over static fallback registry
  const view = useMemo(() => ({
    slug: activeSlug,
    canonicalName: liveDoc?.name || fallbackEntry.canonicalName,
    shortName: liveDoc?.shortName || fallbackEntry.shortName,
    category: liveDoc?.category || fallbackEntry.category,
    categoryLabel: isEs ? fallbackEntry.categoryLabelEs : (liveDoc?.categoryLabel || fallbackEntry.categoryLabelEn),
    summary: isEs ? (liveDoc?.descriptionEs || fallbackEntry.summaryEs) : (liveDoc?.description || fallbackEntry.summaryEn),
    sampleType: isEs ? fallbackEntry.sampleTypeEs : (liveDoc?.sampleMatrix || fallbackEntry.sampleTypeEn),
    turnaround: isEs ? fallbackEntry.turnaroundEs : (liveDoc?.turnaround || fallbackEntry.turnaroundEn),
    markerCount: liveDoc?.markerCount || fallbackEntry.markerCount,
    labPartner: liveDoc?.labPartner || fallbackEntry.labPartner,
    featuredMarkers: fallbackEntry.featuredMarkers,
    steps: isEs ? fallbackEntry.stepsEs : fallbackEntry.stepsEn,
    isFromFirestore: Boolean(liveDoc),
  }), [activeSlug, fallbackEntry, isEs, liveDoc]);

  const syncUrl = (modId, varId = null) => {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    const params = new URLSearchParams();
    params.set('module', modId);
    if (varId) params.set('variant', varId);
    window.history.replaceState(null, '', `/eterna?${params.toString()}`);
  };

  const handleSelectModule = (mod) => {
    setActiveModuleId(mod.id);
    const vId = mod.variants.length > 0 ? (selectedVariants[mod.id] || mod.variants[0].id) : null;
    syncUrl(mod.id, vId);
  };

  const handleSelectVariant = (modId, varId) => {
    setSelectedVariants((prev) => ({ ...prev, [modId]: varId }));
    syncUrl(modId, varId);
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(isEs ? 'Enlace de esta variante copiado' : 'Module share link copied');
    } catch {
      toast.error(isEs ? 'No se pudo copiar' : 'Could not copy link');
    }
  };

  const isAgeScan = activeModule.id === 'agescan';
  const isAgeScanAdvanced = activeSlug === 'eterna-agescan-advanced-panel';

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <PublicUnifiedHeader
        brandHref="/eterna"
        hideCurrencySelector={true}
        hideAccountManager={true}
        breadcrumb={[
          { label: 'Home', href: '/' },
          { label: 'ETERNA® Ecosystem' },
        ]}
      />

      <main className="atlas-page-shell" style={{ flex: 1, width: '100%', maxWidth: '1100px', margin: '0 auto', padding: '1.25rem 1rem 4rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          {/* Unified Product Header */}
          <section
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '10px',
              padding: '1.35rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  <StatusBadge status="active" label="ETERNA® Ecosystem" />
                  <StatusBadge status="synced" label="EU · GDPR · 18+" />
                  {view.isFromFirestore && (
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0d9488', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 8px' }}>
                      Live Catalog
                    </span>
                  )}
                </div>
                <h1 style={{ margin: 0, fontSize: '1.60rem', fontWeight: 800, color: '#003666', lineHeight: 1.2 }}>
                  {isEs
                    ? 'ETERNA® — Ecosistema de Longevidad y Multi-ómica'
                    : 'ETERNA® — Unified Longevity & Multi-Omics Ecosystem'}
                </h1>
                <p style={{ margin: '6px 0 0', fontSize: '0.90rem', color: '#475569', maxWidth: '72ch', lineHeight: 1.5 }}>
                  {isEs
                    ? 'Un solo producto modular: elige abajo la modalidad (ADN, Edad Biológica, AgeScan 35/48, Microbiota, Anillos Inteligentes, Programa 360 o Plataforma B2B).'
                    : 'One modular ecosystem: choose a modality below (DNA, Biological Age, AgeScan 35/48, Microbiota, Smart Rings, 360 Program, or B2B Platform).'}
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="gcp-btn-secondary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '40px', padding: '0 12px', fontSize: '0.80rem', fontWeight: 700 }}
                >
                  <Share2 size={14} />
                  <span>{isEs ? 'Compartir módulo' : 'Share Module'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsInquiryOpen(true)}
                  className="gcp-btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '40px', padding: '0 14px', fontSize: '0.80rem', fontWeight: 700 }}
                >
                  <span>{isEs ? 'Solicitar Pack / Quote' : 'Request Partner Pack'}</span>
                </button>
              </div>
            </div>

            {/* Unified Variant Selector Bar */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', paddingTop: '10px', borderTop: '1px solid #e2e8f0' }}>
              {ETERNA_HUB_MODULES.map((mod) => {
                const isActive = mod.id === activeModule.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => handleSelectModule(mod)}
                    style={{
                      minHeight: '38px',
                      padding: '0 13px',
                      borderRadius: '999px',
                      border: isActive ? '1px solid #003666' : '1px solid #cbd5e1',
                      backgroundColor: isActive ? '#003666' : '#f8fafc',
                      color: isActive ? '#ffffff' : '#0f172a',
                      fontSize: '0.80rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {isEs ? mod.labelEs : mod.labelEn}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Module Detail Card */}
          <section
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '10px',
              padding: '1.35rem 1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <StatusBadge status="active" label={view.categoryLabel} />
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  <CopyableId value={view.slug} />
                </span>
              </div>

              {activeModule.variants.length > 0 && (
                <div style={{ display: 'inline-flex', backgroundColor: '#f1f5f9', borderRadius: '8px', padding: '3px', gap: '3px' }}>
                  {activeModule.variants.map((v) => {
                    const selected = v.id === activeVariantId;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => handleSelectVariant(activeModule.id, v.id)}
                        style={{
                          minHeight: '32px',
                          padding: '0 10px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: selected ? '#ffffff' : 'transparent',
                          color: selected ? '#003666' : '#475569',
                          fontWeight: 700,
                          fontSize: '0.76rem',
                          cursor: 'pointer',
                          boxShadow: selected ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                        }}
                      >
                        {isEs ? v.labelEs : v.labelEn}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#003666' }}>
                {view.canonicalName}
              </h2>
              <p style={{ margin: '6px 0 0', fontSize: '0.92rem', color: '#334155', lineHeight: 1.55, maxWidth: '78ch' }}>
                {view.summary}
              </p>
            </div>

            {/* 4 Key Specs Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
              {[
                { icon: FlaskConical, label: isEs ? 'Muestra / Formato' : 'Sample / Format', value: view.sampleType },
                { icon: Clock, label: isEs ? 'Plazo / Frecuencia' : 'Turnaround / Cadence', value: view.turnaround },
                { icon: Activity, label: isEs ? 'Cobertura / Alcance' : 'Markers / Scope', value: view.markerCount },
                { icon: ShieldCheck, label: isEs ? 'Laboratorio / Partner' : 'Lab / Platform Partner', value: view.labPartner },
              ].map((spec) => (
                <div
                  key={spec.label}
                  style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    <spec.icon size={13} color="#0284c7" />
                    <span>{spec.label}</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', marginTop: '4px', lineHeight: 1.35 }}>
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>

            {/* What It Measures */}
            <div>
              <h3 style={{ margin: '6px 0 10px', fontSize: '0.96rem', fontWeight: 800, color: '#003666' }}>
                {isEs ? 'Qué mide / incluye' : 'What It Measures / Includes'}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                {view.featuredMarkers.map((m) => (
                  <div key={m.name} style={{ border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px' }}>
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase' }}>{m.domain}</div>
                    <div style={{ fontSize: '0.88rem', fontWeight: 750, color: '#0f172a', marginTop: '2px' }}>{m.name}</div>
                    <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>{m.note}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Full AgeScan 35 / 48 Biomarker Matrix */}
            {isAgeScan && (
              <div style={{ paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#003666', marginBottom: '8px' }}>
                  {isAgeScanAdvanced
                    ? (isEs ? 'Lista completa: 48 biomarcadores (35 base + 13 Advanced ★)' : 'Full Panel: 48 Biomarkers (35 core + 13 Advanced ★)')
                    : (isEs ? 'Lista base: 35 biomarcadores en sangre' : 'Core Panel: 35 Blood Biomarkers')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                  {ETERNA_AGESCAN_BIOMARKERS.map((grp) => {
                    const list = isAgeScanAdvanced
                      ? [...grp.markers, ...(grp.advancedMarkers || []).map((x) => `${x} ★`)]
                      : grp.markers;
                    if (list.length === 0) return null;
                    return (
                      <div key={grp.group} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '8px 10px' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 750, color: '#003666', marginBottom: '4px' }}>{grp.group}</div>
                        <div style={{ fontSize: '0.75rem', color: '#334155', lineHeight: 1.45 }}>{list.join(' · ')}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3-Step Workflow */}
            <div style={{ paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
              <h3 style={{ margin: '0 0 10px', fontSize: '0.96rem', fontWeight: 800, color: '#003666' }}>
                {isEs ? 'Cómo funciona (3 pasos)' : 'How It Works (3 Steps)'}
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                {view.steps.map((step, i) => (
                  <div key={i} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                    <span style={{ fontWeight: 850, fontSize: '0.76rem', color: '#ffffff', backgroundColor: '#003666', borderRadius: '999px', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      {i + 1}
                    </span>
                    <span style={{ fontSize: '0.84rem', color: '#1e293b', lineHeight: 1.45 }}>{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Atlas-Style Interactive Infographics (4-Layer Map, Comparison Matrix, 12-Month Timeline) */}
          <EternaEcosystemInfographics
            lang={lang}
            activeModuleId={activeModule.id}
            onSelectModule={(modId, varId = null) => {
              const target = ETERNA_HUB_MODULES.find((m) => m.id === modId);
              if (!target) return;
              setActiveModuleId(target.id);
              const resolvedVar = varId && target.variants.some((v) => v.id === varId)
                ? varId
                : (target.variants.length > 0 ? (selectedVariants[target.id] || target.variants[0].id) : null);
              if (resolvedVar) {
                setSelectedVariants((prev) => ({ ...prev, [target.id]: resolvedVar }));
              }
              syncUrl(target.id, resolvedVar);
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />

          {/* How Everything Connects (Quick Overview Strip) */}
          <section style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', fontSize: '0.82rem', color: '#003666' }}>
            <Dna size={16} color="#003666" style={{ flexShrink: 0 }} />
            <span>
              <strong>{isEs ? 'Cómo encajan:' : 'How they connect:'}</strong>{' '}
              {isEs
                ? 'ADN (1 vez en la vida) + AgeScan/ProAge (cada 6–12 meses) + Microbiota (anual) + Anillo diario → todo unificado en la App y Panel B2B.'
                : 'DNA (once in a lifetime) + AgeScan/ProAge (every 6–12 months) + Microbiota (yearly) + Daily Smart Ring → all unified in one App & B2B Dashboard.'}
            </span>
          </section>

          {/* Legal / Wellness Disclaimer */}
          <section style={{ backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '12px 14px', display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '0.78rem', color: '#334155', lineHeight: 1.45 }}>
            <CheckCircle2 size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>{ETERNA_LEGAL_ENTITY.legalName} ({ETERNA_LEGAL_ENTITY.taxId} · {ETERNA_LEGAL_ENTITY.city}):</strong>{' '}
              {isEs ? ETERNA_LEGAL_ENTITY.disclaimerEs : ETERNA_LEGAL_ENTITY.disclaimerEn}
            </div>
          </section>
        </div>
      </main>

      <PublicUnifiedFooter />

      <PublicInstitutionalInquiryDrawer
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        initialProduct={{ name: view.canonicalName, slug: view.slug }}
      />
    </div>
  );
}
