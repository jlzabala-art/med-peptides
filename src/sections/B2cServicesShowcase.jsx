'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { ArrowRight, Dna, FlaskConical, ShieldCheck, Sparkles, Stethoscope } from 'lucide-react';

export default function B2cServicesShowcase() {
  const { i18n } = useTranslation();
  const isEs = (i18n?.language || 'es').toLowerCase().startsWith('es');
  const [goalFilter, setGoalFilter] = useState('all'); // 'all' | 'skin_hair' | 'nutrition' | 'hormones'

  const filterChips = [
    { id: 'all', label: isEs ? 'Todos' : 'All' },
    { id: 'skin_hair', label: isEs ? 'Piel y Cabello' : 'Skin & Hair' },
    { id: 'nutrition', label: isEs ? 'Nutrición y Peso' : 'Nutrition & Weight' },
    { id: 'hormones', label: isEs ? 'Hormonas y Longevidad' : 'Hormones & Longevity' },
  ];

  const services = useMemo(
    () => [
      {
        href: '/skin-hair-report',
        goals: ['all', 'skin_hair'],
        icon: Dna,
        tag: isEs ? 'Kits Genéticos' : 'Genetic Kits',
        badgeColor: '#137333',
        badgeBg: '#e6f4ea',
        title: '24Genetics & DermaHair DNA™',
        desc: isEs
          ? 'Kits genéticos de piel, cabello, nutrigenética y longevidad con informe interactivo y puente a clínica.'
          : 'Skin, hair, nutrigenetics, and longevity DNA kits with interactive reports and clinic handoff.',
        cta: isEs ? 'Ver kits genéticos' : 'Explore genetic kits',
      },
      {
        href: '/pricing/bloodo',
        goals: ['all', 'hormones', 'nutrition'],
        icon: FlaskConical,
        tag: isEs ? 'Kits de Labs' : 'Lab Kits',
        badgeColor: '#1967d2',
        badgeBg: '#e8f0fe',
        title: isEs ? 'Analíticas Bloodo DBS CE-IVDR' : 'Bloodo DBS Lab Kits',
        desc: isEs
          ? 'Kits de gota seca desde casa para hormonas, tiroides y metabolismo validados en laboratorio ISO 15189.'
          : 'At-home dried blood spot kits for hormones, thyroid, and metabolism validated in ISO 15189 labs.',
        cta: isEs ? 'Ver kits de labs' : 'View lab kits',
      },
      {
        href: '/pricing/colway',
        goals: ['all', 'skin_hair', 'nutrition'],
        icon: Sparkles,
        tag: isEs ? 'Productos Colway' : 'Colway Products',
        badgeColor: '#7c3aed',
        badgeBg: '#f5f3ff',
        title: isEs ? 'Colway Colágeno y Nutracéuticos' : 'Colway Collagen & Care',
        desc: isEs
          ? 'Oferta oficial de productos Colway para regeneración dérmica, cuidado capilar y soporte celular.'
          : 'Official Colway product line for dermal regeneration, hair care, and cellular support.',
        cta: isEs ? 'Ver productos Colway' : 'View Colway catalog',
      },
      {
        href: '/patient',
        goals: ['all', 'skin_hair', 'nutrition', 'hormones'],
        icon: Stethoscope,
        tag: isEs ? 'Portal Paciente' : 'Patient Portal',
        badgeColor: '#b06000',
        badgeBg: '#fef7e0',
        title: isEs ? 'Ver Mis Prescripciones' : 'View My Prescriptions',
        desc: isEs
          ? 'Accede a tus prescripciones médicas activas, pautas de dosificación, historial y seguimiento.'
          : 'Access your active medical prescriptions, dosing schedules, clinical history, and follow-up.',
        cta: isEs ? 'Abrir mis prescripciones' : 'Open my prescriptions',
      },
    ],
    [isEs]
  );

  const visibleServices = useMemo(
    () => services.filter((s) => goalFilter === 'all' || s.goals.includes(goalFilter)),
    [services, goalFilter]
  );

  const ecosystemSteps = [
    {
      step: '01 · CONSUMER',
      title: isEs ? 'Descubre en B2C' : 'Discover in B2C',
      desc: isEs
        ? 'Realiza tu test o triaje en /discover y obtén tu Sample ID.'
        : 'Complete your test or triage on /discover and obtain your Sample ID.',
    },
    {
      step: '02 · CLINIC',
      title: isEs ? 'Activa en Clínica Certificada' : 'Activate at Certified Clinic',
      desc: isEs
        ? 'La clínica recibe el caso pre-cualificado, valida en Modo Médico y prescribe sin gestionar inventario.'
        : 'Clinics receive pre-qualified referrals, review in Medical Mode, and prescribe with zero stock overhead.',
    },
    {
      step: '03 · SUPPLIER',
      title: isEs ? 'Suministro Verificado B2B' : 'Verified B2B Fulfillment',
      desc: isEs
        ? 'Suppliers y farmacias certificadas reciben RFQs/POs estandarizadas con COA, GMP y trazabilidad.'
        : 'Certified suppliers and pharmacies fulfill standardized RFQs/POs with COA, GMP, and full traceability.',
    },
  ];

  return (
    <section id="b2c-services" style={{ padding: '0 16px' }}>
      <div
        style={{
          maxWidth: '1160px',
          margin: '0 auto',
          background: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '12px',
          padding: '24px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingBottom: '16px',
            marginBottom: '16px',
            borderBottom: '1px solid #e8eaed',
          }}
        >
          <div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#1a73e8',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <ShieldCheck size={14} />
              {isEs ? 'Servicios B2C de Precisión' : 'Precision B2C Services'}
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>
              {isEs
                ? 'Empieza por tu biología. Actívalo con respaldo médico.'
                : 'Start with your biology. Activate with medical precision.'}
            </h2>
          </div>

          <Link
            href="/discover"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              minHeight: '44px',
              padding: '0 16px',
              borderRadius: '8px',
              background: '#1a73e8',
              color: '#ffffff',
              fontWeight: 600,
              fontSize: '0.85rem',
              textDecoration: 'none',
            }}
          >
            {isEs ? 'Abrir Triaje B2C (/discover)' : 'Open B2C Triage (/discover)'}
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* Goal Filter Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {filterChips.map((chip) => {
            const selected = goalFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setGoalFilter(chip.id)}
                style={{
                  minHeight: '36px',
                  padding: '0 14px',
                  borderRadius: '999px',
                  border: selected ? '1px solid #1a73e8' : '1px solid #dadce0',
                  background: selected ? '#e8f0fe' : '#ffffff',
                  color: selected ? '#1967d2' : '#5f6368',
                  fontSize: '0.8rem',
                  fontWeight: selected ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {chip.label}
              </button>
            );
          })}
        </div>

        {/* B2C Service Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '14px',
            marginBottom: '18px',
          }}
        >
          {visibleServices.map((srv) => {
            const Icon = srv.icon;
            return (
              <Link
                key={srv.href}
                href={srv.href}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px',
                  background: '#f8f9fa',
                  border: '1px solid #dadce0',
                  borderRadius: '10px',
                  padding: '16px',
                  textDecoration: 'none',
                  color: 'inherit',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background: srv.badgeBg,
                        color: srv.badgeColor,
                      }}
                    >
                      {srv.tag}
                    </span>
                    <Icon size={17} color="#5f6368" />
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 700, color: '#202124' }}>
                    {srv.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.83rem', lineHeight: 1.48, color: '#5f6368' }}>
                    {srv.desc}
                  </p>
                </div>

                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    color: '#1a73e8',
                  }}
                >
                  {srv.cta}
                  <ArrowRight size={14} />
                </span>
              </Link>
            );
          })}
        </div>

        {/* Clinical Therapies via Certified Clinics (Peptides + Hormone Pellets) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '14px',
            marginBottom: '18px',
          }}
        >
          <div
            style={{
              background: '#f8fbff',
              border: '1px solid #d2e3fc',
              borderRadius: '10px',
              padding: '16px',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px',
                background: '#e8f0fe',
                color: '#1967d2',
                marginBottom: '8px',
              }}
            >
              {isEs ? 'Bajo Prescripción Médica' : 'Physician-Guided Protocol'}
            </span>
            <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 700, color: '#202124' }}>
              {isEs ? 'Terapias con Péptidos Clínicos' : 'Clinical Peptide Therapies'}
            </h3>
            <p style={{ margin: 0, fontSize: '0.83rem', lineHeight: 1.48, color: '#5f6368' }}>
              {isEs
                ? 'Protocolos de recuperación tisular, metabolismo, sueño y longevidad en vial o pluma dosificadora, con guía QR paso a paso en tu Portal Paciente.'
                : 'Tissue recovery, metabolic, sleep, and longevity protocols in vials or click-dial pens, complete with private QR dosing guides in your Patient Portal.'}
            </p>
          </div>

          <div
            style={{
              background: '#f8fbff',
              border: '1px solid #d2e3fc',
              borderRadius: '10px',
              padding: '16px',
            }}
          >
            <span
              style={{
                display: 'inline-block',
                fontSize: '0.72rem',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px',
                background: '#e6f4ea',
                color: '#137333',
                marginBottom: '8px',
              }}
            >
              {isEs ? 'Optimización Hormonal (BHRT)' : 'Hormone Optimization (BHRT)'}
            </span>
            <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 700, color: '#202124' }}>
              {isEs ? 'Pellets Hormonales Bioidénticos' : 'Bioidentical Hormone Pellets'}
            </h3>
            <p style={{ margin: 0, fontSize: '0.83rem', lineHeight: 1.48, color: '#5f6368' }}>
              {isEs
                ? 'Micro-implantes subcutáneos de liberación sostenida (3–6 meses) ajustados tras analítica Bloodo DBS y colocados por médicos certificados Atlas.'
                : 'Sustained-release subcutaneous micro-implants (3–6 months) tailored from your Bloodo DBS labs and placed by Atlas Certified Physicians.'}
            </p>
          </div>
        </div>

        {/* 3-Column Ecosystem Value Loop */}
        <div
          style={{
            background: '#f8f9fa',
            border: '1px solid #dadce0',
            borderRadius: '10px',
            padding: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
          }}
        >
          {ecosystemSteps.map((item) => (
            <div key={item.step} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1a73e8' }}>
                {item.step}
              </span>
              <strong style={{ fontSize: '0.92rem', color: '#202124' }}>{item.title}</strong>
              <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.45, color: '#5f6368' }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
