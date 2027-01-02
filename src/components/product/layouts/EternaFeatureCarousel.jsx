'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import './EternaShowcases.css';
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
 * Manual, zero-autoplay Hero Feature Carousel powered by Embla Carousel for
 * native iOS/Android swipe physics, crisp Safari rendering, and full keyboard
 * + left-rail navigation sync.
 */
export default function EternaFeatureCarousel({
  lang = 'en',
  onOpenModule,
  onOpenView,
  onSelectAudience,
}) {
  const isEs = lang === 'es';
  const [index, setIndex] = useState(0);
  const tabRefs = useRef([]);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: 'start' });

  const slides = [
    {
      id: 'ecosystem',
      tabLabel: isEs ? 'Ecosistema' : 'Ecosystem',
      mobileLabel: isEs ? 'Inicio' : 'Home',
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
      mobileLabel: isEs ? 'ADN' : 'DNA',
      tabMeta: isEs ? '~700K SNPs · 34p' : '~700K SNPs · 34p',
      badge: isEs ? '1. MAPA FIJO · 1 VEZ EN LA VIDA' : '1. FIXED MAP · ONCE IN A LIFETIME',
      icon: Dna,
      title: isEs
        ? 'GEN age / ProGen: ~700.000 variantes genéticas'
        : 'GEN age / ProGen: ~700,000 genetic variants',
      subtitle: isEs
        ? 'Saliva en casa o importa tu archivo .TXT/.CSV anterior. Nutrición, deporte, longevidad y farmacogenética (>400 fármacos) en 34 páginas.'
        : 'At-home saliva kit or import your raw .TXT/.CSV file. Nutrition, sport, longevity & pharmacogenetics (>400 drugs) in a 34-page PDF.',
      image: '/images/products/eterna/eterna-hero-dna.webp',
      ctaLabel: isEs ? 'Explorar GEN age' : 'Explore GEN age',
      onCta: () => onOpenModule?.('b2c', 'dna'),
    },
    {
      id: 'proage',
      tabLabel: 'ProAge™',
      mobileLabel: 'ProAge™',
      tabMeta: 'GrimAge · 12p',
      badge: isEs ? '2. EDAD BIOLÓGICA REAL · >1.000 PROTEÍNAS' : '2. TRUE BIOLOGICAL AGE · >1,000 PROTEINS',
      icon: Activity,
      title: isEs
        ? 'ProAge™: mide a qué velocidad envejeces hoy'
        : 'ProAge™: measure how fast you are aging today',
      subtitle: isEs
        ? 'Reloj proteómico GrimAge en 5 sistemas (Cardio, Inflamación, Metabolismo, Inmunidad, Envejecimiento). Repite cada 6–12 meses.'
        : 'GrimAge proteomic clock across 5 organ systems (Cardio, Inflammation, Metabolism, Immunity, Aging). Retest every 6–12 months.',
      image: '/images/products/eterna/eterna-hero-proage.webp',
      ctaLabel: isEs ? 'Explorar ProAge™ (12p PDF)' : 'Explore ProAge™ (12p PDF)',
      onCta: () => onOpenModule?.('b2c', 'proage'),
    },
    {
      id: 'app',
      tabLabel: isEs ? 'App + Wearables' : 'App + Wearables',
      mobileLabel: 'App',
      tabMeta: isEs ? '8 wearables' : '8 wearables',
      badge: isEs ? '3. BRÚJULA DIARIA · SIN BLOQUEO DE MARCA' : '3. DAILY COMPASS · ZERO LOCK-IN',
      icon: Smartphone,
      title: isEs
        ? 'Tu app móvil, tu panel web y 8 wearables conectados'
        : 'Your mobile app, web dashboard & 8 wearables synced',
      subtitle: isEs
        ? 'Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings y Dexcom CGM con recomendaciones diarias e historial de 30 días.'
        : 'Apple Health, Health Connect, Garmin, Oura, Fitbit, Polar, Withings & Dexcom CGM with daily actions & 30-day rolling history.',
      image: '/images/products/eterna/eterna-hero-app-wearables.webp',
      ctaLabel: isEs ? 'Ver App y Wearables' : 'Preview App & Wearables',
      onCta: () => onOpenView?.('b2c', 'app'),
    },
    {
      id: 'b2b',
      tabLabel: isEs ? 'Portal B2B' : 'B2B Portal',
      mobileLabel: 'B2B',
      tabMeta: isEs ? 'Beta gratis €0' : 'Free Beta',
      badge: isEs ? 'CLÍNICAS Y PROFESIONALES · BETA €0' : 'CLINICS & PROFESSIONALS · FREE BETA',
      icon: Building2,
      title: isEs
        ? 'De PDFs sueltos a triaje clínico en 10 segundos'
        : 'From scattered PDFs to a 10-second clinic triage',
      subtitle: isEs
        ? 'Un solo panel marca blanca con 7 vistas de paciente, alertas matinales y Free Beta hasta el 31 ene 2027.'
        : 'One white-label dashboard with 7 patient views, morning alerts & Free Beta access until 31 Jan 2027.',
      image: '/images/products/eterna/eterna-hero-b2b-portal.webp',
      ctaLabel: isEs ? 'Ver demo B2B (7 pasos)' : 'Open B2B Demo (7 steps)',
      onCta: () => onSelectAudience?.('b2b'),
    },
  ];

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return undefined;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    return () => {
      emblaApi.off('select', onSelect);
      emblaApi.off('reInit', onSelect);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    const activeTab = tabRefs.current[index];
    if (activeTab && typeof activeTab.scrollIntoView === 'function') {
      activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [index]);

  const scrollTo = (i) => {
    setIndex(i);
    emblaApi?.scrollTo(i);
  };
  const prev = () => {
    if (emblaApi) emblaApi.scrollPrev();
    else setIndex((i) => (i - 1 + slides.length) % slides.length);
  };
  const next = () => {
    if (emblaApi) emblaApi.scrollNext();
    else setIndex((i) => (i + 1) % slides.length);
  };

  return (
    <section
      aria-label={isEs ? 'Carrusel de funcionalidades ETERNA' : 'ETERNA key features carousel'}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #cbd5e1',
        borderRadius: '16px',
        overflow: 'hidden',
        boxShadow: '0 6px 24px rgba(0, 54, 102, 0.08)',
      }}
    >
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
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => scrollTo(idx)}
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
                  <span className="eterna-fc-label-desktop" style={{ fontSize: '0.78rem', fontWeight: active ? 800 : 650, lineHeight: 1.2 }}>
                    {s.tabLabel}
                  </span>
                  <span className="eterna-fc-label-mobile" style={{ fontSize: '0.67rem', fontWeight: active ? 800 : 650, lineHeight: 1.15 }}>
                    {s.mobileLabel || s.tabLabel}
                  </span>
                  <span className="eterna-fc-tab-meta">{s.tabMeta}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Embla Swipe Viewport */}
        <div className="eterna-embla-viewport" ref={emblaRef}>
          <div className="eterna-embla-container">
            {slides.map((slide, sIdx) => {
              const Icon = slide.icon;
              return (
                <div key={slide.id} className="eterna-embla-slide eterna-fc-slide">
                  <div
                    style={{
                      position: 'relative',
                      backgroundColor: slide.imageBg || '#00274c',
                      minHeight: '240px',
                      padding: slide.imageFit === 'contain' ? '10px' : 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxSizing: 'border-box',
                    }}
                  >
                    <img
                      src={slide.image}
                      alt={slide.title}
                      loading={sIdx === 0 ? 'eager' : 'lazy'}
                      style={{
                        width: '100%',
                        height: '100%',
                        maxHeight: '300px',
                        objectFit: slide.imageFit || 'cover',
                        borderRadius: slide.imageFit === 'contain' ? '8px' : 0,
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
                        {slide.badge}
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
                        {slide.title}
                      </h1>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '0.88rem',
                          color: 'rgba(255,255,255,0.9)',
                          lineHeight: 1.48,
                        }}
                      >
                        {slide.subtitle}
                      </p>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={slide.onCta}
                          style={{
                            minHeight: '44px',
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
                          <span>{slide.ctaLabel}</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>

                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.75)', marginRight: '2px' }}>
                          {sIdx + 1} / {slides.length}
                        </span>
                        <button
                          type="button"
                          onClick={prev}
                          aria-label={isEs ? 'Anterior' : 'Previous slide'}
                          style={{
                            width: '40px',
                            height: '40px',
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
                            width: '40px',
                            height: '40px',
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
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
