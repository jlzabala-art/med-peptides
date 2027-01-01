'use client';

import React, { useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Dna,
  Smartphone,
  Sparkles,
} from 'lucide-react';

/**
 * EternaFeatureCarousel
 * ─────────────────────────────────────────────────────────────────────────────
 * Manual, zero-autoplay Hero Feature Carousel replacing the static hero on
 * `/eterna`. Designed for calm, crisp rendering in Safari (no infinite animations
 * or backdrop-filter), with full touch swipe support on mobile.
 */
export default function EternaFeatureCarousel({
  lang = 'en',
  onOpenModule,
  onOpenView,
  onSelectAudience,
}) {
  const isEs = lang === 'es';
  const [index, setIndex] = useState(0);
  const touchStartX = useRef(null);

  const slides = [
    {
      id: 'ecosystem',
      tabLabel: isEs ? 'Ecosistema' : 'Ecosystem',
      tabMeta: isEs ? 'Vista general' : 'Overview',
      badge: isEs ? 'ECOSISTEMA MULTIÓMICO · 18+' : 'MULTIOMIC ECOSYSTEM · 18+',
      icon: Sparkles,
      title: isEs
        ? 'Tu ADN es tu mapa. Tu reloj, tu brújula.'
        : 'Your DNA is your map. Your watch, your compass.',
      subtitle: isEs
        ? 'Una sola plataforma RGPD (UE) que conecta genética, analíticas, proteómica y wearables. Elige tu recorrido B2B o Individual.'
        : 'One EU-GDPR platform bridging DNA, blood labs, proteomics & wearables. Pick your B2B or Individual path below.',
      image: '/images/products/eterna/hero_bg_epigenetic.webp',
      ctaLabel: isEs ? '¿Qué kit elijo? (15s) ↓' : 'Which kit fits me? (15s) ↓',
      onCta: () => {
        const el = typeof document !== 'undefined' ? document.getElementById('eterna-kit-selector') : null;
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        else onSelectAudience?.('b2c');
      },
    },
    {
      id: 'dna',
      tabLabel: isEs ? 'ADN (GEN age)' : 'DNA (GEN age)',
      tabMeta: isEs ? '~700K SNPs · 34p' : '~700K SNPs · 34p',
      badge: isEs ? '1. MAPA FIJO · 1 VEZ EN LA VIDA' : '1. FIXED MAP · ONCE IN A LIFETIME',
      icon: Dna,
      title: isEs
        ? 'GEN age / ProGen: ~700.000 variantes genéticas'
        : 'GEN age / ProGen: ~700,000 genetic variants',
      subtitle: isEs
        ? 'Saliva en casa o importa tu archivo .TXT/.CSV anterior. Nutrición, deporte, longevidad y farmacogenética (>400 fármacos) en 34 páginas.'
        : 'At-home saliva kit or import your raw .TXT/.CSV file. Nutrition, sport, longevity & pharmacogenetics (>400 drugs) in a 34-page PDF.',
      image: 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-dna-vs-agescan-biomarkers.jpg',
      ctaLabel: isEs ? 'Explorar GEN age' : 'Explore GEN age',
      onCta: () => onOpenModule?.('b2c', 'dna'),
    },
    {
      id: 'proage',
      tabLabel: 'ProAge™',
      tabMeta: 'GrimAge · 12p',
      badge: isEs ? '2. EDAD BIOLÓGICA REAL · >1.000 PROTEÍNAS' : '2. TRUE BIOLOGICAL AGE · >1,000 PROTEINS',
      icon: Activity,
      title: isEs
        ? 'ProAge™: mide a qué velocidad envejeces hoy'
        : 'ProAge™: measure how fast you are aging today',
      subtitle: isEs
        ? 'Reloj proteómico GrimAge en 5 sistemas (Cardio, Inflamación, Metabolismo, Inmunidad, Envejecimiento). Repite cada 6–12 meses.'
        : 'GrimAge proteomic clock across 5 organ systems (Cardio, Inflammation, Metabolism, Immunity, Aging). Retest every 6–12 months.',
      image: 'https://storage.googleapis.com/med-peptides-app.firebasestorage.app/blog-assets/atlas-v2/eterna-unified-wellness-ecosystem.jpg',
      ctaLabel: isEs ? 'Explorar ProAge™ (12p PDF)' : 'Explore ProAge™ (12p PDF)',
      onCta: () => onOpenModule?.('b2c', 'proage'),
    },
    {
      id: 'app',
      tabLabel: isEs ? 'App + Wearables' : 'App + Wearables',
      tabMeta: isEs ? '8 wearables' : '8 wearables',
      badge: isEs ? '3. BRÚJULA DIARIA · SIN BLOQUEO DE MARCA' : '3. DAILY COMPASS · ZERO LOCK-IN',
      icon: Smartphone,
      title: isEs
        ? 'Tu app móvil, tu panel web y 8 wearables conectados'
        : 'Your mobile app, web dashboard & 8 wearables synced',
      subtitle: isEs
        ? 'Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings y Dexcom CGM con recomendaciones diarias e historial de 30 días.'
        : 'Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings & Dexcom CGM with daily actions & 30-day rolling history.',
      image: isEs
        ? '/images/products/eterna/eterna-day-rhythm_es.jpg'
        : '/images/products/eterna/eterna-day-rhythm_en.jpg',
      imageFit: 'contain',
      imageBg: '#f8fafc',
      ctaLabel: isEs ? 'Ver App y Wearables' : 'Preview App & Wearables',
      onCta: () => onOpenView?.('b2c', 'app'),
    },
    {
      id: 'b2b',
      tabLabel: isEs ? 'Portal B2B' : 'B2B Portal',
      tabMeta: isEs ? 'Beta gratis €0' : 'Free Beta',
      badge: isEs ? 'CLÍNICAS Y PROFESIONALES · BETA €0' : 'CLINICS & PROFESSIONALS · FREE BETA',
      icon: Building2,
      title: isEs
        ? 'De PDFs sueltos a triaje clínico en 10 segundos'
        : 'From scattered PDFs to a 10-second clinic triage',
      subtitle: isEs
        ? 'Un solo panel marca blanca con 7 vistas de paciente, alertas matinales y Free Beta hasta el 31 ene 2027.'
        : 'One white-label dashboard with 7 patient views, morning alerts & Free Beta access until 31 Jan 2027.',
      image: isEs
        ? '/images/products/eterna/eterna-before-after_es.jpg'
        : '/images/products/eterna/eterna-before-after_en.jpg',
      imageFit: 'contain',
      imageBg: '#f8fafc',
      ctaLabel: isEs ? 'Ver demo B2B (7 pasos)' : 'Open B2B Demo (7 steps)',
      onCta: () => onSelectAudience?.('b2b'),
    },
  ];

  const current = slides[index] || slides[0];
  const Icon = current.icon;

  const prev = () => setIndex((i) => (i - 1 + slides.length) % slides.length);
  const next = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <section
      aria-label={isEs ? 'Carrusel de funcionalidades ETERNA' : 'ETERNA key features carousel'}
      onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
      onTouchEnd={(e) => {
        if (touchStartX.current == null) return;
        const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
        touchStartX.current = null;
        if (dx > 45) prev();
        else if (dx < -45) next();
      }}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 6px 24px rgba(0, 54, 102, 0.08)',
      }}
    >
      <style>{`
        .eterna-fc-shell {
          display: grid;
          grid-template-columns: 212px minmax(0, 1fr);
          align-items: stretch;
        }
        .eterna-fc-rail {
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          background-color: #f8fafc;
          border-right: 1px solid #e2e8f0;
          padding: 4px 0;
        }
        .eterna-fc-tab {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1;
          width: 100%;
          padding: 10px 14px;
          border: none;
          border-left: 3px solid transparent;
          border-bottom: 1px solid #f1f5f9;
          background: transparent;
          color: #334155;
          text-align: left;
          cursor: pointer;
          box-sizing: border-box;
        }
        .eterna-fc-tab:last-child {
          border-bottom: none;
        }
        .eterna-fc-tab:hover {
          background-color: #f1f5f9;
        }
        .eterna-fc-tab[aria-selected="true"] {
          background-color: #eff6ff;
          border-left-color: #003666;
          color: #003666;
        }
        .eterna-fc-tab-meta {
          display: block;
          font-size: 0.68rem;
          color: #64748b;
          font-weight: 500;
          margin-top: 1px;
        }
        .eterna-fc-slide {
          display: grid;
          grid-template-columns: minmax(280px, 50%) minmax(0, 1fr);
          align-items: stretch;
        }
        @media (max-width: 900px) {
          .eterna-fc-shell {
            grid-template-columns: 1fr;
          }
          .eterna-fc-rail {
            flex-direction: row;
            overflow-x: auto;
            border-right: none;
            border-bottom: 1px solid #e2e8f0;
            padding: 8px 10px;
            gap: 6px;
          }
          .eterna-fc-tab {
            width: auto;
            min-height: 36px;
            padding: 0 11px;
            border-left: none;
            border: 1px solid #cbd5e1;
            border-radius: 999px;
            background-color: #ffffff;
            white-space: nowrap;
            flex-shrink: 0;
          }
          .eterna-fc-tab[aria-selected="true"] {
            background-color: #003666;
            border-color: #003666;
            color: #ffffff;
          }
          .eterna-fc-tab-meta {
            display: none;
          }
          .eterna-fc-slide {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      <div
        className="eterna-fc-shell"
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
            e.preventDefault();
            next();
          } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
            e.preventDefault();
            prev();
          }
        }}
      >
        {/* Left Vertical Rail (desktop) / Compact Scroll Strip (mobile) */}
        <div
          role="tablist"
          aria-orientation="vertical"
          aria-label={isEs ? 'Diapositivas de ETERNA' : 'ETERNA feature slides'}
          className="eterna-fc-rail"
        >
          {slides.map((s, idx) => {
            const active = idx === index;
            const TabIcon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setIndex(idx)}
                className="eterna-fc-tab"
              >
                <span
                  style={{
                    width: '26px',
                    height: '26px',
                    borderRadius: '7px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    backgroundColor: active ? 'rgba(0, 54, 102, 0.08)' : 'rgba(148, 163, 184, 0.14)',
                    color: active ? 'inherit' : '#475569',
                  }}
                >
                  <TabIcon size={14} />
                </span>
                <span style={{ minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: '0.78rem', fontWeight: active ? 800 : 650, lineHeight: 1.2 }}>
                    {s.tabLabel}
                  </span>
                  <span className="eterna-fc-tab-meta">{s.tabMeta}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Split Hero Slide (image + clear copy + CTAs) */}
        <div className="eterna-fc-slide">
        <div
          style={{
            position: 'relative',
            backgroundColor: current.imageBg || '#00274c',
            minHeight: '240px',
            padding: current.imageFit === 'contain' ? '10px' : 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxSizing: 'border-box',
          }}
        >
          <img
            src={current.image}
            alt={current.title}
            style={{
              width: '100%',
              height: '100%',
              maxHeight: '300px',
              objectFit: current.imageFit || 'cover',
              borderRadius: current.imageFit === 'contain' ? '8px' : 0,
              display: 'block',
            }}
          />
        </div>

        <div
          style={{
            padding: '22px 24px',
            backgroundColor: '#00274c',
            color: '#ffffff',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '14px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                width: 'fit-content',
                backgroundColor: 'rgba(13,148,136,0.95)',
                color: '#ffffff',
                fontSize: '0.65rem',
                fontWeight: 800,
                padding: '3px 10px',
                borderRadius: '999px',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}
            >
              <Icon size={12} />
              {current.badge}
            </span>
            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(1.35rem, 2.3vw, 1.85rem)',
                fontWeight: 850,
                lineHeight: 1.15,
                letterSpacing: '-0.02em',
              }}
            >
              {current.title}
            </h1>
            <p
              style={{
                margin: 0,
                fontSize: '0.88rem',
                color: 'rgba(255,255,255,0.9)',
                lineHeight: 1.48,
              }}
            >
              {current.subtitle}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                onClick={current.onCta}
                style={{
                  minHeight: '40px',
                  padding: '0 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#ffffff',
                  color: '#00274c',
                  fontSize: '0.8rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight size={14} />
              </button>
              {current.secondaryLabel && (
                <button
                  type="button"
                  onClick={current.onSecondary}
                  style={{
                    minHeight: '40px',
                    padding: '0 12px',
                    borderRadius: '8px',
                    border: '1px solid rgba(255,255,255,0.35)',
                    backgroundColor: 'transparent',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {current.secondaryLabel}
                </button>
              )}
            </div>

            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.75)', marginRight: '2px' }}>
                {index + 1} / {slides.length}
              </span>
              <button
                type="button"
                onClick={prev}
                aria-label={isEs ? 'Anterior' : 'Previous slide'}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.28)',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: '#ffffff',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label={isEs ? 'Siguiente' : 'Next slide'}
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '8px',
                  border: '1px solid rgba(255,255,255,0.28)',
                  backgroundColor: 'rgba(255,255,255,0.08)',
                  color: '#ffffff',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
