'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import toast from 'react-hot-toast';
import './labels-studio.css';
import { useSearchParams } from 'next/navigation';
import PharmacyLabelsModal from '@/components/prescription/PharmacyLabelsModal';
import PatientWelcomePdfModal from '@/components/prescription/PatientWelcomePdfModal';
import ImportPrescriptionModal from '@/features/prescriptions/components/ImportPrescriptionModal';
import PrescriptionRefillModal from '@/components/prescription/PrescriptionRefillModal';
import LabelsHeader from './components/LabelsHeader';
import LabelsSearchDropdown from './components/LabelsSearchDropdown';
import LabelsBatchBar from './components/LabelsBatchBar';
import LabelsMetaStrip from './components/LabelsMetaStrip';
import LabelsPreflightBar from './components/LabelsPreflightBar';
import LabelsOffscreenRenderer from './components/LabelsOffscreenRenderer';
import LabelsWorkspaceSkeleton from './components/LabelsWorkspaceSkeleton';
import LabelsErrorBoundary from './components/LabelsErrorBoundary';
import LabelsAtlasDock from './components/LabelsAtlasDock';
import LabelsHomeView from './components/LabelsHomeView';
import QuickManualRxModal from './components/QuickManualRxModal';
import KeyboardShortcutsModal from './components/KeyboardShortcutsModal';
import { useLabelsPrescriptionActions } from './hooks/useLabelsPrescriptionActions';
import { LabelsWorkspaceProvider } from './context/LabelsWorkspaceContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import { useActiveClinicalStore } from '@/stores/useActiveClinicalStore';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import PharmacyOpsWorkspaceBar from '@/components/shared/PharmacyOpsWorkspaceBar';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  Clock,
  Dna,
  FlaskConical,
  Globe,
  Layers,
  LayoutGrid,
  Leaf,
  MapPin,
  Plane,
  Printer,
  Repeat,
  RotateCcw,
  Sparkles,
  Tag,
} from '@/lib/icons';
import { useAuth } from '@/context/AuthContext';
import { doc, updateDoc, increment } from 'firebase/firestore';
import { db } from '@/firebase';
import { trackToolUsage } from '@/hooks/useAnalytics';
import {
  FEATURED_PATIENTS,
  sanitizeRecentCode,
  getDoctorSlug,
  formatResultDate,
  getWorklistTestKind,
} from './utils/labelHelpers';
import { useWorkstationPrefs } from './hooks/useWorkstationPrefs';
import { useLabelsWorklist } from './hooks/useLabelsWorklist';
import { useLabelsQueue } from './hooks/useLabelsQueue';
import { useBatchExport } from './hooks/useBatchExport';

const GCC_CORRIDOR_COUNTRIES = new Set([
  'uae',
  'united arab emirates',
  'dubai',
  'abu dhabi',
  'sharjah',
  'saudi arabia',
  'ksa',
  'qatar',
  'kuwait',
  'bahrain',
  'oman',
]);

function classifyPrescriptionCorridor(item) {
  const raw = String(item?.doctorCountry || item?.clinicCountry || item?.country || 'UAE')
    .trim()
    .toLowerCase();
  return GCC_CORRIDOR_COUNTRIES.has(raw) ? 'uae_gcc' : 'eu_intl';
}

