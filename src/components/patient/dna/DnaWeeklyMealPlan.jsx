'use client';

import React, { useState, useEffect } from 'react';
import { Sun, Utensils, Flame, Moon, MessageSquare, RefreshCw, RotateCcw, Plus, Check, Sparkles } from 'lucide-react';
import { resolvePatientMarketContext, tDna } from '@/utils/genomics/dnaPortalI18n';
import { AR_DAY_NAME_MAP, AR_DAYS_OF_WEEK } from '@/data/genomics/i18n/arClinicalCatalog';

const MEAL_SLOTS = [
  { key: 'breakfast', esKey: 'breakfastEs', arKey: 'breakfastAr', Icon: Sun, en: 'Breakfast (High Protein Ignition)', es: 'Desayuno (Proteína Limpia)', ar: 'الإفطار (بداية غنية بالبروتين)' },
  { key: 'lunch', esKey: 'lunchEs', arKey: 'lunchAr', Icon: Utensils, en: 'Lunch (Peak Digestion & Sequencing)', es: 'Almuerzo (Orden 1-2-3)', ar: 'الغداء (ألياف ثم بروتين ثم نشويات)' },
  { key: 'snack', esKey: 'snackEs', arKey: 'snackAr', Icon: Flame, en: 'PM Snack (Dopamine Anti-Craving)', es: 'Snack PM (Anti-Antojos)', ar: 'سناك المساء (توازن الشهية)' },
  { key: 'dinner', esKey: 'dinnerEs', arKey: 'dinnerAr', Icon: Moon, en: 'Dinner (Light Cellular Repair)', es: 'Cena (Reparación Ligera)', ar: 'العشاء (ترميم خلوي خفيف)' },
];

/**
 * Chapter 4: 7-Day Precision Meal Plan & 24h Routine
 * GCP Console UX with auto-selected "Today" menu, EN / ES / AR + RTL logical layout,
 * 1-2-3 plate sequencing, 1-click AI Meal Swap (persisted in Firestore) & grocery sync.
 */
