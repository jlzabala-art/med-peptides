"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { 
  List, 
  Menu, 
  X, 
  ChevronRight, 
  Sparkles,
  Search,
  DollarSign,
  ArrowUpRight
} from '@/lib/icons';
import { triggerHaptic } from '@/utils/haptics';
import AssociatedProtocolsSidebarWidget from './AssociatedProtocolsSidebarWidget';
import CosmeticsSidebarWidget from './CosmeticsSidebarWidget';
import PeptideVialWidget from './widgets/PeptideVialWidget';
import DiagnosticTestWidget from './widgets/DiagnosticTestWidget';
import SolventReconWidget from './widgets/SolventReconWidget';
import CorporateServiceWidget from './widgets/CorporateServiceWidget';
import SupplementSidebarWidget from './widgets/SupplementSidebarWidget';
import CollectionSiblingsWidget from './widgets/CollectionSiblingsWidget';
import FdaApprovedPeptidesNetworkWidget from './FdaApprovedPeptidesNetworkWidget';
import { isFdaApprovedPeptide } from '@/data/fdaPeptidesRegistry';
import UniversalQrCard from '@/components/ui/UniversalQrCard';
import SidebarBlogLink from '@/components/blog/SidebarBlogLink';
import './PublicDatasheetTableOfContents.css';

/**
 * ProductDetailSidebar
 * ─────────────────────────────────────────────────────────────────────────────
 * Specialized, highly flexible Google Cloud Console-compliant sidebar for product datasheets.
 * Automatically delegates to appropriate specialized widgets based on product category:
 *  - Lyophilized Peptides & Viales -> PeptideVialWidget (PDF Monograph, COA, HPLC >99%, Active Batch)
 *  - Diagnostic Kits -> DiagnosticTestWidget (CE-IVDR, LifeLab1, DBS Protocol)
 *  - Cosmeceuticals & Hair -> CosmeticsSidebarWidget (Colway 2-Step Routine, CPNP 1223/2009)
 *  - Sterile Solvents -> SolventReconWidget (28-day rule, Benzyl alcohol 0.9%, Endotoxins)
 *  - Corporate Services -> CorporateServiceWidget (Law 14/2013, 20-day UGE-CE, Schengen)
 *  - Oral Supplements -> SupplementSidebarWidget (HPMC delayed release, EU GMP, Vegan)
 */
