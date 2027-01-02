'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowLeft,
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
  ETERNA_LEGAL_ENTITY,
  resolveEternaProduct,
} from '@/data/eternaRegistry';

/**
 * EternaUnifiedProductDetail
 * ─────────────────────────────────────────────────────────────────────────────
 * Normalized, mobile-first product detail view for all 10 ETERNA Diagnostics®
 * products (aligned with Atlas TeleTest / GCP UX standards).
 * Uses `eternaRegistry.js` as canonical structure & `useSyncedLanguage()` (EN SSOT).
 */
export default function EternaUnifiedProductDetail({ product = {}, slug = '' }) {
  const [lang] = useSyncedLanguage();
  const isEs = lang === 'es';
  const [isInquiryOpen, setIsInquiryOpen] = useState(false);

  const entry = resolveEternaProduct(slug || product?.slug || '') || ETERNA_CATALOG[0];
  const isAgeScan = entry.category === 'blood';
  const isAgeScanAdvanced = entry.slug === 'eterna-agescan-advanced-panel';

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(isEs ? 'Enlace copiado' : 'Link copied');
    } catch {
      toast.error(isEs ? 'No se pudo copiar' : 'Could not copy link');
    }
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <PublicUnifiedHeader
        brandHref="/collection/eterna"
        hideCurrencySelector={true}
        hideAccountManager={true}
        breadcrumb={[
          { label: 'ETERNA® Diagnostics', href: '/collection/eterna' },
          { label: entry.shortName },
        ]}
      />

      <main className="atlas-page-shell" style={{ flex: 1, width: '100%', maxWidth: '1080px', margin: '0 auto', padding: '1.25rem 1rem 4rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <Link
              href="/collection/eterna"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#003666',
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderRadius: '6px',
                padding: '6px 12px',
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={14} />
              <span>{isEs ? 'Todos los productos ETERNA' : 'All ETERNA Products'}</span>
            </Link>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handleCopyLink}
                className="gcp-btn-secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '38px', padding: '0 12px', fontSize: '0.80rem', fontWeight: 700 }}
              >
                <Share2 size={14} />
                <span>{isEs ? 'Copiar enlace' : 'Copy Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsInquiryOpen(true)}
                className="gcp-btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '38px', padding: '0 14px', fontSize: '0.80rem', fontWeight: 700 }}
              >
                <span>{isEs ? 'Solicitar información / Pack' : 'Request Partner Pack'}</span>
              </button>
            </div>
          </div>

          {/* Hero Summary Card */}
          <section
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '10px',
              padding: '1.5rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <StatusBadge status="active" label={isEs ? entry.categoryLabelEs : entry.categoryLabelEn} />
              <StatusBadge status="synced" label="EU · GDPR" />
              <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                <CopyableId value={entry.slug} />
              </span>
            </div>

            <div>
              <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800, color: '#003666', lineHeight: 1.25 }}>
                {entry.canonicalName}
              </h1>
              <p style={{ margin: '8px 0 0', fontSize: '0.94rem', color: '#334155', lineHeight: 1.55, maxWidth: '78ch' }}>
                {isEs ? entry.summaryEs : entry.summaryEn}
              </p>
            </div>

            {/* 4 Key Specs Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
              {[
                { icon: FlaskConical, label: isEs ? 'Muestra / Formato' : 'Sample / Format', value: isEs ? entry.sampleTypeEs : entry.sampleTypeEn },
                { icon: Clock, label: isEs ? 'Plazo / Frecuencia' : 'Turnaround / Cadence', value: isEs ? entry.turnaroundEs : entry.turnaroundEn },
                { icon: Activity, label: isEs ? 'Cobertura / Alcance' : 'Markers / Scope', value: entry.markerCount },
                { icon: ShieldCheck, label: isEs ? 'Laboratorio / Partner' : 'Lab / Platform Partner', value: entry.labPartner },
              ].map((spec) => (
                <div
                  key={spec.label}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.70rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
                    <spec.icon size={13} color="#0284c7" />
                    <span>{spec.label}</span>
                  </div>
                  <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Featured Markers / What It Measures */}
          <section
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '10px',
              padding: '1.25rem 1.5rem',
            }}
          >
            <h2 style={{ margin: '0 0 12px', fontSize: '1.02rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? 'Qué analiza y destaca' : 'What It Measures'}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {entry.featuredMarkers.map((m) => (
                <div
                  key={m.name}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    backgroundColor: '#ffffff',
                  }}
                >
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0284c7', textTransform: 'uppercase', marginBottom: '2px' }}>
                    {m.domain}
                  </div>
                  <div style={{ fontSize: '0.88rem', fontWeight: 750, color: '#0f172a' }}>{m.name}</div>
                  <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '2px' }}>{m.note}</div>
                </div>
              ))}
            </div>

            {isAgeScan && (
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#003666', marginBottom: '8px' }}>
                  {isAgeScanAdvanced
                    ? (isEs ? 'Lista completa: 48 biomarcadores (35 base + 13 Advanced)' : 'Full Panel: 48 Biomarkers (35 base + 13 Advanced)')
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
          </section>

          {/* 3-Step Workflow */}
          <section
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '10px',
              padding: '1.25rem 1.5rem',
            }}
          >
            <h2 style={{ margin: '0 0 12px', fontSize: '1.02rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? 'Cómo funciona (3 pasos)' : 'How It Works (3 Steps)'}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {(isEs ? entry.stepsEs : entry.stepsEn).map((step, i) => (
                <div
                  key={i}
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '12px',
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'flex-start',
                  }}
                >
                  <span style={{ fontWeight: 850, fontSize: '0.78rem', color: '#ffffff', backgroundColor: '#003666', borderRadius: '999px', width: '24px', height: '24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    {i + 1}
                  </span>
                  <span style={{ fontSize: '0.84rem', color: '#1e293b', lineHeight: 1.45 }}>{step}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Regulatory / Wellness Disclaimer */}
          <section
            style={{
              backgroundColor: '#f1f5f9',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              fontSize: '0.78rem',
              color: '#334155',
              lineHeight: 1.45,
            }}
          >
            <CheckCircle2 size={16} color="#0284c7" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>{ETERNA_LEGAL_ENTITY.legalName} ({ETERNA_LEGAL_ENTITY.taxId} · {ETERNA_LEGAL_ENTITY.city}):</strong>{' '}
              {isEs ? ETERNA_LEGAL_ENTITY.disclaimerEs : ETERNA_LEGAL_ENTITY.disclaimerEn}
            </div>
          </section>

          {/* Explore Other ETERNA Modalities */}
          <section>
            <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Dna size={14} />
              <span>{isEs ? 'Otras modalidades del ecosistema ETERNA®' : 'Explore Other ETERNA® Modalities'}</span>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {ETERNA_CATALOG.filter((item) => item.slug !== entry.slug).map((item) => (
                <Link
                  key={item.slug}
                  href={`/p/${item.slug}`}
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 650,
                    color: '#003666',
                    backgroundColor: '#ffffff',
                    border: '1px solid #dadce0',
                    borderRadius: '999px',
                    padding: '6px 12px',
                    textDecoration: 'none',
                  }}
                >
                  {item.shortName}
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <PublicUnifiedFooter />

      <PublicInstitutionalInquiryDrawer
        isOpen={isInquiryOpen}
        onClose={() => setIsInquiryOpen(false)}
        contextType="eterna"
        brandType="eterna"
        lang={lang}
        initialProduct={{ name: entry.canonicalName, slug: entry.slug }}
      />
    </div>
  );
}
