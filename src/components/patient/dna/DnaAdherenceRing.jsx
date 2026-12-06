'use client';

import React from 'react';
import { CheckCircle2, ShieldAlert, TrendingUp } from 'lucide-react';

/**
 * 7-Day DNA Adherence Score Ring
 * Computed live from Firestore `savedScans`. Helps patients stay motivated and
 * gives nutritionists an instant 5-second compliance view in consultation.
 */
export default function DnaAdherenceRing({
  savedScans = [],
  language = 'en',
  isNutritionist = false,
}) {
  if (!Array.isArray(savedScans) || savedScans.length === 0) return null;

  const isEs = language === 'es';
  const isAr = language === 'ar';

  const nowMs = new Date().getTime();
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  const recent = savedScans.filter((s) => {
    const ts = s?.scannedAt ? new Date(s.scannedAt).getTime() : 0;
    return ts > 0 && nowMs - ts <= sevenDaysMs;
  });
  const pool = recent.length > 0 ? recent : savedScans;

  let greenCount = 0;
  let amberCount = 0;
  let redCount = 0;
  const triggerCounts = new Map();

  pool.forEach((s) => {
    const v = s?.verdict;
    if (!v) return;
    if (v.verdict === 'GREEN') greenCount += 1;
    else if (v.verdict === 'RED') redCount += 1;
    else amberCount += 1;

    (v.flaggedTriggers || []).forEach((tr) => {
      const key = String(tr || '').trim();
      if (key) triggerCounts.set(key, (triggerCounts.get(key) || 0) + 1);
    });
  });

  const total = Math.max(1, greenCount + amberCount + redCount);
  const adherencePct = Math.round(((greenCount + amberCount * 0.5) / total) * 100);
  const topTrigger = Array.from(triggerCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] || null;

  const ringColor = adherencePct >= 75 ? '#1e8e3e' : adherencePct >= 50 ? '#f29900' : '#ea4335';
  const circumference = 2 * Math.PI * 22;
  const dashOffset = circumference - (adherencePct / 100) * circumference;

  return (
    <div
      style={{
        backgroundColor: '#ffffff',
        border: '1px solid #dadce0',
        borderInlineStart: `4px solid ${ringColor}`,
        borderRadius: '8px',
        padding: '10px 12px',
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
      }}
    >
      {/* Compact SVG Progress Ring */}
      <div style={{ position: 'relative', width: '54px', height: '54px', flexShrink: 0 }}>
        <svg width="54" height="54" viewBox="0 0 54 54" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="27" cy="27" r="22" fill="none" stroke="#e8eaed" strokeWidth="5" />
          <circle
            cx="27"
            cy="27"
            r="22"
            fill="none"
            stroke={ringColor}
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div
          className="dna-bidi-ltr"
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.74rem',
            fontWeight: 800,
            color: '#202124',
          }}
        >
          {adherencePct}%
        </div>
      </div>

      {/* Metrics Summary */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.73rem', fontWeight: 700, color: '#202124' }}>
          <TrendingUp size={13} color={ringColor} />
          <span>
            {isNutritionist
              ? isEs
                ? 'Adherencia Semanal del Paciente'
                : isAr
                  ? 'التزام المريض الأسبوعي'
                  : 'Patient Weekly DNA Adherence'
              : isEs
                ? 'Tu Puntuación ADN (7 días)'
                : isAr
                  ? 'درجة التزامك الجيني (7 أيام)'
                  : 'Your 7-Day DNA Adherence'}
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px', fontSize: '0.68rem', fontWeight: 600 }}>
          <span style={{ color: '#137333', backgroundColor: '#e6f4ea', padding: '1px 6px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
            <CheckCircle2 size={10} />
            {greenCount} {isEs ? 'Verdes' : isAr ? 'أخضر' : 'Green'}
          </span>
          <span style={{ color: '#b06000', backgroundColor: '#fef7e0', padding: '1px 6px', borderRadius: '4px' }}>
            {amberCount} {isEs ? 'Ámbar' : isAr ? 'معتدل' : 'Amber'}
          </span>
          <span style={{ color: '#c5221f', backgroundColor: '#fce8e6', padding: '1px 6px', borderRadius: '4px' }}>
            {redCount} {isEs ? 'Evitados' : isAr ? 'تجنب' : 'Avoided'}
          </span>
        </div>

        {topTrigger && (
          <div style={{ marginTop: '4px', fontSize: '0.67rem', color: '#5f6368', display: 'flex', alignItems: 'center', gap: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <ShieldAlert size={11} color="#b06000" style={{ flexShrink: 0 }} />
            <span>
              {isEs ? 'Disparador más frecuente:' : isAr ? 'أكثر محفز متكرر:' : 'Top detected trigger:'}{' '}
              <strong style={{ color: '#202124' }}>{topTrigger}</strong>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
