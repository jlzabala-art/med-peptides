'use client';

import React, { useState, useCallback, useMemo } from 'react';
import toast from 'react-hot-toast';
import {
  RotateCcw,
} from 'lucide-react';
import { FileText, Share2, Eye, EyeOff, Tag, LayoutGrid } from '@/lib/icons';
import { useAuth } from '@/context/AuthContext';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { usePricing } from '@/hooks/usePricing';
import { getPricingMarketMeta } from '@/constants/roles';
import { useCurrencyConverter } from '@/hooks/pricing/useCurrencyConverter';
import { usePricingViewMode } from '@/hooks/pricing/usePricingViewMode';
import { useBrandPriceSchedule } from '@/hooks/pricing/useBrandPriceSchedule';
import { updateProductSchedulePriceAction } from '@/actions/pricingActions';
import GlobalSearchBar from '@/components/ui/GlobalSearchBar';
import PageHeroCard from '@/components/ui/PageHeroCard';
import PublicUnifiedHeader from '@/components/shared/PublicUnifiedHeader';
import PublicUnifiedFooter from '@/components/shared/PublicUnifiedFooter';
import ClinicalFormatSwitcher from './ClinicalFormatSwitcher';
import { usePublicWorkspace } from '@/context/PublicWorkspaceContext';
import PricingKpiStrip from './PricingKpiStrip';
import ActivePricingContextBadge from './ActivePricingContextBadge';
import PricingDataTable from './PricingDataTable';
import PricingExportModal from './PricingExportModal';
import PublicWholesalePricingBanner from './PublicWholesalePricingBanner';
import DocumentPreviewModal from '@/components/ui/DocumentPreviewModal';
import { buildSchedulePdfBlob } from '@/lib/pdf/schedulePdfBuilder';
import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';

