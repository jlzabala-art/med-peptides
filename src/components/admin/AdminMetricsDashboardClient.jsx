'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Activity from 'lucide-react/dist/esm/icons/activity';
import AlertTriangle from 'lucide-react/dist/esm/icons/alert-triangle';
import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right';
import Building2 from 'lucide-react/dist/esm/icons/building-2';
import Calendar from 'lucide-react/dist/esm/icons/calendar';
import CheckCircle2 from 'lucide-react/dist/esm/icons/check-circle-2';
import ChevronRight from 'lucide-react/dist/esm/icons/chevron-right';
import Clock from 'lucide-react/dist/esm/icons/clock';
import DollarSign from 'lucide-react/dist/esm/icons/dollar-sign';
import FileText from 'lucide-react/dist/esm/icons/file-text';
import Package from 'lucide-react/dist/esm/icons/package';
import RefreshCw from 'lucide-react/dist/esm/icons/refresh-cw';
import ShoppingCart from 'lucide-react/dist/esm/icons/shopping-cart';
import TrendingUp from 'lucide-react/dist/esm/icons/trending-up';
import UserCheck from 'lucide-react/dist/esm/icons/user-check';
import UserPlus from 'lucide-react/dist/esm/icons/user-plus';
import Users from 'lucide-react/dist/esm/icons/users';
import {
  fetchDashboardMetricsAction,
  refreshDashboardMetricsAction,
} from '../../actions/dashboardActions';
import { formatAEDtoDual } from '../../utils/currencies';
import { resolveUserDisplayName } from '../../utils/dashboardMetricsHelpers';
import notifier from '../../services/NotificationService';
import PageHeader from '../ui/PageHeader';
import StatusBadge from '../ui/StatusBadge';
import CopyableId from '../ui/CopyableId';
import EmptyState from '../ui/EmptyState';
import styles from './AdminMetricsDashboard.module.css';

const DATE_RANGES = [
  { id: '7d', short: '7d', label: 'Last 7 days' },
  { id: '30d', short: '30d', label: 'Last 30 days' },
  { id: '90d', short: '90d', label: 'Last 90 days' },
  { id: 'all', short: 'All', label: 'All time' },
];

const ROLE_PRESETS = {
  CEO: {
    label: 'Executive Overview',
    subtitle: 'Order volume, clinical review queue, fulfillment & pending accounts',
    kpis: ['revenue', 'pendingPrescriptions', 'openOrders', 'pendingApprovals'],
  },
  Finance: {
    label: 'Finance & Margin',
    subtitle: 'Currency-normalized order volume, quotation pipeline & margin readiness',
    kpis: ['revenue', 'grossProfit', 'pipelineValue', 'openQuotations'],
  },
  Clinical: {
    label: 'Clinical Ops',
    subtitle: 'Active patients, clinical protocols, Rx reviews & refill requests',
    kpis: ['activePatients', 'activeProtocols', 'pendingPrescriptions', 'dueFollowUps'],
  },
  Operations: {
    label: 'Supply & Catalog',
    subtitle: 'Order fulfillment queue, supplier RFQs, published SKUs & sourcing partners',
    kpis: ['openOrders', 'openRFQs', 'publishedProducts', 'activeSuppliers'],
  },
};

