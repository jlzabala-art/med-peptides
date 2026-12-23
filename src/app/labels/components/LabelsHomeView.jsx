'use client';

import React, { useState } from 'react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import {
  Search,
  Upload,
  Plus,
  ChevronRight,
  Layers,
  Database,
  Printer,
  ShieldCheck,
  Clock,
  ExternalLink,
  Repeat,
  FilePlus2,
  Link2,
  MessageCircle,
  Building2,
  BookOpen,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  RefreshCw,
  FileText,
  X,
} from 'lucide-react';
import CopyableId from '@/components/ui/CopyableId';
import PageHeader from '@/components/ui/PageHeader';
import StatusBadge from '@/components/ui/StatusBadge';
import DataTable from '@/components/ui/DataTable';
import EmptyState from '@/components/ui/EmptyState';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import GcpSideDrawer from '@/components/ui/GcpSideDrawer';
import LabelsRowQuickPreview from './LabelsRowQuickPreview';
import LabelsQuickReprintDrawer from './LabelsQuickReprintDrawer';
import LabelsThroughputStrip from './LabelsThroughputStrip';
import PrescriptionStatusPopover from '@/components/prescription/PrescriptionStatusPopover';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { sanitizeRecentCode, getWorklistTestKind } from '../utils/labelHelpers';
import { buildWhatsAppUrl, normalizePhoneE164 } from '@/utils/phoneUtils';

