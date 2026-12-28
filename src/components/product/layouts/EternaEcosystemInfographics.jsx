'use client';

import React from 'react';
import {
  Activity,
  ArrowDown,
  Brain,
  Building2,
  Calendar,
  Dna,
  Droplets,
  Microscope,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';

/**
 * EternaEcosystemInfographics
 * ─────────────────────────────────────────────────────────────────────────────
 * Atlas-style interactive SVG/CSS infographics for the unified `/eterna` Hub:
 *   1. Interactive 4-Layer Architecture Map (click any node to switch tab)
 *   2. "Which Test Do I Need?" Quick Comparison Matrix (DataTable, Rule #3)
 *   3. 12-Month Longevity Journey Timeline (ETERNAi 360)
 */
export default function EternaEcosystemInfographics({
  lang = 'en',
  activeModuleId = 'dna',
  onSelectModule = null,
  section = 'all', // 'all' | 'map' | 'compare' | 'timeline'
}) {
  const isEs = lang === 'es';
  const showMap = section === 'all' || section === 'map';
  const showCompare = section === 'all' || section === 'compare';
  const showTimeline = section === 'all' || section === 'timeline';

  const pick = (modId, varId = null) => {
    if (typeof onSelectModule === 'function') {
      onSelectModule(modId, varId);
    }
  };

  const layers = [
    {
      num: '01',
      title: isEs ? 'BASE FIJA · 1 VEZ EN LA VIDA' : 'FIXED BASELINE · ONCE IN A LIFETIME',
      accent: '#7c3aed',
      bg: '#f5f3ff',
      border: '#ddd6fe',
      nodes: [
        { id: 'dna', varId: 'gen-age', icon: Dna, label: 'GEN age (DNA)', sub: isEs ? 'Saliva · ~700k variantes · .TXT' : 'Saliva · ~700k variants · .TXT' },
        { id: 'dna', varId: 'exome', icon: Microscope, label: isEs ? 'Exoma Completo (B2B)' : 'Whole Exome (B2B)', sub: isEs ? 'Regiones codificantes' : 'Coding DNA regions' },
      ],
    },
    {
      num: '02',
      title: isEs ? 'FOTOS DINÁMICAS · CADA 6–12 MESES' : 'DYNAMIC SNAPSHOTS · EVERY 6–12 MONTHS',
      accent: '#0284c7',
      bg: '#f0f9ff',
      border: '#bae6fd',
      nodes: [
        { id: 'proage', icon: Activity, label: 'ProAge™ (Bio Age)', sub: isEs ? '5 sistemas proteómicos' : '5 proteomic organ clocks' },
        { id: 'agescan', varId: '48', icon: Droplets, label: 'AgeScan (35 / 48)', sub: isEs ? 'Sangre · Unilabs / Lab Marín' : 'Blood · Unilabs / Lab Marín' },
        { id: 'microbiota', icon: Sparkles, label: isEs ? 'Microbiota Intestinal' : 'Gut Microbiota', sub: isEs ? 'Heces · especie a especie' : 'Stool · species-level' },
      ],
    },
    {
      num: '03',
      title: isEs ? 'TELEMETRÍA DIARIA · 24/7' : 'DAILY TELEMETRY · 24/7',
      accent: '#0d9488',
      bg: '#f0fdfa',
      border: '#99f6e4',
      nodes: [
        { id: 'rings', varId: 'mic', icon: Smartphone, label: isEs ? 'Anillo ETERNAi (c/mic)' : 'ETERNAi Ring (Mic)', sub: isEs ? 'Voz + sueño + pulso + SpO2' : 'Voice + sleep + HR + SpO2' },
        { id: 'rings', varId: 'health', icon: Smartphone, label: isEs ? 'Anillo Salud (s/mic)' : 'Health Ring (No Mic)', sub: isEs ? 'Ligero 7 mm · en stock' : 'Slim 7 mm · in stock' },
        { id: 'b2b', icon: Activity, label: isEs ? '8 Wearables Compatibles' : '8 Wearable Streams', sub: 'Garmin · Oura · Fitbit · Apple · Dexcom' },
      ],
    },
    {
      num: '04',
      title: isEs ? 'INTELIGENCIA Y SEGUIMIENTO' : 'INTELLIGENCE & CARE LAYER',
      accent: '#003666',
      bg: '#eff6ff',
      border: '#bfdbfe',
      nodes: [
        { id: '360', icon: Brain, label: 'ETERNA App + Eternity AI', sub: isEs ? 'Notas de voz, alertas y hábitos' : 'Voice notes, trends & guidance' },
        { id: 'b2b', icon: Building2, label: isEs ? 'Panel B2B Marca Blanca' : 'White-Label B2B Dashboard', sub: isEs ? 'Beta gratis hasta 31 ene 2027' : 'Beta free until 31 Jan 2027' },
      ],
    },
  ];

  const comparisonRows = [
    {
      id: 'dna',
      modality: 'GEN age (DNA)',
      question: isEs ? '¿Con qué predisposición nací?' : 'What am I born with?',
      sample: isEs ? 'Saliva (casa)' : 'Saliva (at home)',
      cadence: isEs ? '1 vez en la vida' : 'Once in a lifetime',
      turnaround: isEs ? 'Máx. 3 meses' : 'Up to 3 months',
      color: '#7c3aed',
    },
    {
      id: 'proage',
      modality: 'ProAge™ (Bio Age)',
      question: isEs ? '¿A qué ritmo envejezco?' : 'How fast am I aging?',
      sample: isEs ? 'Sangre (clínica)' : 'Blood (partner lab)',
      cadence: isEs ? 'Cada 6–12 meses' : 'Every 6–12 months',
      turnaround: isEs ? 'Según laboratorio' : 'Per lab release',
      color: '#0284c7',
    },
    {
      id: 'agescan',
      modality: 'AgeScan (35 / 48)',
      question: isEs ? '¿Cómo están mis analíticas hoy?' : 'How are my labs today?',
      sample: isEs ? 'Sangre (BCN / VLC)' : 'Blood (BCN / VLC)',
      cadence: isEs ? 'Cada 3–6 meses' : 'Every 3–6 months',
      turnaround: isEs ? 'Al emitirse el informe' : 'Upon lab release',
      color: '#0284c7',
    },
    {
      id: 'microbiota',
      modality: isEs ? 'Microbiota' : 'Gut Microbiota',
      question: isEs ? '¿Qué bacterias dominan mi intestino?' : 'Which bacteria dominate my gut?',
      sample: isEs ? 'Heces (código anónimo)' : 'Stool (anon. code)',
      cadence: isEs ? 'Anual' : 'Yearly',
      turnaround: isEs ? '6–8 semanas' : '6–8 weeks',
      color: '#0d9488',
    },
    {
      id: 'rings',
      modality: isEs ? 'Anillos Inteligentes' : 'Smart Rings',
      question: isEs ? '¿Cómo duermo, recupero y entreno?' : 'How do I sleep & recover?',
      sample: isEs ? 'Anillo (24/7)' : 'Smart ring (24/7)',
      cadence: isEs ? 'Continuo diario' : 'Continuous daily',
      turnaround: isEs ? 'Tiempo real' : 'Real time',
      color: '#003666',
    },
  ];

  const comparisonColumns = [
    {
      key: 'modality',
      header: isEs ? 'Modalidad' : 'Modality',
      label: isEs ? 'Modalidad' : 'Modality',
      width: '22%',
      render: (val, row) => (
        <button
          type="button"
          onClick={() => pick(row.id, row.id === 'agescan' ? '48' : null)}
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            color: row.color,
            fontWeight: 800,
            fontSize: '0.84rem',
            cursor: 'pointer',
            textAlign: 'left',
            textDecoration: 'underline',
            textUnderlineOffset: '2px',
          }}
        >
          {val}
        </button>
      ),
    },
    {
      key: 'question',
      header: isEs ? 'Qué pregunta responde' : 'Core Question Answered',
      label: isEs ? 'Qué pregunta responde' : 'Core Question Answered',
      width: '30%',
      render: (val) => <span style={{ color: '#0f172a', fontWeight: 600, fontSize: '0.82rem' }}>{val}</span>,
    },
    {
      key: 'sample',
      header: isEs ? 'Muestra' : 'Sample',
      label: isEs ? 'Muestra' : 'Sample',
      width: '18%',
      render: (val) => <span style={{ color: '#475569', fontSize: '0.80rem' }}>{val}</span>,
    },
    {
      key: 'cadence',
      header: isEs ? 'Frecuencia' : 'Frequency',
      label: isEs ? 'Frecuencia' : 'Frequency',
      width: '16%',
      render: (val) => <span style={{ color: '#334155', fontWeight: 650, fontSize: '0.80rem' }}>{val}</span>,
    },
    {
      key: 'turnaround',
      header: isEs ? 'Plazo' : 'Turnaround',
      label: isEs ? 'Plazo' : 'Turnaround',
      width: '14%',
      render: (val) => <span style={{ color: '#475569', fontSize: '0.78rem' }}>{val}</span>,
    },
  ];

  const timeline = [
    { month: isEs ? 'Mes 0' : 'Month 0', title: isEs ? 'Baseline Completo' : 'Full Baseline', detail: isEs ? 'ADN + AgeScan Adv #1 + Microbiota #1 + Anillo' : 'DNA + AgeScan Adv #1 + Microbiota #1 + Ring', color: '#7c3aed' },
    { month: isEs ? 'Mes 3' : 'Month 3', title: isEs ? 'Revisión #1' : 'Review #1', detail: isEs ? 'Sueño, pulso, recuperación y hábitos' : 'Sleep, HR, recovery & habit adjustments', color: '#0d9488' },
    { month: isEs ? 'Mes 6' : 'Month 6', title: isEs ? 'AgeScan Adv #2' : 'AgeScan Adv #2', detail: isEs ? '48 biomarcadores + comparativa evolución + Rev. #2' : '48-marker blood delta + Review #2', color: '#0284c7' },
    { month: isEs ? 'Mes 9' : 'Month 9', title: isEs ? 'Revisión #3' : 'Review #3', detail: isEs ? 'Optimización de rutina y tendencias 24/7' : 'Protocol refinement & 24/7 trends', color: '#0d9488' },
    { month: isEs ? 'Mes 12' : 'Month 12', title: isEs ? 'Microbiota #2' : 'Microbiota #2', detail: isEs ? 'Balance anual especie a especie + Rev. #4' : 'Year-end species delta + Review #4', color: '#003666' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
      {/* 1. Interactive 4-Layer Architecture Map */}
      {showMap && (
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '10px',
          padding: '1.25rem 1.4rem',
        }}
      >
        <div style={{ marginBottom: '12px' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#003666' }}>
            {isEs
              ? '1. Mapa Visual del Ecosistema (4 Capas)'
              : '1. How the ETERNA® Ecosystem Connects (4 Layers)'}
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: '0.80rem', color: '#64748b' }}>
            {isEs
              ? 'Haz clic en cualquier bloque para abrir su detalle y especificaciones arriba.'
              : 'Click any block below to jump straight to that module and its specifications above.'}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {layers.map((layer, idx) => (
            <React.Fragment key={layer.num}>
              <div
                style={{
                  backgroundColor: layer.bg,
                  border: `1px solid ${layer.border}`,
                  borderLeft: `4px solid ${layer.accent}`,
                  borderRadius: '8px',
                  padding: '10px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.68rem', fontWeight: 800, color: layer.accent, letterSpacing: '0.04em' }}>
                  <span>{layer.num}</span>
                  <span>·</span>
                  <span>{layer.title}</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '8px' }}>
                  {layer.nodes.map((node) => {
                    const isActive = activeModuleId === node.id;
                    return (
                      <button
                        key={`${layer.num}-${node.label}`}
                        type="button"
                        onClick={() => pick(node.id, node.varId || null)}
                        style={{
                          textAlign: 'left',
                          backgroundColor: '#ffffff',
                          border: isActive ? `1.5px solid ${layer.accent}` : '1px solid #e2e8f0',
                          borderRadius: '7px',
                          padding: '9px 11px',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '8px',
                          boxShadow: isActive ? '0 2px 6px rgba(0,54,102,0.10)' : '0 1px 2px rgba(15,23,42,0.03)',
                        }}
                      >
                        <node.icon size={15} color={layer.accent} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 750, color: '#0f172a', lineHeight: 1.25 }}>{node.label}</div>
                          <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px', lineHeight: 1.3 }}>{node.sub}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
              {idx < layers.length - 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', color: '#94a3b8' }}>
                  <ArrowDown size={15} />
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </section>
      )}

      {/* 2. Quick Comparison Matrix (Atlas DataTable) */}
      {showCompare && (
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '10px',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
          <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
            {isEs ? '2. ¿Qué prueba necesito? (Comparador rápido)' : '2. Which Modality Do I Need? (At a Glance)'}
          </h2>
        </div>
        <DataTable
          data={comparisonRows}
          columns={comparisonColumns}
          keyField="id"
          emptyMessage="No modalities available."
        />
      </section>
      )}

      {/* 3. 12-Month Longevity Journey Timeline */}
      {showTimeline && (
      <section
        style={{
          backgroundColor: '#ffffff',
          border: '1px solid #dadce0',
          borderRadius: '10px',
          padding: '1.25rem 1.4rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Calendar size={16} color="#003666" />
            <h2 style={{ margin: 0, fontSize: '1.00rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? '3. Hoja de Ruta Anual — ETERNAi 360 (12 Meses)' : '3. 1-Year Longevity Journey — ETERNAi 360'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => pick('360')}
            className="gcp-btn-secondary"
            style={{ minHeight: '34px', padding: '0 10px', fontSize: '0.76rem', fontWeight: 700 }}
          >
            {isEs ? 'Ver Programa 360 →' : 'View 360 Program →'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '10px' }}>
          {timeline.map((step) => (
            <div
              key={step.month}
              style={{
                backgroundColor: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderTop: `3px solid ${step.color}`,
                borderRadius: '8px',
                padding: '10px 12px',
              }}
            >
              <div style={{ fontSize: '0.70rem', fontWeight: 800, color: step.color, textTransform: 'uppercase' }}>
                {step.month}
              </div>
              <div style={{ fontSize: '0.88rem', fontWeight: 750, color: '#0f172a', marginTop: '3px' }}>
                {step.title}
              </div>
              <div style={{ fontSize: '0.76rem', color: '#475569', marginTop: '4px', lineHeight: 1.4 }}>
                {step.detail}
              </div>
            </div>
          ))}
        </div>
      </section>
      )}
    </div>
  );
}
