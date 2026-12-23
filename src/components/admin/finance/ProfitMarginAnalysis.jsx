"use client";

import React, { useMemo } from 'react';
import AtlasChart from '@/components/ui/AtlasChart';

import { useProtocols } from '../../../hooks/shared/useProtocols';
import { useStaticData } from '../../../hooks/useStaticData';
import { useProducts } from '../../../hooks/admin/useProducts';
import { usePreferences } from '../../../context/PreferencesContext';
import { TrendingUp, TrendingDown, DollarSign, Activity } from '@/lib/icons';

export default function ProfitMarginAnalysis() {
  const { products } = useProducts();
  const { protocols } = useProtocols({ publicOnly: false });
  const { formatCurrency } = usePreferences();

  // Compute protocol margins dynamically
  const protocolMargins = useMemo(() => {
    if (!products.length || !protocols.length) return [];
    
    return protocols.map((protocol) => {
      const key = protocol.id || protocol.protocol_id;
      let totalCost = 0;
      let totalValue = 0; // The theoretical selling price if sold as a bundle

      // Base supplies cost per protocol (Water, Syringes, Swabs)
      totalCost += (5.00 * 2); // 2x Bacteriostatic Water
      totalCost += 12.00; // 1x Insulin Syringes
      totalCost += 4.00; // 1x Alcohol Swabs

      const blueprints = protocol.phase_blueprints || protocol.phases || [];
      blueprints.forEach(phase => {
        const drugs = phase.medications || phase.drugs || phase.compounds || [];
        drugs.forEach(drug => {
          const name = drug.product_title || drug.name || drug.compound;
          const qty = drug.dose_logic?.vials_required || drug.procurement?.vialCount || 1;
          // Find peptide price
          const matchedPeptide = peptides.find(p => p.name.toLowerCase().includes(name.toLowerCase()));
          if (matchedPeptide) {
            const sellPrice = matchedPeptide.price || 150;
            const costPrice = sellPrice * 0.4; // 40% COGS assumed in zohoCategorization
            totalCost += costPrice * qty;
            totalValue += sellPrice * qty;
          } else {
            // Fallback assumptions
            totalCost += 40 * qty;
            totalValue += 100 * qty;
          }
        });
      });

      // Bundled Selling Price (discounted 15% from total components value)
      const bundlePrice = totalValue * 0.85; 
      const grossProfit = bundlePrice - totalCost;
      const marginPercent = ((grossProfit / bundlePrice) * 100).toFixed(1);

      return {
        id: key,
        name: protocol.title || key,
        shortName: (protocol.title || key).substring(0, 15) + '...',
        totalCost,
        bundlePrice,
        grossProfit,
        marginPercent: parseFloat(marginPercent)
      };
    }).sort((a, b) => b.grossProfit - a.grossProfit);
  }, []);

  const chartData = protocolMargins.slice(0, 5);

  const marginOption = useMemo(
    () => ({
      grid: { left: 48, right: 16, top: 16, bottom: 26 },
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (val) => formatCurrency(Number(val || 0)),
      },
      xAxis: {
        type: 'category',
        data: chartData.map((d) => d.shortName),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#64748b', fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#64748b', fontSize: 11, formatter: (v) => `$${v}` },
        splitLine: { lineStyle: { type: 'dashed', color: '#e2e8f0' } },
      },
      series: [
        {
          name: 'Gross Profit',
          type: 'bar',
          barMaxWidth: 42,
          data: chartData.map((entry) => ({
            value: Number(entry.grossProfit.toFixed(2)),
            itemStyle: {
              color: entry.marginPercent >= 50 ? '#10b981' : '#f59e0b',
              borderRadius: [6, 6, 0, 0],
            },
          })),
        },
      ],
    }),
    [chartData, formatCurrency]
  );

  return (
    <div className="glass-card-premium" style={{ borderTop: '4px solid var(--success)', position: 'relative', overflow: 'hidden' }}>
      <div style={{ padding: '2rem', position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '0.75rem', margin: '0 0 0.5rem 0', color: 'var(--primary)' }}>
              <Activity style={{ width: '24px', height: '24px', color: 'var(--success)' }} />
              Protocol Profitability Analysis
            </h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', margin: 0 }}>
              Real-time gross margin calculation for Composite Items (Protocols) based on underlying component COGS.
            </p>
          </div>
        </div>

        {/* Top 5 Chart */}
        <div style={{ marginBottom: '2.5rem', background: '#f8fafc', padding: '1.5rem', borderRadius: '16px', border: '1px solid #e2e8f0' }}>
          <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.9rem', color: '#475569', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Top 5 Most Profitable Protocols</h4>
          <AtlasChart bare option={marginOption} height={220} isEmpty={chartData.length === 0} />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
          {protocolMargins.slice(0, 6).map(protocol => {
            const isHealthy = protocol.marginPercent >= 50;
            return (
              <div key={protocol.id} style={{ 
                background: 'var(--surface-raised)', 
                padding: '1.5rem', 
                borderRadius: '16px', 
                border: `1px solid ${isHealthy ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.3)'}`,
                display: 'flex', 
                flexDirection: 'column', 
                gap: '1rem',
                transition: 'transform 0.2s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h4 style={{ fontWeight: '800', color: 'var(--text-primary)', fontSize: '0.95rem', margin: 0, paddingRight: '1rem', lineHeight: 1.3 }}>
                    {protocol.name}
                  </h4>
                  <div style={{ 
                    padding: '0.35rem 0.6rem', 
                    background: isHealthy ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)',
                    color: isHealthy ? 'var(--success)' : 'var(--warning)',
                    borderRadius: '8px',
                    fontWeight: 800,
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem'
                  }}>
                    {isHealthy ? <TrendingUp size={14} strokeWidth={3} /> : <TrendingDown size={14} strokeWidth={3} />}
                    {protocol.marginPercent}%
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '1rem', borderBottom: '1px dashed var(--border)' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>Bundle Price</div>
                    <div style={{ fontWeight: 800, color: 'var(--primary)', fontSize: '1.1rem' }}>{formatCurrency(protocol.bundlePrice)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>Total COGS</div>
                    <div style={{ fontWeight: 800, color: 'var(--text-secondary)', fontSize: '1.1rem' }}>{formatCurrency(protocol.totalCost)}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700, marginBottom: '0.25rem' }}>
                    Gross Profit per Kit
                  </div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, color: isHealthy ? 'var(--success)' : 'var(--warning)', display: 'flex', alignItems: 'center' }}>
                    <DollarSign size={20} strokeWidth={3} />
                    {protocol.grossProfit.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}