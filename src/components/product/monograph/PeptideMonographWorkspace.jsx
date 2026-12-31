"use client";

import React, { useState, useMemo } from 'react';
import { safeReplaceState } from '@/hooks/useSafeUrlState';
import { useSearchParams } from 'next/navigation';
import PeptideMonographHeader from './PeptideMonographHeader';
import AtlasLeftRailLayout from '@/components/shared/layouts/AtlasLeftRailLayout';
import SidebarBlogLink from '@/components/blog/SidebarBlogLink';
import MonographTabsNavigatorDrawer from './MonographTabsNavigatorDrawer';
import { matchProtocolForProduct } from '@/lib/products/blendProtocolMatcher';
import OverviewTab from './OverviewTab';
import ProtocolWorkspaceTab from './ProtocolWorkspaceTab';
import PreparationTab from './PreparationTab';
import QualityBatchTab from './QualityBatchTab';
import ReferencesTab from './ReferencesTab';
import ClinicalSynergySection from '../ClinicalSynergySection';
import CoaModal from '../CoaModal';
import MonographPreviewModal from '../MonographPreviewModal';
import { triggerHaptic } from '@/utils/haptics';
import { classifyProductDomain } from '@/utils/productNormalizer';
import { getMonographStrings } from '@/utils/monographTranslations';
import { LayoutTemplate, FlaskConical, Droplet, ShieldCheck, BookOpen, Sparkles, ChevronDown, ChevronUp, FileText } from '@/lib/icons';
import './monographWorkspace.css';

/**
 * PeptideMonographWorkspace
 * ─────────────────────────────────────────────────────────────────────────────
 * Complete, Google Cloud Console-standard Clinical Monograph & Protocol Workspace.
 *
 * Implements the 6-phase physician workflow:
 * 1. Understand the peptide (Overview)
 * 2. Select clinical protocol (Protocols)
 * 3. Configure treatment (Treatment Plan)
 * 4. Review calculated requirements (Vials)
 * 5. Prepare / administer (Preparation)
 * 6. Verify product & batch quality (Quality & Batch)
 */
