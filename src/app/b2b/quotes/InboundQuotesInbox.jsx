'use client';

import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import DataTable from '@/components/ui/DataTable';
import CopyableId from '@/components/ui/CopyableId';
import StatusBadge from '@/components/ui/StatusBadge';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { quotationRepository } from '@/repositories';

const INBOUND_FORWARD_EMAIL = 'jose+quotes@mediluxeme.com';

export default function InboundQuotesInbox() {
  const qc = useQueryClient();
  const [from, setFrom] = useState('');
  const [subject, setSubject] = useState('');
  const [text, setText] = useState('');
  const [forceDirection, setForceDirection] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const inboxQuery = useQuery({
    queryKey: ['b2b', 'inboundQuoteInbox'],
    queryFn: () => quotationRepository.listInboundQuoteInbox(),
    staleTime: 60 * 1000,
  });

  const rows = Array.isArray(inboxQuery.data) ? inboxQuery.data : [];

  const handleIngest = async (e) => {
    e.preventDefault();
    if (!text.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await quotationRepository.submitInboundQuoteEmail({
        from: from.trim(),
        to: INBOUND_FORWARD_EMAIL,
        subject: subject.trim(),
        text: text.trim(),
        forceDirection,
      });
      toast.success(
        res.status === 'skipped_duplicate'
          ? `Duplicate prevented (${res.reason})`
          : res.status === 'merged_quoted'
            ? `Merged prices into ${res.linkedRecordId}`
            : `Processed: ${res.status}${res.linkedRecordId ? ` (${res.linkedRecordId})` : ''}`
      );
      setText('');
      setSubject('');
      qc.invalidateQueries({ queryKey: ['b2b', 'inboundQuoteInbox'] });
    } catch (err) {
      toast.error(err?.message || 'Could not process forwarded email');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async (inboxId, action) => {
    try {
      await quotationRepository.resolveInboundQuoteInboxItem({ inboxId, action });
      toast.success(`Item marked as ${action}`);
      qc.invalidateQueries({ queryKey: ['b2b', 'inboundQuoteInbox'] });
    } catch (err) {
      toast.error(err?.message || 'Could not update item');
    }
  };

  const columns = [
    {
      key: 'direction',
      header: 'Type',
      label: 'Type',
      render: (val) => (
        <span style={{ fontSize: '0.74rem', fontWeight: 700, color: val === 'supplier_quote' ? '#0d9488' : '#003666' }}>
          {val === 'supplier_quote' ? 'Supplier Quote' : val === 'client_rfq' ? 'Client RFQ' : 'Unknown'}
        </span>
      ),
    },
    {
      key: 'entityName',
      header: 'Entity / Subject',
      label: 'Entity',
      render: (_val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <strong style={{ color: '#0f172a', fontSize: '0.82rem' }}>{row.entityName || 'Unknown'}</strong>
          <span style={{ color: '#64748b', fontSize: '0.72rem' }}>{row.subject || row.reason || ''}</span>
        </div>
      ),
    },
    {
      key: 'itemCount',
      header: 'Items',
      label: 'Items',
      align: 'center',
      render: (val) => <span style={{ fontWeight: 700 }}>{val || 0}</span>,
    },
    {
      key: 'linkedRecordId',
      header: 'Linked Ref',
      label: 'Ref',
      render: (val) => (val ? <CopyableId value={val} /> : <span style={{ color: '#94a3b8' }}>—</span>),
    },
    {
      key: 'status',
      header: 'Status',
      label: 'Status',
      render: (val) => {
        const mapped =
          val === 'created' || val === 'merged_quoted' || val === 'linked'
            ? 'approved'
            : val === 'skipped_duplicate' || val === 'dismissed'
              ? 'inactive'
              : 'pending';
        return <StatusBadge status={mapped} label={val} />;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      label: 'Actions',
      align: 'right',
      render: (_val, row) =>
        row.status === 'needs_review' ? (
          <div style={{ display: 'inline-flex', gap: '6px' }}>
            <button
              type="button"
              onClick={() => handleResolve(row.id, 'create_new')}
              className="gcp-btn-primary"
              style={{ minHeight: '28px', padding: '0 8px', fontSize: '0.72rem' }}
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => handleResolve(row.id, 'dismiss')}
              className="gcp-btn-secondary"
              style={{ minHeight: '28px', padding: '0 8px', fontSize: '0.72rem' }}
            >
              Dismiss
            </button>
          </div>
        ) : (
          <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Resolved</span>
        ),
    },
  ];

  return (
    <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Inbound Email Quotes &amp; RFQs (Anti-Duplicate)
          </h2>
          <p style={{ margin: '2px 0 0', fontSize: '0.76rem', color: '#475569' }}>
            Forward client RFQs or supplier quotes to <CopyableId value={INBOUND_FORWARD_EMAIL} /> or test below.
          </p>
        </div>
      </div>

      <form onSubmit={handleIngest} style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
          <input
            type="text"
            placeholder="From (e.g. lynn@magenta-investments.com)"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            style={{ minHeight: '36px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.80rem', background: '#ffffff' }}
          />
          <input
            type="text"
            placeholder="Subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            style={{ minHeight: '36px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.80rem', background: '#ffffff' }}
          />
          <select
            value={forceDirection}
            onChange={(e) => setForceDirection(e.target.value)}
            style={{ minHeight: '36px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.80rem', background: '#ffffff' }}
          >
            <option value="">Auto-detect (AI)</option>
            <option value="client_rfq">Force: Client RFQ</option>
            <option value="supplier_quote">Force: Supplier Quote</option>
          </select>
        </div>
        <textarea
          rows={3}
          placeholder="Paste forwarded email body (e.g. Cartalax 10g, Thymogen 10g, SNAP-8 10g)..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.80rem', background: '#ffffff', resize: 'vertical' }}
        />
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={submitting || !text.trim()}
            className="gcp-btn-primary"
            style={{ minHeight: '36px', padding: '0 14px', fontSize: '0.80rem', fontWeight: 700, cursor: 'pointer' }}
          >
            {submitting ? 'Analyzing...' : 'Process Forwarded Email'}
          </button>
        </div>
      </form>

      <DataTable
        data={rows}
        columns={columns}
        keyField="id"
        globalSearch={false}
        pageSize={10}
        emptyMessage="No inbound quote emails processed yet."
      />
    </div>
  );
}
