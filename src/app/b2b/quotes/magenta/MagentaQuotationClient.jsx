'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Box,
  Printer,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import CopyableId from '@/components/ui/CopyableId';
import Breadcrumb from '@/components/ui/Breadcrumb';
import StatusBadge from '@/components/ui/StatusBadge';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';
import { documentsRepository } from '@/repositories';
import {
  MAGENTA_OFFICIAL_QUOTATION_202611,
  MAGENTA_OFFICIAL_QUOTATION_20261127,
  MAGENTA_OFFICIAL_QUOTATION_20261224,
} from '@/services/lotuslandProcurementService';

// Ordered most recent → oldest
const ALL_QUOTES = [
  MAGENTA_OFFICIAL_QUOTATION_20261224,
  MAGENTA_OFFICIAL_QUOTATION_20261127,
  MAGENTA_OFFICIAL_QUOTATION_202611,
].sort((a, b) => String(b.date).localeCompare(String(a.date)));

const QUOTES_BY_ID = Object.fromEntries(ALL_QUOTES.map((q) => [q.quoteId, q]));

export default function MagentaQuotationClient() {
  const { canSeeCostTier } = useSurfacePolicy();
  const [selectedQuoteId, setSelectedQuoteId] = useState(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('quote');
      if (q && QUOTES_BY_ID[q]) return q;
    }
    return ALL_QUOTES[0].quoteId;
  });
  const [showInternalAudit, setShowInternalAudit] = useState(false);
  const [attachedDocs, setAttachedDocs] = useState([]);

  const showAudit = Boolean(canSeeCostTier && showInternalAudit);
  const quote = QUOTES_BY_ID[selectedQuoteId] || ALL_QUOTES[0];

  const handleSelectQuote = (quoteId) => {
    setSelectedQuoteId(quoteId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('quote', quoteId);
      window.history.replaceState({}, '', url.toString());
    }
  };

  // Load any attached PDFs/CoAs for the selected quote via documentsRepository
  useEffect(() => {
    let active = true;
    documentsRepository
      .listDocumentsByEntity({ entityId: quote.quoteId, maxLimit: 20 })
      .then((docs) => {
        if (active) setAttachedDocs(Array.isArray(docs) ? docs : []);
      })
      .catch(() => {
        if (active) setAttachedDocs([]);
      });
    return () => {
      active = false;
    };
  }, [quote.quoteId]);

  const handlePrint = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  const overviewRows = useMemo(
    () =>
      ALL_QUOTES.map((q) => {
        const isExpired = q.validUntil && q.validUntil < new Date().toISOString().slice(0, 10);
        return {
          quoteId: q.quoteId,
          date: q.date,
          validUntil: q.validUntil,
          supplierName: q.supplier?.companyName || 'Lotusland Limited',
          itemCount: q.items?.length || 0,
          totalGrams: q.totals?.totalQuantityGrams || 0,
          grandTotalUSD: q.totals?.grandTotalUSD || 0,
          status: isExpired ? 'archived' : 'active',
          statusLabel: isExpired ? 'Historical' : 'Active Quote',
        };
      }),
    []
  );

  const overviewColumns = [
    {
      key: 'quoteId',
      header: 'Quotation Ref',
      label: 'Quotation Ref',
      width: '22%',
      render: (val) => {
        const active = val === selectedQuoteId;
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {active && <CheckCircle2 size={14} color="#003666" />}
            <span style={{ fontWeight: active ? 800 : 600, color: '#003666', fontFamily: 'monospace' }}>
              {val}
            </span>
          </div>
        );
      },
    },
    {
      key: 'date',
      header: 'Date',
      label: 'Date',
      width: '13%',
      render: (val) => <span style={{ color: '#0f172a', fontWeight: 600 }}>{val}</span>,
    },
    {
      key: 'supplierName',
      header: 'Supplier',
      label: 'Supplier',
      width: '18%',
      render: (val) => <span style={{ color: '#334155', fontWeight: 650 }}>{val}</span>,
    },
    {
      key: 'itemCount',
      header: 'Items',
      label: 'Items',
      width: '8%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 650, color: '#334155' }}>{val}</span>,
    },
    {
      key: 'totalGrams',
      header: 'Mass (g)',
      label: 'Mass (g)',
      width: '10%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 700, color: '#0f172a' }}>{val} g</span>,
    },
    {
      key: 'grandTotalUSD',
      header: 'Total (USD)',
      label: 'Total (USD)',
      width: '15%',
      align: 'right',
      render: (val) => (
        <span style={{ fontWeight: 800, color: '#003666' }}>
          ${val.toLocaleString('en-US', { minimumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      label: 'Status',
      width: '14%',
      align: 'right',
      render: (val, row) => <StatusBadge status={val} label={row.statusLabel} />,
    },
  ];

  const lineColumns = [
    {
      key: 'itemNumber',
      header: '#',
      label: '#',
      width: '5%',
      align: 'center',
      render: (val) => (
        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#64748b' }}>
          {val}
        </span>
      ),
    },
    {
      key: 'apiName',
      header: 'API Active Principle & CAS',
      label: 'API Active Principle & CAS',
      width: showAudit ? '28%' : '34%',
      render: (_val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, color: '#003666', fontSize: '0.90rem' }}>
              {row.apiName}
            </span>
            {row.datasheetHref && (
              <Link
                href={row.datasheetHref}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '0.68rem',
                  fontWeight: 700,
                  color: '#1a73e8',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  padding: '2px 7px',
                  borderRadius: '999px',
                  textDecoration: 'none',
                  whiteSpace: 'nowrap',
                }}
                title={`Open shareable technical datasheet for ${row.apiName}`}
              >
                <FileText size={11} />
                <span>Technical Datasheet</span>
              </Link>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.70rem', color: '#64748b' }}>
            <span>CAS: {row.casNumber}</span>
            <span>·</span>
            <span>{row.grade}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'therapeuticClass',
      header: 'Therapeutic Class',
      label: 'Therapeutic Class',
      width: '20%',
      render: (val) => (
        <span style={{
          fontSize: '0.72rem',
          fontWeight: 650,
          backgroundColor: '#eff6ff',
          color: '#1e40af',
          padding: '2px 8px',
          borderRadius: '4px',
          display: 'inline-block',
        }}>
          {val}
        </span>
      ),
    },
    {
      key: 'quantityGrams',
      header: 'Quantity',
      label: 'Quantity',
      width: '11%',
      align: 'right',
      render: (val) => (
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.90rem' }}>
            {val} g
          </span>
        </div>
      ),
    },
    ...(showAudit
      ? [
          {
            key: 'lotuslandUnitCostUSD',
            header: 'Net Cost / g (-25%)',
            label: 'Net Cost / g (-25%)',
            width: '12%',
            align: 'right',
            render: (val) => (
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontWeight: 700, color: '#0284c7', fontSize: '0.84rem' }}>
                  ${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
                <div style={{ fontSize: '0.64rem', color: '#64748b' }}>
                  Admin Cost
                </div>
              </div>
            ),
          },
        ]
      : []),
    {
      key: 'unitPriceUSD',
      header: showAudit ? 'Quoted / g (+6%)' : 'Unit Price (USD / g)',
      label: 'Unit Price (USD / g)',
      width: showAudit ? '12%' : '15%',
      align: 'right',
      render: (val) => (
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontWeight: 800, color: '#166534', fontSize: '0.92rem' }}>
            ${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
        </div>
      ),
    },
    {
      key: 'lineTotalUSD',
      header: 'Line Total (USD)',
      label: 'Line Total (USD)',
      width: '15%',
      align: 'right',
      render: (val) => (
        <div style={{ textAlign: 'right' }}>
          <span style={{ fontWeight: 850, color: '#003666', fontSize: '0.94rem' }}>
            ${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </span>
        </div>
      ),
    },
  ];

  const isSelectedExpired =
    quote.validUntil && quote.validUntil < new Date().toISOString().slice(0, 10);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <PublicUnifiedHeader
        brandHref="/lotusland"
        loginRedirect="/b2b/quotes/magenta"
        hideCurrencySelector={true}
        hideAccountManager={true}
        breadcrumb={[
          { label: 'B2B Quotations', href: '/lotusland' },
          { label: 'Lotusland Limited' },
          { label: quote.quoteId },
        ]}
        extraActions={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {canSeeCostTier && (
              <button
                type="button"
                onClick={() => setShowInternalAudit(!showInternalAudit)}
                className="puh-btn puh-btn-ghost"
                title="Admin only: toggle internal supplier discount & commission audit"
              >
                <span className="puh-btn-label">
                  {showAudit ? 'Admin Audit (ON)' : 'Client View'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="puh-btn"
              style={{
                background: '#2563eb',
                border: '1px solid #1d4ed8',
                color: '#ffffff',
                fontWeight: 600,
              }}
            >
              <Printer size={14} />
              <span className="puh-btn-label">Print / Save PDF</span>
            </button>
          </div>
        }
      />

      <main className="atlas-page-shell" style={{ flex: 1, width: '100%', paddingBottom: '5.5rem' }}>
        <AtlasLeftRailLayout
          title="Lotusland Limited"
          status={isSelectedExpired ? 'archived' : 'active'}
          statusLabel="USD"
          entityId={quote.quoteId}
          storageKey="atlas_rail_magenta_quotes_v2"
          propertiesTitle="Quotation Summary"
          properties={[
            { label: 'Supplier', value: 'Lotusland Limited' },
            { label: 'Client', value: 'Magenta Pharma' },
            { label: 'Selected Ref', value: quote.quoteId, copyable: true },
            { label: 'Quotes Shown', value: String(ALL_QUOTES.length) },
            { label: 'Currency', value: 'USD' },
            {
              label: 'Selected Total',
              value: `$${quote.totals.grandTotalUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}`,
            },
          ]}
          primaryAction={{
            label: 'Print / Save PDF',
            icon: Printer,
            onClick: handlePrint,
          }}
          links={[{ label: 'Lotusland Audit Ledger', href: '/lotusland' }]}
          mobileTriggerLabel="Supplier & Quote Info"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <Breadcrumb
              items={[
                { label: 'B2B Procurement', href: '/lotusland' },
                { label: 'Lotusland Limited', href: '/lotusland' },
                { label: 'Magenta Quotations' },
              ]}
            />

            {/* ── 1. Master Table: All Quotations (Newest → Oldest) ── */}
            <div
              className="no-print"
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <FileText size={16} color="#003666" />
                  <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Official Quotations — Ordered Newest First ({ALL_QUOTES.length})
                  </span>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                  Click a row to view full line items
                </span>
              </div>

              <DataTable
                data={overviewRows}
                columns={overviewColumns}
                keyField="quoteId"
                onRowClick={(row) => handleSelectQuote(row.quoteId)}
                emptyMessage="No quotations available."
              />
            </div>

            {/* ── 2. Selected Quotation Header ── */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                padding: '1.25rem 1.5rem',
                boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    <StatusBadge
                      status={isSelectedExpired ? 'archived' : 'active'}
                      label={isSelectedExpired ? 'Historical Reference' : 'Active Official Quote'}
                    />
                    <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      Reference: <CopyableId value={quote.quoteId} />
                    </span>
                  </div>
                  <h1 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: '#003666' }}>
                    {quote.supplier?.companyName || 'Lotusland Limited'} · Official Quotation for Magenta
                  </h1>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                    Bulk API supply quotation for {quote.client.companyName}.
                  </p>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.70rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>
                    Quotation Date
                  </div>
                  <div style={{ fontSize: '0.90rem', fontWeight: 750, color: '#0f172a' }}>
                    {quote.date}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: isSelectedExpired ? '#64748b' : '#d97706', fontWeight: 650, marginTop: '2px' }}>
                    Valid until: {quote.validUntil}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                  gap: '1rem',
                  marginTop: '1rem',
                  paddingTop: '1rem',
                  borderTop: '1px solid #e2e8f0',
                }}
              >
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Supplier
                  </div>
                  <div style={{ fontWeight: 750, color: '#0f172a', fontSize: '0.84rem' }}>
                    {quote.supplier?.companyName || 'Lotusland Limited'}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                    {quote.commercialTerms?.incoterm || 'CIP Dubai / Express Cold-Chain Air Courier'}
                  </div>
                </div>

                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Billed To (Client)
                  </div>
                  <div style={{ fontWeight: 750, color: '#0f172a', fontSize: '0.84rem' }}>
                    {quote.client.companyName}
                  </div>
                  <div style={{ fontSize: '0.74rem', color: '#64748b', marginTop: '2px' }}>
                    {quote.client.contactName ? `Attn: ${quote.client.contactName} · ` : ''}TRN: {quote.client.trn}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: '2px' }}>
                    Terms: {quote.client.paymentTerms}
                  </div>
                </div>
              </div>
            </div>

            {/* ── 3. Clean Client-Facing KPIs (Zero Discount/Commission Exposure) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.06)' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Quotation (USD)
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#003666', marginTop: '3px' }}>
                  ${quote.totals.grandTotalUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </div>
                <div style={{ fontSize: '0.70rem', color: '#16a34a', fontWeight: 650, marginTop: '2px' }}>
                  Supplier: {quote.supplier?.companyName || 'Lotusland Limited'}
                </div>
              </div>

              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.06)' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Quantity
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                  {quote.totals.totalQuantityGrams} g
                </div>
                <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>
                  Net API Mass
                </div>
              </div>

              {showAudit ? (
                <>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.06)' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Net Cost (-25%)
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0284c7', marginTop: '3px' }}>
                      ${quote.totals.lotuslandNetCostUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>
                      Admin Only · Internal Cost Basis
                    </div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.06)' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Commission (+6%)
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#16a34a', marginTop: '3px' }}>
                      +${quote.totals.mediluxeGrossMarginUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#16a34a', fontWeight: 700, marginTop: '2px' }}>
                      Admin Only · Mediluxe Margin
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.06)' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Active Line Items
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                      {quote.items.length}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>
                      Bulk API Principles
                    </div>
                  </div>
                  <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px', boxShadow: '0 1px 2px rgba(60,64,67,0.06)' }}>
                    <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                      Validity
                    </span>
                    <div style={{ fontSize: '1.25rem', fontWeight: 850, color: isSelectedExpired ? '#64748b' : '#16a34a', marginTop: '3px' }}>
                      {quote.validUntil}
                    </div>
                    <div style={{ fontSize: '0.70rem', color: '#64748b', marginTop: '2px' }}>
                      {quote.commercialTerms?.incoterm || 'Express Cold-Chain'}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* ── 4. Line Items Table ── */}
            <div
              style={{
                backgroundColor: '#ffffff',
                borderRadius: '8px',
                border: '1px solid #dadce0',
                boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  padding: '12px 16px',
                  borderBottom: '1px solid #e2e8f0',
                  backgroundColor: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Box size={16} color="#003666" />
                  <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Quotation Line Items ({quote.items.length} Active Principles)
                  </span>
                </div>
                <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                  Air courier cold-chain delivery: 5–7 business days
                </span>
              </div>

              <DataTable
                data={quote.items}
                columns={lineColumns}
                keyField="itemNumber"
                emptyMessage="No items in this quotation."
              />

              <div
                style={{
                  padding: '14px 18px',
                  backgroundColor: '#f8fafc',
                  borderTop: '2px solid #cbd5e1',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                  All {quote.items.length} APIs supplied with batch Certificate of Analysis (HPLC &amp; MS identity).
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                    Grand Total (USD):
                  </span>
                  <div style={{ fontSize: '1.30rem', fontWeight: 850, color: '#003666' }}>
                    ${quote.totals.grandTotalUSD.toLocaleString('en-US', { minimumFractionDigits: 2 })} USD
                  </div>
                </div>
              </div>
            </div>

            {/* ── 5. Attached Documents (from documentsRepository) ── */}
            {attachedDocs.length > 0 && (
              <div
                style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '8px',
                  border: '1px solid #dadce0',
                  padding: '12px 16px',
                  boxShadow: '0 1px 2px rgba(60,64,67,0.06)',
                }}
              >
                <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '8px' }}>
                  Attached Documents ({attachedDocs.length})
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {attachedDocs.map((d) => (
                    <a
                      key={d.id}
                      href={d.downloadUrl || d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#1a73e8',
                        backgroundColor: '#eff6ff',
                        border: '1px solid #bfdbfe',
                        borderRadius: '6px',
                        padding: '6px 10px',
                        textDecoration: 'none',
                      }}
                    >
                      <FileText size={13} />
                      <span>{d.title || d.documentType || d.id}</span>
                      <ExternalLink size={12} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </AtlasLeftRailLayout>
      </main>
    </div>
  );
}