export default function PeptideMonographWorkspace({
  product = {},
  slug = '',
  lang = 'en',
  effectiveBatch = null,
  associatedProtocols = [],
  onAddToCart,
  baseUrl,
  supplierName,
  activeFormat,
  selectedStrength,
  availableFormats = [],
  sortedStrengths = [],
  presentationMatrixRows = [],
  dynamicPublicUrl,
  shortUrl,
  versionInfo,
  labelQueryString,
  onFormatChange,
  onSelectVariant,
  onOpenShare = null,
  onOpenInquiry = null,
  pricingUrl = null,
}) {
  const searchParams = useSearchParams();
  const tM = getMonographStrings(lang);
  const { isDiagnostic } = classifyProductDomain(product, { slug, activeFormat });
  const cleanSlug = slug || product.slug || 'product';
  const isTeletestHtma = cleanSlug.includes('htma') || cleanSlug.includes('mineralograma');
  const isBloodo = cleanSlug.includes('bloodo') || cleanSlug.includes('nad') || cleanSlug.includes('cortisol') || cleanSlug.includes('hba1c');
  const rawStrength = selectedStrength?.name || selectedStrength?.id || (typeof selectedStrength === 'string' ? selectedStrength : '');
  const strengthLabel = rawStrength || 'Standard Formulation';
  const formatLabel = activeFormat?.name || activeFormat?.id || product.presentation || 'Lyophilized SubQ Vial';
  const purityText = isDiagnostic
    ? (isTeletestHtma ? 'ISO 17025 (ICP-MS/MS)' : 'ISO 15189 · CE-IVD')
    : (product.purity || '≥99.0% (RP-HPLC)');
  const assayStandardText = isDiagnostic
    ? (isTeletestHtma ? 'ICP-MS / ISO 17025' : isBloodo ? 'UHPLC-MS/MS' : 'ISO 15189 / 17025')
    : 'RP-HPLC / MS';

  const VALID_TABS = ['overview', 'protocols', 'preparation', 'quality', 'references', 'synergy'];
  const initialTab = searchParams?.get('tab')?.toLowerCase();
  const [activeTab, setActiveTab] = useState(
    initialTab && VALID_TABS.includes(initialTab) ? initialTab : 'overview'
  );

  React.useEffect(() => {
    const tab = searchParams?.get('tab')?.toLowerCase();
    if (tab && VALID_TABS.includes(tab) && tab !== activeTab) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  // DOM Refs for mobile accordions to auto-scroll into view when opened
  const moduleNodesRef = React.useRef({});

  const purifiedProtocols = useMemo(() => {
    if (!Array.isArray(associatedProtocols) || associatedProtocols.length === 0) return [];
    const targetProduct = {
      id: product?.id || slug,
      slug: product?.slug || slug,
      canonicalName: product?.canonicalName || product?.name || slug,
      name: product?.name || product?.canonicalName || slug,
    };
    return associatedProtocols.filter((p) => matchProtocolForProduct(p, targetProduct));
  }, [associatedProtocols, product, slug]);
  const setModuleRef = React.useCallback((id) => (el) => {
    moduleNodesRef.current[id] = el;
  }, []);

  // Modals state
  const [isCoaModalOpen, setIsCoaModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [previewInitialTab, setPreviewInitialTab] = useState('dossier');
  const [isTabsDrawerOpen, setIsTabsDrawerOpen] = useState(false);

  const openDossierModal = (section = 'dossier') => {
    setPreviewInitialTab(section);
    setIsPreviewModalOpen(true);
  };

  // Active Protocol Context (reactive sync across top strip & calculations)
  const [protocolContext, setProtocolContext] = useState(null);

  // Sync tab changes with URL query string and scroll smoothly to the active module
  const handleTabChange = (tabId) => {
    triggerHaptic('selection');
    setActiveTab(tabId);
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      const url = new URL(window.location.href);
      if (tabId) {
        url.searchParams.set('tab', tabId);
      } else {
        url.searchParams.delete('tab');
      }
      safeReplaceState(url.toString());
    }

    // Only scroll accordion on mobile viewports (<1024px); desktop behaves as an independent navigation track
    if (tabId && typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        const el = moduleNodesRef.current[tabId];
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  };

  // Synchronize bottom floating bar (Sections 1/6..6/6) with active tab
  React.useEffect(() => {
    const tabOrder = ['overview', 'protocols', 'preparation', 'quality', 'references', 'synergy'];
    const activeIndex = tabOrder.indexOf(activeTab);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('datasheet-toc-progress', {
        detail: {
          currentProgress: activeIndex >= 0 ? activeIndex + 1 : 1,
          totalSections: 6,
          hasToc: true
        }
      }));
    }
  }, [activeTab]);

  // Listen to external request from bottom sticky bar to open Tabs Navigator
  React.useEffect(() => {
    const handleOpenTabsNavigator = () => {
      triggerHaptic('light');
      setIsTabsDrawerOpen(true);
    };
    window.addEventListener('open-monograph-tabs-navigator', handleOpenTabsNavigator);
    window.addEventListener('open-datasheet-toc', handleOpenTabsNavigator);
    return () => {
      window.removeEventListener('open-monograph-tabs-navigator', handleOpenTabsNavigator);
      window.removeEventListener('open-datasheet-toc', handleOpenTabsNavigator);
    };
  }, []);

  return (
    <div className="pds-monograph-workspace-root" role="main" id="main-content">
      {/* 1. Compact Product Identity Header */}
      <PeptideMonographHeader
        product={product}
        slug={slug}
        lang={lang}
        effectiveBatch={effectiveBatch}
        supplierName={supplierName}
        activeFormat={activeFormat}
        availableFormats={availableFormats}
        sortedStrengths={sortedStrengths}
        selectedStrength={selectedStrength}
        onStrengthChange={onSelectVariant}
        dynamicPublicUrl={dynamicPublicUrl}
        onFormatChange={onFormatChange}
        onOpenPreviewModal={() => openDossierModal('dossier')}
        onOpenCoaModal={() => setIsCoaModalOpen(true)}
        onOpenShare={onOpenShare || (() => {
          const shareTargetUrl = dynamicPublicUrl || (typeof window !== 'undefined' ? window.location.href : '');
          if (navigator.share) {
            navigator.share({
              title: `${product.canonicalName || 'Peptide'} — Clinical Dossier`,
              url: shareTargetUrl
            }).catch(() => {});
          } else {
            openDossierModal('dossier');
          }
        })}
      />

      {/* ── DESKTOP LAYOUT (≥1024px): Unified Always-Left 4-Zone GCP Rail (Rule #75 & #76) ── */}
      <div className="pds-desktop-tabs-wrapper" style={{ maxWidth: '1320px', margin: '0.5rem auto 3rem', padding: '0 1.25rem', boxSizing: 'border-box' }}>
        <AtlasLeftRailLayout
          title={product.canonicalName || product.name || cleanSlug}
          status="active"
          statusLabel="Verified"
          entityId={effectiveBatch}
          navTitle={`${tM.sectionsNavLbl} (6)`}
          navItems={[
            { id: 'overview', label: tM.tabOverview, icon: LayoutTemplate },
            { id: 'protocols', label: tM.tabProtocols, icon: FlaskConical, badge: purifiedProtocols.length || 2 },
            { id: 'preparation', label: tM.tabPreparation, icon: Droplet },
            { id: 'quality', label: tM.tabQuality, icon: ShieldCheck },
            { id: 'references', label: tM.tabReferences, icon: BookOpen },
            { id: 'synergy', label: tM.tabSynergy, icon: Sparkles },
          ]}
          activeNavId={activeTab}
          onSelectNav={handleTabChange}
          propertiesTitle={tM.unitSpecsLbl}
          properties={[
            { label: tM.strengthFormatLbl, value: isDiagnostic ? formatLabel : `${strengthLabel} · ${formatLabel}` },
            { label: tM.batchRecordLbl, value: effectiveBatch, copyable: true },
            { label: tM.verifiedPurityLbl, value: purityText },
            { label: tM.assayStandardLbl, value: assayStandardText },
          ]}
          links={pricingUrl ? [{ label: lang === 'es' ? 'Ver Tarifa Oficial ↗' : 'View Official Pricing ↗', href: pricingUrl }] : []}
          secondaryActions={[
            {
              label: tM.exportPdfDossierBtn,
              icon: FileText,
              onClick: () => {
                triggerHaptic('light');
                openDossierModal('dossier');
              },
            },
            {
              label: tM.viewCoaBtn,
              icon: ShieldCheck,
              onClick: () => {
                triggerHaptic('light');
                setIsCoaModalOpen(true);
              },
            },
          ]}
          extraRailContent={
            <div style={{ padding: '0.5rem 0.75rem 4.75rem' }}>
              <SidebarBlogLink
                topic={product?.name}
                lang={lang}
                hints={[
                  product?.category,
                  product?.slug,
                  product?.genericName,
                  product?.scientificName,
                  ...(Array.isArray(product?.tags) ? product.tags : []),
                ]}
              />
            </div>
          }
          storageKey="atlas_monograph_left_rail_v1"
          showMobilePill={false}
        >
          <div className="pds-monograph-task-area">
            {activeTab === 'overview' && (
              <OverviewTab
                product={product}
                slug={slug}
                lang={lang}
                presentationMatrixRows={presentationMatrixRows}
                activeFormat={activeFormat}
                availableFormats={availableFormats}
                selectedStrength={selectedStrength}
                onFormatChange={onFormatChange}
                onSelectVariant={onSelectVariant}
                onNavigateToProtocols={() => handleTabChange('protocols')}
              />
            )}

            {activeTab === 'protocols' && (
              <ProtocolWorkspaceTab
                product={product}
                lang={lang}
                associatedProtocols={purifiedProtocols}
                activeFormat={activeFormat}
                selectedStrength={selectedStrength}
                availableFormats={availableFormats}
                onFormatChange={onFormatChange}
                onOpenPreviewModal={() => setIsPreviewModalOpen(true)}
                onAddToCart={onAddToCart}
                onProtocolChange={setProtocolContext}
              />
            )}

            {activeTab === 'preparation' && (
              <PreparationTab
                product={product}
                slug={slug}
                lang={lang}
                effectiveBatch={effectiveBatch}
                activeFormat={activeFormat}
                selectedStrength={selectedStrength}
                availableFormats={availableFormats}
                sortedStrengths={sortedStrengths}
                presentationMatrixRows={presentationMatrixRows}
                supplierName={supplierName}
                onOpenDossierLabel={() => openDossierModal('client')}
              />
            )}

            {activeTab === 'quality' && (
              <QualityBatchTab
                product={product}
                slug={slug}
                lang={lang}
                effectiveBatch={effectiveBatch}
                onOpenCoaModal={() => setIsCoaModalOpen(true)}
              />
            )}

            {activeTab === 'references' && (
              <ReferencesTab product={product} slug={slug} lang={lang} />
            )}

            {activeTab === 'synergy' && (
              <ClinicalSynergySection
                product={product}
                slug={slug}
                lang={lang}
              />
            )}
          </div>
        </AtlasLeftRailLayout>
      </div>

      {/* ── MOBILE LAYOUT (<1024px): Master Clinical Accordion (ZERO HORIZONTAL SCROLL) ── */}
      <div className="pds-mobile-accordion-wrapper">
        <div className="pds-mobile-accordion-stack">
          {/* Section 1: Overview */}
          <div ref={setModuleRef('overview')} className={`pds-mobile-accordion-item ${activeTab === 'overview' ? 'is-open' : 'is-closed'}`}>
            <div
              className="pds-mobile-accordion-header"
              onClick={() => {
                triggerHaptic('light');
                handleTabChange(activeTab === 'overview' ? '' : 'overview');
              }}
              role="button"
              tabIndex={0}
              aria-expanded={activeTab === 'overview'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: activeTab === 'overview' ? '#003666' : '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}>
                  <LayoutTemplate size={16} color={activeTab === 'overview' ? '#ffffff' : '#003666'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: activeTab === 'overview' ? '#003666' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Module 1
                  </span>
                  <h2 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'overview' ? '#003666' : '#1e293b' }}>
                    Clinical Overview & Identity
                  </h2>
                </div>
              </div>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: activeTab === 'overview' ? '#e0f2fe' : '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeTab === 'overview' ? '#003666' : '#64748b',
                flexShrink: 0
              }}>
                {activeTab === 'overview' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {activeTab === 'overview' && (
              <div className="pds-mobile-accordion-body">
                <OverviewTab
                  product={product}
                  slug={slug}
                  lang={lang}
                  presentationMatrixRows={presentationMatrixRows}
                  activeFormat={activeFormat}
                  availableFormats={availableFormats}
                  onFormatChange={onFormatChange}
                  onNavigateToProtocols={() => handleTabChange('protocols')}
                />
              </div>
            )}
          </div>

          {/* Section 2: Protocols */}
          <div ref={setModuleRef('protocols')} className={`pds-mobile-accordion-item ${activeTab === 'protocols' ? 'is-open' : 'is-closed'}`}>
            <div
              className="pds-mobile-accordion-header"
              onClick={() => {
                triggerHaptic('light');
                handleTabChange(activeTab === 'protocols' ? '' : 'protocols');
              }}
              role="button"
              tabIndex={0}
              aria-expanded={activeTab === 'protocols'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: activeTab === 'protocols' ? '#003666' : '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}>
                  <FlaskConical size={16} color={activeTab === 'protocols' ? '#ffffff' : '#003666'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '0.64rem', fontWeight: 800, color: activeTab === 'protocols' ? '#003666' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                      Module 2
                    </span>
                    <span style={{ fontSize: '0.64rem', fontWeight: 800, background: '#e0f2fe', color: '#0369a1', padding: '1px 6px', borderRadius: '10px' }}>
                      {purifiedProtocols.length || 2} available
                    </span>
                  </div>
                  <h2 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'protocols' ? '#003666' : '#1e293b' }}>
                    Clinical Protocols & Titration
                  </h2>
                </div>
              </div>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: activeTab === 'protocols' ? '#e0f2fe' : '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeTab === 'protocols' ? '#003666' : '#64748b',
                flexShrink: 0
              }}>
                {activeTab === 'protocols' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {activeTab === 'protocols' && (
              <div className="pds-mobile-accordion-body">
                <ProtocolWorkspaceTab
                  product={product}
                  lang={lang}
                  associatedProtocols={purifiedProtocols}
                  activeFormat={activeFormat}
                  selectedStrength={selectedStrength}
                  availableFormats={availableFormats}
                  onFormatChange={onFormatChange}
                  onOpenPreviewModal={() => setIsPreviewModalOpen(true)}
                  onAddToCart={onAddToCart}
                  onProtocolChange={setProtocolContext}
                />
              </div>
            )}
          </div>

          {/* Section 3: Preparation & Administration */}
          <div ref={setModuleRef('preparation')} className={`pds-mobile-accordion-item ${activeTab === 'preparation' ? 'is-open' : 'is-closed'}`}>
            <div
              className="pds-mobile-accordion-header"
              onClick={() => {
                triggerHaptic('light');
                handleTabChange(activeTab === 'preparation' ? '' : 'preparation');
              }}
              role="button"
              tabIndex={0}
              aria-expanded={activeTab === 'preparation'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: activeTab === 'preparation' ? '#003666' : '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}>
                  <Droplet size={16} color={activeTab === 'preparation' ? '#ffffff' : '#003666'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: activeTab === 'preparation' ? '#003666' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Module 3
                  </span>
                  <h2 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'preparation' ? '#003666' : '#1e293b' }}>
                    Preparation & Administration Guide
                  </h2>
                </div>
              </div>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: activeTab === 'preparation' ? '#e0f2fe' : '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeTab === 'preparation' ? '#003666' : '#64748b',
                flexShrink: 0
              }}>
                {activeTab === 'preparation' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {activeTab === 'preparation' && (
              <div className="pds-mobile-accordion-body">
                <PreparationTab
                  product={product}
                  slug={slug}
                  lang={lang}
                  effectiveBatch={effectiveBatch}
                  activeFormat={activeFormat}
                  selectedStrength={selectedStrength}
                  availableFormats={availableFormats}
                  sortedStrengths={sortedStrengths}
                  presentationMatrixRows={presentationMatrixRows}
                  supplierName={supplierName}
                  onOpenDossierLabel={() => openDossierModal('client')}
                />
              </div>
            )}
          </div>

          {/* Section 4: Quality & Batch */}
          <div ref={setModuleRef('quality')} className={`pds-mobile-accordion-item ${activeTab === 'quality' ? 'is-open' : 'is-closed'}`}>
            <div
              className="pds-mobile-accordion-header"
              onClick={() => {
                triggerHaptic('light');
                handleTabChange(activeTab === 'quality' ? '' : 'quality');
              }}
              role="button"
              tabIndex={0}
              aria-expanded={activeTab === 'quality'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: activeTab === 'quality' ? '#003666' : '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}>
                  <ShieldCheck size={16} color={activeTab === 'quality' ? '#ffffff' : '#003666'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: activeTab === 'quality' ? '#003666' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Module 4
                  </span>
                  <h2 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'quality' ? '#003666' : '#1e293b' }}>
                    Quality, HPLC & Verified Batch
                  </h2>
                </div>
              </div>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: activeTab === 'quality' ? '#e0f2fe' : '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeTab === 'quality' ? '#003666' : '#64748b',
                flexShrink: 0
              }}>
                {activeTab === 'quality' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {activeTab === 'quality' && (
              <div className="pds-mobile-accordion-body">
                <QualityBatchTab
                  product={product}
                  slug={slug}
                  lang={lang}
                  effectiveBatch={effectiveBatch}
                  onOpenCoaModal={() => setIsCoaModalOpen(true)}
                />
              </div>
            )}
          </div>

          {/* Section 5: References */}
          <div ref={setModuleRef('references')} className={`pds-mobile-accordion-item ${activeTab === 'references' ? 'is-open' : 'is-closed'}`}>
            <div
              className="pds-mobile-accordion-header"
              onClick={() => {
                triggerHaptic('light');
                handleTabChange(activeTab === 'references' ? '' : 'references');
              }}
              role="button"
              tabIndex={0}
              aria-expanded={activeTab === 'references'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: activeTab === 'references' ? '#003666' : '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}>
                  <BookOpen size={16} color={activeTab === 'references' ? '#ffffff' : '#003666'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: activeTab === 'references' ? '#003666' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Module 5
                  </span>
                  <h2 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'references' ? '#003666' : '#1e293b' }}>
                    References, Evidence & Literature
                  </h2>
                </div>
              </div>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: activeTab === 'references' ? '#e0f2fe' : '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeTab === 'references' ? '#003666' : '#64748b',
                flexShrink: 0
              }}>
                {activeTab === 'references' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {activeTab === 'references' && (
              <div className="pds-mobile-accordion-body">
                <ReferencesTab product={product} slug={slug} lang={lang} />
              </div>
            )}
          </div>

          {/* Section 6: Clinical Synergy */}
          <div ref={setModuleRef('synergy')} className={`pds-mobile-accordion-item ${activeTab === 'synergy' ? 'is-open' : 'is-closed'}`}>
            <div
              className="pds-mobile-accordion-header"
              onClick={() => {
                triggerHaptic('light');
                handleTabChange(activeTab === 'synergy' ? '' : 'synergy');
              }}
              role="button"
              tabIndex={0}
              aria-expanded={activeTab === 'synergy'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '8px',
                  background: activeTab === 'synergy' ? '#003666' : '#eff6ff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}>
                  <Sparkles size={16} color={activeTab === 'synergy' ? '#ffffff' : '#003666'} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <span style={{ fontSize: '0.64rem', fontWeight: 800, color: activeTab === 'synergy' ? '#003666' : '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Module 6
                  </span>
                  <h2 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'synergy' ? '#003666' : '#1e293b' }}>
                    Atlas Recommendations
                  </h2>
                </div>
              </div>
              <div style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: activeTab === 'synergy' ? '#e0f2fe' : '#f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: activeTab === 'synergy' ? '#003666' : '#64748b',
                flexShrink: 0
              }}>
                {activeTab === 'synergy' ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </div>
            </div>

            {activeTab === 'synergy' && (
              <div className="pds-mobile-accordion-body">
                <ClinicalSynergySection product={product} slug={slug} lang={lang} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Tabs Quick Navigator Drawer (Triggered from bottom floating bar) ── */}
      <MonographTabsNavigatorDrawer
        isOpen={isTabsDrawerOpen}
        onClose={() => setIsTabsDrawerOpen(false)}
        activeTab={activeTab}
        onSelectTab={handleTabChange}
        protocolCount={purifiedProtocols.length || 2}
        lang={lang}
      />

      {/* ── Institutional Modals ── */}
      <CoaModal
        product={product}
        variant={selectedStrength}
        effectiveBatch={effectiveBatch}
        isOpen={isCoaModalOpen}
        onClose={() => setIsCoaModalOpen(false)}
      />

      <MonographPreviewModal
        product={product}
        slug={slug}
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        supplierName={supplierName || product?.supplierName || 'Atlas Services'}
        activeFormat={activeFormat}
        selectedStrength={selectedStrength}
        availableFormats={availableFormats}
        sortedStrengths={sortedStrengths}
        dynamicPublicUrl={dynamicPublicUrl || (typeof window !== 'undefined' ? `${window.location.origin}/p/${slug}` : `https://www.atlashealth-services.com/p/${slug}`)}
        initialBatch={effectiveBatch}
        version={versionInfo?.version}
        updatedAtDate={versionInfo?.updatedAtDate}
        labelQueryString={labelQueryString}
        initialTab={previewInitialTab}
      />
    </div>
  );
}
