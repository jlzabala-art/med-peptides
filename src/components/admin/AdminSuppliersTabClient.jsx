"use client";
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useSupplierData } from './suppliers/useSupplierData';
import SupplierKPIs from './suppliers/SupplierKPIs';
import SupplierPagination from './suppliers/SupplierPagination';
import SupplierDetail from './suppliers/SupplierDetail';
import SupplierImportWorkflow from './suppliers/SupplierImportWorkflow';
import PageHeader from '../ui/PageHeader';
import DataModule from '../ui/DataModule';
import AIQuickActionButton from '../ui/AIQuickActionButton';
import { useDrawer } from '../../context/DrawerContext';
import StandardDrawer from '../ui/StandardDrawer';
import GlobalSearchBar from '../ui/GlobalSearchBar';
import Modal from '../ui/Modal';
import { getSupplierColumns } from './suppliers/supplierColumns';
import SupplierMasterDetailCard from './suppliers/SupplierMasterDetailCard';
import AccountManagerSelect from '../ui/AccountManagerSelect';
import Building2 from "lucide-react/dist/esm/icons/building-2";
import { CheckCircle, XCircle, Users, CheckSquare, Mail, Download, Archive, RefreshCw, Eye, Mail as MailIcon } from '@/lib/icons';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import notifier from '../../services/NotificationService';
import { DataTableSkeleton } from '../ui';
import { useCategories } from '../../hooks/admin/useCategories';
import MobileSupplierCard from '../shared/mobile/MobileSupplierCard';
import MobileActionSheet from '../ui/MobileActionSheet';
import { exportLotuslandProcurementXlsx } from '../../utils/exportLotuslandProcurementXlsx';
import PelletSupplierComparison from './suppliers/PelletSupplierComparison';