export default function DnaWeeklyMealPlan({
  clinicalProfile,
  onShareChefWhatsApp,
  language = 'en',
  arData = null,
  initialDay = null,
  clinic = '',
  sampleCode = '',
  patientName = '',
  onAddGroceryItem,
  isGroceryItemChecked,
}) {
  const [selectedDay, setSelectedDay] = useState(initialDay || 1);
  const [todayDayNumber, setTodayDayNumber] = useState(null);
  const [mealSwaps, setMealSwaps] = useState({});
  const [swappingKey, setSwappingKey] = useState(null); // `day_${day}_${slot}`
  const [swapOptionsByKey, setSwapOptionsByKey] = useState({}); // { [key]: [{ name, reason, ingredients }] }
  const [swapError, setSwapError] = useState(null);

  const isAr = language === 'ar';
  const isEs = language === 'es';
  const localSwapsStorageKey = `atlas_dna_meal_swaps_${sampleCode || 'default'}`;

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
      try {
        const cached = window.localStorage.getItem(localSwapsStorageKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && typeof parsed === 'object') setMealSwaps(parsed);
        }
      } catch { /* ignore */ }
    });

    if (sampleCode) {
      fetch(`/api/genomics/patient-state?sampleCode=${encodeURIComponent(sampleCode)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((json) => {
          if (!active || !json?.ok || !json?.state?.mealSwaps) return;
          const remote = json.state.mealSwaps;
          setMealSwaps((prev) => {
            const merged = { ...prev, ...remote };
            try {
              window.localStorage.setItem(localSwapsStorageKey, JSON.stringify(merged));
            } catch { /* ignore */ }
            return merged;
          });
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [initialDay, clinicalProfile, sampleCode, localSwapsStorageKey]);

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
    if (isEs) return d.dayNameEs || d.dayName;
    return d.dayName;
  };

  const persistSwaps = (nextSwaps) => {
    setMealSwaps(nextSwaps);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(localSwapsStorageKey, JSON.stringify(nextSwaps));
      } catch { /* ignore */ }
    }
    if (sampleCode) {
      fetch('/api/genomics/patient-state', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sampleCode, mealSwaps: nextSwaps }),
      }).catch(() => {});
    }
  };

  const handleRequestSwapOptions = async (dayNum, slotObj, currentMealText) => {
    const slotKey = `day_${dayNum}_${slotObj.key}`;
    setSwapError(null);
    setSwappingKey(slotKey);
    try {
      const res = await fetch('/api/genomics/dna-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sampleCode: sampleCode || clinicalProfile?.patient?.sampleCode || '',
          patientName: patientName || clinicalProfile?.patient?.name || 'Patient',
          language,
          activeChapter: 'mealplan',
          scanMode: 'text_ingredients',
          action: 'swap_meal',
          message: `Suggest 2 distinct 100% GREEN replacement meals for Day ${dayNum} ${slotObj.en}. Current meal to replace: "${currentMealText}".`,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) throw new Error(json?.error || 'Swap failed');
      const items = Array.isArray(json?.reply?.nutritionVerdict?.detectedItems)
        ? json.reply.nutritionVerdict.detectedItems.slice(0, 2)
        : [];
      const grocery = Array.isArray(json?.reply?.suggestedGroceryItems) ? json.reply.suggestedGroceryItems.slice(0, 4) : [];
      if (items.length === 0) {
        throw new Error(isEs ? 'No se pudieron generar alternativas ahora' : 'Could not generate swaps right now');
      }
      setSwapOptionsByKey((prev) => ({
        ...prev,
        [slotKey]: items.map((it) => ({
          name: it.name,
          reason: it.reason || it.orderTip || '',
          ingredients: grocery,
        })),
      }));
    } catch (err) {
      setSwapError(err?.message || 'Unable to swap meal right now');
    } finally {
      setSwappingKey(null);
    }
  };

  const handleApplySwap = (slotKey, option) => {
    const nextSwaps = {
      ...mealSwaps,
      [slotKey]: {
        mealText: option.name,
        swappedAt: new Date().toISOString(),
        ingredients: option.ingredients || [],
      },
    };
    persistSwaps(nextSwaps);
    setSwapOptionsByKey((prev) => {
      const next = { ...prev };
      delete next[slotKey];
      return next;
    });
  };

  const handleUndoSwap = (slotKey) => {
    const nextSwaps = { ...mealSwaps, [slotKey]: null };
    persistSwaps(nextSwaps);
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
                ? `وصفات مخصصة لمكونات (${market.regionLabel}). اضغط "تبديل" على أي وجبة لتغييرها ببديل أخضر فوري.`
                : isEs
                  ? `Menús adaptados (${market.regionLabel}). Pulsa «Cambiar» en cualquier plato para sustituirlo con IA en 1 clic.`
                  : `Tailored for regional ingredients (${market.regionLabel}). Tap "Swap" on any meal for an instant 1-click GREEN AI replacement.`}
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
                      {isAr ? `اليوم ${d.day}` : isEs ? `Día ${d.day}` : `Day ${d.day}`}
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

        {swapError && (
          <div style={{ marginBottom: '10px', padding: '8px 12px', borderRadius: '6px', backgroundColor: '#fce8e6', color: '#c5221f', fontSize: '0.75rem' }}>
            {swapError}
          </div>
        )}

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
                  {isAr ? `اليوم ${dayPlan.day}` : isEs ? `Día ${dayPlan.day}` : `Day ${dayPlan.day}`} · {getDayLabel(dayPlan)}
                </span>
                <h4 style={{ fontSize: '1.06rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
                  {isAr ? (arDayOverride?.themeAr || dayPlan.themeEn) : isEs ? (dayPlan.themeEs || dayPlan.themeEn) : dayPlan.themeEn}
                </h4>
              </div>
              <span style={{ fontSize: '0.70rem', fontWeight: 600, backgroundColor: '#e6f4ea', color: '#137333', border: '1px solid #ceead6', padding: '3px 8px', borderRadius: '4px' }}>
                {isAr ? 'تسلسل الطبق 1-2-3 مُطبّق' : isEs ? 'Orden 1-2-3 de Plato Aplicado' : 'Plate Sequencing Enforced'}
              </span>
            </div>

            <div className="gcp-odd-grid-scope">
              <div className="gcp-even-grid--4">
                {MEAL_SLOTS.map((slot) => {
                  const SlotIcon = slot.Icon;
                  const slotKey = `day_${dayPlan.day}_${slot.key}`;
                  const customSwap = mealSwaps[slotKey];
                  const defaultText = isAr
                    ? (arDayOverride?.[slot.arKey] || dayPlan[slot.key])
                    : isEs
                    ? (dayPlan[slot.esKey] || dayPlan[slot.key])
                    : dayPlan[slot.key];
                  const activeText = customSwap?.mealText || defaultText;
                  const isSwapping = swappingKey === slotKey;
                  const options = swapOptionsByKey[slotKey] || [];

                  return (
                    <div
                      key={slot.key}
                      style={{
                        backgroundColor: customSwap ? '#f0fdf4' : '#f8f9fa',
                        padding: '14px',
                        borderRadius: '6px',
                        border: `1px solid ${customSwap ? '#86efac' : '#dadce0'}`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '6px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.79rem' }}>
                            <SlotIcon size={15} color="#1a73e8" style={{ flexShrink: 0 }} />
                            <span>{isAr ? slot.ar : isEs ? slot.es : slot.en}</span>
                          </div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                            {customSwap && (
                              <button
                                type="button"
                                onClick={() => handleUndoSwap(slotKey)}
                                title={isEs ? 'Volver al original' : isAr ? 'استعادة الأصلي' : 'Restore original'}
                                style={{ border: 'none', background: 'transparent', color: '#5f6368', cursor: 'pointer', padding: '4px', display: 'inline-flex' }}
                              >
                                <RotateCcw size={13} />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isSwapping}
                              onClick={() => handleRequestSwapOptions(dayPlan.day, slot, activeText)}
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                padding: '3px 7px',
                                minHeight: '28px',
                                borderRadius: '6px',
                                border: '1px solid #d2e3fc',
                                backgroundColor: '#ffffff',
                                color: '#1a73e8',
                                fontSize: '0.67rem',
                                fontWeight: 700,
                                cursor: isSwapping ? 'wait' : 'pointer',
                              }}
                            >
                              <RefreshCw size={11} />
                              <span>
                                {isSwapping
                                  ? '...'
                                  : isEs ? 'Cambiar' : isAr ? 'تبديل' : 'Swap'}
                              </span>
                            </button>
                          </div>
                        </div>

                        <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.55 }}>
                          {activeText}
                        </p>
                      </div>

                      {/* Saved Swap Grocery Quick-Add */}
                      {customSwap?.ingredients?.length > 0 && onAddGroceryItem && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', paddingTop: '6px', borderTop: '1px solid #dcfce7' }}>
                          {customSwap.ingredients.slice(0, 3).map((ing) => {
                            const added = typeof isGroceryItemChecked === 'function' ? isGroceryItemChecked(ing) : false;
                            return (
                              <button
                                key={ing}
                                type="button"
                                onClick={() => onAddGroceryItem(ing)}
                                style={{
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  border: '1px solid',
                                  borderColor: added ? '#86efac' : '#cbd5e1',
                                  backgroundColor: added ? '#dcfce7' : '#ffffff',
                                  color: added ? '#15803d' : '#334155',
                                  fontSize: '0.66rem',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                }}
                              >
                                {added ? <Check size={10} /> : <Plus size={10} />}
                                <span>{ing}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* Inline 1-Tap AI Swap Picker (2 GREEN Options) */}
                      {options.length > 0 && (
                        <div style={{ marginTop: '4px', padding: '8px', borderRadius: '6px', backgroundColor: '#ffffff', border: '1px solid #aecbfa', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.67rem', fontWeight: 700, color: '#1a73e8' }}>
                            <Sparkles size={11} />
                            <span>{isEs ? 'Elige un sustituto VERDE (1 clic):' : isAr ? 'اختر بديلاً أخضر:' : 'Tap a GREEN replacement:'}</span>
                          </div>
                          {options.map((opt, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleApplySwap(slotKey, opt)}
                              style={{
                                textAlign: 'start',
                                padding: '7px 9px',
                                borderRadius: '6px',
                                border: '1px solid #ceead6',
                                backgroundColor: '#f8fafc',
                                cursor: 'pointer',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '2px',
                              }}
                            >
                              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#137333' }}>{opt.name}</span>
                              {opt.reason && <span style={{ fontSize: '0.67rem', color: '#5f6368' }}>{opt.reason}</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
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
