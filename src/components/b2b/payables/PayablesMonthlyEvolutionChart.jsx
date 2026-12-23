"use client";

import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  Activity
} from '@/lib/icons';
import AtlasChart from '@/components/ui/AtlasChart';
import { formatCycleStart } from './payablesFormat';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatMonthLabel(monthStr = '') {
  const parts = String(monthStr).split('-');
  if (parts.length === 2) {
    const mIdx = parseInt(parts[1], 10) - 1;
    return `${MONTH_NAMES[mIdx] || parts[1]} '${parts[0].slice(2)}`;
  }
  return monthStr;
}

export default function PayablesMonthlyEvolutionChart({ monthlyEvolution = [], currency = 'AED', lang = 'en', cycleStartDate }) {
  const [isOpen, setIsOpen] = useState(true);

  const cycleMonthStr = (cycleStartDate || '2026-11-01').slice(0, 7);
  const visibleEvolution = useMemo(() => {
    const filtered = (monthlyEvolution || []).filter((m) => (m.month || '') >= cycleMonthStr);
    return filtered.length > 0 ? filtered : monthlyEvolution;
  }, [monthlyEvolution, cycleMonthStr]);

  const totalContractedAll = useMemo(
    () => visibleEvolution.reduce((acc, m) => acc + (m.total || 0), 0),
    [visibleEvolution]
  );
  const totalPaidAll = useMemo(
    () => visibleEvolution.reduce((acc, m) => acc + (m.paid || 0), 0),
    [visibleEvolution]
  );
  const totalPendingAll = useMemo(
    () => visibleEvolution.reduce((acc, m) => acc + (m.pending || 0), 0),
    [visibleEvolution]
  );

  const paidPercent = totalContractedAll > 0 ? (totalPaidAll / totalContractedAll) * 100 : 100;

  const option = useMemo(() => {
    const labels = visibleEvolution.map((item) =>
      item.isCurrentCycle ? `${formatMonthLabel(item.month)} ★` : formatMonthLabel(item.month)
    );
    const settledLabel = lang === 'es' ? 'Pagado' : 'Settled';
    const pendingLabel = lang === 'es' ? 'Pendiente' : 'Pending';

    return {
      grid: { left: 56, right: 18, top: 28, bottom: 30 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) =>
          `${Number(val || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`,
      },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 11, color: '#5f6368' },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: '#cbd5e1' } },
        axisLabel: { color: '#64748b', fontSize: 11, fontWeight: 600 },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#64748b',
          fontSize: 11,
          formatter: (v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : `${v}`),
        },
        splitLine: { lineStyle: { color: '#f1f5f9' } },
      },
      series: [
        {
          name: settledLabel,
          type: 'bar',
          stack: 'payables',
          barMaxWidth: 42,
          itemStyle: { color: '#16a34a' },
          data: visibleEvolution.map((m) => Number((m.paid || 0).toFixed(2))),
        },
        {
          name: pendingLabel,
          type: 'bar',
          stack: 'payables',
          barMaxWidth: 42,
          itemStyle: { color: '#ea580c', borderRadius: [4, 4, 0, 0] },
          data: visibleEvolution.map((m) => Number((m.pending || 0).toFixed(2))),
        },
      ],
    };
  }, [visibleEvolution, currency, lang]);

  if (!visibleEvolution || visibleEvolution.length === 0) return null;

  return (
    <div style={{
      backgroundColor: '#ffffff',
      borderRadius: '10px',
      border: '1px solid #e2e8f0',
      marginBottom: '1.5rem',
      overflow: 'hidden',
      boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
    }}>
      {/* Header bar */}
      <div style={{
        padding: '12px 18px',
        backgroundColor: '#f8fafc',
        borderBottom: '1px solid #e2e8f0',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '10px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '28px', height: '28px', borderRadius: '6px', backgroundColor: '#e0f2fe', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Activity size={16} color="#0284c7" />
          </div>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 800, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>{lang === 'es' ? 'Evolución Mensual de Contratación y Estado de Liquidación' : 'Monthly Procurement & Settlement Evolution'}</span>
              <span style={{ fontSize: '0.70rem', fontWeight: 700, color: paidPercent >= 90 ? '#16a34a' : '#ea580c', backgroundColor: paidPercent >= 90 ? '#dcfce7' : '#ffedd5', padding: '1px 7px', borderRadius: '4px' }}>
                {paidPercent.toFixed(1)}% {lang === 'es' ? 'Liquidado' : 'Settled'}
              </span>
            </div>
            <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '1px' }}>
              {lang === 'es'
                ? `Ciclo de facturación activo auditado en Zoho Books · Desde el ${formatCycleStart(cycleStartDate, lang)}`
                : `Active billing cycle audit from Zoho Books · Starting ${formatCycleStart(cycleStartDate, lang)}`}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '0.72rem' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#16a34a' }} />
              <strong style={{ color: '#16a34a' }}>{lang === 'es' ? 'Pagado' : 'Settled'}</strong> ({totalPaidAll.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '2px', backgroundColor: '#ea580c' }} />
              <strong style={{ color: '#ea580c' }}>{lang === 'es' ? 'Pendiente' : 'Pending'}</strong> ({totalPendingAll.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {currency})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            style={{
              background: 'none',
              border: '1px solid #cbd5e1',
              borderRadius: '4px',
              padding: '4px 8px',
              fontSize: '0.72rem',
              fontWeight: 650,
              color: '#475569',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            {isOpen ? (lang === 'es' ? 'Ocultar' : 'Collapse') : (lang === 'es' ? 'Mostrar' : 'Expand')}
            <ChevronDown size={13} style={{ transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }} />
          </button>
        </div>
      </div>

      {isOpen && (
        <div style={{ padding: '14px 18px' }}>
          <AtlasChart bare option={option} height={220} />
        </div>
      )}
    </div>
  );
}
