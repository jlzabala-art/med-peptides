"use client";

import React, { useMemo } from 'react';
import { Calendar } from '@/lib/icons';
import AtlasChart from '@/components/ui/AtlasChart';

export default function FinancePnL({ pnl2026 }) {
  const chartData = useMemo(() => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    if (Array.isArray(pnl2026) && pnl2026.length > 0) {
      return pnl2026.map((item) => ({
        name: item.name || item.month || '',
        Income: Number(item.Income || item.income || 0),
        Expenses: Number(item.Expenses || item.expenses || 0),
        Profit: Number(
          item.Profit ??
            Number(item.Income || item.income || 0) - Number(item.Expenses || item.expenses || 0)
        ),
      }));
    }

    if (pnl2026 && typeof pnl2026 === 'object' && pnl2026.months) {
      return months.map((m, idx) => {
        const monthData = pnl2026.months[m] || pnl2026.months[idx] || {};
        const income = Number(monthData.Income || monthData.income || 0);
        const expenses = Number(monthData.Expenses || monthData.expenses || 0);
        return {
          name: m,
          Income: income,
          Expenses: expenses,
          Profit: monthData.Profit ?? income - expenses,
        };
      });
    }

    return months.map((m) => ({
      name: m,
      Income: 0,
      Expenses: 0,
      Profit: 0,
    }));
  }, [pnl2026]);

  const total2026Income = chartData.reduce((acc, curr) => acc + curr.Income, 0);
  const total2026Profit = chartData.reduce((acc, curr) => acc + curr.Profit, 0);

  const option = useMemo(
    () => ({
      grid: { left: 56, right: 20, top: 32, bottom: 32 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) => `$${Number(val || 0).toLocaleString()}`,
      },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 12, color: '#5f6368' },
      },
      xAxis: {
        type: 'category',
        data: chartData.map((d) => d.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#5f6368', fontSize: 12 },
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: '#5f6368',
          fontSize: 12,
          formatter: (v) => `$${(v / 1000).toFixed(0)}k`,
        },
        splitLine: { lineStyle: { type: 'dashed', color: '#e2e8f0' } },
      },
      series: [
        {
          name: 'Income',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { color: '#10b981', borderRadius: [4, 4, 0, 0] },
          data: chartData.map((d) => d.Income),
        },
        {
          name: 'Expenses',
          type: 'bar',
          barMaxWidth: 36,
          itemStyle: { color: '#f43f5e', borderRadius: [4, 4, 0, 0] },
          data: chartData.map((d) => d.Expenses),
        },
        {
          name: 'Profit',
          type: 'line',
          smooth: true,
          symbolSize: 8,
          itemStyle: { color: '#1a73e8' },
          lineStyle: { width: 3, color: '#1a73e8' },
          data: chartData.map((d) => d.Profit),
        },
      ],
    }),
    [chartData]
  );

  return (
    <div className="anim-fade-up glass-card-premium" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <Calendar style={{ color: 'var(--success)' }} />
            2026 Profit & Loss Overview
          </h3>
          <p style={{ color: 'var(--text-muted)', margin: '0.5rem 0 0 0', fontSize: '0.875rem' }}>
            Synchronized from Zoho Books (Accrual Basis)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <div style={{ background: 'var(--surface-raised)', padding: '0.75rem 1.5rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>2026 Total Income</div>
            <div style={{ fontSize: '1.25rem', color: 'var(--success)', fontWeight: '800' }}>${total2026Income.toLocaleString()}</div>
          </div>
          <div style={{ background: 'var(--surface-raised)', padding: '0.75rem 1.5rem', borderRadius: '12px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: '600' }}>2026 Net Profit</div>
            <div style={{ fontSize: '1.25rem', color: 'var(--primary)', fontWeight: '800' }}>${total2026Profit.toLocaleString()}</div>
          </div>
        </div>
      </div>

      <div style={{ width: '100%', marginTop: '0.5rem' }}>
        <AtlasChart
          bare
          option={option}
          height={380}
        />
      </div>
    </div>
  );
}
