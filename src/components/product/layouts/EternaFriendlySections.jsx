'use client';

import React from 'react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  Compass,
  FileText,
  HeartPulse,
  Mic,
  Minus,
  Monitor,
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
  const [appDeviceView, setAppDeviceView] = React.useState('all');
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
    ? '/images/products/eterna/img_hero_eterna2.webp'
    : '/images/products/eterna/img_hero_eterna2_en.png';

  const mobileScreenshots = [
    {
      src: isEs ? '/images/products/eterna/biometrica1.jpeg' : '/images/products/eterna/biometrica1_en.webp',
      title: isEs ? 'Pulso semanal (1S)' : 'Weekly Heart Rate (1W)',
      sub: isEs ? 'Rango óptimo y tendencia' : 'Optimal band & trend',
    },
    {
      src: isEs ? '/images/products/eterna/biometrica2.jpeg' : '/images/products/eterna/biometrica2_en.webp',
      title: isEs ? 'Evolución mensual (1M)' : 'Monthly Trends (1M)',
      sub: isEs ? 'Histórico mínimo / máximo' : 'Min / max baseline',
    },
    {
      src: isEs ? '/images/products/eterna/biometrica5.jpeg' : '/images/products/eterna/biometrica5_en.webp',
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
      {/* 1. Real Bilingual App & Dashboard Screenshots (Laptop Web + Mobile iOS/Android) */}
      {show('app') && (
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '12px', padding: '1.15rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <Sparkles size={16} color="#003666" />
              <h2 style={{ margin: 0, fontSize: '1.04rem', fontWeight: 800, color: '#003666' }}>
                {isEs ? 'Tu App Móvil y Panel Web (Laptop)' : 'Your Mobile App & Web Dashboard (Laptop)'}
              </h2>
              <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0d9488', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '2px 9px' }}>
                {isEs ? 'Español · Datos de ejemplo' : 'English · Sample Data'}
              </span>
            </div>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
              {isEs
                ? 'Cada usuario recibe acceso sincronizado en ordenador (web) y móvil (iOS / Android) con su cuenta.'
                : 'Every user gets synced access on both laptop (web browser) and mobile (iOS / Android) under one account.'}
            </p>
          </div>

          {/* Device View Segmented Switcher */}
          <div
            role="tablist"
            aria-label={isEs ? 'Filtrar vista por dispositivo' : 'Filter view by device'}
            style={{
              display: 'inline-flex',
              padding: '3px',
              borderRadius: '8px',
              backgroundColor: '#f1f5f9',
              border: '1px solid #e2e8f0',
              gap: '2px',
            }}
          >
            {[
              { id: 'all', en: 'All Views', es: 'Todo' },
              { id: 'laptop', en: 'Laptop Web', es: 'Web Laptop' },
              { id: 'mobile', en: 'Mobile App', es: 'App Móvil' },
            ].map((tab) => {
              const active = appDeviceView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setAppDeviceView(tab.id)}
                  style={{
                    border: 'none',
                    borderRadius: '6px',
                    padding: '5px 10px',
                    fontSize: '0.73rem',
                    fontWeight: active ? 750 : 600,
                    backgroundColor: active ? '#003666' : 'transparent',
                    color: active ? '#ffffff' : '#475569',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {isEs ? tab.es : tab.en}
                </button>
              );
            })}
          </div>
        </div>

        {/* LAPTOP / WEB DASHBOARD BLOCK */}
        {(appDeviceView === 'all' || appDeviceView === 'laptop') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', fontWeight: 800, color: '#003666', backgroundColor: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '999px', padding: '3px 9px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  <Monitor size={12} />
                  {isEs ? 'PANEL WEB · LAPTOP / DESKTOP' : 'WEB DASHBOARD · LAPTOP / DESKTOP'}
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                  {isEs ? 'Análisis profundo en pantalla grande' : 'Deep multiomic exploration on a full screen'}
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                {isEs ? 'Navegador web · sin instalar nada' : 'Web browser · nothing to install'}
              </span>
            </div>

            {/* Minimal Browser / Laptop Frame */}
            <div style={{ borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1', backgroundColor: '#0f172a', boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '7px 12px', backgroundColor: '#f1f5f9', borderBottom: '1px solid #cbd5e1' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#cbd5e1' }} />
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#cbd5e1' }} />
                  <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: '#cbd5e1' }} />
                </div>
                <div style={{ flex: 1, maxWidth: '300px', backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '5px', padding: '2px 8px', fontSize: '0.66rem', color: '#64748b', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace' }}>
                  app.eternadx.com
                </div>
              </div>
              <img
                src={dashboardScreenshot}
                alt={isEs ? 'Panel web ETERNA en portátil (Español)' : 'ETERNA Web Dashboard on laptop (English)'}
                style={{ width: '100%', height: 'auto', display: 'block' }}
              />
            </div>

            {/* 4 Key Web Dashboard Capabilities */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              {[
                { title: isEs ? '4 pilares multiómicos' : '4 multiomic pillars', desc: isEs ? 'Genética, Biometría, Bioquímica y Proteómica.' : 'Genetics, Biometrics, Biochemistry & Proteomics.' },
                { title: isEs ? 'Comparativa poblacional' : 'Population benchmarks', desc: isEs ? 'Mira cómo te sitúas frente a tu grupo de edad.' : 'Compare your baseline against demographic peers.' },
                { title: isEs ? 'Archivo de analíticas PDF' : 'Lab & PDF vault', desc: isEs ? 'Sube y ordena ADN, sangre y microbiota por fecha.' : 'Upload & organize DNA, blood & gut PDFs by date.' },
                { title: isEs ? 'Compartir en 1 clic' : '1-click specialist share', desc: isEs ? 'Envía tendencias cifradas a tu médico o coach.' : 'Share encrypted trends with your doctor or coach.' },
              ].map((item) => (
                <div key={item.title} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                  <strong style={{ display: 'block', fontSize: '0.76rem', color: '#003666' }}>{item.title}</strong>
                  <span style={{ fontSize: '0.70rem', color: '#64748b', lineHeight: 1.35 }}>{item.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MOBILE APP BLOCK (iOS & Android) */}
        {(appDeviceView === 'all' || appDeviceView === 'mobile') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.68rem', fontWeight: 800, color: '#0f766e', backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '999px', padding: '3px 9px', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                  <Smartphone size={12} />
                  {isEs ? 'APP MÓVIL · iOS & ANDROID' : 'MOBILE APP · iOS & ANDROID'}
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}>
                  {isEs ? 'Seguimiento diario desde tu bolsillo' : 'Daily wellness tracking in your pocket'}
                </span>
              </div>
              <span style={{ fontSize: '0.70rem', fontWeight: 700, color: '#475569' }}>
                Apple Health · Health Connect
              </span>
            </div>

            {/* 3 Real bilingual mobile app screenshots inside subtle phone bezels */}
            <div className="eterna-mobile-shots-grid">
              {mobileScreenshots.map((shot) => (
                <figure key={shot.src} style={{ margin: 0, backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ borderRadius: '14px', overflow: 'hidden', border: '2px solid #cbd5e1', backgroundColor: '#0f172a', maxWidth: '240px', width: '100%', margin: '0 auto', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.08)' }}>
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

            {/* 4 Key Mobile App Capabilities (from official User Manual Mobile App) */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              {[
                { title: isEs ? 'Readiness + Radar 5 áreas' : 'Readiness + 5-axis radar', desc: isEs ? 'Puntos de energía /100 en Actividad, Sueño, Circulación, Respiración y Anti-estrés.' : 'Daily Health Points /100 across Activity, Sleep, Circulation, Respiration & Anti-stress.' },
                { title: isEs ? 'Velocidad de envejecimiento' : 'Aging Speed gauge', desc: isEs ? 'Indicador Lento / Normal / Acelerado con tendencia semanal.' : 'Slow / Normal / Fast indicator with weekly evolution chart.' },
                { title: isEs ? 'Ratios avanzados y Sueño' : 'Pro Ratios & Sleep', desc: isEs ? 'TRIMP, VO2 máx, Eficiencia del sueño y Social Jetlag circadiano.' : 'TRIMP load, VO2 max, Sleep Efficiency & circadian Social Jetlag.' },
                { title: isEs ? 'Hábitos y Diario diario' : 'Daily Habits & Journal', desc: isEs ? 'Recomendaciones diarias accionables y registro rápido de descanso, comida y estrés.' : 'Actionable daily recommendations plus quick log for rest, nutrition & stress.' },
              ].map((item) => (
                <div key={item.title} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                  <strong style={{ display: 'block', fontSize: '0.76rem', color: '#003666' }}>{item.title}</strong>
                  <span style={{ fontSize: '0.70rem', color: '#64748b', lineHeight: 1.35 }}>{item.desc}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Included Ecosystem Capabilities (verified from eternadx.com / App Store / Google Play) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px' }}>
          {[
            { icon: Sparkles, color: '#7c3aed', title: isEs ? 'Asistente IA “Eternity”' : '“Eternity” AI Assistant', desc: isEs ? 'Resuelve dudas sobre tus métricas y admite notas de voz (ETERNAi Ring).' : 'Answers questions on your metrics & supports voice notes (ETERNAi Ring).' },
            { icon: BookOpen, color: '#0284c7', title: isEs ? 'Píldoras de expertos' : 'Expert knowledge pills', desc: isEs ? 'Vídeos breves y guías de sueño, nutrición, epigenética y suplementación.' : 'Short videos & guides on sleep, nutrition, epigenetics & supplementation.' },
            { icon: FileText, color: '#0f766e', title: isEs ? 'Histórico unificado' : 'Unified lab vault', desc: isEs ? 'Guarda PDFs y fotos de AgeScan, ADN y microbiota ordenados por fecha.' : 'Store AgeScan, DNA & microbiota PDFs organized by date and category.' },
            { icon: RefreshCw, color: '#003666', title: isEs ? 'Incluida en tu plan' : 'Included in your plan', desc: isEs ? 'iOS y Android · €59/año (€5.90/mes) con 8 wearables sincronizados.' : 'iOS & Android · €59/yr (€5.90/mo) with 8 synced wearable platforms.' },
          ].map((feat) => {
            const FeatIcon = feat.icon;
            return (
              <div key={feat.title} style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '10px 12px', display: 'flex', gap: '9px', alignItems: 'flex-start' }}>
                <FeatIcon size={16} color={feat.color} style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <strong style={{ display: 'block', fontSize: '0.78rem', color: '#003666', marginBottom: '2px' }}>{feat.title}</strong>
                  <span style={{ fontSize: '0.71rem', color: '#475569', lineHeight: 1.35 }}>{feat.desc}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Personalized Health Recommendations (from official Feature Guide PDF) */}
        <div style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '10px', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
            <strong style={{ fontSize: '0.84rem', color: '#003666' }}>
              {isEs ? 'Recomendaciones personalizadas (no mensajes genéricos)' : 'Personalized Health Recommendations (not generic tips)'}
            </strong>
            <span style={{ fontSize: '0.64rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#ffffff', border: '1px solid #bae6fd', borderRadius: '999px', padding: '2px 8px' }}>
              {isEs ? 'HISTORIAL 30 DÍAS' : '30-DAY HISTORY'}
            </span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px' }}>
            {[
              { title: isEs ? 'Basadas en tus datos' : 'Based on your data', desc: isEs ? 'Actividad, sueño, recuperación y biomarcadores reales.' : 'Generated from your activity, sleep, recovery & biomarkers.' },
              { title: isEs ? 'Historial de 30 días' : '30-day rolling history', desc: isEs ? 'Revisa día a día qué te recomendó la app.' : 'Go back day by day and compare what was advised.' },
              { title: isEs ? 'Marca como “Hecho”' : 'Mark as “done”', desc: isEs ? 'Seguimiento diario y progreso semanal acumulado.' : 'Track daily completion and weekly consistency streaks.' },
              { title: isEs ? 'Lenguaje simple' : 'Simple language', desc: isEs ? 'Acciones concretas sin jerga técnica.' : 'Concrete steps without clinical jargon.' },
            ].map((item) => (
              <div key={item.title} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 10px' }}>
                <strong style={{ display: 'block', fontSize: '0.75rem', color: '#003666' }}>{item.title}</strong>
                <span style={{ fontSize: '0.69rem', color: '#475569', lineHeight: 1.35 }}>{item.desc}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Visual "A Day With ETERNA®" Bilingual Storyboard */}
        <div style={{ paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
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