export default function ProductDetailSidebar({
  sections = [],
  lang = 'en',
  product = {},
  slug = '',
  effectiveBatchCode = null,
  associatedProtocols = [],
  onOpenPreviewModal = null,
  onOpenCoaModal = null,
  onOpenInquiry = null,
  pricingUrl = null,
  isDiagnosticKit = false,
  isBloodoDiagnostic = false,
  isCosmeticProduct = false,
  isSolventProduct = false,
  isCorporateService = false,
  isSupplementProduct = false,
  hideFloatingTrigger = true,
  activeSection = '',
  onSelectSection = null,
  collectionSiblings = [],
  collectionName = '',
  collectionHref = ''
}) {
  const isEs = lang === 'es';
  const [activeId, setActiveId] = useState(activeSection || sections[0]?.id || '');
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Check if current peptide is FDA Approved (e.g. Tirzepatide, Semaglutide, etc.)
  const isCurrentFdaApproved = useMemo(() => {
    return isFdaApprovedPeptide(product || slug);
  }, [product, slug]);

  // Filter sections that actually exist in the current DOM + always include clinical synergy
  const availableSections = useMemo(() => {
    const list = [...sections.filter(sec => sec && sec.id)];
    if (!list.some(s => s.id === 'clinical-synergy')) {
      list.push({
        id: 'clinical-synergy',
        label: isEs ? 'Recomendaciones Atlas' : 'Atlas Recommendations',
        icon: Sparkles
      });
    }
    return list;
  }, [sections, isEs]);

  // Support external trigger (e.g. from PublicStickyActionBar)
  useEffect(() => {
    const handleExternalOpen = () => {
      triggerHaptic('light');
      setIsMobileDrawerOpen(true);
    };
    window.addEventListener('open-datasheet-toc', handleExternalOpen);
    window.addEventListener('atlas:toggle-left-sidebar', handleExternalOpen);
    return () => {
      window.removeEventListener('open-datasheet-toc', handleExternalOpen);
      window.removeEventListener('atlas:toggle-left-sidebar', handleExternalOpen);
    };
  }, []);

  // Sync activeSection prop
  useEffect(() => {
    if (activeSection) {
      setActiveId(activeSection);
    }
  }, [activeSection]);

  // Real-time ScrollSpy via IntersectionObserver (only in continuous-scroll mode, not when onSelectSection is active)
  useEffect(() => {
    if (onSelectSection || typeof window === 'undefined' || !availableSections.length) return;

    // Detect if sections are present in the DOM (continuous document flow)
    const elementsInDom = availableSections.map(sec => document.getElementById(sec.id)).filter(Boolean);
    if (elementsInDom.length < 2) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length > 0) {
          visibleEntries.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          const topEntry = visibleEntries[0];
          if (topEntry?.target?.id) {
            setActiveId(topEntry.target.id);
          }
        }
      },
      {
        rootMargin: '-80px 0px -55% 0px',
        threshold: [0.1, 0.25, 0.5]
      }
    );

    elementsInDom.forEach((el) => {
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [availableSections, onSelectSection]);

  const currentActiveId = activeSection || activeId || availableSections[0]?.id || '';
  const [filterQuery, setFilterQuery] = useState('');
  const filterInputRef = useRef(null);

  // Keyboard shortcut listener (/ or ⌘K)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName) || document.activeElement?.isContentEditable) {
        return;
      }
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        filterInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const displayedSections = useMemo(() => {
    if (!filterQuery.trim()) return availableSections;
    const q = filterQuery.toLowerCase();
    return availableSections.filter(sec => 
      (sec.label && sec.label.toLowerCase().includes(q)) ||
      (sec.id && sec.id.toLowerCase().includes(q))
    );
  }, [availableSections, filterQuery]);

  const handleFilterKeyDown = (e) => {
    if (e.key === 'Escape') {
      setFilterQuery('');
      filterInputRef.current?.blur();
    } else if (e.key === 'Enter' && displayedSections.length > 0) {
      e.preventDefault();
      scrollToSection(null, displayedSections[0].id);
    }
  };

  const scrollToSection = (e, targetId) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!targetId) return;

    triggerHaptic('light');

    if (onSelectSection) {
      setActiveId(targetId);
      setIsMobileDrawerOpen(false);
      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState(null, '', `#${targetId}`);
      }
      onSelectSection(targetId);
      window.scrollTo(0, 0);
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      setTimeout(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
      return;
    }

    const el = document.getElementById(targetId);
    if (el) {
      setActiveId(targetId);
      setIsMobileDrawerOpen(false);
      const yOffset = -80;
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });

      if (typeof window !== 'undefined' && window.history?.replaceState) {
        window.history.replaceState(null, '', `#${targetId}`);
      }
      return;
    }
  };

  const activeIndex = availableSections.findIndex(s => s.id === currentActiveId);
  const currentProgress = activeIndex >= 0 ? activeIndex + 1 : 1;
  const activeLabel = availableSections.find(s => s.id === currentActiveId)?.label || '';

  // Broadcast TOC progress to bottom sticky action bar
  useEffect(() => {
    if (typeof window !== 'undefined' && availableSections.length > 0) {
      window.dispatchEvent(new CustomEvent('datasheet-toc-progress', {
        detail: {
          currentProgress,
          totalSections: availableSections.length,
          activeId,
          activeLabel
        }
      }));
    }
  }, [currentProgress, availableSections.length, activeId, activeLabel]);

  // Determine specific contextual widget
  const renderContextualWidget = () => {
    if (isCosmeticProduct) {
      return (
        <CosmeticsSidebarWidget
          currentSlug={slug || product?.slug || ''}
          lang={lang}
          onInquireRoutine={onOpenInquiry}
        />
      );
    }

    if (isDiagnosticKit || isBloodoDiagnostic) {
      return (
        <DiagnosticTestWidget
          product={product}
          slug={slug}
          lang={lang}
          onOpenInquiry={onOpenInquiry}
        />
      );
    }

    if (isSolventProduct) {
      return (
        <SolventReconWidget
          product={product}
          slug={slug}
          lang={lang}
          onOpenInquiry={onOpenInquiry}
        />
      );
    }

    if (isCorporateService) {
      return (
        <CorporateServiceWidget
          product={product}
          slug={slug}
          lang={lang}
          onOpenInquiry={onOpenInquiry}
        />
      );
    }

    if (isSupplementProduct) {
      return (
        <SupplementSidebarWidget
          product={product}
          slug={slug}
          effectiveBatchCode={effectiveBatchCode}
          lang={lang}
          onOpenPreviewModal={onOpenPreviewModal}
          onOpenCoaModal={onOpenCoaModal}
          onOpenInquiry={onOpenInquiry}
        />
      );
    }

    // Default: Lyophilized Peptide Vial
    return (
      <PeptideVialWidget
        product={product}
        slug={slug}
        effectiveBatchCode={effectiveBatchCode}
        lang={lang}
        onOpenPreviewModal={onOpenPreviewModal}
        onOpenCoaModal={onOpenCoaModal}
      />
    );
  };

  if (!availableSections.length) return null;

  const sidebarContent = (
    <div className="pds-toc-card">
      {/* Card Header */}
      <div className="pds-toc-header">
        <div className="pds-toc-header-left">
          <List size={15} className="pds-toc-header-icon" />
          <span className="pds-toc-header-title">
            {isEs ? 'EN ESTA PÁGINA' : 'ON THIS PAGE'}
          </span>
        </div>
        <span className="pds-toc-progress-pill">
          {currentProgress}/{availableSections.length}
        </span>
      </div>

      {pricingUrl && (
        <div style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
          <Link
            href={pricingUrl}
            style={{
              width: '100%',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
              padding: '7px 10px',
              borderRadius: '6px',
              background: '#003666',
              color: '#ffffff',
              fontSize: '0.76rem',
              fontWeight: 700,
              textDecoration: 'none',
              boxSizing: 'border-box',
            }}
          >
            <DollarSign size={14} />
            <span>{isEs ? 'Ver Precio Mayorista' : 'View Wholesale Price'}</span>
            <ArrowUpRight size={13} />
          </Link>
        </div>
      )}

      {/* Quick Section Filter (GCP / Cloud Docs style) */}
      {availableSections.length > 3 && (
        <div className="pds-toc-filter-box">
          <Search size={13} className="pds-toc-filter-icon" />
          <input
            ref={filterInputRef}
            type="text"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            onKeyDown={handleFilterKeyDown}
            placeholder={isEs ? 'Filtrar secciones...' : 'Filter sections...'}
            className="pds-toc-filter-input"
            aria-label={isEs ? 'Filtrar secciones' : 'Filter sections'}
          />
          {filterQuery ? (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="pds-toc-filter-clear"
              title="Clear"
            >
              <X size={11} />
            </button>
          ) : (
            <kbd className="pds-toc-filter-kbd">/</kbd>
          )}
        </div>
      )}

      {/* Navigation Links */}
      <nav className="pds-toc-nav" role="navigation">
        {displayedSections.length === 0 ? (
          <div className="pds-toc-empty">
            {isEs ? 'No se encontraron secciones' : 'No matching sections'}
          </div>
        ) : (
          <ul className="pds-toc-list">
            {displayedSections.map((sec, idx) => {
              const isActive = currentActiveId === sec.id;
              const IconComponent = sec.icon;
              const sectionLabel = sec.label || sec.title || sec.id;

              return (
                <li key={sec.id} className="pds-toc-item">
                  <a
                    href={`#${sec.id}`}
                    className={`pds-toc-link ${isActive ? 'is-active' : ''}`}
                    onClick={(e) => scrollToSection(e, sec.id)}
                    title={sectionLabel}
                  >
                    <span className="pds-toc-step-number">{idx + 1}</span>
                    {React.isValidElement(IconComponent) ? (
                      <span className="pds-toc-item-icon">{IconComponent}</span>
                    ) : IconComponent ? (
                      <IconComponent size={14} className="pds-toc-item-icon" />
                    ) : null}
                    <span className="pds-toc-item-text">{sectionLabel}</span>
                    {isActive && <ChevronRight size={13} className="pds-toc-active-arrow" />}
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </nav>

      {/* ── Dynamic Category-Specific Specialized Widget ── */}
      {renderContextualWidget()}

      {/* ── Associated Clinical Protocols (Exempt on cosmetics, corporate services, and diagnostic kits) ── */}
      {!isCosmeticProduct && !isCorporateService && !isDiagnosticKit && !isBloodoDiagnostic && Array.isArray(associatedProtocols) && associatedProtocols.length > 0 && (
        <AssociatedProtocolsSidebarWidget
          protocols={associatedProtocols}
          lang={lang}
        />
      )}

      {/* ── FDA-Approved Peptides Cross-Reference Network ── */}
      {isCurrentFdaApproved && (
        <FdaApprovedPeptidesNetworkWidget
          currentSlug={slug}
          currentProduct={product}
          lang={lang}
        />
      )}

      {/* ── QR Code — Direct monograph link for print / clinical handout (Exempt on diagnostic kits) ── */}
      {slug && !isDiagnosticKit && !isBloodoDiagnostic && (
        <div style={{ margin: '12px 0 4px' }}>
          <UniversalQrCard
            value={`https://www.atlashealth-services.com/p/${slug}`}
            title={isEs ? 'Monografía Digital' : 'Digital Monograph'}
            subtitle={`atlashealth-services.com/p/${slug}`}
            size={112}
            lang={lang}
          />
        </div>
      )}


      <SidebarBlogLink
        topic={product?.name}
        hints={[product?.category, product?.slug, ...(Array.isArray(product?.tags) ? product.tags : [])]}
        lang={lang}
      />
    </div>
  );

  return (
    <>
      {/* 1. LAPTOP / DESKTOP STICKY SIDEBAR (>= 1024px) */}
      <aside className="pds-sidebar-toc" aria-label="Product Navigation Sidebar">
        {sidebarContent}
      </aside>

      {/* 2. MOBILE FLOATING TRIGGER BUTTON (< 1024px) */}
      {!hideFloatingTrigger && (
        <div className="pds-mobile-toc-fab-container">
          <button
            type="button"
            className="pds-mobile-toc-fab"
            onClick={() => {
              triggerHaptic('light');
              setIsMobileDrawerOpen(true);
            }}
            aria-label={isEs ? 'Abrir índice de contenido' : 'Open table of contents'}
            aria-expanded={isMobileDrawerOpen}
          >
            <Menu size={16} className="pds-fab-icon" />
            <span className="pds-fab-label">{isEs ? 'Índice' : 'Contents'}</span>
            <span className="pds-fab-badge">{currentProgress}/{availableSections.length}</span>
          </button>
        </div>
      )}

      {/* 3. MOBILE SLIDE-IN DRAWER / BOTTOM SHEET (< 1024px) ── Google Cloud Console UX Standard */}
      {isMobileDrawerOpen && (
        <div 
          className="pds-mobile-toc-backdrop"
          onClick={() => setIsMobileDrawerOpen(false)}
          role="presentation"
        >
          <div 
            className="pds-mobile-toc-drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={isEs ? 'Índice de contenido' : 'Table of contents'}
          >
            {/* Google Cloud UX Mobile Drag Handle */}
            <div className="pds-drawer-drag-handle" />

            <div className="pds-drawer-header">
              <div className="pds-drawer-title-group">
                <div className="pds-drawer-icon-box">
                  <List size={18} className="pds-drawer-icon" />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <h4 className="pds-drawer-title">
                      {isEs ? 'Índice del Documento' : 'Table of Contents'}
                    </h4>
                    <span className="pds-toc-progress-pill">
                      {currentProgress}/{availableSections.length}
                    </span>
                  </div>
                  <span className="pds-drawer-subtitle">
                    {isEs ? 'Navegación rápida por apartados' : 'Jump directly to any section'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="pds-drawer-close-btn"
                onClick={() => {
                  triggerHaptic('light');
                  setIsMobileDrawerOpen(false);
                }}
                aria-label={isEs ? 'Cerrar' : 'Close'}
              >
                <X size={18} />
              </button>
            </div>

            {/* Currently Viewing Banner */}
            {activeLabel && (
              <div className="pds-drawer-current-banner">
                <span className="pds-current-label">
                  {isEs ? 'Sección activa actual:' : 'Currently reading:'}
                </span>
                <strong className="pds-current-title">{activeLabel}</strong>
              </div>
            )}

            <div className="pds-drawer-body">
              <ul className="pds-drawer-list">
                {availableSections.map((sec, idx) => {
                  const isActive = currentActiveId === sec.id;
                  const IconComponent = sec.icon;

                  return (
                    <li key={sec.id} className="pds-drawer-item">
                      <button
                        type="button"
                        className={`pds-drawer-btn ${isActive ? 'is-active' : ''}`}
                        onClick={(e) => scrollToSection(e, sec.id)}
                      >
                        <div className="pds-drawer-btn-left">
                          <span className={`pds-drawer-step ${isActive ? 'is-active' : ''}`}>
                            {idx + 1}
                          </span>
                          {IconComponent && (
                            <IconComponent size={16} className="pds-drawer-item-icon" />
                          )}
                          <span className="pds-drawer-item-text">{sec.label}</span>
                        </div>
                        {isActive ? (
                          <span className="pds-drawer-active-tag">
                            {isEs ? 'Actual' : 'Active'}
                          </span>
                        ) : (
                          <ChevronRight size={15} className="pds-drawer-arrow" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {/* Product Type Specific Widget */}
              {renderContextualWidget()}

              {/* Associated Clinical Protocols */}
              {!isCosmeticProduct && !isCorporateService && Array.isArray(associatedProtocols) && associatedProtocols.length > 0 && (
                <AssociatedProtocolsSidebarWidget
                  protocols={associatedProtocols}
                  lang={lang}
                />
              )}

              {/* FDA-Approved Peptides Cross-Reference Network */}
              {isCurrentFdaApproved && (
                <FdaApprovedPeptidesNetworkWidget
                  currentSlug={slug}
                  currentProduct={product}
                  lang={lang}
                />
              )}

              {/* Compact Same-Collection Quick Switcher */}
              {Array.isArray(collectionSiblings) && collectionSiblings.length > 1 && (
                <CollectionSiblingsWidget
                  items={collectionSiblings}
                  collectionName={collectionName}
                  collectionHref={collectionHref}
                  lang={lang}
                />
              )}

              {/* Digital Monograph Link */}
              {slug && (
                <UniversalQrCard
                  value={`https://www.atlashealth-services.com/p/${slug}`}
                  title={isEs ? 'Monografía Digital' : 'Digital Monograph'}
                  subtitle={`atlashealth-services.com/p/${slug}`}
                  size={108}
                  lang={lang}
                />
              )}
            </div>


          </div>
        </div>
      )}
    </>
  );
}
