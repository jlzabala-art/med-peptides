'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Lock,
  Search,
} from 'lucide-react';
import DataTable from '@/components/ui/DataTable';
import Breadcrumb from '@/components/ui/Breadcrumb';
import StatusBadge from '@/components/ui/StatusBadge';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import EmptyState from '@/components/ui/EmptyState';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import { useSurfacePolicy } from '@/hooks/useSurfacePolicy';
import { customerRepository } from '@/repositories';
import InboundQuotesInbox from './InboundQuotesInbox';
import { normalizeFirestoreTimestamp } from '@/schemas/firestoreConverters';
import { fmtUsd } from './magenta/magentaQuotesData';

export default function QuotesClientsDirectoryClient({ clients = [] }) {
  const router = useRouter();
  const { canSeeCostTier } = useSurfacePolicy();
  const [searchQuery, setSearchQuery] = useState('');
  const [dynamicClients, setDynamicClients] = useState(clients);

  // Merge any additional B2B clients configured with `quotesSlug` in Firestore via customerRepository
  useEffect(() => {
    if (!canSeeCostTier) return;
    let active = true;
    customerRepository
      .getCustomers({ limitCount: 50 })
      .then((res) => {
        if (!active) return;
        const rows = Array.isArray(res) ? res : (Array.isArray(res?.customers) ? res.customers : (res?.items || []));
        const bySlug = new Map(clients.map((c) => [c.slug, c]));
        for (const cust of rows) {
          const slug = typeof cust?.quotesSlug === 'string' ? cust.quotesSlug.trim() : '';
          if (!slug) continue;
          if (bySlug.has(slug)) {
            const existing = bySlug.get(slug);
            bySlug.set(slug, {
              ...existing,
              linkedUsersCount: existing.linkedUsersCount || 0,
              lastActivity:
                existing.lastActivity ||
                normalizeFirestoreTimestamp(cust.updatedAt)?.slice(0, 10) ||
                '—',
            });
          } else {
            bySlug.set(slug, {
              slug,
              customerId: cust.id,
              clientName: cust.companyName || cust.name || slug,
              contactName: cust.contactName || '',
              country: cust.country || '—',
              trn: cust.trn || '—',
              linkedUsersCount: Array.isArray(cust.recipients) ? cust.recipients.length : 0,
              suppliers: cust.supplierName || '—',
              activeQuotes: 0,
              historicalQuotes: 0,
              purchasedInvoices: 0,
              totalRecords: 0,
              lastActivity: normalizeFirestoreTimestamp(cust.updatedAt)?.slice(0, 10) || '—',
              latestQuoteId: '',
              totalValueUSD: 0,
              status: 'active',
              statusLabel: 'Configured',
            });
          }
        }
        setDynamicClients(
          [...bySlug.values()].sort((a, b) => String(b.lastActivity).localeCompare(String(a.lastActivity)))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [canSeeCostTier, clients]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return dynamicClients;
    return dynamicClients.filter(
      (c) =>
        c.clientName.toLowerCase().includes(q) ||
        c.country.toLowerCase().includes(q) ||
        c.suppliers.toLowerCase().includes(q) ||
        (c.contactName || '').toLowerCase().includes(q) ||
        (c.latestQuoteId || '').toLowerCase().includes(q)
    );
  }, [dynamicClients, searchQuery]);

  if (!canSeeCostTier) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
        <PublicUnifiedHeader
          brandHref="/"
          loginRedirect="/b2b/quotes"
          hideCurrencySelector={true}
          hideAccountManager={true}
          breadcrumb={[{ label: 'B2B Quotations' }]}
        />
        <main className="atlas-page-shell" style={{ flex: 1, width: '100%', padding: '3rem 1rem' }}>
          <EmptyState
            icon={Lock}
            title="Internal B2B Quotations Directory"
            subtitle="Sign in with an authorized account to browse all clients, or open the direct quotation link shared with you."
            action={{ label: 'Sign In', href: '/login?redirect=/b2b/quotes' }}
          />
        </main>
      </div>
    );
  }

  const totalQuotes = filteredClients.reduce(
    (acc, c) => acc + c.activeQuotes + c.historicalQuotes,
    0
  );
  const totalOrders = filteredClients.reduce((acc, c) => acc + c.purchasedInvoices, 0);
  const totalValue = filteredClients.reduce((acc, c) => acc + c.totalValueUSD, 0);

  const columns = [
    {
      key: 'clientName',
      header: 'Client',
      label: 'Client',
      width: '26%',
      render: (val, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontWeight: 800, color: '#003666' }}>{val}</span>
          <span style={{ fontSize: '0.70rem', color: '#64748b' }}>
            {row.country} · TRN: {row.trn}
          </span>
        </div>
      ),
    },
    {
      key: 'suppliers',
      header: 'Suppliers',
      label: 'Suppliers',
      width: '15%',
      render: (val) => <span style={{ color: '#334155', fontWeight: 650 }}>{val}</span>,
    },
    {
      key: 'linkedUsersCount',
      header: 'Users',
      label: 'Users',
      width: '9%',
      align: 'right',
      render: (val) => (
        <Link
          href="/admin/users"
          onClick={(e) => e.stopPropagation()}
          title="View linked client users in Admin → Users"
          style={{ color: '#1a73e8', fontWeight: 700, textDecoration: 'none' }}
        >
          {val || 0}
        </Link>
      ),
    },
    {
      key: 'totalRecords',
      header: 'Quotes / Orders',
      label: 'Quotes / Orders',
      width: '12%',
      align: 'right',
      render: (_val, row) => (
        <span style={{ fontWeight: 650, color: '#0f172a' }}>
          {row.activeQuotes + row.historicalQuotes} / {row.purchasedInvoices}
        </span>
      ),
    },
    {
      key: 'lastActivity',
      header: 'Last Activity',
      label: 'Last Activity',
      width: '12%',
      render: (val) => <span style={{ color: '#0f172a', fontWeight: 600 }}>{val}</span>,
    },
    {
      key: 'totalValueUSD',
      header: 'Total Value (USD)',
      label: 'Total Value (USD)',
      width: '16%',
      align: 'right',
      render: (val) => <span style={{ fontWeight: 800, color: '#003666' }}>{fmtUsd(val)}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      label: 'Status',
      width: '11%',
      align: 'right',
      render: (val, row) => <StatusBadge status={val} label={row.statusLabel} />,
    },
    {
      key: 'open',
      header: '',
      label: 'Open',
      width: '5%',
      align: 'right',
      render: (_val, row) => (
        <Link
          href={`/b2b/quotes/${encodeURIComponent(row.slug)}`}
          onClick={(e) => e.stopPropagation()}
          title={`Open ${row.clientName}`}
          style={{ display: 'inline-flex', alignItems: 'center', color: '#003666' }}
        >
          <ArrowRight size={15} />
        </Link>
      ),
    },
  ];

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', flexDirection: 'column' }}>
      <PublicUnifiedHeader
        brandHref="/b2b/quotes"
        loginRedirect="/b2b/quotes"
        hideCurrencySelector={true}
        hideAccountManager={true}
        breadcrumb={[{ label: 'B2B Quotations by Client' }]}
      />

      <main className="atlas-page-shell" style={{ flex: 1, width: '100%', paddingBottom: '5.5rem' }}>
        <AtlasLeftRailLayout
          title="B2B Quotations"
          status="active"
          statusLabel="Internal"
          entityId="CLIENTS"
          storageKey="atlas_rail_b2b_quotes_clients_v1"
          propertiesTitle="Directory Summary"
          properties={[
            { label: 'Clients', value: String(clients.length) },
            { label: 'Total Quotes', value: String(totalQuotes) },
            { label: 'Total Orders', value: String(totalOrders) },
            { label: 'Currency', value: 'USD' },
          ]}
          mobileTriggerLabel="Directory Summary"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <Breadcrumb items={[{ label: 'B2B Quotations' }, { label: 'Clients' }]} />

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '12px' }}>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  B2B Clients
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#003666', marginTop: '3px' }}>
                  {filteredClients.length}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>
                  {searchQuery ? 'Matching search' : 'All registered clients'}
                </div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Quotes
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                  {totalQuotes}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>Active &amp; historical</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Completed Orders
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#0f172a', marginTop: '3px' }}>
                  {totalOrders}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#64748b', marginTop: '2px' }}>Historical supply invoices</div>
              </div>
              <div style={{ background: '#ffffff', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px 14px' }}>
                <span style={{ fontSize: '0.70rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>
                  Total Volume (USD)
                </span>
                <div style={{ fontSize: '1.25rem', fontWeight: 850, color: '#003666', marginTop: '3px' }}>
                  {fmtUsd(totalValue)}
                </div>
                <div style={{ fontSize: '0.68rem', color: '#16a34a', fontWeight: 650, marginTop: '2px' }}>
                  Internal overview
                </div>
              </div>
            </div>

            <GlobalSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search client, supplier, country, or quotation reference..."
              resultCount={filteredClients.length}
              namespace="b2b-quotes-clients"
              size="md"
              showQr={false}
              disableAlgolia={true}
            />

            <div style={{ backgroundColor: '#ffffff', borderRadius: '8px', border: '1px solid #dadce0', overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', borderBottom: '1px solid #e2e8f0', backgroundColor: '#f8fafc', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Building2 size={16} color="#003666" />
                <span style={{ fontWeight: 800, fontSize: '0.86rem', color: '#003666', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Clients ({filteredClients.length})
                </span>
              </div>

              {filteredClients.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title="No matching clients"
                  subtitle="Clear the search filter to see all B2B clients."
                  action={{ label: 'Clear search', onClick: () => setSearchQuery('') }}
                  compact
                />
              ) : (
                <DataTable
                  data={filteredClients}
                  columns={columns}
                  keyField="slug"
                  onRowClick={(row) => router.push(`/b2b/quotes/${encodeURIComponent(row.slug)}`)}
                  emptyMessage="No B2B clients found."
                />
              )}
            </div>

            <InboundQuotesInbox />
          </div>
        </AtlasLeftRailLayout>
      </main>
    </div>
  );
}
