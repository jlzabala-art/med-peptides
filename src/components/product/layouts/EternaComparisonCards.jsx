'use client';

import React from 'react';
import {
  Activity,
  CheckCircle2,
  Droplets,
  Mic,
  ShieldCheck,
  Sparkles,
  Watch,
} from 'lucide-react';

/**
 * EternaComparisonCards
 * ─────────────────────────────────────────────────────────────────────────────
 * Compact visual comparison blocks elevating AgeScan 35/48, Smart Rings, and
 * Gut Microbiota to the same visual clarity as ProGen and ProAge showcases.
 */
export default function EternaComparisonCards({
  moduleId,
  lang = 'en',
  activeVariantId = null,
  onSelectVariant = null,
}) {
  const isEs = lang === 'es';

  if (moduleId === 'agescan') {
    const isAdv = String(activeVariantId || '') === '48';
    const cardTag = typeof onSelectVariant === 'function' ? 'button' : 'div';
    const BasicEl = cardTag;
    const AdvEl = cardTag;
    return (
      <section
        aria-label={isEs ? 'Comparativa AgeScan Basic vs Advanced' : 'AgeScan Basic vs Advanced comparison'}
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '10px',
        }}
      >
        <BasicEl
          {...(onSelectVariant ? { type: 'button', onClick: () => onSelectVariant('35') } : {})}
          style={{
            textAlign: 'left',
            backgroundColor: !isAdv ? '#f0f9ff' : '#ffffff',
            border: !isAdv ? '1.5px solid #0284c7' : '1px solid #cbd5e1',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            cursor: onSelectVariant ? 'pointer' : 'default',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '0.88rem', color: '#003666', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Droplets size={14} color="#0284c7" />
              AgeScan Basic (35)
            </strong>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#003666' }}>€54 · ~$59 · AED 360</span>
          </div>
          <div style={{ height: '7px', borderRadius: '999px', backgroundColor: '#e2e8f0', overflow: 'hidden' }}>
            <div style={{ width: '73%', height: '100%', backgroundColor: '#0284c7', borderRadius: '999px' }} />
          </div>
          <span style={{ fontSize: '0.72rem', color: '#475569', lineHeight: 1.4 }}>
            {isEs
              ? 'Chequeo esencial: hematología, hígado, riñón, hierro, glucosa y lípidos básicos.'
              : 'Essential baseline: hematology, liver, kidney, iron, glucose & core lipids.'}
          </span>
        </BasicEl>

        <AdvEl
          {...(onSelectVariant ? { type: 'button', onClick: () => onSelectVariant('48') } : {})}
          style={{
            textAlign: 'left',
            backgroundColor: isAdv ? '#f0fdfa' : '#ffffff',
            border: isAdv ? '1.5px solid #0d9488' : '1px solid #cbd5e1',
            borderRadius: '10px',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            cursor: onSelectVariant ? 'pointer' : 'default',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '0.88rem', color: '#003666', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Sparkles size={14} color="#0d9488" />
              AgeScan Advanced (48)
            </strong>
            <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#003666' }}>€217 · ~$236 · AED 1,450</span>
          </div>
          <div style={{ height: '7px', borderRadius: '999px', backgroundColor: '#ccfbf1', overflow: 'hidden' }}>
            <div style={{ width: '100%', height: '100%', backgroundColor: '#0d9488', borderRadius: '999px' }} />
          </div>
          <span style={{ fontSize: '0.72rem', color: '#0f172a', lineHeight: 1.4 }}>
            {isEs
              ? 'Los 35 base + 13 marcadores clave de longevidad: ApoB, Lp(a), hormonas y HbA1c.'
              : 'All 35 core + 13 key longevity markers: ApoB, Lp(a), hormones & HbA1c.'}
          </span>
        </AdvEl>
      </section>
    );
  }

  if (moduleId === 'rings') {
    return (
      <section
        aria-label={isEs ? 'Comparativa Anillos ETERNA' : 'ETERNA Smart Rings comparison'}
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '14px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '10px',
        }}
      >
        <div style={{ backgroundColor: '#f0f9ff', border: '1.5px solid #0284c7', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <strong style={{ fontSize: '0.88rem', color: '#003666', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Mic size={14} color="#0284c7" />
              ETERNAi Ring
            </strong>
            <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#0369a1', backgroundColor: '#ffffff', border: '1px solid #bae6fd', borderRadius: '999px', padding: '2px 7px' }}>
              {isEs ? 'Voz + IA' : 'Voice + AI'}
            </span>
          </div>
          <span style={{ fontSize: '0.73rem', color: '#334155', lineHeight: 1.4 }}>
            {isEs
              ? 'Botón táctil y micrófono integrado para dictar notas de voz directas a la app y a Eternity AI. Sueño, HRV y SpO2 24/7.'
              : 'On-board button & mic to dictate voice notes straight into the app and Eternity AI. 24/7 sleep, HRV & SpO2.'}
          </span>
        </div>

        <div style={{ backgroundColor: '#ffffff', border: '1px solid #cbd5e1', borderRadius: '10px', padding: '12px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
            <strong style={{ fontSize: '0.88rem', color: '#003666', display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <Watch size={14} color="#0f766e" />
              ETERNA Health Ring
            </strong>
            <span style={{ fontSize: '0.62rem', fontWeight: 800, color: '#15803d', backgroundColor: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '999px', padding: '2px 7px' }}>
              {isEs ? 'En stock · 7 mm' : 'In Stock · 7 mm'}
            </span>
          </div>
          <span style={{ fontSize: '0.73rem', color: '#334155', lineHeight: 1.4 }}>
            {isEs
              ? 'Diseño ultrafino de 7 mm sin micrófono. Seguimiento silencioso de sueño, pulso, recuperación y energía.'
              : 'Slim 7 mm design without microphone. Silent 24/7 tracking for sleep, heart rate, recovery & readiness.'}
          </span>
        </div>
      </section>
    );
  }

  if (moduleId === 'microbiota') {
    const pillars = isEs
      ? [
          { title: 'Diversidad', desc: 'Riqueza de especies intestinales clave.' },
          { title: 'Inflamación', desc: 'Señales bacterianas pro/anti-inflamatorias.' },
          { title: 'Barrera mucosa', desc: 'Equilibrio protector de la pared intestinal.' },
          { title: 'Metabolismo', desc: 'Producción de ácidos grasos de cadena corta (AGCC).' },
        ]
      : [
          { title: 'Diversity', desc: 'Richness of beneficial gut bacterial species.' },
          { title: 'Inflammation', desc: 'Pro- vs. anti-inflammatory microbial signals.' },
          { title: 'Mucosal barrier', desc: 'Protective integrity of the gut lining.' },
          { title: 'Metabolism', desc: 'Short-chain fatty acid (SCFA) production.' },
        ];
    return (
      <section
        aria-label={isEs ? '4 pilares de microbiota intestinal' : '4 gut microbiota pillars'}
        style={{
          backgroundColor: '#f8fafc',
          border: '1px solid #e2e8f0',
          borderRadius: '12px',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
          <strong style={{ fontSize: '0.86rem', color: '#003666', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={15} color="#0f766e" />
            {isEs ? '4 pilares analizados desde casa' : '4 gut health pillars from home'}
          </strong>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0369a1', backgroundColor: '#e0f2fe', borderRadius: '999px', padding: '2px 8px' }}>
            {isEs ? 'Cadencia ideal: Mes 0 y Mes 12' : 'Ideal cadence: Month 0 & Month 12'}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
          {pillars.map((p) => (
            <div key={p.title} style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '9px', padding: '9px 11px' }}>
              <strong style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem', color: '#003666', marginBottom: '2px' }}>
                <CheckCircle2 size={13} color="#0d9488" />
                {p.title}
              </strong>
              <span style={{ display: 'block', fontSize: '0.70rem', color: '#475569', lineHeight: 1.35 }}>{p.desc}</span>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return null;
}
