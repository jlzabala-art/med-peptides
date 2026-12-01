'use client';

import React, { useState } from 'react';
import { Sun, Utensils, Flame, Moon, MessageSquare } from 'lucide-react';

/**
 * Chapter 4: 7-Day Precision Meal Plan & 24h Routine
 * Google Cloud Console UX with day-by-day gastronomic menus for Doha/GCC,
 * 1-2-3 plate sequencing, and 1-click WhatsApp chef sharing.
 */
export default function DnaWeeklyMealPlan({ clinicalProfile, onShareChefWhatsApp }) {
  const [selectedDay, setSelectedDay] = useState(1);

  if (!clinicalProfile) return null;

  const dayPlan = clinicalProfile.sevenDayMealPlan?.find(d => d.day === selectedDay) || clinicalProfile.sevenDayMealPlan?.[0];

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
          boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
          <div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              CHAPTER 4 · 7-DAY PRECISION MEAL PLAN (FOR CATERING / CHEF / HOME)
            </span>
            <h3 style={{ fontSize: '1.20rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
              7-Day Precision Meal Plan
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368' }}>
              Gastronomic recipes tailored to Doha / GCC ingredients, optimized for insulin stabilization, methylation, and satiety.
            </p>
            {clinicalProfile.ancestralMetabolicProfile?.primaryRegion && (
              <div style={{ marginTop: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#f8f9fa', border: '1px solid #dadce0', borderLeft: '3px solid #1a73e8', borderRadius: '6px', padding: '5px 10px', fontSize: '0.74rem', color: '#3c4043', fontWeight: 500 }}>
                <strong style={{ color: '#1a73e8' }}>Ancestry × Nutrition:</strong>
                <span>
                  Culturally &amp; genetically aligned with {clinicalProfile.ancestralMetabolicProfile.primaryRegion} ({clinicalProfile.ancestralMetabolicProfile.primaryPercent ?? 80.6}%) — EVOO, A2 fermented dairy &amp; ancient grains.
                </span>
              </div>
            )}
          </div>

          {/* Chef WhatsApp Share + Day selector */}
          <div className="dna-meal-actions" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', flexWrap: 'wrap', maxWidth: '100%' }}>
            {onShareChefWhatsApp && (
              <button
                type="button"
                onClick={onShareChefWhatsApp}
                className="gcp-btn-secondary"
                style={{ fontSize: '0.75rem', padding: '6px 12px' }}
              >
                <MessageSquare size={14} />
                <span>Send Menu to Chef (WhatsApp)</span>
              </button>
            )}

            <div className="dna-day-strip dna-scroll-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
              {clinicalProfile.sevenDayMealPlan?.map((d) => {
                const active = selectedDay === d.day;
                return (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setSelectedDay(d.day)}
                    style={{
                      height: '30px',
                      padding: '0 11px',
                      borderRadius: '6px',
                      fontSize: '0.74rem',
                      fontWeight: active ? 600 : 500,
                      border: '1px solid',
                      borderColor: active ? '#1a73e8' : '#dadce0',
                      backgroundColor: active ? '#e8f0fe' : '#ffffff',
                      color: active ? '#1a73e8' : '#3c4043',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      transition: 'all 0.12s ease'
                    }}
                  >
                    <span>Day {d.day}</span>
                    <span style={{ opacity: active ? 0.9 : 0.7 }}>({d.dayName})</span>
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
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid #e8eaed', paddingBottom: '10px' }}>
              <div>
                <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Day {dayPlan.day} · {dayPlan.dayName}
                </span>
                <h4 style={{ fontSize: '1.06rem', fontWeight: 600, color: '#202124', margin: '2px 0 0 0' }}>
                  {dayPlan.themeEn}
                </h4>
              </div>
              <span style={{ fontSize: '0.70rem', fontWeight: 600, backgroundColor: '#e6f4ea', color: '#137333', border: '1px solid #ceead6', padding: '3px 8px', borderRadius: '4px' }}>
                Plate Sequencing Enforced
              </span>
            </div>

            <div className="gcp-odd-grid-scope">
              <div className="gcp-even-grid--4">
                {/* Breakfast */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Sun size={15} color="#1a73e8" />
                    <span>Breakfast (High Protein Ignition)</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                    {dayPlan.breakfast}
                  </p>
                </div>

                {/* Lunch */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Utensils size={15} color="#1a73e8" />
                    <span>Lunch (Peak Digestion &amp; Sequencing)</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                    {dayPlan.lunch}
                  </p>
                </div>

                {/* PM Snack */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Flame size={15} color="#1a73e8" />
                    <span>PM Snack (Dopamine Anti-Craving)</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                    {dayPlan.snack}
                  </p>
                </div>

                {/* Dinner */}
                <div style={{ backgroundColor: '#f8f9fa', padding: '14px', borderRadius: '6px', border: '1px solid #dadce0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#202124', fontWeight: 600, fontSize: '0.80rem', marginBottom: '6px' }}>
                    <Moon size={15} color="#1a73e8" />
                    <span>Dinner (Light Cellular Repair)</span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.78rem', color: '#3c4043', lineHeight: 1.5 }}>
                    {dayPlan.dinner}
                  </p>
                </div>
              </div>
            </div>

            <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px solid #e8eaed', fontSize: '0.76rem', color: '#1a73e8', display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600 }}>Bedtime Restorative Infusion:</span>
              <span style={{ color: '#3c4043' }}>{dayPlan.bedtimeTea}</span>
            </div>
          </div>
        )}
      </div>

      {/* ── Circadian Chrono-Nutrition (24h Routine Timeline) ── */}
      {clinicalProfile.circadianChronoSchedule && (
        <div className="dna-section-card" style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '20px', boxShadow: '0 1px 2px rgba(60, 64, 67, 0.06)' }}>
          <div style={{ marginBottom: '1rem' }}>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              CIRCADIAN CHRONOBIOLOGY TIMELINE
            </span>
            <h3 style={{ fontSize: '1.15rem', fontWeight: 600, color: '#202124', margin: '2px 0 4px 0' }}>
              Your 24-Hour Metabolic Routine
            </h3>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#5f6368' }}>
              Aligning your nutrient intake with the biological clock (CLOCK gene) to synchronize cortisol, leptin, and insulin sensitivity.
            </p>
          </div>

          <div className="gcp-odd-grid-scope">
            <div className="gcp-even-grid--6">
              {clinicalProfile.circadianChronoSchedule.map((phase, idx) => {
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
                      borderLeft: `3px solid ${leftAccent}`,
                      borderRadius: '6px',
                      padding: '14px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: '#1a73e8' }}>
                        {phase.time}
                      </span>
                      <span style={{ fontSize: '0.66rem', fontWeight: 600, backgroundColor: '#f1f3f4', color: '#3c4043', padding: '2px 6px', borderRadius: '4px', border: '1px solid #dadce0' }}>
                        {phase.target}
                      </span>
                    </div>
                    <h4 style={{ fontSize: '0.88rem', fontWeight: 600, color: '#202124', margin: '0 0 6px 0' }}>
                      {phase.phaseEn}
                    </h4>
                    <p style={{ margin: 0, fontSize: '0.76rem', color: '#3c4043', lineHeight: 1.5 }}>
                      {phase.actionEn}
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
