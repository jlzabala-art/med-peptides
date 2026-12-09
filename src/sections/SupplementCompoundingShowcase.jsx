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
      title: isEs ? 'Guiado por tu ADN (24Genomics)' : 'Guided by Your DNA (24Genomics)',
      desc: isEs
        ? 'Consolida cofactores metilados (5-MTHF, Vitamina D3/K2, Magnesio, Zinc) según tus variantes genéticas en 1–2 cápsulas diarias.'
        : 'Consolidate methylated cofactors (5-MTHF, Vitamin D3/K2, Magnesium, Zinc) matched to your DNA variants into 1–2 daily capsules.',
      href: '/compounding',
      cta: isEs ? 'Explorar fórmula ADN' : 'Explore DNA formula',
    },
    {
      icon: Pill,
      accent: '#1a73e8',
      bg: '#eff6ff',
      tag: isEs ? '118 Activos Farmacopeicos' : '118 Pharmacopeial Actives',
      title: isEs ? 'Diseña desde Cero (HPMC Vegana)' : 'Build From 118 Actives (Vegan HPMC)',
      desc: isEs
        ? 'Combina vitaminas, aminoácidos y antioxidantes (CoQ10, Resveratrol, Silimarina, L-Carnitina) con cálculo automático de cápsula gastrorresistente.'
        : 'Combine vitamins, amino acids, and antioxidants (CoQ10, Resveratrol, Silymarin, L-Carnitine) with automatic acid-resistant HPMC sizing.',
      href: '/compounding',
      cta: isEs ? 'Abrir configurador' : 'Open builder',
    },
    {
      icon: Sparkles,
      accent: '#003666',
      bg: '#f1f5f9',
      tag: isEs ? 'Objetivos Clínicos' : 'Clinical Goals',
      title: isEs ? 'Longevidad · Digestivo · Capilar' : 'Longevity · Gut & Celiac · Hair',
      desc: isEs
        ? 'Puntos de partida equilibrados para recuperación mucosa, densidad capilar o energía mitocondrial, listos para revisar con tu especialista.'
        : 'Balanced starting formulas for mucosal recovery, hair density, or cellular energy—ready to review with your specialist.',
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
        ? 'Calcula al instante los mL de agua bacteriostática, concentración exacta y unidades en jeringa U-100 para evitar errores de dosis.'
        : 'Instantly calculate bacteriostatic water volume, concentration, and exact U-100 syringe units to eliminate dosing errors.',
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
    <section style={{ padding: '0 16px' }}>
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
            marginBottom: '18px',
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
                color: '#0d9488',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              <FlaskConical size={13} aria-hidden="true" />
              {isEs ? 'Formulación Magistral · EU GMP' : 'Custom Compounding · EU GMP'}
            </span>
            <h2 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: 700, color: '#202124' }}>
              {isEs ? 'Suplementación Personalizada a Medida' : 'Personalized Supplement Compounding'}
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: '#5f6368' }}>
              {isEs
                ? 'Diseña tu propia fórmula diaria en cápsulas vegetales HPMC a partir de 118 activos farmacopeicos, sin excipientes innecesarios.'
                : 'Design your all-in-one daily formula in vegan HPMC capsules from 118 pharmacopeial-grade actives—tailored to your biology.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              href="/calculator"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '8px',
                background: '#ffffff',
                border: '1px solid #dadce0',
                color: '#334155',
                fontWeight: 600,
                fontSize: '0.84rem',
                textDecoration: 'none',
              }}
            >
              <Calculator size={14} color="#1a73e8" aria-hidden="true" />
              <span>{isEs ? 'Calculadora Viales' : 'Reconstitution Calculator'}</span>
            </Link>

            <button
              type="button"
              onClick={openCompoundingAi}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                minHeight: '44px',
                padding: '0 14px',
                borderRadius: '8px',
                background: '#ffffff',
                border: '1px solid #dadce0',
                color: '#334155',
                fontWeight: 600,
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              <Sparkles size={14} color="#1a73e8" aria-hidden="true" />
              <span>{isEs ? 'Consultar a Atlas AI' : 'Ask Atlas AI'}</span>
            </button>

            <Link
              href="/compounding"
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
              {isEs ? 'Diseñar Mi Fórmula' : 'Design Your Formula'}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '14px',
          }}
        >
          {pathways.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '10px',
                  padding: '16px',
                  borderRadius: '10px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  textDecoration: 'none',
                  color: '#0f172a',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: '8px',
                        background: item.bg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={17} color={item.accent} />
                    </div>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.03em', color: item.accent }}>
                      {item.tag}
                    </span>
                  </div>
                  <h3 style={{ margin: '0 0 6px', fontSize: '0.96rem', fontWeight: 700, color: '#0f172a' }}>
                    {item.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5, color: '#475569' }}>
                    {item.desc}
                  </p>
                </div>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem', fontWeight: 600, color: '#1a73e8', marginTop: '4px' }}>
                  <span>{item.cta}</span>
                  <ArrowRight size={13} />
                </div>
              </Link>
            );
          })}
        </div>

        <div
          style={{
            marginTop: '14px',
            paddingTop: '12px',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '16px',
            fontSize: '0.75rem',
            color: '#64748b',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
            <ShieldCheck size={13} color="#16a34a" />
            {isEs ? '118 activos farmacopeicos' : '118 pharmacopeial actives'}
          </span>
          <span>•</span>
          <span>{isEs ? 'Cápsulas vegetales HPMC gastrorresistentes' : 'Vegan acid-resistant HPMC capsules'}</span>
          <span>•</span>
          <span>{isEs ? 'Producción EU GMP en 48–72h' : '48–72h EU GMP batch production'}</span>
        </div>
      </div>
    </section>
  );
}