export default function PublicLabelsAppClient({
  initialRx = null,
  initialLabels = [],
  initialCode = '',
  initialQueue = [],
  initialEditMode = false,
  initialLabelIndex = 0,
  initialLang = 'en',
  embedded = false
}) {
  const searchParams = useSearchParams();
  const { user, userProfile } = useAuth();
  const { effectiveRole, can } = useRoleAccess();
  const isRestrictedRole = ['patient', 'wholesaler', 'clinic'].includes(effectiveRole);
  const canApproveRx = !isRestrictedRole && (can('edit:prescriptions') || ['admin', 'medical_director', 'doctor', 'pharmacist', 'compounding_pharmacy', 'account_manager', 'guest'].includes(effectiveRole));
  const canEditRxParts = !isRestrictedRole;
  const { prefs, updatePref } = useWorkstationPrefs();

  const [lang, setLang] = useState(initialLang || 'en');
  const isEs = lang === 'es';
  const [isEditing, setIsEditing] = useState(
    Boolean(initialEditMode || prefs.preferredEditMode)
  );
  const [showImport, setShowImport] = useState(false);
  const [showManualRxModal, setShowManualRxModal] = useState(false);
  const [showRefillModal, setShowRefillModal] = useState(false);
  const [refillPresetPartIndex, setRefillPresetPartIndex] = useState(null);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [isStudioFocus, setIsStudioFocus] = useState(false);
  const [showPreflightBar, setShowPreflightBar] = useState(false);
  const [editorTab, setEditorTab] = useState('fields');
  const [colorMode, setColorMode] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        return localStorage.getItem('atlas_label_color_mode') === 'color' ? 'color' : 'monochrome';
      } catch (_) {
        return 'monochrome';
      }
    }
    return 'monochrome';
  });
  const handleColorModeChange = useCallback((nextMode) => {
    const resolved = nextMode === 'color' ? 'color' : 'monochrome';
    setColorMode(resolved);
    try {
      localStorage.setItem('atlas_label_color_mode', resolved);
    } catch (_) {
      /* storage unavailable */
    }
  }, []);
  const [copyCodeSuccess, setCopyCodeSuccess] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [copiedShareType, setCopiedShareType] = useState(null);
  const [worklistPage, setWorklistPage] = useState(1);
  const [worklistPageSize, setWorklistPageSize] = useState(10);
  const [worklistDateRange, setWorklistDateRange] = useState('30d');
  const [worklistCountryFilter, setWorklistCountryFilter] = useState('all');
  const [mountTimestamp] = useState(() => Date.now());

  const [showWelcomeCardsModal, setShowWelcomeCardsModal] = useState(false);
  const searchBoxRef = useRef(null);
  const searchInputRef = useRef(null);

  const {
    searchQuery,
    setSearchQuery,
    searchResults,
    isSearching,
    searchOpen,
    setSearchOpen,
    highlightedIndex,
    setHighlightedIndex,
    recentPrescriptions,
    setRecentPrescriptions,
    worklistTab,
    setWorklistTab,
    labelsKpis,
    setLabelsKpis,
    printCountsMap,
    setPrintCountsMap,
    printDetailsMap,
    setPrintDetailsMap,
    handleClearRecent,
    refreshWorklist,
    updateWorklistItem
  } = useLabelsWorklist();
  const [worklistTestFilter, setWorklistTestFilter] = useState('all');
  const [kpiScope, setKpiScope] = useState('filtered'); // 'filtered' | 'global' (Golden Rule #22)
  const [worklistCorridorFilter, setWorklistCorridorFilter] = useState(() => {
    if (typeof window === 'undefined') return 'all';
    try {
      const saved = localStorage.getItem('atlas_labels_corridor_filter');
      return saved === 'uae_gcc' || saved === 'eu_intl' ? saved : 'all';
    } catch {
      return 'all';
    }
  });
  const handleCorridorFilterChange = useCallback((nextCorridor) => {
    const normalized = nextCorridor === 'uae_gcc' || nextCorridor === 'eu_intl' ? nextCorridor : 'all';
    setWorklistCorridorFilter(normalized);
    setWorklistPage(1);
    try {
      localStorage.setItem('atlas_labels_corridor_filter', normalized);
    } catch {
      /* storage unavailable */
    }
  }, []);
  const [isRailExpanded, setIsRailExpanded] = useState(true);

  const {
    patientQueue,
    setPatientQueue,
    activeQueueIndex,
    setActiveQueueIndex,
    currentRx,
    labels,
    setLabels,
    activeCode,
    labelIndex,
    setLabelIndex,
    isLoadingRx,
    isApprovingRx,
    isBatchApproving,
    labeledMap,
    updateUrlWithQueue,
    handleSelectOrAddPatient,
    handleAddMultipleToQueue,
    handleSwitchActivePatient,
    handleRemoveFromQueue,
    handleUpdatePatientConfig,
    handleBatchUpdateLotBud,
    handleToggleLabeled,
    handleApprovePrescription,
    handleBatchApprove
  } = useLabelsQueue({
    initialRx,
    initialLabels,
    initialCode,
    initialQueue,
    initialLabelIndex,
    lang,
    isEs,
    user,
    userProfile,
    setSearchOpen,
    setRecentPrescriptions
  });

  const setCurrentRx = useCallback((updater) => {
    setPatientQueue((prev) =>
      prev.map((item, idx) =>
        idx === activeQueueIndex
          ? { ...item, rx: typeof updater === 'function' ? updater(item.rx) : updater }
          : item
      )
    );
  }, [activeQueueIndex, setPatientQueue]);

  const {
    isGeneratingBatchPdf,
    batchPdfProgress,
    handleDownloadA4BatchPdf,
    handleDownloadZplBatch,
    handleDownloadPackingListPdf
  } = useBatchExport({
    patientQueue,
    startOffset: prefs.startOffset || 0,
    isEs,
    user,
    userProfile,
    zplDpi: prefs.zplDpi || 203,
    setPrintCountsMap,
    setPrintDetailsMap,
    setLabelsKpis
  });

  const setStartOffset = (val) => updatePref('startOffset', Number(val) || 0);

  const patientName = currentRx?.patient?.name || currentRx?.patientName || 'Patient';
  const rxCode = currentRx?.fileNumber || currentRx?.code || activeCode;
  const cleanRxCode = String(rxCode || '').replace(/^#/, '').trim();
  const docName = currentRx?.doctorName || currentRx?.physician || currentRx?.doctor?.name || currentRx?.treatingDoctor?.name || 'Dr. Marina Cordeiro Fernandes';
  const doctorSlug = getDoctorSlug(currentRx, docName);

  const isPartLabeled = (code, partIdx) => {
    const clean = String(code || '').trim().toUpperCase();
    return Boolean(labeledMap[`${clean}-${partIdx}`]);
  };

  const isPatientFullyLabeled = (pItem) => {
    const code = String(pItem?.rx?.fileNumber || pItem?.rx?.code || pItem?.code || '').trim().toUpperCase();
    const total = Array.isArray(pItem?.labels) && pItem.labels.length > 0 ? pItem.labels.length : 1;
    for (let i = 0; i < total; i++) {
      if (!labeledMap[`${code}-${i}`]) return false;
    }
    return true;
  };

  const totalBatchLabelsCount = useMemo(() => {
    return patientQueue.reduce((acc, pItem) => {
      const count = (pItem.selectedPartIndex != null && pItem.selectedPartIndex !== 'all')
        ? 1
        : (Array.isArray(pItem.labels) && pItem.labels.length > 0 ? pItem.labels.length : 1);
      return acc + count;
    }, 0);
  }, [patientQueue]);

  const totalLabeledCount = useMemo(() => {
    return patientQueue.reduce((acc, pItem) => {
      const code = String(pItem.rx?.fileNumber || pItem.rx?.code || pItem.code || '').trim().toUpperCase();
      const total = Array.isArray(pItem.labels) && pItem.labels.length > 0 ? pItem.labels.length : 1;
      const indices = (pItem.selectedPartIndex != null && pItem.selectedPartIndex !== 'all')
        ? [Number(pItem.selectedPartIndex)]
        : Array.from({ length: total }, (_, i) => i);
      return acc + indices.filter((i) => labeledMap[`${code}-${i}`]).length;
    }, 0);
  }, [patientQueue, labeledMap]);

  // Auto-open Refill Modal when accessed via ?refill=true
  useEffect(() => {
    if (searchParams?.get('refill') === 'true' && currentRx) {
      setShowRefillModal(true);
    }
  }, [searchParams, currentRx]);

  // Track studio usage on mount
  useEffect(() => {
    if (user?.uid) {
      try {
        const userRef = doc(db, 'users', user.uid);
        updateDoc(userRef, {
          'usageStats.labelStudioVisits': increment(1),
          'usageStats.lastLabelStudioAt': new Date().toISOString(),
          lastActiveAt: new Date().toISOString()
        }).catch(() => {});
      } catch { /* ignore */ }
      trackToolUsage('pharmapolis_labels_studio', {
        userId: user.uid,
        email: user.email,
        timestamp: new Date().toISOString()
      });
    }
  }, [user]);

  // Close search dropdown on outside click
  useEffect(() => {
    const onOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [setSearchOpen]);

  // Global Keyboard Shortcuts (⌘K, ←/→ or [/], Alt+↑/↓, ⌘P, E, Space, ?)
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = (e.target?.tagName || '').toLowerCase();
      const isInputFocused = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
        searchInputRef.current?.focus();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p' && patientQueue.length > 0) {
        e.preventDefault();
        handleDownloadA4BatchPdf();
        return;
      }

      if (isInputFocused) return;

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcutsModal((v) => !v);
        return;
      }

      if (patientQueue.length === 0) return;

      if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        setIsEditing((prev) => {
          const next = !prev;
          updatePref('preferredEditMode', next);
          return next;
        });
      } else if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        handleToggleLabeled(cleanRxCode || activeCode, labelIndex);
      } else if (e.key === 'ArrowRight' || e.key === ']') {
        if (labels.length > 1) {
          e.preventDefault();
          const nextIdx = (labelIndex + 1) % labels.length;
          setLabelIndex(nextIdx);
          updateUrlWithQueue(patientQueue, activeQueueIndex, nextIdx);
        }
      } else if (e.key === 'ArrowLeft' || e.key === '[') {
        if (labels.length > 1) {
          e.preventDefault();
          const prevIdx = (labelIndex - 1 + labels.length) % labels.length;
          setLabelIndex(prevIdx);
          updateUrlWithQueue(patientQueue, activeQueueIndex, prevIdx);
        }
      } else if (e.altKey && e.key === 'ArrowDown') {
        if (patientQueue.length > 1) {
          e.preventDefault();
          handleSwitchActivePatient((activeQueueIndex + 1) % patientQueue.length);
        }
      } else if (e.altKey && e.key === 'ArrowUp') {
        if (patientQueue.length > 1) {
          e.preventDefault();
          handleSwitchActivePatient((activeQueueIndex - 1 + patientQueue.length) % patientQueue.length);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    patientQueue,
    activeQueueIndex,
    labels.length,
    labelIndex,
    cleanRxCode,
    activeCode,
    handleDownloadA4BatchPdf,
    handleToggleLabeled,
    handleSwitchActivePatient,
    setLabelIndex,
    setSearchOpen,
    updatePref,
    updateUrlWithQueue
  ]);

  // Search keyboard + barcode/QR scanner Enter auto-add
  const handleKeyDownSearch = (e) => {
    const items = searchQuery.trim()
      ? searchResults
      : (recentPrescriptions.length > 0 ? recentPrescriptions : FEATURED_PATIENTS);

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSearchOpen(true);
      setHighlightedIndex(prev => (prev < items.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSearchOpen(true);
      setHighlightedIndex(prev => (prev > 0 ? prev - 1 : items.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && items[highlightedIndex]) {
        handleSelectOrAddPatient(items[highlightedIndex].code, true);
        setSearchOpen(false);
        setHighlightedIndex(-1);
      } else if (searchQuery.trim()) {
        // Barcode/QR scanner or direct code entry: pick exact match, single result, or direct code
        const q = searchQuery.trim().toUpperCase();
        const exact = searchResults.find(
          (r) => String(r.code).toUpperCase() === q || String(r.fileNumber || '').toUpperCase() === q
        );
        const targetCode = exact?.code || (searchResults.length === 1 ? searchResults[0].code : searchQuery.trim());
        handleSelectOrAddPatient(targetCode, true);
        setSearchOpen(false);
        setHighlightedIndex(-1);
      }
    } else if (e.key === 'Escape') {
      setSearchOpen(false);
      setHighlightedIndex(-1);
    }
  };

  const getShareUrl = () => {
    if (typeof window === 'undefined') return '';
    return `${window.location.origin}/labels?rx=${encodeURIComponent(activeCode)}&phase=${labelIndex + 1}&edit=${isEditing}&lang=${lang}`;
  };

  const handleShareType = async (type = 'active') => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin;

    if (type === 'whatsapp_patient' || type === 'whatsapp_partner') {
      const currentLabel = labels[labelIndex] || {};
      const lotVal = currentLabel?.lotNumber || currentLabel?.batchCode || currentRx?.lotNumber || currentRx?.lote || '';
      const budVal = currentLabel?.bud || currentLabel?.expiryDate || currentRx?.expDate || currentRx?.bud || '';
      const lotQs = lotVal ? `&lot=${encodeURIComponent(lotVal)}` : '';
      const budQs = budVal ? `&bud=${encodeURIComponent(budVal)}` : '';
      const patientUrl = `${origin}/rx/${encodeURIComponent(activeCode)}?view=patient&src=whatsapp&lang=${lang}${lotQs}${budQs}`;
      const msg =
        type === 'whatsapp_partner'
          ? (isEs
              ? `Hola, compartimos el enlace privado de seguimiento y refill para el paciente ${patientName || ''} (#${rxCode}) para su revisión/reenvío: ${patientUrl}`
              : `Hi, here is the private treatment guide & refill link for patient ${patientName || ''} (#${rxCode}) for your review/forwarding: ${patientUrl}`)
          : (isEs
              ? `Hola ${patientName || ''}, gracias por confiar en Atlas Health. Aquí tienes tu guía privada de tratamiento (#${rxCode}) donde podrás ver cómo usarlo, registrar tus tomas y pedir tu refill en 1 clic: ${patientUrl}`
              : `Hi ${patientName || ''}, thank you for trusting Atlas Health. Here is your private treatment guide (#${rxCode}) to view instructions, log doses, and request a 1-click refill: ${patientUrl}`);
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
      return;
    }

    let url;
    if (type === 'patient') {
      const currentLabel = labels[labelIndex] || {};
      const lotVal = currentLabel?.lotNumber || currentLabel?.batchCode || currentRx?.lotNumber || currentRx?.lote || '';
      const budVal = currentLabel?.bud || currentLabel?.expiryDate || currentRx?.expDate || currentRx?.bud || '';
      const lotQs = lotVal ? `&lot=${encodeURIComponent(lotVal)}` : '';
      const budQs = budVal ? `&bud=${encodeURIComponent(budVal)}` : '';
      url = `${origin}/rx/${encodeURIComponent(activeCode)}?view=patient&src=shared_link&lang=${lang}${lotQs}${budQs}`;
    } else if (type === 'clean') {
      url = `${origin}/labels`;
    } else if (type === 'batch') {
      if (!patientQueue.length) return;
      const allCodes = patientQueue.map(p => p.code).filter(Boolean).join(',');
      url = `${origin}/labels?rx=${encodeURIComponent(allCodes)}&lang=${lang}`;
    } else {
      url = getShareUrl();
    }

    if (navigator?.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        setCopiedShareType(type);
        setCopiedShareLink(true);
        toast.success(isEs ? 'Enlace copiado al portapapeles' : 'Link copied to clipboard');
        setTimeout(() => {
          setCopiedShareType(null);
          setCopiedShareLink(false);
        }, 2500);
      } catch { /* ignore */ }
    }
  };

  const handleCopyCode = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(rxCode);
      setCopyCodeSuccess(true);
      setTimeout(() => setCopyCodeSuccess(false), 2000);
    }
  };

  // Worklist items: always prefer real searchResults / Firestore database, fallback to FEATURED_PATIENTS only when idle & empty
  const worklistSource = useMemo(() => {
    if (searchQuery && searchQuery.trim().length >= 2) {
      return Array.isArray(searchResults) ? searchResults : [];
    }
    if (Array.isArray(searchResults) && searchResults.length > 0) {
      return searchResults;
    }
    return FEATURED_PATIENTS;
  }, [searchResults, searchQuery]);

  const matchesDateRange = useMemo(() => {
    const maxAgeMs = worklistDateRange === '7d' ? 7 * 86400000 : worklistDateRange === '30d' ? 30 * 86400000 : null;
    return (item) => {
      // If user is actively searching a term/patient/code, do NOT filter out historical database matches
      if (searchQuery && searchQuery.trim().length >= 2) return true;
      if (!maxAgeMs) return true;
      if (typeof item.importedAtMs === 'number' && item.importedAtMs > 0) {
        return (mountTimestamp - item.importedAtMs) <= maxAgeMs;
      }
      const raw = item.importedAt || item.createdAt || item.uploadedAt || item.date;
      if (!raw) return true;
      const ts = typeof raw === 'number' ? raw : raw?.seconds ? raw.seconds * 1000 : Date.parse(raw);
      if (Number.isNaN(ts)) return true;
      return (mountTimestamp - ts) <= maxAgeMs;
    };
  }, [worklistDateRange, mountTimestamp, searchQuery]);

  const filterWorklistItem = (item, tabOverride = null) => {
    const activeTab = tabOverride || worklistTab;
    // When user is actively searching on the default 'unprinted' tab, show ALL matching results
    // regardless of print status so printed/historical prescriptions never appear as "0 found".
    if (!tabOverride && searchQuery && searchQuery.trim().length >= 2 && activeTab === 'unprinted') {
      return true;
    }

    const pCode = sanitizeRecentCode(item.code).toUpperCase();
    const count = printCountsMap[pCode] ?? printCountsMap[String(item.code).toUpperCase()] ?? item.a4PrintCount ?? 0;
    const isPendingApproval = (item.status && item.status !== 'approved' && !item.isSigned);
    const isRefill = Number(item.refillCycle || 1) > 1 || /-R\d+$/i.test(String(item.code || '')) || Boolean(item.refillOf || item.refillAlertDate);
    const isDeliveredPendingGuide =
      String(item.shippingStatus || item.fulfillmentStatus || item.status || '').toLowerCase() === 'delivered' &&
      !item.patientGuideSharedAt;
    if (activeTab === 'unprinted') return count === 0;
    if (activeTab === 'pending_approval') return isPendingApproval;
    if (activeTab === 'refills') return isRefill;
    if (activeTab === 'printed') return count === 1;
    if (activeTab === 'reprint') return count > 1;
    if (activeTab === 'delivered_pending_guide') return isDeliveredPendingGuide;
    return true;
  };

  const baseWorklistItems = useMemo(() => {
    return worklistSource.filter(matchesDateRange);
  }, [worklistSource, matchesDateRange]);

  const worklistTabCounts = useMemo(() => {
    const counts = { unprinted: 0, pending_approval: 0, refills: 0, printed: 0, reprint: 0, delivered_pending_guide: 0, all: baseWorklistItems.length };
    for (const item of baseWorklistItems) {
      const pCode = sanitizeRecentCode(item.code).toUpperCase();
      const count = printCountsMap[pCode] ?? printCountsMap[String(item.code).toUpperCase()] ?? item.a4PrintCount ?? 0;
      const isPendingApproval = (item.status && item.status !== 'approved' && !item.isSigned);
      const isRefill = Number(item.refillCycle || 1) > 1 || /-R\d+$/i.test(String(item.code || '')) || Boolean(item.refillOf || item.refillAlertDate);
      const isDeliveredPendingGuide =
        String(item.shippingStatus || item.fulfillmentStatus || item.status || '').toLowerCase() === 'delivered' &&
        !item.patientGuideSharedAt;
      if (count === 0) counts.unprinted++;
      if (isPendingApproval) counts.pending_approval++;
      if (isRefill) counts.refills++;
      if (count === 1) counts.printed++;
      if (count > 1) counts.reprint++;
      if (isDeliveredPendingGuide) counts.delivered_pending_guide++;
    }
    return counts;
  }, [baseWorklistItems, printCountsMap]);

  const getImportTimestampMs = useCallback((item) => {
    if (typeof item?.importedAtMs === 'number' && item.importedAtMs > 0) return item.importedAtMs;
    const raw = item?.importedAt || item?.createdAt || item?.uploadedAt || item?.date;
    if (!raw) return 0;
    if (typeof raw === 'number') return raw;
    if (typeof raw?.toDate === 'function') return raw.toDate().getTime();
    if (typeof raw?._seconds === 'number') return raw._seconds * 1000;
    if (typeof raw?.seconds === 'number') return raw.seconds * 1000;
    const parsed = Date.parse(String(raw));
    return Number.isNaN(parsed) ? 0 : parsed;
  }, []);

  const worklistCountryCounts = useMemo(() => {
    const counts = {};
    for (const item of baseWorklistItems) {
      const c = item?.doctorCountry || item?.clinicCountry || item?.country || 'UAE';
      counts[c] = (counts[c] || 0) + 1;
    }
    return counts;
  }, [baseWorklistItems]);

  const worklistCorridorCounts = useMemo(() => {
    const counts = { all: baseWorklistItems.length, uae_gcc: 0, eu_intl: 0 };
    for (const item of baseWorklistItems) {
      const corridor = classifyPrescriptionCorridor(item);
      counts[corridor] = (counts[corridor] || 0) + 1;
    }
    return counts;
  }, [baseWorklistItems]);

  const filteredWorklistItems = useMemo(() => {
    const matched = baseWorklistItems
      .filter((item) => filterWorklistItem(item))
      .filter((item) => worklistTestFilter === 'all' || getWorklistTestKind(item) === worklistTestFilter)
      .filter((item) => worklistCorridorFilter === 'all' || classifyPrescriptionCorridor(item) === worklistCorridorFilter)
      .filter((item) => worklistCountryFilter === 'all' || (item?.doctorCountry || item?.clinicCountry || item?.country || 'UAE') === worklistCountryFilter)
      .sort((a, b) => getImportTimestampMs(b) - getImportTimestampMs(a));
    // Phase 4: Group by patient before pagination so each page shows N unique patients
    const seen = new Set();
    const grouped = [];
    for (const item of matched) {
      const key = (item.name || item.patientName || '').trim().toLowerCase() || item.id || item.code;
      if (seen.has(key)) continue;
      seen.add(key);
      grouped.push(item);
    }
    return grouped;
  }, [baseWorklistItems, worklistTab, printCountsMap, getImportTimestampMs, worklistTestFilter, worklistCorridorFilter, worklistCountryFilter, searchQuery]);

  const handleBulkMarkPrinted = useCallback(async (codes = []) => {
    const targetList = Array.isArray(codes) ? codes.filter(Boolean) : [];
    if (targetList.length === 0) return;
    const normalizedTargets = new Set(targetList.map((c) => sanitizeRecentCode(c).toUpperCase()));
    const matchedDocs = baseWorklistItems.filter((item) =>
      normalizedTargets.has(sanitizeRecentCode(item.code).toUpperCase())
    );
    const stampedAt = new Date().toISOString();
    const printedBy = user?.email || userProfile?.displayName || 'Label Studio';

    setPrintCountsMap((prev) => {
      const next = { ...prev };
      targetList.forEach((rawCode) => {
        const clean = sanitizeRecentCode(rawCode).toUpperCase();
        const rawUpper = String(rawCode).toUpperCase();
        next[clean] = (next[clean] ?? 0) + 1;
        next[rawUpper] = (next[rawUpper] ?? 0) + 1;
      });
      return next;
    });
    setPrintDetailsMap((prev) => {
      const next = { ...prev };
      targetList.forEach((rawCode) => {
        const clean = sanitizeRecentCode(rawCode).toUpperCase();
        next[clean] = { lastPrintedAt: stampedAt, lastPrintedBy: printedBy };
      });
      return next;
    });
    setLabelsKpis((prev) => ({
      ...prev,
      totalPrintedA4Count: Number(prev?.totalPrintedA4Count || 0) + targetList.length,
    }));

    if (db && matchedDocs.length > 0) {
      await Promise.allSettled(
        matchedDocs
          .filter((item) => item?.id)
          .map((item) =>
            updateDoc(doc(db, 'prescriptions', item.id), {
              a4PrintCount: increment(1),
              lastPrintedAt: stampedAt,
              lastPrintedBy: printedBy,
            })
          )
      );
    }
    toast.success(
      isEs
        ? `${targetList.length} receta(s) marcada(s) como impresa(s) ✓`
        : `Marked ${targetList.length} prescription(s) as printed ✓`
    );
    refreshWorklist?.();
  }, [baseWorklistItems, user?.email, userProfile?.displayName, setPrintCountsMap, setPrintDetailsMap, setLabelsKpis, isEs, refreshWorklist]);

  const totalWorklistPages = Math.max(1, Math.ceil(filteredWorklistItems.length / worklistPageSize));
  const safeWorklistPage = Math.min(worklistPage, totalWorklistPages);
  const paginatedWorklistItems = useMemo(() => {
    const startIdx = (safeWorklistPage - 1) * worklistPageSize;
    return filteredWorklistItems.slice(startIdx, startIdx + worklistPageSize);
  }, [filteredWorklistItems, safeWorklistPage, worklistPageSize]);

  const unprintedCodes = useMemo(() => {
    return baseWorklistItems
      .filter((item) => {
        const pCode = sanitizeRecentCode(item.code).toUpperCase();
        const count = printCountsMap[pCode] ?? printCountsMap[String(item.code).toUpperCase()] ?? item.a4PrintCount ?? 0;
        return count === 0;
      })
      .map((item) => item.code)
      .slice(0, 12);
  }, [baseWorklistItems, printCountsMap]);

  const globalUnprintedCount = useMemo(() => {
    let n = 0;
    for (const item of worklistSource) {
      const pCode = sanitizeRecentCode(item.code).toUpperCase();
      const count = printCountsMap[pCode] ?? printCountsMap[String(item.code).toUpperCase()] ?? item.a4PrintCount ?? 0;
      if (count === 0) n++;
    }
    return n;
  }, [worklistSource, printCountsMap]);

  const worklistTestCounts = useMemo(() => {
    const counts = { all: baseWorklistItems.length, trichotest: 0, telotest: 0, acnetest: 0, nutrigen: 0, compounding: 0 };
    for (const item of baseWorklistItems) {
      const k = getWorklistTestKind(item);
      if (k && Object.prototype.hasOwnProperty.call(counts, k)) {
        counts[k] += 1;
      }
    }
    return counts;
  }, [baseWorklistItems]);

  const filteredWorklistKpis = useMemo(() => {
    const scopeItems = baseWorklistItems
      .filter((item) => worklistTestFilter === 'all' || getWorklistTestKind(item) === worklistTestFilter)
      .filter((item) => worklistCorridorFilter === 'all' || classifyPrescriptionCorridor(item) === worklistCorridorFilter)
      .filter((item) => worklistCountryFilter === 'all' || (item?.doctorCountry || item?.clinicCountry || item?.country || 'UAE') === worklistCountryFilter);
    let pending = 0;
    let printedA4 = 0;
    let ingested7d = 0;
    const sevenDaysMs = 7 * 86400000;
    for (const item of scopeItems) {
      const pCode = sanitizeRecentCode(item.code).toUpperCase();
      const count = printCountsMap[pCode] ?? printCountsMap[String(item.code).toUpperCase()] ?? item.a4PrintCount ?? 0;
      if (count === 0) pending += 1;
      if (count >= 1) printedA4 += count;
      const ts = getImportTimestampMs(item);
      if (ts > 0 && (mountTimestamp - ts) <= sevenDaysMs) ingested7d += 1;
    }
    return {
      totalDossiers: scopeItems.length,
      pendingPrintCount: pending,
      printedA4Count: printedA4,
      uploadedThisWeek: ingested7d,
    };
  }, [baseWorklistItems, worklistTestFilter, worklistCorridorFilter, worklistCountryFilter, printCountsMap, getImportTimestampMs, mountTimestamp]);

  const handleResetWorklistFilters = useCallback(() => {
    setWorklistTab('all');
    setWorklistDateRange('30d');
    handleCorridorFilterChange('all');
    setWorklistCountryFilter('all');
    setWorklistTestFilter('all');
    setSearchQuery('');
    setWorklistPage(1);
  }, [setWorklistTab, setWorklistDateRange, handleCorridorFilterChange, setWorklistCountryFilter, setSearchQuery, setWorklistPage]);

  const renderPrintStatusBadge = (code, fallbackCount = 0) => {
    const pCode = sanitizeRecentCode(code).toUpperCase();
    const printCount = printCountsMap[pCode] ?? printCountsMap[String(code).toUpperCase()] ?? fallbackCount ?? 0;
    const detail = printDetailsMap[pCode] || printDetailsMap[String(code).toUpperCase()];
    const auditTip = detail?.lastPrintedAt
      ? `${isEs ? 'Última imp.' : 'Last printed'}: ${formatResultDate(detail.lastPrintedAt) || detail.lastPrintedAt}${detail.lastPrintedBy ? ` · ${detail.lastPrintedBy}` : ''}`
      : '';

    if (printCount === 0) {
      return (
        <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#64748b', background: '#f1f5f9', border: '1px solid #e2e8f0', padding: '1px 6px', borderRadius: '4px' }}>
          ○ {isEs ? 'Pendiente' : 'Unprinted'}
        </span>
      );
    }
    if (printCount === 1) {
      return (
        <span
          title={auditTip || (isEs ? 'Etiqueta original emitida (1 vez)' : 'Original label issued (1 time)')}
          style={{ fontSize: '0.68rem', fontWeight: 700, color: '#137333', background: '#e6f4ea', border: '1px solid #ceead6', padding: '1px 6px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
        >
          🖨️ {isEs ? 'Impresa (1×)' : 'Printed (1×)'}
        </span>
      );
    }
    return (
      <span
        title={auditTip || (isEs ? `Reimpresión #${printCount}` : `Reprint #${printCount}`)}
        style={{ fontSize: '0.68rem', fontWeight: 800, color: '#9a3412', background: '#fff7ed', border: '1px solid #fed7aa', padding: '1px 7px', borderRadius: '4px', display: 'inline-flex', alignItems: 'center', gap: '3px' }}
      >
        🔁 {isEs ? `Reimpresión #${printCount}` : `Reprint #${printCount}`}
      </span>
    );
  };

  const {
    removingPartIndex,
    handleRemoveLabelPart,
    handleRestoreRemovedPart,
  } = useLabelsPrescriptionActions({
    currentRx,
    cleanRxCode,
    activeCode,
    labels,
    activeQueueIndex,
    patientQueue,
    isEs,
    setLabels,
    setCurrentRx,
    setPatientQueue,
    setLabelIndex,
    updateUrlWithQueue,
    onPartsChanged: (targetId, mutation) => {
      updateWorklistItem?.(targetId, mutation);
      refreshWorklist?.();
    },
  });

  const hasPendingApprovalsInQueue = patientQueue.some(
    p => (p.rx?.status || p.rx?.state) !== 'approved' && !p.rx?.isSigned
  );
  const showBatchBar = patientQueue.length >= 2;

  useRegisterAtlasContext(
    {
      contextAnchor: {
        type: 'labels_studio',
        name: activeCode ? `Label Studio · #${activeCode}` : 'Prescriptions & Dispensing Worklist',
        activeCode: activeCode || null,
        patientName: patientName || null,
        queueCount: patientQueue.length,
      },
      bottomBar: !embedded
        ? {
            summaryTitle: activeCode ? `#${activeCode} · ${patientName || 'Prescription'}` : (isEs ? 'Estudio de Etiquetas y Recetas' : 'Prescriptions & Label Studio'),
            summarySubtitle: patientQueue.length > 0
              ? `${patientQueue.length} ${isEs ? 'paciente(s) en cola' : 'patient(s) in queue'} · ${totalBatchLabelsCount} ${isEs ? 'etiquetas' : 'labels'}`
              : (isEs ? 'Worklist GMP · Impresión Zebra & A4' : 'GMP Worklist · Zebra & A4 Print'),
            badge: 'EU GMP Label Studio',
            atlasAiLabel: 'Ask Atlas AI',
            primaryAction:
              patientQueue.length > 0
                ? {
                    label: isEs ? `Imprimir Lote A4 (${totalBatchLabelsCount})` : `Print Batch A4 (${totalBatchLabelsCount})`,
                    onClick: handleDownloadA4BatchPdf,
                  }
                : undefined,
          }
        : undefined,
    },
    [activeCode, patientName, patientQueue.length, totalBatchLabelsCount, embedded, isEs, handleDownloadA4BatchPdf]
  );

  const returnToWorklistIfOpen = useCallback(() => {
    if (patientQueue.length > 0) {
      setPatientQueue([]);
      setActiveQueueIndex(0);
      setLabelIndex(0);
      setLabels([]);
      setCurrentRx(null);
      updateUrlWithQueue([], 0, 0);
    }
  }, [patientQueue.length, setPatientQueue, setActiveQueueIndex, setLabelIndex, setLabels, setCurrentRx, updateUrlWithQueue]);

  const handleSelectCorridorFilter = useCallback((corId) => {
    handleCorridorFilterChange(corId);
    returnToWorklistIfOpen();
  }, [handleCorridorFilterChange, returnToWorklistIfOpen]);

  const handleSelectTestFilter = useCallback((testId) => {
    setWorklistTestFilter(testId);
    setWorklistPage(1);
    returnToWorklistIfOpen();
  }, [setWorklistPage, returnToWorklistIfOpen]);

  const workspaceContextValue = {
    lang,
    isEs,
    patientQueue,
    activeQueueIndex,
    currentRx,
    labels,
    labelIndex,
    activeCode,
    cleanRxCode,
    patientName,
    docName,
    isEditing,
    setIsEditing,
    selectPatient: handleSelectOrAddPatient,
    backToWorklist: () => {
      setPatientQueue([]);
      setActiveQueueIndex(0);
      setLabelIndex(0);
      setLabels([]);
      setCurrentRx(null);
      updateUrlWithQueue([], 0, 0);
    },
  };

  const setActiveClinicalResource = useActiveClinicalStore((s) => s.setActiveClinicalResource);
  const syncedRxCode = cleanRxCode || activeCode;

  useEffect(() => {
    if (syncedRxCode) {
      setActiveClinicalResource({
        activeRxCode: syncedRxCode,
        patientName: patientName || '',
        doctorName: docName || '',
        formulaTitle: labels?.[labelIndex]?.productTitle || labels?.[labelIndex]?.productName || ''
      });
    }
  }, [syncedRxCode, patientName, docName, labels, labelIndex, setActiveClinicalResource]);

  return (
    <LabelsWorkspaceProvider value={workspaceContextValue}>
    <div
      className="public-label-studio-root"
      style={embedded ? {
        minHeight: 'calc(100vh - 68px)',
        borderRadius: '12px',
        border: '1px solid #e2e8f0',
        overflow: 'hidden',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.04)'
      } : undefined}
    >
      {!embedded && !isStudioFocus && (
        <PublicUnifiedHeader
          track="protocols"
          lang={lang}
          onLangChange={(nextLang) => setLang(nextLang)}
          hideCurrencySelector={true}
          mobileTitle={activeCode ? `#${activeCode}` : (isEs ? 'Etiquetas y Recetas' : 'Prescriptions & Labels')}
          mobileSubtitle={isEs ? 'Estudio EU GMP' : 'EU GMP Studio'}
          breadcrumb={[
            { label: isEs ? 'Inicio' : 'Home', href: '/' },
            { label: isEs ? 'Prescripciones y Etiquetas' : 'Prescriptions & Labels', href: '/labels' },
            ...(activeCode
              ? [{ label: `#${activeCode}`, href: `/rx/${encodeURIComponent(cleanRxCode || activeCode)}` }]
              : []),
          ]}
        />
      )}
      {!isStudioFocus && <PharmacyOpsWorkspaceBar lang={lang} />}
      {(patientQueue.length > 0 || embedded) && (
      <LabelsHeader
        hideTopChrome={!embedded}
        searchBoxRef={searchBoxRef}
        searchInputRef={searchInputRef}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        searchOpen={searchOpen}
        setSearchOpen={setSearchOpen}
        isEs={isEs}
        lang={lang}
        setLang={setLang}
        isGeneratingBatchPdf={isGeneratingBatchPdf}
        batchPdfProgress={batchPdfProgress}
        patientQueue={patientQueue}
        onDownloadA4BatchPdf={handleDownloadA4BatchPdf}
        onOpenWelcomeCards={() => setShowWelcomeCardsModal(true)}
        startOffset={prefs.startOffset || 0}
        setStartOffset={setStartOffset}
        onOpenImport={() => setShowImport(true)}
        onShare={() => handleShareType('active')}
        onShareType={handleShareType}
        copiedShareLink={copiedShareLink}
        copiedShareType={copiedShareType}
        activeCode={activeCode}
        patientName={patientName}
        onKeyDownSearch={handleKeyDownSearch}
        embedded={embedded}
        onBackToWorklist={() => {
          setPatientQueue([]);
          setActiveQueueIndex(0);
          setLabelIndex(0);
          setLabels([]);
          setCurrentRx(null);
          updateUrlWithQueue([], 0, 0);
        }}
      >
        <LabelsSearchDropdown
          searchQuery={searchQuery}
          isSearching={isSearching}
          searchResults={searchResults}
          recentPrescriptions={recentPrescriptions}
          featuredPatients={FEATURED_PATIENTS}
          patientQueue={patientQueue}
          onSelectPatient={handleSelectOrAddPatient}
          onClearRecent={handleClearRecent}
          onOpenImport={() => setShowImport(true)}
          formatResultDate={formatResultDate}
          isEs={isEs}
          highlightedIndex={highlightedIndex}
        />
      </LabelsHeader>
      )}

      {/* Show Batch Bar when multi-patient batch is active or approvals are pending */}
      {showBatchBar && (
        <LabelsBatchBar
          patientQueue={patientQueue}
          activeQueueIndex={activeQueueIndex}
          activeLabelIndex={labelIndex}
          totalBatchLabelsCount={totalBatchLabelsCount}
          onSwitchActivePatient={handleSwitchActivePatient}
          onRemoveFromQueue={handleRemoveFromQueue}
          onUpdatePatientQueueItem={handleUpdatePatientConfig}
          onBatchApprove={handleBatchApprove}
          isBatchApproving={isBatchApproving}
          totalLabeledCount={totalLabeledCount}
          isPatientFullyLabeled={isPatientFullyLabeled}
          onBatchUpdateLotBud={handleBatchUpdateLotBud}
          isEs={isEs}
        />
      )}

      {patientQueue.length > 0 && (
        <LabelsMetaStrip
          isEs={isEs}
          patientName={patientName}
          cleanRxCode={cleanRxCode}
          rxCode={rxCode}
          copyCodeSuccess={copyCodeSuccess}
          onCopyCode={handleCopyCode}
          doctorSlug={doctorSlug}
          docName={docName}
          labels={labels}
          labelIndex={labelIndex}
          rxStatus={currentRx?.status || currentRx?.state || 'approved'}
          isApproving={isApprovingRx}
          onApprovePrescription={handleApprovePrescription}
          isCurrentLabeled={isPartLabeled(cleanRxCode || activeCode, labelIndex)}
          onToggleLabeled={() => handleToggleLabeled(cleanRxCode || activeCode, labelIndex)}
          onSelectLabelPart={(idx) => {
            setLabelIndex(idx);
            updateUrlWithQueue(patientQueue, activeQueueIndex, idx);
          }}
          onQuickSearchPatient={() => {
            setSearchQuery(patientName);
            setSearchOpen(true);
            searchInputRef.current?.focus();
          }}
          onOpenRefillModal={(partIdx) => {
            setRefillPresetPartIndex(typeof partIdx === 'number' ? partIdx : labelIndex);
            setShowRefillModal(true);
          }}
          onRemoveLabelPart={handleRemoveLabelPart}
          removingPartIndex={removingPartIndex}
          removedParts={currentRx?.removedParts || []}
          onRestoreRemovedPart={handleRestoreRemovedPart}
          refillCycle={currentRx?.refillCycle || 1}
          refillAlertDate={currentRx?.refillAlertDate || currentRx?.nextRefillDate || ''}
          refillAlertStatus={currentRx?.refillAlertStatus || 'scheduled'}
          onSwitchPrescriptionCode={(code) => handleSelectOrAddPatient(code, true)}
          canApproveRx={canApproveRx}
          canEditRxParts={canEditRxParts}
          isPartLabeledFn={(idx) => isPartLabeled(cleanRxCode || activeCode, idx)}
          hidePrescriptionMeta={true}
        />
      )}

      <main
        className={!embedded && !isStudioFocus ? 'atlas-page-shell' : undefined}
        style={{ flex: 1, display: 'flex', flexDirection: 'column', paddingBottom: !embedded ? '5.5rem' : '48px' }}
      >
        {(() => {
          const studioBody = (
            <>
        {patientQueue.length === 0 ? (
          <LabelsHomeView
            isEs={isEs}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            isSearching={isSearching}
            searchResults={searchResults}
            labelsKpis={labelsKpis}
            unprintedCodes={unprintedCodes}
            handleAddMultipleToQueue={handleAddMultipleToQueue}
            worklistTab={worklistTab}
            setWorklistTab={setWorklistTab}
            worklistTabCounts={worklistTabCounts}
            worklistDateRange={worklistDateRange}
            setWorklistDateRange={setWorklistDateRange}
            worklistCountryFilter={worklistCountryFilter}
            setWorklistCountryFilter={setWorklistCountryFilter}
            worklistCountryCounts={worklistCountryCounts}
            worklistCorridorFilter={worklistCorridorFilter}
            setWorklistCorridorFilter={handleCorridorFilterChange}
            worklistCorridorCounts={worklistCorridorCounts}
            onBulkMarkPrinted={handleBulkMarkPrinted}
            setWorklistPage={setWorklistPage}
            recentPrescriptions={recentPrescriptions}
            filterWorklistItem={filterWorklistItem}
            handleClearRecent={handleClearRecent}
            handleSelectOrAddPatient={handleSelectOrAddPatient}
            formatResultDate={formatResultDate}
            renderPrintStatusBadge={renderPrintStatusBadge}
            paginatedWorklistItems={paginatedWorklistItems}
            filteredWorklistItems={filteredWorklistItems}
            safeWorklistPage={safeWorklistPage}
            worklistPageSize={worklistPageSize}
            setWorklistPageSize={setWorklistPageSize}
            totalWorklistPages={totalWorklistPages}
            onOpenImport={() => setShowImport(true)}
            onOpenManualRx={() => setShowManualRxModal(true)}
            worklistTestFilter={worklistTestFilter}
            setWorklistTestFilter={setWorklistTestFilter}
            allWorklistItems={baseWorklistItems}
            onRefreshWorklist={refreshWorklist}
            hideDesktopTabs={isRailExpanded}
            kpiScope={kpiScope}
            setKpiScope={setKpiScope}
            filteredWorklistKpis={filteredWorklistKpis}
            globalUnprintedCount={globalUnprintedCount}
            worklistSourceCount={worklistSource.length}
            onResetFilters={handleResetWorklistFilters}
          />
        ) : isLoadingRx ? (
          <LabelsWorkspaceSkeleton isEs={isEs} />
        ) : (
          <div id="pls-label-workbench" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: showPreflightBar ? '6px' : '4px' }}>
              <button
                type="button"
                onClick={() => setShowPreflightBar((prev) => !prev)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: showPreflightBar ? '1px solid #1a73e8' : '1px solid #dadce0',
                  background: showPreflightBar ? '#e8f0fe' : '#ffffff',
                  color: showPreflightBar ? '#174ea6' : '#5f6368',
                  fontSize: '0.72rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                <span>{showPreflightBar ? (isEs ? '▲ Ocultar Presets & GMP' : '▲ Hide Presets & GMP') : (isEs ? '⚙ Presets · B&W/Color · GMP' : '⚙ Presets · B&W/Color · GMP')}</span>
              </button>
            </div>
            {showPreflightBar && (
            <LabelsPreflightBar
              isEs={isEs}
              isEditing={isEditing}
              onToggleEditMode={(val) => {
                setIsEditing(val);
                updatePref('preferredEditMode', val);
              }}
              activeLabel={labels[labelIndex] || {}}
              currentRx={currentRx || {}}
              activeQueueItem={patientQueue[activeQueueIndex] || {}}
              colorMode={colorMode}
              onColorModeChange={handleColorModeChange}
              editorTab={editorTab}
              onChangeEditorTab={setEditorTab}
              hidePrintButton={!embedded}
              isStudioFocus={isStudioFocus}
              onToggleFocus={!embedded ? () => setIsStudioFocus((v) => !v) : null}
              onQueueRxQuantity={(qty) => {
                const activeItem = patientQueue[activeQueueIndex];
                if (!activeItem || qty <= 1) return;
                const extraCopies = Array.from({ length: qty - 1 }, (_, i) => ({
                  ...activeItem,
                  code: `${activeItem.code}-C${i + 2}`,
                  rxCode: activeItem.code,
                  selectedPartIndex: activeItem.selectedPartIndex ?? labelIndex,
                }));
                setPatientQueue((prev) => [...prev, ...extraCopies]);
                toast.success(
                  isEs
                    ? `Añadidas ×${qty} etiquetas de ${activeItem.code} a la cola Batch A4`
                    : `Queued ×${qty} labels for ${activeItem.code} in Batch A4`
                );
              }}
              onFocusLotBud={() => {
                if (!isEditing) {
                  setIsEditing(true);
                  updatePref('preferredEditMode', true);
                }
                setTimeout(() => {
                  const batchEl = document.querySelector('input[placeholder*="PHARM-"], input[name="batchNumber"]');
                  if (batchEl) {
                    batchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    batchEl.focus();
                  }
                }, 80);
              }}
              onApplyPreset={(preset) => {
                handleUpdatePatientConfig(activeQueueIndex, {
                  widthMm: preset.widthMm,
                  heightMm: preset.heightMm,
                  variant: preset.variant,
                  selectedPreset: `${preset.widthMm}x${preset.heightMm}`
                });
                toast.success(
                  isEs
                    ? `Formato ${preset.labelEs} (${preset.widthMm}×${preset.heightMm} mm)`
                    : `Applied ${preset.labelEn} (${preset.widthMm}×${preset.heightMm} mm)`
                );
              }}
              onAutoFitOverflow={(scale) => {
                handleUpdatePatientConfig(activeQueueIndex, { fontScale: scale });
                toast.success(isEs ? `Fuente auto-ajustada (${Math.round(scale * 100)}%)` : `Font auto-fitted (${Math.round(scale * 100)}%)`);
              }}
              onDownloadZplBatch={handleDownloadZplBatch}
              onDownloadPackingListPdf={handleDownloadPackingListPdf}
              onDownloadA4BatchPdf={handleDownloadA4BatchPdf}
              onOpenShortcuts={() => setShowShortcutsModal(true)}
              strictGmpGate={Boolean(prefs.strictGmpGate)}
              onToggleStrictGmpGate={(val) => updatePref('strictGmpGate', val)}
            />
            )}

            {currentRx?.clinicalNotes && (
              <details
                style={{
                  marginBottom: '10px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: '8px',
                  padding: '8px 12px',
                }}
              >
                <summary
                  style={{
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    fontWeight: 750,
                    color: '#0f172a',
                    userSelect: 'none',
                  }}
                >
                  📋 {isEs ? 'Notas Clínicas y Suplementos de la Rx' : 'Rx Clinical Notes & Co-Prescribed Plan'}
                </summary>
                <pre
                  style={{
                    margin: '8px 0 0',
                    whiteSpace: 'pre-wrap',
                    fontFamily: 'inherit',
                    fontSize: '0.73rem',
                    color: '#334155',
                    lineHeight: 1.45,
                  }}
                >
                  {currentRx.clinicalNotes}
                </pre>
              </details>
            )}

            <LabelsErrorBoundary isEs={isEs}>
              <PharmacyLabelsModal
                key={activeCode}
                isOpen={true}
                onClose={() => {}}
                labels={labels}
                initialLabelIndex={labelIndex}
                sourceRx={currentRx}
                hideInternalPartsSwitcher={true}
                hideBottomShare={true}
                onLabelIndexChange={(newIdx) => {
                  setLabelIndex(newIdx);
                  updateUrlWithQueue(patientQueue, activeQueueIndex, newIdx);
                }}
                initialWidthMm={patientQueue[activeQueueIndex]?.labels?.[labelIndex]?.widthMm || patientQueue[activeQueueIndex]?.widthMm || 75}
                initialHeightMm={patientQueue[activeQueueIndex]?.labels?.[labelIndex]?.heightMm || patientQueue[activeQueueIndex]?.heightMm || 45}
                initialVariant={patientQueue[activeQueueIndex]?.labels?.[labelIndex]?.variant || patientQueue[activeQueueIndex]?.variant || 'backQr'}
                onConfigChange={(cfg) => {
                  handleUpdatePatientConfig(activeQueueIndex, {
                    widthMm: cfg.widthMm,
                    heightMm: cfg.heightMm,
                    variant: cfg.variant,
                    selectedPreset: cfg.preset
                  });
                }}
                onLabelDataChange={(partIdx, updatedLabel) => {
                  setLabels(prev => {
                    const next = [...prev];
                    next[partIdx] = { ...(next[partIdx] || {}), ...updatedLabel };
                    return next;
                  });
                  setPatientQueue(prev => {
                    const next = [...prev];
                    if (!next[activeQueueIndex]) return prev;
                    const pItem = { ...next[activeQueueIndex] };
                    const pLabels = Array.isArray(pItem.labels) ? [...pItem.labels] : [];
                    pLabels[partIdx] = { ...(pLabels[partIdx] || {}), ...updatedLabel };
                    pItem.labels = pLabels;
                    next[activeQueueIndex] = pItem;
                    return next;
                  });
                }}
                onPrescriptionUpdated={({ updatedFields, item }) => {
                  if (Array.isArray(updatedFields?.pharmacyLabels)) {
                    setLabels(updatedFields.pharmacyLabels);
                    setPatientQueue(prev => {
                      const next = [...prev];
                      if (!next[activeQueueIndex]) return prev;
                      next[activeQueueIndex] = { ...next[activeQueueIndex], labels: updatedFields.pharmacyLabels };
                      return next;
                    });
                  } else if (item) {
                    setLabels(prev => {
                      const next = [...prev];
                      next[labelIndex] = { ...(next[labelIndex] || {}), ...item };
                      return next;
                    });
                  }
                }}
                initialEditMode={isEditing}
                isStandalone={true}
                isEs={isEs}
                colorMode={colorMode}
                onColorModeChange={handleColorModeChange}
                editorTab={editorTab}
                onEditorTabChange={setEditorTab}
              />
            </LabelsErrorBoundary>
          </div>
        )}

        <LabelsOffscreenRenderer patientQueue={patientQueue} colorMode={colorMode} />
            </>
          );

          if (embedded || isStudioFocus) return studioBody;

          const hasActiveFacets =
            worklistCorridorFilter !== 'all' ||
            worklistCountryFilter !== 'all' ||
            worklistDateRange !== '30d' ||
            worklistTestFilter !== 'all';

          const activeCorridorSummary =
            worklistCorridorFilter === 'uae_gcc'
              ? 'UAE / GCC'
              : worklistCorridorFilter === 'eu_intl'
                ? 'EU / Export'
                : '';

          const testFilterItems = [
            { id: 'all', label: isEs ? 'Todos' : 'All Tests', icon: LayoutGrid },
            { id: 'trichotest', label: 'TrichoTest™', icon: Dna },
            { id: 'telotest', label: 'TeloTest™', icon: Activity },
            { id: 'acnetest', label: 'AcneTest™', icon: Sparkles },
            { id: 'nutrigen', label: 'NutriGen™', icon: Leaf },
            { id: 'compounding', label: isEs ? 'Magistral' : 'Compounding', icon: FlaskConical },
          ];
          const activeTestSummary =
            worklistTestFilter && worklistTestFilter !== 'all'
              ? (testFilterItems.find((t) => t.id === worklistTestFilter)?.label || worklistTestFilter)
              : '';

          const railFacetContent = (
            <div className="pls-rail-facets-wrap">
              <details className="atlas-left-z3 pls-rail-details" open>
                <summary className="atlas-left-z3-summary">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <Globe size={12} style={{ color: '#5f6368', flexShrink: 0 }} />
                    <span>{isEs ? 'Corredor de Despacho' : 'Dispatch Corridor'}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                    {activeCorridorSummary && (
                      <span className="pls-rail-active-pill">{activeCorridorSummary}</span>
                    )}
                    <ChevronDown size={13} className="pls-rail-chevron" />
                  </span>
                </summary>
                <div className="gcp-sb-items pls-rail-compact-items" role="group" aria-label={isEs ? 'Corredor de despacho' : 'Dispatch corridor'}>
                  {[
                    { id: 'all', label: isEs ? 'Todos' : 'All Corridors', icon: Globe, count: worklistCorridorCounts?.all ?? 0 },
                    { id: 'uae_gcc', label: 'UAE / GCC', icon: MapPin, count: worklistCorridorCounts?.uae_gcc ?? 0 },
                    { id: 'eu_intl', label: 'EU / Export', icon: Plane, count: worklistCorridorCounts?.eu_intl ?? 0 },
                  ].map((cor) => {
                    const active = worklistCorridorFilter === cor.id;
                    const Icon = cor.icon;
                    return (
                      <button
                        key={cor.id}
                        type="button"
                        onClick={() => handleSelectCorridorFilter(cor.id)}
                        className={`gcp-sb-item pls-rail-compact-item${active ? ' is-active' : ''}`}
                      >
                        <span className="gcp-sb-item-main">
                          <span className="gcp-sb-item-icon"><Icon size={15} /></span>
                          <span className="gcp-sb-item-label">{cor.label}</span>
                        </span>
                        <span className={`gcp-sb-count${cor.count === 0 ? ' is-zero' : ''}`}>{cor.count}</span>
                      </button>
                    );
                  })}
                </div>
              </details>

              <details className="atlas-left-z3 pls-rail-details" open>
                <summary className="atlas-left-z3-summary">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                    <Tag size={12} style={{ color: '#5f6368', flexShrink: 0 }} />
                    <span>{isEs ? 'Tipo de Test / Fórmula' : 'Test / Formula Type'}</span>
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', flexShrink: 0 }}>
                    {activeTestSummary && (
                      <span className="pls-rail-active-pill">{activeTestSummary}</span>
                    )}
                    <ChevronDown size={13} className="pls-rail-chevron" />
                  </span>
                </summary>
                <div className="gcp-sb-items pls-rail-compact-items" role="group" aria-label={isEs ? 'Tipo de test o fórmula' : 'Test or formula type'}>
                  {testFilterItems.map((kind) => {
                    const active = (worklistTestFilter || 'all') === kind.id;
                    const count = worklistTestCounts[kind.id] ?? 0;
                    const Icon = kind.icon;
                    return (
                      <button
                        key={kind.id}
                        type="button"
                        onClick={() => handleSelectTestFilter(kind.id)}
                        className={`gcp-sb-item pls-rail-compact-item${active ? ' is-active' : ''}`}
                      >
                        <span className="gcp-sb-item-main">
                          <span className="gcp-sb-item-icon"><Icon size={15} /></span>
                          <span className="gcp-sb-item-label">{kind.label}</span>
                        </span>
                        <span className={`gcp-sb-count${count === 0 ? ' is-zero' : ''}`}>{count}</span>
                      </button>
                    );
                  })}
                </div>
              </details>

              {hasActiveFacets && (
                <div style={{ padding: '6px 0.75rem 0.65rem', borderTop: '1px solid var(--gcp-sb-divider, #e8eaed)' }}>
                  <button
                    type="button"
                    onClick={() => {
                      handleResetWorklistFilters();
                      returnToWorklistIfOpen();
                    }}
                    className="gcp-btn-secondary"
                    style={{ width: '100%', justifyContent: 'center', fontSize: '0.72rem', padding: '5px 8px', minHeight: '30px' }}
                  >
                    <RotateCcw size={12} />
                    <span>{isEs ? 'Restablecer filtros' : 'Reset filters'}</span>
                  </button>
                </div>
              )}
            </div>
          );

          return (
            <AtlasLeftRailLayout
              title={isEs ? 'Estudio EU GMP' : 'EU GMP Studio'}
              status={worklistTabCounts.unprinted > 0 ? 'pending' : 'active'}
              statusLabel={isEs ? `${worklistTabCounts.unprinted} pendientes` : `${worklistTabCounts.unprinted} ready`}
              entityId=""
              storageKey="atlas_rail_labels"
              containerClassName="pls-labels-rail-shell"
              onRailModeChange={(mode) => setIsRailExpanded(mode === 'expanded')}
              navTitle={isEs ? 'Colas de Trabajo' : 'Worklist Queues'}
              navItems={[
                { id: 'unprinted', label: isEs ? 'Pendientes' : 'Unprinted', icon: Printer, badge: worklistTabCounts?.unprinted ?? 0 },
                { id: 'pending_approval', label: isEs ? 'Por aprobar' : 'Pending Approval', icon: Clock, badge: worklistTabCounts?.pending_approval ?? 0 },
                { id: 'refills', label: 'Refills', icon: Repeat, badge: worklistTabCounts?.refills ?? 0 },
                { id: 'printed', label: isEs ? 'Impresas (1×)' : 'Printed (1×)', icon: CheckCircle2, badge: worklistTabCounts?.printed ?? 0 },
                { id: 'reprint', label: isEs ? 'Reimpresiones' : 'Reprints', icon: Layers, badge: worklistTabCounts?.reprint ?? 0 },
                { id: 'delivered_pending_guide', label: isEs ? 'Sin Guía' : 'Guide Pending', icon: Tag, badge: worklistTabCounts?.delivered_pending_guide ?? 0 },
                { id: 'all', label: isEs ? 'Todas' : 'All', icon: LayoutGrid, badge: worklistTabCounts?.all ?? 0 },
              ]}
              activeNavId={worklistTab}
              onSelectNav={(tabId) => {
                setWorklistTab(tabId);
                setWorklistPage(1);
                returnToWorklistIfOpen();
              }}
              properties={[]}
              extraRailContent={railFacetContent}
              primaryAction={null}
              secondaryActions={[]}
              mobileTriggerLabel={isEs ? 'Colas y Filtros' : 'Queues & Filters'}
            >
              {studioBody}
            </AtlasLeftRailLayout>
          );
        })()}
      </main>

      <QuickManualRxModal
        isOpen={showManualRxModal}
        onClose={() => setShowManualRxModal(false)}
        isEs={isEs}
        onCreated={(created) => {
          const first = Array.isArray(created) ? created[0] : null;
          if (first?.id || first?.code) handleSelectOrAddPatient(first.id || first.code, true);
        }}
      />

      <ImportPrescriptionModal
        isOpen={showImport}
        onClose={() => setShowImport(false)}
        title={isEs ? 'Importar Prescripción o Reporte Clínico' : 'Import Patient Prescription'}
        persistEndpoint="/api/labels/import"
        note={isEs
          ? 'Importa una prescripción médica o reporte Fagron directamente al Estudio de Etiquetas para revisar y generar sus etiquetas.'
          : 'Import a clinical prescription or Fagron test report directly into Label Studio to review and print labels.'}
        onImported={(created) => {
          setShowImport(false);
          setWorklistPage(1);
          refreshWorklist?.();
          const first = Array.isArray(created) ? created[0] : null;
          if (first?.id || first?.code) handleSelectOrAddPatient(first.id || first.code, true);
        }}
      />

      {showRefillModal && (
        <PrescriptionRefillModal
          isOpen={showRefillModal}
          onClose={() => {
            setShowRefillModal(false);
            setRefillPresetPartIndex(null);
          }}
          currentRx={currentRx}
          labels={labels}
          cleanRxCode={cleanRxCode || activeCode}
          patientName={patientName}
          docName={docName}
          isEs={isEs}
          presetPartIndex={refillPresetPartIndex}
          onRefillCreated={(newRefillData) => {
            if (newRefillData?.newCode) handleSelectOrAddPatient(newRefillData.newCode, true);
          }}
          onRefillUpdated={(updated) => {
            setCurrentRx((prev) => (prev ? { ...prev, ...updated } : prev));
          }}
          onSelectCycleCode={(code) => {
            if (code) handleSelectOrAddPatient(code, true);
          }}
        />
      )}

      <KeyboardShortcutsModal
        isOpen={showShortcutsModal}
        onClose={() => setShowShortcutsModal(false)}
        isEs={isEs}
      />

      <PatientWelcomePdfModal
        isOpen={showWelcomeCardsModal}
        onClose={() => setShowWelcomeCardsModal(false)}
        rx={currentRx || {}}
        rxId={activeCode}
        patientName={patientName}
        doctorName={docName}
        compoundedFormulations={labels}
        urlLot={labels[labelIndex]?.lotNumber || labels[labelIndex]?.batchCode || currentRx?.lotNumber || ''}
        urlBud={labels[labelIndex]?.bud || labels[labelIndex]?.expiryDate || currentRx?.expDate || ''}
        initialIsEs={isEs}
        defaultLayoutMode="a4_4up"
      />

      {!embedded && <PublicUnifiedFooter lang={lang} />}
    </div>
    </LabelsWorkspaceProvider>
  );
}
