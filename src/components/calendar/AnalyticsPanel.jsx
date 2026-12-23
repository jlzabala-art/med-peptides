"use client";

import React, { useMemo } from 'react';
import AtlasChart from '@/components/ui/AtlasChart';

const COLORS = ['#3182ce', '#38a169', '#d69e2e', '#e53e3e', '#6b46c1', '#ed8936'];

export default function AnalyticsPanel({ events }) {
  const total = events?.length || 0;
  const upcoming = events?.filter((e) => new Date(e.start) > new Date()).length || 0;
  const past = total - upcoming;

  const typeData = useMemo(() => {
    const map = {};
    events?.forEach((e) => {
      const type = e.extendedProps?.type || 'default';
      map[type] = (map[type] || 0) + 1;
    });
    return Object.entries(map).map(([type, count]) => ({ name: type, value: count }));
  }, [events]);

  const monthData = useMemo(() => {
    const now = new Date();
    const months = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short', year: 'numeric' });
      months.push({ month: key, count: 0 });
    }
    events?.forEach((e) => {
      const date = new Date(e.start);
      const key = date.toLocaleString('default', { month: 'short', year: 'numeric' });
      const entry = months.find((m) => m.month === key);
      if (entry) entry.count += 1;
    });
    return months;
  }, [events]);

  const pieOption = useMemo(
    () => ({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: { bottom: 0, textStyle: { color: '#cbd5e1', fontSize: 11 } },
      series: [
        {
          name: 'Event Types',
          type: 'pie',
          radius: ['42%', '70%'],
          center: ['50%', '43%'],
          label: { show: false },
          data: typeData.map((d, idx) => ({
            name: d.name,
            value: d.value,
            itemStyle: { color: COLORS[idx % COLORS.length] },
          })),
        },
      ],
    }),
    [typeData]
  );

  const lineOption = useMemo(
    () => ({
      grid: { left: 40, right: 20, top: 20, bottom: 32 },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: monthData.map((m) => m.month),
        axisLine: { lineStyle: { color: 'rgba(255,255,255,0.2)' } },
        axisLabel: { color: '#cbd5e1', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#cbd5e1', fontSize: 10 },
        splitLine: { lineStyle: { type: 'dashed', color: 'rgba(255,255,255,0.12)' } },
      },
      series: [
        {
          name: 'Events',
          type: 'line',
          smooth: true,
          symbolSize: 7,
          itemStyle: { color: '#38bdf8' },
          lineStyle: { width: 2.5, color: '#38bdf8' },
          data: monthData.map((m) => m.count),
        },
      ],
    }),
    [monthData]
  );

  return (
    <div className="analytics-panel glass-panel" style={{ padding: '1.5rem', borderRadius: '16px', color: '#f8fafc', marginBottom: '1.5rem' }}>
      <h3 style={{ marginTop: 0, marginBottom: '1rem', fontWeight: 600 }}>Calendar Insights</h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '1rem' }}>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Total Events</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{total}</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Upcoming</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--event-color-shipping)' }}>{upcoming}</div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.05)', padding: '1rem', borderRadius: '8px' }}>
          <div style={{ fontSize: '0.8rem', color: '#cbd5e1' }}>Past</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--event-color-prescription)' }}>{past}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
        <div>
          <h4 style={{ margin: '0 0 0.5rem' }}>Event Types</h4>
          <AtlasChart bare option={pieOption} height={240} isEmpty={typeData.length === 0} />
        </div>
        <div>
          <h4 style={{ margin: '0 0 0.5rem' }}>Events Over Last 12 Months</h4>
          <AtlasChart bare option={lineOption} height={240} />
        </div>
      </div>
    </div>
  );
}