const KPI_DEFINITIONS = {
  revenue: {
    label: 'Order Volume (AED)',
    icon: DollarSign,
    bg: '#eff6ff',
    color: '#1d4ed8',
    href: '/admin/orders',
    timeScoped: true,
    format: (m) => formatAEDtoDual(m.revenue || 0),
    subtitle: (m) => `${m.ordersInPeriod || 0} orders in scope (${m.openOrders || 0} open)`,
  },
  grossProfit: {
    label: 'Gross Profit',
    icon: TrendingUp,
    bg: '#f0fdf4',
    color: '#15803d',
    href: '/admin/orders',
    timeScoped: true,
    format: (m) => (m.hasCostData && m.grossProfit != null ? formatAEDtoDual(m.grossProfit) : 'Pending cost'),
    subtitle: (m) => {
      if (!m.hasCostData || m.grossProfit == null) {
        return 'Add costTotal on orders to track margin';
      }
      const rev = Number(m.revenue || 0);
      const margin = rev > 0 ? Math.round((Number(m.grossProfit) / rev) * 100) : 0;
      return `${margin}% blended margin`;
    },
  },
  pipelineValue: {
    label: 'Quotation Pipeline',
    icon: FileText,
    bg: '#f5f3ff',
    color: '#6d28d9',
    href: '/admin/quotations',
    timeScoped: true,
    format: (m) => formatAEDtoDual(m.pipelineValue || 0),
    subtitle: (m) => `${m.openQuotations || 0} open quotations`,
  },
  openQuotations: {
    label: 'Open Quotations',
    icon: FileText,
    bg: '#fffbeb',
    color: '#b45309',
    href: '/admin/quotations',
    timeScoped: true,
    format: (m) => Number(m.openQuotations || 0).toLocaleString(),
    subtitle: () => 'Awaiting client acceptance',
  },
  openOrders: {
    label: 'Open Orders Queue',
    icon: ShoppingCart,
    bg: '#eff6ff',
    color: '#0369a1',
    href: '/admin/orders',
    timeScoped: false,
    scopeTag: 'Live Queue',
    format: (m) => Number(m.openOrders || 0).toLocaleString(),
    subtitle: () => 'Pending fulfillment or transit',
  },
  pendingApprovals: {
    label: 'Pending User Approvals',
    icon: UserCheck,
    bg: '#fef2f2',
    color: '#b91c1c',
    href: '/admin/users',
    timeScoped: false,
    scopeTag: 'Live Total',
    format: (m) => Number(m.pendingApprovals || 0).toLocaleString(),
    subtitle: (m) => `${m.activeUsersCount || 0} active accounts total`,
  },
  openRFQs: {
    label: 'Open Supplier RFQs',
    icon: Package,
    bg: '#fff7ed',
    color: '#c2410c',
    href: '/admin/rfq',
    timeScoped: false,
    scopeTag: 'Live Queue',
    format: (m) => Number(m.openRFQs || 0).toLocaleString(),
    subtitle: () => 'Sourcing requests in progress',
  },
  activePatients: {
    label: 'Active Patients',
    icon: Users,
    bg: '#f0fdfa',
    color: '#0f766e',
    href: '/admin/patients',
    timeScoped: false,
    scopeTag: 'Live Total',
    format: (m) => Number(m.activePatients || 0).toLocaleString(),
    subtitle: () => 'Approved patient accounts',
  },
  activeProtocols: {
    label: 'Active Protocols',
    icon: Activity,
    bg: '#f0fdf4',
    color: '#15803d',
    href: '/admin/protocols',
    timeScoped: false,
    scopeTag: 'Live Total',
    format: (m) => Number(m.activeProtocols || 0).toLocaleString(),
    subtitle: () => 'Published clinical regimens',
  },
  pendingPrescriptions: {
    label: 'Prescriptions Pending Review',
    icon: FileText,
    bg: '#fffbeb',
    color: '#b45309',
    href: '/admin/prescriptions',
    timeScoped: false,
    scopeTag: 'Live Queue',
    format: (m) => Number(m.pendingPrescriptions || 0).toLocaleString(),
    subtitle: () => 'Awaiting clinical sign-off',
  },
  dueFollowUps: {
    label: 'Follow-Ups Due',
    icon: Clock,
    bg: '#fef2f2',
    color: '#b91c1c',
    href: '/admin/prescriptions',
    timeScoped: false,
    scopeTag: 'Live Queue',
    format: (m) => Number(m.dueFollowUps || 0).toLocaleString(),
    subtitle: () => 'Refill requests queued',
  },
  publishedProducts: {
    label: 'Published Products',
    icon: Package,
    bg: '#f0fdf4',
    color: '#15803d',
    href: '/admin/catalog',
    timeScoped: false,
    scopeTag: 'Live Total',
    format: (m) => Number(m.publishedProducts || 0).toLocaleString(),
    subtitle: () => 'Active catalog SKUs',
  },
  activeSuppliers: {
    label: 'Active Suppliers',
    icon: Building2,
    bg: '#eff6ff',
    color: '#1d4ed8',
    href: '/admin/suppliers',
    timeScoped: false,
    scopeTag: 'Live Total',
    format: (m) => Number(m.activeSuppliers || 0).toLocaleString(),
    subtitle: () => 'Verified sourcing partners',
  },
};

