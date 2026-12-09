'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import { useAuth } from '@/context/AuthContext';
import { getRoleHome } from '@/utils/roleHome';
import {
  ArrowRight,
  CheckCircle2,
  Dna,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Truck,
} from 'lucide-react';
import HybridHeroInput from '../components/hero/HybridHeroInput';
import '../styles/hero.css';

export default function GuestHeroSearch({
  onOpenSearch,
  onOpenAI,
  audience: controlledAudience,
  onAudienceChange,
}) {
  const [lang] = useSyncedLanguage();
  const isEs = lang === 'es';
  const { user, activeRole } = useAuth();
  const workspaceHome = user && activeRole && activeRole !== 'guest' ? getRoleHome(activeRole) : null;
  const [localAudience, setLocalAudience] = useState(null);
  const audience = controlledAudience !== undefined ? controlledAudience : localAudience;
  const setAudience = onAudienceChange || setLocalAudience;

  const tabs = [
    {
      id: 'consumer',
      icon: Sparkles,
      accent: '#7c3aed',
      bg: '#f5f3ff',
      border: '#ddd6fe',
      label: isEs ? 'Pacientes / B2C' : 'For Consumers (B2C)',
      scopeLabel: isEs ? 'Longevidad, Genética, Labs y Péptidos' : 'Longevity, Genetics, Labs & Peptides',
      shortDesc: isEs
        ? 'Kits Genéticos, Labs Bloodo, Colway, Péptidos, Pellets y Prescripciones.'
        : 'Genetic Kits, Bloodo Labs, Colway, Peptides, Pellets & Prescriptions.',
    },
    {
      id: 'clinic',
      icon: Stethoscope,
      accent: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
      label: isEs ? 'Clínicas y Médicos' : 'For Clinics & Physicians',
      scopeLabel: isEs ? 'Pacientes, Rx, Comunicación y Compounding' : 'Patients, Rx, Comms & Compounding',
      shortDesc: isEs
        ? 'Pacientes, Prescripciones asociadas, Comunicación clínica y Compounding.'
        : 'Patients workspace, Associated Rx, Patient Comms & Compounding.',
    },
    {
      id: 'supplier',
      icon: Truck,
      accent: '#c2410c',
      bg: '#fff7ed',
      border: '#fed7aa',
      label: isEs ? 'Suppliers y Farmacias' : 'For Suppliers & Pharmacies',
      scopeLabel: isEs ? 'POs, RFQs y Trazabilidad COA / GMP' : 'POs, RFQs & COA / GMP Traceability',
      shortDesc: isEs
        ? 'Ver Pedidos (POs / RFQs) y Publicar Productos con trazabilidad COA / GMP.'
        : 'View Orders (POs / RFQs) & Publish Products with COA / GMP.',
    },
  ];
  const activeTab = tabs.find((t) => t.id === audience) || null;

  return (
    <section className="hero-section hero-section--light-grid">
      <div
        className="container guest-hero-container"
        style={{ position: 'relative', zIndex: 1, textAlign: 'center', maxWidth: '1200px', margin: '0 auto' }}
      >
        {workspaceHome && (
          <div
            data-testid="home-workspace-launcher"
            style={{
              display: 'inline-flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px 10px',
              padding: '8px 14px',
              borderRadius: '12px',
              background: '#f0fdfa',
              border: '1px solid #99f6e4',
              marginBottom: '14px',
              fontSize: '0.78rem',
              color: '#0f172a',
            }}
          >
            <span style={{ fontWeight: 700, color: '#0d9488' }}>
              {isEs ? 'Sesión activa:' : 'Signed in as:'} {String(activeRole).replace(/_/g, ' ')}
            </span>
            <Link
              href={workspaceHome}
              className="gcp-btn-primary"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                minHeight: '30px',
                padding: '0 10px',
                fontSize: '0.75rem',
                textDecoration: 'none',
              }}
            >
              <span>{isEs ? 'Mi Workspace' : 'My Workspace'}</span>
              <ArrowRight size={13} />
            </Link>
            {(['doctor', 'medical_director', 'clinic', 'admin'].includes(activeRole)) && (
              <Link href="/rx/intake" style={{ fontWeight: 600, color: '#003666', textDecoration: 'none' }}>
                {isEs ? 'Importar Rx' : 'Rx Intake'}
              </Link>
            )}
            {(['wholesaler', 'wholeseller'].includes(activeRole)) && (
              <Link href="/wholesaler/commissions" style={{ fontWeight: 600, color: '#003666', textDecoration: 'none' }}>
                {isEs ? 'Comisiones' : 'Commissions'}
              </Link>
            )}
            {activeRole === 'patient' && (
              <Link href="/patient/dna-report" style={{ fontWeight: 600, color: '#003666', textDecoration: 'none' }}>
                {isEs ? 'Mi ADN' : 'DNA Report'}
              </Link>
            )}
          </div>
        )}
        {/* Before profile selection: Intro Hero explaining Atlas Health Services + Secondary Compact Profile Selector */}
        {!audience ? (
          <div style={{ padding: '4px 0 4px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '999px',
                background: '#e8f0fe',
                color: '#1967d2',
                fontSize: '0.72rem',
                fontWeight: 700,
                letterSpacing: '0.03em',
                marginBottom: '10px',
              }}
            >
              {isEs ? 'ATLAS HEALTH SERVICES · PLATAFORMA DE LONGEVIDAD DE PRECISIÓN' : 'ATLAS HEALTH SERVICES · PRECISION LONGEVITY PLATFORM'}
            </span>
            <h1
              style={{
                fontWeight: 800,
                fontSize: 'clamp(1.65rem, 3.6vw, 2.35rem)',
                margin: '0 0 10px',
                letterSpacing: '-0.025em',
                color: '#202124',
                lineHeight: 1.18,
                maxWidth: '820px',
                marginLeft: 'auto',
                marginRight: 'auto',
              }}
            >
              {isEs
                ? 'Genómica, Biomarcadores, Formulación Magistral EU GMP y Protocolos con Péptidos'
                : 'Precision Genomics, Biomarkers, EU GMP Compounding & Peptide Workflows'}
            </h1>
            <p
              style={{
                color: '#5f6368',
                fontSize: '0.94rem',
                maxWidth: '720px',
                margin: '0 auto 14px',
                lineHeight: 1.55,
              }}
            >
              {isEs
                ? 'Atlas Health Services conecta en un único entorno tests genéticos de bienestar (24Genomics), biomarcadores capilares (Bloodo DBS), suplementación magistral personalizada (118 activos), línea bioactiva Colway y operativa clínica verificada para médicos, pacientes, farmacias y proveedores.'
                : 'Atlas Health Services connects wellness genetic panels (24Genomics), capillary DBS biomarkers (Bloodo), personalized EU GMP supplement compounding (118 actives), Colway bio-actives, and verified clinical workflows for physicians, patients, pharmacies, and suppliers.'}
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: '8px',
                marginBottom: '20px',
              }}
            >
              {(isEs
                ? ['Formulación Magistral EU GMP', 'Genómica & Biomarcadores DBS', 'Red Clínica y B2B Verificada']
                : ['EU GMP Custom Compounding', 'Genomics & DBS Biomarkers', 'Verified Clinical & B2B Network']
              ).map((pill) => (
                <span
                  key={pill}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    padding: '4px 11px',
                    borderRadius: '999px',
                    background: '#ffffff',
                    border: '1px solid #dadce0',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#3c4043',
                  }}
                >
                  <CheckCircle2 size={12} color="#16a34a" />
                  {pill}
                </span>
              ))}
            </div>

            <div style={{ borderTop: '1px solid #e8eaed', paddingTop: '16px' }}>
              <div
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                  color: '#5f6368',
                  marginBottom: '10px',
                }}
              >
                {isEs
                  ? 'Personaliza tu vista · Elige un perfil (opcional)'
                  : 'Personalize your view · Choose a profile (optional)'}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '10px',
                  textAlign: 'left',
                }}
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setAudience(tab.id)}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                        padding: '13px 15px',
                        borderRadius: '10px',
                        background: '#ffffff',
                        border: '1px solid #dadce0',
                        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.05)',
                        cursor: 'pointer',
                        textAlign: 'left',
                        minHeight: '96px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '4px', color: '#1a73e8', fontWeight: 700, fontSize: '0.9rem' }}>
                          <Icon size={16} />
                          <span>{tab.label}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#5f6368', lineHeight: 1.4 }}>
                          {tab.shortDesc}
                        </p>
                      </div>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.76rem', fontWeight: 600, color: '#1a73e8' }}>
                        {isEs ? 'Entrar a este perfil' : 'Enter profile'} <ArrowRight size={13} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Once a profile is chosen: show Clear Active Profile Banner + GCP 3-Tab Switcher */
          <>
            {activeTab && (
              <div
                data-testid="active-profile-indicator"
                style={{
                  display: 'inline-flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px 12px',
                  padding: '6px 12px',
                  borderRadius: '999px',
                  background: activeTab.bg,
                  border: `1px solid ${activeTab.border}`,
                  marginBottom: '0.75rem',
                  fontSize: '0.78rem',
                  color: '#202124',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 700,
                    color: activeTab.accent,
                  }}
                >
                  <span
                    style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '999px',
                      background: activeTab.accent,
                      display: 'inline-block',
                    }}
                  />
                  {isEs ? 'Perfil activo:' : 'Active profile:'} {activeTab.label}
                </span>
                <span style={{ color: '#5f6368' }}>· {activeTab.scopeLabel}</span>
                <button
                  type="button"
                  onClick={() => setAudience(null)}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #dadce0',
                    borderRadius: '999px',
                    padding: '2px 10px',
                    fontSize: '0.72rem',
                    fontWeight: 600,
                    color: '#3c4043',
                    cursor: 'pointer',
                  }}
                >
                  {isEs ? 'Cambiar perfil' : 'Change profile'}
                </button>
              </div>
            )}

            <div
              role="tablist"
              aria-label={isEs ? 'Selector de audiencia' : 'Audience selector'}
              style={{
                display: 'inline-flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                padding: '5px',
                borderRadius: '10px',
                background: '#f1f3f4',
                border: '1px solid #dadce0',
                marginBottom: '1.25rem',
              }}
            >
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = audience === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setAudience(tab.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      minHeight: '44px',
                      padding: '0 14px',
                      borderRadius: '8px',
                      border: active ? '1px solid #dadce0' : '1px solid transparent',
                      background: active ? '#ffffff' : 'transparent',
                      color: active ? '#1a73e8' : '#5f6368',
                      fontSize: '0.84rem',
                      fontWeight: active ? 700 : 500,
                      cursor: 'pointer',
                      boxShadow: active ? '0 1px 2px rgba(60,64,67,0.12)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <Icon size={15} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

        {/* Dynamic Audience Content */}
        {audience === 'consumer' && (
          <>
            <div className="guest-hero-headings" style={{ marginBottom: '1.15rem' }}>
              <h1
                className="hero-headline-goal"
                style={{
                  fontWeight: 800,
                  fontSize: 'clamp(1.9rem, 4.4vw, 2.9rem)',
                  marginBottom: '0.4rem',
                  letterSpacing: '-0.025em',
                  color: '#202124',
                  lineHeight: 1.15,
                }}
              >
                {isEs ? 'Descubre tu Perfil Biológico. ' : 'Discover Your Biological Profile. '}
                <span style={{ color: '#1a73e8' }}>
                  {isEs ? 'Actívalo con una Clínica.' : 'Activate at a Certified Clinic.'}
                </span>
              </h1>
              <p
                style={{
                  color: '#5f6368',
                  fontSize: '0.94rem',
                  maxWidth: '680px',
                  margin: '0 auto',
                  lineHeight: 1.5,
                }}
              >
                {isEs
                  ? 'Explora nuestra oferta de Kits Genéticos (24Genetics), Kits de Labs (Bloodo DBS), Productos Colway y protocolos médicos con Péptidos y Pellets Hormonales (BHRT), además de tus Prescripciones.'
                  : 'Explore our Genetic Kits (24Genetics), Lab Kits (Bloodo DBS), Colway Products, and physician-guided Peptides & Hormone Pellets (BHRT) protocols, plus your active Prescriptions.'}
              </p>
            </div>

            <HybridHeroInput onSearch={onOpenSearch} onOpenAI={onOpenAI} />

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                marginTop: '1rem',
              }}
            >
              <Link href="/discover" style={gcpPrimaryBtn}>
                <Sparkles size={14} />
                <span>{isEs ? 'Ver Oferta B2C y Triaje' : 'Explore B2C Offer & Triage'}</span>
                <ArrowRight size={14} />
              </Link>
              <Link href="/patient" style={gcpSecondaryBtn}>
                <Dna size={14} color="#1a73e8" />
                <span>{isEs ? 'Ver Mis Prescripciones' : 'View My Prescriptions'}</span>
              </Link>
            </div>
          </>
        )}

        {audience === 'clinic' && (
          <div style={gcpAudiencePanel}>
            <span style={{ ...gcpBadge, background: '#e6f4ea', color: '#137333' }}>
              <Stethoscope size={13} />
              {isEs ? 'PORTAL CLÍNICO B2B · SIN SUSCRIPCIÓN INICIAL' : 'B2B CLINICAL PORTAL · ZERO UPFRONT SUBSCRIPTION'}
            </span>
            <h1 style={panelHeadline}>
              {isEs
                ? 'Gestiona tus pacientes, sus prescripciones asociadas y la comunicación clínica directa.'
                : 'Manage your patients, associated prescriptions, and direct clinical communication.'}
            </h1>
            <p style={panelSub}>
              {isEs
                ? 'Accede a tu página de pacientes (historial, biomarcadores y seguimiento), Kits Genéticos en Modo Médico y capacidad de formulación Compounding GMP.'
                : 'Access your unified Patients workspace (history, biomarkers & follow-up), Genetic Kits in Medical Mode, and GMP Compounding formulation.'}
            </p>
            <div style={panelBullets}>
              {[
                isEs ? 'Pacientes y Prescripciones asociadas' : 'Patients & Associated Prescriptions',
                isEs ? 'Péptidos (Viales/Plumas) + Pellets BHRT' : 'Peptides (Vials/Pens) + BHRT Pellets',
                isEs ? 'Comunicación directa + QR sin precios' : 'Direct Patient Comms + Private QR',
              ].map((b) => (
                <span key={b} style={bulletChip}>
                  <CheckCircle2 size={14} color="#137333" />
                  {b}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px', marginTop: '14px' }}>
              <Link href="/partners/doctors" style={gcpPrimaryBtn}>
                {isEs ? 'Explorar Solución para Médicos' : 'Explore Doctor Solution'}
                <ArrowRight size={14} />
              </Link>
              <Link href="/login?redirect=/doctor" style={gcpSecondaryBtn}>
                {isEs ? 'Acceder al Portal Médico →' : 'Sign in to Physician Portal →'}
              </Link>
              <Link href="/auth?tab=register&type=professional&role=Healthcare%20Provider" style={gcpSecondaryBtn}>
                {isEs ? 'Solicitar Acceso Clínico' : 'Request Clinic Access'}
              </Link>
            </div>
          </div>
        )}

        {audience === 'supplier' && (
          <div style={gcpAudiencePanel}>
            <span style={{ ...gcpBadge, background: '#fef7e0', color: '#b06000' }}>
              <Truck size={13} />
              {isEs ? 'RED DE SUMINISTRO B2B · CUMPLIMIENTO COA/GMP' : 'B2B SUPPLY NETWORK · COA/GMP VERIFIED'}
            </span>
            <h1 style={panelHeadline}>
              {isEs
                ? 'Consulta tus pedidos (POs / RFQs) y publica tus productos en el catálogo certificado.'
                : 'View your Orders (POs / RFQs) and publish your products to the certified catalog.'}
            </h1>
            <p style={panelSub}>
              {isEs
                ? 'Centraliza órdenes de compra de clínicas en UAE, Europa y GCC, publica SKUs con documentación COA/GMP y gestiona envíos en cadena de frío.'
                : 'Centralize clinic Purchase Orders across UAE, Europe, and GCC, publish SKUs with COA/GMP compliance, and track cold-chain dispatch.'}
            </p>
            <div style={panelBullets}>
              {[
                isEs ? 'Ver y gestionar Pedidos (POs / RFQs)' : 'View & Manage Orders (POs / RFQs)',
                isEs ? 'Publicar Productos y Tarifas B2B' : 'Publish Products & B2B Schedules',
                isEs ? 'Validación COA / MSDS / GMP' : 'COA / MSDS / GMP Compliance',
              ].map((b) => (
                <span key={b} style={bulletChip}>
                  <ShieldCheck size={14} color="#b06000" />
                  {b}
                </span>
              ))}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '10px', marginTop: '14px' }}>
              <Link href="/partners/suppliers" style={gcpPrimaryBtn}>
                {isEs ? 'Explorar Portal Suppliers' : 'Explore Supplier Portal'}
                <ArrowRight size={14} />
              </Link>
              <Link href="/contact?type=supplier" prefetch={false} style={gcpSecondaryBtn}>
                {isEs ? 'Aplicar como Supplier' : 'Apply as Supplier'}
              </Link>
            </div>
          </div>
        )}
          </>
        )}
      </div>
    </section>
  );
}

const gcpPrimaryBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  minHeight: '44px',
  padding: '0 16px',
  borderRadius: '8px',
  background: '#1a73e8',
  color: '#ffffff',
  fontSize: '0.84rem',
  fontWeight: 600,
  textDecoration: 'none',
};

const gcpSecondaryBtn = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  minHeight: '44px',
  padding: '0 14px',
  borderRadius: '8px',
  background: '#ffffff',
  border: '1px solid #dadce0',
  color: '#3c4043',
  fontSize: '0.84rem',
  fontWeight: 500,
  textDecoration: 'none',
};

const gcpAudiencePanel = {
  background: '#f8f9fa',
  border: '1px solid #dadce0',
  borderRadius: '12px',
  padding: '22px 20px',
  maxWidth: '880px',
  margin: '0 auto',
};

const gcpBadge = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '4px 10px',
  borderRadius: '999px',
  fontSize: '0.72rem',
  fontWeight: 700,
  marginBottom: '10px',
};

const panelHeadline = {
  fontSize: 'clamp(1.35rem, 3vw, 1.95rem)',
  fontWeight: 800,
  color: '#202124',
  margin: '0 0 8px',
  lineHeight: 1.2,
};

const panelSub = {
  fontSize: '0.92rem',
  color: '#5f6368',
  maxWidth: '720px',
  margin: '0 auto 12px',
  lineHeight: 1.5,
};

const panelBullets = {
  display: 'flex',
  flexWrap: 'wrap',
  justifyContent: 'center',
  gap: '8px',
};

const bulletChip = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '6px',
  padding: '6px 10px',
  borderRadius: '8px',
  background: '#ffffff',
  border: '1px solid #dadce0',
  fontSize: '0.8rem',
  fontWeight: 500,
  color: '#3c4043',
};
