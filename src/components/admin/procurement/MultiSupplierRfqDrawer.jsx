"use client";

import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  FileText,
  Globe,
  Loader2,
  Mail,
  Plus,
  Send,
  Snowflake,
  Sparkles,
  Trash2,
  Upload,
  AlertTriangle,
  Eye,
} from '@/lib/icons';
import {
  DataTable,
  GlobalSearchBar,
  OptionChipGroup,
  StandardDrawer,
  StatusBadge,
  Checkbox,
} from '../../ui';
import notifier from '../../../services/NotificationService';
import {
  dispatchSupplierRfqsCall,
  generateSupplierRfqDraftsCall,
  loadActiveSuppliers,
  parseRfqFileWithAi,
  parseRfqTextWithAi,
  recommendSuppliersForItems,
  saveSupplierEmailQuick,
} from '../../../services/supplierRfqDispatchService';

const SUPPLIER_GROUP_OPTIONS = [
  { id: 'all', label: 'All Suppliers' },
  { id: 'recommended', label: 'Recommended' },
  { id: 'pharma_wholesale', label: 'EU Pharma Wholesalers' },
  { id: 'api_raw', label: 'APIs & Raw Materials' },
  { id: 'compounding', label: 'Compounding' },
  { id: 'peptides', label: 'Peptides' },
];

const DELIVERY_MODE_OPTIONS = [
  { id: 'live', label: 'Live Send (Direct to Selected Suppliers)' },
  { id: 'test', label: 'Test Preview (Copy to jose@mediluxeme.com)' },
];

const SENDER_EMAIL = 'jose@mediluxeme.com';

