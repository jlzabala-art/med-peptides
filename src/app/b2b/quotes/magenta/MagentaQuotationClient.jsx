'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  FileText,
  Search,
  History,
  ArrowRight,
  SlidersHorizontal,
  Mail,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import CopyableId from '@/components/ui/CopyableId';
import Breadcrumb from '@/components/ui/Breadcrumb';
import StatusBadge from '@/components/ui/StatusBadge';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import { Tabs } from '@/components/ui/Tabs';
import EmptyState from '@/components/ui/EmptyState';
import {
  GcpMobileSheet,
  GcpMobileSheetContent,
} from '@/components/ui/primitives/GcpMobileSheet';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';
import { customerRepository } from '@/repositories';
import { useEntityDocumentCountsQuery } from '@/hooks/useB2BQuotesData';
import {
  MAGENTA_RECIPIENTS,
  buildUnifiedRecords,
  buildProductPriceHistory,
  normalizeProductKey,
  fmtUsd,
} from './magentaQuotesData';

export default function MagentaQuotationClient({ firestoreQuotes = [], approvalsByQuoteId = {} }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { canSeeCostTier } = useSurfacePolicy();
  const allRecords = useMemo(() => {
    const fsList = Array.isArray(firestoreQuotes) ? firestoreQuotes : [];
    const normalizedFs = fsList
      .filter((fq) => fq.recordId || fq.quotationNumber || fq.id)
      .map((fq) => ({
        ...fq,
        recordId: fq.recordId || fq.quotationNumber || fq.id,
        recordType: fq.recordType || 'active_quote',
        typeLabel: fq.typeLabel || 'Active Quote',
        status: fq.status || 'published',
        date: String(fq.date || fq.publishedAt || fq.updatedAt || '').slice(0, 10),
        supplierName: fq.supplierName || 'Lotusland Limited',
        totalQuantityGrams: Number(fq.totalQuantityGrams || 0),
        grandTotalUSD: Number(fq.grandTotalUSD || 0),
        items: Array.isArray(fq.items) ? fq.items : [],
      }));
    // Firestore is SSOT (Golden Rule #2); static baseline is emergency fallback only
    const fsIds = new Set(normalizedFs.map((r) => r.recordId));
    const fallbackOnly = normalizedFs.length === 0
      ? buildUnifiedRecords()
      : buildUnifiedRecords().filter((r) => !fsIds.has(r.recordId));
    const merged = [...normalizedFs, ...fallbackOnly].sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || ''))
    );
    return merged.map((rec) => {
      const appr = approvalsByQuoteId?.[rec.recordId];
      if (!appr) return rec;
      const isAppr = appr.status === 'approved' || Boolean(appr.approvedAt);
      const isSent = !isAppr && (appr.deliveryStatus === 'sent' || Boolean(appr.lastSentAt));
      const chLabel =
        appr.lastSentChannel === 'whatsapp'
          ? 'WhatsApp'
          : appr.lastSentChannel === 'email_official'
            ? 'Email (PDF)'
            : appr.lastSentChannel === 'email_mailto'
              ? 'Email'
              : '';
      return {
        ...rec,
        deliveryStatus: isAppr ? 'approved' : isSent ? 'sent' : rec.deliveryStatus || 'draft',
        lastSentAt: appr.lastSentAt || '',
        lastSentChannel: appr.lastSentChannel || '',
        status: isAppr ? 'approved' : isSent ? 'sent' : rec.status,
        typeLabel: isAppr
          ? 'Approved'
          : isSent
            ? chLabel
              ? `Sent · ${chLabel}`
              : 'Sent'
            : rec.typeLabel,
      };
    });
  }, [firestoreQuotes, approvalsByQuoteId]);
  const allProductHistory = useMemo(() => buildProductPriceHistory(allRecords), [allRecords]);
  const [recipients, setRecipients] = useState(MAGENTA_RECIPIENTS);
  const [selectedRecipientIds, setSelectedRecipientIds] = useState(() =>
    MAGENTA_RECIPIENTS.map((r) => r.id)
  );
  const { data: docCountsByEntity = {} } = useEntityDocumentCountsQuery(100);

  // Sync recipients live from customerRepository for authorized internal staff only
  useEffect(() => {
    if (!canSeeCostTier) return undefined;
    let active = true;
    customerRepository
      .getCustomerById('bioblend-compounding-pharmacy')
      .then((doc) => {
        if (!active || !Array.isArray(doc?.recipients) || doc.recipients.length === 0) return;
        const normalized = doc.recipients.map((r, idx) => ({
          id: r.id || r.biginContactId || `recipient-${idx}`,
          role: r.role || 'cc',
          name: r.name,
          title: r.title || '',
          email: r.email,
          secondaryEmail: r.secondaryEmail || null,
          phone: r.phone || '',
          biginContactId: r.biginContactId || null,
        }));
        setRecipients(normalized);
        setSelectedRecipientIds(normalized.map((r) => r.id));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canSeeCostTier]);

  const toggleRecipient = (id) => {
    setSelectedRecipientIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const latestQuoteId = allRecords[0]?.recordId || 'QT-MAG-20261224';

  const buildMailtoHref = () => {
    const selected = recipients.filter((r) => selectedRecipientIds.includes(r.id));
    const toList = selected.filter((r) => r.role === 'to').map((r) => r.email);
    const ccList = selected.filter((r) => r.role === 'cc').map((r) => r.email);
    const latestRec = allRecords[0] || {};
    const supplierLabel = latestRec.supplierName || 'Lotusland Limited';
    const itemsList = Array.isArray(latestRec.items) ? latestRec.items : [];
    const totalGrams = latestRec.totalQuantityGrams || 0;
    const validUntilLabel = latestRec.validUntil || 'Subject to confirmation';
    const quoteUrl = `https://www.atlashealth-services.com/b2b/quotes/magenta/${encodeURIComponent(latestQuoteId)}`;
    const subject = `Quotation ${latestQuoteId} | ${supplierLabel} — ${itemsList.length} Bulk Peptide APIs (${totalGrams} g) | Valid until ${validUntilLabel}`;
    const itemBullets = itemsList.map((it) => `  • ${it.apiName || it.name || 'API'} (${it.quantityGrams} g)`);
    const body = [
      'Dear Lynn and team,',
      '',
      `Thank you for your inquiry. Please find our official commercial quotation from ${supplierLabel} for your requested bulk peptide API allocation (${itemsList.length} items, ${totalGrams} g total).`,
      '',
      'QUOTATION SUMMARY',
      `• Reference: ${latestQuoteId}`,
      `• Supplier: ${supplierLabel}`,
      `• Scope: ${itemsList.length} Bulk API Principles (${totalGrams} g net mass — ≥98.5% RP-HPLC grade)`,
      ...itemBullets,
      `• Total Proposal: ${fmtUsd(latestRec.grandTotalUSD || 0)} USD`,
      `• Incoterms: ${latestRec.commercialTerms?.incoterm || 'EXW (Ex-Works)'}`,
      `• Payment Terms: ${latestRec.commercialTerms?.paymentTerms || '100% upon PO issuance (payment against Purchase Order)'}`,
      `• Validity: ${validUntilLabel}`,
      '',
      'ONLINE PROPOSAL & 1-CLICK APPROVAL',
      '• Review full line-item pricing, verified CAS numbers, and technical references online:',
      `  ${quoteUrl}`,
      '• Confirm your order directly online in one click using the "Approve Offer" button.',
      '',
      'NEXT STEPS',
      '• Approve the quotation directly via the link above, or reply to this email with your Purchase Order.',
      '• Reach out anytime if you require COA documentation, batch availability, or a brief review call.',
      '',
      'Best regards,',
    ].join('\r\n');
    const parts = [];
    if (ccList.length > 0) parts.push(`cc=${encodeURIComponent(ccList.join(','))}`);
    parts.push(`subject=${encodeURIComponent(subject)}`);
    parts.push(`body=${encodeURIComponent(body)}`);
    return `mailto:${toList.join(',')}?${parts.join('&')}`;
  };

  const [activeTab, setActiveTab] = useState('records');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all'); // all | active_quote | historical_quote | purchased_invoice
  const [periodFilter, setPeriodFilter] = useState('all'); // all | 90d | 2026 | 2025
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  const activeFilterCount = (typeFilter !== 'all' ? 1 : 0) + (periodFilter !== 'all' ? 1 : 0);

  // Prefetch the 3 most recent quotations so row navigation feels instant
  useEffect(() => {
    allRecords.slice(0, 3).forEach((rec) => {
      if (rec?.recordId) {
        router.prefetch(`/b2b/quotes/magenta/${encodeURIComponent(rec.recordId)}`);
      }
    });
  }, [allRecords, router]);

  const navigateToQuote = (rec) => {
    if (!rec?.recordId) return;
    queryClient.setQueryData(['b2b', 'quoteRecord', rec.recordId], rec);
    router.push(`/b2b/quotes/magenta/${encodeURIComponent(rec.recordId)}`);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setTypeFilter('all');
    setPeriodFilter('all');
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecords.filter((rec) => {
      if (typeFilter === 'sent' && rec.deliveryStatus !== 'sent') return false;
      else if (typeFilter === 'approved' && rec.deliveryStatus !== 'approved') return false;
      else if (typeFilter !== 'all' && typeFilter !== 'sent' && typeFilter !== 'approved' && rec.recordType !== typeFilter) return false;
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
      render: (val) => (
        <span style={{ fontWeight: 700, color: '#003666', fontFamily: 'monospace' }}>
          {val}
        </span>
      ),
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
      width: '10%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 700, color: '#0f172a' }}>{val} g</span>,
    },
    {
      key: 'grandTotalUSD',
      header: 'Total (USD)',
      label: 'Total (USD)',
      width: '14%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#003666' }}>{fmtUsd(val)}</span>,
    },
    {
      key: 'actions',
      header: '',
      label: 'Open',
      width: '9%',
      align: 'right',
      render: (_val, row) => {
        const docCount = docCountsByEntity[row.recordId] || 0;
        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            {docCount > 0 && (
              <span
                title={`${docCount} attached document(s)`}
                style={{
                  fontSize: '0.70rem',
                  fontWeight: 700,
                  color: '#003666',
                  backgroundColor: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: '999px',
                  padding: '1px 6px',
                  lineHeight: 1.4,
                }}
              >
                {docCount} PDF
              </span>
            )}
            <Link
              href={`/b2b/quotes/magenta/${encodeURIComponent(row.recordId)}`}
              onClick={(e) => e.stopPropagation()}
              title={`Open ${row.recordId}`}
              style={{ display: 'inline-flex', alignItems: 'center', color: '#003666' }}
            >
              <ArrowRight size={15} />
            </Link>
          </div>
        );
      },
    },
  ];

  const productHistoryColumns = [
    {
      key: 'productName',
      header: 'Product (Purchased / Quoted to Magenta)',
      label: 'Product',
      width: '30%',
      render: (val) => <span style={{ fontWeight: 800, color: '#003666' }}>{val}</span>,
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
      width: '18%',
      render: (val) => (
        <Link
          href={`/b2b/quotes/magenta/${encodeURIComponent(val)}`}
          style={{ color: '#1a73e8', fontFamily: 'monospace', fontWeight: 700, textDecoration: 'none' }}
        >
          {val}
        </Link>
      ),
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
      width: '12%',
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

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <PublicUnifiedHeader
        brandHref="/b2b/quotes/magenta"
        loginRedirect="/b2b/quotes/magenta"
        hideCurrencySelector={true}
        hideAccountManager={true}
        breadcrumb={[
          { label: 'B2B Quotations' },
          { label: 'Lotusland Limited' },
          { label: 'Magenta Summary' },
        ]}
      />

      <main className="atlas-page-shell" style={{ flex: 1, width: '100%', paddingBottom: '7.5rem' }}>
        <AtlasLeftRailLayout
          title="Lotusland Limited"
          status="active"
          statusLabel="USD"
          entityId="MAGENTA"
          storageKey="atlas_rail_magenta_summary_v1"
          propertiesTitle="Client Portal Summary"
          properties={[
            { label: 'Supplier', value: 'Lotusland Limited' },
            { label: 'Client', value: 'Magenta Pharma' },
            { label: 'Total Records', value: String(allRecords.length) },
            { label: 'Unique Products', value: String(allProductHistory.length) },
            { label: 'Latest Quote', value: latestQuoteId, copyable: true },
            { label: 'Currency', value: 'USD' },
          ]}
          primaryAction={{
            label: 'Open Latest Quote',
            icon: FileText,
            onClick: () => router.push(`/b2b/quotes/magenta/${encodeURIComponent(latestQuoteId)}`),
          }}
          mobileTriggerLabel="Supplier & Summary"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <Breadcrumb
              items={[
                { label: 'B2B Quotations' },
                { label: 'Lotusland Limited' },
                { label: 'Magenta Quotations & History' },
              ]}
            />

            {/* ── 4 Dynamic KPIs (Compact, Golden Rule #22) ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 12px' }}>
                <span style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Quotes / Orders
                </span>
                <div style={{ fontSize: '1.12rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
                  {kpis.count}
                </div>
                <div style={{ fontSize: '0.64rem', color: '#64748b', marginTop: '1px' }}>
                  {hasActiveFilters ? 'Filtered' : 'Full history'}
                </div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 12px' }}>
                <span style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Value (USD)
                </span>
                <div style={{ fontSize: '1.12rem', fontWeight: 850, color: '#0f172a', marginTop: '2px' }}>
                  {fmtUsd(kpis.totalValue)}
                </div>
                <div style={{ fontSize: '0.64rem', color: '#16a34a', fontWeight: 650, marginTop: '1px' }}>
                  Lotusland Limited
                </div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 12px' }}>
                <span style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Mass
                </span>
                <div style={{ fontSize: '1.12rem', fontWeight: 850, color: '#0f172a', marginTop: '2px' }}>
                  {kpis.totalMass} g
                </div>
                <div style={{ fontSize: '0.64rem', color: '#64748b', marginTop: '1px' }}>
                  Net API Mass
                </div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '10px 12px' }}>
                <span style={{ fontSize: '0.66rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Unique Products
                </span>
                <div style={{ fontSize: '1.12rem', fontWeight: 850, color: '#003666', marginTop: '2px' }}>
                  {kpis.uniqueProducts}
                </div>
                <div style={{ fontSize: '0.64rem', color: '#64748b', marginTop: '1px' }}>
                  Magenta history
                </div>
              </div>
            </div>

            {/* ── Distribution Recipients (Zoho Bigin Verified Contacts) ── */}
            <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Mail size={15} color="#003666" />
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Distribution Recipients ({recipients.length})
                  </span>
                </div>
                {canSeeCostTier && selectedRecipientIds.length > 0 && (
                  <a
                    href={buildMailtoHref()}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '5px 12px',
                      borderRadius: '6px',
                      backgroundColor: '#003666',
                      color: '#ffffff',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      textDecoration: 'none',
                    }}
                  >
                    <Mail size={13} />
                    <span>Open Email Draft ({selectedRecipientIds.length})</span>
                  </a>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px' }}>
                {recipients.map((r) => {
                  const checked = selectedRecipientIds.includes(r.id);
                  return (
                    <div
                      key={r.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '8px',
                        padding: '8px 10px',
                        borderRadius: '6px',
                        border: `1px solid ${checked ? '#cbd5e1' : '#e2e8f0'}`,
                        backgroundColor: checked ? '#f8fafc' : '#ffffff',
                        opacity: canSeeCostTier && !checked ? 0.6 : 1,
                      }}
                    >
                      {canSeeCostTier && (
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRecipient(r.id)}
                          aria-label={`Include ${r.name}`}
                          style={{ marginTop: '3px', cursor: 'pointer' }}
                        />
                      )}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <span
                            style={{
                              fontSize: '0.62rem',
                              fontWeight: 800,
                              textTransform: 'uppercase',
                              padding: '1px 5px',
                              borderRadius: '4px',
                              backgroundColor: r.role === 'to' ? '#eff6ff' : '#f1f5f9',
                              color: r.role === 'to' ? '#1d4ed8' : '#475569',
                              border: `1px solid ${r.role === 'to' ? '#bfdbfe' : '#cbd5e1'}`,
                            }}
                          >
                            {r.role.toUpperCase()}
                          </span>
                          <span style={{ fontSize: '0.80rem', fontWeight: 750, color: '#0f172a' }}>{r.name}</span>
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '1px' }}>{r.title}</div>
                        <div style={{ fontSize: '0.72rem', marginTop: '2px' }}>
                          <CopyableId value={r.email} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ── Google Cloud UX Compact Filter + Search Bar (Rules #7, #23, #24, #57) ── */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsFilterSheetOpen(true)}
                  aria-label="Open filters"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    height: '44px',
                    padding: '0 14px',
                    borderRadius: '8px',
                    border: `1px solid ${activeFilterCount > 0 ? '#003666' : '#dadce0'}`,
                    backgroundColor: activeFilterCount > 0 ? '#eff6ff' : '#ffffff',
                    color: activeFilterCount > 0 ? '#003666' : '#3c4043',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <SlidersHorizontal size={15} />
                  <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <GlobalSearchBar
                    value={searchQuery}
                    onChange={setSearchQuery}
                    placeholder="Search products, quotes or ref..."
                    resultCount={activeTab === 'history' ? filteredProducts.length : filteredRecords.length}
                    namespace="magenta-quotes-history"
                    size="md"
                    showQr={false}
                    disableAlgolia={true}
                    filters={activeFilterChips}
                  />
                </div>
              </div>

              {hasActiveFilters && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={resetFilters}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '2px 4px',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      color: '#5f6368',
                      cursor: 'pointer',
                      textDecoration: 'underline',
                    }}
                  >
                    Clear all filters
                  </button>
                </div>
              )}

              <GcpMobileSheet open={isFilterSheetOpen} onOpenChange={setIsFilterSheetOpen}>
                <GcpMobileSheetContent
                  title="Filter Quotations & History"
                  description="Narrow results by record type or time period."
                >
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', padding: '8px 0 16px' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Record Type
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
                        {[
                          { id: 'all', label: 'All Records' },
                          { id: 'active_quote', label: 'Active Quote' },
                          { id: 'historical_quote', label: 'Historical Quote' },
                          { id: 'purchased_invoice', label: 'Purchased' },
                          { id: 'sent', label: 'Sent' },
                          { id: 'approved', label: 'Approved' },
                        ].map((opt) => {
                          const selected = typeFilter === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setTypeFilter(opt.id)}
                              style={{
                                minHeight: '44px',
                                padding: '0 12px',
                                borderRadius: '8px',
                                fontSize: '0.82rem',
                                fontWeight: selected ? 700 : 500,
                                cursor: 'pointer',
                                border: `1px solid ${selected ? '#003666' : '#dadce0'}`,
                                backgroundColor: selected ? '#eff6ff' : '#ffffff',
                                color: selected ? '#003666' : '#3c4043',
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <label style={{ fontSize: '0.72rem', fontWeight: 700, color: '#5f6368', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                        Time Period
                      </label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '8px' }}>
                        {[
                          { id: 'all', label: 'All Time' },
                          { id: '90d', label: 'Last 90 days' },
                          { id: '2026', label: '2026' },
                          { id: '2025', label: '2025' },
                        ].map((opt) => {
                          const selected = periodFilter === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setPeriodFilter(opt.id)}
                              style={{
                                minHeight: '44px',
                                padding: '0 12px',
                                borderRadius: '8px',
                                fontSize: '0.82rem',
                                fontWeight: selected ? 700 : 500,
                                cursor: 'pointer',
                                border: `1px solid ${selected ? '#003666' : '#dadce0'}`,
                                backgroundColor: selected ? '#eff6ff' : '#ffffff',
                                color: selected ? '#003666' : '#3c4043',
                              }}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px solid #e2e8f0' }}>
                      <button
                        type="button"
                        onClick={resetFilters}
                        style={{
                          flex: 1,
                          minHeight: '44px',
                          borderRadius: '8px',
                          border: '1px solid #dadce0',
                          backgroundColor: '#ffffff',
                          color: '#3c4043',
                          fontSize: '0.84rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsFilterSheetOpen(false)}
                        style={{
                          flex: 1,
                          minHeight: '44px',
                          borderRadius: '8px',
                          border: '1px solid #003666',
                          backgroundColor: '#003666',
                          color: '#ffffff',
                          fontSize: '0.84rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Show Results ({activeTab === 'history' ? filteredProducts.length : filteredRecords.length})
                      </button>
                    </div>
                  </div>
                </GcpMobileSheetContent>
              </GcpMobileSheet>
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
              <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden' }}>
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
                    onRowClick={(row) => navigateToQuote(row)}
                    emptyMessage="No quotations or orders available."
                  />
                )}
              </div>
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
                          onRowClick={(e) => router.push(`/b2b/quotes/magenta/${encodeURIComponent(e.ref)}`)}
                          columns={[
                            { key: 'date', header: 'Date', label: 'Date', width: '16%' },
                            {
                              key: 'ref',
                              header: 'Reference',
                              label: 'Reference',
                              width: '24%',
                              render: (v) => (
                                <Link
                                  href={`/b2b/quotes/magenta/${encodeURIComponent(v)}`}
                                  onClick={(e) => e.stopPropagation()}
                                  style={{ color: '#1a73e8', fontFamily: 'monospace', fontWeight: 700, textDecoration: 'none' }}
                                >
                                  {v}
                                </Link>
                              ),
                            },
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