function formatSyncedTime(isoString) {
  if (!isoString) return 'Just now';
  try {
    return new Date(isoString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

function formatRegistrationDate(val) {
  if (!val) return 'Recent';
  try {
    return new Date(val).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Recent';
  }
}

export default function AdminMetricsDashboardClient({
  wholesalerId = null,
  initialMetricsData = null,
}) {
  const router = useRouter();
  const [activePreset, setActivePreset] = useState('CEO');
  const [kpiScope, setKpiScope] = useState('period'); // 'period' | 'global' (Golden Rule #22)
  const [dateRange, setDateRange] = useState(
    initialMetricsData?.meta?.dateRange || '30d'
  );
  const [dashboardData, setDashboardData] = useState(
    initialMetricsData || {
      metrics: {},
      globalMetrics: {},
      priorities: [],
      recentRegistrations: [],
      meta: { dateRange: '30d', syncedAt: null, serverLatencyMs: null },
    }
  );
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isChangingScope, setIsChangingScope] = useState(false);

  // Synchronize view preset with Left Sidebar selection & URL ?view=
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const syncUrl = () => {
      const sp = new URLSearchParams(window.location.search);
      const v = sp.get('view');
      if (v && ROLE_PRESETS[v]) setActivePreset(v);
    };
    syncUrl();
    const onViewEvent = (e) => {
      const v = e?.detail;
      if (v && ROLE_PRESETS[v]) setActivePreset(v);
    };
    window.addEventListener('atlas-dashboard-view', onViewEvent);
    return () => window.removeEventListener('atlas-dashboard-view', onViewEvent);
  }, []);

  const isGlobalScope = kpiScope === 'global' || dateRange === 'all';
  const metrics = (isGlobalScope && dashboardData?.globalMetrics)
    ? dashboardData.globalMetrics
    : (dashboardData?.metrics || {});
  const priorities = useMemo(
    () => dashboardData?.priorities || [],
    [dashboardData]
  );
  const recentRegistrations = useMemo(
    () => dashboardData?.recentRegistrations || [],
    [dashboardData]
  );
  const meta = dashboardData?.meta || {};

  const activeScopeLabel = isGlobalScope
    ? 'All Time'
    : (DATE_RANGES.find((r) => r.id === dateRange)?.label || 'Last 30 days');

  const presetMeta = ROLE_PRESETS[activePreset] || ROLE_PRESETS.CEO;

  const visibleKpis = useMemo(() => {
    const presetKeys = presetMeta.kpis;
    return presetKeys
      .map((key) => ({ id: key, ...KPI_DEFINITIONS[key] }))
      .filter((item) => Boolean(item.label));
  }, [presetMeta]);

  const handlePresetSwitch = (nextPreset) => {
    if (!ROLE_PRESETS[nextPreset]) return;
    setActivePreset(nextPreset);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('atlas-dashboard-view', { detail: nextPreset }));
    }
  };

  const handleDateRangeChange = async (nextRange) => {
    if (nextRange === 'all') {
      setKpiScope('global');
    } else {
      setKpiScope('period');
    }
    if (nextRange === dateRange || isChangingScope) return;
    setDateRange(nextRange);
    setIsChangingScope(true);
    try {
      const nextData = await fetchDashboardMetricsAction(nextRange);
      if (nextData) {
        setDashboardData(nextData);
      }
    } catch (err) {
      notifier.error(`Failed to load ${nextRange} metrics: ${err.message}`);
    } finally {
      setIsChangingScope(false);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      const fresh = await refreshDashboardMetricsAction(dateRange);
      if (fresh) {
        setDashboardData(fresh);
        notifier.success(`Dashboard synced (${activeScopeLabel})`);
      }
    } catch (err) {
      notifier.error(`Refresh failed: ${err.message}`);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleCardKeyDown = (e, href) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      router.push(href);
    }
  };

  const telemetryTooltip = `Firestore: ${
    meta.serverLatencyMs != null ? `${meta.serverLatencyMs} ms` : 'SSR'
  } · Synced: ${formatSyncedTime(meta.syncedAt)}`;

  return (
    <div className={styles.dashboardRoot}>
      <PageHeader
        panel="admin"
        title={wholesalerId ? 'Wholesaler Command Center' : `Command Center · ${presetMeta.label}`}
        subtitle={presetMeta.subtitle}
        actions={
          <div className={styles.headerControls}>
            <div
              className={styles.compactRangeGroup}
              role="group"
              aria-label="KPI time window"
            >
              {DATE_RANGES.map((range) => {
                const isSelected = isGlobalScope ? range.id === 'all' : dateRange === range.id;
                return (
                  <button
                    key={range.id}
                    type="button"
                    disabled={isChangingScope}
                    className={`${styles.compactRangeBtn} ${
                      isSelected ? styles.compactRangeBtnActive : ''
                    }`}
                    onClick={() => handleDateRangeChange(range.id)}
                    title={range.label}
                  >
                    {range.short}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className={styles.primaryHeaderBtn}
              onClick={handleRefresh}
              disabled={isRefreshing || isChangingScope}
              title={telemetryTooltip}
            >
              <RefreshCw
                size={14}
                className={isRefreshing ? styles.spinIcon : undefined}
              />
              <span>{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
            </button>
          </div>
        }
      />

      <div className={styles.contentWrap}>
        {/* Mobile/Tablet View Selector (Desktop uses Command Center links in Left Sidebar) */}
        <div className={styles.mobileViewWrap}>
          <select
            aria-label="Command Center View"
            value={activePreset}
            onChange={(e) => handlePresetSwitch(e.target.value)}
            className={styles.mobileViewSelect}
          >
            {Object.entries(ROLE_PRESETS).map(([presetKey, preset]) => (
              <option key={presetKey} value={presetKey}>
                View: {preset.label}
              </option>
            ))}
          </select>
        </div>

        {/* Golden Rule #22: Explicit Scope Indicator + Scope Switcher */}
        <div className={styles.scopeRow}>
          <span className={styles.scopeBadge}>
            <Calendar size={13} />
            <span>
              {isGlobalScope
                ? 'Entire Database (All Time)'
                : `Matching Period (${activeScopeLabel})`}
              {isChangingScope ? ' · Updating...' : ''}
            </span>
          </span>

          <div className={styles.scopeSwitcher} role="group" aria-label="KPI metrics scope">
            <button
              type="button"
              className={`${styles.scopeBtn} ${!isGlobalScope ? styles.scopeBtnActive : ''}`}
              onClick={() => {
                setKpiScope('period');
                if (dateRange === 'all') handleDateRangeChange('30d');
              }}
            >
              Period View ({DATE_RANGES.find((r) => r.id === (dateRange === 'all' ? '30d' : dateRange))?.short || '30d'})
            </button>
            <button
              type="button"
              className={`${styles.scopeBtn} ${isGlobalScope ? styles.scopeBtnActive : ''}`}
              onClick={() => setKpiScope('global')}
            >
              Global DB (All Time)
            </button>
          </div>
        </div>

        {/* 4-Card Clickable KPI Grid */}
        <section className={styles.kpiGrid} aria-label="Key Performance Indicators">
          {visibleKpis.map((kpi) => {
            const Icon = kpi.icon;
            const pillText = kpi.timeScoped ? activeScopeLabel : (kpi.scopeTag || 'Live Total');
            return (
              <div
                key={kpi.id}
                role="button"
                tabIndex={0}
                className={styles.kpiCard}
                onClick={() => router.push(kpi.href)}
                onKeyDown={(e) => handleCardKeyDown(e, kpi.href)}
              >
                <div>
                  <div className={styles.kpiCardTop}>
                    <div
                      className={styles.kpiIconWrap}
                      style={{ backgroundColor: kpi.bg, color: kpi.color }}
                    >
                      <Icon size={19} />
                    </div>
                    <span className={styles.kpiScopePill}>{pillText}</span>
                  </div>
                  <p className={styles.kpiLabel} style={{ marginTop: '0.75rem' }}>
                    {kpi.label}
                  </p>
                  <p className={styles.kpiValue}>{kpi.format(metrics)}</p>
                </div>

                <div className={styles.kpiFooter}>
                  <span>{kpi.subtitle(metrics)}</span>
                  <ChevronRight size={14} className={styles.kpiChevron} />
                </div>
              </div>
            );
          })}
        </section>

        {/* Action Required Queue & Recent Registrations */}
        <div className={styles.twoColGrid}>
          <section className={styles.panelCard} aria-label="Action Required">
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>
                <AlertTriangle size={17} color="#d97706" />
                <span>Action Required Today</span>
              </h2>
              <span className={styles.panelCountBadge}>
                {priorities.length} {priorities.length === 1 ? 'item' : 'items'}
              </span>
            </div>

            {priorities.length === 0 ? (
              <EmptyState
                compact
                icon={CheckCircle2}
                title="All caught up"
                subtitle="No critical or high-priority items require attention right now."
              />
            ) : (
              <div className={styles.listBody}>
                {priorities.map((item) => (
                  <div key={item.id} className={styles.listRow}>
                    <div className={styles.rowMain}>
                      <div className={styles.rowTopLine}>
                        <StatusBadge
                          status={item.priority === 'critical' ? 'error' : 'pending'}
                          customLabel={(item.priority || 'high').toUpperCase()}
                        />
                        <p className={styles.rowTitle}>{item.text}</p>
                      </div>
                      {item.detail && (
                        <div className={styles.rowMeta}>
                          <span>{item.detail}</span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      className={styles.rowActionBtn}
                      onClick={() => router.push(item.link || '/admin')}
                    >
                      <span>Resolve</span>
                      <ArrowRight size={14} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className={styles.panelCard} aria-label="Recent Registrations">
            <div className={styles.panelHeader}>
              <h2 className={styles.panelTitle}>
                <UserPlus size={17} color="#003666" />
                <span>Recent Registrations</span>
              </h2>
              <button
                type="button"
                className={styles.rowActionBtn}
                onClick={() => router.push('/admin/users')}
              >
                <span>View All</span>
                <ArrowRight size={13} />
              </button>
            </div>

            {recentRegistrations.length === 0 ? (
              <EmptyState
                compact
                icon={Users}
                title="No recent registrations"
                subtitle="New user signups will appear here."
              />
            ) : (
              <div className={styles.listBody}>
                {recentRegistrations.map((u) => {
                  const fullName = u.resolvedDisplayName || resolveUserDisplayName(u);
                  const statusValue =
                    u.status || (u.approved === false ? 'pending' : 'active');

                  return (
                    <div key={u.id} className={styles.listRow}>
                      <div className={styles.rowMain}>
                        <div className={styles.rowTopLine}>
                          <p className={styles.rowTitle}>{fullName}</p>
                          <StatusBadge status={statusValue} />
                        </div>
                        <div className={styles.rowMeta}>
                          <span>{u.email || 'No email'}</span>
                          <span>•</span>
                          <span style={{ textTransform: 'capitalize' }}>
                            {String(u.role || 'user').replace(/_/g, ' ')}
                          </span>
                          <span>•</span>
                          <span>{formatRegistrationDate(u.createdAt)}</span>
                        </div>
                      </div>

                      <CopyableId value={u.id} displayValue="ID" />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
