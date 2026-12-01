'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Utensils, Flame, Moon, MessageSquare } from 'lucide-react';
import { resolvePatientMarketContext, tDna } from '@/utils/genomics/dnaPortalI18n';
import { AR_DAY_NAME_MAP, AR_DAYS_OF_WEEK } from '@/data/genomics/i18n/arClinicalCatalog';

/**
 * Chapter 4: 7-Day Precision Meal Plan & 24h Routine
 * GCP Console UX with auto-selected "Today" menu, EN / ES / AR + RTL logical layout,
 * 1-2-3 plate sequencing, and 1-click WhatsApp chef sharing.
 */
export default function DnaWeeklyMealPlan({
  clinicalProfile,
  onShareChefWhatsApp,
  language = 'en',
  arData = null,
  initialDay = null,
  clinic = '',
}) {
  const [selectedDay, setSelectedDay] = useState(initialDay || 1);
  const [todayDayNumber, setTodayDayNumber] = useState(null);

  const isAr = language === 'ar';
  const isEs = language === 'es';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const jsDay = new Date().getDay();
      const mapped = jsDay === 0 ? 7 : jsDay;
      setTodayDayNumber(mapped);
      if (!initialDay && clinicalProfile?.sevenDayMealPlan?.some((d) => d.day === mapped)) {
        setSelectedDay(mapped);
      }
    });
    return () => {
      active = false;
    };
  }, [initialDay, clinicalProfile]);

  if (!clinicalProfile) return null;

  const dayPlan =
    clinicalProfile.sevenDayMealPlan?.find((d) => d.day === selectedDay) ||
    clinicalProfile.sevenDayMealPlan?.[0];

  const arDayOverride = isAr
    ? arData?.sevenDayMealPlan?.find((d) => d.day === dayPlan?.day)
    : null;

  const ancestry = clinicalProfile.ancestralMetabolicProfile || {};
  const market = resolvePatientMarketContext({
    clinic: clinic || clinicalProfile.patient?.clinic,
    primaryRegion: ancestry.primaryRegion,
  });

  const getDayLabel = (d) => {
    if (isAr) return AR_DAYS_OF_WEEK[d.day]?.label || AR_DAY_NAME_MAP[d.dayName] || d.dayName;
    return d.dayName;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* ── 7-Day Precision Meal Plan ── */}
      <div
        id="weekly-menu-section"
        className="dna-section-card"
        style={{
          backgroundColor: '#ffffff',
          borderRadius: '8px',
          border: '1px solid #dadce0',
          padding: '20px',
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '1rem',
            marginBottom: '1.25rem',
          }}
        >
          <div>
            <span
              style={{
                fontSize: '0.68rem',
                fontWeight: 700,
                color: '#1a73e8',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              {tDna(language, 'mealPlanKicker', 'CHAPTER 4 · 7-DAY PRECISION MEAL PLAN (FOR CATERING / CHEF / HOME)')}
            </span>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
              {tDna(language, 'mealPlanTitle', '7-Day Precision Meal Plan')}
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368' }}>
              {isAr
                ? `وصفات مخصصة وموزونة لمكونات (${market.regionLabel})، مصممة لاستقرار الإنسولين والشبع.`
                : isEs
                  ? `Menús gastronómicos adaptados (${market.regionLabel}), optimizados para glucosa estable, metilación y saciedad.`
                  : `Gastronomic recipes tailored for regional ingredients (${market.regionLabel}), optimized for insulin stabilization, methylation, and satiety.`}
            </p>
            {ancestry.primaryRegion && (
              <div
                style={{
                  marginTop: '8px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: '#f8f9fa',
                  border: '1px solid #dadce0',
                  borderInlineStart: '3px solid #1a73e8',
                  borderRadius: '6px',
                  padding: '5px 10px',
                  fontSize: '0.74rem',
                  color: '#3c4043',
                  fontWeight: 500,
                }}
              >
                <strong style={{ color: '#1a73e8' }}>
                  {isAr ? 'الأصول × التغذية:' : 'Ancestry × Nutrition:'}
                </strong>
                <span>
                  {isAr
                    ? `متوافق ثقافياً وجينياً مع ${ancestry.primaryRegion}${ancestry.primaryPercent != null ? ` (${ancestry.primaryPercent}%)` : ''}`
                    : `Culturally & genetically aligned with ${ancestry.primaryRegion}${ancestry.primaryPercent != null ? ` (${ancestry.primaryPercent}%)` : ''} — EVOO, A2 fermented dairy & whole grains.`}
                </span>
              </div>
            )}
          </div>

          {/* Chef WhatsApp Share + Day selector */}
          <div
            className="dna-meal-actions"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '8px',
              flexWrap: 'wrap',
              maxWidth: '100%',
            }}
          >
            {onShareChefWhatsApp && (
              <button
                type="button"
                onClick={onShareChefWhatsApp}
                className="gcp-btn-secondary"
                style={{ fontSize: '0.75rem', padding: '6px 12px' }}
              >
                <MessageSquare size={14} />
                <span>{tDna(language, 'shareChef', 'Send Menu to Chef (WhatsApp)')}</span>
              </button>
            )}

            <div className="dna-day-strip dna-scroll-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
              {clinicalProfile.sevenDayMealPlan?.map((d) => {
                const active = selectedDay === d.day;
                const isToday = todayDayNumber === d.day;
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDay(d.day)}
                    style={{
                      height: '32px',
                      padding: '0 11px',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: active ? 600 : 500,
                      border: '1px solid',
                      borderColor: active ? '#1a73e8' : isToday ? '#aecbfa' : '#dadce0',
                      backgroundColor: active ? '#e8f0fe' : '#ffffff',
                      color: active ? '#1a73e8' : '#3c4043',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      transition: 'all 0.12s ease',
                    }}
                  >
                    <span>
                      {isAr ? `اليوم ${d.day}` : `Day ${d.day}`}
                    </span>
                    <span style={{ opacity: active ? 0.9 : 0.7 }}>({getDayLabel(d)})</span>
                    {isToday && (
                      <span
                        style={{
                          fontSize: '0.62rem',
                          fontWeight: 700,
                          backgroundColor: '#1e8e3e',
                          color: '#ffffff',
                          padding: '1px 5px',
                          borderRadius: '999px',
                        }}
                      >
                        {tDna(language, 'todayBadge', 'Today')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Active Day Card */}
        {dayPlan && (
          <div
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '8px',
              padding: '16px',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '1rem',
                flexWrap: 'wrap',
                gap: '8px',
                borderBottom: '1px solid #e8eaed',
                paddingBottom: '10px',
              }}
            >
              <div>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {isAr ? `اليوم ${dayPlan.day}` : `Day ${dayPlan.day}`} · {getDayLabel(dayPlan)}
                </span>
                <h4 style={{ fontSize: '1.06rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
                  {arDayOverride?.themeAr || dayPlan.themeEn}
                </h4>
              </div>
              <span style={{ fontSize: '0.70rem', fontWeight: 600, backgroundColor: '#e6f4ea', color: '#137333', border: '1px solid #ceead6', padding: '3px 8px', borderRadius: '4px' }}>
                {isAr ? 'تسلسل الطبق 1-2-3 مُطبّق' : isEs ? 'Orden 1-2-3 de Plato Aplicado' : 'Plate Sequencing Enforced'}
              </span>
            </div>

            <div className="gcp-odd-grid-scope">
              <div className="gcp-even-grid--4">
                {/* Breakfast */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Sun size={15} color="#1a73e8" />
                    <span>{isAr ? 'الإفطار (بداية غنية بالبروتين)' : isEs ? 'Desayuno (Proteína Limpia)' : 'Breakfast (High Protein Ignition)'}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.55 }}>
                    {arDayOverride?.breakfastAr || dayPlan.breakfast}
                  </p>
                </div>

                {/* Lunch */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Utensils size={15} color="#1a73e8" />
                    <span>{isAr ? 'الغداء (ألياف ثم بروتين ثم نشويات)' : isEs ? 'Almuerzo (Orden 1-2-3)' : 'Lunch (Peak Digestion & Sequencing)'}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.55 }}>
                    {arDayOverride?.lunchAr || dayPlan.lunch}
                  </p>
                </div>

                {/* PM Snack */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Flame size={15} color="#1a73e8" />
                    <span>{isAr ? 'سناك المساء (توازن الشهية)' : isEs ? 'Snack PM (Anti-Antojos)' : 'PM Snack (Dopamine Anti-Craving)'}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.55 }}>
                    {arDayOverride?.snackAr || dayPlan.snack}
                  </p>
                </div>

                {/* Dinner */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Moon size={15} color="#1a73e8" />
                    <span>{isAr ? 'العشاء (ترميم خلوي خفيف)' : isEs ? 'Cena (Reparación Ligera)' : 'Dinner (Light Cellular Repair)'}</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.55 }}>
                    {arDayOverride?.dinnerAr || dayPlan.dinner}
                  </p>
                </div>
              </div>
            </div>

            <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e8eaed', fontSize: '0.76rem', color: '#1a73e8', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600 }}>{isAr ? 'مشروب ما قبل النوم المهدئ:' : 'Bedtime Restorative Infusion:'}</span>
              <span style={{ color: '#3c4043' }}>{arDayOverride?.bedtimeTeaAr || dayPlan.bedtimeTea}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Circadian Chrono-Nutrition (24h Routine Timeline) ── */}
      {clinicalProfile.circadianChronoSchedule && (
        <div className="dna-section-card" style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '20px', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
          <div style={{ marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {isAr ? 'الجدول الزمني للإيقاع اليومي (24 ساعة)' : 'CIRCADIAN CHRONOBIOLOGY TIMELINE'}
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
              {isAr ? 'روتينك الأيضي على مدار 24 ساعة' : 'Your 24-Hour Metabolic Routine'}
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368' }}>
              {isAr
                ? 'مواءمة توقيت الوجبات والمكملات مع ساعتك البيولوجية لتحسين الكورتيزول والأنسولين.'
                : 'Aligning your nutrient intake with the biological clock to synchronize cortisol, leptin, and insulin sensitivity.'}
            </p>
          </div>

          <div className="gcp-odd-grid-scope">
            <div className="gcp-even-grid--6">
              {clinicalProfile.circadianChronoSchedule.map((phase, idx) => {
                const arCirc = isAr ? arData?.circadian?.[idx] : null;
                const leftAccent = phase.time.includes('11:00 AM')
                  ? '#ea4335'
                  : phase.time.includes('05:30')
                    ? '#f29900'
                    : '#1a73e8';
                return (
                  <div
                    key={idx}
                    style={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #dadce0',
                      borderInlineStart: `3px solid ${leftAccent}`,
                      borderRadius: '6px',
                      padding: '14px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                      <span className="dna-bidi-ltr" style={{ fontSize: '0.74rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#1a73e8' }}>
                        {phase.time}
                      </span>
                      <span style={{ fontSize: '0.66rem', fontWeight: 600, backgroundColor: '#f1f3f4', color: '#3c4043', padding: '2px 6px', borderRadius: '4px', border: '1px solid #dadce0' }}>
                        {phase.target}
                      </span>
                    </div>
                    <h4 style={{ fontSize: '0.88rem', fontWeight: 600, color: '#202124', margin: '0 0 6px 0' }}>
                      {arCirc?.phaseAr || phase.phaseEn}
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.55 }}>
                      {arCirc?.actionAr || phase.actionEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @media (max-width: 767px) {
          .dna-meal-actions {
            width: 100%;
            align-items: stretch !important;
          }
          .dna-meal-actions > button {
            width: 100%;
            min-height: 44px;
            justify-content: center;
          }
          .dna-day-strip {
            scroll-snap-type: x proximity;
          }
          .dna-day-strip button {
            min-height: 44px !important;
            padding: 0 14px !important;
            scroll-snap-align: start;
          }
        }
      `}</style>
    </div>
  );
}
