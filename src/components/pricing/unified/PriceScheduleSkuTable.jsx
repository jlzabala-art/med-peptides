'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import {
  ExternalLink,
  FileDown,
  FileText,
  Snowflake,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';

import DataTable from '@/components/ui/DataTable';
import StatusBadge from '@/components/ui/StatusBadge';
import TabSkeleton from '@/components/ui/TabSkeleton';
import InlineEditableCell from '@/components/ui/InlineEditableCell';
import EmptyState from '@/components/ui/EmptyState';
import CopyableId from '@/components/ui/CopyableId';
import DocumentPreviewModal from '@/components/ui/DocumentPreviewModal';
import ProductDetailInline from './ProductDetailInline';
import PriceDisplay from '@/components/pricing/PriceDisplay';
import PriceScheduleRowActions from '@/components/pricing/shared/PriceScheduleRowActions';

import {
  fetchGroupProductsWithCache,
  updateScheduleProductCost,
  updateScheduleProductStock,
} from '@/hooks/pricing/usePriceSchedulesData';
import { exportPriceSchedulePdf } from '@/utils/exportPriceSchedulePdf';

/**
 * PriceScheduleSkuTable
 * ─────────────────────────────────────────────────────────────────────────────
 * Live SKU DataTable for an active Price Schedule catalog.
 * Golden Rules Compliance: #1, #2, #3, #4, #5, #8, #11, #20, #23, #30.
 */
