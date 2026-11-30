'use client';

import React from 'react';
import { addDaysToDate } from '../../../constants/labelDateRules.js';

/**
 * Unified YYYY-MM-DD date formatter for native <input type="date"> pickers.
 */
export function getFormattedDate(d = new Date()) {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${year}-${month}-${day}`;
}

export function toIsoDateInput(raw) {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const ddmmyyyy = s.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
  if (ddmmyyyy) return `${ddmmyyyy[3]}-${ddmmyyyy[2]}-${ddmmyyyy[1]}`;
  return '';
}

export function getOffsetDate(days, baseDateStr = null) {
  if (baseDateStr) {
    return addDaysToDate(baseDateStr, days);
  }
  const d = new Date();
  d.setDate(d.getDate() + days);
  return getFormattedDate(d);
}

export function generateAutoLot(code) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const cleanCode = String(code || '01').replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase();
  return `LOT-${year}${month}${day}-${cleanCode || 'A1'}`;
}

export function FontLegibilityPill({ pt = 0, isEs = false, compact = false, threshold = 4.0 }) {
  const isAlarm = pt < threshold;
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        padding: compact ? '1px 6px' : '2px 8px',
        borderRadius: '4px',
        fontSize: compact ? '0.65rem' : '0.68rem',
        fontWeight: 700,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        background: isAlarm ? '#fef2f2' : '#f0fdf4',
        border: `1px solid ${isAlarm ? '#f87171' : '#86efac'}`,
        color: isAlarm ? '#dc2626' : '#15803d',
        boxShadow: isAlarm ? '0 1px 3px rgba(220,38,38,0.18)' : 'none',
        whiteSpace: 'nowrap',
        transition: 'all 0.2s ease'
      }}
      title={
        isAlarm
          ? (isEs ? `⚠️ Alarma de Legibilidad: ${pt} pt es menor que el mínimo normativo de ${threshold} pt.` : `⚠️ Legibility Alarm: ${pt} pt is below the ${threshold} pt regulatory threshold.`)
          : (isEs ? `✓ ${pt} pt cumple estándar farmacéutico (≥ ${threshold} pt)` : `✓ ${pt} pt meets pharmaceutical standard (≥ ${threshold} pt)`)
      }
    >
      <span>{isAlarm ? '⚠️' : '✓'}</span>
      <span>{pt} pt</span>
      <span style={{ opacity: 0.85, fontWeight: 600 }}>
        {isAlarm ? (isEs ? `· < ${threshold} pt` : `· < ${threshold} pt`) : (isEs ? '· Legible' : '· Legible')}
      </span>
    </span>
  );
}
