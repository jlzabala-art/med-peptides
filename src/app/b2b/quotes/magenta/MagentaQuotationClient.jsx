'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Box,
  Printer,
  CheckCircle2,
  ExternalLink,
  Search,
  History,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import CopyableId from '@/components/ui/CopyableId';
import Breadcrumb from '@/components/ui/Breadcrumb';
import StatusBadge from '@/components/ui/StatusBadge';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import { Tabs } from '@/components/ui/Tabs';
import EmptyState from '@/components/ui/EmptyState';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';
import { documentsRepository } from '@/repositories';
import {
  LOTUSLAND_INVOICES_REGISTRY,
  MAGENTA_OFFICIAL_QUOTATION_202611,
  MAGENTA_OFFICIAL_QUOTATION_20261127,
  MAGENTA_OFFICIAL_QUOTATION_20261224,
} from '@/services/lotuslandProcurementService';

const TODAY_ISO = '2026-12-24';

function normalizeProductKey(name) {
  return String(name || '')
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/\bbulk api\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function buildUnifiedRecords() {
  const official = [
    MAGENTA_OFFICIAL_QUOTATION_20261224,
    MAGENTA_OFFICIAL_QUOTATION_20261127,
    MAGENTA_OFFICIAL_QUOTATION_202611,
  ].map((q) => {
    const expired = Boolean(q.validUntil && q.validUntil < TODAY_ISO);
    return {
      recordId: q.quoteId,
      recordType: expired ? 'historical_quote' : 'active_quote',
      typeLabel: expired ? 'Historical Quote' : 'Active Quote',
      status: expired ? 'archived' : 'active',
      statusLabel: expired ? 'Historical' : 'Active Quote',
      date: q.date,
      validUntil: q.validUntil,
      supplierName: q.supplier?.companyName || 'Lotusland Limited',
      client: q.client,
      commercialTerms: q.commercialTerms,
      currency: q.totals?.currency || 'USD',
      totalQuantityGrams: Number(q.totals?.totalQuantityGrams || 0),
      grandTotalUSD: Number(q.totals?.grandTotalUSD || 0),
      lotuslandNetCostUSD: Number(q.totals?.lotuslandNetCostUSD || 0),
      mediluxeGrossMarginUSD: Number(q.totals?.mediluxeGrossMarginUSD || 0),
      isOfficialQuote: true,
      items: (q.items || []).map((it, idx) => ({
        itemNumber: it.itemNumber || idx + 1,
        apiName: it.apiName,
        datasheetHref: it.datasheetHref || null,
        casNumber: it.casNumber || 'Available on CoA',
        therapeuticClass: it.therapeuticClass || 'Bulk API',
        grade: it.grade || 'Compounding Reference Grade',
        quantityGrams: Number(it.quantityGrams || 0),
        lotuslandUnitCostUSD: Number(it.lotuslandUnitCostUSD || 0),
        unitPriceUSD: Number(it.unitPriceUSD || 0),
        lineTotalUSD: Number(it.lineTotalUSD || 0),
      })),
    };
  });

  const invoices = (LOTUSLAND_INVOICES_REGISTRY || []).map((inv) => {
    const rate = Number(inv.rateToUSD || 1);
    const items = (inv.items || []).map((it, idx) => {
      const qty = Number(it.quantityGrams || it.quantity || 0);
      const unitUsd = Number((Number(it.unitPrice || 0) * rate).toFixed(2));
      const lineUsd = Number((Number(it.lineTotal || unitUsd * qty) * rate).toFixed(2));
      return {
        itemNumber: idx + 1,
        apiName: it.name || it.apiName || 'API Principle',
        datasheetHref: null,
        casNumber: it.casNumber || 'On Invoice / CoA',
        therapeuticClass: it.category === 'api_raw_materials' ? 'Bulk API Raw Material' : (it.category || 'Bulk API'),
        grade: inv.currency && inv.currency !== 'USD' ? `Converted from ${inv.currency}` : 'Verified Supply Invoice',
        quantityGrams: qty,
        lotuslandUnitCostUSD: unitUsd,
        unitPriceUSD: unitUsd,
        lineTotalUSD: lineUsd,
      };
    });
    const totalGrams = Number(
      items.reduce((acc, it) => acc + (Number(it.quantityGrams) || 0), 0).toFixed(2)
    );
    return {
      recordId: inv.invoiceNumber,
      recordType: 'purchased_invoice',
      typeLabel: 'Purchased',
      status: 'completed',
      statusLabel: 'Purchased',
      date: inv.date,
      validUntil: null,
      supplierName: 'Lotusland Limited',
      client: {
        companyName: inv.buyer || 'Magenta Pharma Medicine Trading LLC',
        trn: '100574948400003',
        paymentTerms: 'Completed Allocation',
      },
      commercialTerms: {
        incoterm: inv.notes || 'Historical Lotusland Allocation',
      },
      currency: 'USD',
      totalQuantityGrams: totalGrams,
      grandTotalUSD: Number(inv.grandTotalUSD || inv.grandTotal || 0),
      lotuslandNetCostUSD: Number(inv.grandTotalUSD || inv.grandTotal || 0),
      mediluxeGrossMarginUSD: 0,
      isOfficialQuote: false,
      items,
    };
  });

  return [...official, ...invoices].sort((a, b) => String(b.date).localeCompare(String(a.date)));
}

function buildProductPriceHistory(records) {
  const map = new Map();
  for (const rec of records) {
    for (const it of rec.items) {
      const key = normalizeProductKey(it.apiName);
      if (!key) continue;
      if (!map.has(key)) {
        map.set(key, {
          productKey: key,
          productName: it.apiName,
          datasheetHref: it.datasheetHref || null,
          entries: [],
        });
      }
      const bucket = map.get(key);
      if (!bucket.datasheetHref && it.datasheetHref) {
        bucket.datasheetHref = it.datasheetHref;
      }
      bucket.entries.push({
        ref: rec.recordId,
        date: rec.date,
        typeLabel: rec.typeLabel,
        status: rec.status,
        quantityGrams: it.quantityGrams,
        unitPriceUSD: it.unitPriceUSD,
        lineTotalUSD: it.lineTotalUSD,
      });
    }
  }

  return [...map.values()]
    .map((p) => {
      const sorted = [...p.entries].sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const prices = sorted.map((e) => e.unitPriceUSD).filter((n) => Number.isFinite(n) && n > 0);
      const latest = sorted[0];
      const minPrice = prices.length ? Math.min(...prices) : 0;
      const maxPrice = prices.length ? Math.max(...prices) : 0;
      return {
        ...p,
        entries: sorted,
        lastDate: latest?.date || '—',
        lastRef: latest?.ref || '—',
        lastTypeLabel: latest?.typeLabel || '—',
        lastStatus: latest?.status || 'archived',
        lastQty: latest?.quantityGrams || 0,
        lastUnitPriceUSD: latest?.unitPriceUSD || 0,
        minPriceUSD: minPrice,
        maxPriceUSD: maxPrice,
        occurrences: sorted.length,
      };
    })
    .sort((a, b) => String(b.lastDate).localeCompare(String(a.lastDate)));
}

const fmtUsd = (val) =>
  `$${Number(val || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function MagentaQuotationClient() {
  const { canSeeCostTier } = useSurfacePolicy();
  const allRecords = useMemo(() => buildUnifiedRecords(), []);
  const allProductHistory = useMemo(() => buildProductPriceHistory(allRecords), [allRecords]);

  const [activeTab, setActiveTab] = useState('records');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | active_quote | historical_quote | purchased_invoice
  const [periodFilter, setPeriodFilter] = useState('all'); // all | 90d | 2026 | 2025
  const [showInternalAudit, setShowInternalAudit] = useState(false);
  const [attachedDocs, setAttachedDocs] = useState([]);

  const [selectedRecordId, setSelectedRecordId] = useState(() => {
    if (typeof window !== 'undefined') {
      const q = new URLSearchParams(window.location.search).get('quote');
      if (q && allRecords.some((r) => r.recordId === q)) return q;
    }
    return allRecords[0]?.recordId || 'QT-MAG-20261224';
  });

  const showAudit = Boolean(canSeeCostTier && showInternalAudit);

  const handleSelectRecord = (recordId) => {
    setSelectedRecordId(recordId);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('quote', recordId);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setPeriodFilter('all');
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter((rec) => {
      if (typeFilter !== 'all' && rec.recordType !== typeFilter) return false;
      if (periodFilter === '90d' && rec.date < '2026-09-25') return false;
      if (periodFilter === '2026' && !rec.date.startsWith('2026')) return false;
      if (periodFilter === '2025' && !rec.date.startsWith('2025')) return false;
      if (!q) return true;
      const inHeader =
        rec.recordId.toLowerCase().includes(q) ||
        rec.supplierName.toLowerCase().includes(q) ||
        rec.typeLabel.toLowerCase().includes(q);
      const inItems = rec.items.some((it) => it.apiName.toLowerCase().includes(q));
      return inHeader || inItems;
    });
  }, [allRecords, searchQuery, typeFilter, periodFilter]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allProductHistory;
    return allProductHistory.filter(
      (p) =>
        p.productName.toLowerCase().includes(q) ||
        p.entries.some((e) => e.ref.toLowerCase().includes(q))
    );
  }, [allProductHistory, searchQuery]);

  const selectedRecord = useMemo(
    () => allRecords.find((r) => r.recordId === selectedRecordId) || filteredRecords[0] || allRecords[0],
    [allRecords, selectedRecordId, filteredRecords]
  );

  // Load any attached PDFs/CoAs for the selected record via documentsRepository
  useEffect(() => {
    if (!selectedRecord?.recordId) return;
    let active = true;
    documentsRepository
      .listDocumentsByEntity({ entityId: selectedRecord.recordId, maxLimit: 20 })
      .then((docs) => {
        if (active) setAttachedDocs(Array.isArray(docs) ? docs : []);
      })
      .catch(() => {
        if (active) setAttachedDocs([]);
      });
    return () => {
      active = false;
    };
  }, [selectedRecord?.recordId]);

  const kpis = useMemo(() => {
    const totalValue = filteredRecords.reduce((acc, r) => acc + r.grandTotalUSD, 0);
    const totalMass = filteredRecords.reduce((acc, r) => acc + r.totalQuantityGrams, 0);
    const uniqueProds = new Set();
    for (const r of filteredRecords) {
      for (const it of r.items) uniqueProds.add(normalizeProductKey(it.apiName));
    }
    return {
      count: filteredRecords.length,
      totalValue,
      totalMass: Number(totalMass.toFixed(1)),
      uniqueProducts: activeTab === 'history' ? filteredProducts.length : uniqueProds.size,
    };
  }, [filteredRecords, filteredProducts, activeTab]);

  const hasActiveFilters = Boolean(searchQuery.trim() || typeFilter !== 'all' || periodFilter !== 'all');

  const activeFilterChips = [];
  if (typeFilter !== 'all') {
    activeFilterChips.push({
      key: 'type',
      label: 'Type',
      value: typeFilter.replace('_', ' '),
      onRemove: () => setTypeFilter('all'),
    });
  }
  if (periodFilter !== 'all') {
    activeFilterChips.push({
      key: 'period',
      label: 'Period',
      value: periodFilter === '90d' ? 'Last 90 days' : periodFilter,
      onRemove: () => setPeriodFilter('all'),
    });
  }

  const overviewColumns = [
    {
      key: 'recordId',
      header: 'Reference',
      label: 'Reference',
      width: '21%',
      render: (val) => {
        const active = val === selectedRecord?.recordId;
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
      width: '12%',
      render: (val) => <span style={{ color: '#0f172a', fontWeight: 600 }}>{val}</span>,
    },
    {
      key: 'typeLabel',
      header: 'Type',
      label: 'Type',
      width: '14%',
      render: (val, row) => <StatusBadge status={row.status} label={val} />,
    },
    {
      key: 'supplierName',
      header: 'Supplier',
      label: 'Supplier',
      width: '16%',
      render: (val) => <span style={{ color: '#334155', fontWeight: 650 }}>{val}</span>,
    },
    {
      key: 'itemCount',
      header: 'Items',
      label: 'Items',
      width: '8%',
      align: 'right',
      render: (_val, row) => <span style={{ fontWeight: 650, color: '#334155' }}>{row.items.length}</span>,
    },
    {
      key: 'totalQuantityGrams',
      header: 'Mass (g)',
      label: 'Mass (g)',
      width: '11%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 700, color: '#0f172a' }}>{val} g</span>,
    },
    {
      key: 'grandTotalUSD',
      header: 'Total (USD)',
      label: 'Total (USD)',
      width: '18%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#003666' }}>{fmtUsd(val)}</span>,
    },
  ];

  const lineColumns = [
    {
      key: 'itemNumber',
      header: '#',
      label: '#',
      width: '5%',
      align: 'center',
      render: (val) => <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#64748b' }}>{val}</span>,
    },
    {
      key: 'apiName',
      header: 'API Active Principle & CAS',
      label: 'API Active Principle & CAS',
      width: showAudit ? '28%' : '35%',
      render: (_val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, color: '#003666', fontSize: '0.90rem' }}>{row.apiName}</span>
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
              >
                <FileText size={11} />
                <span>Technical Datasheet</span>
              </Link>
            )}
          </div>
          <div style={{ fontSize: '0.70rem', color: '#64748b' }}>
            CAS: {row.casNumber} · {row.grade}
          </div>
        </div>
      ),
    },
    {
      key: 'therapeuticClass',
      header: 'Category',
      label: 'Category',
      width: '19%',
      render: (val) => (
        <span style={{ fontSize: '0.72rem', fontWeight: 650, backgroundColor: '#eff6ff', color: '#1e40af', padding: '2px 8px', borderRadius: '4px', display: 'inline-block' }}>
          {val}
        </span>
      ),
    },
    {
      key: 'quantityGrams',
      header: 'Qty (g)',
      label: 'Qty (g)',
      width: '10%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#0f172a' }}>{val} g</span>,
    },
    ...(showAudit
      ? [
          {
            key: 'lotuslandUnitCostUSD',
            header: 'Net Cost / g',
            label: 'Net Cost / g',
            width: '12%',
            align: 'right',
            render: (val) => (
              <div style={{ textAlign: 'right' }}>
                <span style={{ fontWeight: 700, color: '#0284c7', fontSize: '0.84rem' }}>{fmtUsd(val)}</span>
                <div style={{ fontSize: '0.64rem', color: '#64748b' }}>Admin Only</div>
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
      render: (val) => <span style={{ fontWeight: 800, color: '#166534' }}>{fmtUsd(val)}</span>,
    },
    {
      key: 'lineTotalUSD',
      header: 'Line Total (USD)',
      label: 'Line Total (USD)',
      width: '16%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 850, color: '#003666' }}>{fmtUsd(val)}</span>,
    },
  ];

  const productHistoryColumns = [
    {
      key: 'productName',
      header: 'Product (Purchased / Quoted to Magenta)',
      label: 'Product',
      width: '30%',
      render: (val, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 800, color: '#003666' }}>{val}</span>
          {row.datasheetHref && (
            <Link
              href={row.datasheetHref}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: '0.68rem', fontWeight: 700, color: '#1a73e8', textDecoration: 'none' }}
            >
              Datasheet ↗
            </Link>
          )}
        </div>
      ),
    },
    {
      key: 'lastDate',
      header: 'Last Date',
      label: 'Last Date',
      width: '12%',
      render: (val) => <span style={{ fontWeight: 600, color: '#0f172a' }}>{val}</span>,
    },
    {
      key: 'lastRef',
      header: 'Last Ref',
      label: 'Last Ref',
      width: '17%',
      render: (val) => <CopyableId value={val} />,
    },
    {
      key: 'lastQty',
      header: 'Last Qty',
      label: 'Last Qty',
      width: '9%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 650 }}>{val} g</span>,
    },
    {
      key: 'lastUnitPriceUSD',
      header: 'Last Price / g',
      label: 'Last Price / g',
      width: '13%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#166534' }}>{fmtUsd(val)}</span>,
    },
    {
      key: 'range',
      header: 'Min – Max (USD/g)',
      label: 'Min – Max',
      width: '13%',
      align: 'right',
      render: (_val, row) => (
        <span style={{ fontSize: '0.78rem', color: '#475569' }}>
          {row.minPriceUSD === row.maxPriceUSD
            ? fmtUsd(row.minPriceUSD)
            : `${fmtUsd(row.minPriceUSD)} – ${fmtUsd(row.maxPriceUSD)}`}
        </span>
      ),
    },
    {
      key: 'occurrences',
      header: 'Records',
      label: 'Records',
      width: '6%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 700, color: '#003666' }}>{val}</span>,
    },
  ];

  const handlePrint = () => {
    if (typeof window !== 'undefined') window.print();
  };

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
          { label: 'Magenta' },
        ]}
        extraActions={
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            {canSeeCostTier && (
              <button
                type="button"
                onClick={() => setShowInternalAudit(!showInternalAudit)}
                className="puh-btn puh-btn-ghost"
                title="Admin only: toggle internal cost & commission audit"
              >
                <span className="puh-btn-label">{showAudit ? 'Admin Audit (ON)' : 'Client View'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="puh-btn"
              style={{ background: '#2563eb', border: '1px solid #1d4ed8', color: '#ffffff', fontWeight: 600 }}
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
          status="active"
          statusLabel="USD"
          entityId={selectedRecord?.recordId || 'QT-MAG-20261224'}
          storageKey="atlas_rail_magenta_quotes_v3"
          propertiesTitle="Client Portal Summary"
          properties={[
            { label: 'Supplier', value: 'Lotusland Limited' },
            { label: 'Client', value: 'Magenta Pharma' },
            { label: 'Total Records', value: String(allRecords.length) },
            { label: 'Unique Products', value: String(allProductHistory.length) },
            { label: 'Selected Ref', value: selectedRecord?.recordId || '—', copyable: true },
            { label: 'Currency', value: 'USD' },
          ]}
          primaryAction={{ label: 'Print / Save PDF', icon: Printer, onClick: handlePrint }}
          links={[{ label: 'Lotusland Audit Ledger', href: '/lotusland' }]}
          mobileTriggerLabel="Supplier & Summary"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <Breadcrumb
              items={[
                { label: 'B2B Procurement', href: '/lotusland' },
                { label: 'Lotusland Limited', href: '/lotusland' },
                { label: 'Magenta Quotations & History' },
              ]}
            />

            {/* ── 4 Dynamic KPIs (Golden Rule #22) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Matching Quotes / Orders
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#003666', marginTop: '3px' }}>
                  {kpis.count}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  {hasActiveFilters ? 'Matching active filters' : 'Entire Magenta history'}
                </div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Value (USD)
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                  {fmtUsd(kpis.totalValue)}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 650, marginTop: '2px' }}>
                  Supplier: Lotusland Limited
                </div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Mass (g)
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                  {kpis.totalMass} g
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Net API Mass
                </div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Unique Products
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#003666', marginTop: '3px' }}>
                  {kpis.uniqueProducts}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  Quoted or purchased by Magenta
                </div>
              </div>
            </div>

            {/* ── Global Search Bar First (Golden Rule #7) ── */}
            <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <GlobalSearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Search Magenta's historical prices, products (e.g. Cartalax, BPC-157, Tirzepatide) or invoice ref..."
                resultCount={activeTab === 'history' ? filteredProducts.length : filteredRecords.length}
                namespace="magenta-quotes-history"
                size="lg"
                filters={activeFilterChips}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All Records' },
                  { id: 'active_quote', label: 'Active Quote' },
                  { id: 'historical_quote', label: 'Historical Quote' },
                  { id: 'purchased_invoice', label: 'Purchased' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTypeFilter(opt.id)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '0.74rem',
                      fontWeight: typeFilter === opt.id ? 700 : 500,
                      cursor: 'pointer',
                      border: `1px solid ${typeFilter === opt.id ? '#003666' : '#dadce0'}`,
                      backgroundColor: typeFilter === opt.id ? '#003666' : '#ffffff',
                      color: typeFilter === opt.id ? '#ffffff' : '#3c4043',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
                <span style={{ color: '#cbd5e1', margin: '0 4px' }}>|</span>
                {[
                  { id: 'all', label: 'All Time' },
                  { id: '90d', label: 'Last 90d' },
                  { id: '2026', label: '2026' },
                  { id: '2025', label: '2025' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPeriodFilter(opt.id)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '0.74rem',
                      fontWeight: periodFilter === opt.id ? 700 : 500,
                      cursor: 'pointer',
                      border: `1px solid ${periodFilter === opt.id ? '#0d9488' : '#dadce0'}`,
                      backgroundColor: periodFilter === opt.id ? '#f0fdfa' : '#ffffff',
                      color: periodFilter === opt.id ? '#0f766e' : '#3c4043',
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '999px',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: '1px solid #fecaca',
                      backgroundColor: '#fef2f2',
                      color: '#dc2626',
                    }}
                  >
                    Reset filters
                  </button>
                )}
              </div>
            </div>

            {/* ── Tabs: Quotations & Orders vs Price History by Product ── */}
            <Tabs
              activeTab={activeTab}
              onChange={setActiveTab}
              tabs={[
                { id: 'records', label: `Quotations & Orders (${filteredRecords.length})`, icon: FileText },
                { id: 'history', label: `Price History by Product (${filteredProducts.length})`, icon: History },
              ]}
            />

            {activeTab === 'records' ? (
              <>
                <div
                  className="no-print"
                  style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden' }}
                >
                  {filteredRecords.length === 0 ? (
                    <EmptyState
                      icon={Search}
                      title="No matching quotations or orders"
                      subtitle="Try clearing your search term or adjusting the type/period filters."
                      action={{ label: 'Reset filters', onClick: resetFilters }}
                      compact
                    />
                  ) : (
                    <DataTable
                      data={filteredRecords}
                      columns={overviewColumns}
                      keyField="recordId"
                      onRowClick={(row) => handleSelectRecord(row.recordId)}
                      emptyMessage="No quotations or orders available."
                    />
                  )}
                </div>

                {selectedRecord && (
                  <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden' }}>
                    <div style={{ padding: '14px 18px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <StatusBadge status={selectedRecord.status} label={selectedRecord.typeLabel} />
                          <CopyableId value={selectedRecord.recordId} />
                          <span style={{ fontSize: '0.76rem', color: '#64748b' }}>· {selectedRecord.date}</span>
                        </div>
                        <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#003666', marginTop: '4px' }}>
                          {selectedRecord.supplierName} — {selectedRecord.client.companyName}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '2px' }}>
                          {selectedRecord.client.contactName ? `Attn: ${selectedRecord.client.contactName} · ` : ''}
                          {selectedRecord.validUntil ? `Valid until: ${selectedRecord.validUntil}` : 'Historical supply invoice'}
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                          Total (USD)
                        </div>
                        <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#003666' }}>
                          {fmtUsd(selectedRecord.grandTotalUSD)}
                        </div>
                        {showAudit && selectedRecord.isOfficialQuote && (
                          <div style={{ fontSize: '0.70rem', color: '#16a34a', fontWeight: 700 }}>
                            Net: {fmtUsd(selectedRecord.lotuslandNetCostUSD)} · Comm (+6%): +{fmtUsd(selectedRecord.mediluxeGrossMarginUSD)}
                          </div>
                        )}
                      </div>
                    </div>

                    <div style={{ padding: '10px 16px', borderBottom: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Box size={15} color="#003666" />
                      <span style={{ fontWeight: 800, fontSize: '0.82rem', color: '#003666', textTransform: 'uppercase' }}>
                        Line Items ({selectedRecord.items.length})
                      </span>
                    </div>

                    <DataTable
                      data={selectedRecord.items}
                      columns={lineColumns}
                      keyField="itemNumber"
                      emptyMessage="No items in this record."
                    />

                    {attachedDocs.length > 0 && (
                      <div style={{ padding: '12px 16px', borderTop: '1px solid #e2e8f0', backgroundColor: '#f8fafc' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '6px' }}>
                          Attached Documents ({attachedDocs.length})
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                          {attachedDocs.map((d) => (
                            <a
                              key={d.id}
                              href={d.downloadUrl || d.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.76rem', fontWeight: 600, color: '#1a73e8', backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: '6px', padding: '5px 10px', textDecoration: 'none' }}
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
                )}
              </>
            ) : (
              <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden' }}>
                {filteredProducts.length === 0 ? (
                  <EmptyState
                    icon={Search}
                    title="No matching product in Magenta's history"
                    subtitle="This search only covers products previously quoted or purchased by Magenta."
                    action={{ label: 'Clear search', onClick: resetFilters }}
                    compact
                  />
                ) : (
                  <DataTable
                    data={filteredProducts}
                    columns={productHistoryColumns}
                    keyField="productKey"
                    expandableRender={(row) => (
                      <div style={{ padding: '10px 16px', backgroundColor: '#f8fafc', borderTop: '1px solid #e2e8f0' }}>
                        <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', marginBottom: '8px' }}>
                          Full Price History — {row.productName} ({row.entries.length} records)
                        </div>
                        <DataTable
                          data={row.entries}
                          keyField="ref"
                          columns={[
                            { key: 'date', header: 'Date', label: 'Date', width: '16%' },
                            { key: 'ref', header: 'Reference', label: 'Reference', width: '24%', render: (v) => <CopyableId value={v} /> },
                            { key: 'typeLabel', header: 'Type', label: 'Type', width: '18%', render: (v, r) => <StatusBadge status={r.status} label={v} /> },
                            { key: 'quantityGrams', header: 'Qty (g)', label: 'Qty (g)', width: '12%', align: 'right', render: (v) => `${v} g` },
                            { key: 'unitPriceUSD', header: 'Unit Price (USD/g)', label: 'Unit Price', width: '15%', align: 'right', render: (v) => <strong style={{ color: '#166534' }}>{fmtUsd(v)}</strong> },
                            { key: 'lineTotalUSD', header: 'Line Total', label: 'Line Total', width: '15%', align: 'right', render: (v) => fmtUsd(v) },
                          ]}
                        />
                      </div>
                    )}
                    emptyMessage="No product history available."
                  />
                )}
              </div>
            )}
          </div>
        </AtlasLeftRailLayout>
      </main>
    </div>
  );
}