export default function AdminSuppliersTabClient({ initialData }) {
  const [showPelletBenchmark, setShowPelletBenchmark] = useState(false);
  const { openDrawer } = useDrawer();
  const {
    suppliers,
    paginatedData,
    loading,
    isSearching,
    kpisLoading,
    serverKpis,
    totalItems,
    totalPages,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    searchTerm,
    setSearchTerm,
    activeKpiFilter,
    setActiveKpiFilter,
    filters,
    setFilters,
    sortConfig,
    setSortConfig,
    handleUpdate,
    handleBulkUpdate,
    handleCreate,
    refresh
  } = useSupplierData({ initialData });

  // Firestore `categories` collection — ID-to-label resolution for filter pills + dropdown
  const { allOptions: categoryOptions, getCategoryLabel } = useCategories();

  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedSupplier, setSelectedSupplier] = useState(null);
  const [mobileActionSupplier, setMobileActionSupplier] = useState(null);

  const handleMobileQuickAction = useCallback((action, supplier) => {
    if (action === 'menu') setMobileActionSupplier(supplier);
  }, []);

  const mobileCardPropsForTable = useMemo(() => ({
    onQuickAction: handleMobileQuickAction,
  }), [handleMobileQuickAction]);
  
  // Assign Manager Modal State
  const [managerModalOpen, setManagerModalOpen] = useState(false);
  const [selectedManager, setSelectedManager] = useState('');

  const searchParams = useSearchParams();
  const router = useRouter();
  const urlSearch = searchParams?.get('search');
  const openVariantId = searchParams?.get('openVariant');

  useEffect(() => {
    if (urlSearch && !searchTerm) {
      setSearchTerm(urlSearch);
    }
  }, [urlSearch, searchTerm, setSearchTerm]);

  useEffect(() => {
    if (urlSearch && paginatedData.length > 0 && !selectedSupplier) {
      const match = paginatedData.find(s => s.companyName === urlSearch || s.name === urlSearch);
      const toSelect = match || (paginatedData.length === 1 ? paginatedData[0] : null);
      if (toSelect) {
        const timer = setTimeout(() => setSelectedSupplier(toSelect), 0);
        return () => clearTimeout(timer);
      }
    }
  }, [urlSearch, paginatedData, selectedSupplier]);

  if (loading && !suppliers.length) {
    return (
      <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <PageHeader
          title="Suppliers"
          subtitle="Laboratories & manufacturers — manage sourcing relationships, GMP docs, and product variants."
        />
        <DataTableSkeleton rows={10} columns={6} showHeader showSearch />
      </div>
    );
  }

  const handleBulkAction = async (action) => {
    if (action === 'Activate B2B') {
      await handleBulkUpdate(selectedIds, { statusB2B: 'active' });
      setSelectedIds([]);
    } else if (action === 'Suspend B2B') {
      await handleBulkUpdate(selectedIds, { statusB2B: 'inactive' });
      setSelectedIds([]);
    } else if (action === 'Activate B2C') {
      await handleBulkUpdate(selectedIds, { statusB2C: 'active' });
      setSelectedIds([]);
    } else if (action === 'Suspend B2C') {
      await handleBulkUpdate(selectedIds, { statusB2C: 'inactive' });
      setSelectedIds([]);
    } else if (action === 'Assign Manager') {
      setSelectedManager('');
      setManagerModalOpen(true);
    } else {
      toast.success(`Bulk Action [${action}] triggered for ${selectedIds.length} suppliers. (Feature in development)`);
      setSelectedIds([]);
    }
  };

  const submitAssignManager = async () => {
    if (!selectedManager) {
      toast.error('Please select an Account Manager');
      return;
    }
    await handleBulkUpdate(selectedIds, { accountManager: selectedManager });
    setManagerModalOpen(false);
    setSelectedIds([]);
  };

  if (showPelletBenchmark) {
    return (
      <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <PageHeader
          title="Supplier Price Benchmark"
          subtitle="Live Firestore multi-supplier cost comparison across Pellets, Peptides, Hormones & Raw Materials"
          actions={
            <button
              type="button"
              onClick={() => setShowPelletBenchmark(false)}
              className="gcp-btn-secondary"
              style={{
                height: '36px',
                padding: '0 14px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.8125rem',
                cursor: 'pointer',
              }}
            >
              ← Back to Suppliers
            </button>
          }
        />
        <PelletSupplierComparison />
      </div>
    );
  }

  return (
    <>
      <DataModule
        loading={loading || isSearching}
        title="Suppliers"
        subtitle="Laboratories & manufacturers — sourcing relationships, GMP docs, and product variants."
        icon={Building2}
        kpis={<SupplierKPIs kpiStats={serverKpis} isLoading={kpisLoading} activeKpiFilter={activeKpiFilter} setActiveKpiFilter={setActiveKpiFilter} />}
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setShowPelletBenchmark(true)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '36px',
                padding: '0 14px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.8125rem',
                backgroundColor: '#eff6ff',
                color: '#1d4ed8',
                border: '1px solid #bfdbfe',
                cursor: 'pointer'
              }}
              title="Compare supplier base costs across Pellets, Peptides, Hormones and Raw Materials"
            >
              <span>Price Benchmark</span>
            </button>
            <button
              type="button"
              onClick={() => {
                try {
                  const file = exportLotuslandProcurementXlsx();
                  toast.success(`Exported: ${file}`, { icon: '📊' });
                } catch (e) {
                  console.error(e);
                  toast.error('Failed to export API audit');
                }
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '36px',
                padding: '0 14px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.8125rem',
                backgroundColor: '#f0fdf4',
                color: '#16a34a',
                border: '1px solid #bbf7d0',
                cursor: 'pointer'
              }}
              title="Export Lotusland Historical API Procurement Report (.xlsx)"
            >
              <Download size={15} />
              <span>Lotusland API Report (.xlsx)</span>
            </button>
            <AIQuickActionButton
              label="AI Scan Price List"
              onClick={() => openDrawer('import-price-list')}
              title="Parse supplier price list or catalog PDF with AI"
            />
            <button
              type="button"
              onClick={() => handleCreate()}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                height: '36px',
                padding: '0 14px',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.8125rem',
                backgroundColor: 'var(--color-primary, #003666)',
                color: '#ffffff',
                border: 'none',
                cursor: 'pointer'
              }}
            >
              <Building2 size={16} />
              <span>Add Supplier</span>
            </button>
          </div>
        }
        mobileOverflowActions={[
          { label: 'Export CSV', icon: Download, onClick: () => notifier.info("Exporting...") },
          { label: 'Refresh', icon: RefreshCw, onClick: () => refresh() }
        ]}
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        searchPlaceholder="Search by supplier name, product, country, GMP status..."
        resultCount={totalItems}
        namespace="admin-suppliers"
        filters={[
          ...(filters?.hasProducts ? [{ key: 'hasProducts', label: 'Has Products', value: 'Yes', onRemove: () => setFilters(prev => ({ ...prev, hasProducts: false })) }] : []),
          // One chip per selected supplier — value resolved from ID → human name
          ...(filters?.supplierIds || []).map(sid => ({
            key: `supplier-${sid}`,
            label: 'Supplier',
            value: suppliers.find(s => s.id === sid)?.companyName
                || suppliers.find(s => s.id === sid)?.name
                || sid,
            onRemove: () => setFilters(prev => ({ ...prev, supplierIds: prev.supplierIds.filter(x => x !== sid) }))
          })),
          ...(filters?.status || []).map(val => ({ key: `status-${val}`, label: 'Status', value: val, onRemove: () => setFilters(prev => ({ ...prev, status: prev.status.filter(v => v !== val) })) })),
          ...(filters?.productCategory || []).map(val => ({ key: `pcat-${val}`, label: 'Product Category', value: getCategoryLabel(val), onRemove: () => setFilters(prev => ({ ...prev, productCategory: prev.productCategory.filter(v => v !== val) })) })),
          ...(filters?.onboardingGap || []).map(val => ({
            key: `gap-${val}`,
            label: 'Onboarding',
            value: {
              missing_docs: 'Missing PDFs',
              missing_bigin: 'Missing CRM Link',
              missing_email: 'Missing Email',
              missing_iban: 'Missing IBAN',
            }[val] || val,
            onRemove: () => setFilters(prev => ({ ...prev, onboardingGap: prev.onboardingGap.filter(v => v !== val) }))
          })),
        ].filter(Boolean)}
        filterOptions={[
          {
            key: 'productCategory',
            label: 'Product Category',
            multiSelect: true,
            values: filters?.productCategory || [],
            // Options sourced from Firestore `categories` collection — value=id, label=labelEn
            options: categoryOptions,
            onChange: (vals) => setFilters(prev => ({ ...prev, productCategory: vals }))
          },
          {
            key: 'supplier',
            label: 'Supplier',
            multiSelect: true,
            values: filters?.supplierIds || [],
            // value = supplier ID (e.g. "supplier-bloodo"), label = human name
            options: suppliers
              .map(s => ({ label: s.companyName || s.name || s.id, value: s.id }))
              .filter((v, i, arr) => v.value && arr.findIndex(x => x.value === v.value) === i)
              .sort((a, b) => a.label.localeCompare(b.label)),
            onChange: (vals) => setFilters(prev => ({ ...prev, supplierIds: Array.isArray(vals) ? vals : [] }))
          },
          {
            key: 'hasProducts',
            label: 'Has Products',
            multiSelect: false,
            values: filters?.hasProducts ? ['yes'] : [],
            options: [
              { label: 'Yes', value: 'yes' },
              { label: 'No',  value: 'no' },
            ],
            onChange: (vals) => setFilters(prev => ({ ...prev, hasProducts: vals?.[0] === 'yes' }))
          },
          {
            key: 'status',
            label: 'Status',
            multiSelect: true,
            values: filters?.status || [],
            options: [
              { label: 'Active',   value: 'active' },
              { label: 'Inactive', value: 'inactive' },
            ],
            onChange: (vals) => setFilters(prev => ({ ...prev, status: vals }))
          },
          {
            key: 'onboardingGap',
            label: 'Onboarding Gaps',
            multiSelect: true,
            values: filters?.onboardingGap || [],
            options: [
              { label: 'Missing PDFs',     value: 'missing_docs' },
              { label: 'Missing CRM Link', value: 'missing_bigin' },
              { label: 'Missing Email',    value: 'missing_email' },
              { label: 'Missing IBAN',     value: 'missing_iban' },
            ],
            onChange: (vals) => setFilters(prev => ({ ...prev, onboardingGap: Array.isArray(vals) ? vals : [] }))
          }
        ]}
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        bulkActions={[
          { label: 'Activate B2B', icon: <CheckCircle size={14} />, onClick: () => handleBulkAction('Activate B2B') },
          { label: 'Suspend B2B', icon: <XCircle size={14} />, onClick: () => handleBulkAction('Suspend B2B') },
          { label: 'Activate B2C', icon: <CheckCircle size={14} />, onClick: () => handleBulkAction('Activate B2C') },
          { label: 'Suspend B2C', icon: <XCircle size={14} />, onClick: () => handleBulkAction('Suspend B2C') },
          { label: 'Assign Manager', icon: <Users size={14} />, onClick: () => handleBulkAction('Assign Manager') },
          { label: 'Request Docs', icon: <CheckSquare size={14} />, onClick: () => handleBulkAction('Documents') },
          { label: 'Email', icon: <Mail size={14} />, onClick: () => handleBulkAction('Email') },
          { label: 'Export', icon: <Download size={14} />, onClick: () => handleBulkAction('Export') },
          { label: 'Archive', icon: <Archive size={14} />, onClick: () => handleBulkAction('Archive'), variant: 'danger' }
        ]}
        data={paginatedData}
        columns={getSupplierColumns({
          sortConfig,
          setSortConfig,
          allCategories: categoryOptions,
          onUpdateField: (id, field, value) => handleUpdate(id, { [field]: value }),
          supplierOptions: suppliers
            .filter(s => (s.productsSupplied || 0) > 0 || (s.variantsSupplied || 0) > 0)
            .map(s => ({ label: s.companyName || s.name || s.id, value: s.id }))
            .filter((v, i, arr) => v.value && arr.findIndex(x => x.value === v.value) === i)
            .sort((a, b) => a.label.localeCompare(b.label)),
          onAction: async (action, supplier) => {
            if (action === 'edit') {
               setSelectedSupplier(supplier);
            } else if (action === 'view-catalog') {
               router.push(`/admin/catalog?supplier=${encodeURIComponent(supplier.id)}`);
            } else if (action === 'email') {
               notifier.success(`Opening email composer for ${supplier.name || supplier.companyName}`);
            } else if (action === 'suspend-b2b') {
               notifier.confirmCritical(`Are you sure you want to suspend B2B for ${supplier.name || supplier.companyName}?`, async () => {
                 await handleUpdate(supplier.id, { statusB2B: 'inactive' });
                 toast.success('B2B Status suspended');
                 refresh();
               });
            } else if (action === 'activate-b2b') {
               await handleUpdate(supplier.id, { statusB2B: 'active' });
               toast.success('B2B Status activated');
               refresh();
            } else if (action === 'suspend-b2c') {
               notifier.confirmCritical(`Are you sure you want to suspend B2C for ${supplier.name || supplier.companyName}?`, async () => {
                 await handleUpdate(supplier.id, { statusB2C: 'inactive' });
                 toast.success('B2C Status suspended');
                 refresh();
               });
            } else if (action === 'activate-b2c') {
               await handleUpdate(supplier.id, { statusB2C: 'active' });
               toast.success('B2C Status activated');
               refresh();
            }
          }
        })}
        keyField="id"
        onRowClick={(d) => setSelectedSupplier(d)}
        expandableRender={(row) => (
          <SupplierMasterDetailCard
            supplier={row}
            allCategories={categoryOptions}
            onUpdateField={(id, field, value) => handleUpdate(id, { [field]: value })}
            onOpenProfile={() => setSelectedSupplier(row)}
            onViewCatalog={() => router.push(`/admin/catalog?supplier=${encodeURIComponent(row.id)}`)}
          />
        )}
        mobileCardComponent={MobileSupplierCard}
        mobileCardProps={mobileCardPropsForTable}
        onRefresh={refresh}
        emptyState={{
          title: "No suppliers found",
          subtitle: "Try adjusting your filters or search term."
        }}
      />

      {/* Supplier mobile quick-action sheet */}
      <MobileActionSheet
        isOpen={Boolean(mobileActionSupplier)}
        onClose={() => setMobileActionSupplier(null)}
        title={mobileActionSupplier?.companyName || mobileActionSupplier?.name || 'Supplier'}
        items={[
          {
            label: 'View Details',
            icon: Eye,
            onClick: () => setSelectedSupplier(mobileActionSupplier),
          },
          {
            label: 'Send Email',
            icon: MailIcon,
            onClick: () => {
              if (mobileActionSupplier?.email) {
                window.open(`mailto:${mobileActionSupplier.email}`);
              } else {
                notifier.warning('No email on file for this supplier.');
              }
            },
          },
          {
            label: 'Archive Supplier',
            icon: Archive,
            variant: 'danger',
            onClick: () => {
              notifier.confirmCritical(
                `Archive "${mobileActionSupplier?.companyName}"? They will be hidden from active sourcing.`,
                async () => {
                  try {
                    await handleUpdate(mobileActionSupplier.id, { status: 'archived', isActive: false });
                    notifier.success(`"${mobileActionSupplier?.companyName}" archived.`);
                    refresh();
                  } catch (e) {
                    notifier.error('Archive failed: ' + e.message);
                  }
                }
              );
            },
          },
        ]}
      />

      <StandardDrawer
        isOpen={Boolean(selectedSupplier)}
        onClose={() => setSelectedSupplier(null)}
        width="800px"
        hideHeader={true}
        bodyPadding="0"
      >
        {selectedSupplier && (
          <SupplierDetail 
            w={selectedSupplier} 
            onClose={() => setSelectedSupplier(null)} 
            onUpdate={handleUpdate} 
            initialVariantId={openVariantId}
          />
        )}
      </StandardDrawer>

        <Modal
          isOpen={managerModalOpen}
          onClose={() => setManagerModalOpen(false)}
          title="Assign Account Manager"
          size="sm"
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button className="gcp-btn-secondary" onClick={() => setManagerModalOpen(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={submitAssignManager}>Assign</button>
            </div>
          }
        >
          <div style={{ padding: '1rem 0' }}>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Select an account manager to assign to {selectedIds.length} selected supplier(s).
            </p>
            <AccountManagerSelect
              label="Account Manager"
              value={selectedManager}
              onChange={setSelectedManager}
              placeholder="Search manager..."
            />
          </div>
        </Modal>
    </>
  );
}