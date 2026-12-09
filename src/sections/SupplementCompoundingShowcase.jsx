'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, FlaskConical, Dna, Sparkles, ShieldCheck, Pill, Calculator } from '@/lib/icons';
import { useSyncedLanguage } from '@/hooks/useSyncedLanguage';

export default function SupplementCompoundingShowcase() {
  const [lang] = useSyncedLanguage();
  const isEs = lang === 'es';

  const pathways = [
    {
      icon: Dna,
      accent: '#0d9488',
      bg: '#f0fdfa',
      tag: isEs ? 'Genética + Nutrición' : 'Genetics + Nutrition',
      title: isEs ? 'Guiado por tu ADN' : 'Guided by Your DNA',
      desc: isEs
        ? 'Consolida cofactores metilados (5-MTHF, D3/K2, Magnesio, Zinc) según tus variantes en 1–2 cápsulas.'
        : 'Consolidate methylated cofactors (5-MTHF, D3/K2, Magnesium, Zinc) matched to your DNA variants.',
      href: '/compounding',
      cta: isEs ? 'Explorar fórmula ADN' : 'Explore DNA formula',
    },
    {
      icon: Pill,
      accent: '#1a73e8',
      bg: '#eff6ff',
      tag: isEs ? '118 Activos' : '118 Actives',
      title: isEs ? 'Configurador HPMC' : '118-Active Builder',
      desc: isEs
        ? 'Combina vitaminas, aminoácidos y antioxidantes con cálculo automático de cápsula vegana gastrorresistente.'
        : 'Combine vitamins, amino acids, and antioxidants with automatic acid-resistant HPMC capsule sizing.',
      href: '/compounding',
      cta: isEs ? 'Abrir configurador' : 'Open builder',
    },
    {
      icon: Sparkles,
      accent: '#003666',
      bg: '#f1f5f9',
      tag: isEs ? 'Objetivos Clínicos' : 'Clinical Goals',
      title: isEs ? 'Longevidad · Digestivo · Capilar' : 'Longevity · Gut · Hair',
      desc: isEs
        ? 'Fórmulas base equilibradas para mucosa digestiva, densidad capilar o energía celular listas para revisar.'
        : 'Balanced starting formulas for mucosal recovery, hair density, or cellular energy ready for review.',
      href: '/compounding',
      cta: isEs ? 'Ver opciones' : 'View pathways',
    },
    {
      icon: Calculator,
      accent: '#1a73e8',
      bg: '#eff6ff',
      tag: isEs ? 'Uso Diario · Viales' : 'Daily Tool · Vials',
      title: isEs ? 'Calculadora de Reconstitución' : 'Reconstitution Calculator',
      desc: isEs
        ? 'Calcula al instante mL de agua bacteriostática, concentración exacta y unidades en jeringa U-100.'
        : 'Instantly calculate BAC water volume, concentration, and exact U-100 syringe units.',
      href: '/calculator',
      cta: isEs ? 'Abrir calculadora' : 'Open calculator',
    },
  ];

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

  return (
    <section className="scs-section" aria-labelledby="scs-heading">
      <div className="scs-container">
        <header className="scs-header">
          <div className="scs-title-block">
            <span className="scs-eyebrow">
              <FlaskConical size={13} aria-hidden="true" />
              {isEs ? 'Formulación Magistral · EU GMP' : 'Custom Compounding · EU GMP'}
            </span>
            <h2 id="scs-heading" className="scs-title">
              {isEs ? 'Suplementación Personalizada a Medida' : 'Personalized Supplement Compounding'}
            </h2>
            <p className="scs-subtitle">
              {isEs
                ? 'Diseña tu fórmula diaria en cápsulas vegetales HPMC a partir de 118 activos farmacopeicos, sin excipientes innecesarios.'
                : 'Design your all-in-one daily formula in vegan HPMC capsules from 118 pharmacopeial-grade actives—tailored to your biology.'}
            </p>
          </div>

          <div className="scs-actions">
            <button
              type="button"
              onClick={openCompoundingAi}
              className="gcp-btn-secondary scs-action-btn"
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>{isEs ? 'Consultar a Atlas AI' : 'Ask Atlas AI'}</span>
            </button>

            <Link
              href="/compounding"
              className="gcp-btn-primary scs-action-btn"
              style={{ textDecoration: 'none' }}
            >
              <span>{isEs ? 'Diseñar Mi Fórmula' : 'Design Your Formula'}</span>
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </header>

        <div className="scs-grid">
          {pathways.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.title} href={item.href} className="scs-card">
                <div className="scs-card-top">
                  <div className="scs-card-meta">
                    <div
                      className="scs-card-icon"
                      style={{ background: item.bg }}
                      aria-hidden="true"
                    >
                      <Icon size={16} color={item.accent} />
                    </div>
                    <span className="scs-card-tag" style={{ color: item.accent }}>
                      {item.tag}
                    </span>
                  </div>
                  <h3 className="scs-card-title">{item.title}</h3>
                  <p className="scs-card-desc">{item.desc}</p>
                </div>

                <div className="scs-card-cta">
                  <span>{item.cta}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </div>
              </Link>
            );
          })}
        </div>

        <footer className="scs-trust-strip">
          <span className="scs-trust-item">
            <ShieldCheck size={13} color="#16a34a" aria-hidden="true" />
            {isEs ? '118 activos farmacopeicos' : '118 pharmacopeial actives'}
          </span>
          <span className="scs-trust-dot" aria-hidden="true">·</span>
          <span className="scs-trust-item">
            {isEs ? 'Cápsulas HPMC gastrorresistentes' : 'Acid-resistant vegan HPMC'}
          </span>
          <span className="scs-trust-dot" aria-hidden="true">·</span>
          <span className="scs-trust-item">
            {isEs ? 'Producción EU GMP en 48–72h' : '48–72h EU GMP batch production'}
          </span>
        </footer>
      </div>

      <style jsx>{`
        .scs-section {
          padding: 0 16px;
        }
        .scs-container {
          max-width: 1160px;
          margin: 0 auto;
          background: #ffffff;
          border: 1px solid #dadce0;
          border-radius: 12px;
          padding: 20px 24px;
          box-shadow: 0 1px 2px rgba(60, 64, 67, 0.08);
        }
        .scs-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          padding-bottom: 16px;
          margin-bottom: 16px;
          border-bottom: 1px solid #e8eaed;
        }
        .scs-title-block {
          flex: 1 1 auto;
          min-width: 0;
        }
        .scs-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.72rem;
          font-weight: 700;
          color: #0d9488;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }
        .scs-title {
          margin: 4px 0 0;
          font-size: 1.28rem;
          font-weight: 700;
          color: #202124;
          letter-spacing: -0.01em;
        }
        .scs-subtitle {
          margin: 4px 0 0;
          font-size: 0.85rem;
          line-height: 1.45;
          color: #5f6368;
          max-width: 680px;
        }
        .scs-actions {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-shrink: 0;
        }
        .scs-action-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          min-height: 40px;
          padding: 0 14px;
          font-size: 0.82rem;
          white-space: nowrap;
        }
        .scs-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 12px;
        }
        .scs-card {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 12px;
          padding: 16px;
          border-radius: 10px;
          background: #ffffff;
          border: 1px solid #dadce0;
          text-decoration: none;
          color: #202124;
          min-height: 152px;
          transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
        }
        .scs-card:hover {
          border-color: #1a73e8;
          box-shadow: 0 2px 8px rgba(26, 115, 232, 0.1);
          transform: translateY(-1px);
        }
        .scs-card-top {
          display: flex;
          flex-direction: column;
        }
        .scs-card-meta {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 10px;
        }
        .scs-card-icon {
          width: 30px;
          height: 30px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }
        .scs-card-tag {
          font-size: 0.68rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .scs-card-title {
          margin: 0 0 6px;
          font-size: 0.94rem;
          font-weight: 700;
          color: #202124;
          line-height: 1.3;
        }
        .scs-card-desc {
          margin: 0;
          font-size: 0.8rem;
          line-height: 1.45;
          color: #5f6368;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .scs-card-cta {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.78rem;
          font-weight: 600;
          color: #1a73e8;
        }
        .scs-trust-strip {
          margin-top: 14px;
          padding-top: 12px;
          border-top: 1px solid #f1f5f9;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 8px 12px;
          font-size: 0.74rem;
          color: #5f6368;
        }
        .scs-trust-item {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
        .scs-trust-dot {
          color: #cbd5e1;
        }
        @media (max-width: 1024px) {
          .scs-header {
            flex-direction: column;
            align-items: stretch;
          }
          .scs-actions {
            width: 100%;
          }
          .scs-action-btn {
            flex: 1 1 0;
            min-height: 44px;
          }
          .scs-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 639px) {
          .scs-section {
            padding: 0 12px;
          }
          .scs-container {
            padding: 16px;
          }
          .scs-title {
            font-size: 1.12rem;
          }
          .scs-actions {
            flex-direction: column;
          }
          .scs-action-btn {
            width: 100%;
          }
          .scs-grid {
            grid-template-columns: 1fr;
            gap: 10px;
          }
          .scs-card {
            min-height: auto;
            padding: 14px;
          }
          .scs-card-desc {
            -webkit-line-clamp: 2;
          }
          .scs-trust-dot {
            display: none;
          }
          .scs-trust-strip {
            gap: 6px 14px;
          }
        }
      `}</style>
    </section>
  );
}
