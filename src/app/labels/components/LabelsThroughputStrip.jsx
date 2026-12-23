'use client';

import React, { useMemo, useState } from 'react';
import { Activity, ChevronDown } from '@/lib/icons';
import AtlasChart from '@/components/ui/AtlasChart';
import {
  buildLabelsQueueBreakdown,
  buildLabelsThroughputSeries,
} from '@/app/labels/utils/throughputStats';

const WINDOW_OPTIONS = [
  { value: 7, label: '7D' },
  { value: 14, label: '14D' },
  { value: 30, label: '30D' },
];

export default function LabelsThroughputStrip({ prescriptions = [], tabCounts = null }) {
  const [expanded, setExpanded] = useState(false);
  const [daysWindow, setDaysWindow] = useState(14);

  const series = useMemo(
    () => buildLabelsThroughputSeries(prescriptions, daysWindow),
    [prescriptions, daysWindow]
  );

  const breakdown = useMemo(
    () => buildLabelsQueueBreakdown(prescriptions, tabCounts),
    [prescriptions, tabCounts]
  );

  const totalPrintedWindow = useMemo(
    () => series.printed.reduce((acc, v) => acc + v, 0),
    [series]
  );
  const totalUnprintedWindow = useMemo(
    () => series.unprinted.reduce((acc, v) => acc + v, 0),
    [series]
  );

  const barOption = useMemo(
    () => ({
      grid: { left: 36, right: 16, top: 28, bottom: 28 },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      legend: {
        top: 0,
        right: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 11, color: '#5f6368' },
      },
      xAxis: {
        type: 'category',
        data: series.labels,
        axisLine: { lineStyle: { color: '#dadce0' } },
        axisLabel: { color: '#5f6368', fontSize: 10 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#5f6368', fontSize: 10 },
        splitLine: { lineStyle: { color: '#f1f3f4' } },
      },
      series: [
        {
          name: 'Printed',
          type: 'bar',
          stack: 'queue',
          barMaxWidth: 18,
          itemStyle: { color: '#16a34a', borderRadius: [0, 0, 0, 0] },
          data: series.printed,
        },
        {
          name: 'Unprinted / Pending',
          type: 'bar',
          stack: 'queue',
          barMaxWidth: 18,
          itemStyle: { color: '#d97706', borderRadius: [3, 3, 0, 0] },
          data: series.unprinted,
        },
      ],
    }),
    [series]
  );

  const donutOption = useMemo(
    () => ({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: {
        bottom: 0,
        itemWidth: 10,
        itemHeight: 10,
        textStyle: { fontSize: 11, color: '#5f6368' },
      },
      series: [
        {
          name: 'Queue Status',
          type: 'pie',
          radius: ['48%', '72%'],
          center: ['50%', '43%'],
          avoidLabelOverlap: true,
          label: { show: false },
          data: breakdown.map((item) => ({
            name: item.name,
            value: item.value,
            itemStyle: { color: item.color },
          })),
        },
      ],
    }),
    [breakdown]
  );

  const hasAnyBreakdown = breakdown.some((b) => b.value > 0);

  return (
    <div
      style={{
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: '8px',
        background: '#ffffff',
        marginBottom: '0.875rem',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.75rem',
          padding: '0.55rem 0.875rem',
          background: '#f8fafc',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.5rem',
            background: 'none',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            color: '#202124',
            fontSize: '0.8125rem',
            fontWeight: 600,
          }}
        >
          <Activity size={15} color="#1a73e8" />
          <span>Queue Telemetry</span>
          <span
            style={{
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#16a34a',
              background: '#f0fdf4',
              border: '1px solid #bbf7d0',
              borderRadius: '999px',
              padding: '0.1rem 0.5rem',
            }}
          >
            {totalPrintedWindow} printed · {totalUnprintedWindow} pending ({daysWindow}d)
          </span>
          <ChevronDown
            size={14}
            color="#5f6368"
            style={{
              transform: expanded ? 'rotate(180deg)' : 'none',
              transition: 'transform 0.15s ease',
            }}
          />
        </button>

        {expanded && (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
            {WINDOW_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDaysWindow(opt.value)}
                className={daysWindow === opt.value ? 'gcp-btn-primary gcp-primitive' : 'gcp-btn-secondary gcp-primitive'}
                style={{ fontSize: '0.72rem', padding: '0.2rem 0.55rem' }}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {expanded && (
        <div
          style={{
            padding: '0.875rem',
            borderTop: '1px solid var(--gcp-hairline, #dadce0)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '0.875rem',
          }}
        >
          <div style={{ gridColumn: 'span 1' }}>
            <AtlasChart
              title={`Daily Label Throughput (${daysWindow} Days)`}
              subtitle="Printed vs unprinted prescriptions by ingestion/print date"
              option={barOption}
              height={220}
              isEmpty={totalPrintedWindow === 0 && totalUnprintedWindow === 0}
              emptyTitle="No throughput activity"
              emptySubtitle="No prescriptions recorded in this date window."
              showExport
              exportFilename={`labels-throughput-${daysWindow}d`}
            />
          </div>
          <div>
            <AtlasChart
              title="Queue Status Breakdown"
              subtitle="Live worklist distribution"
              option={donutOption}
              height={220}
              isEmpty={!hasAnyBreakdown}
              emptyTitle="Queue is empty"
              emptySubtitle="Prescriptions will appear here as they are queued."
            />
          </div>
        </div>
      )}
    </div>
  );
}
