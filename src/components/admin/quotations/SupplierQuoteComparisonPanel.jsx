'use client';

import React, { useMemo, useState } from 'react';
import DataTable from '@/components/ui/DataTable';
import StatusBadge from '@/components/ui/StatusBadge';
import { ChevronDown, ChevronUp, TrendingDown } from '@/lib/icons';

function fmtUsd(val) {
  if (val == null || Number.isNaN(Number(val))) return '—';
  return `$${Number(val).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Admin-only side-by-side supplier quote comparator (Rule #73 — never mounted on public pages).
 * Compares any two supplier_quotations sharing productIds (default: JYMed vs Lotusland Magenta RFQ).
 */
export default function SupplierQuoteComparisonPanel({ quotations = [] }) {
  const [open, setOpen] = useState(true);

  const pair = useMemo(() => {
    const jymed = quotations.find((q) => String(q.id || q.quotationNumber).includes('JYMED-2026-MAG'));
    const lotus = quotations.find((q) => String(q.id || q.quotationNumber).includes('LOTUS-2026-MAG'));
    if (!jymed || !lotus) return null;
    return { a: jymed, b: lotus };
  }, [quotations]);

  const rows = useMemo(() => {
    if (!pair) return [];
    const itemsA = Array.isArray(pair.a.items) ? pair.a.items : Array.isArray(pair.a.lineItems) ? pair.a.lineItems : [];
    const itemsB = Array.isArray(pair.b.items) ? pair.b.items : Array.isArray(pair.b.lineItems) ? pair.b.lineItems : [];
    const mapA = new Map(itemsA.map((it) => [it.productId || it.name, it]));
    const mapB = new Map(itemsB.map((it) => [it.productId || it.name, it]));
    const keys = Array.from(new Set([...mapB.keys(), ...mapA.keys()]));

    return keys.map((k) => {
      const a = mapA.get(k);
      const b = mapB.get(k);
      const qty = Number(a?.quantity ?? b?.quantity ?? 0);
      const costA = a?.supplierUnitCost != null ? Number(a.supplierUnitCost) : null;
      const costB = b?.supplierUnitCost != null ? Number(b.supplierUnitCost) : null;
      const diffPerG = costA != null && costB != null ? costB - costA : null;
      const pct = diffPerG != null && costB > 0 ? (diffPerG / costB) * 100 : null;
      return {
        id: k,
        name: a?.name || b?.name || k,
        casNumber: a?.casNumber || b?.casNumber || '',
        qty,
        costA,
        costB,
        totalA: costA != null ? costA * qty : null,
        totalB: costB != null ? costB * qty : null,
        diffPerG,
        pct,
        stockStatus: a?.stockStatus || 'not_offered',
        leadTime: a?.leadTime || (costA == null ? 'Not offered' : '—'),
      };
    });
  }, [pair]);

  const summary = useMemo(() => {
    let sumA = 0;
    let sumBComparable = 0;
    let gramsComparable = 0;
    let onlyB = 0;
    for (const r of rows) {
      if (r.totalA != null && r.totalB != null) {
        sumA += r.totalA;
        sumBComparable += r.totalB;
        gramsComparable += r.qty;
      } else if (r.totalB != null) {
        onlyB += r.totalB;
      }
    }
    const delta = sumBComparable - sumA;
    const pct = sumBComparable > 0 ? (delta / sumBComparable) * 100 : 0;
    return { sumA, sumBComparable, gramsComparable, delta, pct, hybridTotal: sumA + onlyB };
  }, [rows]);

  const columns = useMemo(
    () => [
      {
        key: 'name',
        header: 'API / CAS',
        render: (_, r) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <strong style={{ fontSize: '0.82rem', color: '#0f172a' }}>{r.name}</strong>
            {r.casNumber && <span style={{ fontSize: '0.7rem', color: '#64748b' }}>CAS {r.casNumber}</span>}
          </div>
        ),
      },
      {
        key: 'qty',
        header: 'Qty',
        width: '72px',
        render: (_, r) => <span style={{ fontWeight: 600 }}>{r.qty} g</span>,
      },
      {
        key: 'costA',
        header: 'JYMed (FOB China)',
        width: '148px',
        render: (_, r) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <strong style={{ color: r.costA != null ? '#0f766e' : '#64748b', fontSize: '0.82rem' }}>
              {r.costA != null ? `${fmtUsd(r.costA)}/g` : 'Not offered'}
            </strong>
            {r.totalA != null && <span style={{ fontSize: '0.69rem', color: '#64748b' }}>{fmtUsd(r.totalA)}</span>}
          </div>
        ),
      },
      {
        key: 'costB',
        header: 'Lotusland (EXW Net)',
        width: '154px',
        render: (_, r) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
            <span style={{ color: '#334155', fontWeight: 600, fontSize: '0.82rem' }}>
              {r.costB != null ? `${fmtUsd(r.costB)}/g` : '—'}
            </span>
            {r.totalB != null && <span style={{ fontSize: '0.69rem', color: '#64748b' }}>{fmtUsd(r.totalB)}</span>}
          </div>
        ),
      },
      {
        key: 'diffPerG',
        header: 'Savings / g',
        width: '148px',
        render: (_, r) =>
          r.diffPerG != null ? (
            <span style={{ fontSize: '0.78rem', fontWeight: 800, color: r.diffPerG > 0 ? '#15803d' : '#b91c1c' }}>
              −{fmtUsd(r.diffPerG)} ({r.pct.toFixed(1)}%)
            </span>
          ) : (
            <span style={{ fontSize: '0.74rem', color: '#64748b' }}>—</span>
          ),
      },
      {
        key: 'stockStatus',
        header: 'JYMed Stock',
        width: '132px',
        render: (_, r) => {
          const badgeStatus = r.stockStatus === 'in_stock' ? 'active' : r.stockStatus === 'no_stock' ? 'pending' : 'inactive';
          const label = r.stockStatus === 'in_stock' ? 'In stock' : r.stockStatus === 'no_stock' ? (r.leadTime || '4–6 wks') : 'Not offered';
          return <StatusBadge status={badgeStatus} customLabel={label} />;
        },
      },
    ],
    []
  );

  if (!pair || !rows.length) return null;

  return (
    <section
      aria-label="Supplier quote comparison"
      style={{
        background: '#ffffff',
        border: '1px solid #bfdbfe',
        borderRadius: 12,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '12px 16px',
          background: '#eff6ff',
          borderBottom: open ? '1px solid #bfdbfe' : 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <TrendingDown size={16} color="#003666" />
          <strong style={{ fontSize: '0.88rem', color: '#003666' }}>
            Internal Quote Comparison · JYMed vs. Lotusland (Magenta RFQ)
          </strong>
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#15803d', background: '#dcfce7', borderRadius: 999, padding: '2px 8px' }}>
            {summary.gramsComparable} g comparable: {fmtUsd(summary.sumA)} vs {fmtUsd(summary.sumBComparable)} (−{summary.pct.toFixed(1)}%)
          </span>
        </div>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            minHeight: 30,
            padding: '0 10px',
            borderRadius: 6,
            border: '1px solid #93c5fd',
            background: '#ffffff',
            color: '#003666',
            fontSize: '0.74rem',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <span>{open ? 'Hide' : 'Compare'}</span>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>
      </div>

      {open && (
        <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: '0.76rem', color: '#475569' }}>
            Hybrid scenario ({summary.gramsComparable} g JYMed + 5 g PEG-MGF Lotusland):{' '}
            <strong style={{ color: '#003666' }}>{fmtUsd(summary.hybridTotal)}</strong> · Admin-only internal data (never shown to clients). Due diligence required on CoA/grade/salt basis before PO.
          </div>
          <DataTable columns={columns} data={rows} initialRowsPerPage={10} emptyMessage="No comparable items." />
        </div>
      )}
    </section>
  );
}
