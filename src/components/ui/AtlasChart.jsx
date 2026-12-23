'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, Download } from '@/lib/icons';
import EmptyState from '@/components/ui/EmptyState';

export const ATLAS_CHART_PALETTE = [
  '#1a73e8',
  '#0d9488',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0284c7',
  '#16a34a',
  '#5f6368',
];

export const ATLAS_CHART_TOOLTIP = {
  backgroundColor: '#202124',
  borderWidth: 0,
  textStyle: { color: '#ffffff', fontSize: 12 },
  extraCssText: 'box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22); border-radius: 6px;',
};

function mergeGcpDefaults(option) {
  if (!option || typeof option !== 'object') return {};
  return {
    color: ATLAS_CHART_PALETTE,
    textStyle: {
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      color: '#5f6368',
    },
    ...option,
    tooltip:
      option.tooltip === false
        ? { show: false }
        : {
            ...ATLAS_CHART_TOOLTIP,
            ...(option.tooltip || {}),
          },
  };
}

/**
 * AtlasChart — Unified Apache ECharts 6 primitive for Atlas.
 * Lazy-imports `echarts` client-side only with zero SSR bundle impact.
 */
export default function AtlasChart({
  option,
  height = 260,
  title,
  subtitle,
  badge,
  loading = false,
  isEmpty = false,
  emptyTitle = 'No chart data',
  emptySubtitle = 'Data will appear here once records are available.',
  showExport = false,
  exportFilename = 'atlas-chart',
  headerActions = null,
  bare = false,
  renderer = 'svg',
  className = '',
  style = {},
}) {
  const containerRef = useRef(null);
  const chartInstanceRef = useRef(null);
  const [chartReady, setChartReady] = useState(false);

  const mergedOption = useMemo(() => mergeGcpDefaults(option), [option]);

  useEffect(() => {
    if (loading || isEmpty || !containerRef.current) return undefined;
    let cancelled = false;
    let resizeObserver = null;

    async function init() {
      const echarts = await import('echarts');
      if (cancelled || !containerRef.current) return;

      const chart = echarts.init(containerRef.current, null, { renderer });
      chartInstanceRef.current = chart;
      setChartReady(true);

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          chart.resize();
        });
        resizeObserver.observe(containerRef.current);
      }
    }

    init();

    return () => {
      cancelled = true;
      setChartReady(false);
      if (resizeObserver) resizeObserver.disconnect();
      if (chartInstanceRef.current) {
        chartInstanceRef.current.dispose();
        chartInstanceRef.current = null;
      }
    };
  }, [loading, isEmpty, renderer]);

  useEffect(() => {
    if (!chartReady || !chartInstanceRef.current || loading || isEmpty) return;
    chartInstanceRef.current.setOption(mergedOption, { notMerge: true });
  }, [chartReady, mergedOption, loading, isEmpty]);

  const handleExport = () => {
    if (!chartInstanceRef.current) return;
    const type = renderer === 'canvas' ? 'png' : 'svg';
    const dataUrl = chartInstanceRef.current.getDataURL({
      type,
      pixelRatio: 2,
      backgroundColor: '#ffffff',
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    const safeName = String(exportFilename || title || 'atlas-chart')
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, '-')
      .replace(/^-+|-+$/g, '');
    link.download = `${safeName || 'atlas-chart'}.${type}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const resolvedHeight = typeof height === 'number' ? `${height}px` : height;

  const body = loading ? (
    <div
      role="status"
      aria-label="Loading chart"
      style={{
        width: '100%',
        height: resolvedHeight,
        borderRadius: '6px',
        background: 'linear-gradient(90deg, #f1f3f4 25%, #e8eaed 50%, #f1f3f4 75%)',
        backgroundSize: '200% 100%',
        animation: 'pulse 1.5s ease-in-out infinite',
      }}
    />
  ) : isEmpty ? (
    <div style={{ minHeight: resolvedHeight, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <EmptyState icon={BarChart3} title={emptyTitle} subtitle={emptySubtitle} compact />
    </div>
  ) : (
    <div ref={containerRef} style={{ width: '100%', height: resolvedHeight }} />
  );

  if (bare) {
    return (
      <div className={className} style={{ width: '100%', ...style }}>
        {body}
      </div>
    );
  }

  const hasHeader = Boolean(title || subtitle || badge || showExport || headerActions);

  return (
    <div
      className={`gcp-card ${className}`.trim()}
      style={{
        padding: '0.875rem 1rem',
        border: '1px solid var(--gcp-hairline, #dadce0)',
        borderRadius: 'var(--gcp-radius-card, 8px)',
        background: '#ffffff',
        ...style,
      }}
    >
      {hasHeader && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginBottom: '0.625rem',
          }}
        >
          <div style={{ minWidth: 0 }}>
            {title && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  flexWrap: 'wrap',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  color: '#202124',
                }}
              >
                <span>{title}</span>
                {badge ? (
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      padding: '0.1rem 0.45rem',
                      borderRadius: '999px',
                      background: '#e8f0fe',
                      color: '#1a73e8',
                    }}
                  >
                    {badge}
                  </span>
                ) : null}
              </div>
            )}
            {subtitle && (
              <div style={{ fontSize: '0.75rem', color: '#5f6368', marginTop: '0.125rem' }}>
                {subtitle}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexShrink: 0 }}>
            {headerActions}
            {showExport && !loading && !isEmpty && (
              <button
                type="button"
                className="gcp-btn-secondary gcp-primitive"
                onClick={handleExport}
                style={{
                  fontSize: '0.75rem',
                  padding: '0.25rem 0.6rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.3rem',
                }}
                title={`Export ${renderer === 'canvas' ? 'PNG' : 'SVG'}`}
              >
                <Download size={12} />
                Export {renderer === 'canvas' ? 'PNG' : 'SVG'}
              </button>
            )}
          </div>
        </div>
      )}
      {body}
    </div>
  );
}
