"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, Layers, CheckCircle, Clock, AlertTriangle } from '@/lib/icons';
import DataTable from '@/components/ui/DataTable';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyableId from '@/components/ui/CopyableId';
import EmptyState from '@/components/ui/EmptyState';
import notifier from '@/services/NotificationService';

const JOB_LABELS = {
  catalog_audit: 'Catalog Audit',
  protocol_enrichment_scan: 'Protocol Enrichment Scan',
  ask_atlas_brief: 'Executive Brief',
};

function formatTimestamp(iso) {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export default function AdminAIJobsHistoryPanel() {
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [launchingType, setLaunchingType] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kpiScope, setKpiScope] = useState('global'); // 'global' | 'filtered'

  const fetchJobs = useCallback(async (showSpinner = true) => {
    if (showSpinner) setIsLoading(true);
    try {
      const res = await fetch('/api/ai-jobs');
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to load AI jobs');
      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
    } catch (err) {
      if (showSpinner) notifier.error(err?.message || 'Could not load AI jobs');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/ai-jobs');
        const data = await res.json();
        if (!res.ok) throw new Error(data?.error || 'Failed to load AI jobs');
        if (active) setJobs(Array.isArray(data.jobs) ? data.jobs : []);
      } catch (err) {
        if (active) notifier.error(err?.message || 'Could not load AI jobs');
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const hasActiveProcessing = useMemo(
    () => jobs.some((j) => j.status === 'processing' || j.status === 'pending'),
    [jobs]
  );

  useEffect(() => {
    if (!hasActiveProcessing) return;
    const timer = setInterval(() => fetchJobs(false), 3000);
    return () => clearInterval(timer);
  }, [hasActiveProcessing, fetchJobs]);

  const handleLaunchJob = async (type) => {
    if (launchingType) return;
    setLaunchingType(type);
    try {
      const res = await fetch('/api/ai-jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed to queue pipeline');
      notifier.info(`Queued "${JOB_LABELS[type] || type}" in background.`);
      await fetchJobs(false);
    } catch (err) {
      notifier.error(err?.message || 'Could not queue background job');
    } finally {
      setLaunchingType(null);
    }
  };

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (statusFilter !== 'all' && job.status !== statusFilter) return false;
      if (!q) return true;
      const label = (JOB_LABELS[job.type] || job.type || '').toLowerCase();
      return (
        job.id.toLowerCase().includes(q) ||
        label.includes(q) ||
        String(job.createdBy || '').toLowerCase().includes(q) ||
        String(job.result?.summary || '').toLowerCase().includes(q)
      );
    });
  }, [jobs, searchQuery, statusFilter]);

  const kpiSource = kpiScope === 'filtered' ? filteredJobs : jobs;
  const kpis = useMemo(() => {
    const total = kpiSource.length;
    const completed = kpiSource.filter((j) => j.status === 'completed').length;
    const processing = kpiSource.filter((j) => j.status === 'processing' || j.status === 'pending').length;
    const failed = kpiSource.filter((j) => j.status === 'failed').length;
    return [
      { label: 'Total Jobs', value: total, sub: kpiScope === 'filtered' ? 'Matching filters' : 'Last 25 runs', color: '#003666' },
      { label: 'Completed', value: completed, sub: 'Finished pipelines', color: '#16a34a' },
      { label: 'Processing', value: processing, sub: 'Running in background', color: '#d97706' },
      { label: 'Failed', value: failed, sub: 'Requires inspection', color: '#dc2626' },
    ];
  }, [kpiSource, kpiScope]);

  const activeFilters = useMemo(() => {
    if (statusFilter === 'all') return [];
    return [{ key: 'status', label: `Status: ${statusFilter}`, value: statusFilter }];
  }, [statusFilter]);

  const columns = useMemo(
    () => [
      {
        key: 'id',
        header: 'Job ID',
        render: (_, row) => <CopyableId value={row.id} displayValue="ID" />,
      },
      {
        key: 'type',
        header: 'Pipeline',
        render: (val) => (
          <span style={{ fontWeight: 700, color: '#0f172a' }}>
            {JOB_LABELS[val] || val || '—'}
          </span>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        render: (val) => <StatusBadge status={val || 'pending'} />,
      },
      {
        key: 'progress',
        header: 'Progress',
        render: (val, row) => {
          const steps = Array.isArray(row.steps) ? row.steps : [];
          const doneSteps = steps.filter((s) => s.status === 'completed').length;
          return (
            <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#334155' }}>
              {val ?? 0}%{steps.length > 0 ? ` (${doneSteps}/${steps.length} steps)` : ''}
            </span>
          );
        },
      },
      {
        key: 'createdBy',
        header: 'Triggered By',
        render: (val) => <span style={{ color: '#475569', fontSize: '0.82rem' }}>{val || 'admin'}</span>,
      },
      {
        key: 'createdAt',
        header: 'Created',
        render: (val) => <span style={{ color: '#64748b', fontSize: '0.8rem' }}>{formatTimestamp(val)}</span>,
      },
    ],
    []
  );

  const renderJobDetail = useCallback((job) => {
    const steps = Array.isArray(job.steps) ? job.steps : [];
    const findings = Array.isArray(job.result?.findings) ? job.result.findings : [];
    const drafts = Array.isArray(job.result?.draftProposals) ? job.result.draftProposals : [];

    return (
      <div style={{ padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.9rem', backgroundColor: '#f8fafc' }}>
        {steps.length > 0 && (
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {steps.map((s) => (
              <div
                key={s.id}
                style={{
                  backgroundColor: '#ffffff',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  padding: '6px 10px',
                  fontSize: '0.76rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <StatusBadge status={s.status} />
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{s.label}</span>
                {s.detail && <span style={{ color: '#64748b' }}>· {s.detail}</span>}
              </div>
            ))}
          </div>
        )}

        {job.error && (
          <div style={{ padding: '0.75rem 1rem', borderRadius: '8px', backgroundColor: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertTriangle size={15} />
            <span>{job.error}</span>
          </div>
        )}

        {job.result?.summary && (
          <div style={{ backgroundColor: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '0.85rem 1rem', fontSize: '0.84rem', color: '#1e293b', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', marginBottom: '4px' }}>
              Pipeline Summary
            </div>
            {job.result.summary}
          </div>
        )}

        {findings.length > 0 && (
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
              Flagged Items ({findings.length})
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
              {findings.map((f) => (
                <div
                  key={f.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    fontSize: '0.78rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0f172a' }}>{f.name || f.id}</div>
                  <div style={{ color: '#64748b', marginTop: '2px' }}>
                    Missing: {Array.isArray(f.missing) ? f.missing.join(', ') : '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {drafts.length > 0 && (
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b', marginBottom: '6px' }}>
              AI Enrichment Draft Proposals ({drafts.length})
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {drafts.map((d) => (
                <div
                  key={d.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '8px 10px',
                    fontSize: '0.78rem',
                  }}
                >
                  <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: '4px' }}>{d.name}</div>
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '0.74rem', color: '#334155' }}>
                    {d.draft || 'No draft generated'}
                  </pre>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Action & Scope Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', padding: '4px 10px', borderRadius: '999px', border: '1px solid #dadce0', backgroundColor: '#ffffff' }}>
            {kpiScope === 'filtered'
              ? `Matching Active Filters (${filteredJobs.length} items)`
              : `Recent Jobs (${jobs.length} runs)`}
          </span>
          <button
            type="button"
            className="gcp-btn-secondary"
            onClick={() => setKpiScope((s) => (s === 'global' ? 'filtered' : 'global'))}
            style={{ minHeight: '34px', padding: '0 10px', fontSize: '0.74rem', cursor: 'pointer' }}
          >
            Switch to {kpiScope === 'global' ? 'Filtered KPIs' : 'Global KPIs'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {Object.entries(JOB_LABELS).map(([type, label]) => (
            <button
              key={type}
              type="button"
              className="gcp-btn-secondary"
              disabled={Boolean(launchingType)}
              onClick={() => handleLaunchJob(type)}
              style={{ minHeight: '38px', padding: '0 12px', fontSize: '0.78rem', cursor: launchingType ? 'default' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Layers size={14} />
              <span>{launchingType === type ? 'Queuing…' : label}</span>
            </button>
          ))}
          <button
            type="button"
            className="gcp-btn-primary"
            onClick={() => fetchJobs(true)}
            disabled={isLoading}
            style={{ minHeight: '38px', padding: '0 14px', fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={14} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards (Golden Rule #22) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.85rem' }}>
        {kpis.map((k) => (
          <div
            key={k.label}
            style={{
              backgroundColor: 'var(--surface, #ffffff)',
              border: '1px solid var(--border, #e2e8f0)',
              borderRadius: '10px',
              padding: '1rem 1.15rem',
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.04em' }}>
              {k.label}
            </div>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, color: k.color, marginTop: '4px' }}>
              {k.value}
            </div>
            <div style={{ fontSize: '0.74rem', color: '#94a3b8', marginTop: '2px' }}>
              {k.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Global Search + Status Filter Chips (Golden Rule #7 & #29) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
        <GlobalSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search AI jobs by ID, pipeline, summary, or operator..."
          resultCount={filteredJobs.length}
          namespace="admin-ai-jobs"
          size="lg"
          filters={activeFilters}
          onFilterRemove={() => setStatusFilter('all')}
        />
        <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Statuses', icon: Layers },
            { id: 'completed', label: 'Completed', icon: CheckCircle },
            { id: 'processing', label: 'Processing', icon: Clock },
            { id: 'failed', label: 'Failed', icon: AlertTriangle },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = statusFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStatusFilter(opt.id)}
                style={{
                  minHeight: '34px',
                  padding: '0 10px',
                  borderRadius: '999px',
                  border: `1px solid ${active ? '#003666' : '#dadce0'}`,
                  backgroundColor: active ? '#003666' : '#ffffff',
                  color: active ? '#ffffff' : '#5f6368',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                }}
              >
                <Icon size={13} />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* DataTable (Golden Rule #3 & #4) */}
      {!isLoading && filteredJobs.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No background AI jobs found"
          subtitle="Run a Catalog Audit, Protocol Scan, or Executive Brief above to queue your first background pipeline."
          action={{ label: 'Run Catalog Audit', onClick: () => handleLaunchJob('catalog_audit') }}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filteredJobs}
          isLoading={isLoading}
          expandableRender={renderJobDetail}
          itemNoun="jobs"
          emptyTitle="No AI jobs match your filters"
          emptyDescription="Clear the search query or status filter to view recent pipeline runs."
        />
      )}
    </div>
  );
}
