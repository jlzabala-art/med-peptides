'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, ExternalLink } from '@/lib/icons';
import { auth } from '@/firebase';
import DataTable from '@/components/ui/DataTable';
import StatusBadge from '@/components/ui/StatusBadge';
import CopyableId from '@/components/ui/CopyableId';

/**
 * PayablesDueAlertsBanner
 * ─────────────────────────────────────────────────────────────────────────────
 * Compact Admin banner wired to GET /api/admin/payables/due-alerts?daysAhead=7.
 * Displays overdue & due-soon Zoho Books payable bills with an expandable
 * DataTable (Rule #3 — zero raw <table> tags).
 */
export default function PayablesDueAlertsBanner({ daysAhead = 7 }) {
  const [data, setData] = useState(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await auth?.currentUser?.getIdToken?.();
        const res = await fetch(`/api/admin/payables/due-alerts?daysAhead=${daysAhead}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          cache: 'no-store',
        });
        if (!res.ok) return;
        const json = await res.json();
        if (active && json?.ok) setData(json);
      } catch {
        // Non-blocking banner
      }
    })();
    return () => { active = false; };
  }, [daysAhead]);

  const rows = useMemo(() => {
    if (!data) return [];
    return [
      ...(data.overdue || []).map((r) => ({ ...r, bucket: 'overdue' })),
      ...(data.dueSoon || []).map((r) => ({ ...r, bucket: 'pending' })),
    ];
  }, [data]);

  if (!data || rows.length === 0) return null;

  const columns = [
    {
      key: 'vendorName',
      header: 'Vendor',
      render: (_val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{row.vendorName}</strong>
          {row.contactPerson && (
            <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{row.contactPerson}</span>
          )}
        </div>
      ),
    },
    {
      key: 'billNumber',
      header: 'Bill #',
      render: (_val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <CopyableId value={row.billNumber} />
          {row.referenceNumber && (
            <span style={{ fontSize: '0.68rem', color: '#64748b' }}>Ref: {row.referenceNumber}</span>
          )}
        </div>
      ),
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (val, row) => (
        <span style={{ fontSize: '0.8rem', fontWeight: 600, color: row.bucket === 'overdue' ? '#dc2626' : '#b45309' }}>
          {val || '—'}
        </span>
      ),
    },
    {
      key: 'balance',
      header: 'Balance Due',
      render: (val, row) => (
        <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>
          {row.currency} {Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </strong>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (_val, row) => <StatusBadge status={row.bucket === 'overdue' ? 'error' : 'pending'} label={row.bucket === 'overdue' ? 'Overdue' : `Due ≤${daysAhead}d`} />,
    },
  ];

  const hasOverdue = (data.overdueCount || 0) > 0;

  return (
    <section
      aria-label="Payables due-date alerts"
      style={{
        backgroundColor: hasOverdue ? '#fef2f2' : '#fffbeb',
        border: `1px solid ${hasOverdue ? '#fecaca' : '#fde68a'}`,
        borderRadius: '10px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          padding: '10px 14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <AlertTriangle size={16} color={hasOverdue ? '#dc2626' : '#d97706'} />
          <strong style={{ fontSize: '0.84rem', color: hasOverdue ? '#991b1b' : '#92400e' }}>
            Zoho Payables Alerts
          </strong>
          {data.overdueCount > 0 && (
            <StatusBadge status="error" label={`${data.overdueCount} Overdue`} />
          )}
          {data.dueSoonCount > 0 && (
            <StatusBadge status="pending" label={`${data.dueSoonCount} Due ≤${daysAhead}d`} />
          )}
        </div>

        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
          <a
            href="/b2b/payables/HSC-PAY-ZN1TU5Q6"
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#003666',
              textDecoration: 'none',
            }}
          >
            <span>HSC Statement</span>
            <ExternalLink size={12} />
          </a>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid rgba(15, 23, 42, 0.16)',
              backgroundColor: '#ffffff',
              color: '#0f172a',
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <span>{expanded ? 'Hide details' : 'View bills'}</span>
            {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        </div>
      </div>

      {expanded && (
        <div style={{ backgroundColor: '#ffffff', borderTop: `1px solid ${hasOverdue ? '#fecaca' : '#fde68a'}`, padding: '8px 12px 12px' }}>
          <DataTable
            columns={columns}
            data={rows}
            globalSearch={false}
            pageSize={10}
          />
        </div>
      )}
    </section>
  );
}