function LabelsWorklistMobileCard({
  row: p,
  isEs,
  role,
  statusOverrides,
  setStatusOverrides,
  selectedCodes,
  setSelectedCodes,
  allWorklistItems,
  handleAddMultipleToQueue,
  formatResultDate,
  renderPrintStatusBadge,
  renderRefillTag,
  sharedRowCodes,
  openRowMenuCode,
  setOpenRowMenuCode,
  buildPatientShareUrl,
  markRowShared,
  missingPhoneCode,
  setMissingPhoneCode,
  phoneDraft,
  setPhoneDraft,
  handleSelectOrAddPatient,
  expandableRender,
  onOpenQuickDrawer,
}) {
  const [expanded, setExpanded] = useState(false);
  const cleanCode = sanitizeRecentCode(p.code);
  const isChecked = selectedCodes.includes(cleanCode);
  const pName = (p.name || p.patientName || '').trim().toLowerCase();
  const samePatientItems = pName && Array.isArray(allWorklistItems)
    ? allWorklistItems.filter((item) => (item.name || item.patientName || '').trim().toLowerCase() === pName)
    : [];
  const rxCount = Math.max(1, samePatientItems.length);
  const isMultiRx = rxCount > 1;
  const mergedRx = statusOverrides[p.code] ? { ...p, ...statusOverrides[p.code] } : p;
  const wasShared = Boolean(sharedRowCodes[cleanCode] || sharedRowCodes[p.code] || p.patientGuideSharedAt);
  const isDeliveredPendingGuide =
    String(p.shippingStatus || p.fulfillmentStatus || p.status || '').toLowerCase() === 'delivered' && !wasShared;
  const patientUrl = buildPatientShareUrl(p);
  const patientDisplayName = p.name || p.patientName || 'Patient';
  const rawPhone = String(p.patientPhone || p.phone || p.patient?.phone || '').replace(/[^\d]/g, '');
  const rawDate = p.importedAt || p.createdAt || p.uploadedAt || p.updatedAt || p.date;
  const dateStr = formatResultDate(rawDate) || '';
  const isMenuOpen = openRowMenuCode === p.code;

  return (
    <div
      style={{
        background: '#ffffff',
        border: '1px solid #e2e8f0',
        borderRadius: '10px',
        padding: '11px 12px',
        marginBottom: '8px',
        boxShadow: '0 1px 2px rgba(15, 23, 42, 0.04)',
      }}
    >
      {/* Row 1: Checkbox + Patient Name + Status + Expand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <input
          type="checkbox"
          checked={isChecked}
          aria-label={isEs ? `Seleccionar ${patientDisplayName}` : `Select ${patientDisplayName}`}
          onClick={(e) => e.stopPropagation()}
          onChange={(e) => {
            const checked = e.target.checked;
            setSelectedCodes((prev) =>
              checked ? (prev.includes(cleanCode) ? prev : [...prev, cleanCode]) : prev.filter((x) => x !== cleanCode)
            );
          }}
          style={{ width: '16px', height: '16px', flexShrink: 0, cursor: 'pointer', accentColor: '#1a73e8' }}
        />

        <div style={{ minWidth: 0, flex: 1, fontSize: '0.88rem', fontWeight: 750, color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {patientDisplayName}
        </div>

        <div onClick={(e) => e.stopPropagation()} style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <PrescriptionStatusPopover
            prescription={mergedRx}
            cleanCode={cleanCode}
            role={role || 'admin'}
            isEs={isEs}
            onUpdated={(_code, nextPrimary, nextAxes) => {
              setStatusOverrides((prev) => ({
                ...prev,
                [p.code]: { status: nextPrimary, ...nextAxes },
              }));
            }}
          />
          {renderRefillTag(p)}
        </div>

        {expandableRender && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            aria-label={isEs ? 'Ver detalle' : 'Toggle details'}
            aria-expanded={expanded}
            style={{
              width: '30px',
              height: '30px',
              borderRadius: '6px',
              border: '1px solid #e2e8f0',
              background: '#f8fafc',
              color: '#475569',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              cursor: 'pointer',
            }}
          >
            <ChevronDown size={15} style={{ transform: expanded ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
          </button>
        )}
      </div>

      {/* Row 2: Code + Multi-Rx Pill (if >1) + Print State + Date */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginTop: '6px', fontSize: '0.7rem' }}
      >
        <div className="pls-rx-id-row">
          <button
            type="button"
            className="pls-rx-code-link"
            onClick={() => handleSelectOrAddPatient(p.code, true)}
            title={isEs ? `Abrir #${p.code}` : `Open #${p.code}`}
          >
            #{p.code}
          </button>
          <CopyableId value={cleanCode} iconOnly={true} />
        </div>
        {isMultiRx && (
          <span className="pls-rx-count-pill">
            <Layers size={10} />
            <span>{rxCount} Rx</span>
          </span>
        )}
        {isMultiRx && (
          <button
            type="button"
            onClick={() => {
              const codes = samePatientItems.map((item) => item.code).filter(Boolean);
              if (handleAddMultipleToQueue && codes.length > 0) {
                handleAddMultipleToQueue(codes);
                toast.success(
                  isEs
                    ? `${codes.length} recetas añadidas a la cola`
                    : `Added ${codes.length} prescriptions to queue`
                );
              }
            }}
            className="pls-rx-queue-btn"
          >
            Queue all
          </button>
        )}
        {renderPrintStatusBadge(p.code, p.a4PrintCount)}
        {dateStr && <span style={{ color: '#64748b', marginLeft: 'auto' }}>{dateStr}</span>}
      </div>

      {/* Row 3: Concise Formula Title */}
      <div
        style={{
          fontSize: '0.76rem',
          color: '#475569',
          lineHeight: 1.35,
          marginTop: '5px',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {p.title || p.treatmentTitle || 'Prescription protocol'}
      </div>

      {/* Row 4: Single-line Action Strip */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(56px, 1fr))',
          gap: '5px',
          marginTop: '8px',
          paddingTop: '8px',
          borderTop: '1px solid #f1f5f9',
          position: 'relative',
        }}
      >
        <button
          type="button"
          onClick={() => onOpenQuickDrawer?.(p)}
          title={isEs ? 'Panel rápido Zebra / A4' : 'Quick Reprint Drawer'}
          style={{
            minHeight: '34px',
            borderRadius: '6px',
            border: '1px solid #dadce0',
            background: '#f8fafc',
            color: '#003666',
            fontSize: '0.7rem',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '3px',
            whiteSpace: 'nowrap',
          }}
        >
          <Printer size={11} />
          <span>{isEs ? 'Rápido' : 'Quick'}</span>
        </button>

        <button
          type="button"
          onClick={() => setOpenRowMenuCode(isMenuOpen ? null : p.code)}
          style={{
            minHeight: '34px',
            borderRadius: '6px',
            border: '1px solid #dadce0',
            background: isMenuOpen ? '#e8f0fe' : wasShared ? '#f0fdf4' : isDeliveredPendingGuide ? '#fffbeb' : '#ffffff',
            color: isMenuOpen ? '#1a73e8' : wasShared ? '#15803d' : isDeliveredPendingGuide ? '#b45309' : '#3c4043',
            fontSize: '0.7rem',
            fontWeight: 650,
            cursor: 'pointer',
            whiteSpace: 'nowrap',
          }}
        >
          {wasShared ? (isEs ? 'Enviado ✓' : 'Sent ✓') : (isEs ? 'Enviar ▾' : 'Share ▾')}
        </button>

        <a
          href={`/rx/${encodeURIComponent(cleanCode)}`}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            minHeight: '34px',
            borderRadius: '6px',
            border: '1px solid #dadce0',
            background: '#ffffff',
            color: '#1a73e8',
            fontSize: '0.7rem',
            fontWeight: 700,
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '3px',
          }}
        >
          <span>Rx</span>
          <ExternalLink size={10} />
        </a>

        <button
          type="button"
          onClick={() => handleSelectOrAddPatient(p.code, true, 'backQr')}
          style={{
            minHeight: '34px',
            borderRadius: '6px',
            border: '1px solid #dadce0',
            background: '#ffffff',
            color: '#3c4043',
            fontSize: '0.7rem',
            fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          Delivery
        </button>

        <button
          type="button"
          onClick={() => handleSelectOrAddPatient(p.code, true, 'shipping')}
          style={{
            minHeight: '34px',
            borderRadius: '6px',
            border: '1px solid #dadce0',
            background: '#ffffff',
            color: '#3c4043',
            fontSize: '0.7rem',
            fontWeight: 650,
            cursor: 'pointer',
          }}
        >
          Shipping
        </button>

        {isMenuOpen && (
          <div
            style={{
              gridColumn: '1 / -1',
              background: '#f8fafc',
              border: '1px solid #cbd5e1',
              borderRadius: '8px',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              marginTop: '4px',
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (typeof navigator !== 'undefined' && navigator.clipboard) {
                  navigator.clipboard.writeText(patientUrl);
                }
                markRowShared(cleanCode);
                setOpenRowMenuCode(null);
                toast.success(isEs ? 'Link copiado ✓' : 'Patient link copied ✓');
              }}
              style={{
                padding: '7px 10px',
                borderRadius: '6px',
                border: '1px solid #e2e8f0',
                background: '#ffffff',
                color: '#202124',
                fontSize: '0.74rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <Link2 size={14} color="#5f6368" />
              <span>{isEs ? 'Copiar Link Paciente' : 'Copy Patient Link'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const msg = isEs
                  ? `Hola ${patientDisplayName}, aquí tienes tu guía privada (#${cleanCode}): ${patientUrl}`
                  : `Hi ${patientDisplayName}, here is your private treatment guide (#${cleanCode}): ${patientUrl}`;
                if (!rawPhone) {
                  setMissingPhoneCode(p.code);
                  setPhoneDraft('');
                  return;
                }
                const waUrl = buildWhatsAppUrl(rawPhone, msg) || `https://wa.me/${rawPhone}?text=${encodeURIComponent(msg)}`;
                window.open(waUrl, '_blank', 'noopener,noreferrer');
                markRowShared(cleanCode);
                setOpenRowMenuCode(null);
              }}
              style={{
                padding: '7px 10px',
                borderRadius: '6px',
                border: '1px solid #bbf7d0',
                background: '#f0fdf4',
                color: '#15803d',
                fontSize: '0.74rem',
                fontWeight: 650,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                cursor: 'pointer',
              }}
            >
              <MessageCircle size={14} />
              <span>{isEs ? 'WhatsApp al Paciente' : 'WhatsApp to Patient'}</span>
            </button>
            {missingPhoneCode === p.code && (
              <div style={{ display: 'flex', gap: '4px', marginTop: '2px' }}>
                <input
                  type="tel"
                  value={phoneDraft}
                  onChange={(e) => setPhoneDraft(e.target.value)}
                  placeholder="+97150..."
                  style={{ flex: 1, minWidth: 0, padding: '5px 8px', fontSize: '0.74rem', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    const e164 = normalizePhoneE164(phoneDraft);
                    const cleaned = (e164 || phoneDraft).replace(/[^\d]/g, '');
                    const msg = isEs
                      ? `Hola ${patientDisplayName}, aquí tienes tu guía privada (#${cleanCode}): ${patientUrl}`
                      : `Hi ${patientDisplayName}, here is your private treatment guide (#${cleanCode}): ${patientUrl}`;
                    const waUrl = buildWhatsAppUrl(phoneDraft, msg) || `https://wa.me/?text=${encodeURIComponent(msg)}`;
                    window.open(waUrl, '_blank', 'noopener,noreferrer');
                    markRowShared(cleanCode, cleaned);
                    setMissingPhoneCode(null);
                    setOpenRowMenuCode(null);
                  }}
                  style={{ padding: '5px 10px', borderRadius: '6px', border: 'none', background: '#16a34a', color: '#ffffff', fontSize: '0.72rem', fontWeight: 700 }}
                >
                  {isEs ? 'Enviar' : 'Send'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {expanded && expandableRender && (
        <div style={{ marginTop: '8px' }}>
          {expandableRender(p)}
        </div>
      )}
    </div>
  );
}

export default function LabelsHomeView({
  isEs,
  searchQuery = '',
  setSearchQuery,
  isSearching = false,
  searchResults = [],
  labelsKpis,
  unprintedCodes,
  handleAddMultipleToQueue,
  worklistTab,
  setWorklistTab,
  worklistTabCounts,
  worklistDateRange,
  setWorklistDateRange,
  worklistCountryFilter = 'all',
  setWorklistCountryFilter,
  worklistCountryCounts = {},
  worklistCorridorFilter = 'all',
  setWorklistCorridorFilter,
  worklistCorridorCounts = { all: 0, uae_gcc: 0, eu_intl: 0 },
  onBulkMarkPrinted,
  setWorklistPage,
  recentPrescriptions,
  filterWorklistItem,
  handleClearRecent,
  handleSelectOrAddPatient,
  formatResultDate,
  renderPrintStatusBadge,
  paginatedWorklistItems,
  filteredWorklistItems,
  safeWorklistPage,
  worklistPageSize,
  setWorklistPageSize,
  totalWorklistPages,
  onOpenImport,
  onOpenManualRx,
  worklistTestFilter = 'all',
  setWorklistTestFilter,
  worklistTestCounts = null,
  allWorklistItems = [],
  onRefreshWorklist,
  hideDesktopTabs = false,
  kpiScope = 'filtered',
  setKpiScope,
  filteredWorklistKpis = null,
  globalUnprintedCount = 0,
  worklistSourceCount = 0,
  onResetFilters,
  embedded = false,
  kioskHref = '/labels',
}) {
  const { role } = useRoleAccess();
  const [statusOverrides, setStatusOverrides] = useState({});
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [openRowMenuCode, setOpenRowMenuCode] = useState(null);
  const [manualsMenuOpen, setManualsMenuOpen] = useState(false);
  const [missingPhoneCode, setMissingPhoneCode] = useState(null);
  const [phoneDraft, setPhoneDraft] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickDrawerRow, setQuickDrawerRow] = useState(null);
  const [pdfPreviewRow, setPdfPreviewRow] = useState(null);
  const [paymentFilter, setPaymentFilter] = useState('all'); // 'all' | 'paid' | 'unpaid'
  const [isSyncingZoho, setIsSyncingZoho] = useState(false);
  const [isBulkMarkingPrinted, setIsBulkMarkingPrinted] = useState(false);
  const [sharedRowCodes, setSharedRowCodes] = useState(() => {
    if (typeof window === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem('atlas_labels_shared_codes') || '{}');
    } catch {
      return {};
    }
  });

  const markRowShared = (code, phoneOverride = '') => {
    setSharedRowCodes((prev) => {
      const next = { ...prev, [code]: true };
      try {
        localStorage.setItem('atlas_labels_shared_codes', JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
    if (typeof fetch !== 'undefined' && code) {
      fetch('/api/prescriptions/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          status: 'current',
          markPatientGuideShared: true,
          ...(phoneOverride ? { patientPhone: phoneOverride } : {}),
        }),
      }).catch(() => {});
    }
  };

  const buildPatientShareUrl = (row) => {
    const cleanCode = sanitizeRecentCode(row.code);
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.atlashealth-services.com';
    const langParam = isEs ? 'es' : 'en';
    const lotVal = row.lotNumber || row.batchCode || '';
    const budVal = row.bud || row.expDate || '';
    const lotQs = lotVal ? `&lot=${encodeURIComponent(lotVal)}` : '';
    const budQs = budVal ? `&bud=${encodeURIComponent(budVal)}` : '';
    return `${origin}/rx/${encodeURIComponent(cleanCode)}?view=patient&src=shared_link&lang=${langParam}${lotQs}${budQs}`;
  };

  // Group visible worklist rows by patient, filter by payment, and prioritize Paid + Approved
  const groupedWorklistRows = React.useMemo(() => {
    const seen = new Set();
    const rows = [];
    for (const item of paginatedWorklistItems || []) {
      const merged = statusOverrides[item.code] ? { ...item, ...statusOverrides[item.code] } : item;
      const isPaid = merged.paymentStatus === 'paid' || Boolean(merged.paid);
      if (paymentFilter === 'paid' && !isPaid) continue;
      if (paymentFilter === 'unpaid' && isPaid) continue;

      const key = (item.name || item.patientName || '').trim().toLowerCase() || item.id || item.code;
      if (seen.has(key)) continue;
      seen.add(key);
      rows.push(merged);
    }
    rows.sort((a, b) => {
      const aPaid = a.paymentStatus === 'paid' || Boolean(a.paid) ? 1 : 0;
      const bPaid = b.paymentStatus === 'paid' || Boolean(b.paid) ? 1 : 0;
      if (bPaid !== aPaid) return bPaid - aPaid;
      const aApp = String(a.status || a.clinicalStatus || '').toLowerCase() === 'approved' ? 1 : 0;
      const bApp = String(b.status || b.clinicalStatus || '').toLowerCase() === 'approved' ? 1 : 0;
      return bApp - aApp;
    });
    return rows;
  }, [paginatedWorklistItems, paymentFilter, statusOverrides]);

  const handleSyncZohoPayments = async () => {
    setIsSyncingZoho(true);
    try {
      const res = await fetch('/api/prescriptions/sync-zoho-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ syncAllRecent: true }),
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || 'Sync failed');
      }
      if (Array.isArray(data.updated) && data.updated.length > 0 && setStatusOverrides) {
        setStatusOverrides((prev) => {
          const next = { ...prev };
          for (const u of data.updated) {
            if (u.code) {
              next[u.code] = {
                ...(next[u.code] || {}),
                paymentStatus: 'paid',
                paid: true,
                zohoInvoiceNumber: u.invoiceNumber,
                paidAmount: u.total,
                paidCurrency: u.currency,
              };
            }
          }
          return next;
        });
      }
      toast.success(
        isEs
          ? `Zoho Books: ${data.updatedCount || 0} prescripciones actualizadas a Pagado ✓`
          : `Zoho Books: ${data.updatedCount || 0} prescriptions reconciled to Paid ✓`
      );
    } catch (err) {
      toast.error(err?.message || (isEs ? 'Error sincronizando Zoho Books' : 'Zoho Books sync failed'));
    } finally {
      setIsSyncingZoho(false);
    }
  };

  const renderRefillTag = (item) => {
    const codeStr = String(item.code || '');
    const isRefill = Number(item.refillCycle || 1) > 1 || /-R\d+$/i.test(codeStr) || Boolean(item.refillOf);
    if (!isRefill && !item.refillAlertDate) return null;
    return (
      <span
        style={{
          fontSize: '0.66rem',
          fontWeight: 700,
          color: '#047857',
          background: '#ecfdf5',
          border: '1px solid #a7f3d0',
          padding: '1px 6px',
          borderRadius: '4px',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '3px',
        }}
      >
        <Repeat size={10} />
        <span>
          {isRefill ? `R${item.refillCycle || 2}` : ''}
          {item.refillAlertDate ? `${isRefill ? ' · ' : ''}${item.refillAlertDate}` : ''}
        </span>
      </span>
    );
  };

  const isGlobalScope = kpiScope === 'global';
  const filteredTotalDossiers = filteredWorklistKpis?.totalDossiers ?? allWorklistItems?.length ?? 0;
  const filteredPendingCount = filteredWorklistKpis?.pendingPrintCount ?? worklistTabCounts?.unprinted ?? 0;
  const filteredPrintedCount = filteredWorklistKpis?.printedA4Count ?? 0;
  const filteredIngested7d = filteredWorklistKpis?.uploadedThisWeek ?? 0;

  const globalTotalDossiers = labelsKpis?.totalPrescriptions ?? worklistSourceCount ?? filteredTotalDossiers;
  const globalPendingTotal = globalUnprintedCount || (worklistTabCounts?.unprinted ?? 0);
  const globalPrintedTotal = labelsKpis?.totalPrintedA4Count ?? 0;
  const globalIngested7d = labelsKpis?.uploadedThisWeek ?? 0;

  const displayTotalDossiers = isGlobalScope ? globalTotalDossiers : filteredTotalDossiers;
  const displayPendingCount = isGlobalScope ? globalPendingTotal : filteredPendingCount;
  const displayPrintedCount = isGlobalScope ? globalPrintedTotal : filteredPrintedCount;
  const displayIngested7d = isGlobalScope ? globalIngested7d : filteredIngested7d;

  const handleResetAllFilters = () => {
    if (onResetFilters) {
      onResetFilters();
      return;
    }
    setWorklistTab?.('all');
    setWorklistDateRange?.('30d');
    setWorklistCorridorFilter?.('all');
    setWorklistCountryFilter?.('all');
    setWorklistTestFilter?.('all');
    setSearchQuery?.('');
    setWorklistPage?.(1);
  };

  const worklistToolbarActions = (
    <div className="pls-gcp-toolbar-actions">
      {onOpenImport && (
        <button
          type="button"
          onClick={onOpenImport}
          className="pls-btn-mono-secondary"
        >
          <Upload size={14} />
          <span>{isEs ? 'Importar Receta' : 'Import Rx'}</span>
        </button>
      )}
      {onOpenManualRx && (
        <button
          type="button"
          onClick={onOpenManualRx}
          className="pls-btn-mono-secondary"
        >
          <FilePlus2 size={14} />
          <span>{isEs ? 'Crear Rx' : 'Create Rx'}</span>
        </button>
      )}
      <button
        type="button"
        disabled={isSyncingZoho}
        onClick={handleSyncZohoPayments}
        className="pls-btn-mono-secondary"
        title={isEs ? 'Conciliar pagos de los últimos 60 días en Zoho Books' : 'Reconcile last 60 days payments with Zoho Books'}
      >
        <RefreshCw size={14} className={isSyncingZoho ? 'animate-spin' : undefined} />
        <span>{isSyncingZoho ? (isEs ? 'Sincronizando...' : 'Syncing...') : 'Sync Zoho'}</span>
      </button>
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <button
          type="button"
          onClick={() => setManualsMenuOpen((v) => !v)}
          title={isEs ? 'Manuales operativos en PDF (EN)' : 'Operations User Manuals (PDF)'}
          className="pls-btn-mono-secondary"
          style={manualsMenuOpen ? { background: '#f1f5f9', color: '#1a73e8' } : undefined}
        >
          <BookOpen size={14} />
          <span>{isEs ? 'Manuales ▾' : 'Manuals ▾'}</span>
        </button>
        {manualsMenuOpen && (
          <div
            onMouseLeave={() => setManualsMenuOpen(false)}
            style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 6px)',
              zIndex: 90,
              minWidth: '320px',
              background: '#ffffff',
              border: '1px solid #dadce0',
              borderRadius: '8px',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
              padding: '6px',
              display: 'flex',
              flexDirection: 'column',
              gap: '2px',
            }}
          >
            <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em', padding: '4px 8px' }}>
              {isEs ? 'Guías Operativas (PDF · EN)' : 'Operations Manuals (PDF · EN)'}
            </div>
            {[
              {
                title: '1. Share Treatment Guide via WhatsApp',
                sub: 'Send patient guide link after parcel delivery',
                href: '/manuals/Atlas-Labels-Share-User-Manual-EN.pdf',
              },
              {
                title: '2. Print Bottle & Box Labels (Delivery & QR)',
                sub: 'Lot/BUD, A4/thermal print & SCAN FOR REFILL QR',
                href: '/manuals/Atlas-Delivery-Labels-QR-Manual-EN.pdf',
              },
              {
                title: '3. Prepare Customs & Courier Labels (Shipping)',
                sub: 'Domestic UAE & GCC/EU international dispatch',
                href: '/manuals/Atlas-Shipping-Customs-Manual-EN.pdf',
              },
              {
                title: '4. Import Rx, Update Status & Country Filter',
                sub: 'Upload Rx, 1-click lifecycle & doctor country filter',
                href: '/manuals/Atlas-Rx-Intake-Lifecycle-Filters-Manual-EN.pdf',
              },
            ].map((m) => (
              <a
                key={m.href}
                href={m.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setManualsMenuOpen(false)}
                style={{
                  padding: '8px 10px',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  color: '#202124',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <span style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <span>{m.title}</span>
                  <span style={{ fontSize: '0.68rem', fontWeight: 400, color: '#5f6368' }}>{m.sub}</span>
                </span>
                <ExternalLink size={12} color="#1a73e8" style={{ flexShrink: 0 }} />
              </a>
            ))}
          </div>
        )}
      </div>
      {embedded && (
        <a
          href={kioskHref}
          target="_blank"
          rel="noopener noreferrer"
          className="pls-btn-mono-secondary"
          title={isEs ? 'Abrir versión independiente en pantalla completa (/labels)' : 'Open standalone fullscreen kiosk version (/labels)'}
          style={{ textDecoration: 'none' }}
        >
          <ExternalLink size={14} />
          <span>{isEs ? 'Modo Quiosco' : 'Kiosk View'}</span>
        </a>
      )}
      {unprintedCodes.length > 0 && (
        <button
          type="button"
          onClick={() => handleAddMultipleToQueue(unprintedCodes)}
          className="gcp-btn-primary"
          style={{
            padding: '7px 13px',
            fontSize: '0.76rem',
            fontWeight: 700,
            whiteSpace: 'nowrap',
          }}
        >
          <Layers size={14} />
          <span>
            {isEs ? `Cargar ${unprintedCodes.length} pendientes` : `Queue ${unprintedCodes.length} Unprinted`}
          </span>
        </button>
      )}
    </div>
  );

  return (
    <div
      className="pls-gcp-home"
      style={embedded ? { padding: '0 1.5rem 1.5rem', maxWidth: '100%' } : undefined}
    >
      {embedded && (
        <PageHeader
          title={isEs ? 'Estudio de Etiquetas y Recetas' : 'Label Studio & Rx'}
          subtitle={isEs
            ? 'Gestiona recetas, revisa refills, abre su ficha clínica o carga el lote pendiente en 1 clic.'
            : 'Manage prescriptions, review refills, open clinical dossiers, or queue unprinted labels in 1 click.'}
          panel="admin"
          actions={worklistToolbarActions}
        />
      )}
      {/* Golden Rule #22: Explicit KPI Scope Indicator + Scope Switcher */}
      <div className="pls-kpi-scope-bar">
        <div className="pls-kpi-scope-badge">
          <span
            className="pls-kpi-scope-dot"
            style={{ backgroundColor: isGlobalScope ? '#0f766e' : '#1a73e8' }}
          />
          <span>
            {isGlobalScope
              ? `Entire Database (Unfiltered · ${globalTotalDossiers} dossiers)`
              : `Matching Active Filters (${filteredTotalDossiers} dossiers)`}
          </span>
        </div>

        <div className="pls-kpi-scope-switcher" role="group" aria-label="KPI metrics scope">
          <button
            type="button"
            className={`pls-scope-btn${!isGlobalScope ? ' is-active' : ''}`}
            onClick={() => setKpiScope?.('filtered')}
          >
            Filtered View
          </button>
          <button
            type="button"
            className={`pls-scope-btn${isGlobalScope ? ' is-active' : ''}`}
            onClick={() => setKpiScope?.('global')}
          >
            Global DB
          </button>
        </div>
      </div>

      {/* 4 Clinical & Print Audit KPI Metric Cards (Clickable Quick-Filters) */}
      <div className="pls-gcp-kpis">
        <button
          type="button"
          className="pls-gcp-kpi-card"
          onClick={() => {
            setWorklistTab?.('all');
            setWorklistDateRange?.('all');
            setWorklistPage?.(1);
          }}
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: worklistTab === 'all' && worklistDateRange === 'all' ? '#1a73e8' : undefined,
          }}
        >
          <div className="pls-gcp-kpi-top">
            <span>Available Prescriptions</span>
            <Database size={15} color="#1a73e8" />
          </div>
          <div className="pls-gcp-kpi-val">
            {displayTotalDossiers} Dossiers
          </div>
          <div className="pls-gcp-kpi-sub">
            {isGlobalScope ? 'Centralized clinical database' : `Scoped to ${worklistDateRange === 'all' ? 'all time' : worklistDateRange} & facets`}
          </div>
        </button>

        <button
          type="button"
          className="pls-gcp-kpi-card"
          onClick={() => {
            setWorklistTab?.('unprinted');
            setWorklistPage?.(1);
          }}
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: worklistTab === 'unprinted' ? '#1a73e8' : undefined,
          }}
        >
          <div className="pls-gcp-kpi-top">
            <span>Pending Print Queue</span>
            <Printer size={15} color="#0d9488" />
          </div>
          <div className="pls-gcp-kpi-val">
            {displayPendingCount} Ready
          </div>
          <div className="pls-gcp-kpi-sub">
            {isGlobalScope ? 'All unprinted prescriptions in DB' : 'Unprinted in active filter view'}
          </div>
        </button>

        <button
          type="button"
          className="pls-gcp-kpi-card"
          onClick={() => {
            setWorklistTab?.('printed');
            setWorklistPage?.(1);
          }}
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: worklistTab === 'printed' ? '#1a73e8' : undefined,
          }}
        >
          <div className="pls-gcp-kpi-top">
            <span>A4 Labels Printed</span>
            <ShieldCheck size={15} color="#16a34a" />
          </div>
          <div className="pls-gcp-kpi-val">
            {displayPrintedCount} Printed
          </div>
          <div className="pls-gcp-kpi-sub">
            {isGlobalScope ? 'Cumulative A4 batch audit trail' : 'Printed dossiers in active view'}
          </div>
        </button>

        <button
          type="button"
          className="pls-gcp-kpi-card"
          onClick={() => {
            setWorklistTab?.('all');
            setWorklistDateRange?.('7d');
            setWorklistPage?.(1);
          }}
          style={{
            textAlign: 'left',
            cursor: 'pointer',
            borderColor: worklistTab === 'all' && worklistDateRange === '7d' ? '#1a73e8' : undefined,
          }}
        >
          <div className="pls-gcp-kpi-top">
            <span>Ingested (Last 7 Days)</span>
            <Clock size={15} color="#7c3aed" />
          </div>
          <div className="pls-gcp-kpi-val">
            {displayIngested7d} New RXs
          </div>
          <div className="pls-gcp-kpi-sub">
            {isGlobalScope ? 'Prescriptions ingested this week' : 'Recent RXs in active view'}
          </div>
        </button>
      </div>

      <LabelsThroughputStrip
        prescriptions={allWorklistItems}
        tabCounts={worklistTabCounts}
      />

      {/* Full-Width Prescriptions Worklist (Balanced Single-Column GCP Layout) */}
      <div style={{ width: '100%' }}>
        <section className="pls-gcp-card" style={{ width: '100%' }}>
          {!embedded && (
            <div className="pls-gcp-card-header">
              <div style={{ minWidth: 0, flex: '1 1 300px' }}>
                <h2 className="pls-gcp-card-title">
                  <Search size={17} color="#1a73e8" />
                  <span>
                    {isEs
                      ? 'Centro de Prescripciones y Etiquetado'
                      : 'Prescriptions & Dispensing Worklist'}
                  </span>
                </h2>
                <p className="pls-gcp-card-subtitle">
                  {isEs
                    ? 'Gestiona recetas, revisa refills, abre su ficha clínica o carga el lote pendiente en 1 clic.'
                    : 'Manage prescriptions, review refills, open clinical dossiers, or queue unprinted labels in 1 click.'}
                </p>
              </div>

              {worklistToolbarActions}
            </div>
          )}

          {/* Prominent Google Cloud Console Command Search Bar (Golden Rule #7) */}
          <div
            style={{
              padding: '14px 20px',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <GlobalSearchBar
              namespace="labels"
              searchScope="clinical"
              lang={isEs ? 'es' : 'en'}
              value={searchQuery || ''}
              onChange={(val) => {
                setSearchQuery?.(val);
                setWorklistPage?.(1);
              }}
              isLoading={isSearching}
              resultCount={searchQuery?.trim() ? filteredWorklistItems.length : undefined}
              size="lg"
            />
            {searchQuery?.trim() && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.73rem',
                  color: '#475569',
                  padding: '2px 4px',
                }}
              >
                <span>
                  {isSearching
                    ? (isEs ? 'Buscando en la base de datos...' : 'Searching clinical database...')
                    : filteredWorklistItems.length === 0 && searchResults.length > 0
                      ? (isEs
                          ? `${searchResults.length} resultado(s) en Algolia — haz clic en un resultado para abrirlo`
                          : `${searchResults.length} result(s) found in Algolia — click a result above to open it`)
                      : (isEs
                          ? `Mostrando resultados para: "${searchQuery}" (${filteredWorklistItems.length} encontrados)`
                          : `Showing matches for: "${searchQuery}" (${filteredWorklistItems.length} found)`)}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchQuery?.('')}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#1a73e8',
                    fontWeight: 600,
                    cursor: 'pointer',
                    textDecoration: 'underline',
                  }}
                >
                  {isEs ? 'Limpiar búsqueda' : 'Clear search'}
                </button>
              </div>
            )}
            {(() => {
              const activeChips = [];
              const tabLabels = {
                unprinted: isEs ? 'Pendientes' : 'Unprinted',
                pending_approval: isEs ? 'Por aprobar' : 'Pending Approval',
                refills: 'Refills',
                printed: isEs ? 'Impresas (1×)' : 'Printed (1×)',
                reprint: isEs ? 'Reimpresiones' : 'Reprints',
                delivered_pending_guide: isEs ? 'Sin Guía' : 'Guide Pending',
                all: isEs ? 'Todas' : 'All',
              };
              const dateLabels = {
                '7d': isEs ? 'Últimos 7 días' : 'Last 7 days',
                '30d': isEs ? 'Últimos 30 días' : 'Last 30 days',
                all: isEs ? 'Todo el historial' : 'All time',
              };
              const testLabels = {
                trichotest: 'TrichoTest™',
                telotest: 'TeloTest™',
                acnetest: 'AcneTest™',
                nutrigen: 'NutriGen™',
                compounding: isEs ? 'Hormonas' : 'Hormones',
              };
              if (worklistTab && worklistTab !== 'all') {
                activeChips.push({
                  key: 'tab',
                  label: `${isEs ? 'Cola' : 'Queue'}: ${tabLabels[worklistTab] || worklistTab}`,
                  onRemove: () => { setWorklistTab?.('all'); setWorklistPage?.(1); },
                });
              }
              activeChips.push({
                key: 'date',
                label: `${isEs ? 'Ventana' : 'Range'}: ${dateLabels[worklistDateRange] || worklistDateRange}`,
                onRemove: worklistDateRange !== 'all'
                  ? () => { setWorklistDateRange?.('all'); setWorklistPage?.(1); }
                  : null,
              });
              if (worklistCorridorFilter && worklistCorridorFilter !== 'all') {
                activeChips.push({
                  key: 'corridor',
                  label: `Corridor: ${worklistCorridorFilter === 'uae_gcc' ? 'UAE / GCC' : 'EU / Export'}`,
                  onRemove: () => { setWorklistCorridorFilter?.('all'); setWorklistPage?.(1); },
                });
              }
              if (worklistCountryFilter && worklistCountryFilter !== 'all') {
                activeChips.push({
                  key: 'country',
                  label: `${isEs ? 'País' : 'Country'}: ${worklistCountryFilter}`,
                  onRemove: () => { setWorklistCountryFilter?.('all'); setWorklistPage?.(1); },
                });
              }
              if (worklistTestFilter && worklistTestFilter !== 'all') {
                activeChips.push({
                  key: 'test',
                  label: `${isEs ? 'Tipo' : 'Type'}: ${testLabels[worklistTestFilter] || worklistTestFilter}`,
                  onRemove: () => { setWorklistTestFilter?.('all'); setWorklistPage?.(1); },
                });
              }
              const hasNonDefaultFilter =
                worklistTab !== 'all' ||
                worklistDateRange !== '30d' ||
                worklistCorridorFilter !== 'all' ||
                worklistCountryFilter !== 'all' ||
                worklistTestFilter !== 'all' ||
                Boolean(searchQuery?.trim());

              return (
                <div className="pls-search-filter-row">
                  <div className="pls-active-filter-chips">
                    {activeChips.map((chip) => (
                      <span key={chip.key} className="pls-active-filter-chip">
                        <span>{chip.label}</span>
                        {chip.onRemove && (
                          <button
                            type="button"
                            onClick={chip.onRemove}
                            aria-label={`Remove ${chip.label}`}
                            className="pls-active-filter-chip-x"
                          >
                            <X size={11} />
                          </button>
                        )}
                      </span>
                    ))}
                    {hasNonDefaultFilter && (
                      <button
                        type="button"
                        onClick={handleResetAllFilters}
                        className="pls-reset-filters-link"
                      >
                        <RotateCcw size={11} />
                        <span>{isEs ? 'Restablecer filtros' : 'Reset filters'}</span>
                      </button>
                    )}
                  </div>

                  {/* GCP Inline Corridor, Type, Time Window & Physician Country Controls (Option A) */}
                  <div className="pls-inline-table-controls">
                    <div className="pls-segmented" role="group" aria-label={isEs ? 'Corredor de despacho' : 'Dispatch corridor'}>
                      {[
                        { id: 'all', label: isEs ? 'Todos' : 'All', count: worklistCorridorCounts?.all },
                        { id: 'uae_gcc', label: 'UAE / GCC', count: worklistCorridorCounts?.uae_gcc ?? 0 },
                        { id: 'eu_intl', label: 'EU / Export', count: worklistCorridorCounts?.eu_intl ?? 0 },
                      ].map((cor) => {
                        const active = worklistCorridorFilter === cor.id;
                        return (
                          <button
                            key={cor.id}
                            type="button"
                            onClick={() => {
                              setWorklistCorridorFilter?.(cor.id);
                              setWorklistPage?.(1);
                            }}
                            className={`pls-segmented-btn${active ? ' is-active' : ''}`}
                          >
                            <span>{cor.label}</span>
                            {typeof cor.count === 'number' && (
                              <span className="pls-segmented-count">{cor.count}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <select
                      aria-label={isEs ? 'Tipo de prescripción' : 'Prescription type'}
                      value={worklistTestFilter || 'all'}
                      onChange={(e) => {
                        setWorklistTestFilter?.(e.target.value);
                        setWorklistPage?.(1);
                      }}
                      className={`pls-country-select${(worklistTestFilter || 'all') !== 'all' ? ' is-filtered' : ''}`}
                    >
                      <option value="all">
                        {isEs ? 'Tipo: Todos' : 'Type: All'}
                        {worklistTestCounts?.all != null ? ` (${worklistTestCounts.all})` : ''}
                      </option>
                      {[
                        { id: 'trichotest', label: 'TrichoTest™' },
                        { id: 'telotest', label: 'TeloTest™' },
                        { id: 'acnetest', label: 'AcneTest™' },
                        { id: 'nutrigen', label: 'NutriGen™' },
                        { id: 'compounding', label: isEs ? 'Hormonas' : 'Hormones' },
                      ].map((kind) => {
                        const cnt =
                          worklistTestCounts?.[kind.id] ??
                          (Array.isArray(allWorklistItems)
                            ? allWorklistItems.filter((item) => getWorklistTestKind(item) === kind.id).length
                            : 0);
                        return (
                          <option key={kind.id} value={kind.id}>
                            {kind.label} ({cnt})
                          </option>
                        );
                      })}
                    </select>

                    <div className="pls-segmented" role="group" aria-label={isEs ? 'Rango temporal' : 'Time window'}>
                      {[
                        { id: '7d', label: '7d' },
                        { id: '30d', label: '30d' },
                        { id: 'all', label: isEs ? 'Todo' : 'All' },
                      ].map((rng) => {
                        const active = worklistDateRange === rng.id;
                        return (
                          <button
                            key={rng.id}
                            type="button"
                            onClick={() => {
                              setWorklistDateRange?.(rng.id);
                              setWorklistPage?.(1);
                            }}
                            className={`pls-segmented-btn${active ? ' is-active' : ''}`}
                          >
                            {rng.label}
                          </button>
                        );
                      })}
                    </div>

                    <select
                      aria-label={isEs ? 'País del médico' : 'Physician country'}
                      value={worklistCountryFilter}
                      onChange={(e) => {
                        setWorklistCountryFilter?.(e.target.value);
                        setWorklistPage?.(1);
                      }}
                      className={`pls-country-select${worklistCountryFilter !== 'all' ? ' is-filtered' : ''}`}
                    >
                      <option value="all">{isEs ? 'País: Todos' : 'Country: All'}</option>
                      {Object.entries(worklistCountryCounts || {})
                        .sort((a, b) => b[1] - a[1])
                        .map(([country, cnt]) => (
                          <option key={country} value={country}>
                            {country} ({cnt})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Worklist Filter Tabs + Collapsible Secondary Filters (Hidden on desktop >=1024px because Left Rail holds them) */}
          {(() => {
            const activeSecondaryFilterCount =
              (worklistCorridorFilter !== 'all' ? 1 : 0) +
              (worklistCountryFilter !== 'all' ? 1 : 0) +
              (worklistDateRange !== '30d' ? 1 : 0) +
              ((worklistTestFilter || 'all') !== 'all' ? 1 : 0);

            return (
              <>
          <div
            className={hideDesktopTabs ? 'pls-desktop-hide-when-rail' : ''}
            style={{
              padding: '10px 20px',
              background: '#f8fafc',
              borderBottom: '1px solid #e2e8f0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0, flex: '1 1 320px', maxWidth: '100%' }}>
              <div
                className={`atlas-chip-rail${hideDesktopTabs ? ' atlas-hide-desktop-when-rail-expanded' : ''}`}
                style={{ maxWidth: '100%', flex: 1 }}
              >
              {[
                { id: 'unprinted', labelEs: 'Pendientes', labelEn: 'Unprinted' },
                { id: 'pending_approval', labelEs: 'Por aprobar', labelEn: 'Pending Approval' },
                { id: 'refills', labelEs: 'Refills', labelEn: 'Refills' },
                { id: 'printed', labelEs: 'Impresas (1×)', labelEn: 'Printed (1×)' },
                { id: 'reprint', labelEs: 'Reimpresiones', labelEn: 'Reprints' },
                { id: 'delivered_pending_guide', labelEs: 'Entregados (Sin guía)', labelEn: 'Delivered (Guide Pending)' },
                { id: 'all', labelEs: 'Todas', labelEn: 'All' },
              ].map((tab) => {
                const isTabActive = worklistTab === tab.id;
                const tabCount = worklistTabCounts[tab.id] ?? 0;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setWorklistTab(tab.id);
                      setWorklistPage(1);
                    }}
                    style={{
                      border: isTabActive ? '1.5px solid #1a73e8' : '1px solid #cbd5e1',
                      background: isTabActive ? '#e8f0fe' : '#ffffff',
                      color: isTabActive ? '#1a73e8' : '#475569',
                      fontSize: '0.72rem',
                      fontWeight: isTabActive ? 750 : 600,
                      padding: '4px 10px',
                      borderRadius: '16px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      flexShrink: 0,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span>{isEs ? tab.labelEs : tab.labelEn}</span>
                    <span
                      style={{
                        fontSize: '0.66rem',
                        fontWeight: 700,
                        padding: '0 5px',
                        borderRadius: '999px',
                        background: isTabActive ? '#1a73e8' : '#e2e8f0',
                        color: isTabActive ? '#ffffff' : '#475569',
                      }}
                    >
                      {tabCount}
                    </span>
                  </button>
                );
              })}
              </div>

              <button
                type="button"
                className="pls-mobile-filters-toggle"
                onClick={() => setMobileFiltersOpen((v) => !v)}
                aria-expanded={mobileFiltersOpen}
                style={{
                  borderColor: mobileFiltersOpen || activeSecondaryFilterCount > 0 ? '#1a73e8' : '#cbd5e1',
                  background: mobileFiltersOpen || activeSecondaryFilterCount > 0 ? '#e8f0fe' : '#ffffff',
                  color: mobileFiltersOpen || activeSecondaryFilterCount > 0 ? '#1a73e8' : '#334155',
                }}
              >
                <SlidersHorizontal size={13} />
                <span>
                  {isEs ? 'Filtros' : 'Filters'}
                  {activeSecondaryFilterCount > 0 ? ` (${activeSecondaryFilterCount})` : ''}
                </span>
              </button>
            </div>

            <div
              className={!mobileFiltersOpen ? 'pls-secondary-filters-collapsed' : ''}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}
            >
              {/* Corridor Split Filter (UAE / GCC vs EU / Export) */}
              <div
                role="group"
                aria-label={isEs ? 'Corredor de despacho' : 'Dispatch corridor'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  padding: '2px',
                  gap: '2px',
                }}
              >
                {[
                  { id: 'all', label: isEs ? 'Todos' : 'All', count: worklistCorridorCounts?.all },
                  { id: 'uae_gcc', label: 'UAE/GCC', count: worklistCorridorCounts?.uae_gcc ?? 0 },
                  { id: 'eu_intl', label: 'EU/Export', count: worklistCorridorCounts?.eu_intl ?? 0 },
                ].map((cor) => {
                  const active = worklistCorridorFilter === cor.id;
                  return (
                    <button
                      key={cor.id}
                      type="button"
                      onClick={() => setWorklistCorridorFilter?.(cor.id)}
                      style={{
                        border: 'none',
                        borderRadius: '4px',
                        padding: '3px 8px',
                        fontSize: '0.7rem',
                        fontWeight: active ? 700 : 600,
                        background: active ? '#003666' : 'transparent',
                        color: active ? '#ffffff' : '#475569',
                        cursor: 'pointer',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {cor.label}{typeof cor.count === 'number' ? ` (${cor.count})` : ''}
                    </button>
                  );
                })}
              </div>

              <select
                aria-label={isEs ? 'País del médico' : 'Doctor country'}
                value={worklistCountryFilter}
                onChange={(e) => {
                  setWorklistCountryFilter?.(e.target.value);
                  setWorklistPage(1);
                }}
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: worklistCountryFilter !== 'all' ? '#1a73e8' : '#334155',
                  background: worklistCountryFilter !== 'all' ? '#e8f0fe' : '#ffffff',
                  border: worklistCountryFilter !== 'all' ? '1px solid #bfdbfe' : '1px solid #cbd5e1',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  cursor: 'pointer',
                }}
              >
                <option value="all">{isEs ? 'Todos los países' : 'All countries'}</option>
                {Object.entries(worklistCountryCounts)
                  .sort((a, b) => b[1] - a[1])
                  .map(([country, cnt]) => (
                    <option key={country} value={country}>
                      {country} ({cnt})
                    </option>
                  ))}
              </select>

              <select
                aria-label={isEs ? 'Rango temporal' : 'Date range'}
                value={worklistDateRange}
                onChange={(e) => {
                  setWorklistDateRange(e.target.value);
                  setWorklistPage(1);
                }}
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  color: '#334155',
                  background: '#ffffff',
                  border: '1px solid #cbd5e1',
                  borderRadius: '6px',
                  padding: '4px 8px',
                  cursor: 'pointer',
                }}
              >
                <option value="7d">{isEs ? 'Últimos 7 días' : 'Last 7 days'}</option>
                <option value="30d">{isEs ? 'Últimos 30 días' : 'Last 30 days'}</option>
                <option value="all">{isEs ? 'Todo el historial' : 'All time'}</option>
              </select>
            </div>
          </div>

          {/* Test kind filter sub-bar (shown on mobile/tablet or when left rail is hidden) */}
          <div
            className={`atlas-chip-rail${hideDesktopTabs ? ' pls-desktop-hide-when-rail' : ''}${!mobileFiltersOpen ? ' pls-secondary-filters-collapsed' : ''}`}
            style={{
              padding: '7px 20px',
              background: '#ffffff',
              borderBottom: '1px solid #e2e8f0',
              maxWidth: '100%',
            }}
          >
            <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748b', marginRight: '4px', flexShrink: 0, whiteSpace: 'nowrap' }}>
              {isEs ? 'Tipo:' : 'Type:'}
            </span>
            {[
              { id: 'all', label: isEs ? 'Todos' : 'All' },
              { id: 'trichotest', label: 'TrichoTest™' },
              { id: 'telotest', label: 'TeloTest™' },
              { id: 'acnetest', label: 'AcneTest™' },
              { id: 'nutrigen', label: 'NutriGen™' },
              { id: 'compounding', label: isEs ? 'Hormonas' : 'Hormones' },
            ].map((kind) => {
              const active = (worklistTestFilter || 'all') === kind.id;
              const count = kind.id === 'all'
                ? (Array.isArray(allWorklistItems) ? allWorklistItems.length : 0)
                : (Array.isArray(allWorklistItems) ? allWorklistItems.filter((item) => getWorklistTestKind(item) === kind.id).length : 0);
              return (
                <button
                  key={kind.id}
                  type="button"
                  onClick={() => {
                    if (setWorklistTestFilter) setWorklistTestFilter(kind.id);
                    if (setWorklistPage) setWorklistPage(1);
                  }}
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: active ? 700 : 500,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    border: active ? '1px solid #1a73e8' : '1px solid #e2e8f0',
                    background: active ? '#e8f0fe' : '#ffffff',
                    color: active ? '#1a73e8' : '#475569',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <span>{kind.label}</span>
                  {count > 0 && (
                    <span style={{ fontSize: '0.62rem', color: active ? '#1a73e8' : '#94a3b8', fontWeight: 700 }}>
                      ({count})
                    </span>
                  )}
                </button>
              );
            })}

            <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748b', marginLeft: '10px', marginRight: '4px', flexShrink: 0, whiteSpace: 'nowrap' }}>
              {isEs ? 'Pago:' : 'Payment:'}
            </span>
            {[
              { id: 'all', label: isEs ? 'Todos' : 'All' },
              { id: 'paid', label: isEs ? 'Pagado' : 'Paid' },
              { id: 'unpaid', label: isEs ? 'Pendiente' : 'Unpaid' },
            ].map((pf) => {
              const active = paymentFilter === pf.id;
              return (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setPaymentFilter(pf.id)}
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: active ? 700 : 500,
                    padding: '4px 9px',
                    borderRadius: '6px',
                    border: active ? '1px solid #16a34a' : '1px solid #e2e8f0',
                    background: active ? '#f0fdf4' : '#ffffff',
                    color: active ? '#16a34a' : '#475569',
                    cursor: 'pointer',
                    flexShrink: 0,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {pf.label}
                </button>
              );
            })}
          </div>
              </>
            );
          })()}

          {/* Unified Single Worklist Table */}
          <div>
            <div
              style={{
                padding: '10px 20px',
                background: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#334155',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              {isEs ? 'Recetas en Base de Datos' : 'Prescriptions Worklist'}
            </div>

            {paginatedWorklistItems.length === 0 ? (
              <EmptyState
                icon={Search}
                title={isEs ? 'No hay recetas que coincidan con los filtros activos' : 'No prescriptions match the active filters'}
                subtitle={isEs ? 'Prueba cambiando la cola, el rango temporal o los filtros geográficos en el panel izquierdo.' : 'Try adjusting the queue status, time window, or geography facets in the left sidebar.'}
                action={{
                  label: isEs ? 'Restablecer filtros' : 'Reset filters',
                  onClick: handleResetAllFilters,
                  icon: RotateCcw,
                }}
                compact
              />
            ) : (
              <>
              {selectedCodes.length > 0 && (
                <div
                  style={{
                    position: 'sticky',
                    top: '8px',
                    zIndex: 25,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    flexWrap: 'wrap',
                    padding: '9px 14px',
                    marginBottom: '8px',
                    borderRadius: '8px',
                    background: '#e8f0fe',
                    border: '1px solid #93c5fd',
                    boxShadow: '0 4px 12px rgba(26, 115, 232, 0.14)',
                  }}
                >
                  <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#174ea6' }}>
                    {isEs ? `${selectedCodes.length} seleccionada(s) para lote` : `${selectedCodes.length} selected for batch`}
                  </span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const selectedSet = new Set(selectedCodes.map((c) => sanitizeRecentCode(c).toUpperCase()));
                        const matched = (allWorklistItems.length > 0 ? allWorklistItems : paginatedWorklistItems).filter((item) =>
                          selectedSet.has(sanitizeRecentCode(item.code).toUpperCase())
                        );
                        const lines = (matched.length > 0 ? matched : selectedCodes.map((code) => ({ code }))).map((item) => {
                          const pName = item.name || item.patientName || `#${sanitizeRecentCode(item.code)}`;
                          return `${pName} (#${sanitizeRecentCode(item.code)}): ${buildPatientShareUrl(item)}`;
                        });
                        if (typeof navigator !== 'undefined' && navigator.clipboard && lines.length > 0) {
                          navigator.clipboard.writeText(lines.join('\n'));
                        }
                        selectedCodes.forEach((c) => markRowShared(sanitizeRecentCode(c)));
                        toast.success(
                          isEs
                            ? `${selectedCodes.length} enlace(s) de paciente copiados ✓`
                            : `Copied ${selectedCodes.length} patient link(s) ✓`
                        );
                      }}
                      className="gcp-btn-secondary"
                      style={{ minHeight: '36px', fontSize: '0.74rem', fontWeight: 600 }}
                    >
                      {isEs ? `Copiar Links (${selectedCodes.length})` : `Copy Links (${selectedCodes.length})`}
                    </button>
                    {onBulkMarkPrinted && (
                      <button
                        type="button"
                        disabled={isBulkMarkingPrinted}
                        onClick={async () => {
                          setIsBulkMarkingPrinted(true);
                          try {
                            await onBulkMarkPrinted(selectedCodes);
                            setSelectedCodes([]);
                          } finally {
                            setIsBulkMarkingPrinted(false);
                          }
                        }}
                        className="gcp-btn-secondary"
                        style={{ minHeight: '36px', fontSize: '0.74rem', fontWeight: 600 }}
                      >
                        {isBulkMarkingPrinted
                          ? (isEs ? 'Marcando...' : 'Marking...')
                          : (isEs ? `Marcar Impresas (${selectedCodes.length})` : `Mark Printed (${selectedCodes.length})`)}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        if (handleAddMultipleToQueue) {
                          await handleAddMultipleToQueue(selectedCodes, false);
                        } else {
                          for (const c of selectedCodes) {
                            await handleSelectOrAddPatient(c, false);
                          }
                        }
                        setSelectedCodes([]);
                      }}
                      className="gcp-btn-secondary"
                      style={{ minHeight: '36px', fontSize: '0.74rem', fontWeight: 600 }}
                    >
                      {isEs ? '+ Añadir a Cola' : '+ Add to Queue'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (handleAddMultipleToQueue) {
                          await handleAddMultipleToQueue(selectedCodes, true);
                        } else {
                          for (let i = 0; i < selectedCodes.length; i += 1) {
                            await handleSelectOrAddPatient(selectedCodes[i], i === selectedCodes.length - 1);
                          }
                        }
                        setSelectedCodes([]);
                      }}
                      className="gcp-btn-primary"
                      style={{ minHeight: '36px', fontSize: '0.74rem', fontWeight: 700 }}
                    >
                      {isEs ? 'Abrir Lote e Imprimir →' : 'Open Batch & Print →'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCodes([])}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: '#5f6368',
                        fontSize: '0.74rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        padding: '4px 8px'
                      }}
                    >
                      {isEs ? 'Limpiar' : 'Clear'}
                    </button>
                  </div>
                </div>
              )}
              <DataTable
                columns={[
                  {
                    key: 'patient',
                    label: isEs ? 'Paciente y Fórmula' : 'Patient & Formula',
                    align: 'left',
                    width: '29%',
                    render: (_val, p) => {
                      const cleanCode = sanitizeRecentCode(p.code);
                      const isChecked = selectedCodes.includes(cleanCode);

                      return (
                        <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', minWidth: 0 }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            aria-label={isEs ? `Seleccionar ${p.name || cleanCode}` : `Select ${p.name || cleanCode}`}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setSelectedCodes((prev) =>
                                checked ? (prev.includes(cleanCode) ? prev : [...prev, cleanCode]) : prev.filter((x) => x !== cleanCode)
                              );
                            }}
                            style={{ width: '16px', height: '16px', marginTop: '3px', flexShrink: 0, cursor: 'pointer', accentColor: '#1a73e8' }}
                          />
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#202124', lineHeight: 1.25 }}>
                              {p.name || p.patientName || 'Patient'}
                            </span>
                            <span style={{ fontSize: '0.74rem', color: '#5f6368', lineHeight: 1.35 }}>
                              {p.title || p.treatmentTitle || 'Prescription protocol'}
                            </span>
                          </div>
                        </div>
                      );
                    },
                  },
                  {
                    key: 'prescriptions',
                    label: isEs ? 'Nº Rx' : 'Rx #',
                    width: '15%',
                    align: 'left',
                    render: (_val, p) => {
                      const cleanCode = sanitizeRecentCode(p.code);
                      const pName = (p.name || p.patientName || '').trim().toLowerCase();
                      const samePatientItems = pName && Array.isArray(allWorklistItems)
                        ? allWorklistItems.filter((item) => (item.name || item.patientName || '').trim().toLowerCase() === pName)
                        : [];
                      const extraCodes = Array.from(
                        new Set(
                          samePatientItems
                            .map((item) => sanitizeRecentCode(item.code))
                            .filter((c) => c && c !== cleanCode)
                        )
                      );
                      const rxCount = Math.max(1, samePatientItems.length);
                      const isMultiRx = rxCount > 1;
                      const allCodesTooltip = [cleanCode, ...extraCodes].map((c) => `#${c}`).join(', ');

                      return (
                        <div className="pls-rx-id-cell" onClick={(e) => e.stopPropagation()}>
                          <div className="pls-rx-id-row">
                            <button
                              type="button"
                              className="pls-rx-code-link"
                              onClick={() => handleSelectOrAddPatient(p.code, true)}
                              title={isEs ? `Abrir #${p.code}` : `Open #${p.code}`}
                            >
                              #{p.code}
                            </button>
                            <CopyableId value={cleanCode} iconOnly={true} />
                          </div>

                          {isMultiRx && (
                            <div className="pls-rx-multi-row">
                              {extraCodes.length === 1 ? (
                                <button
                                  type="button"
                                  className="pls-rx-code-link pls-rx-code-link--secondary"
                                  onClick={() => handleSelectOrAddPatient(extraCodes[0], true)}
                                  title={isEs ? `Abrir #${extraCodes[0]}` : `Open #${extraCodes[0]}`}
                                >
                                  #{extraCodes[0]}
                                </button>
                              ) : (
                                <span className="pls-rx-count-pill" title={allCodesTooltip}>
                                  <Layers size={10} />
                                  <span>{rxCount} Rx</span>
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  const codes = samePatientItems.map((item) => item.code).filter(Boolean);
                                  if (handleAddMultipleToQueue && codes.length > 0) {
                                    handleAddMultipleToQueue(codes);
                                    toast.success(
                                      isEs
                                        ? `${codes.length} recetas de ${p.name || p.patientName} añadidas a la cola`
                                        : `Added ${codes.length} prescriptions for ${p.name || p.patientName} to queue`
                                    );
                                  }
                                }}
                                className="pls-rx-queue-btn"
                                title={isEs ? 'Cargar todas las prescripciones del paciente en la cola' : 'Queue all prescriptions for this patient'}
                              >
                                Queue all
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    },
                  },
                  {
                    key: 'status',
                    label: isEs ? 'Estado' : 'Status',
                    align: 'left',
                    width: '16%',
                    render: (_val, p) => {
                      const cleanCode = sanitizeRecentCode(p.code);
                      const mergedRx = statusOverrides[p.code]
                        ? { ...p, ...statusOverrides[p.code] }
                        : p;
                      const isPaid = mergedRx.paymentStatus === 'paid' || Boolean(mergedRx.paid);
                      const invNum = mergedRx.zohoInvoiceNumber || '';
                      return (
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                          <PrescriptionStatusPopover
                            prescription={mergedRx}
                            cleanCode={cleanCode}
                            role={role || 'admin'}
                            isEs={isEs}
                            onUpdated={(_code, nextPrimary, nextAxes) => {
                              setStatusOverrides((prev) => ({
                                ...prev,
                                [p.code]: { status: nextPrimary, ...nextAxes },
                              }));
                            }}
                          />
                          {isPaid && invNum && (
                            <StatusBadge
                              status="active"
                              customLabel={`Zoho · ${invNum}`}
                            />
                          )}
                          {renderRefillTag(p)}
                        </div>
                      );
                    },
                  },
                  {
                    key: 'printStatus',
                    label: isEs ? 'Impresión / Importado ↓' : 'Print / Imported ↓',
                    align: 'left',
                    width: '15%',
                    render: (_val, p) => {
                      const rawDate = p.importedAtMs || p.importedAt || p.createdAt || p.uploadedAt || p.date;
                      const ms = (() => {
                        if (typeof p.importedAtMs === 'number' && p.importedAtMs > 0) return p.importedAtMs;
                        if (!rawDate) return 0;
                        if (typeof rawDate === 'number') return rawDate;
                        if (typeof rawDate?.toDate === 'function') return rawDate.toDate().getTime();
                        if (typeof rawDate?._seconds === 'number') return rawDate._seconds * 1000;
                        if (typeof rawDate?.seconds === 'number') return rawDate.seconds * 1000;
                        const t = Date.parse(String(rawDate));
                        return Number.isNaN(t) ? 0 : t;
                      })();
                      const dateObj = ms > 0 ? new Date(ms) : null;
                      const hasPreciseTime = Boolean(dateObj && (dateObj.getUTCHours() !== 0 || dateObj.getUTCMinutes() !== 0));
                      const dateStr = dateObj
                        ? `${dateObj.toLocaleDateString(isEs ? 'es-ES' : 'en-GB', { day: '2-digit', month: 'short' })}${hasPreciseTime ? ` · ${dateObj.toLocaleTimeString(isEs ? 'es-ES' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}` : ''}`
                        : (formatResultDate(rawDate) || '');
                      const isRecentImport = ms > 0 && (Date.now() - ms) < 24 * 60 * 60 * 1000;
                      const hasShippingConfigured = Boolean(
                        p.shippingTitle ||
                        p.legacyShippingApplied ||
                        (Array.isArray(p.items) && p.items.some((it) => it?.shippingTitle || it?.legacyShippingApplied))
                      );
                      const resolvedPdfUrl = p.pdfUrl || p.sourcePdfUrl || p.fileUrl || p.originalPdfUrl || p.cloudStorageUri || '';
                      const hasPdf = Boolean(p.cloudStoragePath || resolvedPdfUrl);

                      return (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '3px' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                            {renderPrintStatusBadge(p.code, p.a4PrintCount)}
                            {isRecentImport && (
                              <span
                                style={{ fontSize: '0.60rem', fontWeight: 750, color: '#1967d2', background: '#e8f0fe', border: '1px solid #d2e3fc', padding: '1px 5px', borderRadius: '4px' }}
                                title={isEs ? 'Importada en las últimas 24 h' : 'Imported in the last 24h'}
                              >
                                {isEs ? 'Reciente' : 'Recent'}
                              </span>
                            )}
                            {hasShippingConfigured && (
                              <span
                                style={{ fontSize: '0.60rem', fontWeight: 700, color: '#174ea6', background: '#e8f0fe', padding: '1px 5px', borderRadius: '4px' }}
                                title={isEs ? 'Etiqueta de Shipping configurada (Legacy)' : 'Shipping label configured (Legacy)'}
                              >
                                Legacy ✓
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', fontSize: '0.68rem', color: '#64748b' }}>
                            {dateStr && <span style={{ whiteSpace: 'nowrap' }}>{dateStr}</span>}
                            {hasPdf && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPdfPreviewRow({ ...p, resolvedPdfUrl });
                                }}
                                title={isEs ? 'Abrir preview del PDF original para contrastar datos' : 'Preview original PDF to contrast data'}
                                style={{ fontSize: '0.62rem', fontWeight: 700, color: '#047857', background: '#ecfdf5', padding: '1px 6px', borderRadius: '4px', border: '1px solid #a7f3d0', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
                              >
                                <FileText size={10} />
                                PDF
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    },
                  },
                  {
                    key: 'actions',
                    label: isEs ? 'Acciones' : 'Actions',
                    align: 'right',
                    width: '25%',
                    render: (_val, p) => {
                      const cleanCode = sanitizeRecentCode(p.code);
                      const isMenuOpen = openRowMenuCode === p.code;
                      const wasShared = Boolean(sharedRowCodes[cleanCode] || sharedRowCodes[p.code] || p.patientGuideSharedAt);
                      const isDeliveredPendingGuide =
                        String(p.shippingStatus || p.fulfillmentStatus || p.status || '').toLowerCase() === 'delivered' &&
                        !wasShared;
                      const patientUrl = buildPatientShareUrl(p);
                      const pName = p.name || p.patientName || '';
                      const rawPhone = String(p.patientPhone || p.phone || p.patient?.phone || '').replace(/[^\d]/g, '');

                      const rowIdx = paginatedWorklistItems.findIndex((item) => item.code === p.code);
                      const openUpward = rowIdx >= Math.max(2, paginatedWorklistItems.length - 2);

                      return (
                        <div className="gcp-actions-wrap" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', position: 'relative', paddingRight: '4px' }}>
                          {/* GCP 5-in-1 Segmented Action Capsule: [ Quick | Share ▾ | Rx ↗ | Delivery | Shipping ] */}
                          <div
                            className="gcp-actions-capsule"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'stretch',
                              border: '1px solid #dadce0',
                              borderRadius: '6px',
                              background: '#ffffff',
                              position: 'relative',
                              overflow: 'visible',
                              flexShrink: 0,
                            }}
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const isPaidRow = p.paymentStatus === 'paid' || Boolean(p.paid);
                                if (!isPaidRow) {
                                  toast(
                                    isEs
                                      ? 'Aviso: Prescripción pendiente de pago. Verifica en Zoho Books antes de despachar.'
                                      : 'Notice: Unpaid prescription. Verify payment in Zoho Books before dispatch.',
                                    { icon: '⚠️' }
                                  );
                                }
                                setQuickDrawerRow(p);
                              }}
                              title={isEs ? 'Panel rápido Zebra / A4 y lote' : 'Quick Reprint & Label Drawer'}
                              style={{
                                padding: '4px 7px',
                                border: 'none',
                                borderRight: '1px solid #e2e8f0',
                                borderRadius: '5px 0 0 5px',
                                background: '#f8fafc',
                                color: '#003666',
                                fontSize: '0.69rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '3px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <Printer size={11} />
                              <span>{isEs ? 'Rápido' : 'Quick'}</span>
                            </button>

                            <div style={{ position: 'relative', display: 'flex' }}>
                              <button
                                type="button"
                                className="gcp-btn-secondary"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenRowMenuCode(isMenuOpen ? null : p.code);
                                }}
                                title={
                                  wasShared
                                    ? (isEs ? 'Enlace ya compartido · Abrir menú' : 'Link shared · Open menu')
                                    : (isEs ? 'Compartir enlace con paciente o clínica' : 'Share link with patient or clinic')
                                }
                                style={{
                                  padding: '4px 7px',
                                  border: 'none',
                                  borderRight: '1px solid #e2e8f0',
                                  borderRadius: 0,
                                  background: isMenuOpen ? '#e8f0fe' : wasShared ? '#f0fdf4' : isDeliveredPendingGuide ? '#fffbeb' : 'transparent',
                                  color: isMenuOpen ? '#1a73e8' : wasShared ? '#15803d' : isDeliveredPendingGuide ? '#b45309' : '#3c4043',
                                  fontSize: '0.69rem',
                                  fontWeight: 650,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '3px',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                <span>{wasShared ? (isEs ? 'Enviado ✓ ▾' : 'Sent ✓ ▾') : isDeliveredPendingGuide ? (isEs ? 'Enviar Guía ▾' : 'Send Guide ▾') : (isEs ? 'Enviar ▾' : 'Share ▾')}</span>
                              </button>

                              {isMenuOpen && (
                                <div
                                  className="gcp-share-popover"
                                  onClick={(e) => e.stopPropagation()}
                                  style={{
                                    position: 'absolute',
                                    left: 0,
                                    ...(openUpward ? { bottom: 'calc(100% + 4px)' } : { top: 'calc(100% + 4px)' }),
                                    zIndex: 80,
                                    minWidth: '210px',
                                    background: '#ffffff',
                                    border: '1px solid #dadce0',
                                    borderRadius: '8px',
                                    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.14)',
                                    padding: '6px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '2px',
                                    textAlign: 'left',
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (typeof navigator !== 'undefined' && navigator.clipboard) {
                                        navigator.clipboard.writeText(patientUrl);
                                      }
                                      markRowShared(cleanCode);
                                      setOpenRowMenuCode(null);
                                      toast.success(isEs ? 'Link de paciente copiado ✓' : 'Patient link copied ✓');
                                    }}
                                    style={{
                                      padding: '8px 10px',
                                      minHeight: '36px',
                                      borderRadius: '6px',
                                      border: 'none',
                                      background: 'transparent',
                                      color: '#202124',
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      textAlign: 'left',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                    }}
                                  >
                                    <Link2 size={14} color="#5f6368" />
                                    <span>{isEs ? 'Copiar Link Paciente' : 'Copy Patient Link'}</span>
                                  </button>
                                  <button
                                    type="button"
                                    onMouseEnter={(e) => {
                                      e.currentTarget.style.color = '#15803d';
                                      e.currentTarget.style.background = '#f0fdf4';
                                    }}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.style.color = '#202124';
                                      e.currentTarget.style.background = 'transparent';
                                    }}
                                    onClick={() => {
                                      const msg = isEs
                                        ? `Hola ${pName}, gracias por confiar en Atlas Health. Aquí tienes tu guía privada de tratamiento (#${cleanCode}) con instrucciones y refill en 1 clic: ${patientUrl}`
                                        : `Hi ${pName}, thank you for trusting Atlas Health. Here is your private treatment guide (#${cleanCode}) with instructions & 1-click refill: ${patientUrl}`;
                                      if (!rawPhone) {
                                        setMissingPhoneCode(p.code);
                                        setPhoneDraft('');
                                        return;
                                      }
                                      const waUrl = buildWhatsAppUrl(rawPhone, msg) || `https://wa.me/${rawPhone}?text=${encodeURIComponent(msg)}`;
                window.open(waUrl, '_blank', 'noopener,noreferrer');
                                      markRowShared(cleanCode);
                                      setOpenRowMenuCode(null);
                                    }}
                                    style={{
                                      padding: '8px 10px',
                                      minHeight: '36px',
                                      borderRadius: '6px',
                                      border: 'none',
                                      background: 'transparent',
                                      color: '#202124',
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      textAlign: 'left',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      transition: 'all 0.15s ease',
                                    }}
                                  >
                                    <MessageCircle size={14} color="currentColor" />
                                    <span>{isEs ? 'WhatsApp al Paciente' : 'WhatsApp to Patient'}</span>
                                  </button>
                                  {missingPhoneCode === p.code && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      style={{
                                        padding: '6px 8px',
                                        margin: '2px 0 4px',
                                        background: '#fffbeb',
                                        border: '1px solid #fde68a',
                                        borderRadius: '6px',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        gap: '5px',
                                      }}
                                    >
                                      <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#92400e' }}>
                                        {isEs ? 'Falta teléfono en ficha. Introduce WhatsApp:' : 'No phone on file. Enter WhatsApp:'}
                                      </span>
                                      <div style={{ display: 'flex', gap: '4px' }}>
                                        <input
                                          type="tel"
                                          value={phoneDraft}
                                          onChange={(e) => setPhoneDraft(e.target.value)}
                                          placeholder="+97150..."
                                          style={{
                                            flex: 1,
                                            minWidth: 0,
                                            padding: '4px 6px',
                                            fontSize: '0.72rem',
                                            border: '1px solid #fcd34d',
                                            borderRadius: '4px',
                                          }}
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const e164 = normalizePhoneE164(phoneDraft);
                                            const cleaned = (e164 || phoneDraft).replace(/[^\d]/g, '');
                                            const msg = isEs
                                              ? `Hola ${pName}, gracias por confiar en Atlas Health. Aquí tienes tu guía privada de tratamiento (#${cleanCode}) con instrucciones y refill en 1 clic: ${patientUrl}`
                                              : `Hi ${pName}, thank you for trusting Atlas Health. Here is your private treatment guide (#${cleanCode}) with instructions & 1-click refill: ${patientUrl}`;
                                            const waUrl = buildWhatsAppUrl(phoneDraft, msg) || `https://wa.me/?text=${encodeURIComponent(msg)}`;
                                            window.open(waUrl, '_blank', 'noopener,noreferrer');
                                            markRowShared(cleanCode, cleaned);
                                            setMissingPhoneCode(null);
                                            setOpenRowMenuCode(null);
                                          }}
                                          style={{
                                            padding: '4px 8px',
                                            borderRadius: '4px',
                                            border: 'none',
                                            background: '#16a34a',
                                            color: '#ffffff',
                                            fontSize: '0.7rem',
                                            fontWeight: 700,
                                            cursor: 'pointer',
                                          }}
                                        >
                                          {isEs ? 'Enviar' : 'Send'}
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const msg = isEs
                                        ? `Hola, compartimos el enlace de seguimiento y refill para ${pName} (#${cleanCode}) para su revisión/reenvío: ${patientUrl}`
                                        : `Hi, here is the treatment guide & refill link for ${pName} (#${cleanCode}) for your review/forwarding: ${patientUrl}`;
                                      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
                                      markRowShared(cleanCode);
                                      setOpenRowMenuCode(null);
                                    }}
                                    style={{
                                      padding: '8px 10px',
                                      minHeight: '36px',
                                      borderRadius: '6px',
                                      border: 'none',
                                      background: 'transparent',
                                      color: '#202124',
                                      fontSize: '0.75rem',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      textAlign: 'left',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                    }}
                                  >
                                    <Building2 size={14} color="#5f6368" />
                                    <span>{isEs ? 'Enviar a Partner / Clínica' : 'Send to Partner / Clinic'}</span>
                                  </button>
                                </div>
                              )}
                            </div>

                            <a
                              href={`/rx/${encodeURIComponent(cleanCode)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title={isEs ? `Ver prescripción #${p.code}` : `View prescription #${p.code}`}
                              style={{
                                padding: '4px 6px',
                                borderRight: '1px solid #e2e8f0',
                                background: 'transparent',
                                color: '#1a73e8',
                                fontSize: '0.69rem',
                                fontWeight: 700,
                                textDecoration: 'none',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '2px',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              <span>Rx</span>
                              <ExternalLink size={10} />
                            </a>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectOrAddPatient(p.code, true, 'backQr');
                              }}
                              title={isEs ? 'Etiqueta Delivery (Clínica)' : 'Delivery Label (Clinical)'}
                              style={{
                                padding: '4px 6px',
                                border: 'none',
                                borderRight: '1px solid #e2e8f0',
                                background: 'transparent',
                                color: '#3c4043',
                                fontSize: '0.69rem',
                                fontWeight: 650,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {isEs ? 'Delivery' : 'Delivery'}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectOrAddPatient(p.code, true, 'shipping');
                              }}
                              title={isEs ? 'Etiqueta Shipping (Aduanas)' : 'Shipping Label (Customs)'}
                              style={{
                                padding: '4px 7px',
                                border: 'none',
                                borderRadius: '0 5px 5px 0',
                                background: 'transparent',
                                color: '#3c4043',
                                fontSize: '0.69rem',
                                fontWeight: 650,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {isEs ? 'Shipping' : 'Shipping'}
                            </button>
                          </div>
                        </div>
                      );
                    },
                  },
                ]}
                data={groupedWorklistRows}
                keyField="code"
                globalSearch={false}
                hidePagination={true}
                mobileCardComponent={LabelsWorklistMobileCard}
                mobileCardProps={{
                  isEs,
                  role,
                  statusOverrides,
                  setStatusOverrides,
                  selectedCodes,
                  setSelectedCodes,
                  allWorklistItems,
                  handleAddMultipleToQueue,
                  formatResultDate,
                  renderPrintStatusBadge,
                  renderRefillTag,
                  sharedRowCodes,
                  openRowMenuCode,
                  setOpenRowMenuCode,
                  buildPatientShareUrl,
                  markRowShared,
                  missingPhoneCode,
                  setMissingPhoneCode,
                  phoneDraft,
                  setPhoneDraft,
                  handleSelectOrAddPatient,
                  onOpenQuickDrawer: setQuickDrawerRow,
                }}
                expandableRender={(row) => {
                  const pName = (row.name || row.patientName || '').trim().toLowerCase();
                  const samePatientItems = pName && Array.isArray(allWorklistItems)
                    ? allWorklistItems.filter((item) => (item.name || item.patientName || '').trim().toLowerCase() === pName)
                    : [row];
                  return (
                    <LabelsRowQuickPreview
                      row={row}
                      patientPrescriptions={samePatientItems.length > 0 ? samePatientItems : [row]}
                      cleanCode={sanitizeRecentCode(row.code)}
                      isEs={isEs}
                      onOpenStudio={(code) => handleSelectOrAddPatient(code, true)}
                      onRefreshWorklist={onRefreshWorklist}
                    />
                  );
                }}
                onRowClick={(row) => handleSelectOrAddPatient(row.code, true)}
              />
              </>
            )}

            {/* Pagination Footer */}
            {filteredWorklistItems.length > 0 && (
              <div
                style={{
                  padding: '10px 20px',
                  background: '#f8fafc',
                  borderTop: '1px solid #e2e8f0',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                  flexWrap: 'wrap',
                  fontSize: '0.74rem',
                  color: '#5f6368',
                }}
              >
                <span>
                  {isEs
                    ? `Mostrando ${(safeWorklistPage - 1) * worklistPageSize + 1}–${Math.min(safeWorklistPage * worklistPageSize, filteredWorklistItems.length)} de ${filteredWorklistItems.length} recetas`
                    : `Showing ${(safeWorklistPage - 1) * worklistPageSize + 1}–${Math.min(safeWorklistPage * worklistPageSize, filteredWorklistItems.length)} of ${filteredWorklistItems.length} prescriptions`}
                </span>

                <div className="pls-worklist-tabs-scroll" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}>
                    <span>{isEs ? 'Filas:' : 'Rows per page:'}</span>
                    <select
                      value={worklistPageSize}
                      onChange={(e) => {
                        setWorklistPageSize(Number(e.target.value));
                        setWorklistPage(1);
                      }}
                      style={{
                        border: '1px solid #cbd5e1',
                        borderRadius: '5px',
                        padding: '3px 6px',
                        background: '#ffffff',
                        fontSize: '0.73rem',
                      }}
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    disabled={safeWorklistPage <= 1}
                    onClick={() => setWorklistPage((p) => Math.max(1, p - 1))}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '5px',
                      border: '1px solid #cbd5e1',
                      background: safeWorklistPage <= 1 ? '#f1f5f9' : '#ffffff',
                      color: safeWorklistPage <= 1 ? '#94a3b8' : '#334155',
                      fontWeight: 600,
                      cursor: safeWorklistPage <= 1 ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isEs ? 'Anterior' : 'Previous'}
                  </button>
                  <span style={{ fontWeight: 700, color: '#0f172a' }}>
                    {safeWorklistPage} / {totalWorklistPages}
                  </span>
                  <button
                    type="button"
                    disabled={safeWorklistPage >= totalWorklistPages}
                    onClick={() => setWorklistPage((p) => Math.min(totalWorklistPages, p + 1))}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '5px',
                      border: '1px solid #cbd5e1',
                      background: safeWorklistPage >= totalWorklistPages ? '#f1f5f9' : '#ffffff',
                      color: safeWorklistPage >= totalWorklistPages ? '#94a3b8' : '#334155',
                      fontWeight: 600,
                      cursor: safeWorklistPage >= totalWorklistPages ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {isEs ? 'Siguiente' : 'Next'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      <LabelsQuickReprintDrawer
        isOpen={Boolean(quickDrawerRow)}
        onClose={() => setQuickDrawerRow(null)}
        row={quickDrawerRow}
        patientPrescriptions={(() => {
          if (!quickDrawerRow) return [];
          const targetName = (quickDrawerRow.name || quickDrawerRow.patientName || '').trim().toLowerCase();
          if (!targetName || !Array.isArray(allWorklistItems)) return [quickDrawerRow];
          const matches = allWorklistItems.filter(
            (item) => (item.name || item.patientName || '').trim().toLowerCase() === targetName
          );
          return matches.length > 0 ? matches : [quickDrawerRow];
        })()}
        isEs={isEs}
        renderPrintStatusBadge={renderPrintStatusBadge}
        renderRefillTag={renderRefillTag}
        formatResultDate={formatResultDate}
        buildPatientShareUrl={buildPatientShareUrl}
        markRowShared={markRowShared}
        onOpenStudio={(code, mode) => {
          setQuickDrawerRow(null);
          handleSelectOrAddPatient(code, true, mode);
        }}
        onAddToQueue={(code) => {
          handleSelectOrAddPatient(code, false);
          toast.success(isEs ? 'Receta añadida a la cola de impresión ✓' : 'Added to print queue ✓');
        }}
      />

      {/* Original PDF Contrast Preview Drawer */}
      <GcpSideDrawer
        isOpen={Boolean(pdfPreviewRow)}
        onClose={() => setPdfPreviewRow(null)}
        title={
          pdfPreviewRow
            ? `${isEs ? 'Contrastar PDF Original' : 'Contrast Original PDF'} · ${pdfPreviewRow.name || pdfPreviewRow.patientName || pdfPreviewRow.code}`
            : 'PDF Preview'
        }
        width="680px"
      >
        {pdfPreviewRow && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
            <div style={{ background: '#f8f9fa', border: '1px solid #dadce0', borderRadius: '8px', padding: '12px', fontSize: '0.82rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', marginBottom: '6px' }}>
                <strong style={{ color: '#202124' }}>{pdfPreviewRow.name || pdfPreviewRow.patientName}</strong>
                <CopyableId value={pdfPreviewRow.code || pdfPreviewRow.rxCode || ''} />
                <StatusBadge
                  status={pdfPreviewRow.paymentStatus === 'paid' || pdfPreviewRow.paid ? 'active' : 'pending'}
                  customLabel={
                    pdfPreviewRow.paymentStatus === 'paid' || pdfPreviewRow.paid
                      ? (pdfPreviewRow.zohoInvoiceNumber ? `Paid · ${pdfPreviewRow.zohoInvoiceNumber}` : 'Paid')
                      : 'Unpaid'
                  }
                />
              </div>
              {pdfPreviewRow.formula && (
                <div style={{ color: '#5f6368', fontSize: '0.78rem', lineHeight: 1.45 }}>
                  {pdfPreviewRow.formula}
                </div>
              )}
            </div>

            {pdfPreviewRow.resolvedPdfUrl ? (
              <iframe
                src={pdfPreviewRow.resolvedPdfUrl}
                title="Prescription PDF Preview"
                style={{ width: '100%', flex: 1, minHeight: '560px', border: '1px solid #dadce0', borderRadius: '8px' }}
              />
            ) : (
              <EmptyState
                icon={FileText}
                title={isEs ? 'PDF archivado sin URL pública' : 'PDF archived without direct URL'}
                subtitle={pdfPreviewRow.cloudStoragePath || ''}
                compact
              />
            )}
          </div>
        )}
      </GcpSideDrawer>
    </div>
  );
}
