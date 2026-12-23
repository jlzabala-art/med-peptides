'use client';

import React, { useMemo, useState } from 'react';
import { TrendingUp } from '@/lib/icons';
import AtlasChart from '@/components/ui/AtlasChart';

const DEFAULT_7D = [
  { name: 'Mon', consultations: 4, protocols: 2 },
  { name: 'Tue', consultations: 6, protocols: 3 },
  { name: 'Wed', consultations: 5, protocols: 5 },
  { name: 'Thu', consultations: 8, protocols: 6 },
  { name: 'Fri', consultations: 3, protocols: 2 },
  { name: 'Sat', consultations: 2, protocols: 1 },
  { name: 'Sun', consultations: 1, protocols: 0 },
];

export default function ClinicalThroughputChart({ data }) {
  const [range, setRange] = useState('7d');

  const chartData = useMemo(() => {
    const base = Array.isArray(data) && data.length > 0 ? data : DEFAULT_7D;
    if (range === '7d' && base.length > 7) {
      return base.slice(-7);
    }
    return base;
  }, [data, range]);

  const option = useMemo(
    () => ({
      grid: { left: 32, right: 16, top: 28, bottom: 26 },
      tooltip: { trigger: 'axis' },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 11, color: '#5f6368' },
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: chartData.map((d) => d.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#5f6368', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#5f6368', fontSize: 11 },
        splitLine: { lineStyle: { type: 'dashed', color: '#e2e8f0' } },
      },
      series: [
        {
          name: 'Consultations',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          itemStyle: { color: '#1a73e8' },
          lineStyle: { width: 2.5, color: '#1a73e8' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(26, 115, 232, 0.28)' },
                { offset: 1, color: 'rgba(26, 115, 232, 0.0)' },
              ],
            },
          },
          data: chartData.map((d) => Number(d.consultations || 0)),
        },
        {
          name: 'Protocols Issued',
          type: 'line',
          smooth: true,
          symbolSize: 6,
          itemStyle: { color: '#0d9488' },
          lineStyle: { width: 2.5, color: '#0d9488' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(13, 148, 136, 0.25)' },
                { offset: 1, color: 'rgba(13, 148, 136, 0.0)' },
              ],
            },
          },
          data: chartData.map((d) => Number(d.protocols || 0)),
        },
      ],
    }),
    [chartData]
  );

  return (
    <div
      className="card"
      style={{
        padding: '1.5rem',
        background: 'white',
        borderRadius: '16px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
        border: '1px solid #e2e8f0',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '0.75rem',
          flexWrap: 'wrap',
          marginBottom: '1rem',
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: '1.1rem',
            color: '#0f172a',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <TrendingUp size={18} color="var(--primary, #1a73e8)" /> Clinical Throughput
        </h3>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          aria-label="Clinical throughput window"
          style={{
            padding: '0.4rem 0.75rem',
            borderRadius: '8px',
            border: '1px solid #e2e8f0',
            background: '#f8fafc',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#475569',
            outline: 'none',
          }}
        >
          <option value="7d">Last 7 Days</option>
          <option value="month">This Month</option>
        </select>
      </div>
      <div style={{ flex: 1, width: '100%', minHeight: '240px' }}>
        <AtlasChart bare option={option} height={240} />
      </div>
    </div>
  );
}
