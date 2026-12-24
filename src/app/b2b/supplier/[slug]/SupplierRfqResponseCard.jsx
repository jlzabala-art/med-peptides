'use client';

import React, { useState } from 'react';
import CopyableId from '@/components/ui/CopyableId';
import StatusBadge from '@/components/ui/StatusBadge';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { supplierRepository } from '@/repositories';

export default function SupplierRfqResponseCard({ activeRfq, slug, shareToken = '', isEs = false }) {
  const [rfqPrices, setRfqPrices] = useState(() => {
    const map = {};
    (activeRfq?.items || []).forEach((it) => {
      map[it.lineNumber] = it.unitPriceUsd !== '' && it.unitPriceUsd != null ? String(it.unitPriceUsd) : '';
    });
    return map;
  });
  const [rfqNotes, setRfqNotes] = useState(activeRfq?.supplierNotes || '');
  const [rfqDocUrl, setRfqDocUrl] = useState('');
  const [rfqDocTitle, setRfqDocTitle] = useState('');
  const [rfqStatus, setRfqStatus] = useState(activeRfq?.status || 'awaiting');
  const [submittingRfq, setSubmittingRfq] = useState(false);

  if (!activeRfq) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeRfq?.id || submittingRfq) return;
    const pricedItems = (activeRfq.items || [])
      .map((it) => ({
        lineNumber: Number(it.lineNumber),
        unitPriceUsd: Number(rfqPrices[it.lineNumber]),
      }))
      .filter((it) => Number.isFinite(it.unitPriceUsd) && it.unitPriceUsd > 0);
    if (pricedItems.length === 0) {
      toast.error(isEs ? 'Introduce al menos un precio unitario válido' : 'Enter at least one valid unit price');
      return;
    }
    setSubmittingRfq(true);
    try {
      const res = await supplierRepository.submitSupplierQuoteResponse(slug, {
        sqId: activeRfq.id,
        shareToken,
        items: pricedItems,
        notes: rfqNotes.trim(),
        documentUrl: rfqDocUrl.trim(),
        documentTitle: rfqDocTitle.trim(),
      });
      setRfqStatus(res.status || 'quoted');
      toast.success(
        isEs
          ? `Precios enviados (${res.status || 'quoted'}) ✓`
          : `Quote submitted ($${Number(res.grandTotalUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}) ✓`
      );
    } catch (err) {
      toast.error(err?.message || (isEs ? 'Error al enviar precios' : 'Could not submit quote'));
    } finally {
      setSubmittingRfq(false);
    }
  };

  return (
    <section className="sp-card" style={{ borderLeft: '4px solid #0d9488' }}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 800, color: '#003666' }}>
              {isEs ? 'Responder Solicitud de Precio' : 'Respond to Pricing Request (RFQ)'}:{' '}
              <CopyableId value={activeRfq.id} />
            </h2>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#475569' }}>
              {activeRfq.totalQuantityGrams} g · {activeRfq.currency || 'USD'}
              {activeRfq.notes ? ` · ${activeRfq.notes}` : ''}
            </p>
          </div>
          <StatusBadge status={rfqStatus} />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {(activeRfq.items || []).map((it) => (
            <div
              key={it.lineNumber}
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(160px, 1fr) 90px 150px',
                gap: '10px',
                alignItems: 'center',
                padding: '8px 10px',
                border: '1px solid #e2e8f0',
                borderRadius: '6px',
                backgroundColor: '#f8fafc',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#0f172a' }}>{it.name}</div>
                {it.casNumber ? (
                  <div style={{ fontSize: '0.72rem', color: '#64748b' }}>CAS: {it.casNumber}</div>
                ) : null}
              </div>
              <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#334155', textAlign: 'right' }}>
                {it.quantityGrams} g
              </div>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="USD / g"
                value={rfqPrices[it.lineNumber] ?? ''}
                onChange={(e) => setRfqPrices((prev) => ({ ...prev, [it.lineNumber]: e.target.value }))}
                style={{ minHeight: '38px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.84rem', backgroundColor: '#ffffff' }}
              />
            </div>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
          <input
            type="url"
            placeholder={isEs ? 'URL PDF de cotización / CoA (opcional)' : 'Quote / CoA PDF URL (optional)'}
            value={rfqDocUrl}
            onChange={(e) => setRfqDocUrl(e.target.value)}
            style={{ minHeight: '40px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
          />
          <input
            type="text"
            placeholder={isEs ? 'Título del documento (opcional)' : 'Document title (optional)'}
            value={rfqDocTitle}
            onChange={(e) => setRfqDocTitle(e.target.value)}
            style={{ minHeight: '40px', padding: '0 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem' }}
          />
        </div>

        <textarea
          rows={2}
          placeholder={isEs ? 'Plazo de entrega, validez, notas...' : 'Lead time, validity, packaging notes...'}
          value={rfqNotes}
          onChange={(e) => setRfqNotes(e.target.value)}
          style={{ padding: '8px 10px', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.82rem', resize: 'vertical' }}
        />

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            disabled={submittingRfq}
            className="gcp-btn-primary"
            style={{ minHeight: '42px', padding: '0 18px', fontWeight: 700, cursor: 'pointer' }}
          >
            {submittingRfq
              ? (isEs ? 'Enviando...' : 'Submitting...')
              : (isEs ? 'Enviar Precios' : 'Submit Quote Prices')}
          </button>
        </div>
      </form>
    </section>
  );
}
