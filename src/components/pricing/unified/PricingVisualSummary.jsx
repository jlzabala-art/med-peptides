'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp } from '@/lib/icons';
import { MACRO_CATEGORIES } from '@/hooks/pricing/usePriceSchedulesData';

const PALETTE = ['#1a73e8', '#0d9488', '#7c3aed', '#d97706', '#0284c7', '#64748b'];

/**
 * PricingVisualSummary — Compact, collapsible GCP-style 2-chart band
 * ─────────────────────────────────────────────────────────────────────────────
 * - Overview mode: SKU distribution by category + currency breakdown.
 * - Detail mode: Stock / cold-chain readiness + commercial tier waterfall.
 */
export default function PricingVisualSummary({
  selectedGroup = null,
  schedules = [],
  skuStats = null,
  isAdmin = false,
  formatPrice,
  lang = 'en',
}) {
  const isEs = lang === 'es';
  const [collapsed, setCollapsed] = useState(false);

  // Overview Mode Data
  const overviewData = useMemo(() => {
    if (selectedGroup) return null;
    const cats = MACRO_CATEGORIES.filter((c) => c.id !== 'all').map((cat, idx) => {
      const skus = schedules
        .filter((s) => cat.groupIds?.includes(s.id))
        .reduce((acc, s) => acc + (s.skuCount || 0), 0);
      return {
        id: cat.id,
        label: isEs && cat.labelEs ? cat.labelEs : cat.label,
        value: skus,
        color: PALETTE[idx % PALETTE.length],
      };
    }).filter((c) => c.value > 0);
    const totalSkus = cats.reduce((a, b) => a + b.value, 0) || 1;

    const currencies = ['EUR', 'USD', 'AED'].map((cur, idx) => {
      const list = schedules.filter((s) => s.currency === cur);
      return {
        cur,
        count: list.length,
        skus: list.reduce((a, s) => a + (s.skuCount || 0), 0),
        color: ['#1a73e8', '#0d9488', '#d97706'][idx],
      };
    });
    const maxCurSkus = Math.max(...currencies.map((c) => c.skus), 1);

    return { cats, totalSkus, currencies, maxCurSkus };
  }, [selectedGroup, schedules, isEs]);

  // Detail Mode Data
  const detailData = useMemo(() => {
    if (!selectedGroup) return null;
    const total = Math.max(Number(skuStats?.filteredCount ?? skuStats?.totalCount ?? selectedGroup.skuCount ?? 0), 0);
    const inStock = Math.min(Number(skuStats?.inStockCount ?? total), total);
    const cold = Math.min(Number(skuStats?.coldChainCount ?? 0), total);
    const onDemand = Math.max(total - inStock, 0);

    const minP = skuStats?.minPrice;
    const maxP = skuStats?.maxPrice;
    const hasPrices = minP != null && maxP != null && maxP > 0;
    const avgWholesale = hasPrices ? (minP + maxP) / 2 : 0;
    const tiers = hasPrices
      ? [
          ...(isAdmin ? [{ label: isEs ? 'Coste Base' : 'Base Cost', val: avgWholesale / 1.3225, color: '#64748b', pct: 68 }] : []),
          { label: isEs ? 'Mayorista (×1,32)' : 'Wholesale (×1.32)', val: avgWholesale, color: '#1a73e8', pct: 86 },
          { label: isEs ? 'Clínica (+45%)' : 'Clinic (+45%)', val: (avgWholesale / 1.3225) * 1.45, color: '#0d9488', pct: 100 },
        ]
      : [];

    return { total, inStock, cold, onDemand, tiers };
  }, [selectedGroup, skuStats, isAdmin, isEs]);

  return (
    <section
      aria-label={isEs ? 'Resumen visual de tarifas' : 'Visual pricing summary'}
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: 10,
        marginBottom: 14,
        overflow: 'hidden',
      }}
    >
      <button
        type="button"
        onClick={() => setCollapsed((v) => !v)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 14px',
          background: '#f8fafc',
          border: 'none',
          borderBottom: collapsed ? 'none' : '1px solid #e2e8f0',
          cursor: 'pointer',
          fontSize: '0.75rem',
          fontWeight: 700,
          color: '#334155',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <BarChart3 size={14} color="#1a73e8" />
          {selectedGroup
            ? (isEs ? `Distribución y Niveles · ${selectedGroup.label}` : `Distribution & Tiers · ${selectedGroup.label}`)
            : (isEs ? 'Distribución del Catálogo B2B' : 'B2B Catalog Distribution')}
        </span>
        {collapsed ? <ChevronDown size={14} color="#64748b" /> : <ChevronUp size={14} color="#64748b" />}
      </button>

      {!collapsed && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 16,
            padding: '12px 16px',
          }}
        >
          {overviewData ? (
            <>
              {/* Chart 1: SKUs by Category */}
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {isEs ? 'SKUs por Categoría' : 'SKUs by Category'}
                </div>
                <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', background: '#f1f5f9', marginBottom: 10 }}>
                  {overviewData.cats.map((c) => (
                    <div
                      key={c.id}
                      title={`${c.label}: ${c.value} SKUs`}
                      style={{ width: `${(c.value / overviewData.totalSkus) * 100}%`, background: c.color }}
                    />
                  ))}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 12px' }}>
                  {overviewData.cats.map((c) => (
                    <span key={c.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', color: '#475569' }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: c.color, flexShrink: 0 }} />
                      <span>{c.label}</span>
                      <strong style={{ color: '#0f172a' }}>{c.value}</strong>
                    </span>
                  ))}
                </div>
              </div>

              {/* Chart 2: Schedules & SKUs by Currency */}
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {isEs ? 'Cobertura por Divisa' : 'Coverage by Currency'}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {overviewData.currencies.map((c) => (
                    <div key={c.cur} style={{ display: 'grid', gridTemplateColumns: '46px 1fr 78px', alignItems: 'center', gap: 8, fontSize: '0.74rem' }}>
                      <strong style={{ color: '#0f172a' }}>{c.cur}</strong>
                      <div style={{ height: 8, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                        <div style={{ width: `${(c.skus / overviewData.maxCurSkus) * 100}%`, height: '100%', background: c.color, borderRadius: 999 }} />
                      </div>
                      <span style={{ color: '#64748b', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {c.skus} SKUs · {c.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : detailData ? (
            <>
              {/* Detail Chart 1: Stock & Cold Chain */}
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {isEs ? 'Disponibilidad y Cadena de Frío' : 'Availability & Cold Chain'}
                </div>
                <div style={{ display: 'flex', height: 10, borderRadius: 999, overflow: 'hidden', background: '#f1f5f9', marginBottom: 10 }}>
                  {detailData.total > 0 && (
                    <>
                      <div
                        title={`${isEs ? 'En stock' : 'In stock'}: ${detailData.inStock}`}
                        style={{ width: `${(detailData.inStock / detailData.total) * 100}%`, background: '#16a34a' }}
                      />
                      {detailData.onDemand > 0 && (
                        <div
                          title={`${isEs ? 'Bajo pedido' : 'On demand'}: ${detailData.onDemand}`}
                          style={{ width: `${(detailData.onDemand / detailData.total) * 100}%`, background: '#d97706' }}
                        />
                      )}
                    </>
                  )}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 14px', fontSize: '0.74rem', color: '#475569' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: '#16a34a' }} />
                    {isEs ? 'En stock' : 'In stock'}: <strong>{detailData.inStock}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: '#d97706' }} />
                    {isEs ? 'Bajo pedido' : 'On demand'}: <strong>{detailData.onDemand}</strong>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 2, background: '#0284c7' }} />
                    {isEs ? 'Frío 2–8°C' : 'Cold 2–8°C'}: <strong>{detailData.cold}</strong>
                  </span>
                </div>
              </div>

              {/* Detail Chart 2: Commercial Tier Waterfall */}
              <div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  {isEs ? 'Comparativa Media por Nivel' : 'Average Tier Comparison'} ({selectedGroup.currency})
                </div>
                {detailData.tiers.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {detailData.tiers.map((t) => (
                      <div key={t.label} style={{ display: 'grid', gridTemplateColumns: '115px 1fr 70px', alignItems: 'center', gap: 8, fontSize: '0.73rem' }}>
                        <span style={{ color: '#475569', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.label}</span>
                        <div style={{ height: 8, borderRadius: 999, background: '#f1f5f9', overflow: 'hidden' }}>
                          <div style={{ width: `${t.pct}%`, height: '100%', background: t.color, borderRadius: 999 }} />
                        </div>
                        <strong style={{ color: '#0f172a', textAlign: 'right' }}>
                          {formatPrice ? formatPrice(t.val, selectedGroup.currency) : `${t.val.toFixed(2)} ${selectedGroup.currency}`}
                        </strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                    {isEs ? 'Selecciona un catálogo con precios activos para ver la comparativa.' : 'Select a catalog with active pricing to view tier comparison.'}
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      )}
    </section>
  );
}
