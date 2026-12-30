'use client';

import React from 'react';
import { Activity, ArrowRight, Dna, Sparkles } from 'lucide-react';
import DataTable from '@/components/ui/DataTable';

/**
 * EternaProGenVsProAgeCard
 * ─────────────────────────────────────────────────────────────────────────────
 * Clear, non-technical comparison between GEN age / ProGen (static DNA
 * blueprint) and ProAge™ (dynamic proteomic biological age), using Atlas's
 * unified DataTable (Rule #3).
 */
export default function EternaProGenVsProAgeCard({
  lang = 'en',
  currentTest = null, // 'progen' | 'proage' | null
  onSelectModule = null,
}) {
  const isEs = lang === 'es';

  const rows = [
    {
      id: 'what',
      question: isEs ? '¿Qué analiza?' : 'What it analyzes',
      progen: isEs ? 'Genes (~700.000 variantes · 200+ rasgos)' : 'Genes (~700,000 variants · 200+ traits)',
      proage: isEs ? 'Proteínas en sangre (>1.000 · reloj GrimAge)' : 'Blood proteins (>1,000 · GrimAge clock)',
    },
    {
      id: 'tells',
      question: isEs ? '¿Qué te dice?' : 'What it tells you',
      progen: isEs ? 'Tu predisposición de por vida (nutrición, deporte, prevención y fármacos)' : 'Lifetime predisposition (nutrition, sport, prevention & drugs)',
      proage: isEs ? 'Tu edad biológica actual, velocidad de envejecimiento y percentil' : 'Current biological age, aging pace & cohort percentile',
    },
    {
      id: 'changes',
      question: isEs ? '¿Cambia con el tiempo?' : 'Changes over time?',
      progen: isEs ? 'No — se hace 1 sola vez en la vida' : 'No — done once in a lifetime',
      proage: isEs ? 'Sí — refleja tus hábitos reales' : 'Yes — reflects your real habits',
    },
    {
      id: 'sample',
      question: isEs ? 'Muestra y frecuencia' : 'Sample & cadence',
      progen: isEs ? 'Saliva en casa (o raw data .TXT/.CSV)' : 'Home saliva kit (or .TXT/.CSV raw data)',
      proage: isEs ? 'Sangre en clínica · repetir 6–12 meses' : 'Clinic blood draw · retest every 6–12 mo',
    },
    {
      id: 'price',
      question: isEs ? 'Precio base ref.' : 'Base ref. price',
      progen: isEs ? '€199 (AED 1,300 · ~$216)' : '€199 (AED 1,300 · ~$216)',
      proage: isEs ? '€1,500 (precio base EUR)' : '€1,500 (EUR base rate)',
    },
  ];

  const columns = [
    {
      key: 'question',
      header: isEs ? 'Pregunta' : 'Question',
      label: isEs ? 'Pregunta' : 'Question',
      width: '24%',
      render: (val) => <strong style={{ color: '#0f172a', fontSize: '0.78rem' }}>{val}</strong>,
    },
    {
      key: 'progen',
      header: 'GEN age / ProGen (DNA)',
      label: 'GEN age / ProGen (DNA)',
      width: '38%',
      render: (val) => <span style={{ color: '#1e293b', fontSize: '0.76rem', lineHeight: 1.4 }}>{val}</span>,
    },
    {
      key: 'proage',
      header: isEs ? 'ProAge™ (Edad Biológica)' : 'ProAge™ (Biological Age)',
      label: isEs ? 'ProAge™ (Edad Biológica)' : 'ProAge™ (Biological Age)',
      width: '38%',
      render: (val) => <span style={{ color: '#0f766e', fontSize: '0.76rem', fontWeight: 600, lineHeight: 1.4 }}>{val}</span>,
    },
  ];

  const choices = [
    {
      id: 'progen',
      icon: Dna,
      color: '#0284c7',
      bg: currentTest === 'progen' ? '#f0f9ff' : '#f8fafc',
      border: currentTest === 'progen' ? '#0284c7' : '#e2e8f0',
      title: isEs ? 'Solo GEN age / ProGen' : 'GEN age / ProGen only',
      desc: isEs
        ? 'Quiero conocer mi base genética una vez en la vida (o ya tengo mi raw data) y saber qué me sienta mejor.'
        : 'I want my lifetime DNA blueprint once (or I already have raw data) to guide diet, coffee, sport & prevention.',
      cta: isEs ? 'Ver ProGen' : 'View ProGen',
      target: 'dna',
    },
    {
      id: 'proage',
      icon: Activity,
      color: '#0f766e',
      bg: currentTest === 'proage' ? '#f0fdfa' : '#f8fafc',
      border: currentTest === 'proage' ? '#0d9488' : '#e2e8f0',
      title: isEs ? 'Solo ProAge™' : 'ProAge™ only',
      desc: isEs
        ? 'Quiero saber si mi cuerpo envejece más rápido o más lento que el calendario y comprobar si mis hábitos funcionan.'
        : 'I want to see if I am aging slower or faster than the calendar — and verify if my habits really work.',
      cta: isEs ? 'Ver ProAge™' : 'View ProAge™',
      target: 'proage',
    },
    {
      id: 'both',
      icon: Sparkles,
      color: '#003666',
      bg: '#eff6ff',
      border: '#93c5fd',
      title: isEs ? 'Los dos juntos (Recomendado)' : 'Both together (Recommended)',
      desc: isEs
        ? 'Tu ADN te dice dónde cuidarte y ProAge™ mide cada 6–12 meses si lo estás consiguiendo.'
        : 'DNA shows where to protect your body; ProAge™ proves every 6–12 months that your plan is working.',
      cta: isEs ? 'Configurar juntos' : 'Configure both',
      target: 'pricing',
    },
  ];

  return (
    <section
      aria-label={isEs ? 'Diferencia entre ProGen y ProAge' : 'Difference between ProGen and ProAge'}
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '12px',
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0369a1', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
          {isEs ? 'DIFERENCIA EN 10 SEGUNDOS · PROGEN VS PROAGE™' : '10-SECOND DIFFERENCE · PROGEN VS PROAGE™'}
        </span>
        <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#003666' }}>
          {isEs ? '¿En qué se diferencian estos dos tests?' : 'How are these two tests different?'}
        </h3>
        <div style={{ backgroundColor: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: '8px', padding: '9px 12px', fontSize: '0.78rem', color: '#0c4a6e', lineHeight: 1.45 }}>
          {isEs ? (
            <>
              <strong>GEN age / ProGen (ADN)</strong> es el <strong>plano de fabricación</strong> con el que naciste <em>(no cambia nunca)</em>.{' '}
              <strong>ProAge™ (Proteómica)</strong> es la <strong>foto de cómo está tu motor hoy</strong> <em>(sí cambia con tus hábitos)</em>.
            </>
          ) : (
            <>
              <strong>GEN age / ProGen (DNA)</strong> is the <strong>factory blueprint</strong> you were born with <em>(never changes)</em>.{' '}
              <strong>ProAge™ (Proteomics)</strong> is a <strong>live snapshot of how your engine runs today</strong> <em>(changes with your habits)</em>.
            </>
          )}
        </div>
      </div>

      <DataTable
        data={rows}
        columns={columns}
        pageSize={10}
        searchable={false}
        showPagination={false}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '9px' }}>
        {choices.map((c) => {
          const Icon = c.icon;
          const isCurrent = c.id === currentTest;
          return (
            <div
              key={c.id}
              style={{
                backgroundColor: c.bg,
                border: `1.5px solid ${c.border}`,
                borderRadius: '10px',
                padding: '11px 12px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div>
                <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem', color: c.color, marginBottom: '3px' }}>
                  <Icon size={14} />
                  {c.title}
                </strong>
                <p style={{ margin: 0, fontSize: '0.72rem', color: '#334155', lineHeight: 1.4 }}>{c.desc}</p>
              </div>
              {onSelectModule && !isCurrent && (
                <button
                  type="button"
                  onClick={() => onSelectModule(c.target)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#003666',
                    fontSize: '0.73rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    padding: 0,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    width: 'fit-content',
                    textDecoration: 'underline',
                  }}
                >
                  <span>{c.cta}</span>
                  <ArrowRight size={12} />
                </button>
              )}
              {isCurrent && (
                <span style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0f766e' }}>
                  {isEs ? '✓ Estás viendo este test' : '✓ Currently viewing'}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
