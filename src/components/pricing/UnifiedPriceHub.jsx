'use client';

/**
 * components/pricing/UnifiedPriceHub.jsx
 * ─────────────────────────────────────────────────────────────────────────────
 * Unified Price Hub — Single consolidated entry point for ALL B2B price schedules.
 *
 * Golden Rules Compliance:
 *  #2  – Firestore-first via 4-layer cache (usePriceSchedulesData)
 *  #3  – All tabular data via DataTable (DataTable.jsx)
 *  #4  – Master-Detail inline expansion (ProductDetailInline.jsx)
 *  #6  – GlobalSearchBar with ⌘K keyboard shortcut
 *  #7  – Search-First positioning (Single unified GlobalSearchBar)
 *  #8  – StatusBadge for availability
 *  #9  – Fixed PageHeader with primary actions
 *  #11 – CopyableId for product codes / SKUs
 *  #17 – Breadcrumb navigation in detail view
 *  #22 – 4 Contextual KPIs + Scope Switcher
 *  #23 – Mobile-first responsive layout
 *  #24/#29 – Active filters synced with URL params
 *  #30 – Zero horizontal scrolling; proportional column widths
 * ─────────────────────────────────────────────────────────────────────────────
 */

import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  Package, List, ShieldCheck, Tag, ExternalLink,
  Share2, Users, ChevronDown, Layers, X, Calculator,
  Snowflake, Eye, DollarSign, LayoutGrid, FileText
} from 'lucide-react';
import { gcpToast as toast } from '@/components/ui/primitives/GcpToaster';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';

const ClinicalCompendiumModal = dynamic(
  () => import('@/components/pricing/ClinicalCompendiumModal'),
  { ssr: false }
);

import PageHeroCard        from '@/components/ui/PageHeroCard';
import GlobalSearchBar     from '@/components/ui/GlobalSearchBar';
import MetricCard          from '@/components/ui/MetricCard';
import KpiScopeBar         from '@/components/ui/KpiScopeBar';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import PublicWholesalePricingBanner from '@/components/pricing/shared/PublicWholesalePricingBanner';

import { usePriceTier, TIER_COLORS, TIER_LABELS } from '@/hooks/pricing/usePriceTier';
import {
  usePriceSchedulesData,
  MACRO_CATEGORIES,
  TOTAL_SKUS,
  fetchGroupProductsWithCache
} from '@/hooks/pricing/usePriceSchedulesData';
import { exportPriceSchedulePdf } from '@/utils/exportPriceSchedulePdf';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';

import PriceSchedulesOverviewTable from './unified/PriceSchedulesOverviewTable';
import PriceScheduleSkuTable      from './unified/PriceScheduleSkuTable';
import ShareTrackingModal         from './unified/ShareTrackingModal';
import PublicLinkShareModal       from './unified/PublicLinkShareModal';
import MarginSimulatorDrawer      from './unified/MarginSimulatorDrawer';
import PricingVisualSummary       from './unified/PricingVisualSummary';

// ─── Main Unified Price Hub Component ─────────────────────────────────────────