function createBlankItem() {
  return {
    id: `item_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: '',
    strength: '',
    unit: 'Ampoule',
    quantity: 1,
    coldChain: false,
    notes: '',
    inCatalog: false,
    catalogMatchId: null,
  };
}

function normalizeInitialItems(initialItems) {
  if (Array.isArray(initialItems) && initialItems.length > 0) {
    return initialItems.map((it, idx) => ({
      id: it.id || `init_${idx}_${Date.now()}`,
      name: it.name || it.peptide_name || it.productName || '',
      strength: it.strength || it.dosage || '',
      unit: it.unit || it.units || 'Ampoule',
      quantity: Math.max(1, parseInt(it.quantity, 10) || 1),
      coldChain: Boolean(it.coldChain || it.cold_chain),
      notes: it.notes || '',
      inCatalog: Boolean(it.inCatalog || (!it.requires_creation && it.productId)),
      catalogMatchId: it.catalogMatchId || it.productId || null,
    }));
  }
  return [createBlankItem()];
}

/**
 * MultiSupplierRfqDrawer
 * ─────────────────────────────────────────────────────────────────────────────
 * 3-step procurement wizard inside /admin/procurement -> RFQs:
 *   1) Load/edit requested items (image/PDF/CSV/text AI extraction or manual)
 *   2) Choose exactly which suppliers to request quotes from (with recommendations)
 *   3) Preview/customize AI-personalized emails and dispatch automatically from jose@mediluxeme.com
 */
export default function MultiSupplierRfqDrawer({
  isOpen,
  onClose,
  initialItems = [],
  initialClientName = '',
  initialDestination = 'Madrid, Spain (EU)',
  onDispatched,
}) {
  const [step, setStep] = useState(1);

  // Step 1: Request Context & Items
  const [clientName, setClientName] = useState(initialClientName || '');
  const [deliveryDestination, setDeliveryDestination] = useState(initialDestination || 'Madrid, Spain (EU)');
  const [customInstructions, setCustomInstructions] = useState('');
  const [items, setItems] = useState(() => normalizeInitialItems(initialItems));
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [parsingItems, setParsingItems] = useState(false);

  // Step 2: Suppliers selection
  const [suppliers, setSuppliers] = useState([]);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [selectedSupplierIds, setSelectedSupplierIds] = useState([]);
  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierGroupFilter, setSupplierGroupFilter] = useState('all');
  const [withEmailOnly, setWithEmailOnly] = useState(true);
  const [editingEmailId, setEditingEmailId] = useState(null);
  const [editingEmailVal, setEditingEmailVal] = useState('');
  const [savingEmailId, setSavingEmailId] = useState(null);

  // Step 3: Drafts & Dispatch
  const [generatingDrafts, setGeneratingDrafts] = useState(false);
  const [batchGroupId, setBatchGroupId] = useState('');
  const [drafts, setDrafts] = useState([]);
  const [activeDraftIdx, setActiveDraftIdx] = useState(0);
  const [previewHtmlMode, setPreviewHtmlMode] = useState(true);
  const [deliveryMode, setDeliveryMode] = useState('live');
  const [testRecipientEmail, setTestRecipientEmail] = useState(SENDER_EMAIL);
  const [dispatching, setDispatching] = useState(false);
  const [dispatchResult, setDispatchResult] = useState(null);

  // Load suppliers when drawer mounts
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    loadActiveSuppliers()
      .then((list) => {
        if (!active) return;
        setSuppliers(list);
      })
      .catch((err) => {
        console.error('[MultiSupplierRfqDrawer] Failed to load suppliers:', err);
        notifier.error('Failed to load suppliers list.');
      })
      .finally(() => {
        if (active) setLoadingSuppliers(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const validItems = useMemo(
    () => items.filter((it) => String(it.name || '').trim().length > 0),
    [items]
  );

  const { recommendedIds, reasonById } = useMemo(
    () => recommendSuppliersForItems(validItems, suppliers),
    [validItems, suppliers]
  );

  // Auto-select recommended suppliers only when entering Step 2 with empty selection
  const goToStep2 = () => {
    if (validItems.length === 0) {
      notifier.error('Add at least one product before selecting suppliers.');
      return;
    }
    if (selectedSupplierIds.length === 0 && recommendedIds.length > 0) {
      setSelectedSupplierIds(recommendedIds);
      setSupplierGroupFilter('recommended');
    }
    setStep(2);
  };

  const filteredSuppliers = useMemo(() => {
    const q = supplierSearch.trim().toLowerCase();
    return suppliers.filter((s) => {
      if (withEmailOnly && !s.email) return false;
      if (supplierGroupFilter === 'recommended' && !recommendedIds.includes(s.id)) return false;
      if (
        supplierGroupFilter !== 'all' &&
        supplierGroupFilter !== 'recommended' &&
        s.group !== supplierGroupFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.companyName.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        (s.email || '').toLowerCase().includes(q) ||
        (s.country || '').toLowerCase().includes(q) ||
        (s.category || '').toLowerCase().includes(q) ||
        (s.contactName || '').toLowerCase().includes(q)
      );
    });
  }, [suppliers, supplierSearch, supplierGroupFilter, withEmailOnly, recommendedIds]);

  const selectedSuppliers = useMemo(
    () => suppliers.filter((s) => selectedSupplierIds.includes(s.id)),
    [suppliers, selectedSupplierIds]
  );

  // ── Item handlers ──────────────────────────────────────────────────────────
  const handleItemChange = (index, field, value) => {
    setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, [field]: value } : it)));
  };

  const handleRemoveItem = (index) => {
    setItems((prev) => (prev.length <= 1 ? [createBlankItem()] : prev.filter((_, idx) => idx !== index)));
  };

  const handleAddItem = () => {
    setItems((prev) => [...prev, createBlankItem()]);
  };

  const handleFileImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setParsingItems(true);
    try {
      const res = await parseRfqFileWithAi(file);
      if (res?.success && Array.isArray(res.items) && res.items.length > 0) {
        setItems(
          res.items.map((it, idx) => ({
            ...it,
            id: `parsed_${idx}_${Date.now()}`,
          }))
        );
        notifier.success(`Extracted ${res.items.length} items from ${file.name}.`);
      } else {
        notifier.error('No items could be extracted from the file.');
      }
    } catch (err) {
      console.error('[MultiSupplierRfqDrawer] File parse failed:', err);
      notifier.error(err.message || 'Failed to parse uploaded file.');
    } finally {
      setParsingItems(false);
    }
  };

  const handleTextImport = async () => {
    if (!pasteText.trim()) {
      notifier.error('Paste a product list first.');
      return;
    }
    setParsingItems(true);
    try {
      const res = await parseRfqTextWithAi(pasteText);
      if (res?.success && Array.isArray(res.items) && res.items.length > 0) {
        setItems(
          res.items.map((it, idx) => ({
            ...it,
            id: `text_${idx}_${Date.now()}`,
          }))
        );
        setShowPasteBox(false);
        setPasteText('');
        notifier.success(`Extracted ${res.items.length} items from text.`);
      } else {
        notifier.error('No items detected in the pasted text.');
      }
    } catch (err) {
      console.error('[MultiSupplierRfqDrawer] Text parse failed:', err);
      notifier.error(err.message || 'Failed to parse text.');
    } finally {
      setParsingItems(false);
    }
  };

  // ── Supplier selection & inline email editing ──────────────────────────────
  const toggleSupplier = (sup) => {
    if (!sup.email) {
      setEditingEmailId(sup.id);
      setEditingEmailVal('');
      notifier.info(`Add an email address for ${sup.companyName} first.`);
      return;
    }
    setSelectedSupplierIds((prev) =>
      prev.includes(sup.id) ? prev.filter((id) => id !== sup.id) : [...prev, sup.id]
    );
  };

  const handleSaveInlineEmail = async (supId) => {
    const trimmed = editingEmailVal.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      notifier.error('Please enter a valid email address.');
      return;
    }
    setSavingEmailId(supId);
    try {
      await saveSupplierEmailQuick(supId, trimmed);
      setSuppliers((prev) => prev.map((s) => (s.id === supId ? { ...s, email: trimmed } : s)));
      setSelectedSupplierIds((prev) => (prev.includes(supId) ? prev : [...prev, supId]));
      setEditingEmailId(null);
      notifier.success('Supplier email saved and selected.');
    } catch (err) {
      console.error('[MultiSupplierRfqDrawer] Failed saving supplier email:', err);
      notifier.error('Could not save supplier email.');
    } finally {
      setSavingEmailId(null);
    }
  };

  // ── Step 3: Generate AI Drafts ─────────────────────────────────────────────
  const handleGenerateDrafts = async () => {
    const deliverableSuppliers = selectedSuppliers.filter((s) => Boolean(s.email));
    if (deliverableSuppliers.length === 0) {
      notifier.error('Select at least one supplier with a valid email address.');
      return;
    }

    setGeneratingDrafts(true);
    setDispatchResult(null);
    try {
      const appBaseUrl =
        typeof window !== 'undefined' ? window.location.origin : 'https://www.atlashealth-services.com';

      const res = await generateSupplierRfqDraftsCall({
        items: validItems,
        suppliers: deliverableSuppliers,
        deliveryDestination,
        clientName,
        customInstructions,
        appBaseUrl,
      });

      if (!res?.success || !Array.isArray(res.drafts)) {
        throw new Error('Could not generate personalized email drafts.');
      }

      setBatchGroupId(res.batchGroupId || '');
      setDrafts(res.drafts);
      setActiveDraftIdx(0);
      setStep(3);
      notifier.success(`Prepared ${res.drafts.length} personalized RFQ emails.`);
    } catch (err) {
      console.error('[MultiSupplierRfqDrawer] Draft generation error:', err);
      notifier.error(err.message || 'Failed to generate supplier drafts.');
    } finally {
      setGeneratingDrafts(false);
    }
  };

  const handleDraftFieldChange = (idx, field, val) => {
    setDrafts((prev) => prev.map((d, i) => (i === idx ? { ...d, [field]: val } : d)));
  };

  const activeDraft = drafts[activeDraftIdx] || null;
  const activeSendCount = drafts.filter((d) => !d.skip && Boolean(d.supplierEmail)).length;

  // ── Step 3: Dispatch Emails via jose@mediluxeme.com ────────────────────────
  const handleDispatchEmails = async () => {
    if (activeSendCount === 0) {
      notifier.error('All drafts are skipped or missing an email.');
      return;
    }

    setDispatching(true);
    try {
      const res = await dispatchSupplierRfqsCall({
        batchGroupId,
        clientName,
        deliveryDestination,
        items: validItems,
        dispatches: drafts,
        deliveryMode,
        testRecipientEmail,
      });

      setDispatchResult(res);
      if (res?.sentCount > 0) {
        notifier.success(
          deliveryMode === 'test'
            ? `Sent ${res.sentCount} test preview email(s) to ${testRecipientEmail}.`
            : `Sent ${res.sentCount} personalized RFQ email(s) from ${SENDER_EMAIL}.`
        );
        if (deliveryMode === 'live' && typeof onDispatched === 'function') {
          onDispatched(res);
        }
      } else {
        notifier.error('No emails were sent. Check the per-supplier error details.');
      }
    } catch (err) {
      console.error('[MultiSupplierRfqDrawer] Dispatch error:', err);
      notifier.error(err.message || 'Failed to dispatch emails.');
    } finally {
      setDispatching(false);
    }
  };

  // ── Columns for Step 1 Items DataTable ─────────────────────────────────────
  const itemColumns = [
    {
      key: 'name',
      header: 'Product / Active Ingredient',
      render: (r, _col, idx) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '180px' }}>
          <input
            type="text"
            value={r.name}
            placeholder="e.g. Ephedrine, Cisatracurium..."
            onChange={(e) => handleItemChange(idx, 'name', e.target.value)}
            style={{
              width: '100%',
              padding: '0.4rem 0.5rem',
              border: '1px solid var(--border, #cbd5e1)',
              borderRadius: '6px',
              fontWeight: 600,
              fontSize: '0.85rem',
            }}
          />
          <input
            type="text"
            value={r.notes || ''}
            placeholder="Notes / missing strength warning..."
            onChange={(e) => handleItemChange(idx, 'notes', e.target.value)}
            style={{
              width: '100%',
              padding: '0.25rem 0.5rem',
              border: '1px solid #e2e8f0',
              borderRadius: '4px',
              fontSize: '0.75rem',
              color: '#64748b',
            }}
          />
        </div>
      ),
    },
    {
      key: 'strength',
      header: 'Strength',
      render: (r, _col, idx) => (
        <input
          type="text"
          value={r.strength || ''}
          placeholder="e.g. 50 mg"
          onChange={(e) => handleItemChange(idx, 'strength', e.target.value)}
          style={{
            width: '105px',
            padding: '0.4rem 0.5rem',
            border: '1px solid var(--border, #cbd5e1)',
            borderRadius: '6px',
            fontSize: '0.85rem',
          }}
        />
      ),
    },
    {
      key: 'unit',
      header: 'Unit / Form',
      render: (r, _col, idx) => (
        <input
          type="text"
          value={r.unit || 'Ampoule'}
          placeholder="Ampoule / Vial"
          onChange={(e) => handleItemChange(idx, 'unit', e.target.value)}
          style={{
            width: '105px',
            padding: '0.4rem 0.5rem',
            border: '1px solid var(--border, #cbd5e1)',
            borderRadius: '6px',
            fontSize: '0.85rem',
          }}
        />
      ),
    },
    {
      key: 'quantity',
      header: 'Qty',
      align: 'right',
      render: (r, _col, idx) => (
        <input
          type="number"
          min="1"
          value={r.quantity}
          onChange={(e) => handleItemChange(idx, 'quantity', Math.max(1, parseInt(e.target.value, 10) || 1))}
          style={{
            width: '72px',
            padding: '0.4rem 0.5rem',
            border: '1px solid var(--border, #cbd5e1)',
            borderRadius: '6px',
            textAlign: 'right',
            fontWeight: 700,
            fontSize: '0.85rem',
          }}
        />
      ),
    },
    {
      key: 'coldChain',
      header: '2–8°C',
      align: 'center',
      render: (r, _col, idx) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          <Checkbox
            checked={Boolean(r.coldChain)}
            onChange={(e) => handleItemChange(idx, 'coldChain', e.target.checked)}
            aria-label={`Cold chain for ${r.name || 'item'}`}
          />
          {r.coldChain && <Snowflake size={14} color="#0284c7" />}
        </div>
      ),
    },
    {
      key: 'inCatalog',
      header: 'Catalog',
      render: (r) =>
        r.inCatalog ? (
          <StatusBadge status="active" label="In Catalog" />
        ) : (
          <StatusBadge status="pending" label="External" />
        ),
    },
    {
      key: 'remove',
      header: '',
      align: 'right',
      render: (_r, _col, idx) => (
        <button
          type="button"
          onClick={() => handleRemoveItem(idx)}
          title="Remove item"
          style={{
            border: 'none',
            background: 'transparent',
            color: '#94a3b8',
            cursor: 'pointer',
            padding: '6px',
            minWidth: '36px',
            minHeight: '36px',
          }}
        >
          <Trash2 size={15} />
        </button>
      ),
    },
  ];

  // ── Columns for Step 2 Suppliers DataTable ─────────────────────────────────
  const supplierColumns = [
    {
      key: 'select',
      header: 'Ask',
      align: 'center',
      render: (s) => {
        const checked = selectedSupplierIds.includes(s.id);
        return (
          <Checkbox
            checked={checked}
            onChange={() => toggleSupplier(s)}
            aria-label={`Select ${s.companyName}`}
          />
        );
      },
    },
    {
      key: 'companyName',
      header: 'Supplier',
      render: (s) => {
        const reason = reasonById[s.id];
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '0.88rem', color: '#0f172a' }}>{s.companyName}</strong>
              {reason && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: '#0369a1',
                    backgroundColor: '#e0f2fe',
                    padding: '1px 6px',
                    borderRadius: '999px',
                  }}
                >
                  Recommended
                </span>
              )}
              {s.customerReferenceCode && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 600,
                    color: '#475569',
                    backgroundColor: '#f1f5f9',
                    padding: '1px 6px',
                    borderRadius: '4px',
                  }}
                >
                  Acct #{s.customerReferenceCode}
                </span>
              )}
            </div>
            <span style={{ fontSize: '0.76rem', color: '#64748b' }}>
              {s.category} {s.contactName ? `· Attn: ${s.contactName}` : ''}
            </span>
          </div>
        );
      },
    },
    {
      key: 'country',
      header: 'Country',
      render: (s) => (
        <span style={{ fontSize: '0.82rem', color: '#334155' }}>
          {s.country || '—'}
        </span>
      ),
    },
    {
      key: 'email',
      header: 'Email (Inline Editable)',
      render: (s) => {
        const isEditing = editingEmailId === s.id;
        if (isEditing) {
          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <input
                type="email"
                value={editingEmailVal}
                onChange={(e) => setEditingEmailVal(e.target.value)}
                placeholder="export@supplier.com"
                style={{
                  width: '185px',
                  padding: '0.3rem 0.45rem',
                  border: '1px solid #3b82f6',
                  borderRadius: '4px',
                  fontSize: '0.8rem',
                }}
              />
              <button
                type="button"
                disabled={savingEmailId === s.id}
                onClick={() => handleSaveInlineEmail(s.id)}
                title="Save email"
                style={{
                  border: 'none',
                  background: '#16a34a',
                  color: '#fff',
                  borderRadius: '4px',
                  padding: '4px 7px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
              >
                {savingEmailId === s.id ? '...' : '✓'}
              </button>
              <button
                type="button"
                onClick={() => setEditingEmailId(null)}
                title="Cancel"
                style={{
                  border: '1px solid #cbd5e1',
                  background: '#fff',
                  color: '#64748b',
                  borderRadius: '4px',
                  padding: '4px 7px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
              >
                ✕
              </button>
            </div>
          );
        }

        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            {s.email ? (
              <span style={{ fontSize: '0.82rem', color: '#0f172a', fontFamily: 'monospace' }}>{s.email}</span>
            ) : (
              <span style={{ fontSize: '0.78rem', color: '#d97706', fontWeight: 600 }}>No email on file</span>
            )}
            <button
              type="button"
              onClick={() => {
                setEditingEmailId(s.id);
                setEditingEmailVal(s.email || '');
              }}
              title="Edit supplier email"
              style={{
                border: 'none',
                background: 'transparent',
                color: '#64748b',
                opacity: 0.65,
                cursor: 'pointer',
                padding: '2px',
                flexShrink: 0,
              }}
            >
              <Edit3 size={13} />
            </button>
          </div>
        );
      },
    },
  ];

  // ── Footer actions per step ────────────────────────────────────────────────
  const renderFooter = () => {
    if (step === 1) {
      return (
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button type="button" onClick={onClose} className="gcp-btn gcp-btn--secondary" style={{ minHeight: '44px' }}>
            Cancel
          </button>
          <button
            type="button"
            onClick={goToStep2}
            disabled={validItems.length === 0 || parsingItems}
            className="gcp-btn gcp-btn--primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', minHeight: '44px' }}
          >
            Choose Suppliers ({validItems.length} items) <ChevronRight size={16} />
          </button>
        </div>
      );
    }

    if (step === 2) {
      return (
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="gcp-btn gcp-btn--secondary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', minHeight: '44px' }}
          >
            <ChevronLeft size={16} /> Back to Items
          </button>
          <button
            type="button"
            onClick={handleGenerateDrafts}
            disabled={generatingDrafts || selectedSuppliers.length === 0}
            className="gcp-btn gcp-btn--primary"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', minHeight: '44px' }}
          >
            {generatingDrafts ? <Loader2 size={16} className="spin" /> : <Sparkles size={16} />}
            {generatingDrafts
              ? 'Generating Personalized Emails...'
              : `Generate Emails (${selectedSuppliers.length} suppliers)`}
          </button>
        </div>
      );
    }

    return (
      <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '0.75rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => setStep(2)}
          disabled={dispatching}
          className="gcp-btn gcp-btn--secondary"
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', minHeight: '44px' }}
        >
          <ChevronLeft size={16} /> Edit Suppliers
        </button>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {dispatchResult?.sentCount > 0 && deliveryMode === 'live' ? (
            <button type="button" onClick={onClose} className="gcp-btn gcp-btn--primary" style={{ minHeight: '44px' }}>
              Done & Close
            </button>
          ) : (
            <button
              type="button"
              onClick={handleDispatchEmails}
              disabled={dispatching || activeSendCount === 0}
              className="gcp-btn gcp-btn--primary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', minHeight: '44px' }}
            >
              {dispatching ? <Loader2 size={16} className="spin" /> : <Send size={16} />}
              {dispatching
                ? `Sending via ${SENDER_EMAIL}...`
                : deliveryMode === 'test'
                ? `Send ${activeSendCount} Test Preview(s)`
                : `Send ${activeSendCount} Email(s) from ${SENDER_EMAIL}`}
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <StandardDrawer
      isOpen={isOpen}
      onClose={onClose}
      title="Multi-Supplier RFQ Dispatch"
      subtitle={`Step ${step} of 3 · Sender: ${SENDER_EMAIL}`}
      width="min(96vw, 1080px)"
      footer={renderFooter()}
    >
      {/* ── Stepper Header ── */}
      <div
        style={{
          display: 'flex',
          gap: '0.5rem',
          marginBottom: '1.25rem',
          flexWrap: 'wrap',
        }}
      >
        {[
          { num: 1, label: '1. Items & Destination' },
          { num: 2, label: `2. Select Suppliers (${selectedSuppliers.length})` },
          { num: 3, label: '3. Personalize & Send' },
        ].map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num === 1) setStep(1);
                if (s.num === 2 && validItems.length > 0) setStep(2);
                if (s.num === 3 && drafts.length > 0) setStep(3);
              }}
              style={{
                flex: '1 1 160px',
                minHeight: '44px',
                padding: '0.55rem 0.85rem',
                borderRadius: '8px',
                border: active ? '1.5px solid var(--color-primary, #003666)' : '1px solid #e2e8f0',
                backgroundColor: active ? '#eff6ff' : done ? '#f0fdf4' : '#f8fafc',
                color: active ? '#003666' : done ? '#15803d' : '#64748b',
                fontWeight: active ? 700 : 600,
                fontSize: '0.82rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '6px',
                cursor: 'pointer',
              }}
            >
              {done && <CheckCircle size={14} />}
              {s.label}
            </button>
          );
        })}
      </div>

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* STEP 1: ITEMS & CONTEXT                                             */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '0.75rem',
              padding: '0.9rem',
              backgroundColor: '#f8fafc',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
            }}
          >
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                Internal Client Reference (not shared with suppliers)
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="e.g. Lorenzo — PHARMAMEDIC EXPORT, S.L."
                style={{ width: '100%', padding: '0.5rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                Delivery / Export Destination
              </label>
              <input
                type="text"
                value={deliveryDestination}
                onChange={(e) => setDeliveryDestination(e.target.value)}
                placeholder="e.g. Madrid, Spain (EU) or Dubai, UAE"
                style={{ width: '100%', padding: '0.5rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                Special AI Instructions (optional)
              </label>
              <input
                type="text"
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="e.g. Ask for box pack sizes & min expiry"
                style={{ width: '100%', padding: '0.5rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem' }}
              />
            </div>
          </div>

          {/* Quick Import Toolbar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <label
                htmlFor="multi-rfq-file-input"
                className="gcp-btn gcp-btn--secondary"
                style={{ cursor: parsingItems ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '44px' }}
              >
                {parsingItems ? <Loader2 size={15} className="spin" /> : <Upload size={15} />}
                Upload Image / PDF / Excel
              </label>
              <input
                id="multi-rfq-file-input"
                type="file"
                accept="image/*,.pdf,.csv,.xlsx,.xls"
                onChange={handleFileImport}
                disabled={parsingItems}
                style={{ display: 'none' }}
              />

              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                disabled={parsingItems}
                className="gcp-btn gcp-btn--secondary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '44px' }}
              >
                <Sparkles size={15} /> Paste Text / WhatsApp
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddItem}
              className="gcp-btn gcp-btn--secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minHeight: '44px' }}
            >
              <Plus size={15} /> Add Item Row
            </button>
          </div>

          {showPasteBox && (
            <div style={{ padding: '0.85rem', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #cbd5e1' }}>
              <textarea
                rows={4}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste product list here (e.g. Ephedrine 50 mg - 20 ampoules, Cisatracurium 20 mg - 50 ampoules...)"
                style={{ width: '100%', padding: '0.55rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.85rem', marginBottom: '0.5rem' }}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                <button type="button" onClick={() => setShowPasteBox(false)} className="gcp-btn gcp-btn--secondary">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleTextImport}
                  disabled={parsingItems}
                  className="gcp-btn gcp-btn--primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  {parsingItems ? <Loader2 size={14} className="spin" /> : <Sparkles size={14} />}
                  Extract with AI
                </button>
              </div>
            </div>
          )}

          <div className="gcp-table-container">
            <DataTable
              columns={itemColumns}
              data={items}
              keyField="id"
              pagination={false}
              emptyTitle="No items added"
              emptyDescription="Upload an image/PDF or add product rows manually."
            />
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* STEP 2: SELECT SUPPLIERS                                            */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <OptionChipGroup
              ariaLabel="Filter suppliers by category"
              value={supplierGroupFilter}
              onChange={setSupplierGroupFilter}
              options={SUPPLIER_GROUP_OPTIONS}
              mobileGrid={false}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 280px' }}>
              <GlobalSearchBar
                value={supplierSearch}
                onChange={setSupplierSearch}
                placeholder="Search supplier name, email, country, or contact..."
                resultCount={filteredSuppliers.length}
                namespace="multi-rfq-suppliers"
                size="md"
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Checkbox
                label="With email only"
                checked={withEmailOnly}
                onChange={(e) => setWithEmailOnly(e.target.checked)}
              />
              {recommendedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedSupplierIds(recommendedIds)}
                  className="gcp-btn gcp-btn--secondary"
                  style={{ minHeight: '40px', fontSize: '0.8rem' }}
                >
                  Select Recommended ({recommendedIds.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedSupplierIds([])}
                className="gcp-btn gcp-btn--secondary"
                style={{ minHeight: '40px', fontSize: '0.8rem' }}
              >
                Clear ({selectedSupplierIds.length})
              </button>
            </div>
          </div>

          <div className="gcp-table-container">
            <DataTable
              columns={supplierColumns}
              data={filteredSuppliers}
              keyField="id"
              isLoading={loadingSuppliers}
              initialRowsPerPage={15}
              emptyTitle="No matching suppliers"
              emptyDescription="Try clearing the filter or unchecking 'With email only' to add an email inline."
            />
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* STEP 3: PERSONALIZED DRAFTS & DISPATCH                              */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Dispatch Banner & Mode Switch */}
          <div
            style={{
              padding: '0.9rem 1rem',
              borderRadius: '10px',
              backgroundColor: deliveryMode === 'test' ? '#fffbeb' : '#eff6ff',
              border: deliveryMode === 'test' ? '1px solid #fcd34d' : '1px solid #bfdbfe',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.7rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.86rem', fontWeight: 700, color: '#0f172a' }}>
                <Mail size={16} color="#003666" />
                <span>Sender: <code>{SENDER_EMAIL}</code></span>
                {batchGroupId && <span style={{ color: '#64748b', fontWeight: 500 }}>· Batch {batchGroupId}</span>}
              </div>

              <OptionChipGroup
                ariaLabel="Email delivery mode"
                value={deliveryMode}
                onChange={setDeliveryMode}
                options={DELIVERY_MODE_OPTIONS}
                mobileGrid={false}
              />
            </div>

            {deliveryMode === 'test' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', fontSize: '0.82rem', color: '#92400e' }}>
                <strong>Test Recipient:</strong>
                <input
                  type="email"
                  value={testRecipientEmail}
                  onChange={(e) => setTestRecipientEmail(e.target.value)}
                  style={{ padding: '0.3rem 0.5rem', borderRadius: '5px', border: '1px solid #f59e0b', width: '240px' }}
                />
                <span>Real suppliers will NOT receive emails in Test Preview mode.</span>
              </div>
            )}
          </div>

          {/* Dispatch Results Summary */}
          {dispatchResult && (
            <div
              style={{
                padding: '0.9rem 1rem',
                borderRadius: '10px',
                backgroundColor: dispatchResult.failedCount === 0 ? '#f0fdf4' : '#fef2f2',
                border: dispatchResult.failedCount === 0 ? '1px solid #86efac' : '1px solid #fca5a5',
                fontSize: '0.85rem',
              }}
            >
              <div style={{ fontWeight: 700, marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {dispatchResult.failedCount === 0 ? <CheckCircle size={16} color="#16a34a" /> : <AlertTriangle size={16} color="#dc2626" />}
                <span>
                  Sent: {dispatchResult.sentCount} · Failed: {dispatchResult.failedCount} · Skipped: {dispatchResult.skippedCount}
                </span>
              </div>
              {dispatchResult.authenticatedAsSender === false && (
                <div style={{ color: '#b45309', fontSize: '0.8rem', marginBottom: '6px' }}>
                  Note: Firebase secret <code>GMAIL_USER</code> is not currently set to <code>{SENDER_EMAIL}</code>, so Gmail SMTP may display the configured secret account as sender with <code>Reply-To: {SENDER_EMAIL}</code>.
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {(dispatchResult.results || []).map((r, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <StatusBadge status={r.status === 'sent' ? 'active' : r.status === 'failed' ? 'error' : 'inactive'} label={r.status} />
                    <strong>{r.supplierName}</strong>
                    <span style={{ color: '#64748b' }}>({r.supplierEmail || '—'})</span>
                    {r.prfqId && <code>{r.prfqId}</code>}
                    {r.error && <span style={{ color: '#dc2626' }}>{r.error}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Supplier Tabs */}
          <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
            {drafts.map((d, idx) => {
              const isActive = idx === activeDraftIdx;
              return (
                <button
                  key={d.supplierId || idx}
                  type="button"
                  onClick={() => setActiveDraftIdx(idx)}
                  style={{
                    padding: '0.45rem 0.75rem',
                    borderRadius: '8px',
                    border: isActive ? '1.5px solid #003666' : '1px solid #e2e8f0',
                    backgroundColor: d.skip ? '#f1f5f9' : isActive ? '#eff6ff' : '#ffffff',
                    color: d.skip ? '#94a3b8' : isActive ? '#003666' : '#334155',
                    textDecoration: d.skip ? 'line-through' : 'none',
                    fontWeight: isActive ? 700 : 600,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    minHeight: '40px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  <Building2 size={13} />
                  {d.supplierName}
                  <span style={{ fontSize: '0.7rem', textTransform: 'uppercase', opacity: 0.75 }}>({d.language})</span>
                </button>
              );
            })}
          </div>

          {/* Active Draft Editor & Preview */}
          {activeDraft && (
            <div
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '10px',
                padding: '1rem',
                backgroundColor: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div style={{ fontSize: '0.84rem', color: '#334155' }}>
                  <strong>To:</strong> <code>{activeDraft.supplierEmail}</code>
                  {activeDraft.contactName && <span> ({activeDraft.contactName})</span>}
                  <span style={{ marginLeft: '8px', color: '#64748b' }}>· Ref: {activeDraft.prfqId}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <Checkbox
                    label="Skip this supplier"
                    checked={Boolean(activeDraft.skip)}
                    onChange={(e) => handleDraftFieldChange(activeDraftIdx, 'skip', e.target.checked)}
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewHtmlMode((v) => !v)}
                    className="gcp-btn gcp-btn--secondary"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.78rem' }}
                  >
                    <Eye size={14} /> {previewHtmlMode ? 'Edit Text Body' : 'Preview HTML Email'}
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                  Subject
                </label>
                <input
                  type="text"
                  value={activeDraft.subject}
                  onChange={(e) => handleDraftFieldChange(activeDraftIdx, 'subject', e.target.value)}
                  style={{ width: '100%', padding: '0.5rem 0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.88rem', fontWeight: 600 }}
                />
              </div>

              {previewHtmlMode ? (
                <div
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '1rem',
                    backgroundColor: '#fafafa',
                    maxHeight: '360px',
                    overflowY: 'auto',
                  }}
                  dangerouslySetInnerHTML={{ __html: activeDraft.htmlBody || '' }}
                />
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#475569', marginBottom: '4px' }}>
                    Plain Text Body (note: editing text updates plain text; HTML preview stays formatted unless cleared)
                  </label>
                  <textarea
                    rows={12}
                    value={activeDraft.textBody}
                    onChange={(e) => {
                      const nextText = e.target.value;
                      setDrafts((prev) =>
                        prev.map((d, i) =>
                          i === activeDraftIdx
                            ? {
                                ...d,
                                textBody: nextText,
                                htmlBody: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;white-space:pre-line;font-size:14px;line-height:1.6;color:#1e293b;">${nextText
                                  .replace(/&/g, '&amp;')
                                  .replace(/</g, '&lt;')
                                  .replace(/>/g, '&gt;')}</div>`,
                              }
                            : d
                        )
                      );
                    }}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '6px', border: '1px solid #cbd5e1', fontSize: '0.83rem', fontFamily: 'monospace' }}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </StandardDrawer>
  );
}
