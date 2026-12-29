'use client';

import React from 'react';
import {
  Activity,
  ArrowRight,
  Calendar,
  Check,
  Compass,
  HeartPulse,
  Mic,
  Minus,
  Moon,
  RefreshCw,
  Smartphone,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';

const WEARABLE_LOGOS = [
  { name: 'Apple Health', note: 'iOS · Activity & Sleep', logo: '/images/products/eterna/apple_health_logo.jpg', cats: ['sleep', 'activity'], chips: ['Sleep', 'HRV', 'Steps'] },
  { name: 'Health Connect', note: 'Android Sync', logo: '/images/products/eterna/health_connect_logo.png', cats: ['sleep', 'activity'], chips: ['Android', 'Sleep', 'HR'] },
  { name: 'Garmin Connect', note: 'HRV, Sleep & Training', logo: '/images/products/eterna/garmin_logo.png', cats: ['sleep', 'activity'], chips: ['HRV', 'Sleep', 'Load'] },
  { name: 'Oura Ring', note: 'Readiness & Recovery', logo: '/images/products/eterna/oura_logo.png', cats: ['sleep'], chips: ['Readiness', 'Sleep', 'HRV'] },
  { name: 'Fitbit', note: 'Steps, Pulse & Sleep', logo: '/images/products/eterna/fitbit_logo.png', cats: ['sleep', 'activity'], chips: ['Steps', 'HR', 'Sleep'] },
  { name: 'Polar', note: 'Workouts & HR Zones', logo: '/images/products/eterna/polar_logo.png', cats: ['activity'], chips: ['Zones', 'VO2', 'HR'] },
  { name: 'Withings', note: 'Body Comp & Vitals', logo: '/images/products/eterna/withings_logo.png', cats: ['body'], chips: ['Body Comp', 'BP'] },
  { name: 'Dexcom CGM', noteEn: 'Glucose · Open Beta', noteEs: 'Glucosa · Beta abierta', logo: null, cats: ['glucose'], chips: ['CGM', 'TIR'] },
];

const WEARABLE_FILTERS = [
  { id: 'all', en: 'All (8)', es: 'Todos (8)' },
  { id: 'sleep', en: 'Sleep & HRV', es: 'Sueño y HRV' },
  { id: 'activity', en: 'Activity', es: 'Actividad' },
  { id: 'glucose', en: 'Glucose CGM', es: 'Glucosa CGM' },
  { id: 'body', en: 'Body Comp', es: 'Composición' },
];

function DexcomBadge() {
  return (
    <svg width="30" height="30" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ flexShrink: 0 }}>
      <rect width="28" height="28" rx="7" fill="#f0fdf4" />
      <circle cx="14" cy="14" r="5.8" stroke="#16a34a" strokeWidth="2.2" />
      <path d="M10.5 14.2h2.2l1.2-2.6 1.5 4.8 1-2.2h1.3" stroke="#16a34a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * EternaFriendlySections
 * ─────────────────────────────────────────────────────────────────────────────
 * High-trust visual sections powered by real bilingual (EN/ES) ETERNA app &
 * dashboard screenshots, real official wearable logos, and institutional seals
 * stored locally in `public/images/products/eterna/`.
 */
export default function EternaFriendlySections({ lang = 'en', onSelectModule = null, section = 'all' }) {
  const isEs = lang === 'es';
  const [wearableFilter, setWearableFilter] = React.useState('all');
  const filteredWearables = wearableFilter === 'all'
    ? WEARABLE_LOGOS
    : WEARABLE_LOGOS.filter((w) => w.cats.includes(wearableFilter));
  const show = (key) => section === 'all' || section === key;

  const pick = (modId, varId = null) => {
    if (typeof onSelectModule === 'function') {
      onSelectModule(modId, varId);
    }
  };

  const goals = [
    { id: 'rings', varId: 'health', label: isEs ? 'Sueño y energía' : 'Sleep & energy', target: isEs ? 'Anillos' : 'Smart Rings' },
    { id: 'dna', varId: 'gen-age', label: isEs ? 'ADN de por vida' : 'Lifetime DNA', target: 'GEN age' },
    { id: 'agescan', varId: '48', label: isEs ? 'Analítica hoy' : 'Today’s blood labs', target: 'AgeScan 48' },
    { id: '360', varId: null, label: isEs ? 'Plan de 1 año' : '1-year plan', target: 'ETERNAi 360' },
    { id: 'b2b', varId: null, label: isEs ? 'Clínicas / B2B' : 'Clinics / B2B', target: 'B2B Platform' },
  ];

  // Real localized app & dashboard screenshots from `public/images/products/eterna/`
  const dashboardScreenshot = isEs
    ? '/images/products/eterna/img_hero_eterna2.png'
    : '/images/products/eterna/img_hero_eterna2_en.png';

  const mobileScreenshots = [
    {
      src: isEs ? '/images/products/eterna/biometrica1.jpeg' : '/images/products/eterna/biometrica1_en.jpg',
      title: isEs ? 'Pulso semanal (1S)' : 'Weekly Heart Rate (1W)',
      sub: isEs ? 'Rango óptimo y tendencia' : 'Optimal band & trend',
    },
    {
      src: isEs ? '/images/products/eterna/biometrica2.jpeg' : '/images/products/eterna/biometrica2_en.jpg',
      title: isEs ? 'Evolución mensual (1M)' : 'Monthly Trends (1M)',
      sub: isEs ? 'Histórico mínimo / máximo' : 'Min / max baseline',
    },
    {
      src: isEs ? '/images/products/eterna/biometrica5.jpeg' : '/images/products/eterna/biometrica5_en.jpg',
      title: isEs ? 'Hábitos y Progreso' : 'Habits & Progress',
      sub: isEs ? 'Seguimiento diario en la app' : 'Daily streak & insights',
    },
  ];

  const useCases = [
    {
      icon: Moon,
      color: '#0d9488',
      title: isEs ? 'Energía y Sueño Diario' : 'Daily Energy & Sleep',
      body: isEs
        ? 'Empieza con tu anillo o reloj actual + GEN age (café, cronotipo y recuperación) para ajustar horarios y hábitos.'
        : 'Pair your current watch/ring with GEN age (caffeine, chronotype, recovery) to tune sleep and daily routines.',
    },
    {
      icon: HeartPulse,
      color: '#0284c7',
      title: isEs ? 'Prevención Proactiva 40+' : 'Proactive Prevention 40+',
      body: isEs
        ? 'Combina AgeScan 48 cada 6 meses con ProAge™ y microbiota anual para ver tendencias objetivas a lo largo del tiempo.'
        : 'Combine AgeScan 48 every 6 months with ProAge™ and yearly microbiota to track objective long-term trends.',
    },
    {
      icon: Users,
      color: '#003666',
      title: isEs ? 'Clínicas y Entrenadores (B2B)' : 'Clinics & Coaches (B2B)',
      body: isEs
        ? 'Un solo panel marca blanca con alertas matinales para acompañar a clientes entre visitas (Beta gratis hasta ene 2027).'
        : 'One white-label dashboard with morning alerts to support clients between visits (Beta free till Jan 2027).',
    },
  ];

  const includedRows = [
    { id: 'gen', item: 'GEN age (DNA)', dna: true, blood: false, micro: false, ring: false, app: true, coach: false },
    { id: 'scan', item: 'AgeScan 35 / 48', dna: false, blood: true, micro: false, ring: false, app: true, coach: false },
    { id: 'micro', item: 'Gut Microbiota', dna: false, blood: false, micro: true, ring: false, app: true, coach: false },
    { id: 'rings', item: 'ETERNAi / Health Ring', dna: false, blood: false, micro: false, ring: true, app: true, coach: false },
    { id: '360', item: 'ETERNAi 360 (1 Year)', dna: true, blood: true, micro: true, ring: true, app: true, coach: true },
  ];

  const boolCell = (val) => (
    <span style={{ display: 'inline-flex', justifyContent: 'center', width: '100%' }}>
      {val ? <Check size={16} color="#16a34a" strokeWidth={2.8} /> : <Minus size={14} color="#cbd5e1" />}
    </span>
  );

  const includedCols = [
    { key: 'item', header: isEs ? 'Opción' : 'Option', label: isEs ? 'Opción' : 'Option', width: '28%', render: (v) => <strong style={{ color: '#003666', fontSize: '0.82rem' }}>{v}</strong> },
    { key: 'dna', header: isEs ? 'ADN' : 'DNA', label: isEs ? 'ADN' : 'DNA', width: '12%', align: 'center', render: boolCell },
    { key: 'blood', header: isEs ? 'Sangre' : 'Blood', label: isEs ? 'Sangre' : 'Blood', width: '12%', align: 'center', render: boolCell },
    { key: 'micro', header: isEs ? 'Microbiota' : 'Gut', label: isEs ? 'Microbiota' : 'Gut', width: '12%', align: 'center', render: boolCell },
    { key: 'ring', header: isEs ? 'Anillo' : 'Ring', label: isEs ? 'Anillo' : 'Ring', width: '12%', align: 'center', render: boolCell },
    { key: 'app', header: 'App Pro', label: 'App Pro', width: '12%', align: 'center', render: boolCell },
    { key: 'coach', header: isEs ? 'Revisiones' : 'Reviews', label: isEs ? 'Revisiones' : 'Reviews', width: '12%', align: 'center', render: boolCell },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <style>{`
        .eterna-goals-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 8px;
        }
        .eterna-wearables-grid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
        }
        .eterna-mobile-shots-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 1080px) {
          .eterna-goals-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 900px) {
          .eterna-wearables-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
        @media (max-width: 640px) {
          .eterna-goals-grid {
            grid-template-columns: minmax(0, 1fr);
          }
          .eterna-mobile-shots-grid {
            grid-template-columns: minmax(0, 1fr);
          }
        }
      `}</style>
      {/* 1. Real Bilingual App & Dashboard Screenshots */}
      {show('app') && (
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '1.15rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="#7c3aed" />
            <h2 style={{ margin: 0, fontSize: '1.04rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? 'Capturas reales de la App y Panel Web' : 'Inside the Real App & Web Dashboard'}
            </h2>
          </div>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0d9488', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 9px' }}>
            {isEs ? 'Vista previa en Español · Datos de ejemplo' : 'English Preview · Sample Data'}
          </span>
        </div>

        {/* Full-width bilingual dashboard screenshot */}
        <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0', backgroundColor: '#0f172a', marginBottom: '14px' }}>
          <img
            src={dashboardScreenshot}
            alt={isEs ? 'Panel web ETERNA en español' : 'ETERNA Web Dashboard in English'}
            style={{ width: '100%', height: 'auto', display: 'block' }}
          />
        </div>

        {/* 3 Real bilingual mobile app screenshots */}
        <div className="eterna-mobile-shots-grid">
          {mobileScreenshots.map((shot) => (
            <figure key={shot.src} style={{ margin: 0, backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1', backgroundColor: '#0f172a' }}>
                <img
                  src={shot.src}
                  alt={shot.title}
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
              <figcaption style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.80rem', fontWeight: 750, color: '#0f172a' }}>{shot.title}</div>
                <div style={{ fontSize: '0.70rem', color: '#64748b' }}>{shot.sub}</div>
              </figcaption>
            </figure>
          ))}
        </div>

        {/* Visual "A Day With ETERNA®" Bilingual Storyboard */}
        <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
            {isEs ? 'Un día normal con ETERNA®' : 'A Typical Day With ETERNA®'}
          </div>
          <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
            <img
              src={isEs ? '/images/products/eterna/eterna-day-rhythm_es.jpg' : '/images/products/eterna/eterna-day-rhythm_en.jpg'}
              alt={isEs ? 'Un día normal con ETERNA' : 'A Typical Day With ETERNA'}
              style={{ width: '100%', height: 'auto', display: 'block' }}
            />
          </div>
        </div>

        {/* Extra Authentic Original Portal Screenshots (Spanish only until EN counterparts are added) */}
        {isEs && (
          <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '10px' }}>
              Vistas originales del módulo Genética (Portal Web + App)
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '12px', alignItems: 'start' }}>
              <figure style={{ margin: 0, borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1', backgroundColor: '#0f172a' }}>
                <img
                  src="/images/products/eterna/eterna-portal-genetics_es.jpg"
                  alt="Portal Web ETERNA — Módulo Genética y Deporte"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </figure>
              <figure style={{ margin: 0, borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1', backgroundColor: '#0f172a', maxWidth: '240px', justifySelf: 'center', width: '100%' }}>
                <img
                  src="/images/products/eterna/eterna-mobile-genetics_es.jpg"
                  alt="App Móvil ETERNA — Indicadores de deporte"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </figure>
            </div>
          </div>
        )}
      </section>
      )}

      {/* 2. Works With Your Favorite Wearables (REAL official logos) */}
      {show('wearables') && (
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '1.15rem 1.25rem' }}>
        <div style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={16} color="#0d9488" />
            <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? 'Wearables Compatibles (8)' : 'Compatible Wearables (8)'}
            </h2>
          </div>
          <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
            {isEs
              ? 'Conserva tu reloj o anillo actual o elige uno propio ETERNA.'
              : 'Keep your current watch/ring or pair an ETERNA ring.'}
          </p>
        </div>

        {/* Visual Sync Flow Infographic */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '8px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px', marginBottom: '12px', fontSize: '0.74rem', fontWeight: 700, color: '#334155' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#0f766e' }}>
            <Smartphone size={14} />
            {isEs ? 'Tu reloj / anillo' : 'Your watch / ring'}
          </span>
          <ArrowRight size={13} color="#94a3b8" />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#0284c7' }}>
            <RefreshCw size={13} />
            {isEs ? 'Auto-sync diario' : 'Daily auto-sync'}
          </span>
          <ArrowRight size={13} color="#94a3b8" />
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#003666' }}>
            <Sparkles size={14} />
            {isEs ? 'App ETERNA (1 panel)' : 'ETERNA App (1 view)'}
          </span>
        </div>

        {/* Native rings highlight */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px', marginBottom: '14px' }}>
          {[
            {
              varId: 'mic',
              name: 'ETERNAi Ring',
              badge: isEs ? 'Voz + Micrófono' : 'Voice + Mic',
              badgeBg: '#e0f2fe',
              badgeColor: '#0369a1',
              sub: isEs
                ? 'Botón táctil y micrófono para notas de voz · Sueño, pulso y SpO2.'
                : 'Tactile button & mic for voice notes · Sleep, HR & SpO2.',
              cta: isEs ? 'Ver detalles y tallas' : 'View details & sizes',
            },
            {
              varId: 'health',
              name: 'ETERNA Health Ring',
              badge: isEs ? 'Slim 7 mm · En Stock' : 'Slim 7 mm · In Stock',
              badgeBg: '#dcfce7',
              badgeColor: '#15803d',
              sub: isEs
                ? 'Diseño ligero sin micrófono · Seguimiento continuo 24/7.'
                : 'Sleek lightweight ring, no mic · Continuous 24/7 tracking.',
              cta: isEs ? 'Ver detalles y tallas' : 'View details & sizes',
            },
          ].map((r) => (
            <button
              key={r.varId}
              type="button"
              onClick={() => pick('rings', r.varId)}
              style={{
                textAlign: 'left',
                backgroundColor: '#f0fdfa',
                border: '1px solid #99f6e4',
                borderRadius: '10px',
                padding: '12px 14px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f766e' }}>{r.name}</span>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: r.badgeColor, backgroundColor: r.badgeBg, borderRadius: '999px', padding: '2px 7px' }}>
                    {r.badge}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#115e59', marginTop: '4px', lineHeight: 1.4 }}>{r.sub}</div>
              </div>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.74rem', fontWeight: 700, color: '#003666' }}>
                <span>{r.cta}</span>
                <ArrowRight size={13} />
              </div>
            </button>
          ))}
        </div>

        {/* GCP-style filter chips */}
        <div
          role="tablist"
          aria-label={isEs ? 'Filtrar wearables por métrica' : 'Filter wearables by metric'}
          style={{
            display: 'flex',
            gap: '6px',
            overflowX: 'auto',
            paddingBottom: '8px',
            marginBottom: '6px',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {WEARABLE_FILTERS.map((f) => {
            const active = wearableFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setWearableFilter(f.id)}
                style={{
                  flexShrink: 0,
                  padding: '5px 11px',
                  borderRadius: '999px',
                  fontSize: '0.74rem',
                  fontWeight: active ? 700 : 500,
                  border: active ? '1px solid #003666' : '1px solid #dadce0',
                  backgroundColor: active ? '#e8f0fe' : '#ffffff',
                  color: active ? '#003666' : '#475569',
                  cursor: 'pointer',
                }}
              >
                {isEs ? f.es : f.en}
              </button>
            );
          })}
        </div>

        {/* 8 compatible platforms with REAL local logos */}
        <div className="eterna-wearables-grid">
          {filteredWearables.map((w) => (
            <div key={w.name} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                {w.logo ? (
                  <img
                    src={w.logo}
                    alt={w.name}
                    style={{ width: '30px', height: '30px', objectFit: 'contain', borderRadius: '6px', backgroundColor: '#ffffff', padding: '2px', border: '1px solid #e2e8f0', flexShrink: 0 }}
                  />
                ) : (
                  <DexcomBadge />
                )}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.80rem', fontWeight: 750, color: '#0f172a', lineHeight: 1.2 }}>{w.name}</div>
                  <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px', lineHeight: 1.25 }}>
                    {w.note || (isEs ? w.noteEs : w.noteEn)}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                {w.chips.map((c) => (
                  <span key={c} style={{ fontSize: '0.62rem', fontWeight: 700, color: '#475569', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '999px', padding: '1px 6px' }}>
                    {c}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* 3. Find Your Starting Point */}
      {show('goals') && (
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '1.15rem 1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Compass size={16} color="#0284c7" />
          <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? '¿Por dónde empiezo? (Elige tu objetivo)' : 'Find Your Starting Point'}
          </h2>
        </div>
        <div className="eterna-goals-grid">
          {goals.map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={() => pick(g.id, g.varId)}
              style={{ textAlign: 'left', backgroundColor: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 12px', minHeight: '48px', height: '100%', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '4px' }}
            >
              <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.3 }}>{g.label}</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0284c7' }}>→ {g.target}</span>
            </button>
          ))}
        </div>
      </section>
      )}

      {/* 4. 3 Real-Life Use Cases */}
      {show('usecases') && (
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
        {useCases.map((u) => (
          <div key={u.title} style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderTop: `3px solid ${u.color}`, borderRadius: '10px', padding: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '6px' }}>
              <u.icon size={15} color={u.color} />
              <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>{u.title}</strong>
            </div>
            <p style={{ margin: 0, fontSize: '0.80rem', color: '#475569', lineHeight: 1.45 }}>{u.body}</p>
          </div>
        ))}
      </section>
      )}

      {/* 5. What's Included Matrix (DataTable) */}
      {show('included') && (
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? '¿Qué incluye cada opción?' : "What's Included at a Glance"}
          </h2>
        </div>
        <DataTable data={includedRows} columns={includedCols} keyField="id" emptyMessage="No options." />
      </section>
      )}

      {/* 6. Real Institutional Seals & Backing */}
      {show('trust') && (
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ fontSize: '0.78rem', color: '#334155', lineHeight: 1.4 }}>
          <strong style={{ color: '#003666' }}>Startquake, S.L. (Gijón, Spain)</strong>
          <div>{isEs ? 'Respaldo institucional · Laboratorios europeos · GDPR (UE)' : 'Institutional backing · EU partner labs · GDPR anonymous flow'}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <img src="/images/products/eterna/enisa_logo.jpg" alt="ENISA" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
          <img src="/images/products/eterna/gijon_impulsa.jpg" alt="Gijón Impulsa" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
          <img src="/images/products/eterna/gijon_futuro.jpg" alt="Gijón Futuro" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
        </div>
      </section>
      )}
    </div>
  );
}