export default function UnifiedPriceHub({
  embedded = false,
  defaultGroup = null,
  initialLang = 'en',
  initialCurrency = 'EUR',
}) {
  const workspace = usePublicWorkspace?.() || null;
  const lang = (workspace?.lang || initialLang || 'en') === 'es' ? 'es' : 'en';
  const isEs = lang === 'es';
  const hubCurrency = ['EUR', 'USD', 'AED'].includes(String(workspace?.currency || initialCurrency || 'EUR').toUpperCase())
    ? String(workspace?.currency || initialCurrency || 'EUR').toUpperCase()
    : 'EUR';

  const { tier, tierLabel, tierColor, isAuthenticated, isAdmin, priceFor, formatPrice } = usePriceTier();
  const { schedules } = usePriceSchedulesData();
  const [isCompendiumOpen, setIsCompendiumOpen] = useState(false);

  const [isRailExpanded, setIsRailExpanded] = useState(true);
  const [activeGroupId, setActiveGroupId] = useState(defaultGroup || 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [scopeMode, setScopeMode] = useState('filtered');
  const [selectedCurrencyFilter, setSelectedCurrencyFilter] = useState('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [selectedScheduleIds, setSelectedScheduleIds] = useState(null);

  // SKU-level filters (when inside a specific catalog tab)
  const [selectedBrand, setSelectedBrand] = useState('all');
  const [selectedSubcategory, setSelectedSubcategory] = useState('all');
  const [coldChainOnly, setColdChainOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [viewAsTier, setViewAsTier] = useState(null); // null = use real user tier
  const [skuStats, setSkuStats] = useState(null);
  const hydratedFromUrlRef = useRef(false);

  // Modals & Drawers
  const [selectedShareGroup, setSelectedShareGroup] = useState(null);
  const [shareWebModalGroup, setShareWebModalGroup] = useState(null);
  const [simulatorGroup, setSimulatorGroup] = useState(null);

  const effectiveTier = isAdmin && viewAsTier ? viewAsTier : tier;
  const effectiveTierLabel = TIER_LABELS[effectiveTier] || tierLabel;

  // Shallow-equal guarded stats updater to avoid redundant re-render energy spikes
  const handleStatsChange = useCallback((nextStats) => {
    setSkuStats((prev) => {
      if (
        prev &&
        prev.totalCount === nextStats.totalCount &&
        prev.filteredCount === nextStats.filteredCount &&
        prev.inStockCount === nextStats.inStockCount &&
        prev.coldChainCount === nextStats.coldChainCount &&
        prev.brandsCount === nextStats.brandsCount &&
        prev.minPrice === nextStats.minPrice &&
        prev.maxPrice === nextStats.maxPrice
      ) {
        return prev;
      }
      return nextStats;
    });
  }, []);

  // Helper to sync query params cleanly
  const syncUrlParams = useCallback((updates = {}) => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === null || v === undefined || v === '' || v === 'all' || v === false) {
        url.searchParams.delete(k);
      } else {
        url.searchParams.set(k, String(v));
      }
    });
    safeReplaceState(url.toString());
  }, []);

  // Hydrate initial state from URL once
  useEffect(() => {
    if (typeof window === 'undefined' || hydratedFromUrlRef.current) return;
    hydratedFromUrlRef.current = true;
    const sp = new URLSearchParams(window.location.search);
    const groupParam = (sp.get('group') || sp.get('category') || '').toLowerCase().trim();
    const isMacroGroup = Boolean(groupParam && MACRO_CATEGORIES.some((c) => c.id === groupParam));
    if (isMacroGroup) {
      setSelectedCategoryFilter(groupParam);
    }
    const schedulesParam = (sp.get('schedules') || sp.get('include') || '').trim();
    if (schedulesParam) {
      const normalizedIds = schedulesParam
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
        .map((id) => (id === 'pens' ? 'dnlab-pens' : id));
      if (normalizedIds.length > 0) setSelectedScheduleIds(normalizedIds);
    }
    const rawTab = sp.get('tab') || (!isMacroGroup ? sp.get('group') : null);
    if (rawTab && (rawTab === 'all' || schedules.some((g) => g.id === rawTab))) {
      setActiveGroupId(rawTab);
    }
    const q = sp.get('q');
    if (q) setSearchQuery(q);
    const brand = sp.get('brand');
    if (brand) setSelectedBrand(brand);
    const sub = sp.get('sub');
    if (sub) setSelectedSubcategory(sub);
    if (sp.get('cold') === '1') setColdChainOnly(true);
    if (sp.get('stock') === '1') setInStockOnly(true);
    const t = sp.get('tier');
    if (t && ['admin', 'wholesaler', 'clinic', 'guest'].includes(t)) setViewAsTier(t);
  }, [schedules]);

  const handleSelectGroup = useCallback((groupId) => {
    setActiveGroupId(groupId);
    setSelectedBrand('all');
    setSelectedSubcategory('all');
    setColdChainOnly(false);
    setInStockOnly(false);
    setSkuStats(null);
    syncUrlParams({
      tab: groupId === 'all' ? null : groupId,
      brand: null,
      sub: null,
      cold: null,
      stock: null,
    });
  }, [syncUrlParams]);

  const handleSearchChange = useCallback((val) => {
    setSearchQuery(val);
    syncUrlParams({ q: val || null });
  }, [syncUrlParams]);

  const handleBrandChange = useCallback((brand) => {
    setSelectedBrand(brand);
    syncUrlParams({ brand: brand === 'all' ? null : brand });
  }, [syncUrlParams]);

  const handleSubcategoryChange = useCallback((sub) => {
    setSelectedSubcategory(sub);
    syncUrlParams({ sub: sub === 'all' ? null : sub });
  }, [syncUrlParams]);

  const handleClearAllFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCurrencyFilter('all');
    setSelectedCategoryFilter('all');
    setSelectedScheduleIds(null);
    setSelectedBrand('all');
    setSelectedSubcategory('all');
    setColdChainOnly(false);
    setInStockOnly(false);
    syncUrlParams({ q: null, brand: null, sub: null, cold: null, stock: null, group: null, schedules: null, include: null });
  }, [syncUrlParams]);

  const selectedGroup = useMemo(() => {
    if (activeGroupId === 'all') return null;
    return schedules.find((g) => g.id === activeGroupId) || null;
  }, [activeGroupId, schedules]);

  // Filtered schedules (when viewing all catalogs)
  const filteredGroups = useMemo(() => {
    let list = schedules;
    if (Array.isArray(selectedScheduleIds) && selectedScheduleIds.length > 0) {
      list = list.filter((g) => selectedScheduleIds.includes(g.id));
    }
    if (selectedCurrencyFilter !== 'all') {
      list = list.filter((g) => g.currency === selectedCurrencyFilter);
    }
    if (selectedCategoryFilter !== 'all') {
      const cat = MACRO_CATEGORIES.find((c) => c.id === selectedCategoryFilter);
      if (cat && cat.groupIds) {
        list = list.filter((g) => cat.groupIds.includes(g.id));
      }
    }
    const q = searchQuery.toLowerCase().trim();
    if (!q) return list;
    return list.filter((g) =>
      g.label.toLowerCase().includes(q) ||
      g.description.toLowerCase().includes(q) ||
      (isAdmin && (g.supplier || '').toLowerCase().includes(q)) ||
      g.badge.toLowerCase().includes(q) ||
      g.currency.toLowerCase().includes(q)
    );
  }, [schedules, searchQuery, selectedCurrencyFilter, selectedCategoryFilter, selectedScheduleIds, isAdmin]);

  // Contextual KPIs (Golden Rule #22)
  const kpis = useMemo(() => {
    if (selectedGroup) {
      const totalInCatalog = Math.max(Number(skuStats?.totalCount || 0), Number(selectedGroup.skuCount || 0));
      const filteredInCatalog = skuStats?.filteredCount ?? totalInCatalog;
      const shownCount = scopeMode === 'filtered' ? filteredInCatalog : totalInCatalog;
      const rangeText =
        skuStats?.minPrice != null && skuStats?.maxPrice != null
          ? `${formatPrice(skuStats.minPrice, selectedGroup.currency)} – ${formatPrice(skuStats.maxPrice, selectedGroup.currency)}`
          : selectedGroup.currency;

      return [
        {
          title: isEs ? 'SKUs Activos' : 'Active SKUs',
          value: shownCount,
          subtitle: isEs
            ? `${skuStats?.brandsCount || 1} fabricantes · ${selectedGroup.label}`
            : `${skuStats?.brandsCount || 1} manufacturers · ${selectedGroup.label}`,
          icon: Package,
          color: '#0284c7',
        },
        {
          title: isEs ? 'Stock y Cadena de Frío' : 'Stock & Cold Chain',
          value: `${skuStats?.inStockCount ?? shownCount} / ${shownCount}`,
          subtitle: isEs
            ? `${skuStats?.coldChainCount ?? 0} requieren frío 2°C–8°C`
            : `${skuStats?.coldChainCount ?? 0} require 2°C–8°C cold chain`,
          icon: Snowflake,
          color: '#0d9488',
        },
        {
          title: isEs ? 'Tarifa Activa' : 'Active Tier View',
          value: effectiveTierLabel.split(' ')[0],
          subtitle: viewAsTier ? (isEs ? `Vista previa: ${effectiveTier}` : `Previewing as ${effectiveTier}`) : effectiveTierLabel,
          icon: ShieldCheck,
          color: (TIER_COLORS[effectiveTier] || tierColor).text,
        },
        {
          title: isEs ? `Rango de Precios (${selectedGroup.currency})` : `Price Range (${selectedGroup.currency})`,
          value: rangeText,
          subtitle: isAdmin
            ? (effectiveTier === 'clinic' ? (isEs ? 'Nivel clínica (+45%)' : 'Clinic tier (+45%)') : (isEs ? 'Nivel mayorista (×1.3225)' : 'Wholesale tier (×1.3225)'))
            : (effectiveTier === 'clinic' ? (isEs ? 'Tarifa institucional clínica' : 'Clinic institutional tariff') : (isEs ? 'Tarifa mayorista autorizada' : 'Authorized wholesale tariff')),
          icon: DollarSign,
          color: '#7c3aed',
        },
      ];
    }

    const activeLists = schedules.filter((g) => g.status === 'active').length;
    const displayLists = scopeMode === 'filtered' ? filteredGroups.length : schedules.length;
    const displaySkus = scopeMode === 'filtered'
      ? filteredGroups.reduce((sum, g) => sum + (g.skuCount || 0), 0)
      : TOTAL_SKUS;

    return [
      { title: isEs ? 'Total de SKUs' : 'Total SKUs', value: displaySkus, subtitle: isEs ? `en ${displayLists} catálogos` : `across ${displayLists} catalogs`, icon: Package, color: '#0284c7' },
      { title: isEs ? 'Listas de Precios' : 'Price Lists', value: displayLists, subtitle: isEs ? `${activeLists} tarifas activas` : `${activeLists} active schedules`, icon: List, color: '#0d9488' },
      { title: isEs ? 'Tu Nivel' : 'Your Tier', value: tierLabel.split(' ')[0], subtitle: tierLabel, icon: ShieldCheck, color: tierColor.text },
      {
        title: isAdmin && effectiveTier === 'admin' ? (isEs ? 'Nivel de Tarifa' : 'Schedule Tier') : (isEs ? 'Divisas' : 'Currencies'),
        value: isAdmin && effectiveTier === 'admin' ? (isEs ? 'Coste + 15% + 15%' : 'Cost + 15% + 15%') : 'EUR · USD · AED',
        subtitle: isAdmin && effectiveTier === 'admin' ? (isEs ? 'Mayorista = Coste × 1,3225' : 'Wholesale = Cost × 1.3225') : (isEs ? 'Tarifa B2B autorizada' : 'Authorized B2B tariff'),
        icon: Tag,
        color: '#7c3aed',
      },
    ];
  }, [
    isEs,
    selectedGroup,
    skuStats,
    scopeMode,
    effectiveTier,
    effectiveTierLabel,
    viewAsTier,
    tierColor,
    formatPrice,
    schedules,
    filteredGroups,
    tierLabel,
    isAdmin,
  ]);

  const scopeCounts = selectedGroup
    ? {
        filtered: skuStats?.filteredCount ?? selectedGroup.skuCount,
        total: Math.max(Number(skuStats?.totalCount || 0), Number(selectedGroup.skuCount || 0)),
      }
    : { filtered: filteredGroups.length, total: schedules.length };

  // Active Filter Chips for GlobalSearchBar (Golden Rule #7 & #24)
  const activeSearchFilters = useMemo(() => {
    const chips = [];
    if (selectedGroup) {
      if (selectedBrand !== 'all') {
        chips.push({ key: 'brand', label: isEs ? 'Marca' : 'Brand', value: selectedBrand, onRemove: () => handleBrandChange('all') });
      }
      if (selectedSubcategory !== 'all') {
        chips.push({ key: 'sub', label: isEs ? 'Indicación' : 'Indication', value: selectedSubcategory, onRemove: () => handleSubcategoryChange('all') });
      }
      if (coldChainOnly) {
        chips.push({
          key: 'cold',
          label: isEs ? 'Conservación' : 'Storage',
          value: isEs ? 'Cadena de Frío 2–8°C' : 'Cold Chain 2–8°C',
          onRemove: () => { setColdChainOnly(false); syncUrlParams({ cold: null }); },
        });
      }
      if (inStockOnly) {
        chips.push({
          key: 'stock',
          label: isEs ? 'Disponibilidad' : 'Availability',
          value: isEs ? 'Solo con stock' : 'In Stock Only',
          onRemove: () => { setInStockOnly(false); syncUrlParams({ stock: null }); },
        });
      }
    } else {
      if (selectedCurrencyFilter !== 'all') {
        chips.push({ key: 'currency', label: isEs ? 'Divisa' : 'Currency', value: selectedCurrencyFilter, onRemove: () => setSelectedCurrencyFilter('all') });
      }
      if (selectedCategoryFilter !== 'all') {
        const cat = MACRO_CATEGORIES.find((c) => c.id === selectedCategoryFilter);
        chips.push({ key: 'category', label: isEs ? 'Categoría' : 'Category', value: (isEs ? cat?.labelEs : cat?.label) || selectedCategoryFilter, onRemove: () => setSelectedCategoryFilter('all') });
      }
    }
    return chips;
  }, [
    isEs,
    selectedGroup,
    selectedBrand,
    selectedSubcategory,
    coldChainOnly,
    inStockOnly,
    selectedCurrencyFilter,
    selectedCategoryFilter,
    handleBrandChange,
    handleSubcategoryChange,
    syncUrlParams,
  ]);

  // Real PDF export handler
  const handleGeneratePdf = useCallback(async (group) => {
    const toastId = toast.loading(`Building official PDF for ${group.label}...`);
    try {
      const items = await fetchGroupProductsWithCache(group.id, group.fetchGroup, { isAdmin });
      await exportPriceSchedulePdf({
        group,
        products: items,
        tier: effectiveTier,
        priceFor,
        formatPrice,
      });
      toast.success(`PDF downloaded for ${group.label} ✓`, { id: toastId });
    } catch {
      toast.error('Failed to generate PDF', { id: toastId });
    }
  }, [isAdmin, effectiveTier, priceFor, formatPrice]);

  const handleCopyPublicWebLink = useCallback((group) => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${group.route}`;
      navigator.clipboard.writeText(url);
      toast.success(`Public link for ${group.label} copied to clipboard ✓`);
    }
  }, []);

  const handleWhatsAppShare = useCallback((group) => {
    if (typeof window !== 'undefined') {
      const url = `${window.location.origin}${group.route}`;
      const msg = `Hello, please find the official B2B price schedule for ${group.label} (${group.badge}):\n${url}\n\nIssued by Atlas Health Services · Precision Medicine.`;
      const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const activeCurrency = selectedGroup?.currency || (selectedCurrencyFilter !== 'all' ? selectedCurrencyFilter : 'EUR');

  useRegisterAtlasContext(
    {
      contextAnchor: {
        type: 'pricing-hub',
        name: selectedGroup?.label || (isEs ? 'Centro de Tarifas B2B' : 'Unified B2B Price Hub'),
        subtitle: selectedGroup
          ? `${selectedGroup.skuCount || ''} SKUs · ${activeCurrency}`
          : `${schedules.length} ${isEs ? 'Tarifas' : 'Schedules'} · ${TOTAL_SKUS} SKUs`,
        sectionTitle: selectedGroup?.label || (isEs ? 'Centro de Tarifas B2B' : 'Unified B2B Price Hub'),
        currency: activeCurrency,
      },
      bottomBar: {
        summaryTitle: selectedGroup?.label || (isEs ? 'Tarifas Institucionales B2B' : 'Institutional Price Schedules'),
        summarySubtitle: selectedGroup
          ? `${activeCurrency} · ${selectedGroup.label}`
          : `${activeCurrency} · ${schedules.length} ${isEs ? 'Tarifas' : 'Schedules'} · ${TOTAL_SKUS} SKUs`,
        atlasAiLabel: isEs ? 'Preguntar a Atlas AI' : 'Ask Atlas AI',
        primaryAction: selectedGroup
          ? {
              label: isEs ? 'Descargar PDF' : 'Download PDF',
              onClick: () => handleGeneratePdf(selectedGroup),
            }
          : {
              label: isEs ? 'Explorar Catálogo' : 'Explore Catalog',
              onClick: () => {
                if (typeof window !== 'undefined') window.location.href = '/catalog';
              },
            },
      },
    },
    [isEs, selectedGroup, activeCurrency, schedules.length, handleGeneratePdf]
  );

  const hubBody = (
    <div style={{ width: '100%', maxWidth: '100%', minWidth: 0, margin: '0 auto', boxSizing: 'border-box' }}>
      {/* ── Single Dynamic GCP Resource Hero (Zero Double-Header Clutter) ── */}
      {!embedded && (
        <PageHeroCard
          brandRight={selectedGroup ? selectedGroup.badge : (isEs ? 'TARIFAS B2B' : 'B2B PRICE HUB')}
          badges={
            selectedGroup
              ? [
                  `${scopeCounts.total} SKUs`,
                  `${isEs ? 'Divisa' : 'Currency'}: ${selectedGroup.currency}`,
                  ...(isAdmin && selectedGroup.supplier ? [selectedGroup.supplier] : []),
                ]
              : [
                  `${schedules.length} ${isEs ? 'Tarifas' : 'Schedules'}`,
                  `${TOTAL_SKUS} SKUs`,
                ]
          }
          metaItems={
            selectedGroup
              ? [{ label: isEs ? 'NIVEL:' : 'TIER:', value: effectiveTierLabel }]
              : [{ label: 'REF:', value: 'ATLAS-B2B-HUB-2026', mono: true }]
          }
          title={
            selectedGroup
              ? selectedGroup.label
              : selectedCategoryFilter === 'peptides'
                ? (isEs ? 'Dossiers Clínicos · Péptidos, Plumas y Pellets' : 'Clinical Formularies · Peptides, Pens & Pellets')
                : (isEs ? 'Centro Unificado de Tarifas B2B' : 'Unified B2B Price Hub')
          }
          subtitle={
            selectedGroup
              ? selectedGroup.description
              : selectedCategoryFilter === 'peptides'
                ? (isEs
                    ? `Acceso directo en ${hubCurrency} a Péptidos Liofilizados 10R, Plumas U-100 y Pellets Hormonales EU GMP, además del Compendio 3-en-1 en PDF.`
                    : `Single access hub in ${hubCurrency} for 10R Lyophilized Peptides, U-100 Pens, EU GMP Hormone Pellets, and the 3-in-1 Compendium PDF.`)
                : (isEs
                    ? `Directorio unificado para los ${schedules.length} catálogos clínicos y comerciales con conversión en EUR / USD / AED.`
                    : `Single authoritative entry point for all ${schedules.length} clinical & commercial schedules with real-time EUR / USD / AED conversion.`)
          }
          actions={
            selectedGroup ? (
              <>
                <button
                  type="button"
                  onClick={() => handleSelectGroup('all')}
                  className="gcp-btn-secondary"
                  style={{ height: '36px', padding: '0 12px', fontSize: '0.76rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                  <span>{isEs ? `← Todas (${schedules.length})` : `← All ${schedules.length} Schedules`}</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setSimulatorGroup(selectedGroup)}
                    className="gcp-btn-secondary"
                    style={{ height: '36px', padding: '0 12px', fontSize: '0.76rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                  >
                    <Calculator size={14} color="#5f6368" />
                    <span>{isEs ? 'Simular Márgenes' : 'Simulate Margins'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShareWebModalGroup(selectedGroup)}
                  className="gcp-btn-secondary"
                  style={{ height: '36px', padding: '0 12px', fontSize: '0.76rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                  <Share2 size={14} color="#5f6368" />
                  <span>{isEs ? 'Compartir Enlace' : 'Share Link'}</span>
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setSelectedShareGroup(selectedGroup)}
                    className="gcp-btn-secondary"
                    style={{ height: '36px', padding: '0 10px', fontSize: '0.76rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Users size={13} color="#5f6368" />
                    <span>{selectedGroup.sharesCount || 0} {isEs ? 'envíos' : 'shares'}</span>
                    <ChevronDown size={11} color="#5f6368" />
                  </button>
                )}

                <Link
                  href={selectedGroup.route}
                  target="_blank"
                  className="gcp-btn-secondary"
                  style={{ height: '36px', padding: '0 13px', fontSize: '0.76rem', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '5px' }}
                >
                  <span>{isEs ? 'Vista Completa' : 'Full Workspace'}</span>
                  <ExternalLink size={13} />
                </Link>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setIsCompendiumOpen(true)}
                  className="gcp-btn-secondary"
                  style={{ height: '36px', padding: '0 12px', fontSize: '0.78rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <FileText size={14} color="#5f6368" />
                  <span>{isEs ? 'Compendio PDF 3-en-1' : '3-in-1 Dossier PDF'}</span>
                </button>
                <Link
                  href={`/pricing/pens?lang=${lang}&currency=${hubCurrency}`}
                  className="gcp-btn-secondary"
                  style={{ height: '36px', padding: '0 12px', fontSize: '0.78rem', fontWeight: 650, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Calculator size={14} color="#5f6368" />
                  <span>{isEs ? 'Plumas U-100' : 'U-100 Pens'}</span>
                </Link>
                <Link
                  href={`/pricing/pellets?lang=${lang}&currency=${hubCurrency}`}
                  className="gcp-btn-secondary"
                  style={{ height: '36px', padding: '0 12px', fontSize: '0.78rem', fontWeight: 650, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Layers size={14} color="#5f6368" />
                  <span>{isEs ? 'Pellets EU GMP' : 'EU GMP Pellets'}</span>
                </Link>
                <Link
                  href={`/pricing/peptides?lang=${lang}&currency=${hubCurrency}`}
                  className="gcp-btn-primary"
                  style={{ height: '36px', padding: '0 13px', fontSize: '0.78rem', fontWeight: 750, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Package size={14} />
                  <span>{isEs ? 'Péptidos 10R' : 'Peptide Vials'}</span>
                </Link>
              </>
            )
          }
        />
      )}

      {/* ── Auth Banner (shown in overview; in detail view the tier badge + header login suffice to save vertical space) ── */}
      {!selectedGroup && (
        <PublicWholesalePricingBanner
          isGuest={!isAuthenticated || tier === 'guest'}
          loginRedirect="/pricing"
          lang={lang}
          secondaryAction={true}
        />
      )}

      {/* ── Single Unified Global Search Bar FIRST (Golden Rules #6, #7) ── */}
      <GlobalSearchBar
        value={searchQuery}
        onChange={handleSearchChange}
        placeholder={
          selectedGroup
            ? (isEs ? `Buscar en ${selectedGroup.label} por SKU, marca, indicación o tecnología…` : `Search ${selectedGroup.label} SKUs, brands, indications or technologies…`)
            : isAdmin
              ? (isEs ? 'Buscar líneas de producto, formulaciones, proveedores o categorías…' : 'Search product lines, formulations, suppliers or categories…')
              : (isEs ? 'Buscar líneas de producto, formulaciones o categorías…' : 'Search product lines, formulations or categories…')
        }
        namespace={selectedGroup ? `price-schedule-${selectedGroup.id}` : 'price-schedules-hub'}
        size="lg"
        resultCount={selectedGroup ? scopeCounts.filtered : filteredGroups.length}
        filters={activeSearchFilters}
        style={{ marginBottom: 12 }}
      />

      {/* ── Compact Filter & View-Mode Strip (Hides redundant Catalog dropdown on desktop when rail is expanded) ── */}
      <div
        className="atlas-schedule-toolbar"
        style={{ marginBottom: 12 }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            width: '100%',
          }}
        >
          {/* Catalog Direct Select Picker (shown on mobile or when left rail is collapsed) */}
          <div
            className={
              isRailExpanded
                ? 'pricing-hub-catalog-picker atlas-hide-desktop-when-rail-expanded'
                : 'pricing-hub-catalog-picker'
            }
            style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: 1, minWidth: '220px' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#0f172a', fontWeight: 700, fontSize: '12px', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
              <Layers size={15} color="var(--color-primary, #003666)" />
              <span>{isEs ? 'Catálogo:' : 'Catalog:'}</span>
            </div>
            <select
              value={activeGroupId}
              onChange={(e) => handleSelectGroup(e.target.value)}
              style={{
                padding: '6px 10px',
                borderRadius: '6px',
                border: '1px solid #cbd5e1',
                backgroundColor: '#ffffff',
                fontSize: '12px',
                fontWeight: 600,
                color: '#0f172a',
                cursor: 'pointer',
                outline: 'none',
                maxWidth: '340px',
                width: '100%',
              }}
              title={isEs ? 'Seleccionar un catálogo específico o ver todos' : 'Select specific catalog or view all'}
            >
              <option value="all">{isEs ? `Todos los Catálogos (${schedules.length} Tarifas B2B)` : `All Catalogs (${schedules.length} B2B Schedules)`}</option>
              {schedules.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label} ({g.badge}) — {g.currency}{isAdmin ? ` · ${g.supplier}` : ''}
                </option>
              ))}
            </select>
          </div>

          {selectedGroup && isRailExpanded && (
            <div style={{ fontSize: '0.76rem', color: '#5f6368', fontWeight: 600 }}>
              {isEs ? 'Mostrando' : 'Showing'} <strong style={{ color: '#202124' }}>{scopeCounts.filtered}</strong> {isEs ? 'de' : 'of'} {scopeCounts.total} SKUs {isEs ? 'en' : 'in'} {selectedGroup.label}
            </div>
          )}

          {/* Right Controls: Cold Chain / Stock / View-As-Tier (Active Catalog) or Currency Switcher (Overview) */}
          {selectedGroup ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginLeft: 'auto' }}>
              <button
                type="button"
                onClick={() => {
                  const next = !coldChainOnly;
                  setColdChainOnly(next);
                  syncUrlParams({ cold: next ? '1' : null });
                }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '5px 10px', borderRadius: 16, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  border: coldChainOnly ? '1px solid #0284c7' : '1px solid #cbd5e1',
                  background: coldChainOnly ? '#e0f2fe' : '#ffffff',
                  color: coldChainOnly ? '#0369a1' : '#475569',
                }}
              >
                <Snowflake size={12} />
                <span>{isEs ? 'Cadena de Frío' : 'Cold Chain'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !inStockOnly;
                  setInStockOnly(next);
                  syncUrlParams({ stock: next ? '1' : null });
                }}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 5,
                  padding: '5px 10px', borderRadius: 16, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                  border: inStockOnly ? '1px solid #16a34a' : '1px solid #cbd5e1',
                  background: inStockOnly ? '#f0fdf4' : '#ffffff',
                  color: inStockOnly ? '#15803d' : '#475569',
                }}
              >
                <span>{isEs ? 'Solo con Stock' : 'In Stock Only'}</span>
              </button>

              {isAdmin && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Eye size={13} color="#64748b" />
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#64748b' }}>{isEs ? 'Ver como:' : 'View as:'}</span>
                  <select
                    value={viewAsTier || 'admin'}
                    onChange={(e) => {
                      const val = e.target.value === 'admin' ? null : e.target.value;
                      setViewAsTier(val);
                      syncUrlParams({ tier: val });
                    }}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      fontSize: 11,
                      fontWeight: 700,
                      color: '#0f172a',
                      background: '#f8fafc',
                      cursor: 'pointer',
                    }}
                    title={isEs ? 'Previsualizar la tabla según un nivel comercial' : 'Preview table as a specific commercial tier (hides internal costs)'}
                  >
                    <option value="admin">{isEs ? 'Admin (Cascada Completa)' : 'Admin (Full Waterfall)'}</option>
                    <option value="wholesaler">{isEs ? 'Mayorista (×1,3225)' : 'Wholesaler (×1.3225)'}</option>
                    <option value="clinic">{isEs ? 'Clínica / Médico (+45%)' : 'Clinic / Doctor (+45%)'}</option>
                  </select>
                </div>
              )}
            </div>
          ) : (isAuthenticated && tier !== 'guest') ? (
            <div className="atlas-chip-rail" style={{ maxWidth: '100%', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', flexShrink: 0 }}>{isEs ? 'Divisa:' : 'Currency:'}</span>
              {[
                { id: 'all', label: isEs ? 'Todas' : 'All' },
                { id: 'USD', label: 'USD ($)' },
                { id: 'EUR', label: 'EUR (€)' },
                { id: 'AED', label: 'AED / QAR' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedCurrencyFilter(f.id)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '16px',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    border: selectedCurrencyFilter === f.id ? '1px solid var(--color-primary, #003666)' : '1px solid #cbd5e1',
                    backgroundColor: selectedCurrencyFilter === f.id ? 'var(--color-primary, #003666)' : '#ffffff',
                    color: selectedCurrencyFilter === f.id ? '#ffffff' : '#475569',
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Row 2: Category Filter Pills (Overview Mode — 1-line scrollable rail) */}
        {activeGroupId === 'all' && (
          <div
            className="atlas-chip-rail"
            style={{
              paddingTop: '8px',
              borderTop: '1px solid #f1f5f9',
              width: '100%',
              maxWidth: '100%',
            }}
          >
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', marginRight: '2px', flexShrink: 0 }}>
              {isEs ? 'Categoría:' : 'Category:'}
            </span>
            {MACRO_CATEGORIES.map((cat) => {
              const isActive = selectedCategoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryFilter(cat.id)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '6px',
                    fontSize: '11px',
                    fontWeight: isActive ? 700 : 500,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    border: isActive ? '1px solid #0284c7' : '1px solid #e2e8f0',
                    backgroundColor: isActive ? '#f0f9ff' : '#ffffff',
                    color: isActive ? '#0369a1' : '#475569',
                  }}
                >
                  {isEs && cat.labelEs ? cat.labelEs : cat.label}
                </button>
              );
            })}

            {(selectedCategoryFilter !== 'all' || selectedCurrencyFilter !== 'all' || searchQuery) && (
              <button
                type="button"
                onClick={handleClearAllFilters}
                style={{
                  marginLeft: 'auto',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '4px 8px',
                  borderRadius: '4px',
                  border: 'none',
                  backgroundColor: 'transparent',
                  color: '#dc2626',
                  fontSize: '11px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <X size={12} />
                <span>{isEs ? 'Limpiar Filtros' : 'Clear Filters'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* ── Scope Switcher ABOVE Compact Micro-KPI Strip (Golden Rule #22) ── */}
      <KpiScopeBar
        scopeMode={scopeMode}
        onScopeModeChange={setScopeMode}
        filteredCount={scopeCounts.filtered}
        totalCount={scopeCounts.total}
        isFiltered={Boolean(searchQuery || selectedCurrencyFilter !== 'all' || selectedCategoryFilter !== 'all' || selectedBrand !== 'all' || selectedSubcategory !== 'all' || coldChainOnly || inStockOnly)}
        lang={lang}
        style={{ marginBottom: 8 }}
      />

      <div className="atlas-micro-kpi-grid" style={{ marginBottom: 14 }}>
        {kpis.map((k) => (
          <MetricCard
            key={k.title}
            compact
            title={k.title}
            value={k.value}
            subtitle={k.subtitle}
            icon={k.icon}
            color={k.color}
          />
        ))}
      </div>

      {/* ── Compact GCP 2-Chart Visual Summary ── */}
      <PricingVisualSummary
        selectedGroup={selectedGroup}
        schedules={schedules}
        skuStats={skuStats}
        isAdmin={isAdmin}
        formatPrice={formatPrice}
        lang={lang}
      />

      {/* ── VIEW MODE 1: Active Group Detail + Live SKU Table ── */}
      {selectedGroup ? (
        <div style={{
          background: 'var(--surface, #fff)',
          border: '1px solid var(--border, #e2e8f0)',
          borderRadius: 12,
          padding: '16px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
          width: '100%',
          minWidth: 0,
          boxSizing: 'border-box',
        }}>
          {isAdmin && selectedGroup.pricingNote && (
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              flexWrap: 'wrap', gap: 10, marginBottom: '12px', padding: '8px 12px',
              background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#475569' }}>
                <Tag size={14} className="text-sky-600" />
                <span>{isEs ? 'Fórmula Comercial:' : 'Commercial Formula:'} <strong>{selectedGroup.pricingNote}</strong></span>
              </div>
              <div style={{ color: '#64748b' }}>
                {isEs ? 'Divisa Nativa:' : 'Native Currency:'} <strong>{selectedGroup.currency}</strong>
              </div>
            </div>
          )}

          {/* Live SKU DataTable */}
          <PriceScheduleSkuTable
            group={selectedGroup}
            tier={tier}
            effectiveTier={effectiveTier}
            canViewPrices={isAuthenticated && tier !== 'guest'}
            priceFor={priceFor}
            formatPrice={formatPrice}
            isAdmin={isAdmin}
            lang={lang}
            searchQuery={searchQuery}
            selectedBrand={selectedBrand}
            onBrandChange={handleBrandChange}
            selectedSubcategory={selectedSubcategory}
            onSubcategoryChange={handleSubcategoryChange}
            coldChainOnly={coldChainOnly}
            inStockOnly={inStockOnly}
            onClearFilters={handleClearAllFilters}
            onStatsChange={handleStatsChange}
          />
        </div>
      ) : (
        <PriceSchedulesOverviewTable
          schedules={filteredGroups}
          isAdmin={isAdmin}
          lang={lang}
          onSelectGroup={handleSelectGroup}
          onOpenShareModal={(group) => setShareWebModalGroup(group)}
          onOpenRecipientsModal={(group) => setSelectedShareGroup(group)}
          onOpenSimulator={(group) => setSimulatorGroup(group)}
          onGeneratePdf={handleGeneratePdf}
          onWhatsAppShare={handleWhatsAppShare}
          onClearFilters={handleClearAllFilters}
        />
      )}

      {/* ── MODALS & DRAWERS ── */}
      <ShareTrackingModal
        selectedShareGroup={selectedShareGroup}
        onClose={() => setSelectedShareGroup(null)}
        onOpenShareModal={(target) => setShareWebModalGroup(target)}
      />

      <PublicLinkShareModal
        group={shareWebModalGroup}
        onClose={() => setShareWebModalGroup(null)}
        onGeneratePdf={handleGeneratePdf}
        onCopyLink={handleCopyPublicWebLink}
        onWhatsAppShare={handleWhatsAppShare}
      />

      <MarginSimulatorDrawer
        group={simulatorGroup}
        onClose={() => setSimulatorGroup(null)}
      />

      {isCompendiumOpen && (
        <ClinicalCompendiumModal
          isOpen={isCompendiumOpen}
          onClose={() => setIsCompendiumOpen(false)}
          currency={hubCurrency}
          lang={lang}
        />
      )}

      {/* ── Tier Rules Footnote ── */}
      <div style={{
        marginTop: 28, padding: '16px 20px',
        background: '#f8fafc', borderRadius: 12,
        border: '1px solid #e2e8f0', fontSize: 12,
      }}>
        <div style={{ fontWeight: 700, color: '#475569', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em', fontSize: 10 }}>
          {isEs ? 'Gobernanza de Precios Autenticada' : 'Authenticated Pricing Governance'}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
          {Object.entries(TIER_LABELS)
            .filter(([t]) => isAdmin || t !== 'admin')
            .map(([t, label]) => {
              const c = TIER_COLORS[t];
              const isCurrent = t === effectiveTier;
              return (
                <div key={t} style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '4px 10px', borderRadius: 20,
                  background: c.bg, border: `1px solid ${c.border}`,
                  color: c.text, fontWeight: isCurrent ? 700 : 500, fontSize: 11,
                }}>
                  {isCurrent && '✓ '}
                  {label}
                </div>
              );
            })}
        </div>
        <div style={{ color: '#64748b', lineHeight: 1.5 }}>
          {isAdmin ? (
            isEs ? (
              <>
                <strong>Visitantes no registrados:</strong> Tarifa mayorista (Coste × 1,15 Atlas × 1,15 Mayorista = Coste × 1,3225).
                Los costes netos de laboratorio y márgenes internos permanecen estrictamente restringidos.
              </>
            ) : (
              <>
                <strong>Unregistered visitors:</strong> Wholesale price (Cost × 1.15 Atlas × 1.15 Wholesaler = Cost × 1.3225).
                Raw laboratory supplier costs and margins remain strictly restricted.
              </>
            )
          ) : (
            isEs ? (
              <>
                Se aplican por defecto las tarifas B2B mayoristas publicadas. Inicia sesión con una cuenta autorizada de clínica o distribuidor para acceder a tus tarifas institucionales contratadas.
              </>
            ) : (
              <>
                Published B2B wholesale tariffs apply by default. Log in with an authorized clinic or distributor account to access contracted institutional pricing.
              </>
            )
          )}
        </div>
      </div>
    </div>
  );

  if (embedded) return hubBody;

  return (
    <AtlasLeftRailLayout
      title={isEs ? 'Centro de Tarifas' : 'Unified Price Hub'}
      status="published"
      statusLabel={`${schedules.length} ${isEs ? 'Tarifas' : 'Schedules'}`}
      entityId="ATLAS-B2B-HUB-2026"
      storageKey="atlas_rail_unified_price_hub"
      onRailModeChange={(mode) => setIsRailExpanded(mode === 'expanded')}
      navTitle={isEs ? 'Tarifas B2B' : 'B2B Schedules'}
      navItems={[
        { id: 'all', label: isEs ? 'Todos los Catálogos' : 'All Catalogs', icon: LayoutGrid, badge: schedules.length },
        ...schedules.map((g) => ({
          id: g.id,
          label: g.label,
          icon: g.icon || Tag,
          badge: g.skuCount || undefined,
        })),
      ]}
      activeNavId={activeGroupId}
      onSelectNav={handleSelectGroup}
      propertiesTitle={isEs ? 'Contexto del Centro' : 'Hub Context'}
      properties={[
        { label: isEs ? 'Nivel' : 'Tier', value: effectiveTierLabel },
        { label: isEs ? 'Tarifas' : 'Schedules', value: String(schedules.length) },
        { label: 'Total SKUs', value: String(TOTAL_SKUS) },
        { label: 'Ref', value: 'ATLAS-B2B-HUB-2026', copyable: true },
      ]}
      mobileTriggerLabel={isEs ? 'Tarifas B2B y Contexto' : 'B2B Schedules & Context'}
    >
      {hubBody}
    </AtlasLeftRailLayout>
  );
}
