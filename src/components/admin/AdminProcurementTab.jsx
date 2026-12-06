"use client";

import React, { useState } from 'react';
import PageHeader from '../ui/PageHeader';
import { Tabs } from '../ui/Tabs';
import AdminRFQTabClient from './AdminRFQTabClient';
import AdminBulkOrdersTab from './AdminBulkOrdersTab';
import AdminSupplierQuotationsTab from './quotations/AdminSupplierQuotationsTab';
import AdminTabErrorBoundary from './AdminTabErrorBoundary';
import { Send, ShoppingBag } from '@/lib/icons';

export default function AdminProcurementTab() {
  const [activeTab, setActiveTab] = useState('rfqs');
  const [multiRfqSignal, setMultiRfqSignal] = useState(0);

  const handleOpenMultiRfq = () => {
    setActiveTab('rfqs');
    setMultiRfqSignal((n) => n + 1);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', backgroundColor: 'var(--color-bg-app)' }}>
      <PageHeader
        title="Procurement & Sourcing"
        subtitle="Manage Request For Quotes (RFQs) and Purchase Orders for your inventory."
        icon={ShoppingBag}
        actions={
          <button
            type="button"
            onClick={handleOpenMultiRfq}
            className="gcp-btn gcp-btn--primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', minHeight: '44px' }}
          >
            <Send size={15} /> New Multi-Supplier RFQ
          </button>
        }
      />

      <div style={{ flex: 1, overflowY: 'auto', padding: '0' }}>
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={[
            {
              id: 'rfqs',
              label: 'RFQs',
              content: (
                <AdminTabErrorBoundary tabId="rfqs" tabLabel="RFQs">
                  <div style={{ padding: '1.5rem' }}>
                    <AdminRFQTabClient isSubTab={true} openMultiRfqSignal={multiRfqSignal} />
                  </div>
                </AdminTabErrorBoundary>
              )
            },
            {
              id: 'orders',
              label: 'Purchase Orders',
              content: (
                <AdminTabErrorBoundary tabId="orders" tabLabel="Purchase Orders">
                  <div style={{ padding: '1.5rem' }}>
                    <AdminBulkOrdersTab isSubTab={true} />
                  </div>
                </AdminTabErrorBoundary>
              )
            },
            {
              id: 'supplier-quotations',
              label: 'Supplier Quotations',
              content: (
                <AdminTabErrorBoundary tabId="supplier-quotations" tabLabel="Supplier Quotations">
                  <div style={{ padding: '1.5rem' }}>
                    <AdminSupplierQuotationsTab />
                  </div>
                </AdminTabErrorBoundary>
              )
            }
          ]}
          defaultTab="rfqs"
        />
      </div>
    </div>
  );
}