export default function PriceScheduleSkuTable({
  group,
  tier,
  effectiveTier = tier,
  priceFor,
  formatPrice,
  isAdmin,
  lang = 'en',
  searchQuery = '',
  selectedBrand = 'all',
  onBrandChange,
  selectedSubcategory = 'all',
  onSubcategoryChange,
  coldChainOnly = false,
  inStockOnly = false,
  onClearFilters,
  onStatsChange,
  canViewPrices = effectiveTier !== 'guest',
}) {
  const isEs = lang === 'es';
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState([]);
  const [pdfPreviewState, setPdfPreviewState] = useState({ open: false, blob: null, name: '' });

  const loadProducts = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    try {
      const items = await fetchGroupProductsWithCache(group.id, group.fetchGroup, {
        forceRefresh,
        isAdmin,
      });
      setProducts(items);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [group.id, group.fetchGroup, isAdmin]);

  useEffect(() => {
    setSelectedIds([]);
    loadProducts(false);
  }, [loadProducts]);

  // Distinct brand/manufacturer categories in catalog (case-insensitive deduplication)
  const availableBrands = useMemo(() => {
    const brandMap = new Map();
    const scoreBrandLabel = (str) => {
      if (str !== str.toLowerCase() && str !== str.toUpperCase()) return 2; // Mixed/Title Case preferred
      if (str === str.toUpperCase()) return 1;
      return 0;
    };
    products.forEach((p) => {
      const raw = String(p.brand || (p.manufacturer ? p.manufacturer.split(' ')[0] : '')).trim();
      if (!raw) return;
      const key = raw.toLowerCase();
      const prev = brandMap.get(key);
      if (!prev || scoreBrandLabel(raw) > scoreBrandLabel(prev)) {
        brandMap.set(key, raw);
      }
    });
    return Array.from(brandMap.values()).sort((a, b) => a.localeCompare(b));
  }, [products]);

  // Distinct clinical subcategories (e.g. Biostimulators, Fine Lines, Polynucleotides)
  const availableSubcategories = useMemo(() => {
    const set = new Set();
    products.forEach((p) => {
      if (p.subcategory) set.add(p.subcategory);
    });
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    let list = products;

    if (selectedBrand && selectedBrand !== 'all') {
      const targetBrand = selectedBrand.trim().toLowerCase();
      list = list.filter(
        (p) =>
          String(p.brand || '').trim().toLowerCase() === targetBrand ||
          p.manufacturer?.toLowerCase().includes(targetBrand)
      );
    }

    if (selectedSubcategory && selectedSubcategory !== 'all') {
      list = list.filter((p) => p.subcategory === selectedSubcategory);
    }

    if (coldChainOnly) {
      list = list.filter((p) => Boolean(p.requiresColdChain));
    }

    if (inStockOnly) {
      list = list.filter((p) => Boolean(p.inStock));
    }

    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;

    return list.filter(
      (p) =>
        (p.name || '').toLowerCase().includes(q) ||
        (p.canonicalName || '').toLowerCase().includes(q) ||
        (p.id || '').toLowerCase().includes(q) ||
        (p.brand || '').toLowerCase().includes(q) ||
        (p.manufacturer || '').toLowerCase().includes(q) ||
        (p.indication || '').toLowerCase().includes(q) ||
        (p.technology || '').toLowerCase().includes(q) ||
        (p.subcategory || '').toLowerCase().includes(q) ||
        (p.packSize || '').toLowerCase().includes(q) ||
        (p.dosage || '').toLowerCase().includes(q)
    );
  }, [products, searchQuery, selectedBrand, selectedSubcategory, coldChainOnly, inStockOnly]);

  // Report live stats to parent KPI strip
  useEffect(() => {
    if (!onStatsChange) return;
    const inStockCount = filtered.filter((p) => p.inStock).length;
    const coldChainCount = filtered.filter((p) => p.requiresColdChain).length;
    const prices = canViewPrices
      ? filtered
          .map((p) => {
            const r = priceFor(p);
            if (effectiveTier === 'clinic') return r.clinicPrice ?? p.pricing?.clinicPrice ?? r.price;
            return r.wholesalePrice ?? p.pricing?.wholesalePrice ?? r.price;
          })
          .filter((v) => typeof v === 'number' && !Number.isNaN(v) && v > 0)
      : [];

    onStatsChange({
      totalCount: products.length,
      filteredCount: filtered.length,
      inStockCount,
      coldChainCount,
      brandsCount: availableBrands.length,
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
    });
  }, [filtered, products.length, availableBrands.length, effectiveTier, priceFor, onStatsChange, canViewPrices]);

  // Inline Cost Update (Admin only -> Firestore SSOT)
  const handleSaveCost = useCallback(async (row, newCost) => {
    const parsed = Number(newCost);
    if (Number.isNaN(parsed) || parsed <= 0) {
      toast.error('Please enter a valid positive cost');
      return;
    }
    const updated = await updateScheduleProductCost(row, parsed, group.id);
    setProducts((prev) =>
      prev.map((item) =>
        item.id === row.id
          ? {
              ...item,
              cost: updated.cost,
              pricing: updated.pricing,
              wholesalePrice: updated.pricing.wholesalePrice,
              clinicPrice: updated.pricing.clinicPrice,
            }
          : item
      )
    );
    toast.success(`Updated cost & tier cascade for ${row.name || row.id} ✓`);
  }, [group.id]);

  // Inline Stock Toggle (Admin only -> Firestore SSOT)
  const handleToggleStock = useCallback(async (row) => {
    try {
      const nextStock = !row.inStock;
      await updateScheduleProductStock(row, nextStock, group.id);
      setProducts((prev) =>
        prev.map((item) =>
          item.id === row.id
            ? { ...item, inStock: nextStock, status: nextStock ? 'published' : 'draft' }
            : item
        )
      );
      toast.success(`${row.name || row.id} marked as ${nextStock ? 'Active' : 'Draft'} ✓`);
    } catch (err) {
      toast.error(err?.message || 'Failed to update availability');
    }
  }, [group.id]);

  // Export CSV
  const handleExportCsv = useCallback(() => {
    try {
      const targetRows = selectedIds.length
        ? filtered.filter((p) => selectedIds.includes(p.id))
        : filtered;

      const showAdminCols = effectiveTier === 'admin';
      const headers = ['Code/SKU', 'Product Name', 'Brand', 'Presentation', 'Availability'];
      if (showAdminCols) {
        headers.push(`Cost (${group.currency})`, `Mediluxe +15%`, `Wholesale ×1.3225`, `Clinic +45%`);
      } else {
        headers.push(`Price (${group.currency})`);
      }

      const rows = targetRows.map((p) => {
        const resolved = priceFor(p);
        const cost = resolved.costPrice ?? (p.price ? +(p.price / 1.3225).toFixed(2) : 0);
        const mediluxe = resolved.mediluxePrice ?? +(cost * 1.15).toFixed(2);
        const wholesale = resolved.wholesalePrice ?? +(cost * 1.3225).toFixed(2);
        const clinic = resolved.clinicPrice ?? +(cost * 1.45).toFixed(2);

        const rowData = [
          `"${p.id || ''}"`,
          `"${(p.name || p.canonicalName || '').replace(/"/g, '""')}"`,
          `"${(p.brand || p.manufacturer || '').replace(/"/g, '""')}"`,
          `"${(p.packSize || p.dosage || 'Standard').replace(/"/g, '""')}"`,
          p.inStock ? 'Active' : 'Draft',
        ];
        if (showAdminCols) {
          rowData.push(cost, mediluxe, wholesale, clinic);
        } else {
          rowData.push(effectiveTier === 'clinic' ? clinic : wholesale);
        }
        return rowData.join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${group.id}_price_schedule_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success(`Exported ${targetRows.length} SKUs to CSV ✓`);
    } catch {
      toast.error('Failed to export CSV');
    }
  }, [filtered, selectedIds, effectiveTier, group.currency, group.id, priceFor]);

  // Export PDF (Preview first, then print/download)
  const handleExportPdf = useCallback(async (onlySelected = false) => {
    const targetRows = onlySelected && selectedIds.length
      ? filtered.filter((p) => selectedIds.includes(p.id))
      : filtered;

    const blob = await exportPriceSchedulePdf({
      group,
      products: targetRows,
      tier: effectiveTier,
      priceFor,
      formatPrice,
      brandFilter: selectedBrand,
      isSelection: onlySelected && selectedIds.length > 0,
      returnBlob: true,
    });
    const safeId = (group?.id || 'schedule').replace(/[^a-z0-9-_]/gi, '_');
    const dateStr = new Date().toISOString().slice(0, 10);
    setPdfPreviewState({
      open: true,
      blob,
      name: `${safeId}_${effectiveTier}_${dateStr}.pdf`,
    });
  }, [filtered, selectedIds, group, effectiveTier, priceFor, formatPrice, selectedBrand]);

  // Copy Quick Quote for WhatsApp / Email
  const handleCopyQuote = useCallback(() => {
    const targetRows = filtered.filter((p) => selectedIds.includes(p.id));
    if (!targetRows.length) return;

    const quoteTier = effectiveTier === 'clinic' ? 'clinic' : 'wholesale';
    let total = 0;
    const lines = targetRows.map((p) => {
      const r = priceFor(p);
      const unitPrice =
        quoteTier === 'clinic'
          ? (r.clinicPrice ?? p.pricing?.clinicPrice ?? r.price ?? 0)
          : (r.wholesalePrice ?? p.pricing?.wholesalePrice ?? r.price ?? 0);
      total += Number(unitPrice) || 0;
      const pres = p.packSize || p.dosage || '';
      return `• ${p.name || p.id}${pres ? ` (${pres})` : ''} — ${formatPrice(unitPrice, group.currency)}`;
    });

    const header = `*Atlas Health Services — ${group.label} Quote (${quoteTier.toUpperCase()} TIER)*`;
    const footer = `\n*Estimated Subtotal (1× each): ${formatPrice(total, group.currency)}*`;
    navigator.clipboard.writeText(`${header}\n\n${lines.join('\n')}${footer}`);
    toast.success(`Copied ${targetRows.length}-SKU quote to clipboard ✓`);
  }, [filtered, selectedIds, effectiveTier, priceFor, formatPrice, group.currency, group.label]);

  const showAdminWaterfall = isAdmin && effectiveTier === 'admin';

  const columns = useMemo(() => {
    const cols = [
      {
        key: 'name',
        label: isEs ? 'Producto y Presentación' : 'Product & Presentation',
        width: showAdminWaterfall ? '38%' : '58%',
        sortable: true,
        sortValue: (row) => (row.name || row.canonicalName || row.id || '').toLowerCase(),
        render: (val, row) => {
          const brandStr = (row.brand || '').trim();
          const subStr = (row.subcategory || '').trim();
          const metaParts = [];
          if (brandStr) metaParts.push(brandStr);
          if (subStr && !subStr.toLowerCase().startsWith(brandStr.toLowerCase())) {
            metaParts.push(subStr);
          }
          const uniqueMeta = [...new Set(metaParts)].join(' · ');

          return (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontWeight: 600, fontSize: 13, color: '#0f172a', lineHeight: 1.3 }}>
                  {row.name || row.canonicalName || row.id}
                </span>
                {row.id && <CopyableId value={row.id} />}
              </div>
              {(row.packSize || row.dosage) && (
                <div style={{ fontSize: 11, color: '#475569', marginTop: 2, fontWeight: 500 }}>
                  {row.packSize || row.dosage}
                </div>
              )}
              {(uniqueMeta || row.requiresColdChain) && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                  {uniqueMeta && (
                    <span style={{ fontSize: 10, color: '#64748b' }}>
                      {uniqueMeta}
                    </span>
                  )}
                  {row.requiresColdChain && (
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 3,
                        fontSize: 10,
                        fontWeight: 700,
                        color: '#0369a1',
                        background: '#e0f2fe',
                        border: '1px solid #bae6fd',
                        padding: '0px 6px',
                        borderRadius: 10,
                      }}
                      title="Cold Chain 2°C – 8°C Required"
                    >
                      <Snowflake size={10} />
                      <span>2–8°C</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        },
      },
      {
        key: 'status',
        label: isEs ? 'Disponibilidad' : 'Availability',
        width: showAdminWaterfall ? '12%' : '16%',
        sortable: true,
        sortValue: (row) => (row.inStock ? 1 : 0),
        render: (val, row) => (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
            {showAdminWaterfall ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleStock(row);
                }}
                style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                title={isEs ? 'Clic para cambiar disponibilidad en Firestore' : 'Click to toggle availability in Firestore'}
              >
                <StatusBadge status={row.inStock ? 'active' : 'draft'} />
              </button>
            ) : (
              <StatusBadge status={row.inStock ? 'active' : 'draft'} />
            )}
            <span style={{ fontSize: 10, color: '#64748b', fontWeight: 600 }}>
              {row.coldChain
                ? (isEs ? '24–48h EU · 2–8°C' : '24–48h EU · 2–8°C')
                : group?.currency === 'AED'
                  ? (isEs ? '3–5d GCC' : '3–5d GCC')
                  : (isEs ? '24–48h EU' : '24–48h EU')}
            </span>
          </div>
        ),
      },
    ];

    if (showAdminWaterfall) {
      cols.push(
        {
          key: 'adminCost',
          label: isEs ? 'Coste (Base)' : 'Cost (Base)',
          width: '16%',
          sortable: true,
          sortValue: (row) => {
            const resolved = priceFor(row);
            return Number(resolved.costPrice ?? (row.price ? +(row.price / 1.3225).toFixed(2) : 0)) || 0;
          },
          render: (val, row) => {
            const resolved = priceFor(row);
            const cost = resolved.costPrice ?? (row.price ? +(row.price / 1.3225).toFixed(2) : null);
            return (
              <div style={{ fontSize: 12 }} onClick={(e) => e.stopPropagation()}>
                <InlineEditableCell
                  value={cost ?? ''}
                  type="number"
                  format={(v) => (
                    <span style={{ fontWeight: 700, color: '#475569', fontFamily: 'monospace' }}>
                      {formatPrice(Number(v), group.currency)}
                    </span>
                  )}
                  onSave={(newVal) => handleSaveCost(row, newVal)}
                />
                <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>Landed Cost</div>
              </div>
            );
          },
        },
        {
          key: 'wholesalePrice',
          label: isEs ? 'Mayorista' : 'Wholeseller',
          width: '17%',
          sortable: true,
          sortValue: (row) => {
            const resolved = priceFor(row);
            return Number(
              resolved.wholesalePrice ??
              row.pricing?.wholesalePrice ??
              (resolved.costPrice ? +(resolved.costPrice * 1.3225).toFixed(2) : row.price) ??
              0
            ) || 0;
          },
          render: (val, row) => {
            const resolved = priceFor(row);
            const wholesale =
              resolved.wholesalePrice ??
              row.pricing?.wholesalePrice ??
              (resolved.costPrice ? +(resolved.costPrice * 1.3225).toFixed(2) : row.price);
            return (
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#c2410c', fontFamily: 'monospace' }}>
                  {formatPrice(wholesale, group.currency)}
                </div>
                <div style={{ fontSize: 10, color: '#64748b' }}>Public / WS (×1.3225)</div>
              </div>
            );
          },
        },
        {
          key: 'distributorPrice',
          label: isEs ? 'Distribuidor (+15%)' : 'Distributor (+15%)',
          width: '17%',
          sortable: true,
          sortValue: (row) => {
            const resolved = priceFor(row);
            const cost = resolved.costPrice ?? (row.price ? +(row.price / 1.3225).toFixed(2) : null);
            return Number(
              resolved.distributorPrice ??
              resolved.mediluxePrice ??
              row.pricing?.distributorPrice ??
              (cost ? +(cost * 1.15).toFixed(2) : 0)
            ) || 0;
          },
          render: (val, row) => {
            const resolved = priceFor(row);
            const cost = resolved.costPrice ?? (row.price ? +(row.price / 1.3225).toFixed(2) : null);
            const distributor =
              resolved.distributorPrice ??
              resolved.mediluxePrice ??
              row.pricing?.distributorPrice ??
              (cost ? +(cost * 1.15).toFixed(2) : null);
            return (
              <div>
                <div style={{ fontWeight: 700, fontSize: 13, color: '#1d4ed8', fontFamily: 'monospace' }}>
                  {formatPrice(distributor, group.currency)}
                </div>
                <div style={{ fontSize: 10, color: '#64748b' }}>Distributor (+15%)</div>
              </div>
            );
          },
        }
      );
    } else {
      cols.push({
        key: 'price',
        label:
          effectiveTier === 'clinic'
            ? (isAdmin ? 'Clinic / Doctor Price (+45%)' : 'Clinic Price')
            : (isAdmin ? 'Wholesale Price (Cost × 1.3225)' : 'Wholesale Price'),
        width: '26%',
        sortable: true,
        sortValue: (row) => {
          const resolved = priceFor(row);
          return Number(
            effectiveTier === 'clinic'
              ? (resolved.clinicPrice ?? row.pricing?.clinicPrice ?? resolved.price ?? row.price)
              : (resolved.wholesalePrice ?? row.pricing?.wholesalePrice ?? resolved.price ?? row.price)
          ) || 0;
        },
        render: (val, row) => {
          if (!canViewPrices || effectiveTier === 'guest') {
            return <PriceDisplay resolved={{ canViewPrices: false }} isEs={isEs} />;
          }
          const resolved = priceFor(row);
          const amount =
            effectiveTier === 'clinic'
              ? (resolved.clinicPrice ?? row.pricing?.clinicPrice ?? resolved.price ?? row.price)
              : (resolved.wholesalePrice ?? row.pricing?.wholesalePrice ?? resolved.price ?? row.price);
          const numericAmount = Number(amount);
          return (
            <div>
              <div style={{ fontWeight: 700, fontSize: 13, color: numericAmount > 0 ? '#0f172a' : '#5f6368' }}>
                {numericAmount > 0
                  ? formatPrice(numericAmount, group.currency)
                  : (isEs ? 'Bajo Pedido' : 'On Request')}
              </div>
              <div style={{ fontSize: 10, color: numericAmount > 0 ? '#0284c7' : '#64748b', fontWeight: 600 }}>
                {numericAmount > 0
                  ? (effectiveTier === 'clinic' ? 'Clinic Tier' : 'Wholesale Tier')
                  : (isEs ? 'Cotización Directa' : 'Quote Required')}
              </div>
            </div>
          );
        },
      });
    }

    cols.push({
      key: 'actions',
      label: isEs ? 'Acciones' : 'Actions',
      width: '120px',
      align: 'right',
      render: (_val, row) => {
        const resolved = canViewPrices && effectiveTier !== 'guest' ? priceFor(row) : {};
        const amount = canViewPrices && effectiveTier !== 'guest'
          ? (effectiveTier === 'clinic'
              ? (resolved.clinicPrice ?? row.pricing?.clinicPrice ?? resolved.price ?? row.price)
              : (resolved.wholesalePrice ?? row.pricing?.wholesalePrice ?? resolved.price ?? row.price))
          : 0;
        return (
          <PriceScheduleRowActions
            item={row}
            currency={group?.currency || 'EUR'}
            unitPrice={Number(amount || 0)}
            formattedPrice={amount ? formatPrice(amount, group?.currency || 'EUR') : ''}
            categoryLabel={group?.label || ''}
          />
        );
      },
    });

    return cols;
  }, [
    showAdminWaterfall,
    effectiveTier,
    group.currency,
    priceFor,
    formatPrice,
    handleSaveCost,
    handleToggleStock,
  ]);

  return (
    <div style={{ marginTop: 16 }}>
      {/* Header controls: Live SKU Count + Brand/Category Quick Filters + Exports */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
        marginBottom: 12,
        paddingBottom: 10,
        borderBottom: '1px solid #f1f5f9',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#334155', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            {isEs ? `Referencias en Vivo (${filtered.length} SKUs)` : `Live References (${filtered.length} SKUs)`}
          </span>
          {canViewPrices && effectiveTier !== 'guest' && (
            <span style={{ fontSize: 11, color: '#64748b' }}>
              · {isEs ? 'Divisa:' : 'Currency:'} <strong>{group.currency}</strong>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => loadProducts(true)}
            className="gcp-btn-secondary"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 10px',
              fontSize: 12,
              fontWeight: 600,
            }}
            title="Force refresh from Firestore"
          >
            <RefreshCw size={13} />
            <span>Sync</span>
          </button>

          {canViewPrices && effectiveTier !== 'guest' && (
            <>
              <button
                type="button"
                onClick={handleExportCsv}
                className="gcp-btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                }}
                title="Export filtered references to CSV"
              >
                <FileDown size={13} />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={() => handleExportPdf(false)}
                className="gcp-btn-secondary"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '6px 12px',
                  fontSize: 12,
                  fontWeight: 600,
                }}
                title="Download filtered PDF price schedule"
              >
                <FileText size={13} />
                <span>PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Brand Filters if multiple brands in group */}
      {availableBrands.length > 1 && onBrandChange && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginRight: 4 }}>Brand:</span>
          <button
            type="button"
            onClick={() => onBrandChange('all')}
            style={{
              padding: '3px 10px',
              borderRadius: 16,
              fontSize: 11,
              fontWeight: 600,
              cursor: 'pointer',
              border: selectedBrand === 'all' ? '1px solid var(--color-primary, #003666)' : '1px solid #cbd5e1',
              background: selectedBrand === 'all' ? 'var(--color-primary, #003666)' : '#fff',
              color: selectedBrand === 'all' ? '#fff' : '#475569',
            }}
          >
            {isEs ? 'Todas las Marcas' : 'All Brands'}
          </button>
          {availableBrands.map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => onBrandChange(b)}
              style={{
                padding: '3px 10px',
                borderRadius: 16,
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                border: selectedBrand === b ? '1px solid var(--color-primary, #003666)' : '1px solid #cbd5e1',
                background: selectedBrand === b ? 'var(--color-primary, #003666)' : '#fff',
                color: selectedBrand === b ? '#fff' : '#475569',
              }}
            >
              {b}
            </button>
          ))}
        </div>
      )}

      {/* Clinical Subcategory Filter (when available, e.g. aesthetic-injectables) */}
      {availableSubcategories.length > 1 && onSubcategoryChange && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b', marginRight: 4 }}>{isEs ? 'Indicación:' : 'Indication:'}</span>
          <select
            value={selectedSubcategory}
            onChange={(e) => onSubcategoryChange(e.target.value)}
            style={{
              padding: '4px 10px',
              borderRadius: 6,
              border: '1px solid #cbd5e1',
              fontSize: 11,
              fontWeight: 600,
              color: '#334155',
              background: '#fff',
              cursor: 'pointer',
            }}
          >
            <option value="all">{isEs ? `Todas las Indicaciones (${availableSubcategories.length})` : `All Clinical Indications (${availableSubcategories.length})`}</option>
            {availableSubcategories.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <TabSkeleton lines={6} />
      ) : products.length === 0 ? (
        <EmptyState
          icon={ExternalLink}
          title={isEs ? 'Catálogo en vivo en espacio dedicado' : 'Live catalog synced in dedicated workspace'}
          subtitle={isEs ? 'La sincronización en tiempo real de esta línea especializada está activa en su vista dedicada.' : 'Real-time catalog synchronization for this specialized line is active in the dedicated workspace.'}
          action={{
            label: isEs ? 'Abrir Tarifa Dedicada' : 'Open Dedicated Price List',
            onClick: () => window.open(group.route, '_blank', 'noopener,noreferrer'),
          }}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={isEs ? 'Sin SKUs para los filtros activos' : 'No matching SKUs for active filters'}
          subtitle={isEs ? 'Prueba limpiando la búsqueda, marca o indicación clínica.' : 'Try clearing the search query, brand, or clinical indication filters.'}
          action={onClearFilters ? { label: isEs ? 'Limpiar Filtros' : 'Clear Filters', onClick: onClearFilters } : undefined}
        />
      ) : (
        <DataTable
          columns={columns}
          data={filtered}
          initialRowsPerPage={15}
          selectedIds={selectedIds}
          onSelectionChange={setSelectedIds}
          renderBatchActions={(ids) => (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: '#0f172a' }}>
                {ids.length} SKUs selected
              </span>
              <button
                type="button"
                onClick={handleCopyQuote}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid #bae6fd',
                  background: '#f0f9ff',
                  color: '#0369a1',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <Copy size={12} />
                <span>Copy Quote ({effectiveTier === 'clinic' ? 'Clinic' : 'Wholesale'})</span>
              </button>
              <button
                type="button"
                onClick={() => handleExportPdf(true)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '5px 10px',
                  borderRadius: 6,
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <FileText size={12} color="#d97706" />
                <span>Export Selected PDF</span>
              </button>
            </div>
          )}
          expandableRender={(row) => (
            <ProductDetailInline
              row={row}
              group={group}
              effectiveTier={effectiveTier}
              priceFor={priceFor}
              formatPrice={formatPrice}
            />
          )}
        />
      )}
      <DocumentPreviewModal
        isOpen={pdfPreviewState.open}
        onClose={() => setPdfPreviewState({ open: false, blob: null, name: '' })}
        pdfBlob={pdfPreviewState.blob}
        downloadName={pdfPreviewState.name}
        title={`${group?.label || 'Price Schedule'} — Official PDF`}
        subtitle="Preview before printing or downloading"
      />
    </div>
  );
}
