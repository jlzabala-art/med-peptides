'use client';

import React from 'react';
import {
  BadgeCheck,
  Building2,
  Coins,
  FileText,
  Package,
  Percent,
  ShieldCheck,
  Sliders,
  Sparkles,
  TrendingUp,
} from 'lucide-react';

function KpiCard({ icon: Icon, iconWrapClass, label, value, valueClass = '', sub }) {
  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #dadce0',
        borderRadius: '8px',
        padding: '8px 11px',
        boxShadow: '0 1px 2px rgba(60, 64, 67, 0.05)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '3px',
        minWidth: 0,
        boxSizing: 'border-box',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px', minWidth: 0 }}>
        <span
          className={iconWrapClass}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '18px',
            height: '18px',
            borderRadius: '4px',
            flexShrink: 0,
          }}
        >
          <Icon size={12} />
        </span>
        <span
          style={{
            fontSize: '0.66rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em',
            color: '#5f6368',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={label}
        >
          {label}
        </span>
      </div>
      <div
        className={valueClass}
        style={{
          fontSize: '1.02rem',
          fontWeight: 800,
          lineHeight: 1.25,
          color: '#0f172a',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
        title={String(value || '')}
      >
        {value}
      </div>
      <div
        style={{
          fontSize: '0.68rem',
          color: '#64748b',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
        title={sub}
      >
        {sub}
      </div>
    </div>
  );
}

export default function PricingKpiStrip({
  isGuest,
  isClinicOrDoctor,
  isWholesaler,
  isAdmin,
  totals,
  totalCount,
  filteredCount,
  hasActiveFilters,
  scopeMode,
  setScopeMode,
  hasCustomOverrides,
  formatPrice,
  guestKpis = null,
}) {
  const isFilteredScope = scopeMode === 'filtered' && hasActiveFilters;
  const resolvedGuestKpis = Array.isArray(guestKpis) && guestKpis.length === 4 ? guestKpis : [
    {
      icon: Package,
      iconWrapClass: 'bg-blue-500/10 text-blue-500',
      label: 'Verified Portfolio',
      value: `${totals.count} SKUs`,
      valueClass: '',
      sub: 'Standardized clinical formulations',
    },
    {
      icon: Sparkles,
      iconWrapClass: 'bg-emerald-500/10 text-emerald-500',
      label: 'Public B2B Tariff',
      value: 'Wholeseller Tier',
      valueClass: 'text-emerald-600',
      sub: 'Log in for partner-specific pricing',
    },
    {
      icon: ShieldCheck,
      iconWrapClass: 'bg-teal-500/10 text-teal-500',
      label: 'Warehouse Origin',
      value: 'Dubai Free Zone',
      valueClass: 'text-teal-600',
      sub: 'Immediate GCC cold-chain delivery',
    },
    {
      icon: BadgeCheck,
      iconWrapClass: 'bg-sky-500/10 text-sky-500',
      label: 'Quality Assurance',
      value: 'EU GMP / CE',
      valueClass: 'text-sky-600',
      sub: 'Batch traceability & documentation',
    },
  ];

  return (
    <>
      {/* Rule #22: Scope Transparency & Switcher */}
      <div
        className="no-print pricing-scope-bar"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.5rem',
          marginBottom: '0.45rem',
        }}
      >
        <div
          className="pricing-scope-badge"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            fontSize: '0.75rem',
            fontWeight: 600,
            padding: '0.28rem 0.7rem',
            borderRadius: '999px',
            background: isFilteredScope ? '#eff6ff' : '#f1f5f9',
            border: isFilteredScope ? '1px solid #bfdbfe' : '1px solid #e2e8f0',
            color: isFilteredScope ? '#1d4ed8' : '#475569',
          }}
        >
          <span>
            {isFilteredScope
              ? `Matching Active Filters (${filteredCount} SKUs)`
              : `Entire Schedule (${totalCount} SKUs)`}
          </span>
        </div>

        {hasActiveFilters && (
          <div
            className="pricing-scope-switcher"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              borderRadius: '8px',
              padding: '2px',
            }}
          >
            <button
              type="button"
              onClick={() => setScopeMode('global')}
              style={{
                border: 'none',
                borderRadius: '6px',
                padding: '4px 10px',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer',
                background: scopeMode === 'global' ? '#003666' : 'transparent',
                color: scopeMode === 'global' ? '#ffffff' : '#64748b',
              }}
            >
              Entire Schedule ({totalCount})
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('filtered')}
              style={{
                border: 'none',
                borderRadius: '6px',
                padding: '4px 10px',
                fontSize: '0.74rem',
                fontWeight: 600,
                cursor: 'pointer',
                background: scopeMode === 'filtered' ? '#003666' : 'transparent',
                color: scopeMode === 'filtered' ? '#ffffff' : '#64748b',
              }}
            >
              Filtered ({filteredCount})
            </button>
          </div>
        )}
      </div>

      <section className="atlas-micro-kpi-grid no-print" style={{ marginBottom: '0.75rem' }}>
        {isGuest && (
          <>
            {resolvedGuestKpis.map((item, idx) => {
              const fallbackIcons = [Package, Sparkles, ShieldCheck, BadgeCheck];
              const fallbackWraps = [
                'bg-blue-500/10 text-blue-500',
                'bg-emerald-500/10 text-emerald-500',
                'bg-teal-500/10 text-teal-500',
                'bg-sky-500/10 text-sky-500',
              ];
              return (
                <KpiCard
                  key={item.label}
                  icon={item.icon || fallbackIcons[idx % fallbackIcons.length]}
                  iconWrapClass={item.iconWrapClass || fallbackWraps[idx % fallbackWraps.length]}
                  label={item.label}
                  value={item.value}
                  valueClass={item.valueClass || ''}
                  sub={item.sub}
                />
              );
            })}
          </>
        )}

        {!isGuest && isClinicOrDoctor && !isWholesaler && !isAdmin && (
          <>
            <KpiCard
              icon={BadgeCheck}
              iconWrapClass="bg-emerald-500/10 text-emerald-500"
              label="Active Pricing Tier"
              value="Clinic B2B"
              valueClass="text-emerald-600"
              sub="Institutional clinic & doctor tariff"
            />
            <KpiCard
              icon={Package}
              iconWrapClass="bg-blue-500/10 text-blue-500"
              label="Stock Availability"
              value="100% In Stock"
              sub="Guaranteed Dubai cold-chain allocation"
            />
            <KpiCard
              icon={FileText}
              iconWrapClass="bg-indigo-500/10 text-indigo-500"
              label="Portfolio Coverage"
              value={`${totals.count} SKUs`}
              valueClass="text-indigo-600"
              sub="Standardized clinical formulations"
            />
            <KpiCard
              icon={ShieldCheck}
              iconWrapClass="bg-teal-500/10 text-teal-500"
              label="Order Minimum (MOQ)"
              value="No Clinic MOQ"
              valueClass="text-teal-600"
              sub="Unitary clinical dispensing enabled"
            />
          </>
        )}

        {!isGuest && isWholesaler && !isAdmin && (
          <>
            <KpiCard
              icon={Coins}
              iconWrapClass="bg-sky-500/10 text-sky-500"
              label="Wholesale Portfolio Basket"
              value={formatPrice(totals.totalWholesale)}
              valueClass="text-sky-600"
              sub={`Total 1-unit basket of ${totals.count} SKUs`}
            />
            <KpiCard
              icon={BadgeCheck}
              iconWrapClass="bg-emerald-500/10 text-emerald-500"
              label="Active Pricing Tier"
              value="Wholeseller B2B"
              valueClass="text-emerald-600"
              sub="Authorized partner wholesale schedule"
            />
            <KpiCard
              icon={Package}
              iconWrapClass="bg-indigo-500/10 text-indigo-500"
              label="Portfolio Coverage"
              value={`${totals.count} SKUs`}
              sub="Active formulations in this view"
            />
            <KpiCard
              icon={Building2}
              iconWrapClass="bg-blue-500/10 text-blue-500"
              label="Logistics Basis"
              value="Ex-Warehouse Dubai"
              sub="Refrigerated pallet & carton dispatch"
            />
          </>
        )}

        {isAdmin && (
          <>
            <KpiCard
              icon={Coins}
              iconWrapClass="bg-indigo-500/10 text-indigo-500"
              label="Portfolio Landed Cost"
              value={formatPrice(totals.totalLanded)}
              sub="Total CIF Dubai acquisition cost"
            />
            <KpiCard
              icon={Percent}
              iconWrapClass="bg-sky-500/10 text-sky-500"
              label="Portfolio Wholesale Revenue"
              value={formatPrice(totals.totalWholesale)}
              valueClass="text-sky-600"
              sub="Total wholesale unit basket"
            />
            <KpiCard
              icon={TrendingUp}
              iconWrapClass="bg-emerald-500/10 text-emerald-500"
              label="Aggregate Net Margin"
              value={`+${formatPrice(totals.totalMargin)}`}
              valueClass="text-emerald-600"
              sub={`${totals.avgMarginPct}% avg margin on wholesale`}
            />
            <KpiCard
              icon={Sliders}
              iconWrapClass="bg-amber-500/10 text-amber-500"
              label="Formula Overrides"
              value={hasCustomOverrides ? 'Custom Rates Active' : 'Standard Formula'}
              valueClass="text-amber-600"
              sub={hasCustomOverrides ? 'Custom inline overrides' : '+32.25% (15%+15%) Wholesale · +15% Distributor'}
            />
          </>
        )}
      </section>
    </>
  );
}
