'use client';

import React, { useEffect, useRef } from 'react';

/**
 * ClinicalBiomarkerRangeChart — Apache ECharts SVG biomarker trend & clinical range chart.
 * Lazy-imports echarts on the client with zero SSR bundle impact.
 */
export default function ClinicalBiomarkerRangeChart({
  title = 'Biomarker Trend',
  unit = '',
  dataPoints = [], // [{ date: '2026-09-01', value: 34 }, ...]
  optimalRange = null, // [min, max]
  borderlineRange = null, // [min, max]
  height = 260,
}) {
  const chartContainerRef = useRef(null);
  const chartInstanceRef = useRef(null);

  useEffect(() => {
    if (!chartContainerRef.current) return undefined;
    let cancelled = false;
    let resizeObserver = null;

    async function initChart() {
      const echarts = await import('echarts');
      if (cancelled || !chartContainerRef.current) return;

      const chart = echarts.init(chartContainerRef.current, null, { renderer: 'svg' });
      chartInstanceRef.current = chart;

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

      chart.setOption({
        grid: { left: 46, right: 20, top: 24, bottom: 28 },
        tooltip: {
          trigger: 'axis',
          backgroundColor: '#202124',
          borderWidth: 0,
          textStyle: { color: '#ffffff', fontSize: 12 },
          valueFormatter: (val) => `${val}${unit ? ` ${unit}` : ''}`,
        },
        xAxis: {
          type: 'category',
          data: dataPoints.map((d) => d.date),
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
            data: dataPoints.map((d) => d.value),
            markArea: markAreas.length > 0 ? { silent: true, data: markAreas } : undefined,
          },
        ],
      });

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          chart.resize();
        });
        resizeObserver.observe(chartContainerRef.current);
      }
    }

    initChart();

    return () => {
      cancelled = true;
      if (resizeObserver) resizeObserver.disconnect();
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
      }
    };
  }, [title, unit, dataPoints, optimalRange, borderlineRange]);

  const handleExportSvg = () => {
    if (!chartInstanceRef.current) return;
    const svgDataUrl = chartInstanceRef.current.getDataURL({ type: 'svg' });
    const link = document.createElement('a');
    link.href = svgDataUrl;
    link.download = `${String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className="gcp-card"
      style={{
        padding: '0.875rem 1rem',
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: 'var(--gcp-radius-card, 8px)',
        background: '#ffffff',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          marginBottom: '0.5rem',
        }}
      >
        <div style={{ fontSize: '0.875rem', fontWeight: 600, color: '#202124' }}>
          {title} {unit ? <span style={{ color: '#5f6368', fontWeight: 400 }}>({unit})</span> : null}
        </div>
        <button
          type="button"
          className="gcp-btn-secondary gcp-primitive"
          onClick={handleExportSvg}
          style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
        >
          Export SVG
        </button>
      </div>
      <div ref={chartContainerRef} style={{ width: '100%', height: `${height}px` }} />
    </div>
  );
}
