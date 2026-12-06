'use client';

import React, { useState, useMemo } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Activity,
  Dumbbell,
  Upload,
  ShieldCheck,
  Sparkles,
  Scale,
  Flame,
  Calendar,
  Pill,
  Check,
  Info,
} from 'lucide-react';
import { computeAnthropometricMetrics } from '@/data/genomics/nutrigenOverviewEngine24g';
import { parseGsa24RawText } from '@/lib/genomics/rawGsa24Parser';

/**
 * #4 — Executive 10-Second "Top 3 Strengths vs. Top 3 Priority Actions" Card
 */
export function DnaExecutiveHighlightsCard({ clinicalProfile, language = 'en' }) {
  const highlights = clinicalProfile?.nutrigenOverview24g?.executiveHighlights24g;
  if (!highlights) return null;
  const isAr = language === 'ar';
  const isEs = language === 'es';

  const pick = (item, enKey, esKey, arKey) =>
    isAr ? (item[arKey] || item[enKey]) : isEs ? (item[esKey] || item[enKey]) : item[enKey];

  return (
    <div
      id="dna-executive-highlights"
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
            {isAr ? 'ملخص سريع في 10 ثوانٍ · 24Genomics' : isEs ? 'RESUMEN EJECUTIVO EN 10 SEGUNDOS · 24GENOMICS' : '10-SECOND EXECUTIVE SNAPSHOT · 24GENOMICS'}
          </span>
          <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr ? 'أقوى 3 مزايا جينية مقابل أهم 3 أولويات للعمل اليوم' : isEs ? 'Tus 3 Mayores Ventajas vs. Tus 3 Prioridades de Hoy' : 'Your Top 3 Genetic Strengths vs. Top 3 Action Priorities'}
          </h3>
        </div>
      </div>

      <div className="dna-hl-grid">
        {/* Top 3 Strengths */}
        <div
          style={{
            backgroundColor: '#f0fdf4',
            border: '1px solid #bbf7d0',
            borderRadius: '8px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#137333', textTransform: 'uppercase' }}>
            <CheckCircle2 size={15} />
            <span>{isAr ? 'أقوى 3 مزاياك الجينية' : isEs ? 'Top 3 Ventajas Genéticas' : 'Top 3 Genetic Advantages'}</span>
          </div>
          {(highlights.topStrengths || []).map((st) => (
            <div
              key={st.id}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dcfce7',
                borderRadius: '6px',
                padding: '10px 12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '3px' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#202124' }}>
                  {pick(st, 'title', 'titleEs', 'titleAr')}
                </span>
                <span className="dna-bidi-ltr" style={{ fontSize: '0.76rem', fontWeight: 700, color: '#137333', backgroundColor: '#e6f4ea', padding: '1px 7px', borderRadius: '999px' }}>
                  {st.scorePercent}%
                </span>
              </div>
              <div style={{ fontSize: '0.74rem', color: '#3c4043', lineHeight: 1.45 }}>
                {pick(st, 'action', 'actionEs', 'actionAr')}
              </div>
            </div>
          ))}
        </div>

        {/* Top 3 Priority Actions */}
        <div
          style={{
            backgroundColor: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: '8px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.74rem', fontWeight: 700, color: '#b45309', textTransform: 'uppercase' }}>
            <AlertTriangle size={15} />
            <span>{isAr ? 'أهم 3 أولويات للتدخل اليومي' : isEs ? 'Top 3 Prioridades de Mayor Impacto' : 'Top 3 High-Leverage Priorities'}</span>
          </div>
          {(highlights.topPriorities || []).map((pr) => (
            <div
              key={pr.id}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #fef3c7',
                borderRadius: '6px',
                padding: '10px 12px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '3px' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#202124' }}>
                  {pick(pr, 'title', 'titleEs', 'titleAr')}
                </span>
                <span className="dna-bidi-ltr" style={{ fontSize: '0.76rem', fontWeight: 700, color: pr.scorePercent < 35 ? '#c5221f' : '#b45309', backgroundColor: pr.scorePercent < 35 ? '#fce8e6' : '#fef3c7', padding: '1px 7px', borderRadius: '999px' }}>
                  {pr.scorePercent}%
                </span>
              </div>
              <div style={{ fontSize: '0.74rem', color: '#3c4043', lineHeight: 1.45 }}>
                {pick(pr, 'action', 'actionEs', 'actionAr')}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        .dna-hl-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 768px) {
          .dna-hl-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

/**
 * #1 — Interactive Anthropometric, BMI, BMR/TDEE & Personalized 24G Macro Calculator
 */
export function DnaAnthropometricCalculatorCard({
  clinicalProfile,
  language = 'en',
  anthropometrics = null,
  onSaveAnthropometrics,
}) {
  const isAr = language === 'ar';
  const isEs = language === 'es';
  const winningDiet = clinicalProfile?.dietEffectivenessProfile?.recommendedDiet;
  const winningDietId = winningDiet?.id || 'mediterranean';

  const initial = anthropometrics || clinicalProfile?.nutrigenOverview24g?.anthropometrics || {
    age: 42,
    sex: 'male',
    heightCm: 176,
    weightKg: 82,
    goalWeightKg: 76,
    activityLevel: 'light',
  };

  const [form, setForm] = useState({
    age: initial.age || 42,
    sex: String(initial.sex || 'male').toLowerCase().startsWith('f') ? 'female' : 'male',
    heightCm: initial.heightCm || 176,
    weightKg: initial.weightKg || 82,
    goalWeightKg: initial.goalWeightKg || 76,
    activityLevel: initial.activityLevel || 'light',
  });
  const [savedFlag, setSavedFlag] = useState(false);

  const metrics = useMemo(() => computeAnthropometricMetrics(form, winningDietId), [form, winningDietId]);

  const updateField = (key, val) => {
    setForm((prev) => {
      const next = { ...prev, [key]: val };
      if (onSaveAnthropometrics) onSaveAnthropometrics(next);
      return next;
    });
    setSavedFlag(true);
    setTimeout(() => setSavedFlag(false), 1800);
  };

  const bmiMarkerPct = metrics ? Math.max(4, Math.min(96, ((metrics.bmi - 15) / (36 - 15)) * 100)) : 50;

  return (
    <div
      id="dna-anthropometrics-section"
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
            {isAr ? 'حاسبة مؤشر الكتلة والسعرات والمغذيات الكبرى' : isEs ? 'PERFIL ANTROPOMÉTRICO, CALORÍAS Y MACROS 24GENOMICS' : 'INTERACTIVE ANTHROPOMETRIC, CALORIE & 24G MACRO TARGETS'}
          </span>
          <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr ? 'أهدافك اليومية المعايرة حسب جسمك وحميتك الجينية' : isEs ? 'Tus Calorías y Macros Diarios Calibrados a Tu Cuerpo y ADN' : 'Daily Calories & Macros Calibrated to Your Body & Best-Fit DNA Diet'}
          </h3>
        </div>
        {savedFlag && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '0.70rem', fontWeight: 600, color: '#137333', backgroundColor: '#e6f4ea', border: '1px solid #ceead6', padding: '3px 9px', borderRadius: '999px' }}>
            <Check size={12} />
            {isAr ? 'تم التحديث في PDF والملف' : isEs ? 'Actualizado en portal y PDF' : 'Synced to Portal & PDF'}
          </span>
        )}
      </div>

      {/* Inputs Row */}
      <div className="dna-anthro-inputs">
        <label className="dna-anthro-field">
          <span>{isAr ? 'العمر' : isEs ? 'Edad' : 'Age'}</span>
          <input type="number" min="16" max="99" value={form.age} onChange={(e) => updateField('age', Number(e.target.value) || 0)} />
        </label>
        <label className="dna-anthro-field">
          <span>{isAr ? 'الجنس' : isEs ? 'Sexo' : 'Sex'}</span>
          <select value={form.sex} onChange={(e) => updateField('sex', e.target.value)}>
            <option value="male">{isAr ? 'ذكر' : isEs ? 'Masculino' : 'Male'}</option>
            <option value="female">{isAr ? 'أنثى' : isEs ? 'Femenino' : 'Female'}</option>
          </select>
        </label>
        <label className="dna-anthro-field">
          <span>{isAr ? 'الطول (سم)' : isEs ? 'Altura (cm)' : 'Height (cm)'}</span>
          <input type="number" min="120" max="225" value={form.heightCm} onChange={(e) => updateField('heightCm', Number(e.target.value) || 0)} />
        </label>
        <label className="dna-anthro-field">
          <span>{isAr ? 'الوزن الحالي (كغ)' : isEs ? 'Peso actual (kg)' : 'Current (kg)'}</span>
          <input type="number" min="35" max="220" value={form.weightKg} onChange={(e) => updateField('weightKg', Number(e.target.value) || 0)} />
        </label>
        <label className="dna-anthro-field">
          <span>{isAr ? 'الوزن الهدف (كغ)' : isEs ? 'Peso objetivo (kg)' : 'Goal (kg)'}</span>
          <input type="number" min="35" max="200" value={form.goalWeightKg} onChange={(e) => updateField('goalWeightKg', Number(e.target.value) || 0)} />
        </label>
        <label className="dna-anthro-field">
          <span>{isAr ? 'النشاط اليومي' : isEs ? 'Actividad' : 'Activity'}</span>
          <select value={form.activityLevel} onChange={(e) => updateField('activityLevel', e.target.value)}>
            <option value="sedentary">{isAr ? 'قليل الحركة' : isEs ? 'Sedentario' : 'Sedentary'}</option>
            <option value="light">{isAr ? 'خفيف (1-2/أسبوع)' : isEs ? 'Ligera (1-2/sem)' : 'Light (1-2/wk)'}</option>
            <option value="moderate">{isAr ? 'متوسط (3-4/أسبوع)' : isEs ? 'Moderada (3-4/sem)' : 'Moderate (3-4/wk)'}</option>
            <option value="active">{isAr ? 'نشط (5+/أسبوع)' : isEs ? 'Activa (5+/sem)' : 'Active (5+/wk)'}</option>
          </select>
        </label>
      </div>

      {metrics && (
        <div className="dna-anthro-output">
          {/* Left: BMI Gauge + BMR/TDEE/Target */}
          <div style={{ backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', borderRadius: '8px', padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                <Scale size={16} color={metrics.bmiColor} />
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase' }}>
                  {isAr ? 'مؤشر كتلة الجسم BMI' : isEs ? 'Índice de Masa Corporal (IMC)' : 'Body Mass Index (BMI)'}
                </span>
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  color: metrics.bmiColor,
                  backgroundColor: '#ffffff',
                  border: `1px solid ${metrics.bmiColor}`,
                  padding: '2px 9px',
                  borderRadius: '999px',
                }}
              >
                <span className="dna-bidi-ltr">{metrics.bmi}</span> · {isAr ? metrics.bmiCategoryAr : isEs ? metrics.bmiCategoryEs : metrics.bmiCategory}
              </span>
            </div>

            {/* 4-Band Visual BMI Scale */}
            <div>
              <div style={{ position: 'relative', height: '10px', borderRadius: '999px', overflow: 'hidden', display: 'grid', gridTemplateColumns: '16.6% 31% 23.8% 28.6%' }}>
                <div style={{ backgroundColor: '#93c5fd' }} />
                <div style={{ backgroundColor: '#4ade80' }} />
                <div style={{ backgroundColor: '#fbbf24' }} />
                <div style={{ backgroundColor: '#f87171' }} />
              </div>
              <div style={{ position: 'relative', height: '14px', marginTop: '2px' }}>
                <div
                  style={{
                    position: 'absolute',
                    left: `${bmiMarkerPct}%`,
                    transform: 'translateX(-50%)',
                    fontSize: '0.66rem',
                    fontWeight: 700,
                    color: '#202124',
                  }}
                >
                  ▲ {metrics.bmi}
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.62rem', color: '#5f6368' }}>
                <span>&lt;18.5</span>
                <span>18.5–24.9</span>
                <span>25–29.9</span>
                <span>30+</span>
              </div>
            </div>

            {/* 3 Caloric KPIs */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '6px', padding: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#5f6368' }}>{isAr ? 'الأيض الأساسي' : isEs ? 'Basal (BMR)' : 'Basal (BMR)'}</div>
                <div className="dna-bidi-ltr" style={{ fontSize: '0.96rem', fontWeight: 700, color: '#202124' }}>{metrics.bmr}</div>
                <div style={{ fontSize: '0.60rem', color: '#80868b' }}>kcal/d</div>
              </div>
              <div style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderRadius: '6px', padding: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#5f6368' }}>{isAr ? 'الإنفاق اليومي' : isEs ? 'Gasto (TDEE)' : 'Daily (TDEE)'}</div>
                <div className="dna-bidi-ltr" style={{ fontSize: '0.96rem', fontWeight: 700, color: '#202124' }}>{metrics.dee}</div>
                <div style={{ fontSize: '0.60rem', color: '#80868b' }}>kcal/d</div>
              </div>
              <div style={{ backgroundColor: '#e6f4ea', border: '1px solid #ceead6', borderRadius: '6px', padding: '8px', textAlign: 'center' }}>
                <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#137333' }}>{isAr ? 'الهدف اليومي' : isEs ? 'Objetivo' : 'Daily Target'}</div>
                <div className="dna-bidi-ltr" style={{ fontSize: '0.96rem', fontWeight: 700, color: '#137333' }}>{metrics.targetKcal}</div>
                <div style={{ fontSize: '0.60rem', color: '#137333' }}>kcal/d</div>
              </div>
            </div>
          </div>

          {/* Right: 24G-Calibrated Daily Macros */}
          <div style={{ backgroundColor: '#f8f9fa', border: '1px solid #e8eaed', borderRadius: '8px', padding: '14px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Flame size={16} color="#1a73e8" />
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#202124', textTransform: 'uppercase' }}>
                  {isAr ? 'توزيع المغذيات اليومي المعاير بالحمض النووي' : isEs ? 'Reparto Diario de Macros (Según Tu Dieta #1)' : 'Daily Macro Split (Calibrated to Your #1 DNA Diet)'}
                </span>
              </div>
              <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#174ea6', backgroundColor: '#e8f0fe', padding: '2px 8px', borderRadius: '999px' }}>
                {isAr ? (winningDiet?.headlineAr || 'متوسطي') : isEs ? (winningDiet?.headlineEs || 'Mediterránea') : (winningDiet?.headline || 'Mediterranean')}
              </span>
            </div>

            {/* Stacked Macro Bar */}
            <div style={{ display: 'flex', height: '12px', borderRadius: '999px', overflow: 'hidden', gap: '2px' }}>
              <div style={{ width: `${metrics.macros.proteinPct}%`, backgroundColor: '#1a73e8' }} />
              <div style={{ width: `${metrics.macros.carbsPct}%`, backgroundColor: '#f29900' }} />
              <div style={{ width: `${metrics.macros.fatsPct}%`, backgroundColor: '#1e8e3e' }} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
              {[
                { label: isAr ? 'بروتين' : isEs ? 'Proteína' : 'Protein', g: `${metrics.macros.proteinG}g`, pct: `${metrics.macros.proteinPct}%`, col: '#1a73e8' },
                { label: isAr ? 'كربوهيدرات' : isEs ? 'Carbos' : 'Carbs', g: `${metrics.macros.carbsG}g`, pct: `${metrics.macros.carbsPct}%`, col: '#d97706' },
                { label: isAr ? 'دهون صحية' : isEs ? 'Grasas' : 'Healthy Fats', g: `${metrics.macros.fatsG}g`, pct: `${metrics.macros.fatsPct}%`, col: '#1e8e3e' },
                { label: isAr ? 'ألياف' : isEs ? 'Fibra' : 'Fiber', g: `${metrics.macros.fiberG}g`, pct: 'Min/d', col: '#0d9488' },
              ].map((m) => (
                <div key={m.label} style={{ backgroundColor: '#ffffff', border: '1px solid #dadce0', borderTop: `3px solid ${m.col}`, borderRadius: '6px', padding: '8px 6px', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.64rem', fontWeight: 600, color: '#5f6368' }}>{m.label}</div>
                  <div className="dna-bidi-ltr" style={{ fontSize: '0.96rem', fontWeight: 700, color: '#202124', marginTop: '2px' }}>{m.g}</div>
                  <div className="dna-bidi-ltr" style={{ fontSize: '0.62rem', fontWeight: 700, color: m.col }}>{m.pct}</div>
                </div>
              ))}
            </div>

            <div style={{ fontSize: '0.70rem', color: '#5f6368', lineHeight: 1.4 }}>
              {isAr
                ? 'تم الحساب وفق معادلة Mifflin-St Jeor ومعايرة النسب مع أفضل استراتيجية غذائية في 24Genomics.'
                : isEs
                ? 'Calculado con Mifflin-St Jeor y calibrado automáticamente a tu estrategia nutricional óptima de 24Genomics.'
                : 'Calculated via Mifflin-St Jeor and automatically calibrated to your highest-scoring 24Genomics dietary strategy.'}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .dna-anthro-inputs {
          display: grid;
          grid-template-columns: repeat(6, minmax(0, 1fr));
          gap: 8px;
        }
        .dna-anthro-field {
          display: flex;
          flex-direction: column;
          gap: 4px;
          font-size: 0.68rem;
          font-weight: 600;
          color: #5f6368;
        }
        .dna-anthro-field input,
        .dna-anthro-field select {
          width: 100%;
          min-height: 40px;
          padding: 6px 9px;
          border: 1px solid #dadce0;
          border-radius: 6px;
          font-size: 0.82rem;
          font-weight: 600;
          color: #202124;
          background: #ffffff;
        }
        .dna-anthro-output {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 12px;
        }
        @media (max-width: 900px) {
          .dna-anthro-inputs {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
          .dna-anthro-output {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 520px) {
          .dna-anthro-inputs {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>
    </div>
  );
}

/**
 * #2 — 10-Micronutrient 24Genomics Visual Board (Vitamins A, B6, B9, D, E, K + Minerals Ca, Fe, Mg, Zn)
 */
export function DnaMicronutrientBoardCard({ clinicalProfile, audienceMode = 'patient', language = 'en' }) {
  const board = clinicalProfile?.nutrigenOverview24g?.micronutrientBoard24g;
  const [selectedId, setSelectedId] = useState(null);
  if (!Array.isArray(board) || board.length === 0) return null;

  const isAr = language === 'ar';
  const isEs = language === 'es';
  const isNutritionist = audienceMode === 'nutritionist';

  const activeItem = board.find((b) => b.id === selectedId) || board.find((b) => b.isAlert) || board[0];

  return (
    <div
      id="dna-micronutrient-board"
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
            {isAr ? 'لوحة الفيتامينات والمعادن · 10 مؤشرات أصلية 24Genomics' : isEs ? 'TABLERO VISUAL DE 10 VITAMINAS Y MINERALES · 24GENOMICS' : '10 VITAMINS & MINERALS VISUAL BOARD · 24GENOMICS NATIVE'}
          </span>
          <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr ? 'استقلاب المغذيات الدقيقة (اضغط على أي عنصر للتفاصيل)' : isEs ? 'Tu Perfil Genético de Micronutrientes (Pulsa cada ficha)' : 'Your Genetic Micronutrient Dashboard (Tap any tile for foods & advice)'}
          </h3>
        </div>
        <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#3c4043', backgroundColor: '#f1f3f4', border: '1px solid #dadce0', padding: '3px 10px', borderRadius: '999px' }}>
          {isAr ? '6 فيتامينات · 4 معادن' : isEs ? '6 Vitaminas · 4 Minerales' : '6 Vitamins · 4 Minerals'}
        </span>
      </div>

      {/* 10 Circular Tiles Grid */}
      <div className="dna-micro-grid">
        {board.map((item) => {
          const isSelected = activeItem?.id === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedId(item.id)}
              style={{
                minHeight: '86px',
                padding: '10px 8px',
                borderRadius: '8px',
                border: isSelected ? `2px solid ${item.color}` : '1px solid #dadce0',
                backgroundColor: isSelected ? item.bg : '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                position: 'relative',
                transition: 'all 0.15s ease',
              }}
            >
              {item.isAlert && (
                <span
                  style={{
                    position: 'absolute',
                    top: '4px',
                    insetInlineEnd: '5px',
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: '#ea4335',
                  }}
                />
              )}
              <div
                className="dna-bidi-ltr"
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '50%',
                  backgroundColor: item.bg,
                  border: `2.5px solid ${item.color}`,
                  color: item.color,
                  fontSize: '0.84rem',
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {item.symbol}
              </div>
              <div style={{ fontSize: '0.70rem', fontWeight: 600, color: '#202124', textAlign: 'center', lineHeight: 1.2 }}>
                {isAr ? item.nameAr : isEs ? item.nameEs : item.name}
              </div>
              <div className="dna-bidi-ltr" style={{ fontSize: '0.64rem', fontWeight: 700, color: item.color }}>
                {item.scorePercent}%
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Micronutrient Detail Strip */}
      {activeItem && (
        <div
          style={{
            backgroundColor: '#f8f9fa',
            border: '1px solid #dadce0',
            borderInlineStart: `4px solid ${activeItem.color}`,
            borderRadius: '6px',
            padding: '12px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <strong style={{ fontSize: '0.90rem', color: '#202124' }}>
                {isAr ? activeItem.nameAr : isEs ? activeItem.nameEs : activeItem.name}
              </strong>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: activeItem.color,
                  backgroundColor: activeItem.bg,
                  border: `1px solid ${activeItem.border}`,
                  padding: '2px 8px',
                  borderRadius: '999px',
                }}
              >
                {activeItem.scorePercent}% · {isAr ? activeItem.tierLabelAr : isEs ? activeItem.tierLabelEs : activeItem.tierLabel}
              </span>
            </div>
            {isNutritionist && activeItem.markers?.length > 0 && (
              <div className="dna-bidi-ltr" style={{ fontSize: '0.66rem', fontFamily: 'monospace', color: '#5f6368' }}>
                24G: {activeItem.markers.join(' · ')}
              </div>
            )}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#202124', lineHeight: 1.45 }}>
            {isAr ? activeItem.actionNoteAr : isEs ? activeItem.actionNoteEs : activeItem.actionNote}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#137333', fontWeight: 600 }}>
            {isAr ? 'أفضل المصادر الغذائية: ' : isEs ? 'Mejores fuentes alimentarias: ' : 'Top Food Sources: '}
            <span style={{ fontWeight: 400, color: '#3c4043' }}>
              {isAr ? activeItem.foodSourcesAr : isEs ? activeItem.foodSourcesEs : activeItem.foodSources}
            </span>
          </div>
        </div>
      )}

      <style jsx>{`
        .dna-micro-grid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 8px;
        }
        @media (max-width: 720px) {
          .dna-micro-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }
      `}</style>
    </div>
  );
}

/**
 * #6 — Weekly DNA Exercise Prescription Card (100% 24Genomics)
 */
export function DnaExerciseBlueprintCard({ clinicalProfile, language = 'en' }) {
  const ex = clinicalProfile?.nutrigenOverview24g?.exerciseBlueprint24g;
  if (!ex) return null;
  const isAr = language === 'ar';
  const isEs = language === 'es';

  return (
    <div
      id="dna-exercise-blueprint"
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
            {isAr ? 'وصفة التمارين الأسبوعية حسب الحمض النووي · 24Genomics' : isEs ? 'PRESCRIPCIÓN SEMANAL DE EJERCICIO POR ADN · 24GENOMICS' : 'WEEKLY DNA EXERCISE PRESCRIPTION · 24GENOMICS'}
          </span>
          <h3 style={{ fontSize: '1.12rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
            {isAr ? ex.headlineAr : isEs ? ex.headlineEs : ex.headline}
          </h3>
        </div>
        <span
          className="dna-bidi-ltr"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '0.76rem',
            fontWeight: 700,
            color: ex.color,
            backgroundColor: ex.bg,
            border: `1px solid ${ex.border}`,
            padding: '4px 10px',
            borderRadius: '999px',
          }}
        >
          <Dumbbell size={14} />
          {isAr ? `فعالية التمرين ${ex.efficacyScore}%` : isEs ? `Eficacia Ejercicio ${ex.efficacyScore}%` : `Exercise Efficacy ${ex.efficacyScore}%`}
        </span>
      </div>

      {/* 3 Exercise Pillars */}
      <div className="dna-ex-pillars">
        {(ex.pillars || []).map((p) => (
          <div
            key={p.id}
            style={{
              backgroundColor: '#f8f9fa',
              border: '1px solid #e8eaed',
              borderInlineStart: '3px solid #0d9488',
              borderRadius: '6px',
              padding: '12px',
            }}
          >
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#202124', marginBottom: '4px' }}>
              {isAr ? p.titleAr : isEs ? p.titleEs : p.title}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#3c4043', lineHeight: 1.45 }}>
              {isAr ? p.detailAr : isEs ? p.detailEs : p.detail}
            </div>
          </div>
        ))}
      </div>

      {/* 7-Day Visual Schedule Strip */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.70rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', marginBottom: '8px' }}>
          <Calendar size={13} />
          <span>{isAr ? 'الجدول الأسبوعي المقترح' : isEs ? 'Agenda Semanal Sugerida' : 'Suggested Weekly Schedule'}</span>
        </div>
        <div className="dna-ex-week">
          {(ex.weeklySchedule || []).map((d) => (
            <div
              key={d.day}
              style={{
                backgroundColor: '#ffffff',
                border: '1px solid #dadce0',
                borderTop: `3px solid ${d.color}`,
                borderRadius: '6px',
                padding: '8px 6px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#5f6368' }}>
                {isAr ? d.dayAr : isEs ? d.dayEs : d.day}
              </div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: d.color, marginTop: '3px' }}>
                {isAr ? d.focusAr : isEs ? d.focusEs : d.focus}
              </div>
            </div>
          ))}
        </div>
      </div>

      <style jsx>{`
        .dna-ex-pillars {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        .dna-ex-week {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 6px;
        }
        @media (max-width: 820px) {
          .dna-ex-pillars {
            grid-template-columns: 1fr;
          }
          .dna-ex-week {
            grid-template-columns: repeat(4, minmax(0, 1fr));
          }
        }
      `}</style>
    </div>
  );
}

/**
 * #5 — 3-Phase Dynamic Supplement Roadmap Strip (Recommended / Optional / Not Required by DNA)
 */
export function DnaSupplementPhasesStrip({ clinicalProfile, language = 'en' }) {
  const phases = clinicalProfile?.nutrigenOverview24g?.supplementPhases24g;
  if (!Array.isArray(phases) || phases.length === 0) return null;
  const isAr = language === 'ar';
  const isEs = language === 'es';

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '8px',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <Pill size={16} color="#1a73e8" />
          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: '#202124' }}>
            {isAr
              ? 'خريطة المكملات على 3 مراحل (60 يوماً) — حسب حاجة جيناتك الفعلية'
              : isEs
              ? 'Hoja de Ruta de Suplementación en 3 Fases (60 Días) — Qué Necesitas y Qué NO'
              : '3-Phase Supplement Roadmap (60 Days) — What Your DNA Needs vs. Does Not Need'}
          </span>
        </div>
      </div>

      <div className="dna-phases-grid">
        {phases.map((ph) => {
          const isNotNeeded = ph.status === 'not_needed';
          return (
            <div
              key={ph.phase}
              style={{
                backgroundColor: isNotNeeded ? '#f8f9fa' : '#ffffff',
                border: `1px solid ${isNotNeeded ? '#e8eaed' : ph.border}`,
                borderTop: `3.5px solid ${ph.color}`,
                borderRadius: '8px',
                padding: '12px 14px',
                opacity: isNotNeeded ? 0.85 : 1,
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap', marginBottom: '6px' }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 700, color: '#5f6368' }}>
                    {isAr ? ph.durationAr : isEs ? ph.durationEs : ph.duration}
                  </span>
                  <span
                    style={{
                      fontSize: '0.62rem',
                      fontWeight: 700,
                      color: ph.color,
                      backgroundColor: ph.bg,
                      border: `1px solid ${ph.border}`,
                      padding: '2px 7px',
                      borderRadius: '999px',
                    }}
                  >
                    {isAr ? ph.badgeAr : isEs ? ph.badgeEs : ph.badge}
                  </span>
                </div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, color: '#202124', marginBottom: '4px' }}>
                  {isAr ? ph.titleAr : isEs ? ph.titleEs : ph.title}
                </div>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#1a73e8', marginBottom: '4px' }}>
                  {isAr ? ph.nutrientsAr : isEs ? ph.nutrientsEs : ph.nutrients}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#3c4043', lineHeight: 1.45 }}>
                  {isAr ? ph.rationaleAr : isEs ? ph.rationaleEs : ph.rationale}
                </div>
              </div>
              {ph.genes?.length > 0 && (
                <div className="dna-bidi-ltr" style={{ fontSize: '0.64rem', fontFamily: 'monospace', color: '#5f6368', borderTop: '1px solid #f1f3f4', paddingTop: '6px' }}>
                  24G: {ph.genes.join(' · ')}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style jsx>{`
        .dna-phases-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }
        @media (max-width: 820px) {
          .dna-phases-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </div>
  );
}

/**
 * #7 — Illumina GSA-24 RAW Upload & Live Coverage Booster Card
 */
export function DnaGsa24RawUploaderCard({
  clinicalProfile,
  sampleCode,
  language = 'en',
  onRawSnpsLoaded,
}) {
  const isAr = language === 'ar';
  const isEs = language === 'es';
  const gsa = clinicalProfile?.nutrigenOverview24g?.gsa24Readiness || {};
  const [statusMsg, setStatusMsg] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const coveragePct = gsa.hasRawData
    ? Math.min(100, Math.round(78 + (Math.min(gsa.detectedRsIdCount || 0, 20) / 20) * 22))
    : 78;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsBusy(true);
    setStatusMsg('');
    try {
      const text = await file.text();
      const parsed = parseGsa24RawText(text);
      const count = parsed.matchedCount || Object.keys(parsed.snps || {}).length;
      if (count === 0) {
        setStatusMsg(
          isAr
            ? 'لم يتم العثور على مؤشرات GSA-24 معروفة في هذا الملف. تأكد من أنه ملف 24Genetics RAW (.txt / .tsv / .vcf).'
            : isEs
            ? 'No se detectaron rsIDs GSA-24 compatibles en este archivo. Verifica que sea el RAW oficial de 24Genetics (.txt / .tsv / .vcf).'
            : 'No matching GSA-24 nutrigenomic rsIDs detected. Ensure you uploaded an official 24Genetics RAW file (.txt / .tsv / .vcf).'
        );
        return;
      }
      if (onRawSnpsLoaded) {
        onRawSnpsLoaded(parsed.snps);
      }
      // Best-effort persistence to patient-state / Firestore
      if (sampleCode) {
        fetch('/api/genomics/patient-state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sampleCode, rawGsa24Snps: parsed.snps }),
        }).catch(() => {});
      }
      setStatusMsg(
        isAr
          ? `تم التحديث الفوري! تم فتح ${count} مؤشراً من ملف RAW Illumina GSA-24 وإعادة حساب جميع المجالات التسعة.`
          : isEs
          ? `¡Actualizado al instante! Se desbloquearon ${count} marcadores de tu RAW Illumina GSA-24 y se recalcularon los 9 dominios.`
          : `Instant upgrade active! Unlocked ${count} Illumina GSA-24 RAW markers and recalculated all 9 domains & 5 diets live.`
      );
    } catch {
      setStatusMsg(isEs ? 'Error al leer el archivo RAW.' : isAr ? 'تعذر قراءة الملف الخام.' : 'Could not read RAW file.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      id="dna-gsa24-uploader"
      className="dna-section-card"
      style={{
        backgroundColor: '#f8f9fa',
        border: '1px solid #dadce0',
        borderInlineStart: `4px solid ${gsa.hasRawData ? '#1e8e3e' : '#1a73e8'}`,
        borderRadius: '8px',
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
        <div style={{ minWidth: 0, flex: '1 1 260px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', fontWeight: 700, color: '#202124' }}>
            {gsa.hasRawData ? <ShieldCheck size={16} color="#1e8e3e" /> : <Sparkles size={16} color="#1a73e8" />}
            <span>
              {isAr
                ? 'ترقية التقرير عبر ملف البيانات الخام 24Genetics (Illumina GSA-24 RAW)'
                : isEs
                ? 'Ampliar Informe con Archivo RAW 24Genetics (Illumina GSA-24)'
                : 'Upgrade Report with 24Genetics Illumina GSA-24 RAW File'}
            </span>
          </div>
          <div style={{ fontSize: '0.73rem', color: '#5f6368', marginTop: '3px', lineHeight: 1.45 }}>
            {isAr
              ? 'التقرير الحالي يعمل بكفاءة 100% من ملف PDF. عند توفر ملف RAW (.txt / .vcf) ارفعه هنا لفتح مؤشرات إضافية تلقائياً (SOD2, CYP1A2, HLA-DQ, PPARD, AMY1).'
              : isEs
              ? 'Tu informe ya funciona al 100% con el PDF. Cuando tengas el archivo RAW (.txt / .tsv / .vcf) de 24Genetics, súbelo aquí para desbloquear automáticamente SOD2, GPX1, CYP1A2, HLA-DQ, PPARD y AMY1.'
              : 'Your report works 100% from the PDF today. When you have your 24Genetics RAW file (.txt / .tsv / .vcf), upload it here to auto-unlock SOD2, GPX1, CYP1A2, HLA-DQ, PPARD & AMY1 live.'}
          </div>
        </div>

        <label
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            minHeight: '42px',
            padding: '8px 14px',
            borderRadius: '6px',
            border: '1px solid #dadce0',
            backgroundColor: '#ffffff',
            color: '#202124',
            fontSize: '0.76rem',
            fontWeight: 600,
            cursor: isBusy ? 'wait' : 'pointer',
            flexShrink: 0,
          }}
        >
          <Upload size={15} color="#1a73e8" />
          <span>
            {isBusy
              ? (isAr ? 'جاري التحليل...' : isEs ? 'Analizando...' : 'Parsing...')
              : isAr
              ? 'رفع ملف RAW GSA-24'
              : isEs
              ? 'Subir RAW GSA-24 (.txt / .vcf)'
              : 'Upload GSA-24 RAW (.txt / .vcf)'}
          </span>
          <input type="file" accept=".txt,.tsv,.csv,.vcf" onChange={handleFileChange} style={{ display: 'none' }} />
        </label>
      </div>

      {/* Coverage Progress Meter */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', fontWeight: 600, color: '#3c4043', marginBottom: '4px' }}>
          <span>
            {isAr ? 'تغطية العلامات الجينية النشطة' : isEs ? 'Cobertura Genómica Activa' : 'Active Genomic Marker Coverage'}
          </span>
          <span className="dna-bidi-ltr" style={{ color: gsa.hasRawData ? '#137333' : '#1a73e8' }}>
            {coveragePct}% {gsa.hasRawData ? `(+${gsa.detectedRsIdCount} RAW rsIDs)` : '(PDF 24Genomics · 155+ loci)'}
          </span>
        </div>
        <div style={{ width: '100%', height: '7px', backgroundColor: '#e8eaed', borderRadius: '999px', overflow: 'hidden' }}>
          <div
            style={{
              width: `${coveragePct}%`,
              height: '100%',
              backgroundColor: gsa.hasRawData ? '#1e8e3e' : '#1a73e8',
              borderRadius: '999px',
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {statusMsg && (
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '6px', fontSize: '0.74rem', color: '#137333', backgroundColor: '#e6f4ea', border: '1px solid #ceead6', borderRadius: '6px', padding: '8px 10px' }}>
          <Info size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{statusMsg}</span>
        </div>
      )}
    </div>
  );
}
