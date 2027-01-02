import React, { useState, useRef, useEffect, useCallback } from 'react';
import StatusBadge from '../../ui/StatusBadge';
import { CopyableId, AppActionGroup } from '../../ui';
import InlineEditableCell from '../../ui/InlineEditableCell';
import Package from 'lucide-react/dist/esm/icons/package';
import Layers from 'lucide-react/dist/esm/icons/layers';
import { Check, X, Edit2 } from 'lucide-react';
import { openSupplierAI } from '../../../utils/openModuleAI';

/**
 * CategoryPills — inline display + multi-select editor for supplier categoryIds[].
 * Shows category labels as colored pills. Clicking opens a checklist dropdown.
 */
function CategoryPills({ categoryIds = [], allCategories = [], onSave }) {
  const [isEditing, setIsEditing] = useState(false);
  const [selected, setSelected] = useState([...categoryIds]);
  const [prevCategoryIds, setPrevCategoryIds] = useState(categoryIds);
  const [isSaving, setIsSaving] = useState(false);
  const wrapRef = useRef(null);

  // Sync state if categoryIds prop changes while not editing
  if (!isEditing && prevCategoryIds !== categoryIds) {
    setPrevCategoryIds(categoryIds);
    setSelected([...categoryIds]);
  }

  const handleSave = useCallback(async () => {
    if (arraysEqual(selected, categoryIds)) {
      setIsEditing(false);
      return;
    }
    setIsSaving(true);
    try {
      await onSave(selected);
      setIsEditing(false);
    } catch (err) {
      console.error('CategoryPills save failed:', err);
    } finally {
      setIsSaving(false);
    }
  }, [categoryIds, onSave, selected]);

  // Close on outside click
  useEffect(() => {
    if (!isEditing) return;
    const handler = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        // auto-save on blur
        handleSave();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isEditing, handleSave]);

  const toggleCat = (catId) => {
    setSelected(prev => prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId]);
  };

  // Pill color palette — cycles through a set of muted accent colors
  const pillColors = [
    { bg: '#eff6ff', fg: '#2563eb' },
    { bg: '#f0fdf4', fg: '#16a34a' },
    { bg: '#fdf4ff', fg: '#a855f7' },
    { bg: '#fffbeb', fg: '#d97706' },
    { bg: '#fef2f2', fg: '#dc2626' },
    { bg: '#f0fdfa', fg: '#0d9488' },
    { bg: '#faf5ff', fg: '#7c3aed' },
  ];

  const getCatLabel = (catId) => {
    const cat = allCategories.find(c => c.id === catId);
    return cat ? (cat.labelEn || cat.label || catId) : catId.replace(/_/g, ' ');
  };

  const getCatIcon = (catId) => {
    const cat = allCategories.find(c => c.id === catId);
    return cat?.icon || '';
  };

  if (isEditing) {
    return (
      <div ref={wrapRef} style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
        {/* Dropdown checklist */}
        <div style={{
          position: 'absolute', top: 0, left: 0, zIndex: 50,
          background: 'var(--surface-raised, #fff)',
          border: '1px solid var(--border)',
          borderRadius: '8px',
          boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          padding: '0.4rem 0',
          minWidth: '220px',
          maxHeight: '260px',
          overflowY: 'auto',
        }}>
          {allCategories.map(cat => {
            const isChecked = selected.includes(cat.id);
            return (
              <label key={cat.id} style={{
                display: 'flex', alignItems: 'center', gap: '8px',
                padding: '0.35rem 0.75rem',
                cursor: 'pointer',
                fontSize: '0.78rem',
                color: 'var(--text-main)',
                transition: 'background 0.15s',
                background: isChecked ? 'var(--primary-light, #eff6ff)' : 'transparent',
              }}
                onMouseEnter={(e) => { if (!isChecked) e.currentTarget.style.background = 'var(--surface-hover, #f8fafc)'; }}
                onMouseLeave={(e) => { if (!isChecked) e.currentTarget.style.background = 'transparent'; else e.currentTarget.style.background = 'var(--primary-light, #eff6ff)'; }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleCat(cat.id)}
                  style={{ width: '14px', height: '14px', accentColor: 'var(--primary)', cursor: 'pointer' }}
                />
                <span>{cat.icon || ''} {cat.labelEn || cat.label}</span>
              </label>
            );
          })}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '4px', padding: '0.35rem 0.75rem', borderTop: '1px solid var(--border)', marginTop: '0.25rem' }}>
            {isSaving ? (
              <div className="spinner" style={{ width: '12px', height: '12px', borderWidth: '2px' }} />
            ) : (
              <>
                <button
                  onMouseDown={(e) => { e.preventDefault(); handleSave(); }}
                  style={{ background: 'none', border: 'none', padding: '2px 6px', cursor: 'pointer', color: 'var(--color-success, #16a34a)', display: 'flex', alignItems: 'center', fontSize: '0.72rem', fontWeight: 700, gap: '3px' }}
                  title="Save"
                >
                  <Check size={12} strokeWidth={3} /> Save
                </button>
                <button
                  onMouseDown={(e) => { e.preventDefault(); setSelected([...categoryIds]); setIsEditing(false); }}
                  style={{ background: 'none', border: 'none', padding: '2px 6px', cursor: 'pointer', color: 'var(--color-danger, #dc2626)', display: 'flex', alignItems: 'center', fontSize: '0.72rem', fontWeight: 700, gap: '3px' }}
                  title="Cancel"
                >
                  <X size={12} strokeWidth={3} /> Cancel
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // View mode — pills
  const displayIds = categoryIds.length > 0 ? categoryIds : [];
  return (
    <div
      className="inline-editable-trigger"
      onClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
      style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', alignItems: 'center', cursor: 'pointer', padding: '2px 0' }}
      title="Click to edit categories"
      onMouseEnter={(e) => { const icon = e.currentTarget.querySelector('.cat-edit-icon'); if (icon) icon.style.opacity = '1'; }}
      onMouseLeave={(e) => { const icon = e.currentTarget.querySelector('.cat-edit-icon'); if (icon) icon.style.opacity = '0.5'; }}
    >
      {displayIds.length === 0 ? (
        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', opacity: 0.6 }}>No categories</span>
      ) : (
        displayIds.slice(0, 3).map((catId, idx) => {
          const color = pillColors[idx % pillColors.length];
          return (
            <span key={catId} style={{
              display: 'inline-flex', alignItems: 'center', gap: '3px',
              padding: '1px 8px', borderRadius: '10px',
              fontSize: '0.68rem', fontWeight: 600,
              background: color.bg, color: color.fg,
              lineHeight: '1.6', whiteSpace: 'nowrap',
            }}>
              {getCatIcon(catId)} {getCatLabel(catId)}
            </span>
          );
        })
      )}
      {displayIds.length > 3 && (
        <span style={{ fontSize: '0.65rem', fontWeight: 700, color: 'var(--text-muted)', padding: '1px 4px' }}>+{displayIds.length - 3}</span>
      )}
      <span className="cat-edit-icon" style={{ opacity: 0.5, transition: 'opacity 0.2s', color: 'var(--primary)', flexShrink: 0, marginLeft: '2px' }}>
        <Edit2 size={11} />
      </span>
    </div>
  );
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  const sorted1 = [...a].sort();
  const sorted2 = [...b].sort();
  return sorted1.every((v, i) => v === sorted2[i]);
}

/**
 * Compute lightweight onboarding completeness from fields already on the supplier doc.
 * Checks 4 operational pillars: Regulatory PDFs, Zoho Bigin link, Email, and IBAN.
 */
export function computeSupplierOnboarding(item = {}) {
  const hasDocs = Number(item.documentsCount || 0) > 0;
  const hasBigin = Boolean(item.zohoBiginAccountId);
  const contacts = Array.isArray(item.contacts) ? item.contacts : [];
  const hasEmail = Boolean(item.email || contacts.some((c) => c?.email));
  const hasIban = Boolean(item.iban || item.bankDetails?.iban);
  const doneCount = [hasDocs, hasBigin, hasEmail, hasIban].filter(Boolean).length;
  return { hasDocs, hasBigin, hasEmail, hasIban, doneCount, pct: Math.round((doneCount / 4) * 100) };
}

export const getSupplierColumns = ({
  sortConfig,
  setSortConfig,
  onAction,
  onUpdateField,
  supplierOptions = [],
  allCategories = [],
}) => {
  const handleSort = (key) => {
    const direction = sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc';
    setSortConfig({ key, direction });
  };

  const resolveRecord = (val, row) => {
    if (row && typeof row === 'object' && (row.id || row.name || row.companyName)) return row;
    if (val && typeof val === 'object' && (val.id || val.name || val.companyName)) return val;
    return row && typeof row === 'object' ? row : (val && typeof val === 'object' ? val : {});
  };

  return [
    {
      key: 'companyName',
      width: '28%',
      header: (
        <span onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>
          Supplier {sortConfig.key === 'name' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}
        </span>
      ),
      render: (val, row) => {
        const item = resolveRecord(val, row);
        const name = item.name || item.companyName || item.displayName || (typeof val === 'string' ? val : '') || item.id || '';
        const id = item.id || '';
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <InlineEditableCell
              value={name}
              type="text"
              onSave={(newVal) => {
                if (!newVal || newVal.trim() === '') return;
                onUpdateField(id, 'name', newVal.trim());
                onUpdateField(id, 'companyName', newVal.trim());
                onUpdateField(id, 'displayName', newVal.trim());
              }}
              placeholder="Supplier name"
              style={{ fontWeight: 700 }}
            />
            {id && <CopyableId value={id} iconOnly={true} />}
          </div>
        );
      },
    },

    {
      key: 'country',
      width: '16%',
      header: (
        <span onClick={() => handleSort('country')} style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
          Country {sortConfig.key === 'country' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}
        </span>
      ),
      render: (val, row) => {
        const item = resolveRecord(val, row);
        const countryVal = item.country || (typeof val === 'string' ? val : '') || '';
        return (
          <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            <InlineEditableCell
              value={countryVal}
              onSave={(newVal) => onUpdateField(item.id, 'country', newVal)}
              placeholder="N/A"
            />
          </div>
        );
      },
    },

    {
      key: 'categoryIds',
      width: '16%',
      header: 'Categories',
      render: (val, row) => {
        const item = resolveRecord(val, row);
        const rawCats = (Array.isArray(item.categoryIds) && item.categoryIds.length > 0)
          ? item.categoryIds
          : ((Array.isArray(item.productCategories) && item.productCategories.length > 0)
            ? item.productCategories
            : ((Array.isArray(item.categories) && item.categories.length > 0)
              ? item.categories
              : (Array.isArray(val) && val.length > 0 ? val : (item.categoryId ? [item.categoryId] : []))));
        const categoryIds = Array.isArray(rawCats) ? rawCats : [];
        return (
          <CategoryPills
            categoryIds={categoryIds}
            allCategories={allCategories}
            onSave={(newIds) => onUpdateField(item.id, 'categoryIds', newIds)}
          />
        );
      },
    },

    {
      key: 'status',
      width: '14%',
      header: <span>Status</span>,
      render: (val, row) => {
        const item = resolveRecord(val, row);
        const isB2BActive = item.statusB2B === 'active' || (!item.statusB2B && item.status === 'active');
        const isB2CActive = item.statusB2C === 'active';
        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
            <StatusBadge status={isB2BActive ? 'active' : (item.statusB2B || item.status || 'inactive')} />
            {isB2CActive && (
              <span style={{ fontSize: '0.65rem', background: '#eff6ff', color: '#2563eb', padding: '1px 5px', borderRadius: '4px', fontWeight: 600 }} title="B2C Enabled">
                +B2C
              </span>
            )}
          </div>
        );
      },
    },

    {
      key: 'onboarding',
      width: '14%',
      header: <span>Onboarding</span>,
      render: (val, row) => {
        const item = resolveRecord(val, row);
        const { hasDocs, hasBigin, hasEmail, hasIban, pct } = computeSupplierOnboarding(item);
        const pctColor = pct === 100 ? '#16a34a' : pct >= 50 ? '#d97706' : '#dc2626';
        const pillStyle = (ok) => ({
          fontSize: '0.6rem',
          fontWeight: 700,
          padding: '1px 4px',
          borderRadius: '4px',
          lineHeight: 1.3,
          backgroundColor: ok ? '#f0fdf4' : '#f1f5f9',
          color: ok ? '#15803d' : '#94a3b8',
          border: `1px solid ${ok ? '#bbf7d0' : '#e2e8f0'}`,
        });
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }} title={`Onboarding ${pct}% — PDF · Bigin · Email · IBAN`}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, color: pctColor }}>{pct}% ready</span>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px' }}>
              <span style={pillStyle(hasDocs)}>PDF</span>
              <span style={pillStyle(hasBigin)}>CRM</span>
              <span style={pillStyle(hasEmail)}>Mail</span>
              <span style={pillStyle(hasIban)}>IBAN</span>
            </div>
          </div>
        );
      },
    },

    {
      key: 'variantsSupplied',
      width: '11%',
      header: (
        <span onClick={() => handleSort('variantsSupplied')} style={{ cursor: 'pointer' }}>
          Items {sortConfig.key === 'variantsSupplied' ? (sortConfig.direction === 'asc' ? '▲' : '▼') : ''}
        </span>
      ),
      render: (val, row) => {
        const item = resolveRecord(val, row);
        const variants = item.variantsSupplied ?? item.analytics?.totalVariants ?? (typeof val === 'number' ? val : null);
        const products = item.productsSupplied ?? item.analytics?.totalProducts ?? 0;

        return (
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: '2px', cursor: 'pointer' }}
            onClick={(e) => { e.stopPropagation(); onAction?.('view-catalog', item); }}
            title="Click to view catalog"
          >
            {/* Variants — PRIMARY (bold, linked) */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Layers size={11} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
              <span style={{
                fontWeight: 700,
                color: (variants ?? 0) > 0 ? 'var(--primary)' : 'var(--text-muted)',
                textDecoration: (variants ?? 0) > 0 ? 'underline' : 'none',
                fontSize: '0.85rem',
              }}>
                {variants ?? '—'}
              </span>
              <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>vars</span>
            </div>

            {/* Products — SECONDARY (muted, smaller) */}
            {products > 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Package size={11} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                <span style={{ fontWeight: 500, color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                  {products}
                </span>
                <span style={{ fontSize: '0.63rem', color: 'var(--text-muted)' }}>SKUs</span>
              </div>
            )}
          </div>
        );
      },
    },

    {
      key: 'actions',
      width: '16%',
      header: 'Actions',
      render: (val, row) => {
        const supplier = resolveRecord(val, row);
        return (
          <AppActionGroup
            maxVisible={3}
            actions={[
              {
                label: 'AI Procurement Intelligence',
                type: 'sparkles',
                onClick: (e) => {
                  e.stopPropagation();
                  openSupplierAI({
                    id: supplier.id,
                    name: supplier.name || supplier.companyName || supplier.displayName,
                    country: supplier.country,
                    statusB2B: supplier.statusB2B,
                    statusB2C: supplier.statusB2C,
                    variantsSupplied: supplier.variantsSupplied ?? supplier.analytics?.totalVariants,
                    productsSupplied: supplier.productsSupplied ?? supplier.analytics?.totalProducts,
                    categoryIds: supplier.categoryIds,
                    leadTime: supplier.leadTime,
                    minOrder: supplier.minOrder,
                    certifications: supplier.certifications,
                    rfqCount: supplier.rfqCount ?? supplier.analytics?.rfqCount,
                    orderCount: supplier.orderCount ?? supplier.analytics?.orderCount,
                    totalSpend: supplier.totalSpend ?? supplier.analytics?.totalSpend,
                    reliabilityScore: supplier.reliabilityScore,
                  });
                },
              },
              {
                label: 'View Catalog',
                type: 'inventory',
                onClick: (e) => { e.stopPropagation(); onAction?.('view-catalog', supplier); },
              },
              {
                label: 'View Details',
                type: 'edit',
                onClick: (e) => { e.stopPropagation(); onAction?.('edit', supplier); },
              },
              supplier.statusB2B === 'active'
                ? { label: 'Suspend B2B', type: 'pause', danger: true, onClick: (e) => { e.stopPropagation(); onAction?.('suspend-b2b', supplier); } }
                : { label: 'Activate B2B', type: 'activate', onClick: (e) => { e.stopPropagation(); onAction?.('activate-b2b', supplier); } },
              {
                label: 'Archive Supplier',
                type: 'archive',
                danger: true,
                onClick: (e) => { e.stopPropagation(); onAction?.('archive', supplier); },
              },
            ]}
          />
        );
      },
    },
  ];
};
