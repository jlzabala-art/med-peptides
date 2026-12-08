'use client';

import React from 'react';
import Link from 'next/link';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';
import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  Dna,
  FileCheck2,
  FlaskConical,
  Globe,
  PackageCheck,
  ShieldCheck,
  Stethoscope,
  Truck,
} from 'lucide-react';

export default function B2bEcosystemIntro({ audience = 'clinic' }) {
  const [lang] = useSyncedLanguage();
  const isEs = lang === 'es';
  const isSupplier = audience === 'supplier';

  const config = isSupplier
    ? {
        badgeIcon: Truck,
        badgeColor: '#b06000',
        badgeBg: '#fef7e0',
        badgeText: isEs ? 'RED DE SUMINISTRO B2B · SUPPLIERS Y FARMACIAS' : 'B2B SUPPLY NETWORK · SUPPLIERS & PHARMACIES',
        title: isEs
          ? 'Infraestructura comercial y regulatoria para Suppliers y Farmacias'
          : 'Commercial & Regulatory Infrastructure for Suppliers & Pharmacies',
        subtitle: isEs
          ? 'Conecta tu catálogo farmacéutico o diagnóstico con clínicas certificadas sin gestionar ventas fragmentadas.'
          : 'Connect your compounding or diagnostic catalog with certified clinics without fragmented sales overhead.',
        primaryCta: {
          label: isEs ? 'Aplicar como Supplier' : 'Apply as Supplier',
          href: '/contact?type=supplier',
        },
        secondaryCta: {
          label: isEs ? 'Registro Institucional' : 'Institutional Sign-Up',
          href: '/auth?tab=register&type=professional',
        },
        cards: [
          {
            icon: ClipboardCheck,
            tag: 'RFQs & POs',
            title: isEs ? 'Órdenes Estandarizadas' : 'Standardized RFQs & POs',
            desc: isEs
              ? 'Recibe solicitudes de cotización y órdenes de compra consolidadas directamente de clínicas verificadas.'
              : 'Receive structured RFQs and consolidated Purchase Orders directly from verified clinics.',
          },
          {
            icon: FileCheck2,
            tag: 'COA · MSDS · GMP',
            title: isEs ? 'Bóveda Documental' : 'Compliance & COA Vault',
            desc: isEs
              ? 'Adjunta certificados de análisis por lote, fichas de seguridad y trazabilidad GMP en un clic.'
              : 'Attach batch-level Certificates of Analysis, MSDS sheets, and GMP documentation in one place.',
          },
          {
            icon: PackageCheck,
            tag: isEs ? 'Cadena de Frío' : 'Cold-Chain',
            title: isEs ? 'Logística y Lotes' : 'Batch & Cold-Chain Routing',
            desc: isEs
              ? 'Control de caducidades, lotes activos y despacho con seguimiento para péptidos y formulaciones.'
              : 'Track active lot numbers, expiry windows, and cold-chain dispatch for sensitive formulations.',
          },
          {
            icon: Globe,
            tag: 'UAE · EU · GCC',
            title: isEs ? 'Cobertura Multi-Región' : 'Multi-Region Fulfillment',
            desc: isEs
              ? 'Escala tu distribución hacia clínicas médicas y estéticas en Europa, Emiratos y GCC.'
              : 'Scale distribution into accredited medical and aesthetic clinics across Europe, UAE, and GCC.',
          },
        ],
        steps: [
          {
            step: isEs ? '01 · VALIDACIÓN' : '01 · VALIDATION',
            title: isEs ? 'Alta y verificación GMP/COA' : 'GMP & COA Verification',
            desc: isEs
              ? 'Validamos licencias, estándares de fabricación y documentación analítica de tu laboratorio.'
              : 'We verify your facility licenses, manufacturing standards, and analytical batch documentation.',
          },
          {
            step: isEs ? '02 · CATÁLOGO B2B' : '02 · B2B CATALOG',
            title: isEs ? 'Publicación en red Atlas' : 'Publish to Atlas Network',
            desc: isEs
              ? 'Tus SKU quedan disponibles para clínicas certificadas según jurisdicción y normativa local.'
              : 'Your SKUs become available to certified clinics matched by jurisdiction and local compliance.',
          },
          {
            step: isEs ? '03 · FULFILLMENT' : '03 · FULFILLMENT',
            title: isEs ? 'Recepción de POs consolidadas' : 'Consolidated PO Fulfillment',
            desc: isEs
              ? 'Recibes órdenes estructuradas listas para preparación, etiquetado GMP y despacho.'
              : 'Receive structured orders ready for compounding, GMP labeling, and tracked dispatch.',
          },
        ],
        quote: isEs
          ? '"Recibimos RFQs y POs consolidadas de clínicas verificadas con toda la documentación COA y requisitos de cadena de frío validados desde el origen."'
          : '"We receive consolidated RFQs and POs from verified clinics with COA documentation and cold-chain requirements validated upfront."',
        author: isEs ? 'Laboratorio y Farmacia Magistral Partner' : 'Compounding & Diagnostic Supply Partner',
      }
    : {
        badgeIcon: Stethoscope,
        badgeColor: '#137333',
        badgeBg: '#e6f4ea',
        badgeText: isEs ? 'PORTAL CLÍNICO B2B · CLÍNICAS Y MÉDICOS' : 'B2B CLINICAL PORTAL · CLINICS & PHYSICIANS',
        title: isEs
          ? 'Opera tu práctica clínica con pacientes pre-cualificados y trazabilidad total'
          : 'Run your clinical practice with pre-qualified patients and full traceability',
        subtitle: isEs
          ? 'Atlas conecta la captación B2C de /discover con tus protocolos médicos, analíticas ISO 15189 y formulación magistral sin stock.'
          : 'Atlas connects B2C discovery from /discover directly to your medical protocols, ISO 15189 labs, and zero-inventory compounding.',
        primaryCta: {
          label: isEs ? 'Solicitar Acceso Clínico' : 'Request Clinic Access',
          href: '/auth?tab=register&type=professional&role=Healthcare%20Provider',
        },
        secondaryCta: {
          label: isEs ? 'Explorar Portal Médico' : 'Explore Doctor Portal',
          href: '/partners/doctors',
        },
        cards: [
          {
            icon: Building2,
            tag: isEs ? 'Pacientes + Recetas' : 'Patients + Rx',
            title: isEs ? 'Pacientes y Prescripciones Asociadas' : 'Patients & Associated Prescriptions',
            desc: isEs
              ? 'Gestiona tu página de pacientes: historial, analíticas, derivaciones con Sample ID y todas las prescripciones asociadas.'
              : 'Manage your Patients page: clinical history, labs, Sample ID referrals, and all associated prescriptions.',
          },
          {
            icon: ShieldCheck,
            tag: isEs ? 'Comunicación Clínica' : 'Patient Comms',
            title: isEs ? 'Mejor Comunicación con Pacientes' : 'Direct Patient Communication',
            desc: isEs
              ? 'Guías QR privadas sin precios comerciales, avisos automáticos de caducidad (BUD) y seguimiento clínico.'
              : 'Private QR dosing guides (zero pricing), automated BUD refill alerts, and direct follow-up.',
          },
          {
            icon: Dna,
            tag: '24Genetics Pro',
            title: isEs ? 'Kits Genéticos (Modo Médico)' : 'Genetic Kits (Medical Mode)',
            desc: isEs
              ? 'Desbloquea tablas genotípicas, dosis Rx y fórmulas magistrales personalizadas para cada paciente.'
              : 'Unlock full genotype tables, Rx dosing ranges, and personalized compounded formulas per patient.',
          },
          {
            icon: FlaskConical,
            tag: isEs ? 'Péptidos + Pellets BHRT' : 'Peptides + BHRT Pellets',
            title: isEs ? 'Péptidos, Pellets y Formulación GMP' : 'Peptides, Hormone Pellets & GMP Rx',
            desc: isEs
              ? 'Acceso a péptidos (viales/plumas con calculadora U-100), pellets hormonales bioidénticos con guía de trócar y analíticas ISO 15189 sin stock propio.'
              : 'Access clinical peptides (vials/pens with U-100 calculator), bioidentical hormone pellets with trocar guide, and ISO 15189 labs with zero stock.',
          },
        ],
        steps: [
          {
            step: isEs ? '01 · RECEPCIÓN' : '01 · INTAKE',
            title: isEs ? 'Recibe el caso desde /discover' : 'Receive /discover Referrals',
            desc: isEs
              ? 'El paciente completa el triaje B2C y elige tu clínica certificada en el directorio público.'
              : 'Patients complete B2C triage and select your certified clinic from the public directory.',
          },
          {
            step: isEs ? '02 · VALORACIÓN' : '02 · EVALUATION',
            title: isEs ? 'Revisa en Modo Médico' : 'Review in Medical Mode',
            desc: isEs
              ? 'Consulta su historial genético 24Genetics o analítica Bloodo en un panel unificado.'
              : 'Inspect their 24Genetics profile or Bloodo biomarkers inside a unified clinical workspace.',
          },
          {
            step: isEs ? '03 · ACTIVACIÓN' : '03 · ACTIVATION',
            title: isEs ? 'Prescribe vía red verificada' : 'Prescribe via Verified Network',
            desc: isEs
              ? 'Genera la orden magistral o protocolo con trazabilidad COA y seguimiento continuo.'
              : 'Issue the compounded Rx or protocol with COA traceability and ongoing patient follow-up.',
          },
        ],
        quote: isEs
          ? '"Atlas elimina horas de administración: los pacientes llegan con su Sample ID, revisamos analíticas Bloodo ISO 15189 y emitimos la fórmula magistral en minutos."'
          : '"Atlas saves hours of admin every week: patients arrive with their Sample ID, we review Bloodo ISO 15189 labs, and issue compounding Rx in minutes."',
        author: isEs ? 'Clínica Certificada Atlas · Medicina Estética y Longevidad' : 'Atlas Certified Clinic · Aesthetic & Longevity Medicine',
      };

  const BadgeIcon = config.badgeIcon;

  return (
    <section id="b2b-ecosystem" style={{ padding: '0 16px' }}>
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
        {/* Header */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '14px',
            paddingBottom: '16px',
            marginBottom: '18px',
            borderBottom: '1px solid #e8eaed',
          }}
        >
          <div style={{ maxWidth: '700px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '3px 10px',
                borderRadius: '999px',
                background: config.badgeBg,
                color: config.badgeColor,
                fontSize: '0.73rem',
                fontWeight: 700,
                marginBottom: '8px',
              }}
            >
              <BadgeIcon size={13} />
              {config.badgeText}
            </span>
            <h2 style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>
              {config.title}
            </h2>
            <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.5, color: '#5f6368' }}>
              {config.subtitle}
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <Link
              href={config.primaryCta.href}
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
                fontSize: '0.84rem',
                textDecoration: 'none',
              }}
            >
              {config.primaryCta.label}
              <ArrowRight size={14} />
            </Link>
            <Link
              href={config.secondaryCta.href}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '8px',
                background: '#ffffff',
                border: '1px solid #dadce0',
                color: '#3c4043',
                fontWeight: 500,
                fontSize: '0.84rem',
                textDecoration: 'none',
              }}
            >
              {config.secondaryCta.label}
            </Link>
          </div>
        </div>

        {/* 4 Capability Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '14px',
            marginBottom: '18px',
          }}
        >
          {config.cards.map((card) => {
            const CardIcon = card.icon;
            return (
              <div
                key={card.title}
                style={{
                  background: '#f8f9fa',
                  border: '1px solid #dadce0',
                  borderRadius: '10px',
                  padding: '16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '3px 9px',
                      borderRadius: '999px',
                      background: config.badgeBg,
                      color: config.badgeColor,
                    }}
                  >
                    {card.tag}
                  </span>
                  <CardIcon size={17} color="#5f6368" />
                </div>
                <h3 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 700, color: '#202124' }}>
                  {card.title}
                </h3>
                <p style={{ margin: 0, fontSize: '0.83rem', lineHeight: 1.48, color: '#5f6368' }}>
                  {card.desc}
                </p>
              </div>
            );
          })}
        </div>

        {/* 3-Step Workflow + Perspective */}
        <div
          style={{
            background: '#f8f9fa',
            border: '1px solid #dadce0',
            borderRadius: '10px',
            padding: '16px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            marginBottom: '14px',
          }}
        >
          {config.steps.map((s) => (
            <div key={s.step} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#1a73e8' }}>{s.step}</span>
              <strong style={{ fontSize: '0.92rem', color: '#202124' }}>{s.title}</strong>
              <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.45, color: '#5f6368' }}>{s.desc}</p>
            </div>
          ))}
        </div>

        <div
          style={{
            background: '#f8f9fa',
            border: '1px solid #dadce0',
            borderRadius: '10px',
            padding: '14px 16px',
          }}
        >
          <p style={{ margin: '0 0 4px', fontSize: '0.88rem', fontStyle: 'italic', color: '#202124', lineHeight: 1.5 }}>
            {config.quote}
          </p>
          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: '#5f6368' }}>
            — {config.author}
          </div>
        </div>
      </div>
    </section>
  );
}
