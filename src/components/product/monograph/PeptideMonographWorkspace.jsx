"use client";

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import PeptideMonographHeader from './PeptideMonographHeader';
import PeptideMonographTabs from './PeptideMonographTabs';
import PeptideMonographTopStrip from './PeptideMonographTopStrip';
import PeptideMonographSidebar from './PeptideMonographSidebar';
import MonographTabsNavigatorDrawer from './MonographTabsNavigatorDrawer';
import OverviewTab from './OverviewTab';
import ProtocolWorkspaceTab from './ProtocolWorkspaceTab';
import PreparationTab from './PreparationTab';
import QualityBatchTab from './QualityBatchTab';
import ReferencesTab from './ReferencesTab';
import ClinicalSynergySection from '../ClinicalSynergySection';
import CoaModal from '../CoaModal';
import MonographPreviewModal from '../MonographPreviewModal';
import { triggerHaptic } from '@/utils/haptics';
import { LayoutTemplate, FlaskConical, Droplet, ShieldCheck, BookOpen, Sparkles, ChevronDown, ChevronUp } from '@/lib/icons';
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
  slug = 'pt-141',
  lang = 'en',
  effectiveBatch = 'AS-MED-PT05-2609',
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
  onSelectVariant
}) {
  const searchParams = useSearchParams();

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
  const moduleRefs = {
    overview: React.useRef(null),
    protocols: React.useRef(null),
    preparation: React.useRef(null),
    quality: React.useRef(null),
    references: React.useRef(null),
    synergy: React.useRef(null)
  };

  // Modals state
  const [isCoaModalOpen, setIsCoaModalOpen] = useState(false);
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isTabsDrawerOpen, setIsTabsDrawerOpen] = useState(false);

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
      window.history.replaceState(null, '', url.toString());
    }

    // Only scroll accordion on mobile viewports (<1024px); desktop behaves as an independent navigation track
    if (tabId && typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        const el = moduleRefs[tabId]?.current;
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  };

  // Synchronize bottom floating bar (Tabs 1/5) with active tab
  React.useEffect(() => {
    const tabOrder = ['overview', 'protocols', 'preparation', 'quality', 'references'];
    const activeIndex = tabOrder.indexOf(activeTab);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('datasheet-toc-progress', {
        detail: {
          currentProgress: activeIndex >= 0 ? activeIndex + 1 : 1,
          totalSections: 5,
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
    <div className="pds-monograph-workspace-root">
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
        onOpenPreviewModal={() => setIsPreviewModalOpen(true)}
        onOpenCoaModal={() => setIsCoaModalOpen(true)}
        onOpenShare={() => {
          const shareTargetUrl = dynamicPublicUrl || (typeof window !== 'undefined' ? window.location.href : '');
          if (navigator.share) {
            navigator.share({
              title: `${product.canonicalName || 'Peptide'} — Clinical Monograph`,
              url: shareTargetUrl
            }).catch(() => {});
          } else {
            setIsPreviewModalOpen(true);
          }
        }}
      />

      {/* ── DESKTOP LAYOUT (≥1024px): Google Cloud Console Right-Inspector Grid ── */}
      <div className="pds-desktop-tabs-wrapper">
        <div className="pds-monograph-desktop-grid">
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
                associatedProtocols={associatedProtocols}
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

          <div className="pds-monograph-sidebar-sticky">
            <PeptideMonographSidebar
              activeTab={activeTab}
              onTabChange={handleTabChange}
              protocolCount={associatedProtocols?.length || 3}
              product={product}
              slug={slug}
              lang={lang}
              effectiveBatch={effectiveBatch}
              selectedStrength={selectedStrength}
              activeFormat={activeFormat}
              supplierName={supplierName}
              dynamicPublicUrl={dynamicPublicUrl}
              onOpenCoaModal={() => setIsCoaModalOpen(true)}
              onOpenPreviewModal={(tab) => {
                setIsPreviewModalOpen(true);
              }}
            />
          </div>
        </div>
      </div>

      {/* ── MOBILE LAYOUT (<1024px): Master Clinical Accordion (ZERO HORIZONTAL SCROLL) ── */}
      <div className="pds-mobile-accordion-wrapper">
        <div className="pds-mobile-accordion-stack">
          {/* Section 1: Overview */}
          <div ref={moduleRefs.overview} className={`pds-mobile-accordion-item ${activeTab === 'overview' ? 'is-open' : 'is-closed'}`}>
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
                  <h3 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'overview' ? '#003666' : '#1e293b' }}>
                    Clinical Overview & Identity
                  </h3>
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
          <div ref={moduleRefs.protocols} className={`pds-mobile-accordion-item ${activeTab === 'protocols' ? 'is-open' : 'is-closed'}`}>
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
                      {associatedProtocols?.length || 3} available
                    </span>
                  </div>
                  <h3 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'protocols' ? '#003666' : '#1e293b' }}>
                    Clinical Protocols & Titration
                  </h3>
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
                  associatedProtocols={associatedProtocols}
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
          <div ref={moduleRefs.preparation} className={`pds-mobile-accordion-item ${activeTab === 'preparation' ? 'is-open' : 'is-closed'}`}>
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
                  <h3 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'preparation' ? '#003666' : '#1e293b' }}>
                    Preparation & Administration Guide
                  </h3>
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
                />
              </div>
            )}
          </div>

          {/* Section 4: Quality & Batch */}
          <div ref={moduleRefs.quality} className={`pds-mobile-accordion-item ${activeTab === 'quality' ? 'is-open' : 'is-closed'}`}>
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
                  <h3 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'quality' ? '#003666' : '#1e293b' }}>
                    Quality, HPLC & Verified Batch
                  </h3>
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
          <div ref={moduleRefs.references} className={`pds-mobile-accordion-item ${activeTab === 'references' ? 'is-open' : 'is-closed'}`}>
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
                  <h3 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'references' ? '#003666' : '#1e293b' }}>
                    References, Evidence & Literature
                  </h3>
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
          <div ref={moduleRefs.synergy} className={`pds-mobile-accordion-item ${activeTab === 'synergy' ? 'is-open' : 'is-closed'}`}>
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
                  <h3 style={{ margin: '1px 0 0 0', fontSize: '0.88rem', fontWeight: 800, color: activeTab === 'synergy' ? '#003666' : '#1e293b' }}>
                    Atlas Recommendations
                  </h3>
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
        protocolCount={associatedProtocols?.length || 3}
      />

      {/* ── Institutional Modals ── */}
      <CoaModal
        product={product}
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
      />
    </div>
  );
}
