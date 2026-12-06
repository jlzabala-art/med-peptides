'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Calculator, Calendar, Layers, Plus, ArrowRight } from '@/lib/icons';
import { computeU100Dose } from '@/lib/ai/atlasWidgetProtocol';
import { useWorkspaceStore } from '@/stores/useWorkspaceStore';
import notifier from '@/services/NotificationService';

/**
 * Interactive U-100 syringe / pre-filled pen calculator embedded directly inside Atlas replies.
 */
function DoseCalculatorWidget({ widget, lang = 'en' }) {
  const isEs = lang === 'es';
  const [vialMg, setVialMg] = useState(widget.vialMg);
  const [bacWaterMl, setBacWaterMl] = useState(widget.bacWaterMl);
  const [doseMcg, setDoseMcg] = useState(widget.doseMcg);
  const [device, setDevice] = useState(widget.device || 'syringe');

  const calc = useMemo(
    () => computeU100Dose({ vialMg, bacWaterMl, doseMcg }),
    [vialMg, bacWaterMl, doseMcg]
  );

  const sliderRow = (label, value, min, max, step, unit, onChange) => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#475569', fontWeight: 600 }}>
        <span>{label}</span>
        <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0f172a' }}>
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        style={{ width: '100%', accentColor: '#003666', cursor: 'pointer' }}
      />
    </div>
  );

  return (
    <div
      style={{
        marginTop: '10px',
        padding: '12px',
        borderRadius: '10px',
        border: '1px solid #cbd5e1',
        backgroundColor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 800, color: '#003666' }}>
          <Calculator size={14} />
          <span>{widget.compound} · {isEs ? 'Calculadora U-100' : 'U-100 Dosing Simulator'}</span>
        </div>
        <div style={{ display: 'inline-flex', borderRadius: '6px', border: '1px solid #cbd5e1', overflow: 'hidden', background: '#ffffff' }}>
          {[
            { id: 'syringe', label: isEs ? 'Jeringa U-100' : 'U-100 Syringe' },
            { id: 'pen', label: isEs ? 'Pluma (Clics)' : 'Pen (Clicks)' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setDevice(opt.id)}
              style={{
                border: 'none',
                padding: '4px 8px',
                fontSize: '0.68rem',
                fontWeight: 700,
                cursor: 'pointer',
                backgroundColor: device === opt.id ? '#003666' : 'transparent',
                color: device === opt.id ? '#ffffff' : '#475569',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
        {sliderRow(isEs ? 'Contenido vial/cartucho' : 'Vial / Cartridge', vialMg, 1, 50, 0.5, 'mg', setVialMg)}
        {sliderRow(isEs ? 'Diluyente (BAC / Vol.)' : 'Diluent Volume', bacWaterMl, 0.5, 5, 0.5, 'mL', setBacWaterMl)}
        {sliderRow(isEs ? 'Dosis objetivo' : 'Target Dose', doseMcg, 25, 2500, 25, 'mcg', setDoseMcg)}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(95px, 1fr))',
          gap: '8px',
          padding: '8px 10px',
          borderRadius: '8px',
          backgroundColor: '#ffffff',
          border: '1px solid #e2e8f0',
        }}
      >
        <div>
          <div style={{ fontSize: '0.64rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
            {device === 'pen' ? (isEs ? 'Clics Pen' : 'Pen Clicks') : (isEs ? 'Unidades U-100' : 'U-100 Units')}
          </div>
          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#003666', fontFamily: 'monospace' }}>
            {device === 'pen' ? `${calc.clicks} clicks` : `${calc.units.toFixed(1)} IU`}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.64rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
            {isEs ? 'Volumen' : 'Draw Volume'}
          </div>
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
            {calc.volumeMl.toFixed(3)} mL
          </div>
        </div>
        <div>
          <div style={{ fontSize: '0.64rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
            {isEs ? 'Dosis / Vial' : 'Doses / Unit'}
          </div>
          <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a', fontFamily: 'monospace' }}>
            ~{calc.dosesPerVial}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Responsive card-grid comparison (zero raw <table> tags per Golden Rule #3).
 */
function ProtocolCompareWidget({ widget, lang = 'en', allowWorkspaceAction = false }) {
  const isEs = lang === 'es';

  const handleAddWorkspace = (opt) => {
    const compoundName = opt.compound || opt.name;
    const id = `cmp_${compoundName.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
    useWorkspaceStore.getState().addItem({
      id,
      canonicalName: compoundName,
      name: compoundName,
      dosage: opt.dosage || opt.dose || 'Standard Protocol',
      quantity: 1,
      unitPrice: 0,
    });
    notifier.success(
      isEs ? `Añadido ${compoundName} al Workspace` : `Added ${compoundName} to Workspace`
    );
  };

  return (
    <div
      style={{
        marginTop: '10px',
        padding: '12px',
        borderRadius: '10px',
        border: '1px solid #cbd5e1',
        backgroundColor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 800, color: '#003666' }}>
        <Layers size={14} />
        <span>{widget.title || (isEs ? 'Comparativa Clínica' : 'Clinical Comparison')}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
        {widget.options.map((opt, idx) => (
          <div
            key={`${opt.name}-${idx}`}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
              fontSize: '0.74rem',
            }}
          >
            <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.78rem' }}>{opt.name}</div>
            {opt.route && (
              <div style={{ color: '#475569' }}>
                <strong>{isEs ? 'Vía:' : 'Route:'}</strong> {opt.route}
              </div>
            )}
            {opt.duration && (
              <div style={{ color: '#475569' }}>
                <strong>{isEs ? 'Duración:' : 'Duration:'}</strong> {opt.duration}
              </div>
            )}
            {opt.dose && (
              <div style={{ color: '#475569' }}>
                <strong>{isEs ? 'Pauta:' : 'Dosing:'}</strong> {opt.dose}
              </div>
            )}
            {opt.monitoring && (
              <div style={{ color: '#475569' }}>
                <strong>{isEs ? 'Biomarcadores:' : 'Monitoring:'}</strong> {opt.monitoring}
              </div>
            )}
            {opt.note && <div style={{ color: '#64748b', fontSize: '0.70rem', lineHeight: 1.35 }}>{opt.note}</div>}

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: 'auto', paddingTop: '4px' }}>
              {opt.href && (
                <Link
                  href={opt.href}
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    color: '#003666',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                    padding: '4px 8px',
                    borderRadius: '6px',
                    border: '1px solid #cbd5e1',
                    backgroundColor: '#f8fafc',
                  }}
                >
                  <span>{isEs ? 'Ver' : 'View'}</span>
                  <ArrowRight size={11} />
                </Link>
              )}
              {allowWorkspaceAction && (
                <button
                  type="button"
                  onClick={() => handleAddWorkspace(opt)}
                  style={{
                    fontSize: '0.70rem',
                    fontWeight: 700,
                    color: '#0f172a',
                    backgroundColor: '#ffffff',
                    border: '1px solid #cbd5e1',
                    borderRadius: '6px',
                    padding: '4px 8px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '3px',
                  }}
                >
                  <Plus size={11} />
                  <span>Workspace</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Visual multi-phase titration / escalation timeline.
 */
function TitrationTimelineWidget({ widget, lang = 'en' }) {
  const isEs = lang === 'es';
  return (
    <div
      style={{
        marginTop: '10px',
        padding: '12px',
        borderRadius: '10px',
        border: '1px solid #cbd5e1',
        backgroundColor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 800, color: '#003666' }}>
        <Calendar size={14} />
        <span>
          {widget.title || (isEs ? 'Esquema de Titulación' : 'Titration Timeline')}
          {widget.compound ? ` · ${widget.compound}` : ''}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
        {widget.phases.map((phase, idx) => (
          <div
            key={`${phase.label}-${idx}`}
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '10px',
              backgroundColor: '#ffffff',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '8px 10px',
            }}
          >
            <div
              style={{
                width: '22px',
                height: '22px',
                borderRadius: '50%',
                backgroundColor: '#003666',
                color: '#ffffff',
                fontSize: '0.68rem',
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '1px',
              }}
            >
              {idx + 1}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#0f172a' }}>{phase.label}</span>
                <span style={{ fontSize: '0.73rem', fontWeight: 800, color: '#003666', fontFamily: 'monospace' }}>
                  {phase.dose}
                </span>
              </div>
              {phase.note && (
                <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px', lineHeight: 1.35 }}>
                  {phase.note}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Renders an array of validated Atlas widgets.
 */
export function AtlasWidgetList({ widgets = [], lang = 'en', allowWorkspaceAction = false }) {
  if (!Array.isArray(widgets) || widgets.length === 0) return null;
  return (
    <>
      {widgets.map((w, idx) => {
        if (w.type === 'dose_calculator') {
          return <DoseCalculatorWidget key={`w-calc-${idx}`} widget={w} lang={lang} />;
        }
        if (w.type === 'protocol_compare') {
          return (
            <ProtocolCompareWidget
              key={`w-cmp-${idx}`}
              widget={w}
              lang={lang}
              allowWorkspaceAction={allowWorkspaceAction}
            />
          );
        }
        if (w.type === 'titration_timeline') {
          return <TitrationTimelineWidget key={`w-tit-${idx}`} widget={w} lang={lang} />;
        }
        return null;
      })}
    </>
  );
}

export default AtlasWidgetList;
