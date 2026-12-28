'use client';

import React from 'react';
import {
  Activity,
  Award,
  Check,
  Compass,
  HeartPulse,
  Minus,
  Moon,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';

function WearableMark({ brand }) {
  const base = { width: 28, height: 28, viewBox: '0 0 28 28', fill: 'none', xmlns: 'http://www.w3.org/2000/svg' };
  switch (brand) {
    case 'apple':
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#fff1f2" />
          <path d="M14 20.5c-2.8-1.9-5.8-4.2-5.8-7.2a3.3 3.3 0 0 1 5.8-2.1 3.3 3.3 0 0 1 5.8 2.1c0 3-3 5.3-5.8 7.2Z" fill="#e11d48" />
        </svg>
      );
    case 'android':
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#ecfdf5" />
          <path d="M8.5 14a5.5 5.5 0 0 1 11 0v2.5h-11V14Z" fill="#10b981" />
          <circle cx="11.8" cy="12.2" r="0.9" fill="#ffffff" />
          <circle cx="16.2" cy="12.2" r="0.9" fill="#ffffff" />
        </svg>
      );
    case 'garmin':
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#eff6ff" />
          <path d="M14 7.5 21 19.5H7L14 7.5Z" fill="#007cc3" />
        </svg>
      );
    case 'oura':
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#f1f5f9" />
          <circle cx="14" cy="15" r="5.5" stroke="#0f172a" strokeWidth="2.4" />
          <rect x="11" y="6.8" width="6" height="1.8" rx="0.9" fill="#0f172a" />
        </svg>
      );
    case 'fitbit':
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#ecfeff" />
          <circle cx="10" cy="14" r="1.4" fill="#00b0b9" />
          <circle cx="14" cy="10.5" r="1.6" fill="#00b0b9" />
          <circle cx="14" cy="14" r="1.7" fill="#00b0b9" />
          <circle cx="14" cy="17.5" r="1.6" fill="#00b0b9" />
          <circle cx="18" cy="14" r="1.9" fill="#00b0b9" />
        </svg>
      );
    case 'polar':
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#fef2f2" />
          <circle cx="14" cy="14" r="6" stroke="#d32f2f" strokeWidth="2.3" />
          <circle cx="14" cy="14" r="2.2" fill="#d32f2f" />
        </svg>
      );
    case 'withings':
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#f5f3ff" />
          <path d="M8.5 14c1.2-3 2.5-3 3.7 0s2.5 3 3.7 0 2.5-3 3.6 0" stroke="#6366f1" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'dexcom':
    default:
      return (
        <svg {...base}>
          <rect width="28" height="28" rx="7" fill="#f0fdf4" />
          <circle cx="14" cy="14" r="5.8" stroke="#16a34a" strokeWidth="2.2" />
          <path d="M10.5 14.2h2.2l1.2-2.6 1.5 4.8 1-2.2h1.3" stroke="#16a34a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

/**
 * EternaFriendlySections
 * ─────────────────────────────────────────────────────────────────────────────
 * Consumer-friendly sections benchmarked against Oura, Function Health,
 * InsideTracker, and Tally Health:
 *   1. "Find Your Starting Point" 3-click goal selector
 *   2. "Works With Your Favorite Wearables" (2 native rings + 8 synced streams)
 *   3. "What You Actually See" illustrative sample preview cards
 *   4. 3 real-life use cases
 *   5. "What's Included" visual matrix (DataTable, Rule #3)
 *   6. Trust credentials strip (EU / GDPR / Startquake, S.L.)
 */
export default function EternaFriendlySections({ lang = 'en', onSelectModule = null }) {
  const isEs = lang === 'es';

  const pick = (modId, varId = null) => {
    if (typeof onSelectModule === 'function') {
      onSelectModule(modId, varId);
    }
  };

  const goals = [
    { id: 'rings', varId: 'health', label: isEs ? 'Dormir mejor y medir energía diaria' : 'Better sleep & daily energy', target: isEs ? 'Ver Anillos' : 'Smart Rings' },
    { id: 'dna', varId: 'gen-age', label: isEs ? 'Conocer mi base genética de por vida' : 'Know my lifetime DNA baseline', target: 'GEN age' },
    { id: 'agescan', varId: '48', label: isEs ? 'Ver mis biomarcadores de sangre hoy' : 'Check 48 blood biomarkers today', target: 'AgeScan 48' },
    { id: '360', varId: null, label: isEs ? 'Acompañamiento integral de 1 año' : 'Guided 1-year wellness plan', target: 'ETERNAi 360' },
    { id: 'b2b', varId: null, label: isEs ? 'Soy clínica, entrenador o profesional' : 'I am a clinic or wellness coach', target: 'B2B Platform' },
  ];

  const wearables = [
    { brand: 'apple', name: 'Apple Health', note: 'iOS · Activity & Sleep' },
    { brand: 'android', name: 'Health Connect', note: 'Android Sync' },
    { brand: 'garmin', name: 'Garmin Connect', note: 'HRV, Sleep & Training' },
    { brand: 'oura', name: 'Oura Ring', note: 'Readiness & Recovery' },
    { brand: 'fitbit', name: 'Fitbit', note: 'Steps, Pulse & Sleep' },
    { brand: 'polar', name: 'Polar', note: 'Workouts & HR Zones' },
    { brand: 'withings', name: 'Withings', note: 'Body Comp & Vitals' },
    { brand: 'dexcom', name: 'Dexcom CGM', note: isEs ? 'Glucosa · Beta abierta' : 'Glucose · Open Beta' },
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* 1. Find Your Starting Point (3-click goal chooser) */}
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '1.25rem 1.4rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Compass size={16} color="#0284c7" />
          <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? '¿Por dónde empiezo? (Elige tu objetivo)' : 'Find Your Starting Point'}
          </h2>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '8px' }}>
          {goals.map((g) => (
            <button
              key={g.label}
              type="button"
              onClick={() => pick(g.id, g.varId)}
              style={{
                textAlign: 'left',
                backgroundColor: '#f8fafc',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                padding: '10px 12px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>{g.label}</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0284c7' }}>→ {g.target}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Works With Your Favorite Wearables */}
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '1.25rem 1.4rem' }}>
        <div style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Smartphone size={16} color="#0d9488" />
            <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? 'Compatible con tus wearables favoritos' : 'Works With Your Favorite Wearables'}
            </h2>
          </div>
          <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: '#475569' }}>
            {isEs
              ? '¿Ya usas reloj o anillo? No hace falta cambiarlo: sincroniza tus datos en la app ETERNA junto a nuestros anillos propios.'
              : 'Already wear a watch or ring? Keep it — sync your data directly into the ETERNA app alongside our own smart rings.'}
          </p>
        </div>

        {/* Native rings highlight */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px', marginBottom: '12px' }}>
          {[
            { varId: 'mic', name: 'ETERNAi Ring', sub: isEs ? 'Propio · Botón y micrófono para notas de voz' : 'Native · Button & mic for voice notes' },
            { varId: 'health', name: 'ETERNA Health Ring', sub: isEs ? 'Propio · Ligero 7 mm sin micrófono (en stock)' : 'Native · Slim 7 mm, no mic (in stock)' },
          ].map((r) => (
            <button
              key={r.varId}
              type="button"
              onClick={() => pick('rings', r.varId)}
              style={{
                textAlign: 'left',
                backgroundColor: '#f0fdfa',
                border: '1px solid #99f6e4',
                borderRadius: '8px',
                padding: '10px 12px',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#0f766e' }}>{r.name}</div>
              <div style={{ fontSize: '0.74rem', color: '#115e59', marginTop: '2px' }}>{r.sub}</div>
            </button>
          ))}
        </div>

        {/* 8 compatible platforms */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
          {wearables.map((w) => (
            <div
              key={w.brand}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '9px 10px',
                display: 'flex',
                alignItems: 'center',
                gap: '9px',
              }}
            >
              <WearableMark brand={w.brand} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.80rem', fontWeight: 750, color: '#0f172a', lineHeight: 1.2 }}>{w.name}</div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px', lineHeight: 1.25 }}>{w.note}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. What You Actually See (Illustrative Sample Preview) */}
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', padding: '1.25rem 1.4rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} color="#7c3aed" />
            <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? 'Qué verás en la práctica' : 'What You Actually See'}
            </h2>
          </div>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', backgroundColor: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '999px', padding: '2px 8px' }}>
            {isEs ? 'Ejemplo ilustrativo · Solo bienestar' : 'Sample Preview · Illustrative Data'}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px' }}>
            <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Ritmo de Edad Biológica' : 'Biological Age Pace'}
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f766e', marginTop: '4px' }}>-2.1 yrs</div>
            <div style={{ height: '7px', backgroundColor: '#e2e8f0', borderRadius: '99px', marginTop: '8px', overflow: 'hidden' }}>
              <div style={{ width: '74%', height: '100%', backgroundColor: '#0d9488' }} />
            </div>
            <div style={{ fontSize: '0.72rem', color: '#475569', marginTop: '6px' }}>
              {isEs ? 'Tendencia frente a edad cronológica' : 'Trend vs. chronological baseline'}
            </div>
          </div>

          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Bandas de Biomarcadores' : 'Biomarker Bands'}
            </div>
            {[
              { name: 'ApoB', val: '74 mg/dL', color: '#16a34a' },
              { name: 'HbA1c', val: '5.1%', color: '#16a34a' },
              { name: '25-OH Vit D', val: '29 ng/mL', color: '#d97706' },
            ].map((b) => (
              <div key={b.name} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                <span style={{ fontWeight: 700, color: '#0f172a' }}>{b.name}</span>
                <span style={{ fontWeight: 700, color: b.color }}>{b.val}</span>
              </div>
            ))}
          </div>

          <div style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div style={{ fontSize: '0.70rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>
              {isEs ? 'Resumen de Sueño & Pulso' : 'Sleep & Recovery Snapshot'}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
              <span style={{ color: '#334155' }}>{isEs ? 'Sueño profundo + REM' : 'Deep + REM sleep'}</span>
              <strong style={{ color: '#003666' }}>3h 18m</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
              <span style={{ color: '#334155' }}>{isEs ? 'Pulso en reposo' : 'Resting HR'}</span>
              <strong style={{ color: '#0d9488' }}>56 bpm</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
              <span style={{ color: '#334155' }}>{isEs ? 'Sincronización' : 'Sync status'}</span>
              <strong style={{ color: '#16a34a' }}>{isEs ? 'Diaria 24/7' : 'Daily 24/7'}</strong>
            </div>
          </div>
        </div>
      </section>

      {/* 4. 3 Real-Life Use Cases */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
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

      {/* 5. What's Included Matrix (DataTable) */}
      <section style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '10px', overflow: 'hidden' }}>
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? '¿Qué incluye cada opción?' : "What's Included at a Glance"}
          </h2>
        </div>
        <DataTable data={includedRows} columns={includedCols} keyField="id" emptyMessage="No options." />
      </section>

      {/* 6. Trust Strip */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
        {[
          { icon: Award, label: 'Startquake, S.L. (Spain)', sub: 'ENISA Certified Startup · Gijón' },
          { icon: ShieldCheck, label: 'EU Partner Labs', sub: 'Eurofins / IBIAN · Unilabs · Lab Marín' },
          { icon: Activity, label: 'GDPR Anonymous Flow', sub: isEs ? 'Datos seudonimizados · 18+ bienestar' : 'Pseudonymized ID · 18+ wellness' },
        ].map((t) => (
          <div key={t.label} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: '9px' }}>
            <t.icon size={16} color="#003666" style={{ flexShrink: 0 }} />
            <div>
              <div style={{ fontSize: '0.80rem', fontWeight: 750, color: '#0f172a' }}>{t.label}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748b' }}>{t.sub}</div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
