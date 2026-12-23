'use client';

import React, { useMemo } from 'react';
import AtlasChart from '@/components/ui/AtlasChart';

/**
 * Parses comparison items from either:
 *  - An Array of { label, value, highlight? }
 *  - A JSON array string
 *  - A compact pipe string: "BPC-157:4.5|TB-500:72|GHK-Cu:1.0" (optional :* for highlight)
 */
export function parseComparisonItems(raw) {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => ({
        label: String(item?.label || '').trim(),
        value: Number(item?.value),
        highlight: Boolean(item?.highlight),
      }))
      .filter((item) => item.label && Number.isFinite(item.value));
  }
  if (typeof raw !== 'string') return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      return parseComparisonItems(parsed);
    } catch {
      return [];
    }
  }

  return trimmed
    .split('|')
    .map((part) => {
      const [labelPart, valPart, flagPart] = part.split(':');
      const label = String(labelPart || '').trim();
      const value = Number(valPart);
      const highlight = String(flagPart || '').trim() === '*' || String(flagPart || '').trim().toLowerCase() === 'true';
      return { label, value, highlight };
    })
    .filter((item) => item.label && Number.isFinite(item.value));
}

export default function ClinicalComparisonChart({
  title = 'Clinical Comparison',
  subtitle = '',
  unit = '',
  items = [],
  height = 240,
  orientation = 'horizontal',
}) {
  const parsedItems = useMemo(() => parseComparisonItems(items), [items]);
  const isHorizontal = orientation !== 'vertical';

  const option = useMemo(() => {
    const labels = parsedItems.map((d) => d.label);
    const data = parsedItems.map((d) => ({
      value: d.value,
      itemStyle: {
        color: d.highlight ? '#1a73e8' : '#94a3b8',
        borderRadius: isHorizontal ? [0, 4, 4, 0] : [4, 4, 0, 0],
      },
    }));

    const valueFormatter = (val) => `${val}${unit ? ` ${unit}` : ''}`;

    return {
      grid: {
        left: isHorizontal ? 120 : 48,
        right: isHorizontal ? 44 : 20,
        top: 16,
        bottom: isHorizontal ? 24 : 36,
      },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter,
      },
      xAxis: isHorizontal
        ? {
            type: 'value',
            axisLabel: {
              color: '#5f6368',
              fontSize: 11,
              formatter: (v) => `${v}${unit ? ` ${unit}` : ''}`,
            },
            splitLine: { lineStyle: { color: '#f1f3f4' } },
          }
        : {
            type: 'category',
            data: labels,
            axisLine: { lineStyle: { color: '#dadce0' } },
            axisLabel: { color: '#5f6368', fontSize: 11 },
          },
      yAxis: isHorizontal
        ? {
            type: 'category',
            data: labels,
            inverse: true,
            axisLine: { lineStyle: { color: '#dadce0' } },
            axisLabel: { color: '#202124', fontSize: 11, fontWeight: 500 },
          }
        : {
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
          type: 'bar',
          barMaxWidth: 26,
          data,
          label: {
            show: true,
            position: isHorizontal ? 'right' : 'top',
            color: '#202124',
            fontSize: 11,
            fontWeight: 600,
            formatter: ({ value }) => `${value}${unit ? ` ${unit}` : ''}`,
          },
        },
      ],
    };
  }, [parsedItems, isHorizontal, unit, title]);

  return (
    <AtlasChart
      title={
        <span>
          {title}{' '}
          {unit ? <span style={{ color: '#5f6368', fontWeight: 400 }}>({unit})</span> : null}
        </span>
      }
      subtitle={subtitle}
      option={option}
      height={height}
      isEmpty={parsedItems.length === 0}
      emptyTitle="No comparison data"
      emptySubtitle="Provide items to render the clinical comparison chart."
      showExport
      exportFilename={title}
    />
  );
}
