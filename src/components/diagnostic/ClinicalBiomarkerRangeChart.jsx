'use client';

import React, { useMemo } from 'react';
import AtlasChart from '@/components/ui/AtlasChart';

/**
 * ClinicalBiomarkerRangeChart — Apache ECharts SVG biomarker trend & clinical range chart.
 * Backed by the unified lazy-loaded <AtlasChart /> primitive.
 */
export default function ClinicalBiomarkerRangeChart({
  title = 'Biomarker Trend',
  unit = '',
  dataPoints = [], // [{ date: '2026-09-01', value: 34 }, ...]
  optimalRange = null, // [min, max]
  borderlineRange = null, // [min, max]
  height = 260,
}) {
  const safePoints = Array.isArray(dataPoints) ? dataPoints : [];

  const option = useMemo(() => {
    const markAreas = [];
    if (Array.isArray(borderlineRange) && borderlineRange.length === 2) {
      markAreas.push([
        { yAxis: borderlineRange[0], itemStyle: { color: 'rgba(217, 119, 6, 0.08)' } },
        { yAxis: borderlineRange[1] },
      ]);
    }
    if (Array.isArray(optimalRange) && optimalRange.length === 2) {
      markAreas.push([
        { yAxis: optimalRange[0], itemStyle: { color: 'rgba(22, 163, 74, 0.12)' } },
        { yAxis: optimalRange[1] },
      ]);
    }

    return {
      grid: { left: 46, right: 20, top: 24, bottom: 28 },
      tooltip: {
        trigger: 'axis',
        valueFormatter: (val) => `${val}${unit ? ` ${unit}` : ''}`,
      },
      xAxis: {
        type: 'category',
        data: safePoints.map((d) => d.date),
        axisLine: { lineStyle: { color: '#dadce0' } },
        axisLabel: { color: '#5f6368', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#5f6368',
          fontSize: 11,
          formatter: (v) => `${v}${unit ? ` ${unit}` : ''}`,
        },
        splitLine: { lineStyle: { color: '#f1f3f4' } },
      },
      series: [
        {
          name: title,
          type: 'line',
          smooth: true,
          symbolSize: 8,
          itemStyle: { color: '#1a73e8' },
          lineStyle: { width: 2.5, color: '#1a73e8' },
          data: safePoints.map((d) => d.value),
          markArea: markAreas.length > 0 ? { silent: true, data: markAreas } : undefined,
        },
      ],
    };
  }, [title, unit, safePoints, optimalRange, borderlineRange]);

  return (
    <AtlasChart
      title={
        <span>
          {title}{' '}
          {unit ? <span style={{ color: '#5f6368', fontWeight: 400 }}>({unit})</span> : null}
        </span>
      }
      option={option}
      height={height}
      isEmpty={safePoints.length === 0}
      emptyTitle="No biomarker readings"
      emptySubtitle="Trend readings will appear once measurements are recorded."
      showExport
      exportFilename={title}
    />
  );
}
