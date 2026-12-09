'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FlaskConical,
  Dna,
  Sparkles,
  Calculator,
  Layers,
  ShieldCheck,
} from '@/lib/icons';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';

export default function SupplementCompoundingShowcase() {
  const [lang] = useSyncedLanguage();
  const isEs = lang === 'es';

  const openCompoundingAi = () => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('open-public-atlas-ai', {
        detail: {
          query: isEs
            ? 'Explícame cómo funciona la formulación magistral personalizada de suplementos en Atlas (/compounding) y qué activos se pueden combinar.'
            : 'Explain how Atlas personalized supplement compounding works (/compounding) and how actives can be combined safely.',
          autoSend: true,
        },
      })
    );
  };

  const pillars = [
    {
      id: 'compounding',
      icon: FlaskConical,
      accent: '#0d9488',
      bg: '#f0fdfa',
      borderTop: '#0d9488',
      eyebrow: isEs ? 'Formulación Magistral · EU GMP' : 'Custom Compounding · EU GMP',
      title: isEs ? 'Suplementación Personalizada a Medida' : 'Personalized Supplement Compounding',
      desc: isEs
        ? 'Diseña tu fórmula diaria en cápsulas vegetales HPMC gastrorresistentes a partir de 118 activos farmacopeicos, guiada por ADN o desde cero.'
        : 'Design your daily formula in acid-resistant vegan HPMC capsules from 118 pharmacopeial actives—DNA-guided or built from scratch.',
      chips: isEs
        ? ['118 Activos Farmacopeicos', 'Cápsulas HPMC · 48–72h']
        : ['118 Pharmacopeial Actives', 'Vegan HPMC · 48–72h'],
      primary: {
        label: isEs ? 'Diseñar Mi Fórmula' : 'Design Your Formula',
        href: '/compounding',
      },
      secondary: {
        label: isEs ? 'Preguntar a Atlas AI' : 'Ask Atlas AI',
        onClick: openCompoundingAi,
      },
    },
    {
      id: 'genomics-bloodo',
      icon: Dna,
      accent: '#1a73e8',
      bg: '#eff6ff',
      borderTop: '#1a73e8',
      eyebrow: isEs ? 'Genética & Biomarcadores · DNA + DBS' : 'Genomics & Biomarkers · DNA + DBS',
      title: isEs ? 'Catálogo 24Genomics & Bloodo' : '24Genomics & Bloodo Catalog',
      desc: isEs
        ? 'Accede al catálogo completo de tests genéticos de bienestar (Nutrigenómica, Salud, Deporte, Pharma) y paneles capilares DBS Bloodo (NAD+, Vitamina D).'
        : 'Explore the complete catalog of wellness genetic panels (Nutrigenomics, Health, Sport, Pharma) and Bloodo DBS biomarker kits (NAD+, Vitamin D).',
      chips: isEs
        ? ['Paneles 24Genomics', 'Kits Capilares Bloodo DBS']
        : ['24Genomics DNA Panels', 'Bloodo DBS Home Kits'],
      primary: {
        label: isEs ? 'Catálogo 24Genomics' : '24Genomics Catalog',
        href: '/pricing/24genetics',
      },
      secondary: {
        label: isEs ? 'Catálogo Bloodo' : 'Bloodo Catalog',
        href: '/pricing/bloodo',
      },
    },
    {
      id: 'colway',
      icon: Layers,
      accent: '#7c3aed',
      bg: '#f5f3ff',
      borderTop: '#7c3aed',
      eyebrow: isEs ? 'Colágeno Nativo & Nutracéuticos' : 'Native Collagen & Nutraceuticals',
      title: isEs ? 'Catálogo Bioactivo Colway' : 'Colway Bio-Active Portfolio',
      desc: isEs
        ? 'Explora las líneas de colágeno nativo bioactivo, cuidado dérmico y soporte capilar profesional con fichas técnicas y especificaciones completas.'
        : 'Browse native bio-active collagen formulations, dermal care, and professional hair matrix solutions with full technical specifications.',
      chips: isEs
        ? ['Colágeno Nativo Bioactivo', 'Línea Dérmica & Capilar']
        : ['Native Bio-Active Collagen', 'Dermal & Hair Matrix'],
      primary: {
        label: isEs ? 'Explorar Colway' : 'Explore Colway Catalog',
        href: '/pricing/colway',
      },
      secondary: {
        label: isEs ? 'Colway Capilar' : 'Colway Hair',
        href: '/pricing/colway-hair',
      },
    },
    {
      id: 'reconstitution',
      icon: Calculator,
      accent: '#003666',
      bg: '#f1f5f9',
      borderTop: '#003666',
      eyebrow: isEs ? 'Cálculo Clínico & Viales' : 'Dosing & Reconstitution Studio',
      title: isEs ? 'Reconstitución de Péptidos' : 'Peptide Reconstitution Calculator',
      desc: isEs
        ? 'Calcula al instante el volumen de agua bacteriostática (mL), la concentración resultante y las unidades exactas en jeringa U-100 o pluma.'
        : 'Instantly calculate bacteriostatic water volume (mL), final concentration, and exact U-100 syringe or pen dosing marks.',
      chips: isEs
        ? ['Guía Jeringa U-100', 'Protocolos 27 Plumas']
        : ['U-100 Syringe Guide', '27-Pen Protocols'],
      primary: {
        label: isEs ? 'Abrir Calculadora' : 'Open Calculator',
        href: '/calculator',
      },
      secondary: {
        label: isEs ? 'Guía de Plumas' : 'Pen Dosing Guide',
        href: '/pricing/pens',
      },
    },
  ];

  return (
    <section className="scs-hub-section" aria-labelledby="scs-hub-heading">
      <div className="scs-hub-inner">
        <div className="scs-hub-header">
          <div>
            <span className="scs-hub-eyebrow">
              <ShieldCheck size={13} aria-hidden="true" />
              {isEs ? 'Ecosistema Abierto · Acceso Directo' : 'Open Ecosystem · Direct Access'}
            </span>
            <h2 id="scs-hub-heading" className="scs-hub-title">
              {isEs ? 'Herramientas y Catálogos Principales' : 'Core Tools & Product Catalogs'}
            </h2>
          </div>
          <p className="scs-hub-subtitle">
            {isEs
              ? 'Formulación magistral, genética y biomarcadores, línea Colway y cálculo de reconstitución en un solo acceso.'
              : 'Custom compounding, genetic & biomarker panels, Colway bio-actives, and peptide reconstitution in one unified workspace.'}
          </p>
        </div>

        <div className="scs-hub-grid">
          {pillars.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <article
                key={pillar.id}
                className="scs-pillar-card"
                style={{ borderTopColor: pillar.borderTop }}
              >
                <div className="scs-pillar-body">
                  <div className="scs-pillar-top">
                    <div
                      className="scs-pillar-icon"
                      style={{ background: pillar.bg }}
                      aria-hidden="true"
                    >
                      <Icon size={18} color={pillar.accent} />
                    </div>
                    <span className="scs-pillar-eyebrow" style={{ color: pillar.accent }}>
                      {pillar.eyebrow}
                    </span>
                  </div>

                  <h3 className="scs-pillar-title">{pillar.title}</h3>
                  <p className="scs-pillar-desc">{pillar.desc}</p>

                  <div className="scs-pillar-chips">
                    {pillar.chips.map((chip) => (
                      <span key={chip} className="scs-pillar-chip">
                        {chip}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="scs-pillar-actions">
                  <Link
                    href={pillar.primary.href}
                    className="gcp-btn-primary scs-pillar-btn"
                    style={{ textDecoration: 'none' }}
                  >
                    <span>{pillar.primary.label}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>

                  {pillar.secondary.href ? (
                    <Link
                      href={pillar.secondary.href}
                      className="gcp-btn-secondary scs-pillar-btn"
                      style={{ textDecoration: 'none' }}
                    >
                      <span>{pillar.secondary.label}</span>
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={pillar.secondary.onClick}
                      className="gcp-btn-secondary scs-pillar-btn"
                    >
                      <Sparkles size={13} aria-hidden="true" />
                      <span>{pillar.secondary.label}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        <div className="scs-trust-strip" role="list" aria-label={isEs ? 'Estándares operativos' : 'Operational standards'}>
          {[
            { value: '118', label: isEs ? 'Activos Farmacopeicos' : 'Pharmacopeial Actives' },
            { value: '27', label: isEs ? 'Protocolos en Pluma U-100' : 'Pre-filled Pen Protocols' },
            { value: 'EU GMP', label: isEs ? 'Lotes en 48–72h' : '48–72h Batch Standard' },
            { value: 'RP-HPLC', label: isEs ? 'Verificación COA ≥99%' : '≥99% COA Verification' },
          ].map((stat) => (
            <div key={stat.value} role="listitem" className="scs-trust-cell">
              <strong className="scs-trust-val">{stat.value}</strong>
              <span className="scs-trust-lbl">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        .scs-hub-section {
          padding: 0 16px;
        }
        .scs-hub-inner {
          max-width: 1160px;
          margin: 0 auto;
        }
        .scs-hub-header {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 8px 20px;
          margin-bottom: 14px;
        }
        .scs-hub-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.72rem;
          font-weight: 700;
          color: #0d9488;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .scs-hub-title {
          margin: 2px 0 0;
          font-size: 1.25rem;
          font-weight: 700;
          color: #202124;
          letter-spacing: -0.01em;
        }
        .scs-hub-subtitle {
          margin: 0;
          font-size: 0.84rem;
          color: #5f6368;
          max-width: 520px;
          line-height: 1.45;
        }
        .scs-hub-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        .scs-pillar-card {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 16px;
          background: #ffffff;
          border: 1px solid #dadce0;
          border-top-width: 3px;
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 1px 2px rgba(60, 64, 67, 0.08);
          transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
        }
        .scs-pillar-card:hover {
          box-shadow: 0 4px 12px rgba(60, 64, 67, 0.12);
          transform: translateY(-1px);
        }
        .scs-pillar-body {
          display: flex;
          flex-direction: column;
        }
        .scs-pillar-top {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 10px;
        }
        .scs-pillar-icon {
          width: 34px;
          height: 34px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .scs-pillar-eyebrow {
          font-size: 0.7rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .scs-pillar-title {
          margin: 0 0 6px;
          font-size: 1.06rem;
          font-weight: 700;
          color: #202124;
          line-height: 1.3;
        }
        .scs-pillar-desc {
          margin: 0 0 12px;
          font-size: 0.83rem;
          line-height: 1.5;
          color: #5f6368;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .scs-pillar-chips {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }
        .scs-pillar-chip {
          display: inline-flex;
          align-items: center;
          padding: 3px 9px;
          border-radius: 999px;
          background: #f8f9fa;
          border: 1px solid #e8eaed;
          font-size: 0.72rem;
          font-weight: 600;
          color: #3c4043;
        }
        .scs-pillar-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          padding-top: 12px;
          border-top: 1px solid #f1f3f4;
        }
        .scs-pillar-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 40px;
          padding: 0 14px;
          font-size: 0.81rem;
          white-space: nowrap;
        }
        .scs-trust-strip {
          margin-top: 14px;
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 10px;
        }
        .scs-trust-cell {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 14px;
          background: #ffffff;
          border: 1px solid #dadce0;
          border-radius: 10px;
        }
        .scs-trust-val {
          font-size: 0.88rem;
          font-weight: 800;
          color: #003666;
          white-space: nowrap;
        }
        .scs-trust-lbl {
          font-size: 0.76rem;
          color: #5f6368;
          line-height: 1.25;
        }
        @media (max-width: 899px) {
          .scs-hub-grid {
            grid-template-columns: 1fr;
            gap: 12px;
          }
          .scs-trust-strip {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 639px) {
          .scs-hub-section {
            padding: 0 12px;
          }
          .scs-hub-title {
            font-size: 1.12rem;
          }
          .scs-pillar-card {
            padding: 16px;
            gap: 12px;
          }
          .scs-pillar-actions {
            flex-wrap: wrap;
          }
          .scs-pillar-btn {
            flex: 1 1 calc(50% - 4px);
            min-height: 44px;
            padding: 0 10px;
            font-size: 0.78rem;
          }
          .scs-trust-cell {
            flex-direction: column;
            align-items: flex-start;
            gap: 2px;
            padding: 10px 12px;
          }
        }
      `}</style>
    </section>
  );
}
