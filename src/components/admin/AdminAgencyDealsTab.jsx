"use client";

import Briefcase from "lucide-react/dist/esm/icons/briefcase";
import Plus from "lucide-react/dist/esm/icons/plus";
import Loader2 from "lucide-react/dist/esm/icons/loader-2";
import CheckCircle from "lucide-react/dist/esm/icons/check-circle";
import FileText from "lucide-react/dist/esm/icons/file-text";
import User from "lucide-react/dist/esm/icons/user";
import Building from "lucide-react/dist/esm/icons/building";
import React, { useState, useEffect, useMemo } from 'react';
import { createDocInCollection, updateDocByPath } from '../../repositories/uiDataRepository';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../../firebase';
import { Card, TextField, Select } from '../ui';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import notifier from '../../services/NotificationService';
import PageHeader from '../ui/PageHeader';
import GlobalSearchBar from '../ui/GlobalSearchBar';
import DataTableSkeleton from '../ui/skeletons/DataTableSkeleton';
import DataTable from '../ui/DataTable';
import StatusChip from '../ui/StatusChip';
import CopyableId from '../ui/CopyableId';
import AppActionGroup from '../ui/AppActionGroup';
import { useAgencyDeals } from '../../hooks/admin/useAgencyDeals';

export default function AdminAgencyDealsTab({ isSubTab = false }) {
  const { agencyDeals: paginatedDeals, loading: loadingDeals, hasMore, loadMore, fetchAgencyDeals } = useAgencyDeals({ pageSize: 50 });
  const deals = paginatedDeals || [];
  const loading = loadingDeals;
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  // Contacts from Zoho/Firebase
  const [contacts, setContacts] = useState([]);
  const [statusFilter, setStatusFilter] = useState([]); // string[]

  const [formData, setFormData] = useState({
    supplierId: '',
    customerId: '',
    supplierName: '',
    customerName: '',
    description: '',
    totalVolume: '',
    commissionType: 'percentage', // percentage or fixed
    commissionValue: '',
  });

  useEffect(() => {
    loadContacts(); // Mock for now, ideal: load from Zoho or users
  }, []);

  const loadContacts = async () => {
    // In a real scenario, this would fetch from Zoho Books API via Cloud Function
    // For now, we seed with Magenta and LotusLand manually if empty
    setContacts([
      { id: '1183263000031386001', name: 'Magenta Compounding Pharmacy', type: 'Customer' },
      { id: '1183263000031386002', name: 'LotusLand', type: 'Vendor' }
    ]);
  };

  const calculateTotalCommission = () => {
    const vol = parseFloat(formData.totalVolume) || 0;
    const val = parseFloat(formData.commissionValue) || 0;
    if (formData.commissionType === 'percentage') {
      return (vol * val) / 100;
    }
    return val;
  };

  const handleCreateDeal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const calculatedCommission = calculateTotalCommission();
      const newDeal = {
        supplierId: formData.supplierId || 'unknown_supplier',
        supplierName: formData.supplierName,
        customerId: formData.customerId || 'unknown_customer',
        customerName: formData.customerName,
        description: formData.description,
        totalVolume: parseFloat(formData.totalVolume) || 0,
        commissionType: formData.commissionType,
        commissionRate: parseFloat(formData.commissionValue) || 0,
        commissionTotal: calculatedCommission,
        status: 'DRAFT',
        accountManagerId: 'admin', // or from Auth
      };

      await createDocInCollection('agency_orders', newDeal, { withTimestamps: true });
      setShowModal(false);
      setFormData({
        supplierId: '', customerId: '', supplierName: '', customerName: '',
        description: '', totalVolume: '', commissionType: 'percentage', commissionValue: ''
      });
      fetchAgencyDeals();
    } catch (err) {
      console.error(err);
      toast.error('Failed to create deal.');
    }
    setSaving(false);
  };

  const handleInvoiceDeal = async (dealId) => {
    notifier.confirmCritical("This will mark the deal as INVOICED. In a full implementation, this triggers a Zoho Books Sales Invoice generation. Proceed?", async () => {
      try {
        await updateDocByPath(['agency_orders', dealId], {
          status: 'INVOICED',
          invoicedAt: new Date().toISOString(),
        }, { withUpdatedAt: true });
        fetchAgencyDeals();
      } catch (err) {
        console.error(err);
        toast.error('Error updating deal status.');
      }
    });
  };

  const columns = useMemo(() => [
    {
      key: 'id',
      header: 'Deal ID',
      render: (val) => <CopyableId value={val} />
    },
    {
      key: 'createdAt',
      header: 'Date',
      render: (val) => val?.toDate ? val.toDate().toLocaleDateString() : 'N/A'
    },
    {
      key: 'supplierName',
      header: 'Supplier (Pays Comm.)',
      render: (val) => <span style={{ fontWeight: 600 }}>{val}</span>
    },
    {
      key: 'customerName',
      header: 'End Customer'
    },
    {
      key: 'totalVolume',
      header: 'Total Volume',
      render: (val) => `$${val?.toLocaleString()}`
    },
    {
      key: 'commissionTotal',
      header: 'Commission',
      render: (val, row) => (
        <span style={{ fontWeight: 600, color: 'var(--color-success)' }}>
          ${val?.toLocaleString()} 
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '4px' }}>
            ({row.commissionType === 'percentage' ? `${row.commissionRate}%` : 'Fixed'})
          </span>
        </span>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (val) => <StatusChip status={val} />
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (_, row) => {
        if (row.status !== 'DRAFT') return null;
        return (
          <div style={{ display: 'inline-flex', justifyContent: 'flex-end', width: '100%' }}>
            <AppActionGroup actions={[
              { type: 'mark_invoiced', onClick: () => handleInvoiceDeal(row.id) }
            ]} />
          </div>
        );
      }
    }
  ], []);

  const ALL_STATUSES = [
    { label: 'Draft',    value: 'DRAFT' },
    { label: 'Invoiced', value: 'INVOICED' },
  ];

  const activeFilters = statusFilter.map(val => ({
    key: `status-${val}`,
    label: 'Status',
    value: val,
    onRemove: () => setStatusFilter(prev => prev.filter(v => v !== val))
  }));

  const filterOptions = [
    {
      key: 'status',
      label: 'Status',
      multiSelect: true,
      values: statusFilter,
      options: ALL_STATUSES.map(s => ({
        ...s,
        count: deals.filter(d => d.status === s.value).length || null,
      })),
      onChange: setStatusFilter
    }
  ];

  const filteredDeals = useMemo(() => {
    if (statusFilter.length === 0) return deals;
    return deals.filter(d => statusFilter.includes(d.status));
  }, [deals, statusFilter]);

  return (
    <div style={{ padding: isSubTab ? '0' : '0 2rem 2rem 2rem' }}>
      {/* Header — normalised */}
      {!isSubTab && (
        <PageHeader
          title="Agency Deals"
          subtitle="Manage B2B Brokerage Deals and Commissions."
          icon={Briefcase}
          actions={
            <button onClick={() => setShowModal(true)} className="gcp-btn gcp-btn--primary" style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <Plus size={16} /> New Agency Deal
            </button>
          }
        />
      )}

      <div style={{ marginBottom: '1.5rem' }}>
        <GlobalSearchBar
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Search deals by supplier, customer, status..."
          resultCount={loading ? undefined : filteredDeals.length}
          namespace="admin-agency-deals"
          size="lg"
          filters={activeFilters}
          filterOptions={filterOptions}
        />
      </div>

      <div className="gcp-table-container">
        {loading && deals.length === 0 ? (
          <DataTableSkeleton rows={6} columns={7} />
        ) : (
          <DataTable
            columns={columns}
            data={filteredDeals}
            keyField={(row) => row.id}
            emptyMessage="No Agency Deals found. Create one to get started."
            globalSearch={true}
            searchQuery={searchTerm}
          />
        )}
        {hasMore && !loading && (
          <div style={{ padding: '1rem', textAlign: 'center', borderTop: '1px solid var(--border)' }}>
            <button className="gcp-btn gcp-btn--secondary" onClick={loadMore} disabled={loadingDeals}>
              {loadingDeals ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>

      {/* Modal Overlay */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Card style={{ width: '500px', padding: '1.5rem', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ margin: '0 0 1.5rem', fontSize: '1.25rem', fontWeight: 700 }}>New Agency Deal</h3>
            <form onSubmit={handleCreateDeal} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Supplier (Vendor)</label>
                  <TextField 
                    type="text" required
                    placeholder="e.g. LotusLand"
                    value={formData.supplierName}
                    onChange={e => setFormData({...formData, supplierName: e.target.value})}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>End Customer</label>
                  <TextField 
                    type="text" required
                    placeholder="e.g. Magenta"
                    value={formData.customerName}
                    onChange={e => setFormData({...formData, customerName: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Deal Description</label>
                <textarea 
                  required rows={3}
                  value={formData.description}
                  onChange={e => setFormData({...formData, description: e.target.value})}
                  placeholder="e.g. B2B Order matching 22 peptide items."
                  style={{ width: '100%', padding: '0.5rem', border: '1px solid #cbd5e1', borderRadius: '4px' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Total Cargo Volume ($)</label>
                <TextField 
                  type="number" required min="0" step="0.01"
                  value={formData.totalVolume}
                  onChange={e => setFormData({...formData, totalVolume: e.target.value})}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', backgroundColor: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>Commission Type</label>
                  <Select 
                    value={formData.commissionType}
                    onChange={e => setFormData({...formData, commissionType: e.target.value})}
                    options={[
                      { label: 'Percentage (%)', value: 'percentage' },
                      { label: 'Flat Fee ($)', value: 'flat' }
                    ]}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '0.25rem' }}>
                    {formData.commissionType === 'percentage' ? 'Commission Rate (%)' : 'Commission Amount ($)'}
                  </label>
                  <TextField 
                    type="number" required min="0" step="0.01"
                    value={formData.commissionValue}
                    onChange={e => setFormData({...formData, commissionValue: e.target.value})}
                  />
                </div>
                <div style={{ gridColumn: 'span 2', textAlign: 'right', fontWeight: 700, color: 'var(--color-success)', marginTop: '0.5rem' }}>
                  Expected Revenue: ${calculateTotalCommission().toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  style={{ padding: '0.5rem 1rem', border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 600, color: 'var(--text-muted)' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={saving}
                  className="gcp-btn gcp-btn--primary"
                  style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}
                >
                  {saving ? <Loader2 size={16} className="spin" /> : <CheckCircle size={16} />}
                  Create Agency Deal
                </button>
              </div>
            </form>
          </Card>
        </div>
      )}

      <style>{`
        .spin { animation: spin 1s linear infinite; }
        @keyframes spin { 100% { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}