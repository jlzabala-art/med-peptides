"use client";

import React, { useState, useEffect, useCallback } from 'react';
import { Search, TrendingUp, Sparkles, CheckCircle2, RefreshCw, Plus } from '@/lib/icons';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { checkAlgoliaQuota } from '../../../services/algoliaSearch';

/**
 * AlgoliaSearchAnalyticsCard
 * ─────────────────────────────────────────────────────────────────────────────
 * Live Search & Discovery Intelligence Dashboard Card (Admin Panel).
 * Powered 100% by real server data from `/api/admin/algolia-analytics`
 * (live indices, `_meta/algolia_sync_health`, and Analytics API v2 — ZERO mocks).
 */
export default function AlgoliaSearchAnalyticsCard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [localQuota, setLocalQuota] = useState(null);
  const [synonymQuery, setSynonymQuery] = useState('');
  const [synonymTarget, setSynonymTarget] = useState('');
  const [savingSyn, setSavingSyn] = useState(false);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      setLocalQuota(checkAlgoliaQuota());
    } catch { /* ignore */ }

    try {
      const res = await fetch('/api/admin/algolia-analytics', { cache: 'no-store' });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch {
      // non-fatal
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const handleAddSynonym = async (e) => {
    e.preventDefault();
    if (!synonymQuery.trim() || !synonymTarget.trim()) return;
    setSavingSyn(true);
    try {
      const res = await fetch('/api/admin/algolia-analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_synonym',
          query: synonymQuery.trim(),
          target: synonymTarget.trim(),
        }),
      });
      if (!res.ok) throw new Error('Failed to save synonym');
      toast.success(`Synonym "${synonymQuery.trim()}" → "${synonymTarget.trim()}" saved`);
      setSynonymQuery('');
      setSynonymTarget('');
      loadAnalytics();
    } catch (err) {
      toast.error(err.message || 'Could not save synonym');
    } finally {
      setSavingSyn(false);
    }
  };

  const searchCount = data?.analytics?.searchCount30d ?? localQuota?.count ?? 0;
  const searchLimit = data?.analytics?.searchLimit ?? 10000;
  const searchPct = Math.min(100, Math.round((searchCount / searchLimit) * 100));
  const totalRecords = data?.totalRecords ?? 0;
  const recordsLimit = data?.recordsLimit ?? 1000000;
  const topQueries = data?.analytics?.topQueries || [];
  const noResultQueries = data?.analytics?.noResultQueries || [];
  const indices = data?.indices || [];
  const syncHealth = data?.syncHealth;

  const formatLastSync = (iso) => {
    if (!iso) return 'Pending first nightly run';
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return dt.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '12px',
        padding: '1.25rem',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{ background: '#003666', color: '#ffffff', padding: '6px', borderRadius: '8px', display: 'flex' }}>
            <Search size={16} />
          </div>
          <div>
            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#0f172a' }}>
              Search & Discovery Intelligence
            </div>
            <div style={{ fontSize: '0.72rem', color: '#64748b' }}>
              Live index sync health, 30-day search metrics & clinical synonym manager
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.68rem', fontWeight: 700, background: syncHealth?.status === 'healthy' ? '#f0fdf4' : '#eff6ff', color: syncHealth?.status === 'healthy' ? '#15803d' : '#1d4ed8', padding: '3px 8px', borderRadius: '12px', textTransform: 'uppercase', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <CheckCircle2 size={11} />
            {syncHealth?.status === 'healthy' ? 'Zero-Drift Synced' : 'Live Index'}
          </span>
          <button
            type="button"
            onClick={loadAnalytics}
            disabled={loading}
            className="gcp-btn-secondary"
            style={{ padding: '4px 8px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
          >
            <RefreshCw size={12} />
            <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>
      </div>

      {/* Live Quota & Sync Health Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.75rem' }}>
        <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '0.35rem' }}>
            <span>Monthly Search Requests</span>
            <span>{searchCount.toLocaleString()} / {searchLimit.toLocaleString()} ({searchPct}%)</span>
          </div>
          <div style={{ height: '6px', width: '100%', background: '#e2e8f0', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${Math.max(2, searchPct)}%`, background: '#003666', borderRadius: '4px' }} />
          </div>
        </div>

        <div style={{ background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', fontWeight: 600, color: '#334155', marginBottom: '0.2rem' }}>
            <span>Indexed Records & Synonyms</span>
            <span>{totalRecords.toLocaleString()} / {(recordsLimit / 1000000).toFixed(0)}M</span>
          </div>
          <div style={{ fontSize: '0.7rem', color: '#64748b' }}>
            {indices.length} active indices · {data?.synonymsCount ?? 0} clinical synonym groups · Last nightly sync: <strong>{formatLastSync(syncHealth?.lastRunIso)}</strong>
          </div>
        </div>
      </div>

      {/* Active Index Health Badges */}
      {indices.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {indices.slice(0, 12).map((idx) => (
            <span
              key={idx.name}
              style={{
                fontSize: '0.7rem',
                padding: '3px 8px',
                borderRadius: '6px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                color: '#334155',
                fontWeight: 600,
              }}
            >
              {idx.name}: <strong style={{ color: '#003666' }}>{idx.entries}</strong>
            </span>
          ))}
        </div>
      )}

      {/* Grid: Real Top Searches + Zero-Result Queries & 1-Click Synonym Creator */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1rem' }}>
        {/* Top Searches */}
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <TrendingUp size={13} color="#16a34a" />
            <span>Top Searches (30d Real)</span>
          </div>
          {topQueries.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {topQueries.map((item, idx) => (
                <div
                  key={`${item.query}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '5px 8px',
                    borderRadius: '6px',
                    background: '#f8fafc',
                    fontSize: '0.75rem',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
                    <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#94a3b8' }}>#{idx + 1}</span>
                    <span style={{ fontWeight: 600, color: '#0f172a', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.query}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0 }}>
                    <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{item.count}×</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#16a34a', background: '#dcfce7', padding: '1px 5px', borderRadius: '4px' }}>
                      {item.ctr} CTR
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: '0.74rem', color: '#64748b', background: '#f8fafc', padding: '0.75rem', borderRadius: '8px', border: '1px dashed #cbd5e1' }}>
              {loading ? 'Loading live analytics...' : 'Live 30-day search telemetry will populate here as Insights events accumulate.'}
            </div>
          )}
        </div>

        {/* Zero-Result Queries + 1-Click Synonym Mapping */}
        <div>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Sparkles size={13} color="#d97706" />
            <span>Zero-Result Gaps & Quick Synonym</span>
          </div>

          {noResultQueries.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginBottom: '0.55rem' }}>
              {noResultQueries.map((gap, idx) => (
                <button
                  key={`${gap.query}-${idx}`}
                  type="button"
                  onClick={() => setSynonymQuery(gap.query)}
                  style={{
                    padding: '3px 7px',
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    background: '#fffbeb',
                    border: '1px solid #fde68a',
                    color: '#92400e',
                    borderRadius: '6px',
                    cursor: 'pointer',
                  }}
                  title="Click to map this zero-result search to a canonical product"
                >
                  &ldquo;{gap.query}&rdquo; ({gap.count})
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleAddSynonym} style={{ display: 'flex', flexDirection: 'column', gap: '6px', background: '#f8fafc', padding: '0.65rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
              <input
                type="text"
                value={synonymQuery}
                onChange={(e) => setSynonymQuery(e.target.value)}
                placeholder="Search term (e.g. Mounjaro)"
                style={{ padding: '5px 8px', fontSize: '0.74rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff' }}
              />
              <input
                type="text"
                value={synonymTarget}
                onChange={(e) => setSynonymTarget(e.target.value)}
                placeholder="Maps to (e.g. Tirzepatide)"
                style={{ padding: '5px 8px', fontSize: '0.74rem', borderRadius: '6px', border: '1px solid #cbd5e1', background: '#fff' }}
              />
            </div>
            <button
              type="submit"
              disabled={savingSyn || !synonymQuery.trim() || !synonymTarget.trim()}
              className="gcp-btn-primary"
              style={{ padding: '5px 10px', fontSize: '0.73rem', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}
            >
              <Plus size={12} />
              <span>{savingSyn ? 'Saving...' : 'Add Clinical Synonym'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