function buildCategoryMonogram(label) {
  const words = String(label || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  const clean = String(label || '').replace(/[^a-zA-Z0-9]/g, '');
  return (clean.slice(0, 2) || 'CT').toUpperCase();
}

export default function ModularPriceSchedule({
  initialProducts = [],
  initialCategory = 'all',
  config = {},
  topShellSlot = null,
}) {
  const {
    sectionLabel = 'B2B Wholesale',
    navCurrentLabel = 'Colway UAE Price Schedule',
    loginRedirect = '/pricing/colway',
    brandLeft = 'ATLAS HEALTH',
    brandRight = 'COLWAY CLINICAL DERMA',
    documentTitle = 'COLWAY CLINICAL CELLULAR & TRICHOLOGY PORTFOLIO',
    documentSubtitle = 'Official UAE B2B Wholesaler Price Schedule · Biologically Active Collagen & Peptides',
    documentRef = 'DOC-UAE-COL-2026-V1',
    defaultCurrency = 'AED',
    availableCurrencies = ['AED', 'USD', 'EUR'],
    defaultMarkupPct = 32.25,
    skuPrefixPattern = /^SKU-COLWAY-/i,
    searchPlaceholder = 'Search formulations by product name, SKU, or active ingredient...',
    storageNamespace = 'colway_uae_pricing',
    exportBrandTitle = 'Colway UAE',
    exportFilePrefix = 'Colway_UAE_Price_Schedule',
    persistInlineEdits = true,
  } = config;

  const { user } = useAuth();
  const { is, effectiveRole } = useRoleAccess();
  const { pricingRole, market: sessionMarket, isAdmin: pricingIsAdmin, isSimulating } = usePricing();
  const workspace = usePublicWorkspace?.() || null;
  const workspaceT = workspace?.t;
  const t = useCallback((en, es) => (workspaceT ? workspaceT(en, es) : en), [workspaceT]);

  const rawIsAdmin = Boolean(user) && (Boolean(pricingIsAdmin) || is('admin') || is('medical_director')) && !isSimulating;
  const [clientPreviewMode, setClientPreviewMode] = useState(false);

  const isAdmin = rawIsAdmin && !clientPreviewMode;
  const isDistributor = !clientPreviewMode && is('distributor');
  const isWholesaler = !clientPreviewMode && (is('wholesaler') || is('wholeseller') || isAdmin);
  const isClinicOrDoctor =
    !clientPreviewMode &&
    (is('doctor') ||
      is('clinic') ||
      is('fagron_clinic') ||
      is('medical_director') ||
      isWholesaler ||
      isDistributor);
  const isGuest = (!user || effectiveRole === 'guest' || clientPreviewMode) && !isAdmin;
  const canViewLanded = Boolean(isAdmin);

  const [copied, setCopied] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPdfPreviewOpen, setIsPdfPreviewOpen] = useState(false);
  const [isRailExpanded, setIsRailExpanded] = useState(true);
  const { viewMode, handleViewModeChange: setViewMode } = usePricingViewMode(config.defaultViewMode || 'table');
  const showLandedCost = isAdmin;

  const { currency, setCurrency, fxRate, formatPrice } = useCurrencyConverter({
    defaultCurrency,
    currencies: availableCurrencies,
  });

  const {
    markupPct,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    scopeMode,
    setScopeMode,
    hasActiveFilters,
    hasCustomOverrides,
    processedProducts,
    filteredProducts,
    totals,
    categories,
    handleUpdateProductPrice,
    handleResetOverrides,
  } = useBrandPriceSchedule({
    initialProducts,
    initialCategory,
    defaultMarkupPct,
    fxRate,
  });

  const handleSaveInlinePrice = useCallback(
    async (productId, tier, newValue) => {
      const updatedPatch = handleUpdateProductPrice(productId, tier, newValue);
      if (!updatedPatch || !persistInlineEdits || !isAdmin) return;

      const res = await updateProductSchedulePriceAction({
        productId,
        pricingPatch: updatedPatch,
      });
      if (res?.ok) {
        toast.success('Price updated in Firestore');
      } else {
        toast.error(res?.error || 'Saved locally (Firestore sync failed)');
      }
    },
    [handleUpdateProductPrice, isAdmin, persistInlineEdits]
  );

  useRegisterAtlasContext(
    {
      mode: 'pricing_schedule',
      contextType: 'catalog',
      storageKey: `pricing-${documentRef || loginRedirect}`,
      contextAnchor: {
        sectionTitle: `${brandLeft} — ${brandRight}`,
        code: documentRef,
        currency,
        isGuest,
        selectedCategory,
        keyActives: documentSubtitle,
        mechanisms: isGuest
          ? `Public Wholeseller B2B Price Schedule in ${currency} (${filteredProducts.length} SKUs).`
          : `Authorized Price Schedule in ${currency} (${filteredProducts.length} SKUs).`,
      },
      catalogInventory: filteredProducts.slice(0, 40).map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        volume: p.volume,
        wholesellerPrice: formatPrice(p.calculatedWholesale),
        ...(isGuest ? {} : { clinicPrice: formatPrice(p.recommendedClinic), retailMsrp: formatPrice(p.recommendedRetail) }),
      })),
      bottomBar: {
        summaryTitle: `${brandRight} · ${filteredProducts.length} SKUs`,
        summarySubtitle: `${currency} · ${isGuest ? 'Public Wholeseller Schedule' : 'Authorized Partner Schedule'}`,
        atlasAiLabel: 'Ask Atlas AI',
        primaryAction: {
          label: 'Preview PDF',
          onClick: () => setIsPdfPreviewOpen(true),
        },
      },
    },
    [brandLeft, brandRight, documentRef, loginRedirect, currency, isGuest, selectedCategory, documentSubtitle, filteredProducts, formatPrice]
  );

  const handlePrint = () => {
    setIsPdfPreviewOpen(true);
  };

  const getSchedulePdfBlob = useCallback(() => {
    const showClinic = !isGuest && isClinicOrDoctor;

    const head = isAdmin
      ? ['#', 'SKU', 'Product', `Cost (${currency})`, `Wholeseller (${currency})`, `Distributor (${currency})`, `Clinic (${currency})`, `Retail MSRP (${currency})`]
      : isGuest
        ? ['#', 'SKU', 'Product', `Wholeseller (${currency})`]
        : showClinic
          ? ['#', 'SKU', 'Product', `Wholeseller (${currency})`, `Clinic (${currency})`, `Retail MSRP (${currency})`]
          : ['#', 'SKU', 'Product', `Wholeseller (${currency})`, `Retail MSRP (${currency})`];

    const body = filteredProducts.map((p) => {
      const sku = String(p.sku || '').replace(skuPrefixPattern, '');
      const base = [p.itemNumber, sku, p.name];
      if (isAdmin) {
        return [
          ...base,
          formatPrice(p.calculatedLanded),
          formatPrice(p.calculatedWholesale),
          formatPrice(p.calculatedDistributor),
          formatPrice(p.recommendedClinic),
          formatPrice(p.recommendedRetail),
        ];
      }
      if (isGuest) {
        return [...base, formatPrice(p.calculatedWholesale)];
      }
      if (showClinic) {
        return [
          ...base,
          formatPrice(p.calculatedWholesale),
          formatPrice(p.recommendedClinic),
          formatPrice(p.recommendedRetail),
        ];
      }
      return [
        ...base,
        formatPrice(p.calculatedWholesale),
        formatPrice(p.recommendedRetail),
      ];
    });

    const rightAlignCols = [];
    for (let i = 3; i < head.length; i += 1) {
      rightAlignCols.push(i);
    }

    const marketMeta = getPricingMarketMeta(sessionMarket);
    const tierLabel = isAdmin
      ? 'Admin Master Schedule'
      : pricingRole === 'distributor'
        ? 'Authorized Distributor Schedule'
        : isGuest
          ? 'Public Wholeseller B2B Schedule'
          : showClinic
            ? 'Authenticated Clinic & Partner Schedule'
            : 'Authorized Wholeseller Schedule';

    return buildSchedulePdfBlob({
      title: `${brandLeft} — ${brandRight}`,
      subtitle: documentSubtitle,
      metaLine: `Ref: ${documentRef}  |  Currency: ${currency}  |  Market: ${marketMeta.labelEn}  |  Items: ${filteredProducts.length}`,
      documentRef,
      currency,
      tierLabel,
      marketLabel: `${marketMeta.labelEn} (${marketMeta.badge})`,
      isGuest,
      accountLabel: user?.email || user?.displayName || null,
      rightAlignCols,
      head,
      body,
    });
  }, [isAdmin, isGuest, isClinicOrDoctor, pricingRole, sessionMarket, currency, filteredProducts, skuPrefixPattern, formatPrice, brandLeft, brandRight, documentSubtitle, documentRef, user]);

  const handleCopyLink = () => {
    if (typeof window !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      toast.success(t('Price Sheet link copied to clipboard', 'Enlace copiado al portapapeles'));
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleCopyWhatsappPitch = () => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    const sampleItems = filteredProducts.slice(0, 8).map((p) => {
      const name = p.name || p.canonicalName || 'Formulation';
      const strength = p.strength ? ` (${p.strength})` : '';
      return `• ${name}${strength}`;
    });
    const moreCount = Math.max(0, filteredProducts.length - sampleItems.length);
    const pitch = [
      `Hi! Here is an overview of our EU GMP ${exportBrandTitle} clinical schedule:`,
      '',
      ...sampleItems,
      ...(moreCount > 0 ? [`• ...plus ${moreCount} additional standardized preparations`] : []),
      '',
      `Full catalog link (no pricing exposed externally unless logged in):`,
      window.location.href,
      '',
      'Let me know which formulations or strengths you would like to review for your clinic.',
    ].join('\n');
    navigator.clipboard.writeText(pitch);
    toast.success(t('WhatsApp Pitch (no prices) copied!', '¡Pitch de WhatsApp (sin precios) copiado!'));
  };

  const handleSyncWorkspaceQuote = useCallback((product, nextQty) => {
    if (!workspace?.syncRfqItem || !product) return;
    const key = `schedule:${storageNamespace}:${product.id || product.sku}`;
    const unitPrice = Number(product.calculatedWholesale || product.recommendedClinic || product.recommendedRetail || 0);
    workspace.syncRfqItem(
      {
        id: key,
        sku: product.sku || product.id,
        name: product.name,
        unitPrice: Number((unitPrice * (fxRate || 1)).toFixed(2)),
        source: storageNamespace,
        href: loginRedirect,
      },
      nextQty
    );
  }, [workspace, storageNamespace, fxRate, loginRedirect]);

  const getWorkspaceQty = useCallback((product) => {
    const key = `schedule:${storageNamespace}:${product?.id || product?.sku}`;
    const found = (workspace?.rfqItems || []).find((x) => (x.id || x.sku) === key);
    return found ? Number(found.qty || 0) : 0;
  }, [workspace?.rfqItems, storageNamespace]);

  const railNavItems = useMemo(() => {
    const safeCats = Array.isArray(categories) && categories.length > 0 ? categories : ['all'];
    return safeCats.map((cat) => {
      const count =
        cat === 'all'
          ? processedProducts.length
          : processedProducts.filter(
              (p) => p.category && p.category.toLowerCase().includes(String(cat).toLowerCase())
            ).length;
      return {
        id: cat,
        label: cat === 'all' ? t('All Formulations', 'Todas las Formulaciones') : cat,
        icon: cat === 'all' ? LayoutGrid : Tag,
        shortLabel: cat === 'all' ? undefined : buildCategoryMonogram(cat),
        badge: count,
      };
    });
  }, [categories, processedProducts, t]);

  return (
    <div className="colway-price-root atlas-page-bg">
      <PublicUnifiedHeader
        brandHref="/pricing"
        loginRedirect={loginRedirect}
        currency={currency}
        onCurrencyChange={(c) => {
          setCurrency(c);
          workspace?.setCurrency?.(c);
        }}
        mobileTitle={navCurrentLabel}
        mobileSubtitle={`${currency} · ${processedProducts.length} SKUs`}
        breadcrumb={[
          { label: sectionLabel || t('B2B Schedules', 'Tarifas B2B'), href: '/pricing' },
          { label: navCurrentLabel },
        ]}
      />

      <ClinicalFormatSwitcher
        activeFormat={config.switcherFormat || loginRedirect.replace('/pricing/', '')}
        currency={currency}
      />

      <main className="atlas-page-shell">
        <AtlasLeftRailLayout
          title={exportBrandTitle}
          status="published"
          statusLabel={currency}
          entityId={documentRef}
          storageKey={`atlas_rail_${storageNamespace}`}
          onRailModeChange={(mode) => setIsRailExpanded(mode === 'expanded')}
          navTitle={t('Categories', 'Categorías')}
          navItems={railNavItems}
          activeNavId={selectedCategory}
          onSelectNav={(catId) => setSelectedCategory(catId)}
          propertiesTitle={t('Schedule Context', 'Contexto de Tarifa')}
          properties={[
            { label: t('Currency', 'Moneda'), value: currency },
            { label: t('Tier', 'Nivel'), value: isGuest ? 'Wholeseller' : String(effectiveRole || 'wholeseller') },
            { label: t('Visible SKUs', 'SKUs Visibles'), value: `${filteredProducts.length} / ${processedProducts.length}` },
            { label: t('Ref', 'Ref'), value: documentRef, copyable: true },
          ]}
          mobileTriggerLabel={t('Categories & Schedule', 'Categorías y Tarifa')}
        >
        <PageHeroCard
          brandLeft={brandLeft}
          brandRight={brandRight}
          title={documentTitle}
          subtitle={documentSubtitle}
          metaItems={[
            { label: t('DOCUMENT REF:', 'REF. DOCUMENTO:'), value: documentRef, mono: true },
            { label: t('CURRENCY:', 'MONEDA:'), value: currency, mono: true },
          ]}
          actions={
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <ActivePricingContextBadge currency={currency} lang={workspace?.lang || 'en'} forceGuest={clientPreviewMode} />
              {rawIsAdmin && (
                <button
                  type="button"
                  className="gcp-btn-secondary"
                  onClick={() => setClientPreviewMode((prev) => !prev)}
                  style={{ height: '36px', padding: '0 12px', fontSize: '0.76rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  title={t('Preview exact view seen by external clients / logged-out visitors', 'Previsualizar vista exacta de cliente externo / sin sesión')}
                >
                  {clientPreviewMode ? <EyeOff size={14} color="#5f6368" /> : <Eye size={14} color="#5f6368" />}
                  <span>{clientPreviewMode ? t('Exit Client View', 'Salir Vista Cliente') : t('Client View', 'Vista Cliente')}</span>
                </button>
              )}
              <button
                type="button"
                className="gcp-btn-secondary"
                onClick={handleCopyLink}
                style={{ height: '36px', padding: '0 12px', fontSize: '0.76rem', fontWeight: 650, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <Share2 size={14} color="#5f6368" />
                <span>{copied ? t('Copied', 'Copiado') : t('Share', 'Compartir')}</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  className="gcp-btn-secondary"
                  onClick={handleCopyWhatsappPitch}
                  style={{ height: '36px', padding: '0 12px', fontSize: '0.76rem', fontWeight: 650 }}
                  title={t('Copy clinical WhatsApp pitch without prices', 'Copiar resumen clínico para WhatsApp sin precios')}
                >
                  {t('WhatsApp Pitch', 'Pitch WhatsApp')}
                </button>
              )}
              <button
                type="button"
                className="gcp-btn-primary"
                onClick={() => setIsExportModalOpen(true)}
                style={{ height: '36px', padding: '0 13px', fontSize: '0.76rem', fontWeight: 750, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
              >
                <FileText size={14} />
                <span>{t('Export PDF / Excel', 'Exportar PDF / Excel')}</span>
              </button>
            </div>
          }
        />

        {topShellSlot}

        <PublicWholesalePricingBanner
          isGuest={isGuest}
          loginRedirect={loginRedirect}
          lang={workspace?.lang || 'en'}
        />

        {/* Rule #7: GlobalSearchBar always first above KPIs and data controls */}
        <div className="no-print" style={{ marginBottom: '1rem' }}>
          <GlobalSearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={searchPlaceholder}
            resultCount={filteredProducts.length}
            totalCount={processedProducts.length}
            size="lg"
            storageNamespace={storageNamespace}
            filters={[
              ...(searchQuery.trim()
                ? [
                    {
                      key: 'query',
                      label: t('Filter', 'Filtro'),
                      value: searchQuery.trim(),
                      onRemove: () => setSearchQuery(''),
                    },
                  ]
                : []),
              ...(selectedCategory !== 'all'
                ? [
                    {
                      key: 'category',
                      label: 'Category',
                      value: selectedCategory,
                      onRemove: () => setSelectedCategory('all'),
                    },
                  ]
                : []),
            ]}
          />
        </div>

        <PricingKpiStrip
          isGuest={isGuest}
          isClinicOrDoctor={isClinicOrDoctor}
          isWholesaler={isWholesaler}
          isAdmin={isAdmin}
          totals={totals}
          totalCount={processedProducts.length}
          filteredCount={filteredProducts.length}
          hasActiveFilters={hasActiveFilters}
          scopeMode={scopeMode}
          setScopeMode={setScopeMode}
          markupPct={markupPct}
          hasCustomOverrides={hasCustomOverrides}
          formatPrice={formatPrice}
          guestKpis={config.guestKpis || null}
        />

        <div className="atlas-schedule-toolbar controls-strip no-print">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
            {isRailExpanded && (
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#5f6368', whiteSpace: 'nowrap' }}>
                {t('Showing', 'Mostrando')} <strong style={{ color: '#202124' }}>{filteredProducts.length}</strong> {t('of', 'de')} {processedProducts.length} {t('formulations', 'formulaciones')}
              </span>
            )}
            <div className={isRailExpanded ? 'controls-left atlas-hide-desktop-when-rail-expanded' : 'controls-left'}>
              <div className="atlas-category-chips category-chips">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`atlas-category-chip category-chip ${selectedCategory === cat ? 'active' : ''}`}
                  >
                    {cat === 'all' ? t('All Formulations', 'Todas las Formulaciones') : cat}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="controls-right" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <div style={{ display: 'inline-flex', background: '#f1f5f9', padding: '2px', borderRadius: '7px', border: '1px solid #cbd5e1' }}>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '5px',
                  border: 'none',
                  background: viewMode === 'table' ? '#ffffff' : 'transparent',
                  color: viewMode === 'table' ? '#003666' : '#64748b',
                  fontSize: '0.73rem',
                  fontWeight: viewMode === 'table' ? 750 : 600,
                  cursor: 'pointer',
                  boxShadow: viewMode === 'table' ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                }}
              >
                {t('Table', 'Tabla')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '5px',
                  border: 'none',
                  background: viewMode === 'cards' ? '#ffffff' : 'transparent',
                  color: viewMode === 'cards' ? '#003666' : '#64748b',
                  fontSize: '0.73rem',
                  fontWeight: viewMode === 'cards' ? 750 : 600,
                  cursor: 'pointer',
                  boxShadow: viewMode === 'cards' ? '0 1px 2px rgba(15,23,42,0.08)' : 'none',
                }}
              >
                {t('Cards', 'Tarjetas')}
              </button>
            </div>

            {isAdmin && hasCustomOverrides && (
              <button
                type="button"
                onClick={() => {
                  handleResetOverrides();
                  toast.success('Price overrides reset');
                }}
                style={{
                  fontSize: '0.74rem',
                  padding: '6px 12px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderRadius: '6px',
                  border: '1px solid #fde68a',
                  background: '#fffbeb',
                  color: '#b45309',
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
              >
                <RotateCcw size={14} />
                <span>{t('Reset Overrides', 'Restablecer Precios')}</span>
              </button>
            )}

          </div>
        </div>

        <PricingDataTable
          products={filteredProducts}
          viewMode={viewMode}
          skuPrefixPattern={skuPrefixPattern}
          loginRedirect={loginRedirect}
          currency={currency}
          fxRate={fxRate}
          formatPrice={formatPrice}
          isAdmin={isAdmin}
          isWholesaler={isWholesaler}
          isClinicOrDoctor={isClinicOrDoctor}
          isGuest={isGuest}
          canViewLanded={canViewLanded}
          showLandedCost={showLandedCost}
          totals={totals}
          onSaveInlinePrice={handleSaveInlinePrice}
          getWorkspaceQty={getWorkspaceQty}
          onSyncWorkspaceQuote={handleSyncWorkspaceQuote}
          onResetFilters={() => {
            setSearchQuery('');
            setSelectedCategory('all');
          }}
        />
        </AtlasLeftRailLayout>
      </main>

      <PricingExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        brandTitle={exportBrandTitle}
        filePrefix={exportFilePrefix}
        products={filteredProducts}
        currency={currency}
        fxRate={fxRate}
        markupPct={markupPct}
        canViewMaster={isAdmin}
        isGuest={isGuest}
        onPrint={handlePrint}
      />

      <DocumentPreviewModal
        isOpen={isPdfPreviewOpen}
        onClose={() => setIsPdfPreviewOpen(false)}
        getPdfBlob={getSchedulePdfBlob}
        downloadName={`${exportFilePrefix}_${currency}.pdf`}
        title={documentTitle}
        subtitle={`${filteredProducts.length} SKUs · ${currency}`}
      />

      <PublicUnifiedFooter lang="en" />
    </div>
  );
}
