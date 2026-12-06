'use client';

import React, { useState, useMemo, useEffect } from 'react';
import {
  FlaskConical,
  Clock,
  SlidersHorizontal,
  UtensilsCrossed,
  ShieldAlert,
  Check,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { evaluateBloodBiomarkers } from '@/data/genomics/nutrigenOverviewEngine24g';

/**
 * #1 — Interactive DNA × Blood Biomarker Cross-Check Card
 * Lets patient/physician enter real blood lab results to separate inherited predisposition from current biochemistry.
 */
export function DnaBloodLabCrossCheckCard({
  clinicalProfile,
  language = 'en',
  bloodLabs = {},
  onSaveBloodLabs,
}) {
  const baseTests = clinicalProfile?.nutrigenOverview24g?.recommendedBloodTests24g;
  const [values, setValues] = useState(() => bloodLabs || {});
  const [savedNotice, setSavedNotice] = useState(false);

  const isAr = language === 'ar';
  const isEs = language === 'es';

  const evaluated = useMemo(
    () => evaluateBloodBiomarkers(values, baseTests || []),
    [values, baseTests]
  );

  if (!Array.isArray(baseTests) || baseTests.length === 0) return null;

  const handleChange = (id, rawVal) => {
    setValues((prev) => {
      const next = { ...prev, [id]: rawVal };
      if (onSaveBloodLabs) onSaveBloodLabs(next);
      return next;
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 1800);
  };

  return (
    <div
      id="dna-blood-crosscheck"
      className="dna-section-card"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        border: '1px solid #dadce0',
        padding: '18px 20px',
        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {isAr ? 'مقارنة الحمض النووي بتحاليل الدم · دقة سريرية عالية' : isEs ? 'CRUCE ADN × ANALÍTICA DE SANGRE · MÁXIMA EXACTITUD CLÍNICA' : 'DNA × BLOOD BIOMARKER CROSS-CHECK · CLINICAL PRECISION'}
          </span>
          <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr ? 'تحاليل الدم الموصى بها حسب 24Genomics (أدخل نتائجك للمعايرة)' : isEs ? 'Analítica Recomendada por tu ADN 24Genomics (Introduce tus valores)' : 'Recommended Blood Panel by Your 24Genomics DNA (Enter Labs to Calibrate)'}
          </h3>
          <p style={{ margin: '4px 0 0 0', fontSize: '0.75rem', color: '#5f6368', lineHeight: 1.45 }}>
            {isAr
              ? 'يُظهر الحمض النووي الاستعداد الوراثي؛ بينما تُظهر تحاليل الدم حالتك الفعلية اليوم. أدخل نتائجك لتمييز الخطر المضبوط عن النشط.'
              : isEs
              ? 'Tu ADN muestra predisposición; tu sangre muestra tu estado real hoy. Introduce tus últimos valores para confirmar qué está controlado y qué requiere ajuste.'
              : 'DNA shows inherited predisposition; blood labs show what is active today. Enter your latest lab numbers to confirm what is controlled vs. needs action.'}
          </p>
        </div>
        {savedNotice && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.70rem', fontWeight: 600, color: '#137333', backgroundColor: '#e6f4ea', border: '1px solid #ceead6', padding: '3px 9px', borderRadius: '999px' }}>
            <Check size={12} />
            {isAr ? 'تم الحفظ' : isEs ? 'Guardado' : 'Saved'}
          </span>
        )}
      </div>

      <div className="dna-blood-grid">
        {evaluated.map((item) => (
          <div
            key={item.id}
            style={{
              backgroundColor: '#f8f9fa',
              border: `1px solid ${item.labStatus === 'pending' ? '#dadce0' : item.labBorder}`,
              borderInlineStart: `4px solid ${item.labStatus === 'pending' ? (item.priority === 'high' ? '#ea4335' : '#1a73e8') : item.labColor}`,
              borderRadius: '8px',
              padding: '12px 14px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
              <div style={{ minWidth: 0, flex: '1 1 160px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <FlaskConical size={14} color="#1a73e8" style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#202124' }}>
                    {isAr ? item.nameAr : isEs ? item.nameEs : item.name}
                  </span>
                </div>
                <div className="dna-bidi-ltr" style={{ fontSize: '0.66rem', color: '#5f6368', marginTop: '2px' }}>
                  24G: {item.geneTrigger} · {isAr ? 'المثالي:' : isEs ? 'Óptimo:' : 'Optimal:'} <strong>{item.optimalRange}</strong>
                </div>
              </div>

              <span
                style={{
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  color: item.labColor,
                  backgroundColor: item.labBg,
                  border: `1px solid ${item.labBorder}`,
                  padding: '2px 7px',
                  borderRadius: '999px',
                  whiteSpace: 'nowrap',
                }}
              >
                {isAr ? item.labStatusLabelAr : isEs ? item.labStatusLabelEs : item.labStatusLabel}
              </span>
            </div>

            <div style={{ fontSize: '0.73rem', color: '#3c4043', lineHeight: 1.45 }}>
              {isAr ? item.whyAr : isEs ? item.whyEs : item.why}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
              <input
                type="number"
                step="0.1"
                placeholder={isAr ? 'أدخل النتيجة...' : isEs ? 'Tu valor...' : 'Enter value...'}
                value={values[item.id] ?? ''}
                onChange={(e) => handleChange(item.id, e.target.value)}
                style={{
                  flex: 1,
                  minHeight: '38px',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: '1px solid #dadce0',
                  backgroundColor: '#ffffff',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  color: '#202124',
                }}
              />
              <span className="dna-bidi-ltr" style={{ fontSize: '0.72rem', fontWeight: 600, color: '#5f6368', minWidth: '46px' }}>
                {item.unit}
              </span>
            </div>

            {item.calibrationNote && (
              <div
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: item.labColor,
                  backgroundColor: item.labBg,
                  border: `1px solid ${item.labBorder}`,
                  borderRadius: '6px',
                  padding: '6px 9px',
                  lineHeight: 1.4,
                }}
              >
                {isAr ? item.calibrationNoteAr : isEs ? item.calibrationNoteEs : item.calibrationNote}
              </div>
            )}
          </div>
        ))}
      </div>

      <style jsx>{`
        .dna-blood-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 780px) {
          .dna-blood-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

/**
 * #4 — Interactive Habit Impact Simulator (Genetic Baseline Risk vs. Effective Risk With Protocol)
 */
export function DnaHabitImpactSimulatorCard({ clinicalProfile, language = 'en' }) {
  const model = clinicalProfile?.nutrigenOverview24g?.habitRiskReductionModel24g;
  const [activeIds, setActiveIds] = useState(() => new Set(['plate_123', 'protein_30g', 'strength_walk', 'early_dinner']));

  if (!model || !Array.isArray(model.levers)) return null;
  const isAr = language === 'ar';
  const isEs = language === 'es';

  const toggleLever = (id) => {
    setActiveIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const totalWeight = model.levers.reduce((sum, l) => sum + l.reductionPct, 0) || 60;
  const activeWeight = model.levers.reduce((sum, l) => sum + (activeIds.has(l.id) ? l.reductionPct : 0), 0);
  const reductionFraction = activeWeight / totalWeight;
  const effectiveRisk = Math.max(
    12,
    Math.round(model.geneticBaselineRiskPct - model.maxReduciblePoints * reductionFraction)
  );
  const deltaSaved = Math.max(0, model.geneticBaselineRiskPct - effectiveRisk);
  const effColor = effectiveRisk >= 65 ? '#ea4335' : effectiveRisk >= 45 ? '#d97706' : '#1e8e3e';

  return (
    <div
      id="dna-habit-simulator"
      className="dna-section-card"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        border: '1px solid #dadce0',
        padding: '18px 20px',
        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {isAr ? 'محاكي تأثير العادات · جيناتك ليست قدرك' : isEs ? 'SIMULADOR DE IMPACTO DE HÁBITOS · TU ADN NO ES TU DESTINO' : 'INTERACTIVE HABIT IMPACT SIMULATOR · YOUR HABITS OVERRIDE GENETICS'}
          </span>
          <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr ? 'شاهد كيف ينخفض خطر الارتداد عند تطبيق خطتك اليومية' : isEs ? 'Mira Cómo Baja tu Riesgo de Rebote al Activar tus 4 Hábitos' : 'See How Your Effective Rebound Risk Drops When You Activate Your 4 Habits'}
          </h3>
        </div>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.72rem', fontWeight: 700, color: '#137333', backgroundColor: '#e6f4ea', border: '1px solid #ceead6', padding: '4px 10px', borderRadius: '999px' }}>
          <Sparkles size={13} />
          {isAr ? `انخفاض بمقدار -${deltaSaved}%` : isEs ? `Reducción activa: -${deltaSaved} pts` : `Active Reduction: -${deltaSaved} pts`}
        </span>
      </div>

      <div className="dna-sim-layout">
        {/* Left: 2-Bar Visual Comparison */}
        <div style={{ backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', borderRadius: '8px', padding: '14px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '14px' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', fontWeight: 600, color: '#5f6368', marginBottom: '5px' }}>
              <span>{isAr ? 'الخطر الجيني الأساسي (بدون خطة)' : isEs ? 'Riesgo Genético Basal (Sin plan)' : 'DNA Baseline Risk (No plan)'}</span>
              <span className="dna-bidi-ltr" style={{ fontWeight: 700, color: '#c5221f' }}>{model.geneticBaselineRiskPct}%</span>
            </div>
            <div style={{ width: '100%', height: '14px', backgroundColor: '#e8eaed', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${model.geneticBaselineRiskPct}%`, height: '100%', backgroundColor: '#ea4335', borderRadius: '999px' }} />
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 700, color: '#202124', marginBottom: '5px' }}>
              <span>{isAr ? 'الخطر الفعلي مع بروتوكولك النشط' : isEs ? 'Riesgo Efectivo con tu Protocolo Activo' : 'Effective Risk With Your Active Protocol'}</span>
              <span className="dna-bidi-ltr" style={{ fontSize: '0.96rem', fontWeight: 800, color: effColor }}>{effectiveRisk}%</span>
            </div>
            <div style={{ width: '100%', height: '16px', backgroundColor: '#e8eaed', borderRadius: '999px', overflow: 'hidden' }}>
              <div style={{ width: `${effectiveRisk}%`, height: '100%', backgroundColor: effColor, borderRadius: '999px', transition: 'width 0.25s ease, background-color 0.25s ease' }} />
            </div>
          </div>
        </div>

        {/* Right: 4 Tactile Toggles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.70rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
            <SlidersHorizontal size={13} />
            <span>{isAr ? 'فعّل أو أوقف العادات لمعاينة الأثر فوراً:' : isEs ? 'Activa o desactiva cada hábito para simular el efecto:' : 'Toggle each habit to simulate its real-world effect:'}</span>
          </div>
          {model.levers.map((lv) => {
            const on = activeIds.has(lv.id);
            return (
              <button
                key={lv.id}
                type="button"
                onClick={() => toggleLever(lv.id)}
                style={{
                  minHeight: '44px',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: `1px solid ${on ? '#ceead6' : '#dadce0'}`,
                  backgroundColor: on ? '#f0fdf4' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  textAlign: 'start',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={17} color={on ? '#1e8e3e' : '#cbd5e1'} style={{ flexShrink: 0 }} />
                  <span style={{ fontSize: '0.78rem', fontWeight: on ? 600 : 500, color: '#202124' }}>
                    {isAr ? lv.labelAr : isEs ? lv.labelEs : lv.label}
                  </span>
                </div>
                <span className="dna-bidi-ltr" style={{ fontSize: '0.68rem', fontWeight: 700, color: on ? '#137333' : '#80868b', flexShrink: 0 }}>
                  -{lv.reductionPct}%
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <style jsx>{`
        .dna-sim-layout {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        @media (max-width: 780px) {
          .dna-sim-layout {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

/**
 * #3 — "One Real Day in Your Life" Integrated 24-Hour Chronobiology Timeline (highlights NOW)
 */
export function DnaRealDayTimelineCard({ clinicalProfile, language = 'en' }) {
  const slots = clinicalProfile?.nutrigenOverview24g?.dailyMasterTimeline24g;
  const [currentHour, setCurrentHour] = useState(null);

  useEffect(() => {
    const syncHour = () => setCurrentHour(new Date().getHours());
    const initTimer = window.setTimeout(syncHour, 0);
    const interval = window.setInterval(syncHour, 60_000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, []);

  if (!Array.isArray(slots) || slots.length === 0) return null;
  const isAr = language === 'ar';
  const isEs = language === 'es';

  return (
    <div
      id="dna-real-day-timeline"
      className="dna-section-card"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '8px',
        border: '1px solid #dadce0',
        padding: '18px 20px',
        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {isAr ? 'يوم حقيقي في حياتك · خط زمني متكامل 24 ساعة' : isEs ? 'UN DÍA REAL EN TU VIDA · LÍNEA DE TIEMPO INTEGRADA 24H' : 'ONE REAL DAY IN YOUR LIFE · INTEGRATED 24-HOUR MASTER TIMELINE'}
          </span>
          <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr ? 'كيف تجمع الوجبات والمكملات والكافيين والتمارين في يوم واحد' : isEs ? 'Cómo Encajar Comidas, Suplementos, Café, Ejercicio y Ayuno' : 'How Your Meals, Supplements, Caffeine, Exercise & Fasting Fit Together'}
          </h3>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {slots.map((sl) => {
          const isNow = currentHour !== null && currentHour >= sl.hourStart && currentHour < sl.hourEnd;
          return (
            <div
              key={sl.timeLabel}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '10px 12px',
                borderRadius: '8px',
                border: isNow ? '1.5px solid #1a73e8' : '1px solid #e8eaed',
                backgroundColor: isNow ? '#e8f0fe' : '#f8f9fa',
              }}
            >
              <div style={{ minWidth: '64px', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px' }}>
                <span className="dna-bidi-ltr" style={{ fontSize: '0.84rem', fontWeight: 800, color: isNow ? '#174ea6' : '#0d9488', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                  <Clock size={12} />
                  {sl.timeLabel}
                </span>
                {isNow && (
                  <span style={{ fontSize: '0.58rem', fontWeight: 800, color: '#ffffff', backgroundColor: '#1a73e8', padding: '1px 6px', borderRadius: '999px' }}>
                    {isAr ? 'الآن' : isEs ? 'AHORA' : 'NOW'}
                  </span>
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px', marginBottom: '2px' }}>
                  <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#202124' }}>
                    {isAr ? sl.titleAr : isEs ? sl.titleEs : sl.title}
                  </span>
                  <span className="dna-bidi-ltr" style={{ fontSize: '0.62rem', fontFamily: 'monospace', fontWeight: 600, color: '#5f6368', backgroundColor: '#ffffff', border: '1px solid #dadce0', padding: '1px 6px', borderRadius: '4px' }}>
                    {sl.geneTag}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#3c4043', lineHeight: 1.45 }}>
                  {isAr ? sl.detailAr : isEs ? sl.detailEs : sl.detail}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * #5 & #6 — Restaurant & Travel Guide + Clinical Safety Red Lines (Side-by-side on desktop, stacked on mobile)
 */
export function DnaDiningAndRedLinesCard({ clinicalProfile, language = 'en' }) {
  const dining = clinicalProfile?.nutrigenOverview24g?.diningOutGuide24g;
  const redLines = clinicalProfile?.nutrigenOverview24g?.clinicalSafetyRedLines24g;
  if (!dining && !redLines) return null;

  const isAr = language === 'ar';
  const isEs = language === 'es';

  return (
    <div className="dna-dining-red-grid">
      {/* #5 — Dining Out & Travel Guide */}
      {dining && (
        <div
          id="dna-dining-guide"
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #dadce0',
            borderTop: '3.5px solid #0d9488',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <UtensilsCrossed size={16} color="#0d9488" />
            <div>
              <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase' }}>
                {isAr ? 'دليل المطاعم والسفر المخصص' : isEs ? 'GUÍA PRÁCTICA DE RESTAURANTES Y VIAJES' : 'PERSONALIZED RESTAURANT & TRAVEL GUIDE'}
              </div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 600, color: '#202124', margin: '1px 0 0 0' }}>
                {isAr ? 'كيف تطلب طعامك خارج المنزل حسب جيناتك' : isEs ? '4 Reglas Exactas para Pedir al Camarero según tu ADN' : '4 Exact Rules When Ordering Out by Your DNA'}
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {(dining.waiterRules || []).map((w, idx) => (
              <div key={idx} style={{ backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', borderRadius: '6px', padding: '9px 11px' }}>
                <span className="dna-bidi-ltr" style={{ fontSize: '0.62rem', fontWeight: 700, color: '#0d9488', textTransform: 'uppercase' }}>
                  {idx + 1}. {w.tag}
                </span>
                <div style={{ fontSize: '0.76rem', color: '#202124', lineHeight: 1.45, marginTop: '2px' }}>
                  {isAr ? w.ruleAr : isEs ? w.ruleEs : w.rule}
                </div>
              </div>
            ))}
          </div>

          {dining.safeOrderFormula && (
            <div style={{ backgroundColor: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: '6px', padding: '10px 12px', fontSize: '0.73rem', color: '#134e4a', lineHeight: 1.5 }}>
              <div style={{ fontWeight: 700, marginBottom: '4px' }}>
                {isAr ? 'المعادلة الآمنة في أي مطعم:' : isEs ? 'Fórmula Segura en Cualquier Restaurante:' : 'Universal Safe Restaurant Order:'}
              </div>
              <div>• <strong>{isAr ? 'البداية:' : isEs ? 'Entrante:' : 'Starter:'}</strong> {isAr ? dining.safeOrderFormula.starterAr : isEs ? dining.safeOrderFormula.starterEs : dining.safeOrderFormula.starter}</div>
              <div>• <strong>{isAr ? 'الرئيسي:' : isEs ? 'Principal:' : 'Main:'}</strong> {isAr ? dining.safeOrderFormula.mainAr : isEs ? dining.safeOrderFormula.mainEs : dining.safeOrderFormula.main}</div>
              <div>• <strong>{isAr ? 'المشروب:' : isEs ? 'Bebida:' : 'Drink:'}</strong> {isAr ? dining.safeOrderFormula.drinkAr : isEs ? dining.safeOrderFormula.drinkEs : dining.safeOrderFormula.drink}</div>
            </div>
          )}
        </div>
      )}

      {/* #6 — Clinical Safety Red Lines */}
      {Array.isArray(redLines) && redLines.length > 0 && (
        <div
          id="dna-safety-redlines"
          className="dna-section-card"
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '8px',
            border: '1px solid #fad2cf',
            borderTop: '3.5px solid #ea4335',
            padding: '18px',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
            <ShieldAlert size={16} color="#c5221f" />
            <div>
              <div style={{ fontSize: '0.66rem', fontWeight: 700, color: '#c5221f', textTransform: 'uppercase' }}>
                {isAr ? 'الخطوط الحمراء للسلامة الطبية' : isEs ? 'LÍNEAS ROJAS Y SEGURIDAD CLÍNICA' : 'CLINICAL SAFETY RED LINES · WHAT TO AVOID'}
              </div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 600, color: '#202124', margin: '1px 0 0 0' }}>
                {isAr ? '4 أخطاء يجب تجنبها تماماً بناءً على جيناتك' : isEs ? '4 Errores que Nunca Debes Cometer según tu ADN' : '4 Mistakes Never to Make Based on Your 24Genomics DNA'}
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {redLines.map((rl) => (
              <div
                key={rl.id}
                style={{
                  backgroundColor: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderInlineStart: '3px solid #ea4335',
                  borderRadius: '6px',
                  padding: '10px 12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                  <span style={{ fontSize: '0.80rem', fontWeight: 700, color: '#991b1b' }}>
                    {isAr ? rl.titleAr : isEs ? rl.titleEs : rl.title}
                  </span>
                  <span className="dna-bidi-ltr" style={{ fontSize: '0.62rem', fontFamily: 'monospace', fontWeight: 700, color: '#b91c1c', backgroundColor: '#ffffff', padding: '1px 5px', borderRadius: '4px' }}>
                    {rl.gene}
                  </span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#3c4043', lineHeight: 1.45, marginTop: '3px' }}>
                  {isAr ? rl.detailAr : isEs ? rl.detailEs : rl.detail}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <style jsx>{`
        .dna-dining-red-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 14px;
        }
        @media (max-width: 820px) {
          .dna-dining-red-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}
