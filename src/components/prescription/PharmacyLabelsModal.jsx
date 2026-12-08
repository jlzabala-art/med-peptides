'use client';

import React, { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { X, Download, QrCode, ExternalLink, Check, Edit3, FileText, Copy, RotateCcw, Pill, AlertTriangle, Info, ShieldAlert } from '@/lib/icons';
import '@/styles/labels-studio.css';
import StatusBadge from '@/components/ui/StatusBadge';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { verifyLabelSaveSecurity } from '@/utils/labels/labelSecurityGuard';
import { labelsRepository } from '@/repositories/labelsRepository';
import PharmapolisLabelSvg, { computeDefaultHeaderBadge } from './PharmapolisLabelSvg';
import { getCustomsFriendlySuggestions, findCustomsRisks } from '@/utils/labels/customsNaming';
import {
  DESTINATION_COUNTRY_OPTIONS,
  detectDestinationCountry,
  shouldMaskHormoneIngredientsForDestination,
  isHormonalTransdermalCream,
} from '@/lib/clinical/prescriptionRulesEngine';
import { getLegacyLabelSuggestions } from '@/utils/legacyLabels';
import { normalizeClinicTuple } from '@/utils/clinicNormalizer';
import { formatApisForEditor, labelToMarkdown, parseMarkdownToLabel } from '@/utils/labels/labelMarkdown';
import {
  CANONICAL_STORAGE,
  getStoragePresets,
  getDefaultStorageForLabel,
  normalizeStorageCondition,
  isCanonicalStoragePreset,
} from '@/constants/labelStoragePresets';
import ClinicPicker from '@/components/admin/patients/ClinicPicker';
import PhysicianPicker from '@/components/admin/patients/PhysicianPicker';
import { searchDoctorsAction } from '@/actions/patientsActions';
import { useLabelExporters } from '@/hooks/labels/useLabelExporters';
import { searchAlgoliaFederated } from '@/services/algoliaSearch';
import RefillFormulaWorkbench from './RefillFormulaWorkbench';
import ExternalFulfillmentRefillCard from './ExternalFulfillmentRefillCard';
import LabelsStepSelector from './labels/LabelsStepSelector';
import CustomsPackPanel from './labels/CustomsPackPanel';
import LabelsPreviewColumn from './labels/LabelsPreviewColumn';
import LabelEditorStickyBar from './labels/LabelEditorStickyBar';
import LabelActionFooter from './labels/LabelActionFooter';
import {
  getFormattedDate,
  toIsoDateInput,
  getOffsetDate,
  generateAutoLot,
  FontLegibilityPill,
} from './labels/labelModalHelpers';
import {
  formatLabelDateDmy,
  validateLabelDates,
  getNextDayIso,
  addDaysToDate,
} from '@/constants/labelDateRules';

export default function PharmacyLabelsModal({
  isOpen,
  onClose,
  labels = [],
  initialLabelIndex = 0,
  initialWidthMm = 75,
  initialHeightMm = 45,
  initialVariant = null,
  isEs = false,
  initialEditMode = false,
  onEditModeChange = null,
  initialTab = 'label', // 'label' | 'edit' | 'refill'
  sourceRx = null,
  isStandalone = false,
  hideInternalPartsSwitcher = false,
  hideShippingLabel = false,
  hideBottomShare = false,
  onPrescriptionUpdated = null,
  onLabelIndexChange = null,
  onConfigChange = null,
  onLabelDataChange = null,
  readOnly = false,
  canSaveOverride = null,
  colorMode: externalColorMode = null,
  onColorModeChange = null,
  editorTab: externalEditorTab = null,
  onEditorTabChange = null
}) {
  const { can, effectiveRole } = useRoleAccess();
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  React.useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  const [modalMainTab, setModalMainTab] = useState(initialTab || (initialEditMode ? 'edit' : 'label'));

  const [selectedProductIdx, setSelectedProductIdx] = useState(typeof initialLabelIndex === 'number' ? initialLabelIndex : 0);
  const [activeVariant, setActiveVariantState] = useState(() => {
    if (initialVariant && (!hideShippingLabel || initialVariant !== 'shipping')) return initialVariant;
    const valid = hideShippingLabel ? ['front', 'backQr', 'frontWithQr'] : ['front', 'backQr', 'frontWithQr', 'shipping'];
    const saved = labels?.[initialLabelIndex]?.lastVariant || labels?.[0]?.lastVariant;
    if (valid.includes(saved)) return saved;
    try {
      const ls = typeof window !== 'undefined' ? window.localStorage.getItem('pharmacyLabelVariant') : null;
      if (valid.includes(ls)) return ls;
    } catch { /* storage unavailable */ }
    return 'backQr';
  }); // 'front' | 'backQr' | 'frontWithQr' | 'shipping'
  const setActiveVariant = (v) => {
    setActiveVariantState(v);
    try { window.localStorage.setItem('pharmacyLabelVariant', v); } catch { /* storage unavailable */ }
    onConfigChange?.({ widthMm: dimensions.widthMm, heightMm: dimensions.heightMm, variant: v, preset: selectedPreset });
  };
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [exportFormat, setExportFormat] = useState('png'); // 'png' | 'pdf' (Default to PNG as requested)
  const [shippingDraft, setShippingDraft] = useState(null); // null = not editing
  const [boldPosology, setBoldPosology] = useState(true); // true = Bold 800 (standard), false = Normal 500 (compact, saves space)
  const [shippingSameAsDelivery, setShippingSameAsDelivery] = useState(false); // default false (discreet Customs-Safe); true mirrors Delivery Clinical Label
  const [showShippingDatesEditor, setShowShippingDatesEditor] = useState(false); // progressive disclosure for Mfg/Exp/Storage in Shipping
  const [dpi, setDpi] = useState(300); // 300 | 600 | 1200
  const [internalColorMode, setInternalColorMode] = useState('monochrome'); // 'monochrome' (default for thermal/laser print contrast) | 'color' (vector color)
  const colorMode = externalColorMode || internalColorMode;
  const setColorMode = (nextMode) => {
    setInternalColorMode(nextMode);
    if (onColorModeChange) onColorModeChange(nextMode);
  };
  const [showCutGuides, setShowCutGuides] = useState(false); // Scissor cut lines & crop marks toggle (default false for clean label)
  const [zoomLevel, setZoomLevel] = useState('fit'); // 'fit' | 1 | 1.5 | 2
  const [fulfillmentMode, setFulfillmentMode] = useState(() => {
    return sourceRx?.fulfillmentMode || (sourceRx?.supplierFulfillment ? 'external_supplier' : 'internal');
  });
  const [showPrintSettings, setShowPrintSettings] = useState(false);
  const [patientSuggestions, setPatientSuggestions] = useState([]);
  const [showPatientSuggestions, setShowPatientSuggestions] = useState(false);
  const patientSearchTimerRef = useRef(null);

  const handlePatientSearchChange = (val) => {
    handleFieldChange('patientName', val);
    if (patientSearchTimerRef.current) clearTimeout(patientSearchTimerRef.current);
    const trimmed = String(val || '').trim();
    if (trimmed.length < 2) {
      setPatientSuggestions([]);
      setShowPatientSuggestions(false);
      return;
    }
    patientSearchTimerRef.current = setTimeout(async () => {
      try {
        const res = await searchAlgoliaFederated(trimmed, { hitsPerPage: 5 });
        const hits = [
          ...(res?.patients || []),
          ...(res?.prescriptions || []),
        ];
        const names = [];
        const seen = new Set();
        for (const h of hits) {
          const n = String(h.name || h.patientName || h.patient?.name || '').trim();
          if (n && !seen.has(n.toLowerCase())) {
            seen.add(n.toLowerCase());
            names.push({ name: n, sub: h.clinicName || h.clinic || h.rxCode || h.code || 'Patient' });
          }
        }
        setPatientSuggestions(names.slice(0, 6));
        setShowPatientSuggestions(names.length > 0);
      } catch {
        setPatientSuggestions([]);
      }
    }, 220);
  };

  // Track print count and reprint index in real-time
  const [modalPrintCount, setModalPrintCount] = useState(() => {
    return parseInt(sourceRx?.a4PrintCount || sourceRx?.printCount || labels?.[0]?.a4PrintCount || 0, 10);
  });
  const [modalPartCounts, setModalPartCounts] = useState(() => {
    return sourceRx?.partPrintCounts || {};
  });

  // Sync print count if sourceRx updates
  React.useEffect(() => {
    const nextCnt = parseInt(sourceRx?.a4PrintCount || sourceRx?.printCount || labels?.[0]?.a4PrintCount || 0, 10);
    if (nextCnt > 0) setModalPrintCount(nextCnt);
    if (sourceRx?.partPrintCounts) setModalPartCounts(sourceRx.partPrintCounts);
  }, [sourceRx, labels]);

  const recordLabelPrintEvent = async (options = {}) => {
    try {
      const code = String(currentItem.fileNumber || currentItem.rxCode || sourceRx?.prescriptionNumber || sourceRx?.code || '').trim();
      const docId = sourceRx?.id || currentItem?.id;
      const codesToUpdate = [code, docId].filter(Boolean);
      if (codesToUpdate.length === 0) return;

      const parts = Array.isArray(options.parts) && options.parts.length > 0 ? options.parts : [selectedProductIdx];
      const partsCount = options.partsCount || parts.length;
      const trigger = options.trigger || 'single_part';

      const items = [{
        code: code || docId,
        docId: docId || code,
        partsCount,
        parts,
        trigger
      }];

      const res = await fetch('/api/labels/kpis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items, codes: codesToUpdate })
      });
      const data = await res.json();
      if (data?.success) {
        const next = modalPrintCount + 1;
        setModalPrintCount(next);

        const cleanKey = (code || docId).toUpperCase();
        if (data.printDetailsByCode?.[cleanKey]?.partPrintCounts) {
          setModalPartCounts(data.printDetailsByCode[cleanKey].partPrintCounts);
        } else {
          setModalPartCounts(prev => {
            const nextP = { ...prev };
            parts.forEach(pIdx => {
              const k = `part-${pIdx}`;
              nextP[k] = { count: (nextP[k]?.count || 0) + 1, lastPrintedAt: new Date().toISOString() };
            });
            return nextP;
          });
        }

        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('rx:label-printed', {
            detail: {
              code,
              count: next,
              printCountsByCode: data.printCountsByCode,
              printDetailsByCode: data.printDetailsByCode
            }
          }));
        }
      }
    } catch (err) {
      console.warn('Could not record label print event:', err);
    }
  };

  // Live Online Editing, Dirty State & Markdown Support
  const [isEditing, setIsEditing] = useState(Boolean(initialEditMode));
  const [dirtyParts, setDirtyParts] = useState(() => new Set());
  const [pendingPartSwitchIdx, setPendingPartSwitchIdx] = useState(null);
  const [isBatchSaving, setIsBatchSaving] = useState(false);
  const editorPanelRef = useRef(null);

  const setEditMode = (nextVal) => {
    const nextBool = Boolean(nextVal);
    setIsEditing(nextBool);
    onEditModeChange?.(nextBool);
    if (nextBool && modalMainTab === 'refill') {
      setModalMainTab('label');
    }
  };

  const markPartDirty = (partIdx = selectedProductIdx) => {
    setDirtyParts((prev) => {
      if (prev.has(partIdx)) return prev;
      const next = new Set(prev);
      next.add(partIdx);
      return next;
    });
  };

  const clearPartDirty = (partIdx = selectedProductIdx) => {
    setDirtyParts((prev) => {
      if (!prev.has(partIdx)) return prev;
      const next = new Set(prev);
      next.delete(partIdx);
      return next;
    });
  };

  const isCurrentPartDirty = dirtyParts.has(selectedProductIdx);
  const dirtyPartsCount = dirtyParts.size;

  const focusEditorField = (fieldKey = null) => {
    setEditMode(true);
    setEditorTab('fields');
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const rootEl = editorPanelRef.current || document;
        const targetWrap = fieldKey
          ? rootEl.querySelector?.(`[data-field-key="${fieldKey}"]`)
          : null;
        if (targetWrap) {
          targetWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
          targetWrap.classList.remove('gcp-field-highlight-pulse');
          void targetWrap.offsetWidth;
          targetWrap.classList.add('gcp-field-highlight-pulse');
          const focusable = targetWrap.querySelector('input, textarea, select');
          focusable?.focus?.();
        } else if (editorPanelRef.current) {
          editorPanelRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 60);
    });
  };

  const [internalEditorTab, setInternalEditorTab] = useState('fields'); // 'fields' | 'markdown'
  const editorTab = externalEditorTab || internalEditorTab;
  const setEditorTab = (nextTab) => {
    setInternalEditorTab(nextTab);
    if (onEditorTabChange) onEditorTabChange(nextTab);
  };
  const [editedOverrides, setEditedOverrides] = useState({});
  const [markdownText, setMarkdownText] = useState('');
  const [apisEditorText, setApisEditorText] = useState('');
  const [copiedMd, setCopiedMd] = useState(false);
  const [isSavingToFirebase, setIsSavingToFirebase] = useState(false);
  const [firebaseSaveSuccess, setFirebaseSaveSuccess] = useState(false);
  const [firebaseSaveError, setFirebaseSaveError] = useState(null);

  React.useEffect(() => {
    setIsEditing(Boolean(initialEditMode));
  }, [initialEditMode]);

  React.useEffect(() => {
    if (initialTab) {
      setModalMainTab(initialTab);
      if (initialTab === 'edit') setIsEditing(true);
    }
  }, [initialTab]);

  // Sync selected index when opened or changed from outside
  React.useEffect(() => {
    if (initialLabelIndex != null && initialLabelIndex >= 0 && labels && initialLabelIndex < labels.length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedProductIdx(initialLabelIndex);
    }
  }, [initialLabelIndex, labels]);

  const commitSelectProduct = (idx) => {
    setPendingPartSwitchIdx(null);
    setSelectedProductIdx(idx);
    onLabelIndexChange?.(idx);
  };

  const handleSelectProduct = (idx) => {
    if (idx === selectedProductIdx) return;
    if (dirtyParts.has(selectedProductIdx)) {
      setPendingPartSwitchIdx(idx);
      return;
    }
    commitSelectProduct(idx);
  };

  // Sizing Presets & Custom Dimensions
  const [selectedPreset, setSelectedPreset] = useState(() => {
    const match = [
      { id: '100x55', w: 100, h: 55 },
      { id: '70x35_pomade', w: 70, h: 35 },
      { id: '75x45', w: 75, h: 45 },
      { id: '90x38', w: 90, h: 38 },
      { id: '100x50', w: 100, h: 50 },
      { id: '50x30', w: 50, h: 30 }
    ].find(p => p.w === initialWidthMm && p.h === initialHeightMm);
    return match ? match.id : (initialWidthMm === 75 && initialHeightMm === 45 ? '75x45' : 'custom');
  });
  const [dimensions, setDimensions] = useState({ widthMm: initialWidthMm || 75, heightMm: initialHeightMm || 45 });
  const [customWidth, setCustomWidth] = useState(initialWidthMm || 75);
  const [customHeight, setCustomHeight] = useState(initialHeightMm || 45);

  React.useEffect(() => {
    if (initialWidthMm && initialHeightMm) {
      setDimensions({ widthMm: initialWidthMm, heightMm: initialHeightMm });
      setCustomWidth(initialWidthMm);
      setCustomHeight(initialHeightMm);
      const match = [
        { id: '100x55', w: 100, h: 55 },
        { id: '70x35_pomade', w: 70, h: 35 },
        { id: '75x45', w: 75, h: 45 },
        { id: '90x38', w: 90, h: 38 },
        { id: '100x50', w: 100, h: 50 },
        { id: '50x30', w: 50, h: 30 }
      ].find(p => p.w === initialWidthMm && p.h === initialHeightMm);
      setSelectedPreset(match ? match.id : 'custom');
    }
  }, [initialWidthMm, initialHeightMm]);

  React.useEffect(() => {
    if (initialVariant) {
      setActiveVariantState(initialVariant);
    }
  }, [initialVariant]);

  const svgContainerRef = useRef(null);

  // Keep markdown text & apis text synced when selected product changes (must run unconditionally before any early returns)
  React.useEffect(() => {
    if (!isOpen || !labels || labels.length === 0) return;
    const active = editedOverrides[selectedProductIdx] || labels[selectedProductIdx] || labels[0];
    if (active) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMarkdownText(active.labelMarkdown || labelToMarkdown(active));
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setApisEditorText(formatApisForEditor(active));
    }
  }, [isOpen, selectedProductIdx, labels]);

  const baseItem = labels?.[selectedProductIdx] || labels?.[0] || null;
  const currentItem = editedOverrides[selectedProductIdx] || baseItem || {};
  const rawId = currentItem?.rxId || currentItem?.prescriptionId || currentItem?.fileNumber || currentItem?.id || sourceRx?.id || sourceRx?.code || sourceRx?.fileNumber || null;

  // Auto-resolve Doctor's Clinic by default whenever a doctor is present and clinicName is empty
  const autoResolvedClinicKeysRef = useRef(new Set());
  React.useEffect(() => {
    if (!isOpen || !currentItem) return;
    if (currentItem.clinicName || currentItem._clinicOmittedByUser) return;
    const docQuery = (currentItem.doctorName || currentItem.physician || currentItem.doctorId || '').trim();
    if (!docQuery) return;
    const lookupKey = `${selectedProductIdx}:${docQuery.toLowerCase()}`;
    if (autoResolvedClinicKeysRef.current.has(lookupKey)) return;
    autoResolvedClinicKeysRef.current.add(lookupKey);

    const applyResolvedClinic = (cName, cId = '') => {
      const normalized = normalizeClinicTuple({ clinicId: cId, clinicName: cName });
      const cleanCName = normalized.clinicName;
      if (!cleanCName || /^licensed\s+clinical\s+practice$/i.test(cleanCName) || /^centro\s+m[eé]dico\s+prescriptor$/i.test(cleanCName)) return;
      const updated = {
        ...currentItem,
        clinicName: cleanCName,
        clinicId: normalized.clinicId || currentItem.clinicId || '',
        showClinicOnLabel: true
      };
      const newMd = labelToMarkdown(updated);
      updated.labelMarkdown = newMd;
      setEditedOverrides(prev => ({ ...prev, [selectedProductIdx]: updated }));
      setMarkdownText(newMd);
      onLabelDataChange?.(selectedProductIdx, updated);
    };

    if (sourceRx?.clinicName && String(sourceRx.clinicName).trim()) {
      applyResolvedClinic(sourceRx.clinicName, sourceRx.clinicId || '');
      return;
    }

    let cancelled = false;
    searchDoctorsAction(docQuery, '', 5).then((results) => {
      if (cancelled || !Array.isArray(results) || results.length === 0) return;
      const qLower = docQuery.toLowerCase().replace(/^dr\.?\s+/i, '');
      const exact = results.find((d) =>
        (d.id && d.id === currentItem.doctorId) ||
        (d.name || '').toLowerCase().includes(qLower)
      ) || results[0];
      const resolvedName = exact?.clinicName || exact?.clinic || '';
      if (resolvedName) {
        applyResolvedClinic(resolvedName, exact?.clinicId || '');
      }
    }).catch(() => {});

    return () => { cancelled = true; };
  }, [isOpen, selectedProductIdx, currentItem?.doctorName, currentItem?.doctorId, currentItem?.clinicName, currentItem?._clinicOmittedByUser, sourceRx?.clinicName, sourceRx?.clinicId]);

  const saveSecurity = React.useMemo(() => {
    return verifyLabelSaveSecurity({
      rawId,
      currentItem,
      sourceRx,
      readOnly,
      canSaveOverride,
      role: effectiveRole,
      can,
      isSaving: isSavingToFirebase,
      isOnline,
      isEs
    });
  }, [rawId, currentItem, sourceRx, readOnly, canSaveOverride, effectiveRole, can, isSavingToFirebase, isOnline, isEs]);

  const mfgIsoValue = toIsoDateInput(currentItem.prodDate || currentItem.mfgDate) || getFormattedDate();
  const dateValidation = validateLabelDates({
    prodDate: mfgIsoValue,
    expDate: currentItem.expDate || currentItem.expiryDate || currentItem.bud,
  });

  // Calculated pixel dimensions at current DPI: (mm / 25.4) * DPI
  const exportWidthPx = Math.round((dimensions.widthMm / 25.4) * dpi);
  const exportHeightPx = Math.round((dimensions.heightMm / 25.4) * dpi);

  const {
    isGeneratingPng,
    isGeneratingPdf,
    isGeneratingZip,
    copiedLink,
    copiedShareLink,
    copiedZpl,
    handleDownloadMarkdown,
    handleShareEditor,
    handleShareWhatsApp,
    handleDownloadZpl,
    handleCopyZpl,
    handleCopyLink,
    handleDownloadPng,
    handleDownloadPdf,
    handleDownloadZipPackage,
    handleDownloadAllPdf,
  } = useLabelExporters({
    currentItem,
    baseItem: baseItem || {},
    labels,
    editedOverrides,
    selectedProductIdx,
    dimensions,
    activeVariant,
    dpi,
    exportWidthPx,
    exportHeightPx,
    colorMode,
    boldPosology,
    markdownText,
    dateValidation,
    svgContainerRef,
    recordLabelPrintEvent,
    setFirebaseSaveError,
    isEs,
  });

  // ⌘S / Ctrl+S keyboard shortcut to save active label cleanly (respects disabled/date guards)
  React.useEffect(() => {
    if (!isOpen || !isEditing) return;
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        const saveBtn = editorPanelRef.current?.querySelector('[data-testid="editor-save-btn"]');
        if (saveBtn && !saveBtn.disabled) {
          saveBtn.click();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isEditing]);

  // Warn before browser unload when unsaved label edits exist
  React.useEffect(() => {
    if (!isOpen || dirtyParts.size === 0) return;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isOpen, dirtyParts.size]);

  if (!isOpen || !labels || labels.length === 0) return null;

  // Real-data batch verification & GMP format validation
  const realDbBatch = baseItem.batchCode || baseItem.lote || baseItem.dispensingBatch || baseItem.lotNumber || null;
  const currentBatch = String(currentItem.batchCode || currentItem.lote || '').trim();
  const isRealVerifiedBatch = Boolean(realDbBatch && currentBatch && (currentBatch === baseItem.batchCode || currentBatch === baseItem.lote));
  const isBatchFormatValid = Boolean(currentBatch && currentBatch.length >= 6 && /^[a-zA-Z0-9_-]+$/.test(currentBatch));

  const handleFieldChange = (key, val) => {
    const updated = { ...currentItem, [key]: val };
    const newMd = labelToMarkdown(updated);
    updated.labelMarkdown = newMd;
    setEditedOverrides(prev => ({
      ...prev,
      [selectedProductIdx]: updated
    }));
    markPartDirty(selectedProductIdx);
    setMarkdownText(newMd);
    onLabelDataChange?.(selectedProductIdx, updated);
  };

  const handleMfgDateChange = (newMfgVal) => {
    const updated = { ...currentItem, prodDate: newMfgVal, mfgDate: newMfgVal };
    const check = validateLabelDates({
      prodDate: newMfgVal,
      expDate: currentItem.expDate || currentItem.expiryDate || currentItem.bud,
    });
    if (!check.valid && newMfgVal) {
      const nextBud = addDaysToDate(newMfgVal, 180);
      updated.expDate = nextBud;
      updated.expiryDate = nextBud;
    }
    const newMd = labelToMarkdown(updated);
    updated.labelMarkdown = newMd;
    setEditedOverrides(prev => ({
      ...prev,
      [selectedProductIdx]: updated
    }));
    markPartDirty(selectedProductIdx);
    setMarkdownText(newMd);
    onLabelDataChange?.(selectedProductIdx, updated);
  };

  const handleApisFieldChange = (rawText) => {
    setApisEditorText(rawText);
    const lines = rawText.split('\n').map(l => l.trim()).filter(Boolean);
    const apisArray = lines.map(line => {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 0) {
        const drug = line.slice(0, colonIdx).trim();
        const dose = line.slice(colonIdx + 1).trim();
        return {
          drugName: drug,
          name: drug,
          activeIngredient: drug,
          dosage: dose,
          dose: dose,
          strength: dose,
          concentration: dose
        };
      }
      return {
        drugName: line,
        name: line,
        activeIngredient: line,
        dosage: '',
        dose: '',
        strength: '',
        concentration: ''
      };
    });
    const updated = {
      ...currentItem,
      apis: apisArray,
      formula: lines.join(' + ')
    };
    const newMd = labelToMarkdown(updated);
    updated.labelMarkdown = newMd;
    setEditedOverrides(prev => ({
      ...prev,
      [selectedProductIdx]: updated
    }));
    markPartDirty(selectedProductIdx);
    setMarkdownText(newMd);
    onLabelDataChange?.(selectedProductIdx, updated);
  };

  const handleMarkdownChange = (newMd) => {
    setMarkdownText(newMd);
    const parsed = parseMarkdownToLabel(newMd, baseItem);
    parsed.labelMarkdown = newMd;
    setEditedOverrides(prev => ({
      ...prev,
      [selectedProductIdx]: parsed
    }));
    markPartDirty(selectedProductIdx);
    setApisEditorText(formatApisForEditor(parsed));
    onLabelDataChange?.(selectedProductIdx, parsed);
  };

  const handleResetOriginal = () => {
    setEditedOverrides(prev => {
      const copy = { ...prev };
      delete copy[selectedProductIdx];
      return copy;
    });
    clearPartDirty(selectedProductIdx);
    setShippingDraft(null);
    const original = labels[selectedProductIdx] || labels[0];
    if (original) {
      setMarkdownText(original.labelMarkdown || labelToMarkdown(original));
      setApisEditorText(formatApisForEditor(original));
      onLabelDataChange?.(selectedProductIdx, original);
    }
  };

  const handleCopyMarkdown = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(markdownText);
      setCopiedMd(true);
      setTimeout(() => setCopiedMd(false), 2000);
    }
  };

  const handleSaveToFirebase = async (explicitStatus = null) => {
    if (!dateValidation.valid) {
      setFirebaseSaveError(isEs ? dateValidation.messageEs : dateValidation.messageEn);
      setFirebaseSaveSuccess(false);
      return;
    }
    // 🛡️ Security Check: Never proceed if saving is not permitted or document cannot be saved
    if (!saveSecurity.canSave) {
      console.warn('[PharmacyLabelsModal] Save blocked by security policy:', saveSecurity.reason);
      setFirebaseSaveError(saveSecurity.reason);
      setFirebaseSaveSuccess(false);
      return;
    }

    try {
      setIsSavingToFirebase(true);
      setFirebaseSaveError(null);
      setFirebaseSaveSuccess(false);

      const targetId = rawId || currentItem.rxId || currentItem.prescriptionId || currentItem.fileNumber || currentItem.id;
      // Guard strictly against React SyntheticEvent being passed when used as onClick={handleSaveToFirebase}
      const safeExplicitStatus = typeof explicitStatus === 'string' && explicitStatus.trim() ? explicitStatus.trim() : null;
      const targetStatus = safeExplicitStatus 
        || (typeof currentItem.approvalStatus === 'string' ? currentItem.approvalStatus : null) 
        || 'draft';

      const saveResult = await labelsRepository.savePrescriptionLabel({
        rawId: targetId,
        currentItem: {
          ...currentItem,
          boldPosology,
          approvalStatus: targetStatus
        },
        markdownText,
        activeVariant,
        labels,
        selectedProductIdx,
        editedOverrides,
        boldPosology,
        approvalStatus: targetStatus
      });

      // 🛡️ Security Check: NEVER claim success unless the repository explicitly confirms persistence
      if (!saveResult || !saveResult.success) {
        throw new Error(saveResult?.error || (isEs ? 'Error: El servidor no confirmó el guardado.' : 'Error: Server did not confirm successful save.'));
      }

      if (saveResult.updatedLabel) {
        setEditedOverrides(prev => ({
          ...prev,
          [selectedProductIdx]: {
            ...(prev[selectedProductIdx] || {}),
            ...saveResult.updatedLabel
          }
        }));
      }

      clearPartDirty(selectedProductIdx);
      setFirebaseSaveSuccess(true);
      setFirebaseSaveError(null);
      setTimeout(() => setFirebaseSaveSuccess(false), 3000);

      const patientLabel = currentItem.patientName || currentItem.patient?.name || '';
      toast.success(
        isEs
          ? `Etiqueta${patientLabel ? ` de ${patientLabel}` : ''} (Parte ${selectedProductIdx + 1}) guardada ✓`
          : `Label${patientLabel ? ` for ${patientLabel}` : ''} (Part ${selectedProductIdx + 1}) saved ✓`
      );

      // Dispatch event to inform other active components (e.g. prescription views)
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('prescription-updated', {
          detail: {
            id: saveResult.docId,
            rxId: targetId,
            updatedFields: saveResult.payload,
            updatedData: saveResult.payload,
            item: saveResult.updatedLabel || currentItem
          }
        }));
      }

      if (typeof onPrescriptionUpdated === 'function') {
        onPrescriptionUpdated({
          id: saveResult.docId,
          rxId: targetId,
          updatedFields: saveResult.payload,
          updatedData: saveResult.payload,
          item: saveResult.updatedLabel || currentItem
        });
      }
      return true;
    } catch (err) {
      console.error('[PharmacyLabelsModal] Error saving to Firebase via labelsRepository:', err);
      setFirebaseSaveSuccess(false);
      setFirebaseSaveError(err.message || (isEs ? 'Error al guardar la prescripción' : 'Error saving prescription'));
      setTimeout(() => setFirebaseSaveError(null), 5000);
      return false;
    } finally {
      setIsSavingToFirebase(false);
    }
  };

  const handleSaveAndNextPart = async () => {
    const ok = await handleSaveToFirebase();
    if (ok && labels.length > 1 && selectedProductIdx < labels.length - 1) {
      commitSelectProduct(selectedProductIdx + 1);
    }
  };

  const handleSaveAllDirtyParts = async () => {
    if (!saveSecurity.canSave || !dateValidation.valid || isSavingToFirebase || isBatchSaving) return;
    const indicesToSave = dirtyParts.size > 0
      ? Array.from(dirtyParts).sort((a, b) => a - b)
      : labels.map((_, i) => i);
    setIsBatchSaving(true);
    let savedCount = 0;
    try {
      for (const idx of indicesToSave) {
        const itemAtIdx = editedOverrides[idx] || labels[idx];
        if (!itemAtIdx) continue;
        const targetId = rawId || itemAtIdx.rxId || itemAtIdx.prescriptionId || itemAtIdx.fileNumber || itemAtIdx.id;
        const itemMd = itemAtIdx.labelMarkdown || labelToMarkdown(itemAtIdx);
        const res = await labelsRepository.savePrescriptionLabel({
          rawId: targetId,
          currentItem: { ...itemAtIdx, boldPosology },
          markdownText: itemMd,
          activeVariant,
          labels,
          selectedProductIdx: idx,
          editedOverrides,
          boldPosology,
          approvalStatus: itemAtIdx.approvalStatus || 'draft',
        });
        if (res?.success) {
          savedCount += 1;
          clearPartDirty(idx);
          if (res.updatedLabel) {
            setEditedOverrides((prev) => ({
              ...prev,
              [idx]: { ...(prev[idx] || {}), ...res.updatedLabel },
            }));
          }
          if (typeof onPrescriptionUpdated === 'function') {
            onPrescriptionUpdated({
              id: res.docId,
              rxId: targetId,
              updatedFields: res.payload,
              updatedData: res.payload,
              item: res.updatedLabel || itemAtIdx,
            });
          }
        }
      }
      if (savedCount > 0) {
        setFirebaseSaveSuccess(true);
        setTimeout(() => setFirebaseSaveSuccess(false), 3000);
        toast.success(
          isEs
            ? `${savedCount} etiquetas guardadas correctamente ✓`
            : `${savedCount} labels saved successfully ✓`
        );
      }
    } catch (err) {
      console.error('[PharmacyLabelsModal] Batch save error:', err);
      setFirebaseSaveError(err.message || (isEs ? 'Error al guardar todas las partes' : 'Error saving all parts'));
    } finally {
      setIsBatchSaving(false);
    }
  };

  const handleOpenEditDelivery = (fieldKey = null) => {
    setFulfillmentMode('internal');
    if (activeVariant === 'shipping') setActiveVariant('backQr');
    focusEditorField(fieldKey);
  };

  const handleOpenEditShipping = (fieldKey = null) => {
    setFulfillmentMode('internal');
    setActiveVariant('shipping');
    if (!currentItem.shippingTitle) {
      const defTitle = getLegacyLabelSuggestions(currentItem, labels)[0] || getCustomsFriendlySuggestions(currentItem, labels)[0];
      if (defTitle) handleFieldChange('shippingTitle', defTitle);
    }
    focusEditorField(fieldKey);
  };

  // ── Optical Print Typography Monitor & Regulatory Alarm (< 6.0 pt) ──
  const calculatePhysicalPt = (svgUnits) => {
    return Number(((svgUnits * (dimensions.widthMm || 75)) / 529.17).toFixed(1));
  };

  const parsedApis = (apisEditorText || '').split('\n').filter(l => l.trim());
  const parsedApisCount = parsedApis.length || 1;
  const rawIngText = parsedApis.join(' — ');
  const rawDirText = currentItem.directions || currentItem.instructions || '';
  const patNameLength = (currentItem.patientName || '').length;

  const isShort = (dimensions.heightMm || 45) < 40;
  const isUltraSparse = parsedApisCount <= 3 && rawIngText.length < 130 && rawDirText.length < 110;
  const isSparse = parsedApisCount <= 4 && rawIngText.length < 185 && rawDirText.length < 165;

  let dirSvgUnits = 26;
  let ingSvgUnits = 26;
  let patSvgUnits = 34;
  let titleSvgUnits = 38;

  if (activeVariant === 'backQr') {
    // Dynamic Auto-Fill Font Sizing matching PharmapolisLabelSvg.jsx (Compliant with >= 5.8 pt regulatory standard)
    ingSvgUnits = isShort
      ? (isUltraSparse ? 35 : isSparse ? 31 : 27)
      : (isUltraSparse ? 38 : isSparse ? 34 : 28);
    dirSvgUnits = isShort
      ? (isUltraSparse ? 32 : isSparse ? 28 : 25)
      : (isUltraSparse ? 35 : isSparse ? 31 : 27);
    patSvgUnits = patNameLength > 36 ? 32 : (patNameLength > 28 ? 35 : 38);
    titleSvgUnits = 32;
  } else if (activeVariant === 'front' || activeVariant === 'frontWithQr') {
    ingSvgUnits = 38;
    dirSvgUnits = 35;
    patSvgUnits = patNameLength > 36 ? 30 : (patNameLength > 28 ? 34 : 38);
    titleSvgUnits = (currentItem.productTitle || '').length > 48 ? 44 : 50;
  } else if (activeVariant === 'shipping') {
    const calcHeight = Math.round(((dimensions.heightMm || 45) / (dimensions.widthMm || 75)) * 1500);
    const shipBase = Math.min(35, Math.max(24, Math.round(calcHeight * 0.040)));
    dirSvgUnits = shipBase;
    ingSvgUnits = shipBase;
    patSvgUnits = shipBase;
    titleSvgUnits = Math.min(48, Math.max(32, Math.round(calcHeight * 0.054)));
  }

  const dirPt = calculatePhysicalPt(dirSvgUnits);
  const ingPt = calculatePhysicalPt(ingSvgUnits);
  const patientPt = calculatePhysicalPt(patSvgUnits);
  const titlePt = calculatePhysicalPt(titleSvgUnits);
  const minPatientPt = Math.min(dirPt, ingPt, patientPt);
  const legalThreshold = (dimensions.widthMm <= 80) ? 4.0 : 5.8;
  const hasFontAlarm = minPatientPt < legalThreshold;

  const PRESETS = [
    { id: '100x55', label: '100 × 55 mm', sub: isEs ? 'Bote Cilíndrico 100ml' : 'Compounding Bottle 100ml', w: 100, h: 55 },
    { id: '70x35_pomade', label: '70 × 35 mm', sub: isEs ? 'Tarro Pomada 30g' : 'Topical Pomade Jar 30g', w: 70, h: 35 },
    { id: '75x45', label: '75 × 45 mm', sub: isEs ? 'Estándar' : 'Standard', w: 75, h: 45 },
    { id: '90x38', label: '90 × 38 mm', sub: isEs ? 'Térmica' : 'Thermal', w: 90, h: 38 },
    { id: '100x50', label: '100 × 50 mm', sub: isEs ? 'Caja' : 'Box', w: 100, h: 50 },
    { id: '50x30', label: '50 × 30 mm', sub: isEs ? 'Mini Vial' : 'Mini Vial', w: 50, h: 30 },
    { id: 'custom', label: isEs ? 'Medida Libre' : 'Custom Size', sub: 'mm', w: null, h: null }
  ];

  const handleSelectPreset = (preset) => {
    setSelectedPreset(preset.id);
    if (preset.id !== 'custom') {
      const nextDims = { widthMm: preset.w, heightMm: preset.h };
      setDimensions(nextDims);
      setCustomWidth(preset.w);
      setCustomHeight(preset.h);
      onConfigChange?.({ widthMm: preset.w, heightMm: preset.h, variant: activeVariant, preset: preset.id });
    }
  };

  const handleCustomWidthChange = (val) => {
    const num = Math.max(25, Math.min(250, Number(val) || 25));
    setCustomWidth(num);
    const nextDims = { widthMm: num, heightMm: dimensions.heightMm };
    setDimensions(nextDims);
    onConfigChange?.({ widthMm: num, heightMm: dimensions.heightMm, variant: activeVariant, preset: 'custom' });
  };

  const handleCustomHeightChange = (val) => {
    const num = Math.max(20, Math.min(200, Number(val) || 20));
    setCustomHeight(num);
    const nextDims = { widthMm: dimensions.widthMm, heightMm: num };
    setDimensions(nextDims);
    onConfigChange?.({ widthMm: dimensions.widthMm, heightMm: num, variant: activeVariant, preset: 'custom' });
  };

  return (
    <div className={`gcp-labels-backdrop ${isStandalone ? 'is-standalone-page' : ''}`}>

      <div className="gcp-labels-dialog">
        {/* Header (Only in popup modal mode; hidden in standalone GCP studio) */}
        {!isStandalone && (
          <div className="gcp-labels-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{
                width: 38,
                height: 38,
                borderRadius: '6px',
                background: '#e8f0fe',
                color: '#1a73e8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid #d2e3fc'
              }}>
                <QrCode size={22} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#202124' }}>
                    {isEs ? 'Etiquetas Farmacéuticas Vectoriales' : 'Vector Pharmacy Compounding Labels'}
                  </h3>
                  <span style={{
                    background: '#e6f4ea',
                    color: '#137333',
                    border: '1px solid #ceead6',
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    padding: '2px 8px',
                    borderRadius: '4px'
                  }}>
                    EU GMP Certified
                  </span>
                </div>
                <p style={{ margin: '2px 0 0', fontSize: '0.75rem', color: '#5f6368' }}>
                  {isEs 
                    ? 'Pharmapolis Compounding Pharmacy · Renderizado vectorial SVG & Exportador Multi-DPI a medida' 
                    : 'Pharmapolis Compounding Pharmacy · Vector SVG Engine & Multi-DPI PNG Exporter'}
                </p>
              </div>
            </div>

            {/* Google Cloud Style Unified Hub Mode Navigation Tabs */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              background: '#f1f3f4',
              padding: '3px',
              borderRadius: '8px',
              border: '1px solid #dadce0',
            }}>
              <button
                type="button"
                onClick={() => {
                  setModalMainTab('label');
                  setEditMode(false);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: modalMainTab === 'label' && !isEditing ? '#ffffff' : 'transparent',
                  color: modalMainTab === 'label' && !isEditing ? '#1a73e8' : '#5f6368',
                  fontWeight: modalMainTab === 'label' && !isEditing ? 800 : 600,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  boxShadow: modalMainTab === 'label' && !isEditing ? '0 1px 3px rgba(60,64,67,0.15)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <span>🏷️</span>
                <span>{isEs ? 'Vista Previa' : 'Preview'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalMainTab('edit');
                  setEditMode(true);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: (modalMainTab === 'edit' || (modalMainTab === 'label' && isEditing)) ? '#ffffff' : 'transparent',
                  color: (modalMainTab === 'edit' || (modalMainTab === 'label' && isEditing)) ? '#1a73e8' : '#5f6368',
                  fontWeight: (modalMainTab === 'edit' || (modalMainTab === 'label' && isEditing)) ? 800 : 600,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  boxShadow: (modalMainTab === 'edit' || (modalMainTab === 'label' && isEditing)) ? '0 1px 3px rgba(60,64,67,0.15)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <Edit3 size={12} />
                <span>{isEs ? 'Editar' : 'Edit'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalMainTab('refill');
                  setEditMode(false);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 12px',
                  borderRadius: '6px',
                  border: 'none',
                  background: modalMainTab === 'refill' ? '#ffffff' : 'transparent',
                  color: modalMainTab === 'refill' ? '#1a73e8' : '#5f6368',
                  fontWeight: modalMainTab === 'refill' ? 800 : 600,
                  fontSize: '0.75rem',
                  cursor: 'pointer',
                  boxShadow: modalMainTab === 'refill' ? '0 1px 3px rgba(60,64,67,0.15)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <RotateCcw size={12} />
                <span>{isEs ? '+ Crear Refill' : '+ Create Refill'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              style={{
                background: 'transparent',
                border: 'none',
                padding: '8px',
                borderRadius: '50%',
                cursor: 'pointer',
                color: '#5f6368',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'background 0.15s, color 0.15s'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f3f4'; e.currentTarget.style.color = '#202124'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#5f6368'; }}
            >
              <X size={20} />
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="gcp-labels-body">
          {/* Universal Google Cloud Primary Resource Card (Visible in all tabs) */}
          {!isStandalone && (
            <div className="gcp-resource-selector-card" style={{ marginBottom: '10px' }}>
              <div className="gcp-resource-header-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0, flexWrap: 'wrap' }}>
                  <div className="gcp-resource-icon-box">
                    <Pill size={16} color="#1a73e8" />
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <a
                      href={`/rx/${encodeURIComponent(String(currentItem.fileNumber || currentItem.rxCode || '').replace(/^#/, '').trim())}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="gcp-resource-subtitle-code"
                      style={{
                        textDecoration: 'none',
                        color: '#1a73e8',
                        fontWeight: 800,
                        fontSize: '0.84rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                      }}
                      title={isEs ? 'Abrir expediente de prescripción pública' : 'Open public prescription dossier'}
                    >
                      <span>{currentItem.fileNumber || currentItem.rxCode || 'RX-COMPOUND'}</span>
                      <ExternalLink size={11} style={{ opacity: 0.6 }} />
                    </a>

                    <span style={{ color: '#94a3b8' }}>•</span>

                    <span style={{ fontWeight: 750, color: '#0f172a', fontSize: '0.84rem' }}>
                      {currentItem.patientName || currentItem.patient?.name || 'N/A'}
                    </span>

                    {currentItem.batchCode && (
                      <>
                        <span style={{ color: '#94a3b8' }}>•</span>
                        <span style={{ fontSize: '0.74rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <span>{isEs ? 'Lote:' : 'Batch:'}</span>
                          <strong style={{ color: '#334155' }}>🏷️ {currentItem.batchCode}</strong>
                          {isRealVerifiedBatch ? (
                            <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '1px 5px', borderRadius: '4px', fontSize: '0.62rem', fontWeight: 750 }}>
                              ✓ {isEs ? 'Verificado' : 'Verified'}
                            </span>
                          ) : (
                            <span style={{ background: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe', padding: '1px 5px', borderRadius: '4px', fontSize: '0.62rem', fontWeight: 750 }}>
                              ⚡ {isEs ? 'Auto' : 'Auto'}
                            </span>
                          )}
                        </span>
                      </>
                    )}

                    <StatusBadge status={currentItem.approvalStatus || 'draft'} />

                    {/* Print Status & Reprint Index Badge */}
                    {modalPrintCount === 0 ? (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          color: '#64748b',
                          background: '#f1f5f9',
                          border: '1px solid #e2e8f0',
                          padding: '2px 7px',
                          borderRadius: '4px'
                        }}
                      >
                        ○ {isEs ? 'Sin imprimir' : 'Unprinted'}
                      </span>
                    ) : modalPrintCount === 1 ? (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          color: '#137333',
                          background: '#e6f4ea',
                          border: '1px solid #ceead6',
                          padding: '2px 7px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                        title={isEs ? 'Etiqueta original emitida (1 vez)' : 'Original label issued (1 time)'}
                      >
                        🖨️ {isEs ? 'Impresa (1×)' : 'Printed (1×)'}
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          color: '#9a3412',
                          background: '#fff7ed',
                          border: '1px solid #fed7aa',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          boxShadow: '0 1px 2px rgba(234, 88, 12, 0.08)'
                        }}
                        title={isEs ? `Aviso de Farmacia: Esta etiqueta ya se ha impreso ${modalPrintCount} veces (Reimpresión)` : `Pharmacy Alert: This label has already been printed ${modalPrintCount} times (Reprint #${modalPrintCount})`}
                      >
                        🔁 {isEs ? `Reimpresión #${modalPrintCount}` : `Reprint #${modalPrintCount}`}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Single Universal Segmented Formula Switcher (Shared by Label, Edit, and Refill) */}
              {labels.length >= 1 && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  overflowX: 'auto',
                  paddingTop: '8px',
                  borderTop: '1px solid #f1f5f9',
                  flexWrap: 'nowrap',
                }}>
                  <span style={{
                    fontSize: '0.67rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    color: '#64748b',
                    marginRight: '2px',
                    whiteSpace: 'nowrap',
                  }}>
                    {isEs ? 'Fórmula / Parte:' : 'Formula / Part:'}
                  </span>

                  {labels.map((lbl, idx) => {
                    if (!lbl || typeof lbl !== 'object') return null;
                    const isSelected = idx === selectedProductIdx;
                    const phaseNum = lbl.phaseNumber || (idx + 1);
                    const title = lbl.productTitle || lbl.productName || `Formula ${idx + 1}`;
                    const vol = lbl.volume ? lbl.volume : '';

                    return (
                      <button
                        key={lbl.id || idx}
                        type="button"
                        onClick={() => handleSelectProduct(idx)}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          padding: '5px 12px',
                          borderRadius: '6px',
                          fontSize: '0.75rem',
                          fontWeight: isSelected ? 800 : 600,
                          background: isSelected ? '#003666' : '#ffffff',
                          color: isSelected ? '#ffffff' : '#334155',
                          border: isSelected ? '1.5px solid #003666' : '1px solid #cbd5e1',
                          cursor: 'pointer',
                          whiteSpace: 'nowrap',
                          transition: 'all 0.15s ease',
                          boxShadow: isSelected ? '0 1px 3px rgba(0,54,102,0.2)' : 'none',
                          flexShrink: 0,
                        }}
                      >
                        <span style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '50%',
                          background: isSelected ? 'rgba(255,255,255,0.25)' : '#e0f2fe',
                          color: isSelected ? '#ffffff' : '#0369a1',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.66rem',
                          fontWeight: 800,
                        }}>
                          {phaseNum}
                        </span>
                        <span>{title}</span>
                        {/* Micro-indicator per part */}
                        {(() => {
                          const pKey = `part-${idx}`;
                          const pCnt = modalPartCounts[pKey]?.count || 0;
                          if (pCnt > 1) {
                            return (
                              <span
                                style={{
                                  fontSize: '0.62rem',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  background: isSelected ? 'rgba(255,255,255,0.28)' : '#fff7ed',
                                  color: isSelected ? '#ffffff' : '#c2410c',
                                  fontWeight: 800,
                                  border: isSelected ? 'none' : '1px solid #fed7aa',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '2px'
                                }}
                                title={isEs ? `Esta parte se ha emitido ${pCnt} veces` : `This part has been printed ${pCnt} times`}
                              >
                                🔁 {pCnt}×
                              </span>
                            );
                          }
                          if (pCnt === 1) {
                            return (
                              <span
                                style={{
                                  fontSize: '0.62rem',
                                  padding: '1px 5px',
                                  borderRadius: '4px',
                                  background: isSelected ? 'rgba(255,255,255,0.25)' : '#e6f4ea',
                                  color: isSelected ? '#ffffff' : '#137333',
                                  fontWeight: 700,
                                  border: isSelected ? 'none' : '1px solid #ceead6',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '2px'
                                }}
                                title={isEs ? 'Esta parte ya ha sido impresa 1 vez' : 'This part was printed 1 time'}
                              >
                                ✓ 1×
                              </span>
                            );
                          }
                          return (
                            <span
                              style={{
                                fontSize: '0.62rem',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                background: isSelected ? 'rgba(255,255,255,0.15)' : '#f1f5f9',
                                color: isSelected ? '#ffffff' : '#94a3b8',
                                fontWeight: 500,
                                border: isSelected ? 'none' : '1px solid #e2e8f0'
                              }}
                              title={isEs ? 'Esta parte aún no ha sido impresa' : 'This part has not been printed yet'}
                            >
                              ○
                            </span>
                          );
                        })()}
                        {vol && (
                          <span style={{
                            fontSize: '0.68rem',
                            opacity: isSelected ? 0.9 : 0.7,
                            padding: '0 4px',
                            borderRadius: '3px',
                            background: isSelected ? 'rgba(255,255,255,0.15)' : '#f1f5f9',
                          }}>
                            {vol}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {modalMainTab === 'refill' ? (
            <div style={{ padding: '4px 0', width: '100%' }}>
              <RefillFormulaWorkbench
                sourceRx={sourceRx || currentItem?.rawRx || currentItem}
                labels={labels}
                isEs={isEs}
                onRefillCreated={(newRx, newRxId) => {
                  if (onPrescriptionUpdated) {
                    onPrescriptionUpdated(newRx, newRxId);
                  }
                  setModalMainTab('label');
                }}
                onCancel={() => setModalMainTab('label')}
              />
            </div>
          ) : (modalMainTab === 'label' || modalMainTab === 'edit') ? (
            <>
              {pendingPartSwitchIdx !== null && (
                <div className="gcp-dirty-guard-banner" role="alert">
                  <span>
                    ⚠️ {isEs
                      ? `Tienes cambios sin guardar en Parte ${selectedProductIdx + 1}. ¿Qué deseas hacer antes de pasar a Parte ${pendingPartSwitchIdx + 1}?`
                      : `You have unsaved changes in Part ${selectedProductIdx + 1}. What would you like to do before switching to Part ${pendingPartSwitchIdx + 1}?`}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="gcp-btn-primary"
                      disabled={isSavingToFirebase}
                      onClick={async () => {
                        const targetIdx = pendingPartSwitchIdx;
                        const ok = await handleSaveToFirebase();
                        if (ok) commitSelectProduct(targetIdx);
                      }}
                      style={{ minHeight: '34px', padding: '4px 12px', fontSize: '0.75rem' }}
                    >
                      {isEs ? 'Guardar y cambiar' : 'Save & Switch'}
                    </button>
                    <button
                      type="button"
                      className="gcp-btn-secondary"
                      onClick={() => {
                        const targetIdx = pendingPartSwitchIdx;
                        handleResetOriginal();
                        commitSelectProduct(targetIdx);
                      }}
                      style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.75rem' }}
                    >
                      {isEs ? 'Descartar y cambiar' : 'Discard & Switch'}
                    </button>
                    <button
                      type="button"
                      className="gcp-btn-secondary"
                      onClick={() => setPendingPartSwitchIdx(null)}
                      style={{ minHeight: '34px', padding: '4px 10px', fontSize: '0.75rem' }}
                    >
                      {isEs ? 'Cancelar' : 'Cancel'}
                    </button>
                  </div>
                </div>
              )}

              <LabelsStepSelector
                isEs={isEs}
                fulfillmentMode={fulfillmentMode}
                activeVariant={activeVariant}
                hideShippingLabel={hideShippingLabel}
                showPrintSettings={showPrintSettings}
                isEditing={isEditing}
                canEdit={!readOnly}
                isDirty={isCurrentPartDirty}
                dimensions={dimensions}
                onSelectDelivery={() => {
                  setFulfillmentMode('internal');
                  if (activeVariant === 'shipping') setActiveVariant('backQr');
                }}
                onSelectShipping={() => {
                  setFulfillmentMode('internal');
                  setActiveVariant('shipping');
                  if (!currentItem.shippingTitle) {
                    const defTitle = getLegacyLabelSuggestions(currentItem, labels)[0] || getCustomsFriendlySuggestions(currentItem, labels)[0];
                    if (defTitle) handleFieldChange('shippingTitle', defTitle);
                  }
                }}
                onSelectExternalSupplier={() => setFulfillmentMode('external_supplier')}
                onToggleEdit={(next) => setEditMode(next)}
                onToggleSettings={() => setShowPrintSettings((prev) => !prev)}
              />

              {activeVariant === 'shipping' && (
                <CustomsPackPanel
                  sourceRx={sourceRx}
                  currentItem={currentItem}
                  labels={labels}
                  isEs={isEs}
                />
              )}

              {fulfillmentMode === 'external_supplier' ? (
                <ExternalFulfillmentRefillCard
                  prescription={sourceRx || currentItem?.rawRx || currentItem}
                  labelData={currentItem}
                  isEs={isEs}
                  onSwitchToInternalLabel={() => setFulfillmentMode('internal')}
                />
              ) : (
                <>
          {/* Progressive Disclosure: Google Cloud Compact Controls Toolbar */}
          {showPrintSettings && (
          <div className="gcp-controls-toolbar">
            {/* Top Row: Configuration Selectors + Active Output Resolution Badge */}
            <div className="gcp-toolbar-row-top">
              <div className="gcp-toolbar-group">
                {/* Field 1: Label Variant (Type) */}
                <div className="gcp-toolbar-control">
                  <label htmlFor="gcp-label-variant" className="gcp-toolbar-label">
                    {isEs ? 'Tipo:' : 'Label:'}
                  </label>
                  <select
                    id="gcp-label-variant"
                    value={activeVariant}
                    onChange={(e) => setActiveVariant(e.target.value)}
                    className="gcp-toolbar-select"
                  >
                    <option value="backQr">{isEs ? 'Reverso con QR (Trazabilidad)' : 'Back Label with QR (Traceability)'}</option>
                    <option value="backDualQr">{isEs ? 'Reverso Dual QR (Refill + Producto)' : 'Back Dual QR (Refill + Product)'}</option>
                    <option value="front">{isEs ? 'Frontal Estándar' : 'Front Label (Standard)'}</option>
                    <option value="frontWithQr">{isEs ? 'Frontal con Micro-QR' : 'Front Label with Micro-QR'}</option>
                    <option value="shipping">{isEs ? '📦 Etiqueta de Envío (Aduanas)' : '📦 Shipping Label (Customs-Safe)'}</option>
                  </select>
                </div>

                {/* Field 2: Label Size / Format */}
                <div className="gcp-toolbar-control">
                  <label htmlFor="gcp-label-size" className="gcp-toolbar-label">
                    {isEs ? 'Medida:' : 'Size:'}
                  </label>
                  <select
                    id="gcp-label-size"
                    value={selectedPreset}
                    onChange={(e) => {
                      const p = PRESETS.find(x => x.id === e.target.value);
                      if (p) handleSelectPreset(p);
                    }}
                    className="gcp-toolbar-select"
                  >
                    {PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} ({p.sub})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Custom mm Inputs if Custom is selected */}
                {selectedPreset === 'custom' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <span style={{ fontSize: '0.70rem', color: '#5f6368' }}>W:</span>
                      <input
                        type="number"
                        min="25"
                        max="250"
                        value={customWidth}
                        onChange={(e) => handleCustomWidthChange(e.target.value)}
                        style={{
                          width: '42px',
                          height: 28,
                          padding: '0 3px',
                          fontSize: '0.76rem',
                          border: '1px solid #dadce0',
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontWeight: 600
                        }}
                      />
                    </div>
                    <span style={{ fontSize: '0.70rem', color: '#94a3b8' }}>×</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      <span style={{ fontSize: '0.70rem', color: '#5f6368' }}>H:</span>
                      <input
                        type="number"
                        min="20"
                        max="200"
                        value={customHeight}
                        onChange={(e) => handleCustomHeightChange(e.target.value)}
                        style={{
                          width: '42px',
                          height: 28,
                          padding: '0 3px',
                          fontSize: '0.76rem',
                          border: '1px solid #dadce0',
                          borderRadius: '4px',
                          textAlign: 'center',
                          fontWeight: 600
                        }}
                      />
                    </div>
                    <span style={{ fontSize: '0.70rem', color: '#5f6368', fontWeight: 600 }}>mm</span>
                  </div>
                )}

                {/* Field 3: Print Resolution / DPI */}
                <div className="gcp-toolbar-control">
                  <label htmlFor="gcp-label-dpi" className="gcp-toolbar-label">
                    DPI:
                  </label>
                  <select
                    id="gcp-label-dpi"
                    value={dpi}
                    onChange={(e) => setDpi(Number(e.target.value))}
                    className="gcp-toolbar-select"
                  >
                    <option value={300}>300 DPI (Standard)</option>
                    <option value={600}>600 DPI (Micro-Print)</option>
                    <option value={1200}>1200 DPI (Ultra HD)</option>
                  </select>
                </div>

                {/* Field 3b: Palette & Contrast Mode (Thermal Monochrome vs Screen Color) */}
                <div className="gcp-toolbar-control">
                  <label htmlFor="gcp-label-colormode" className="gcp-toolbar-label">
                    {isEs ? 'Paleta:' : 'Palette:'}
                  </label>
                  <select
                    id="gcp-label-colormode"
                    value={colorMode}
                    onChange={(e) => setColorMode(e.target.value)}
                    className="gcp-toolbar-select"
                  >
                    <option value="monochrome">{isEs ? '🖨️ Térmica / Grises (Alto Contraste)' : '🖨️ Thermal / Grayscale (High Contrast)'}</option>
                    <option value="color">{isEs ? '🎨 Color Pantalla (Azul / Ámbar)' : '🎨 Screen Color (Blue / Amber)'}</option>
                  </select>
                </div>

                {/* Posology Font Weight Toggle (Bold vs Compact Normal) */}
                <div className="gcp-toolbar-control">
                  <label htmlFor="gcp-label-posologyweight" className="gcp-toolbar-label">
                    {isEs ? 'Posología:' : 'Posology:'}
                  </label>
                  <select
                    id="gcp-label-posologyweight"
                    value={boldPosology ? 'bold' : 'normal'}
                    onChange={(e) => setBoldPosology(e.target.value === 'bold')}
                    className="gcp-toolbar-select"
                    title={isEs ? 'Cambiar grosor de fuente de la posología para ahorrar espacio' : 'Toggle posology font weight to save vertical space'}
                  >
                    <option value="bold">{isEs ? 'Negrita (Estándar)' : 'Bold (Standard)'}</option>
                    <option value="normal">{isEs ? 'Normal / Compacto (Ahorra Espacio)' : 'Normal / Compact (Save Space)'}</option>
                  </select>
                </div>

                {/* Field 4: Export Format Selector (PDF / PNG / MD) */}
                <div className="gcp-toolbar-control">
                  <label htmlFor="gcp-label-format" className="gcp-toolbar-label">
                    {isEs ? 'Formato:' : 'Format:'}
                  </label>
                  <select
                    id="gcp-label-format"
                    value={exportFormat}
                    onChange={(e) => setExportFormat(e.target.value)}
                    className="gcp-toolbar-select"
                  >
                    <option value="png">{isEs ? `PNG (Imagen HD · ${dpi} DPI)` : `PNG (HD Graphic · ${dpi} DPI)`}</option>
                    <option value="pdf">{isEs ? `PDF (Esta Etiqueta · ${dimensions.widthMm}×${dimensions.heightMm}mm)` : `PDF (Current Label · ${dimensions.widthMm}×${dimensions.heightMm}mm)`}</option>
                    {labels.length >= 1 && (
                      <>
                        <option value="pdf_all">{isEs ? `PDF (Todas · ${labels.length} Etiquetas)` : `PDF (All ${labels.length} Labels)`}</option>
                        <option value="pdf_a4">{isEs ? `Hoja A4 (10 por hoja · 2×5 Grid)` : `A4 Sheet (10 per page · 2×5 Grid)`}</option>
                      </>
                    )}
                    <option value="zip">{isEs ? `Paquete ZIP (Delivery + Shipping · ${labels.length > 1 ? 'todas las partes' : 'esta etiqueta'})` : `ZIP Package (Delivery + Shipping · ${labels.length > 1 ? 'all parts' : 'this label'})`}</option>
                    <option value="md">Markdown (.md)</option>
                  </select>
                </div>

                {/* Field 5: Cut Guides (✂) Print & Layout Setting */}
                <div className="gcp-toolbar-control">
                  <label htmlFor="gcp-label-guides" className="gcp-toolbar-label">
                    {isEs ? 'Guías:' : 'Guides:'}
                  </label>
                  <button
                    type="button"
                    id="gcp-label-guides"
                    onClick={() => setShowCutGuides(prev => !prev)}
                    className="gcp-toolbar-btn"
                    style={{
                      height: 32,
                      padding: '0 10px',
                      border: showCutGuides ? '1px solid #1a73e8' : '1px solid #dadce0',
                      background: showCutGuides ? '#e8f0fe' : '#ffffff',
                      color: showCutGuides ? '#1a73e8' : '#5f6368',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontWeight: 600,
                      borderRadius: '4px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title={showCutGuides
                      ? (isEs ? 'Guías de corte: ACTIVADAS (imprime líneas punteadas de tijera y recorte)' : 'Cut Guides: ON (scissor crop lines & trim marks visible)')
                      : (isEs ? 'Guías de corte: DESACTIVADAS (etiqueta limpia sin marcas de corte)' : 'Cut Guides: OFF (clean label without cut marks)')
                    }
                  >
                    <span style={{ fontSize: '0.88rem' }}>✂</span>
                    <span style={{
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      letterSpacing: '0.03em',
                      color: showCutGuides ? '#1a73e8' : '#70757a'
                    }}>
                      {showCutGuides ? (isEs ? 'ON (Activas)' : 'ON') : (isEs ? 'OFF (Inactivas)' : 'OFF')}
                    </span>
                    <span style={{
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: showCutGuides ? '#1a73e8' : '#dadce0',
                      display: 'inline-block',
                      boxShadow: showCutGuides ? '0 0 0 2px rgba(26,115,232,0.25)' : 'none'
                    }} />
                  </button>
                </div>
              </div>
            </div>
          </div>
          )}

          {/* Single-Task Workspace: Show ONLY Editor OR ONLY Preview (never 3 panels at once) */}
          <div style={{ width: '100%', maxWidth: '960px', margin: '0 auto' }}>
          {isEditing ? (
            <div
              ref={editorPanelRef}
              style={{
                width: '100%',
                maxWidth: '960px',
                margin: '0 auto',
                background: '#ffffff',
                border: '1px solid #1a73e8',
                borderRadius: '8px',
                boxShadow: '0 4px 12px rgba(26,115,232,0.12)',
                overflow: 'clip',
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                flexShrink: 0,
                marginBottom: '6px'
              }}
            >
              {/* Editor Header Bar with Clear Active Label Context, Tabs & Actions */}
              <div className="gcp-editor-header-bar">
                <div className="gcp-editor-tabs-wrap" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      background: '#1a73e8',
                      color: '#ffffff',
                      fontSize: '0.72rem',
                      fontWeight: 800,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Edit3 size={12} />
                    <span>
                      {activeVariant === 'shipping'
                        ? (isEs ? 'Editando: 2. Shipping (Hair)' : 'Editing: 2. Shipping (Hair)')
                        : (isEs ? 'Editando: 1. Delivery (Clínica)' : 'Editing: 1. Delivery (Client)')}
                    </span>
                  </span>
                  {!externalEditorTab && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditorTab('fields')}
                        className={`gcp-editor-tab-btn ${editorTab === 'fields' ? 'active' : ''}`}
                      >
                        <Edit3 size={13} />
                        <span>{isEs ? 'Campos' : 'Fields'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorTab('markdown')}
                        className={`gcp-editor-tab-btn ${editorTab === 'markdown' ? 'active' : ''}`}
                      >
                        <FileText size={13} />
                        <span>Markdown (.md)</span>
                      </button>
                    </>
                  )}

                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginLeft: '4px' }}>
                    <StatusBadge status={currentItem.approvalStatus || 'draft'} />

                    {/* Print Status & Reprint Index Badge */}
                    {modalPrintCount === 0 ? (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          color: '#64748b',
                          background: '#f1f5f9',
                          border: '1px solid #e2e8f0',
                          padding: '2px 7px',
                          borderRadius: '4px',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        ○ {isEs ? 'Sin imprimir' : 'Unprinted'}
                      </span>
                    ) : modalPrintCount === 1 ? (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          color: '#137333',
                          background: '#e6f4ea',
                          border: '1px solid #ceead6',
                          padding: '2px 7px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          whiteSpace: 'nowrap'
                        }}
                        title={isEs ? 'Etiqueta original emitida (1 vez)' : 'Original label issued (1 time)'}
                      >
                        🖨️ {isEs ? 'Impresa (1×)' : 'Printed (1×)'}
                      </span>
                    ) : (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          color: '#9a3412',
                          background: '#fff7ed',
                          border: '1px solid #fed7aa',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          whiteSpace: 'nowrap',
                          boxShadow: '0 1px 2px rgba(234, 88, 12, 0.08)'
                        }}
                        title={isEs ? `Aviso de Farmacia: Esta etiqueta ya se ha impreso ${modalPrintCount} veces (Reimpresión)` : `Pharmacy Alert: This label has already been printed ${modalPrintCount} times (Reprint #${modalPrintCount})`}
                      >
                        🔁 {isEs ? `Reimpresión #${modalPrintCount}` : `Reprint #${modalPrintCount}`}
                      </span>
                    )}
                    <span style={{ fontSize: '0.70rem', color: '#5f6368', fontWeight: 700, whiteSpace: 'nowrap' }}>
                      v{currentItem.version || 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (!saveSecurity.canApprove || isSavingToFirebase) return;
                        const next = currentItem.approvalStatus === 'approved' ? 'draft' : 'approved';
                        handleFieldChange('approvalStatus', next);
                        handleSaveToFirebase(next);
                      }}
                      disabled={!saveSecurity.canApprove || isSavingToFirebase}
                      aria-disabled={!saveSecurity.canApprove || isSavingToFirebase}
                      className="gcp-btn-secondary"
                      style={{
                        padding: '3px 9px',
                        minHeight: '28px',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                        cursor: !saveSecurity.canApprove || isSavingToFirebase ? 'not-allowed' : 'pointer',
                        opacity: !saveSecurity.canApprove || isSavingToFirebase ? 0.45 : 1,
                      }}
                      title={saveSecurity.approveReason}
                    >
                      {currentItem.approvalStatus === 'approved'
                        ? (isEs ? '↺ Revertir a Borrador' : '↺ Revert to Draft')
                        : (isEs ? '✓ Aprobar Etiqueta' : '✓ Approve Label')}
                    </button>
                    {labels.length > 1 && selectedProductIdx < labels.length - 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          if (saveSecurity.canApprove && !isSavingToFirebase && currentItem.approvalStatus !== 'approved') {
                            handleFieldChange('approvalStatus', 'approved');
                            handleSaveToFirebase('approved');
                          }
                          setSelectedProductIdx((idx) => Math.min(labels.length - 1, idx + 1));
                        }}
                        disabled={isSavingToFirebase}
                        className="gcp-btn-primary"
                        style={{
                          padding: '3px 10px',
                          minHeight: '28px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                          cursor: isSavingToFirebase ? 'not-allowed' : 'pointer'
                        }}
                        title={isEs ? 'Aprobar esta parte y pasar a la siguiente' : 'Approve this part and advance to next'}
                      >
                        {isEs ? '✓ Aprobar y Siguiente →' : '✓ Approve & Next →'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Editor Aux Action Buttons: Download .md, Reset (Save lives in unified bottom bar) */}
                <div className="gcp-editor-actions-wrap" style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  {!saveSecurity.canSave ? (
                    <div style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      padding: '4px 8px',
                      background: '#fef2f2',
                      border: '1px solid #fecaca',
                      borderRadius: '5px',
                      fontSize: '0.70rem',
                      color: '#991b1b',
                      lineHeight: 1.2
                    }}>
                      <ShieldAlert size={12} color="#dc2626" style={{ flexShrink: 0 }} />
                      <span>{saveSecurity.reason}</span>
                    </div>
                  ) : (
                    <span style={{ fontSize: '0.70rem', color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Info size={12} color="#64748b" style={{ flexShrink: 0 }} />
                      <span>
                        {isEs
                          ? 'Sincronizado con prescripción maestra'
                          : 'Syncs with master prescription'}
                      </span>
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="gcp-editor-aux-btn"
                    title={isEs ? 'Descargar monografía en formato Markdown' : 'Download monograph in Markdown format'}
                  >
                    <Download size={13} />
                    <span>{isEs ? 'Descargar .md' : 'Download .md'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleResetOriginal}
                    className="gcp-editor-reset-btn"
                    title={isEs ? 'Restablecer datos originales de la prescripción' : 'Reset to original prescription data'}
                  >
                    <RotateCcw size={13} />
                    <span>{isEs ? 'Restablecer' : 'Reset'}</span>
                  </button>
                </div>
              </div>

              {/* Status Message / Error if any */}
              {firebaseSaveError && (
                <div style={{ padding: '6px 12px', background: '#fce8e6', color: '#c5221f', fontSize: '0.72rem', fontWeight: 600, borderBottom: '1px solid #fad2cf' }}>
                  ⚠️ {firebaseSaveError}
                </div>
              )}

              {/* Tab Body */}
              <div className="gcp-editor-container">
                {hasFontAlarm && (
                  <div style={{ margin: '8px 12px 0', padding: '10px 14px', borderRadius: '8px', background: '#fef2f2', border: '1px solid #f87171', color: '#991b1b', display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.78rem' }}>
                    <AlertTriangle size={18} style={{ color: '#dc2626', flexShrink: 0, marginTop: '1px' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 800 }}>
                        {isEs ? `⚠️ Alarma de Legibilidad Física (< ${legalThreshold} pt)` : `⚠️ Optical Legibility Alarm (< ${legalThreshold} pt)`}
                      </div>
                      <div style={{ marginTop: '2px', lineHeight: 1.4, color: '#7f1d1d' }}>
                        {isEs
                          ? (dimensions.widthMm < 100
                              ? `Al imprimir a ${dimensions.widthMm}×${dimensions.heightMm} mm, algunos textos clínicos quedan en ${minPatientPt} pt (< ${legalThreshold} pt normativo). Te recomendamos usar un formato más ancho (100×50 mm) o acortar el texto para asegurar una lectura perfecta.`
                              : `El texto clínico es especialmente extenso para esta etiqueta (${minPatientPt} pt). Te recomendamos resumir las instrucciones o ingredientes para mantener una lectura óptima.`)
                          : (dimensions.widthMm < 100
                              ? `When printed at ${dimensions.widthMm}×${dimensions.heightMm} mm, clinical typography drops to ${minPatientPt} pt (< ${legalThreshold} pt regulatory threshold). Consider selecting a wider label (100×50 mm) or condensing text for clear readability.`
                              : `The clinical text is unusually dense for this label (${minPatientPt} pt). Consider condensing the directions or ingredients text for optimal readability.`)}
                      </div>
                      {dimensions.widthMm < 100 && (
                        <div style={{ marginTop: '8px' }}>
                          <button
                            type="button"
                            onClick={() => handleSelectPreset({ id: '100x50', w: 100, h: 50 })}
                            style={{
                              padding: '4px 10px',
                              background: '#dc2626',
                              color: '#ffffff',
                              border: 'none',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '0.74rem',
                              cursor: 'pointer'
                            }}
                          >
                            {isEs ? 'Cambiar a 100 × 50 mm (≥ 6.0 pt)' : 'Switch to 100 × 50 mm (≥ 6.0 pt)'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {editorTab === 'fields' ? (
                  <div className="gcp-editor-fields-grid">
                    {/* Patient Name field */}

                    {/* Row 1: Patient Name (Algolia) | Dispensing Batch (Delivery only) | Net Quantity (Tabulated) */}
                    <div className={`${activeVariant === 'shipping' ? 'gcp-col-6' : 'gcp-col-5'} gcp-field-wrap`} style={{ position: 'relative' }}>
                      <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span>{isEs ? 'Nombre Paciente' : 'Patient Name'}</span>
                          <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                        </div>
                        {patientPt < legalThreshold && (
                          <FontLegibilityPill pt={patientPt} isEs={isEs} compact={true} threshold={legalThreshold} />
                        )}
                      </label>
                      <input
                        type="text"
                        value={currentItem.patientName || currentItem.patient?.name || ''}
                        onChange={(e) => handlePatientSearchChange(e.target.value)}
                        onBlur={() => setTimeout(() => setShowPatientSuggestions(false), 180)}
                        className="gcp-form-input"
                        placeholder="Search patient via Algolia or type..."
                      />
                      {showPatientSuggestions && patientSuggestions.length > 0 && (
                        <div style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          top: '100%',
                          marginTop: '4px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          boxShadow: '0 10px 24px rgba(15,23,42,0.14)',
                          zIndex: 60,
                          padding: '4px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '2px'
                        }}>
                          {patientSuggestions.map((s) => (
                            <button
                              key={s.name}
                              type="button"
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                handleFieldChange('patientName', s.name);
                                setShowPatientSuggestions(false);
                              }}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '7px 10px',
                                minHeight: '36px',
                                border: 'none',
                                borderRadius: '6px',
                                background: 'transparent',
                                textAlign: 'left',
                                cursor: 'pointer',
                                fontSize: '0.78rem',
                                color: '#0f172a'
                              }}
                            >
                              <span style={{ fontWeight: 650 }}>{s.name}</span>
                              <span style={{ fontSize: '0.68rem', color: '#64748b' }}>{s.sub}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {activeVariant !== 'shipping' && (
                    <div className="gcp-col-4 gcp-field-wrap">
                      <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'nowrap', gap: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                          <span>{isEs ? 'Lote' : 'Batch'}</span>
                          <span style={{ color: '#dc2626', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                          {isRealVerifiedBatch ? (
                            <span style={{ background: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0', padding: '1px 5px', borderRadius: '4px', fontSize: '0.62rem', fontWeight: 750 }} title={isEs ? 'Lote verificado y trazable en base de datos oficial' : 'Verified and traceable lot from official database'}>
                              ✓ {isEs ? 'Verif.' : 'Verified'}
                            </span>
                          ) : null}
                        </div>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                          {realDbBatch && currentBatch !== realDbBatch && (
                            <button
                              type="button"
                              onClick={() => handleFieldChange('batchCode', realDbBatch)}
                              style={{
                                border: '1px solid #cbd5e1',
                                background: '#ffffff',
                                color: '#334155',
                                borderRadius: '4px',
                                fontSize: '0.62rem',
                                fontWeight: 600,
                                padding: '1px 5px',
                                cursor: 'pointer'
                              }}
                              title={isEs ? `Restaurar lote oficial (${realDbBatch})` : `Restore official lot (${realDbBatch})`}
                            >
                              ↺ {isEs ? 'Real' : 'Real'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const newLot = generateAutoLot(currentItem.fileNumber || currentItem.rxCode || currentItem.code);
                              handleFieldChange('batchCode', newLot);
                            }}
                            style={{
                              border: '1px solid #cbd5e1',
                              background: '#f8fafc',
                              color: '#334155',
                              borderRadius: '4px',
                              fontSize: '0.62rem',
                              fontWeight: 600,
                              padding: '1px 6px',
                              cursor: 'pointer'
                            }}
                            title={isEs ? 'Generar código de lote estandarizado GMP con fecha de hoy' : 'Generate standardized GMP batch code with today date'}
                          >
                            ⚡ {isEs ? 'Auto' : 'Auto LOT'}
                          </button>
                        </div>
                      </label>
                      <input
                        type="text"
                        value={currentItem.batchCode || currentItem.lote || currentItem.fileNumber || ''}
                        onChange={(e) => handleFieldChange('batchCode', e.target.value)}
                        className="gcp-form-input"
                        style={{
                          borderColor: !isBatchFormatValid ? '#f87171' : isRealVerifiedBatch ? '#86efac' : '#dadce0',
                          background: !isBatchFormatValid ? '#fff5f5' : '#ffffff'
                        }}
                        placeholder="PHARM-2026-..."
                      />
                      {!isBatchFormatValid && (
                        <span style={{ fontSize: '0.65rem', color: '#dc2626', fontWeight: 600, marginTop: '2px', display: 'block' }}>
                          ⚠️ {isEs ? 'El lote debe tener al menos 6 caracteres (GMP standard)' : 'Batch must have at least 6 chars (GMP standard)'}
                        </span>
                      )}
                    </div>
                    )}

                    {(() => {
                      const netQtyPresets = [
                        '3 mL',
                        '5 mL',
                        '10 mL',
                        '15 mL',
                        '30 mL',
                        '60 mL',
                        '90 mL',
                        '100 mL',
                        '250 mL',
                        '30 Caps',
                        '60 Caps',
                        '90 Caps',
                        '120 Caps',
                        '180 Caps',
                        '270 Caps',
                        '30 Tabs'
                      ];
                      const curVol = currentItem.volume || currentItem.size || currentItem.netContent || '10 mL';
                      const isPresetVol = netQtyPresets.includes(curVol);
                      return (
                        <div className={`${activeVariant === 'shipping' ? 'gcp-col-6' : 'gcp-col-3'} gcp-field-wrap`}>
                          <label className="gcp-form-label" htmlFor="gcp-net-qty-select">
                            <span>{isEs ? 'Cantidad Neta' : 'Net Quantity'}</span>
                            <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                          </label>
                          <select
                            id="gcp-net-qty-select"
                            value={isPresetVol ? curVol : '__custom__'}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val !== '__custom__') {
                                handleFieldChange('volume', val);
                              } else if (isPresetVol) {
                                handleFieldChange('volume', '');
                              }
                            }}
                            className="gcp-form-input"
                            style={{ cursor: 'pointer' }}
                          >
                            {netQtyPresets.map((qPreset) => (
                              <option key={qPreset} value={qPreset}>
                                {qPreset}
                              </option>
                            ))}
                            <option value="__custom__">
                              {isPresetVol
                                ? (isEs ? 'Personalizado…' : 'Custom…')
                                : `${curVol || (isEs ? 'Personalizado' : 'Custom')}`}
                            </option>
                          </select>
                          {!isPresetVol && (
                            <input
                              type="text"
                              value={curVol}
                              onChange={(e) => handleFieldChange('volume', e.target.value)}
                              className="gcp-form-input"
                              style={{ marginTop: '6px' }}
                              placeholder="e.g. 45 mL"
                            />
                          )}
                        </div>
                      );
                    })()}

                    {/* Row 1.4: Destination Country & GCC Hormone Labeling Rule (Delivery only) */}
                    {activeVariant !== 'shipping' && (() => {
                      const currentCountry = detectDestinationCountry({
                        ...sourceRx,
                        ...currentItem,
                      });
                      const isHormone = isHormonalTransdermalCream(currentItem);
                      const isMasked = shouldMaskHormoneIngredientsForDestination({
                        ...sourceRx,
                        ...currentItem,
                        destinationCountry: currentCountry,
                      });
                      return (
                        <div className="gcp-col-12" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '7px 12px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#334155' }}>
                              {isEs ? 'País de destino (Regla de etiqueta):' : 'Destination Country (Label Rule):'}
                            </span>
                            <select
                              aria-label={isEs ? 'País de destino' : 'Destination Country'}
                              value={currentCountry}
                              onChange={(e) => {
                                const nextCountry = e.target.value;
                                setEditedOverrides((prev) => {
                                  const base = prev[selectedProductIdx] || labels[selectedProductIdx] || {};
                                  const nextItem = {
                                    ...base,
                                    country: nextCountry,
                                    destinationCountry: nextCountry,
                                  };
                                  nextItem.labelMarkdown = labelToMarkdown(nextItem);
                                  return { ...prev, [selectedProductIdx]: nextItem };
                                });
                              }}
                              className="gcp-form-input"
                              style={{ width: 'auto', minWidth: '170px', height: '30px', padding: '0 8px', fontSize: '0.76rem', cursor: 'pointer' }}
                            >
                              {DESTINATION_COUNTRY_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {isEs ? opt.labelEs : opt.labelEn}
                                </option>
                              ))}
                            </select>
                          </div>
                          {isHormone && (
                            <span style={{
                              fontSize: '0.67rem',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              background: isMasked ? '#fffbeb' : '#f0fdf4',
                              color: isMasked ? '#b45309' : '#15803d',
                              border: `1px solid ${isMasked ? '#fcd34d' : '#86efac'}`
                            }}>
                              {isMasked
                                ? (isEs ? 'Hormona GCC (Kuwait/KSA): Fórmula general' : 'Hormone GCC (Kuwait/KSA): General Formula')
                                : (isEs ? 'Hormona UAE: Ingredientes reales' : 'Hormone UAE: Full Hormone APIs')}
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    {/* Row 1.5: Header Timing Badge (Delivery only — never emit PART X OF Y) */}
                    {activeVariant !== 'shipping' && (() => {
                      const stripPartPrefix = (val) =>
                        String(val || '')
                          .replace(/\b(?:part|parte)\s*\d+(?:\s*(?:\/|of|de)\s*\d+)?\s*(?:·|:|-|\|)?\s*/gi, '')
                          .trim();
                      const autoBadge = stripPartPrefix(computeDefaultHeaderBadge(currentItem, selectedProductIdx, labels.length));
                      const isBadgeVisible = currentItem.showHeaderBadge !== false;
                      const currentBadgeVal = typeof currentItem.customHeaderBadge === 'string'
                        ? stripPartPrefix(currentItem.customHeaderBadge)
                        : autoBadge;
                      const quickTimings = [
                        { label: '🌙 NIGHT / BEDTIME', value: '🌙 NIGHT / BEDTIME' },
                        { label: '☀️ MORNING', value: '☀️ MORNING' },
                        { label: '🌅 EVENING', value: '🌅 EVENING' },
                        { label: '1-2×/WK · PRE-WASH', value: '1-2×/WK · PRE-WASH' },
                        { label: 'ONCE DAILY', value: 'ONCE DAILY' },
                      ];

                      return (
                        <details className="gcp-col-12" style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '8px 12px' }}>
                          <summary style={{ cursor: 'pointer', fontSize: '0.73rem', fontWeight: 700, color: '#334155', display: 'flex', alignItems: 'center', justifyContent: 'space-between', userSelect: 'none' }}>
                            <span>
                              {isEs ? '▸ Insignia Superior (Horario)' : '▸ Top Header Badge (Timing)'}
                            </span>
                            <span style={{
                              fontSize: '0.65rem',
                              fontWeight: 700,
                              padding: '1px 7px',
                              borderRadius: '999px',
                              background: isBadgeVisible && currentBadgeVal ? '#dcfce7' : '#f1f5f9',
                              color: isBadgeVisible && currentBadgeVal ? '#166534' : '#475569',
                              border: `1px solid ${isBadgeVisible && currentBadgeVal ? '#86efac' : '#cbd5e1'}`
                            }}>
                              {isBadgeVisible && currentBadgeVal
                                ? (isEs ? 'Visible al imprimir' : 'Visible on print')
                                : (isEs ? 'Oculto' : 'Hidden')}
                            </span>
                          </summary>
                          <div className="gcp-field-wrap" style={{ marginTop: '8px' }}>
                            <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span>{isEs ? 'Insignia Superior (Cuándo tomar o aplicar)' : 'Top Header Badge (When to take or apply)'}</span>
                              </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  const nextShow = !isBadgeVisible;
                                  setEditedOverrides(prev => {
                                    const base = prev[selectedProductIdx] || labels[selectedProductIdx] || {};
                                    const nextItem = {
                                      ...base,
                                      showHeaderBadge: nextShow,
                                      customHeaderBadge: nextShow && !base.customHeaderBadge ? autoBadge : base.customHeaderBadge
                                    };
                                    nextItem.labelMarkdown = labelToMarkdown(nextItem);
                                    return { ...prev, [selectedProductIdx]: nextItem };
                                  });
                                }}
                                style={{
                                  border: `1px solid ${isBadgeVisible ? '#cbd5e1' : '#2563eb'}`,
                                  background: isBadgeVisible ? '#ffffff' : '#eff6ff',
                                  color: isBadgeVisible ? '#334155' : '#1d4ed8',
                                  borderRadius: '4px',
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  cursor: 'pointer'
                                }}
                              >
                                {isBadgeVisible
                                  ? (isEs ? '👁️ Ocultar al imprimir' : '👁️ Hide on print')
                                  : (isEs ? '👁️ Mostrar al imprimir' : '👁️ Show on print')}
                              </button>

                              {(isBadgeVisible && currentBadgeVal) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditedOverrides(prev => {
                                      const base = prev[selectedProductIdx] || labels[selectedProductIdx] || {};
                                      const nextItem = {
                                        ...base,
                                        showHeaderBadge: false,
                                        customHeaderBadge: ''
                                      };
                                      nextItem.labelMarkdown = labelToMarkdown(nextItem);
                                      return { ...prev, [selectedProductIdx]: nextItem };
                                    });
                                  }}
                                  style={{
                                    border: '1px solid #fca5a5',
                                    background: '#fef2f2',
                                    color: '#dc2626',
                                    borderRadius: '4px',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    padding: '3px 8px',
                                    cursor: 'pointer'
                                  }}
                                  title={isEs ? 'Anular y quitar este recuadro de la etiqueta impresa' : 'Clear and remove this badge from printed label'}
                                >
                                  {isEs ? 'Anular ×' : 'Clear ×'}
                                </button>
                              )}

                              {(typeof currentItem.customHeaderBadge === 'string' || currentItem.showHeaderBadge === false) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditedOverrides(prev => {
                                      const base = prev[selectedProductIdx] || labels[selectedProductIdx] || {};
                                      const nextItem = {
                                        ...base,
                                        showHeaderBadge: true,
                                        customHeaderBadge: null
                                      };
                                      nextItem.labelMarkdown = labelToMarkdown(nextItem);
                                      return { ...prev, [selectedProductIdx]: nextItem };
                                    });
                                  }}
                                  style={{
                                    border: '1px solid #bfdbfe',
                                    background: '#eff6ff',
                                    color: '#1d4ed8',
                                    borderRadius: '4px',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    padding: '3px 8px',
                                    cursor: 'pointer'
                                  }}
                                >
                                  {isEs ? '↺ Auto' : '↺ Auto'}
                                </button>
                              )}
                            </div>
                          </label>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <input
                              type="text"
                              value={isBadgeVisible ? currentBadgeVal : ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditedOverrides(prev => {
                                  const base = prev[selectedProductIdx] || labels[selectedProductIdx] || {};
                                  const nextItem = {
                                    ...base,
                                    customHeaderBadge: val,
                                    showHeaderBadge: Boolean(val.trim())
                                  };
                                  nextItem.labelMarkdown = labelToMarkdown(nextItem);
                                  return { ...prev, [selectedProductIdx]: nextItem };
                                });
                              }}
                              className="gcp-form-input"
                              style={{ flex: '1 1 260px', opacity: isBadgeVisible ? 1 : 0.65 }}
                              placeholder={isEs ? 'Sin insignia al imprimir (escribe ej. 🌙 NIGHT / BEDTIME)' : 'No badge on print (type e.g. 🌙 NIGHT / BEDTIME)'}
                            />
                            <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                              {quickTimings.map((qt) => (
                                <button
                                  key={qt.label}
                                  type="button"
                                  onClick={() => {
                                    setEditedOverrides(prev => {
                                      const base = prev[selectedProductIdx] || labels[selectedProductIdx] || {};
                                      const nextItem = {
                                        ...base,
                                        customHeaderBadge: qt.value,
                                        showHeaderBadge: true
                                      };
                                      nextItem.labelMarkdown = labelToMarkdown(nextItem);
                                      return { ...prev, [selectedProductIdx]: nextItem };
                                    });
                                  }}
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '5px',
                                    border: (isBadgeVisible && currentBadgeVal === qt.value) ? '1.5px solid #003666' : '1px solid #cbd5e1',
                                    background: (isBadgeVisible && currentBadgeVal === qt.value) ? '#003666' : '#ffffff',
                                    color: (isBadgeVisible && currentBadgeVal === qt.value) ? '#ffffff' : '#334155',
                                    fontSize: '0.68rem',
                                    fontWeight: 700,
                                    cursor: 'pointer'
                                  }}
                                >
                                  {qt.label}
                                </button>
                              ))}
                            </div>
                          </div>
                          </div>
                        </details>
                      );
                    })()}

                    {/* Row 2: Product Title / Formula (Delivery only) */}
                    {activeVariant !== 'shipping' && (
                    <div className="gcp-col-12 gcp-field-wrap" data-field-key="productTitle">
                      <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span>{isEs ? 'Título Producto / Fórmula' : 'Product Title / Formula'}</span>
                          <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                        </div>
                        {titlePt < legalThreshold && (
                          <FontLegibilityPill pt={titlePt} isEs={isEs} compact={true} threshold={legalThreshold} />
                        )}
                      </label>
                      <input
                        type="text"
                        value={currentItem.productTitle || currentItem.productName || ''}
                        onChange={(e) => handleFieldChange('productTitle', e.target.value)}
                        className="gcp-form-input"
                        placeholder="e.g. Phase 2: Metabolic & Lipid Optimization Evening Formula"
                      />
                    </div>
                    )}

                    {/* 1-Click Compact 1-Line Switch: Same as Delivery Label (Shipping variant only, off by default) */}
                    {activeVariant === 'shipping' && (
                      <div className="gcp-col-12 gcp-field-wrap" style={{ marginBottom: '2px' }}>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={shippingSameAsDelivery}
                          onClick={() => setShippingSameAsDelivery((prev) => !prev)}
                          style={{
                            width: '100%',
                            minHeight: '44px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '10px',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: shippingSameAsDelivery ? '1.5px solid #1a73e8' : '1px solid #dadce0',
                            background: shippingSameAsDelivery ? '#e8f0fe' : '#f8f9fa',
                            color: shippingSameAsDelivery ? '#174ea6' : '#3c4043',
                            cursor: 'pointer',
                            textAlign: 'left',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {isEs ? 'Igual que Delivery Label (Clínica)' : 'Same as Delivery Label (Clinical)'}
                          </span>
                          <span
                            style={{
                              flexShrink: 0,
                              padding: '3px 10px',
                              borderRadius: '999px',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              background: shippingSameAsDelivery ? '#1a73e8' : '#ffffff',
                              color: shippingSameAsDelivery ? '#ffffff' : '#5f6368',
                              border: shippingSameAsDelivery ? '1px solid #1a73e8' : '1px solid #dadce0'
                            }}
                          >
                            {shippingSameAsDelivery ? (isEs ? '✓ Activado' : '✓ Active') : (isEs ? 'Usar Delivery' : 'Use Delivery')}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Hair-family customs-safe quick suggestions (Shipping variant only, when not mirroring Delivery) */}
                    {activeVariant === 'shipping' && !shippingSameAsDelivery && (() => {
                      const hairSuggestions = getLegacyLabelSuggestions(currentItem, labels);
                      const defaultShippingTitle = hairSuggestions[0] || '';
                      const activeShippingTitle = currentItem.shippingTitle || defaultShippingTitle;
                      const isCustomShippingTitle = Boolean(currentItem.shippingTitle && currentItem.shippingTitle !== defaultShippingTitle);
                      const isPresetShippingTitle = hairSuggestions.includes(activeShippingTitle);
                      return (
                      <div className="gcp-col-12 gcp-field-wrap" data-field-key="shippingTitle">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                          <label className="gcp-form-label" htmlFor="gcp-shipping-name-select" style={{ marginBottom: 0 }}>
                            <span>{isEs ? 'Nombre para Aduanas / Shipping' : 'Customs / Shipping Name'}</span>
                            <span
                              style={{
                                marginLeft: '6px',
                                padding: '2px 7px',
                                borderRadius: '4px',
                                fontSize: '0.64rem',
                                fontWeight: 700,
                                textTransform: 'uppercase',
                                letterSpacing: '0.03em',
                                background: isCustomShippingTitle ? '#e8f0fe' : '#f1f3f4',
                                color: isCustomShippingTitle ? '#174ea6' : '#5f6368'
                              }}
                            >
                              {isCustomShippingTitle ? (isEs ? 'Personalizado' : 'Custom') : (isEs ? 'Hair Care · Defecto' : 'Hair Care · Default')}
                            </span>
                          </label>
                          {isCustomShippingTitle && defaultShippingTitle && (
                            <button
                              type="button"
                              onClick={() => { setShippingDraft(null); handleFieldChange('shippingTitle', defaultShippingTitle); }}
                              style={{
                                background: 'transparent',
                                border: '1px solid #dadce0',
                                borderRadius: '4px',
                                color: '#5f6368',
                                fontSize: '0.68rem',
                                fontWeight: 600,
                                padding: '2px 8px',
                                cursor: 'pointer'
                              }}
                            >
                              ↺ {isEs ? 'Restaurar defecto' : 'Reset to default'}
                            </button>
                          )}
                        </div>
                        <select
                          id="gcp-shipping-name-select"
                          value={shippingDraft === null && isPresetShippingTitle ? activeShippingTitle : '__custom__'}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val !== '__custom__') {
                              setShippingDraft(null);
                              handleFieldChange('shippingTitle', val);
                            } else {
                              setShippingDraft(activeShippingTitle || '');
                            }
                          }}
                          className="gcp-form-input"
                          style={{ cursor: 'pointer' }}
                        >
                          <optgroup label={isEs ? 'Hair Care / Vitaminas de Pelo (Estándar Shipping)' : 'Hair Care / Hair Vitamins (Shipping Standard)'}>
                            {hairSuggestions.map((s, idx) => (
                              <option key={`leg-opt-${s}`} value={s}>
                                {idx === 0 ? `${s} (${isEs ? 'Defecto' : 'Default'})` : s}
                              </option>
                            ))}
                          </optgroup>
                          <option value="__custom__">
                            {isPresetShippingTitle && shippingDraft === null
                              ? (isEs ? 'Personalizado…' : 'Custom…')
                              : (isEs ? 'Personalizado (editar abajo)…' : 'Custom (edit below)…')}
                          </option>
                        </select>
                        {(shippingDraft !== null || !isPresetShippingTitle) && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
                            <input
                              type="text"
                              value={shippingDraft !== null ? shippingDraft : activeShippingTitle}
                              onChange={(e) => setShippingDraft(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') { handleFieldChange('shippingTitle', shippingDraft ?? ''); setShippingDraft(null); }
                                if (e.key === 'Escape') setShippingDraft(null);
                              }}
                              onBlur={() => {
                                if (shippingDraft !== null) { handleFieldChange('shippingTitle', shippingDraft); setShippingDraft(null); }
                              }}
                              className="gcp-form-input"
                              style={{ flex: 1, minWidth: 0 }}
                              placeholder={defaultShippingTitle}
                            />
                            {shippingDraft !== null && (
                              <>
                                <button
                                  type="button"
                                  aria-label={isEs ? 'Guardar nombre' : 'Save name'}
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => { handleFieldChange('shippingTitle', shippingDraft); setShippingDraft(null); }}
                                  style={{ width: '44px', height: '44px', flexShrink: 0, borderRadius: '6px', border: '1px solid #137333', background: '#e6f4ea', color: '#137333', fontSize: '1rem', cursor: 'pointer' }}
                                >
                                  ✔
                                </button>
                                <button
                                  type="button"
                                  aria-label={isEs ? 'Cancelar edición' : 'Cancel edit'}
                                  onMouseDown={(e) => e.preventDefault()}
                                  onClick={() => setShippingDraft(null)}
                                  style={{ width: '44px', height: '44px', flexShrink: 0, borderRadius: '6px', border: '1px solid #c5221f', background: '#fce8e6', color: '#c5221f', fontSize: '1rem', cursor: 'pointer' }}
                                >
                                  ❌
                                </button>
                              </>
                            )}
                          </div>
                        )}
                        {(() => {
                          const risks = findCustomsRisks(currentItem);
                          if (risks.length === 0) {
                            return (
                              <div style={{ marginTop: '8px', padding: '6px 10px', borderRadius: '6px', background: '#e6f4ea', color: '#137333', fontSize: '0.72rem', fontWeight: 600 }}>
                                ✓ {isEs ? 'Sin términos de riesgo aduanero detectados' : 'No customs-risk terms detected'}
                              </div>
                            );
                          }
                          return (
                            <div style={{ marginTop: '8px', padding: '8px 10px', borderRadius: '6px', background: '#fef7e0', border: '1px solid #f9e2a0', color: '#b06000', fontSize: '0.72rem', fontWeight: 600 }}>
                              ⚠️ {isEs ? 'Posible retención en aduanas. Revisa:' : 'Possible customs hold. Review:'}
                              <ul style={{ margin: '4px 0 0 16px', padding: 0, fontWeight: 500 }}>
                                {risks.map((r, i) => (
                                  <li key={`${r.field}-${r.term}-${i}`}>
                                    <b>{r.field}</b>: &ldquo;{r.term}&rdquo;
                                  </li>
                                ))}
                              </ul>
                            </div>
                          );
                        })()}
                      </div>
                      );
                    })()}

                    {/* Clinical-only fields (Delivery Label) */}
                    {activeVariant !== 'shipping' && (
                    <>
                    {/* Row 3: Prescribing Doctor (6 cols) & Clinic (6 cols) -> linked clinic & physician selection */}
                    <div className="gcp-col-6 gcp-field-wrap">
                      <label className="gcp-form-label">
                        <div style={{ display: 'flex', alignItems: 'center', whiteSpace: 'nowrap', overflow: 'hidden' }}>
                          <span>{isEs ? 'Médico Prescriptor' : 'Prescribing Doctor'}</span>
                          <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                          {(currentItem.clinicName || currentItem.clinicId) && (
                            <span style={{ fontSize: '0.64rem', color: '#1a73e8', fontWeight: 600, marginLeft: '4px', whiteSpace: 'nowrap' }} title={isEs ? 'Doctores asociados a esta clínica' : 'Doctors associated with this clinic'}>
                              {isEs ? '(Clínica)' : '(Clinic)'}
                            </span>
                          )}
                        </div>
                      </label>
                      <PhysicianPicker
                        value={currentItem.doctorId || ''}
                        physicianName={currentItem.doctorName || currentItem.physician || ''}
                        clinicId={currentItem.clinicId || ''}
                        clinicName={currentItem.clinicName || ''}
                        strictClinic={false}
                        allowCustom={true}
                        placeholder={isEs ? "Seleccionar o escribir doctor..." : "Select or type doctor..."}
                        onChange={({ doctorId, doctorName, license, clinicId, clinicName }) => {
                          const normalized = normalizeClinicTuple({ clinicId, clinicName });
                          const resolvedClinic = normalized.clinicName;
                          const updated = {
                            ...currentItem,
                            doctorName: doctorName || '',
                            doctorId: doctorId || '',
                            doctorLicense: license || currentItem.doctorLicense || '',
                            clinicName: resolvedClinic,
                            clinicId: normalized.clinicId || '',
                            showClinicOnLabel: Boolean(resolvedClinic),
                            _clinicOmittedByUser: false
                          };
                          const newMd = labelToMarkdown(updated);
                          updated.labelMarkdown = newMd;
                          setEditedOverrides(prev => ({
                            ...prev,
                            [selectedProductIdx]: updated
                          }));
                          markPartDirty(selectedProductIdx);
                          setMarkdownText(newMd);
                          onLabelDataChange?.(selectedProductIdx, updated);
                        }}
                      />
                    </div>

                    <div className="gcp-col-6 gcp-field-wrap" data-field-key="clinic">
                      <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <span style={{ whiteSpace: 'nowrap' }}>{isEs ? 'Clínica en Etiqueta' : 'Clinic on Label'}</span>
                        {currentItem.clinicName ? (
                          <button
                            type="button"
                            onClick={() => {
                              const updated = {
                                ...currentItem,
                                clinicName: '',
                                clinicId: '',
                                showClinicOnLabel: false,
                                _clinicOmittedByUser: true
                              };
                              const newMd = labelToMarkdown(updated);
                              updated.labelMarkdown = newMd;
                              setEditedOverrides(prev => ({
                                ...prev,
                                [selectedProductIdx]: updated
                              }));
                              setMarkdownText(newMd);
                              onLabelDataChange?.(selectedProductIdx, updated);
                            }}
                            style={{
                              border: '1px solid #cbd5e1',
                              background: '#ffffff',
                              color: '#475569',
                              borderRadius: '4px',
                              fontSize: '0.64rem',
                              fontWeight: 600,
                              padding: '1px 6px',
                              cursor: 'pointer',
                              whiteSpace: 'nowrap'
                            }}
                            title={isEs ? 'Ocultar clínica en la etiqueta impresa' : 'Omit clinic from printed label'}
                          >
                            {isEs ? 'Omitir ×' : 'Omit ×'}
                          </button>
                        ) : null}
                      </label>
                      <ClinicPicker
                        value={currentItem.clinicId || ''}
                        clinicName={currentItem.clinicName || ''}
                        allowCustom={true}
                        onChange={({ clinicId, clinicName }) => {
                          const normalized = normalizeClinicTuple({ clinicId, clinicName });
                          const updated = {
                            ...currentItem,
                            clinicName: normalized.clinicName || '',
                            clinicId: normalized.clinicId || '',
                            showClinicOnLabel: Boolean(normalized.clinicName)
                          };
                          const newMd = labelToMarkdown(updated);
                          updated.labelMarkdown = newMd;
                          setEditedOverrides(prev => ({
                            ...prev,
                            [selectedProductIdx]: updated
                          }));
                          markPartDirty(selectedProductIdx);
                          setMarkdownText(newMd);
                          onLabelDataChange?.(selectedProductIdx, updated);
                        }}
                        placeholder={isEs ? "Sin clínica en etiqueta (Opcional)..." : "No clinic on label (Optional)..."}
                      />
                      <div style={{ fontSize: '0.67rem', color: '#64748b', marginTop: '3px' }}>
                        {isEs ? 'Opcional · Solo etiqueta (no altera ficha del médico)' : 'Optional · Label-only, does not alter doctor record'}
                      </div>
                    </div>

                    <div className="gcp-col-12 gcp-field-wrap" data-field-key="apis">
                      <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span>{isEs ? 'Principios Activos y Concentración' : 'Active Ingredients & Strength'}</span>
                          <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                          <span style={{ fontSize: '0.66rem', color: '#5f6368', textTransform: 'none', fontWeight: 500, marginLeft: '6px' }}>
                            {isEs ? '(un ingrediente por línea · formato: Fármaco: Dosis)' : '(one per line · Drug: Dose)'}
                          </span>
                        </div>
                        {ingPt < legalThreshold && (
                          <FontLegibilityPill pt={ingPt} isEs={isEs} compact={true} threshold={legalThreshold} />
                        )}
                      </label>
                      <textarea
                        rows={4}
                        value={apisEditorText}
                        onChange={(e) => handleApisFieldChange(e.target.value)}
                        className="gcp-form-textarea"
                        style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}
                        placeholder="Ubiquinol (Kaneka® CoQ10): 250 mg&#10;Saw Palmetto Extract: 250 mg&#10;Arginine: 1.5%"
                      />
                    </div>

                    <div className="gcp-col-12 gcp-field-wrap">
                      <label className="gcp-form-label">
                        <span>{isEs ? 'Vehículo de Formulación' : 'Compounding Vehicle'}</span>
                        <span style={{ fontSize: '0.68rem', color: '#64748b', fontWeight: 500, textTransform: 'none', marginLeft: '4px' }}>
                          {isEs ? '(Opcional)' : '(Optional)'}
                        </span>
                      </label>
                      <input
                        type="text"
                        value={typeof currentItem.vehicle === 'string' ? currentItem.vehicle : (currentItem.vehicle?.name || '')}
                        onChange={(e) => handleFieldChange('vehicle', e.target.value)}
                        className="gcp-form-input"
                        placeholder="Vegetable capsules. Gluten-free, lactose-free..."
                      />
                    </div>

                    <div className="gcp-col-12 gcp-field-wrap" data-field-key="directions">
                      <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span>{isEs ? 'Posología / Modo de Empleo (Directions for Use)' : 'Directions for Use'}</span>
                          <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                        </div>
                        {dirPt < legalThreshold && (
                          <FontLegibilityPill pt={dirPt} isEs={isEs} compact={true} threshold={legalThreshold} />
                        )}
                      </label>
                      <input
                        type="text"
                        value={currentItem.directions || currentItem.instructions || ''}
                        onChange={(e) => handleFieldChange('directions', e.target.value)}
                        className="gcp-form-input"
                        placeholder="Take 1 capsule once daily with breakfast."
                      />
                    </div>
                    </>
                    )}

                    {activeVariant === 'shipping' && !showShippingDatesEditor ? (
                      <div className="gcp-col-12 gcp-field-wrap">
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            flexWrap: 'wrap',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid #dadce0',
                            background: '#f8f9fa',
                            fontSize: '0.73rem',
                            color: '#3c4043'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <span><b>Mfg:</b> {formatLabelDateDmy(currentItem.prodDate || currentItem.mfgDate, getFormattedDate())}</span>
                            <span style={{ color: '#94a3b8' }}>·</span>
                            <span><b>Exp:</b> {formatLabelDateDmy(currentItem.expDate || currentItem.expiryDate || currentItem.bud, getOffsetDate(180, mfgIsoValue))}</span>
                            <span style={{ color: '#94a3b8' }}>·</span>
                            <span><b>Storage:</b> {currentItem.storage ? currentItem.storage.slice(0, 28) + (currentItem.storage.length > 28 ? '…' : '') : 'Default'}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowShippingDatesEditor(true)}
                            style={{
                              background: '#ffffff',
                              border: '1px solid #dadce0',
                              borderRadius: '4px',
                              color: '#5f6368',
                              fontSize: '0.68rem',
                              fontWeight: 600,
                              padding: '4px 10px',
                              cursor: 'pointer'
                            }}
                          >
                            {isEs ? 'Editar Fechas y Conservación' : 'Edit Dates & Storage'}
                          </button>
                        </div>
                      </div>
                    ) : (
                    <>
                    {activeVariant === 'shipping' && showShippingDatesEditor && (
                      <div className="gcp-col-12" style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '-4px' }}>
                        <button
                          type="button"
                          onClick={() => setShowShippingDatesEditor(false)}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#1a73e8',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: '2px 4px'
                          }}
                        >
                          {isEs ? '▲ Ocultar Fechas y Conservación' : '▲ Collapse Dates & Storage'}
                        </button>
                      </div>
                    )}
                    <div className="gcp-col-6 gcp-field-wrap">
                      <label className="gcp-form-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center' }}>
                          <span>{isEs ? 'Fecha Fabricación (Mfg)' : 'Mfg Date'}</span>
                          <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleMfgDateChange(getFormattedDate())}
                          style={{
                            border: '1px solid #bfdbfe',
                            background: '#eff6ff',
                            color: '#1d4ed8',
                            borderRadius: '4px',
                            fontSize: '0.64rem',
                            fontWeight: 750,
                            padding: '1px 5px',
                            cursor: 'pointer'
                          }}
                          title={isEs ? 'Fijar fecha de hoy' : 'Set to today'}
                        >
                          {isEs ? 'Hoy' : 'Today'}
                        </button>
                      </label>
                      <input
                        type="date"
                        value={mfgIsoValue}
                        onChange={(e) => handleMfgDateChange(e.target.value)}
                        className="gcp-form-input"
                      />
                    </div>

                    <div className="gcp-col-6 gcp-field-wrap">
                      <label className="gcp-form-label">
                        <span>{isEs ? 'Fecha Caducidad (Exp)' : 'Expiry Date'}</span>
                        <span style={{ color: '#dc2626', marginLeft: '3px', fontWeight: 700 }} title={isEs ? 'Campo obligatorio' : 'Required field'}>*</span>
                      </label>
                      <input
                        type="date"
                        min={getNextDayIso(mfgIsoValue)}
                        value={toIsoDateInput(currentItem.expDate) || getOffsetDate(180, mfgIsoValue)}
                        onChange={(e) => handleFieldChange('expDate', e.target.value)}
                        className="gcp-form-input"
                        style={!dateValidation.valid ? { borderColor: '#dc2626', background: '#fef2f2' } : undefined}
                      />
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap', marginTop: '5px' }}>
                        {[
                          { label: '+30d', days: 30, title: '+30 días desde Mfg' },
                          { label: '+60d', days: 60, title: '+60 días desde Mfg' },
                          { label: '+90d', days: 90, title: '+90 días desde Mfg' },
                          { label: '+180d', days: 180, title: '+180 días desde Mfg' },
                          { label: '+1y', days: 365, title: '+1 año desde Mfg' },
                        ].map((preset) => (
                          <button
                            key={preset.days}
                            type="button"
                            onClick={() => handleFieldChange('expDate', getOffsetDate(preset.days, mfgIsoValue))}
                            style={{
                              border: '1px solid #cbd5e1',
                              background: '#f8fafc',
                              color: '#475569',
                              borderRadius: '4px',
                              fontSize: '0.66rem',
                              fontWeight: 600,
                              padding: '2px 7px',
                              cursor: 'pointer'
                            }}
                            title={preset.title}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {!dateValidation.valid && (
                      <div
                        className="gcp-col-12"
                        style={{
                          padding: '9px 12px',
                          borderRadius: '6px',
                          background: '#fef2f2',
                          border: '1px solid #fecaca',
                          color: '#b91c1c',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <AlertTriangle size={14} color="#dc2626" style={{ flexShrink: 0 }} />
                          <span>{isEs ? dateValidation.messageEs : dateValidation.messageEn}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleFieldChange('expDate', dateValidation.suggestedExpIso)}
                          style={{
                            border: '1px solid #dc2626',
                            background: '#ffffff',
                            color: '#dc2626',
                            borderRadius: '5px',
                            padding: '3px 9px',
                            fontSize: '0.70rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {isEs ? `Corregir (+180d → ${dateValidation.suggestedExpIso})` : `Fix BUD (+180d → ${dateValidation.suggestedExpIso})`}
                        </button>
                      </div>
                    )}

                    {(() => {
                      const defaultStorage = getDefaultStorageForLabel(currentItem);
                      const isAmbientProduct = defaultStorage === CANONICAL_STORAGE.AMBIENT;
                      const curStorage = normalizeStorageCondition(currentItem.storage, defaultStorage);
                      const isCustomStorage = Boolean(currentItem.storage && curStorage !== defaultStorage);
                      const storagePresets = getStoragePresets({ isEs, isAmbient: isAmbientProduct });
                      const isPresetStorage = isCanonicalStoragePreset(curStorage);
                      return (
                        <div className="gcp-col-12 gcp-field-wrap">
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                            <label className="gcp-form-label" htmlFor="gcp-storage-select" style={{ marginBottom: 0 }}>
                              <span>{isEs ? 'Conservación / Almacenamiento' : 'Storage Conditions'}</span>
                              <span
                                style={{
                                  marginLeft: '6px',
                                  padding: '2px 7px',
                                  borderRadius: '4px',
                                  fontSize: '0.64rem',
                                  fontWeight: 700,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.03em',
                                  background: isCustomStorage ? '#e8f0fe' : '#f1f3f4',
                                  color: isCustomStorage ? '#174ea6' : '#5f6368'
                                }}
                              >
                                {isCustomStorage ? (isEs ? 'Personalizado' : 'Custom') : (isEs ? 'Por defecto' : 'Default')}
                              </span>
                            </label>
                            {isCustomStorage && (
                              <button
                                type="button"
                                onClick={() => handleFieldChange('storage', defaultStorage)}
                                style={{
                                  background: 'transparent',
                                  border: '1px solid #dadce0',
                                  borderRadius: '4px',
                                  color: '#5f6368',
                                  fontSize: '0.68rem',
                                  fontWeight: 600,
                                  padding: '2px 8px',
                                  cursor: 'pointer'
                                }}
                              >
                                ↺ {isEs ? 'Restaurar defecto' : 'Reset to default'}
                              </button>
                            )}
                          </div>
                          <select
                            id="gcp-storage-select"
                            value={isPresetStorage ? curStorage : '__custom__'}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val !== '__custom__') {
                                handleFieldChange('storage', val);
                              } else if (isPresetStorage) {
                                handleFieldChange('storage', '');
                              }
                            }}
                            className="gcp-form-input"
                            style={{ cursor: 'pointer' }}
                          >
                            {storagePresets.map((st) => (
                              <option key={st.val} value={st.val}>
                                {`${st.icon} ${st.label}${st.isDefault ? (isEs ? ' (Defecto)' : ' (Default)') : ''} — ${st.val}`}
                              </option>
                            ))}
                            <option value="__custom__">
                              {isPresetStorage
                                ? (isEs ? 'Personalizado…' : 'Custom…')
                                : (isEs ? 'Personalizado (editar abajo)…' : 'Custom (edit below)…')}
                            </option>
                          </select>
                          {!isPresetStorage && (
                            <input
                              type="text"
                              value={curStorage}
                              onChange={(e) => handleFieldChange('storage', e.target.value)}
                              className="gcp-form-input"
                              style={{ marginTop: '6px' }}
                              placeholder={defaultStorage}
                            />
                          )}
                        </div>
                      );
                    })()}
                    </>
                    )}
                  </div>

                ) : (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.74rem', color: '#0f172a', fontWeight: '600' }}>
                        {isEs 
                          ? 'Edición Flexible Markdown (.md): Incluye fecha de caducidad (exp), farmacia dispensadora, dirección, principios activos y posología. Todo se sincroniza en vivo con el SVG y Firebase.' 
                          : 'Flexible Markdown (.md) Editor: Full control of expiration (exp), dispensary pharmacy, address, active ingredients, and posology. Syncs live with SVG and Firebase.'}
                      </span>
                    </div>
                    <textarea
                      rows={16}
                      value={markdownText}
                      onChange={(e) => handleMarkdownChange(e.target.value)}
                      spellCheck={false}
                      style={{
                        width: '100%',
                        minHeight: '340px',
                        fontSize: '0.80rem',
                        lineHeight: 1.5,
                        padding: '12px',
                        border: '1px solid #cbd5e1',
                        borderRadius: '6px',
                        boxSizing: 'border-box',
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                        background: '#f8fafc',
                        color: '#0f172a',
                        resize: 'vertical'
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Sticky Editor Action Bar: Unsaved Pill + Discard + Save (⌘S) + Save & Next + Save All */}
              <LabelEditorStickyBar
                isEs={isEs}
                isDirty={isCurrentPartDirty}
                isSaving={isSavingToFirebase}
                isBatchSaving={isBatchSaving}
                saveSuccess={firebaseSaveSuccess}
                canSave={saveSecurity.canSave}
                dateValid={dateValidation.valid}
                disabledReason={!dateValidation.valid ? (isEs ? dateValidation.messageEs : dateValidation.messageEn) : saveSecurity.reason}
                labelsCount={labels.length}
                selectedProductIdx={selectedProductIdx}
                dirtyPartsCount={dirtyPartsCount}
                onDiscard={handleResetOriginal}
                onSave={() => handleSaveToFirebase()}
                onSaveAndNext={handleSaveAndNextPart}
                onSaveAllParts={handleSaveAllDirtyParts}
              />
            </div>
          ) : (
          <LabelsPreviewColumn
            isEditing={isEditing}
            isEs={isEs}
            activeVariant={activeVariant}
            hideShippingLabel={hideShippingLabel}
            shippingSameAsDelivery={shippingSameAsDelivery}
            zoomLevel={zoomLevel}
            setZoomLevel={setZoomLevel}
            dimensions={dimensions}
            currentItem={currentItem}
            labels={labels}
            selectedProductIdx={selectedProductIdx}
            colorMode={colorMode}
            showCutGuides={showCutGuides}
            boldPosology={boldPosology}
            svgContainerRef={svgContainerRef}
            legibilityBadge={<FontLegibilityPill pt={minPatientPt} isEs={isEs} compact={false} threshold={legalThreshold} />}
            canEdit={!readOnly}
            canSave={saveSecurity.canSave && dateValidation.valid}
            isSaving={isSavingToFirebase}
            isDirty={isCurrentPartDirty}
            onEditDelivery={handleOpenEditDelivery}
            onEditShipping={handleOpenEditShipping}
            onQuickShippingTitleChange={(val) => {
              setFulfillmentMode('internal');
              setActiveVariant('shipping');
              handleFieldChange('shippingTitle', val);
            }}
            onQuickSave={() => handleSaveToFirebase()}
          />
          )}
          </div>
          </>
          )}
          </>
          ) : null}
        </div>

        {/* ── GCP Sticky Action Footer / Mobile Dock Sticker ── */}
        {modalMainTab !== 'refill' && (
          <LabelActionFooter
            isEs={isEs}
            selectedProductIdx={selectedProductIdx}
            currentItem={currentItem}
            labelsCount={labels.length}
            activeVariant={activeVariant}
            exportFormat={exportFormat}
            dimensions={dimensions}
            dpi={dpi}
            isEditing={isEditing}
            canEdit={!readOnly}
            isDirty={isCurrentPartDirty}
            isGeneratingPdf={isGeneratingPdf}
            isGeneratingPng={isGeneratingPng}
            isGeneratingZip={isGeneratingZip}
            isSavingToFirebase={isSavingToFirebase}
            firebaseSaveSuccess={firebaseSaveSuccess}
            saveSecurity={saveSecurity}
            dateValidation={dateValidation}
            hideBottomShare={hideBottomShare}
            showShareMenu={showShareMenu}
            setShowShareMenu={setShowShareMenu}
            copiedShareLink={copiedShareLink}
            copiedLink={copiedLink}
            copiedZpl={copiedZpl}
            onEnterEdit={() => {
              if (activeVariant === 'shipping') {
                handleOpenEditShipping();
              } else {
                handleOpenEditDelivery();
              }
            }}
            onViewDeliveryDraft={() => {
              setFulfillmentMode('internal');
              if (activeVariant === 'shipping') setActiveVariant('backQr');
              setEditMode(false);
              setModalMainTab('label');
            }}
            onViewShipping={() => {
              setFulfillmentMode('internal');
              setActiveVariant('shipping');
              setEditMode(true);
              setModalMainTab('edit');
            }}
            onCreateRefill={() => {
              setEditMode(false);
              setModalMainTab('refill');
            }}
            onSave={() => handleSaveToFirebase()}
            onDownloadMarkdown={handleDownloadMarkdown}
            onDownloadPdf={handleDownloadPdf}
            onDownloadAllPdf={handleDownloadAllPdf}
            onDownloadZipPackage={handleDownloadZipPackage}
            onDownloadPng={handleDownloadPng}
            onDownloadZpl={handleDownloadZpl}
            onShareEditor={handleShareEditor}
            onCopyLink={handleCopyLink}
            onShareWhatsApp={handleShareWhatsApp}
            onCopyZpl={handleCopyZpl}
          />
        )}
      </div>

      {/* Hidden offscreen vector container for bulk PDF and A4 grid generation */}
      {labels.length >= 1 && (
        <div
          style={{ position: 'fixed', left: '-9999px', top: '-9999px', opacity: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          {labels.map((item, idx) => (
            <div key={item.id || idx} id={`pharmapolis-bulk-label-${idx}`}>
              <PharmapolisLabelSvg
                data={{
                  ...(editedOverrides[idx] || item),
                  partLabel: (editedOverrides[idx] || item).partLabel || (labels.length > 1 ? `Part ${idx + 1} of ${labels.length}` : ''),
                  partIndex: idx,
                  totalParts: labels.length
                }}
                labelData={{
                  ...(editedOverrides[idx] || item),
                  shippingTitle: (editedOverrides[idx] || item).shippingTitle || getLegacyLabelSuggestions(editedOverrides[idx] || item, labels)[0] || '',
                  partLabel: (editedOverrides[idx] || item).partLabel || (labels.length > 1 ? `Part ${idx + 1} of ${labels.length}` : ''),
                  partIndex: idx,
                  totalParts: labels.length
                }}
                variant={activeVariant === 'shipping' && shippingSameAsDelivery ? 'backQr' : activeVariant}
                widthMm={exportFormat === 'pdf_a4' ? 75 : dimensions.widthMm}
                heightMm={exportFormat === 'pdf_a4' ? 45 : dimensions.heightMm}
                dpi={Math.max(dpi, 300)}
                colorMode={colorMode}
                showCutGuides={showCutGuides}
                boldPosology={boldPosology}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
